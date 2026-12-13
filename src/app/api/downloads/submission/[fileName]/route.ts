import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { readDb, UPLOADS_DIR } from '@/lib/db'
import { safeHeaderFilename } from '@/lib/request-safety'

export async function GET(
  _request: Request,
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

  const bytes = fs.readFileSync(fullPath)
  const headerName = safeHeaderFilename(safeName, 'submission.bin')
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${headerName}"`,
      'Cache-Control': 'no-store',
    },
  })
}
