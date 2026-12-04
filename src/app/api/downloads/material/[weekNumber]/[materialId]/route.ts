import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { getOrCreateWeekRecord, readDb, updateDb, UPLOADS_DIR } from '@/lib/db'
import { generateWeekMaterialPdf } from '@/lib/pdf-generator'
import {
  addDaysIso,
  computeOverallProgramPercent,
  getTodayIso,
  isWeekSequentiallyUnlocked,
} from '@/lib/progress'

export async function GET(
  _request: Request,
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

  const weekMonday = addDaysIso(participant.startDate, (weekNumber - 1) * 7)
  const refDate = getTodayIso(db.settings.referenceDateOverride)
  const overall = computeOverallProgramPercent(participant, db.weekRecords, refDate)
  const seqUnlocked = isWeekSequentiallyUnlocked(weekNumber, overall.weeks)

  if (!seqUnlocked || (weekNumber === 1 && weekMonday > refDate)) {
    return NextResponse.json(
      {
        error:
          weekNumber > 1
            ? `Complete Week ${weekNumber - 1} (100%) to unlock Week ${weekNumber} materials.`
            : `Week 1 materials are locked until Monday ${weekMonday}.`,
      },
      { status: 403 }
    )
  }

  const item = week.downloads.find((d) => d.id === materialId)
  if (!item) {
    return NextResponse.json({ error: 'Material not found' }, { status: 404 })
  }

  // Record download & mark material download core step complete
  updateDb((draft) => {
    const rec = getOrCreateWeekRecord(draft, participant.id, weekNumber)
    if (!rec.downloadedMaterialIds.includes(materialId)) {
      rec.downloadedMaterialIds.push(materialId)
    }
    if (item.isCoreMaterial && !rec.ddCompletedAt) {
      rec.ddCompletedAt = new Date().toISOString()
    }
  })

  // Check if Delivery Team uploaded an actual custom file for this materialId
  const customPrefix = `material-${materialId}-`
  if (fs.existsSync(UPLOADS_DIR)) {
    const match = fs.readdirSync(UPLOADS_DIR).find((f) => f.startsWith(customPrefix))
    if (match) {
      const filePath = path.join(UPLOADS_DIR, match)
      const bytes = fs.readFileSync(filePath)
      const downloadName = match.slice(customPrefix.length)
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${downloadName}"`,
          'Cache-Control': 'no-store',
        },
      })
    }
  }

  const pdfBytes = await generateWeekMaterialPdf(week, item)
  const safeSlug = item.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48)

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Eupnea-Week-${weekNumber}-${safeSlug}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
