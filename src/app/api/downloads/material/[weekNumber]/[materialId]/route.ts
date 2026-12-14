import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { getOrCreateWeekRecord, readDb, updateDb, UPLOADS_DIR } from '@/lib/db'
import { generateWeekMaterialPdf } from '@/lib/pdf-generator'
import { buildWorkshopSlides, generateWorkshopPptxBuffer, parsePptxSlides } from '@/lib/pptx-engine'
import {
  getTodayIso,
  getWeekScheduleDates,
  isWeekUnlockedBySchedule,
} from '@/lib/progress'
import { safeHeaderFilename } from '@/lib/request-safety'

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.zip': 'application/zip',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
}

export async function GET(
  request: Request,
  context: { params: Promise<{ weekNumber: string; materialId: string }> }
) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { weekNumber: weekStr, materialId } = await context.params
  const weekNumber = Number(weekStr)

  const db = readDb()
  const week = db.weeks.find((w) => w.weekNumber === weekNumber)
  if (!week) {
    return NextResponse.json({ error: 'Program week not found' }, { status: 404 })
  }

  const sched = getWeekScheduleDates(participant, weekNumber)
  const refDate = getTodayIso(db.settings.referenceDateOverride)
  if (!isWeekUnlockedBySchedule(sched.weekStartDate, refDate, db.settings, participant.role)) {
    return NextResponse.json(
      {
        error: `Week ${weekNumber} materials are locked until Monday ${sched.weekStartDate}. Advance session bookings remain open.`,
      },
      { status: 403 }
    )
  }

  const item = week.downloads.find((d) => d.id === materialId)
  if (!item) {
    return NextResponse.json({ error: 'Material not found' }, { status: 404 })
  }

  // Record material access / core download completion
  updateDb((draft) => {
    const rec = getOrCreateWeekRecord(draft, participant.id, weekNumber)
    if (!rec.downloadedMaterialIds.includes(materialId)) {
      rec.downloadedMaterialIds.push(materialId)
    }
    if (item.isCoreMaterial && !rec.ddCompletedAt) {
      rec.ddCompletedAt = new Date().toISOString()
    }
  })

  const url = new URL(request.url)
  const forceDownload = url.searchParams.get('download') === '1'
  const inspectOnly = url.searchParams.get('inspect') === '1'

  const customPrefix = `material-${materialId}-`
  if (fs.existsSync(UPLOADS_DIR)) {
    const match = fs.readdirSync(UPLOADS_DIR).find((f) => f.startsWith(customPrefix))
    if (match) {
      const filePath = path.join(UPLOADS_DIR, match)
      const bytes = fs.readFileSync(filePath)
      const downloadName = match.slice(customPrefix.length)
      const ext = path.extname(downloadName).toLowerCase()
      const contentType = MIME_BY_EXT[ext] || 'application/octet-stream'

      if (inspectOnly) {
        const slides = ext === '.pptx' ? parsePptxSlides(bytes) : []
        const textPreview =
          ext === '.txt' || ext === '.csv' ? bytes.toString('utf8').slice(0, 12000) : null
        return NextResponse.json({
          title: item.title,
          description: item.description,
          sessionType: item.sessionType || 'General Week Pack',
          fileType: item.fileType,
          fileSize: item.fileSize,
          fileName: downloadName,
          ext,
          isPdf: ext === '.pdf',
          isPptx: ext === '.pptx',
          isPowerPoint: ext === '.pptx' || ext === '.ppt',
          isImage: ext === '.png' || ext === '.jpg' || ext === '.jpeg',
          textPreview,
          slides,
        })
      }

      const inlineSupported = ext === '.pdf' || ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.txt'
      const disposition = !forceDownload && inlineSupported ? 'inline' : 'attachment'
      const headerName = safeHeaderFilename(downloadName, 'material.bin')
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `${disposition}; filename="${headerName}"`,
          'Cache-Control': 'no-store',
        },
      })
    }
  }

  const safeSlug = item.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48)

  const isPowerPointItem =
    item.sessionType === 'Workshop Material' ||
    item.fileType === 'PowerPoint (.pptx)' ||
    item.fileType === 'Deck Template' ||
    item.fileType === 'Slides / Deck'

  if (inspectOnly) {
    if (isPowerPointItem) {
      return NextResponse.json({
        title: item.title,
        description: item.description,
        sessionType: item.sessionType || 'Workshop Material',
        fileType: item.fileType,
        fileSize: item.fileSize,
        fileName: `Eupnea-Week-${weekNumber}-${safeSlug}.pptx`,
        ext: '.pptx',
        isPdf: false,
        isPptx: true,
        isPowerPoint: true,
        isImage: false,
        textPreview: null,
        slides: buildWorkshopSlides(week, item),
      })
    }
    return NextResponse.json({
      title: item.title,
      description: item.description,
      sessionType: item.sessionType || 'General Week Pack',
      fileType: item.fileType,
      fileSize: item.fileSize,
      fileName: `Eupnea-Week-${weekNumber}-${safeSlug}.pdf`,
      ext: '.pdf',
      isPdf: true,
      isPptx: false,
      isPowerPoint: false,
      isImage: false,
      textPreview: null,
      slides: [],
    })
  }

  if (isPowerPointItem) {
    const pptxBuf = generateWorkshopPptxBuffer(week, item)
    const disposition = forceDownload ? 'attachment' : 'attachment'
    return new NextResponse(new Uint8Array(pptxBuf), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `${disposition}; filename="Eupnea-Week-${weekNumber}-${safeSlug}.pptx"`,
        'Cache-Control': 'no-store',
      },
    })
  }

  const pdfBytes = await generateWeekMaterialPdf(week, item)
  const pdfDisposition = forceDownload ? 'attachment' : 'inline'
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${pdfDisposition}; filename="Eupnea-Week-${weekNumber}-${safeSlug}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
