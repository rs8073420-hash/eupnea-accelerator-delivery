import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { readDb } from '@/lib/db'
import { generateCertificatePdf } from '@/lib/pdf-generator'
import { computeOverallProgramPercent, getTodayIso, getWeekScheduleDates, isPreRolloutOpenAll } from '@/lib/progress'

export async function GET(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(request.url)
  const targetId = url.searchParams.get('participantId')
  const forceDownload = url.searchParams.get('download') === '1'
  const inspectOnly = url.searchParams.get('inspect') === '1'
  const db = readDb()
  const refDate = getTodayIso(db.settings.referenceDateOverride)

  const target =
    participant.role === 'admin' && targetId
      ? db.participants.find((p) => p.id === targetId) ?? participant
      : participant

  const week8Sched = getWeekScheduleDates(target, 8)
  const isOpenAll = isPreRolloutOpenAll(refDate, db.settings)
  if (!isOpenAll && participant.role !== 'admin' && week8Sched.weekStartDate > refDate) {
    return NextResponse.json(
      { error: `Completion and Certificate unlocks in Week 8 (Monday ${week8Sched.weekStartDate}).` },
      { status: 403 }
    )
  }

  const safeName = target.name.replace(/[^a-zA-Z0-9]+/g, '-')

  if (inspectOnly) {
    return NextResponse.json({
      title: `Completion Certificate — ${target.name}`,
      description: `Official Program Completion Certificate for ${target.company}`,
      sessionType: 'Completion Certificate',
      fileType: 'PDF Certificate',
      fileSize: 'PDF Document',
      fileName: `Eupnea-Accelerator-Certificate-${safeName}.pdf`,
      ext: '.pdf',
      isPdf: true,
      isPptx: false,
      isPowerPoint: false,
      isImage: false,
      slides: [],
    })
  }

  const summary = computeOverallProgramPercent(target, db.weekRecords, refDate)

  const pdfBytes = await generateCertificatePdf(
    target,
    summary.overallPercent,
    summary.completedWeeksCount
  )
  const disposition = forceDownload ? 'attachment' : 'inline'

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="Eupnea-Accelerator-Certificate-${safeName}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
