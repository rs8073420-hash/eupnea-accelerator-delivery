import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { readDb, UPLOADS_DIR } from '@/lib/db'
import { parsePptxSlides } from '@/lib/pptx-engine'
import { safeHeaderFilename } from '@/lib/request-safety'

const SUB_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
}

export async function GET(
  request: Request,
  context: { params: Promise<{ fileName: string }> }
) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { fileName } = await context.params
  const safeName = path.basename(fileName)
  const fullPath = path.join(UPLOADS_DIR, safeName)

  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 })
  }

  if (participant.role !== 'admin') {
    const db = readDb()
    const ownsFile = db.weekRecords.some(
      (r) =>
        r.participantId === participant.id &&
        r.submissions.some((s) => s.storedFileName === safeName)
    )
    if (!ownsFile) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  }

  const url = new URL(request.url)
  const forceDownload = url.searchParams.get('download') === '1'
  const inspectOnly = url.searchParams.get('inspect') === '1'

  const bytes = fs.readFileSync(fullPath)
  const ext = path.extname(safeName).toLowerCase()
  const contentType = SUB_MIME[ext] || 'application/octet-stream'

  if (inspectOnly) {
    const slides = ext === '.pptx' ? parsePptxSlides(bytes) : []
    const textPreview = ext === '.txt' || ext === '.csv' ? bytes.toString('utf8').slice(0, 12000) : null
    return NextResponse.json({
      title: url.searchParams.get('name') || safeName,
      description: 'Uploaded participant submission file',
      sessionType: 'Participant Submission',
      fileType: ext ? ext.slice(1).toUpperCase() : 'Document',
      fileSize: `${Math.max(1, Math.round(bytes.length / 1024))} KB`,
      fileName: url.searchParams.get('name') || safeName,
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
  const headerName = safeHeaderFilename(safeName, 'submission.bin')
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `${disposition}; filename="${headerName}"`,
      'Cache-Control': 'no-store',
    },
  })
}
