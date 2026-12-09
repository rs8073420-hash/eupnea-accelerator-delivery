import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { readDb, updateDb } from '@/lib/db'
import { getTodayIso, getWeekScheduleDates, isPreRolloutOpenAll } from '@/lib/progress'

export async function POST(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const snapshot = readDb()
  const refDate = getTodayIso(snapshot.settings.referenceDateOverride)
  const week8Sched = getWeekScheduleDates(participant, 8)
  const isOpenAll = isPreRolloutOpenAll(refDate, snapshot.settings)
  if (!isOpenAll && participant.role !== 'admin' && week8Sched.weekStartDate > refDate) {
    return NextResponse.json(
      { error: `Final Program Survey unlocks in Week 8 (Monday ${week8Sched.weekStartDate}).` },
      { status: 403 }
    )
  }

  const body = (await request.json()) as {
    overallRating?: number
    curriculumScore?: number
    mentoringScore?: number
    workshopsScore?: number
    platformUsabilityScore?: number
    mostValuableWeek?: string
    keyMilestonesAchieved?: string
    wouldRecommendNps?: number
    testimonialConsent?: boolean
    additionalComments?: string
  }

  const now = new Date().toISOString()

  updateDb((db) => {
    db.finalSurveys = db.finalSurveys.filter((s) => s.participantId !== participant.id)
    db.finalSurveys.push({
      participantId: participant.id,
      submittedAt: now,
      overallRating: Number(body.overallRating ?? 5),
      curriculumScore: Number(body.curriculumScore ?? 5),
      mentoringScore: Number(body.mentoringScore ?? 5),
      workshopsScore: Number(body.workshopsScore ?? 5),
      platformUsabilityScore: Number(body.platformUsabilityScore ?? 5),
      mostValuableWeek: String(body.mostValuableWeek || 'Week 1'),
      keyMilestonesAchieved: String(body.keyMilestonesAchieved || '').trim(),
      wouldRecommendNps: Number(body.wouldRecommendNps ?? 9),
      testimonialConsent: Boolean(body.testimonialConsent),
      additionalComments: String(body.additionalComments || '').trim(),
    })
  })

  return NextResponse.json({ ok: true })
}
