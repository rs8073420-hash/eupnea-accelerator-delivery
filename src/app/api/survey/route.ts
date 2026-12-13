import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { readDb, updateDb } from '@/lib/db'
import { getTodayIso, getWeekScheduleDates, isPreRolloutOpenAll } from '@/lib/progress'
import { parseBoundedInt, parseJsonObject } from '@/lib/request-safety'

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

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  const overallRating = parseBoundedInt(body.overallRating, 1, 5, 5)
  const curriculumScore = parseBoundedInt(body.curriculumScore, 1, 5, 5)
  const mentoringScore = parseBoundedInt(body.mentoringScore, 1, 5, 5)
  const workshopsScore = parseBoundedInt(body.workshopsScore, 1, 5, 5)
  const platformUsabilityScore = parseBoundedInt(body.platformUsabilityScore, 1, 5, 5)
  const wouldRecommendNps = parseBoundedInt(body.wouldRecommendNps, 0, 10, 9)

  if (
    overallRating === null ||
    curriculumScore === null ||
    mentoringScore === null ||
    workshopsScore === null ||
    platformUsabilityScore === null ||
    wouldRecommendNps === null
  ) {
    return NextResponse.json(
      { error: 'Survey scores must be integers (1-5 ratings, 0-10 NPS).' },
      { status: 400 }
    )
  }

  const now = new Date().toISOString()

  updateDb((db) => {
    db.finalSurveys = db.finalSurveys.filter((s) => s.participantId !== participant.id)
    db.finalSurveys.push({
      participantId: participant.id,
      submittedAt: now,
      overallRating,
      curriculumScore,
      mentoringScore,
      workshopsScore,
      platformUsabilityScore,
      mostValuableWeek: typeof body.mostValuableWeek === 'string' && body.mostValuableWeek.trim() ? body.mostValuableWeek.trim() : 'Week 1',
      keyMilestonesAchieved: typeof body.keyMilestonesAchieved === 'string' ? body.keyMilestonesAchieved.trim() : '',
      wouldRecommendNps,
      testimonialConsent: Boolean(body.testimonialConsent),
      additionalComments: typeof body.additionalComments === 'string' ? body.additionalComments.trim() : '',
    })
  })

  return NextResponse.json({ ok: true })
}
