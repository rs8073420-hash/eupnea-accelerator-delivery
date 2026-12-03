import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { readDb } from '@/lib/db'
import { generateCertificatePdf } from '@/lib/pdf-generator'
import { computeOverallProgramPercent, getTodayIso } from '@/lib/progress'

export async function GET(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(request.url)
  const targetId = url.searchParams.get('participantId')
  const db = readDb()

  const target =
    participant.role === 'admin' && targetId
      ? db.participants.find((p) => p.id === targetId) ?? participant
      : participant

  const refDate = getTodayIso(db.settings.referenceDateOverride)
  const summary = computeOverallProgramPercent(target, db.weekRecords, refDate)

  const pdfBytes = await generateCertificatePdf(
    target,
    summary.overallPercent,
    summary.completedWeeksCount
  )
  const safeName = target.name.replace(/[^a-zA-Z0-9]+/g, '-')

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="Eupnea-Accelerator-Certificate-${safeName}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
