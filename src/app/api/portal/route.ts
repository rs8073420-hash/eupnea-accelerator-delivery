import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { readDb, sanitizeParticipant, updateDb } from '@/lib/db'
import {
  addDaysIso,
  computeOverallProgramPercent,
  getParticipantCurrentWeek,
  getTodayIso,
} from '@/lib/progress'
import { EUPNEA_PARTNERS } from '@/lib/seed-data'

export async function GET() {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = readDb()
  const referenceDate = getTodayIso(db.settings.referenceDateOverride)
  const overall = computeOverallProgramPercent(participant, db.weekRecords, referenceDate)
  const currentWeek = getParticipantCurrentWeek(participant, referenceDate)

  const weeks = db.weeks.map((week, idx) => {
    const record =
      db.weekRecords.find(
        (r) => r.participantId === participant.id && r.weekNumber === week.weekNumber
      ) ?? null
    const weekStartDate = addDaysIso(participant.startDate, (week.weekNumber - 1) * 7)
    const isWeekUnlocked = weekStartDate <= referenceDate

    const scopedWeek = isWeekUnlocked
      ? week
      : {
          ...week,
          briefDescription: `Week ${week.weekNumber} materials and tasks unlock on Monday ${weekStartDate}. Advance session bookings remain open.`,
          learningOutcomes: [],
          downloads: week.downloads.map((d) => ({
            ...d,
            description: `Locked until Monday ${weekStartDate}`,
          })),
          questionnaire: [],
          assignment: {
            ...week.assignment,
            brief: `Assignment instructions unlock on Monday ${weekStartDate}.`,
            deliverables: [],
          },
          workshop: {
            ...week.workshop,
            summary: `Advance seat booking is open for scheduled Friday slots. Full workshop brief and room link unlock on Monday ${weekStartDate}.`,
            joinLink: '',
          },
        }

    return {
      ...scopedWeek,
      record,
      progress: overall.weeks[idx],
      weekStartDate,
    }
  })

  const isAdmin = participant.role === 'admin'

  const calendarEvents = db.calendarEvents
    .filter((evt) => isAdmin || !evt.participantId || evt.participantId === participant.id)
    .map((evt) => ({
      ...evt,
      resolvedDate: evt.date ?? addDaysIso(participant.startDate, evt.dayOffsetFromStart),
    }))
    .sort((a, b) => a.resolvedDate.localeCompare(b.resolvedDate) || a.startTime.localeCompare(b.startTime))
  const maskRoleName = (senderId: string, fallbackName: string) => {
    if (isAdmin) return fallbackName
    if (senderId === 'admin-sree') return 'Accelerator Program Manager'
    if (senderId === 'admin-panagiotis') return 'Founder of Eupnea'
    return fallbackName
  }

  const bookings = db.bookings.filter((b) => b.participantId === participant.id)
  const directMessages = db.directMessages
    .filter((m) => m.participantId === participant.id)
    .map((m) => ({
      ...m,
      senderName: maskRoleName(m.senderId, m.senderName),
    }))
  const finalSurvey = db.finalSurveys.find((s) => s.participantId === participant.id) ?? null

  const peers = isAdmin
    ? db.participants
        .filter((p) => p.role === 'founder')
        .map((p) => ({
          id: p.id,
          name: p.name,
          title: p.title,
          company: p.company,
          sector: p.sector,
          stage: p.stage,
          cohort: p.cohort,
          bio: p.bio,
        }))
    : []

  // Strict per-participant privacy: founders only ever see their own posts or official Delivery Team posts.
  const visiblePosts = (
    isAdmin
      ? db.communityPosts
      : db.communityPosts.filter(
          (p) =>
            p.channel !== 'peers' &&
            (p.authorId === participant.id || p.authorId.startsWith('admin-'))
        )
  ).map((p) => ({
    ...p,
    authorName: maskRoleName(p.authorId, p.authorName),
    replies: (
      isAdmin
        ? p.replies
        : p.replies.filter(
            (r) => r.authorId === participant.id || r.authorId.startsWith('admin-')
          )
    ).map((r) => ({
      ...r,
      authorName: maskRoleName(r.authorId, r.authorName),
    })),
  }))

  const safeParticipant = sanitizeParticipant(participant)
  if (!isAdmin) {
    safeParticipant.leadAdvisor = 'Founder of Eupnea'
  }

  const payload: Record<string, unknown> = {
    participant: safeParticipant,
    settings: db.settings,
    referenceDate,
    currentWeek,
    overallProgress: {
      overallPercent: overall.overallPercent,
      completedWeeksCount: overall.completedWeeksCount,
    },
    weeks,
    calendarEvents,
    bookings,
    communityPosts: visiblePosts,
    directMessages,
    finalSurvey,
    peers,
    partners: EUPNEA_PARTNERS,
    partnerSupportRequest:
      db.partnerSupportRequests.find((r) => r.participantId === participant.id) ?? null,
    partnerInterests: db.partnerInterests.filter((i) => i.participantId === participant.id),
    guestSpeakers: db.guestSpeakers ?? [],
  }

  if (participant.role === 'admin') {
    const founders = db.participants.filter((p) => p.role === 'founder')
    payload.adminData = {
      founders: founders.map((f) => {
        const founderProgress = computeOverallProgramPercent(f, db.weekRecords, referenceDate)
        return {
          ...sanitizeParticipant(f),
          accessCode: f.accessCode, // Admin-only credential issuance visibility
          currentWeek: getParticipantCurrentWeek(f, referenceDate),
          overallPercent: founderProgress.overallPercent,
          completedWeeksCount: founderProgress.completedWeeksCount,
          weekSummaries: founderProgress.weeks,
        }
      }),
      weeksCatalog: db.weeks,
      allWeekRecords: db.weekRecords,
      allBookings: db.bookings,
      allDirectMessages: db.directMessages,
      allFinalSurveys: db.finalSurveys,
      allPartnerSupportRequests: db.partnerSupportRequests,
      allPartnerInterests: db.partnerInterests,
    }
  }

  return NextResponse.json(payload)
}

export async function PATCH(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json()) as {
    action?: 'accept_terms' | 'complete_orientation' | 'update_profile'
    bio?: string
    title?: string
    sector?: string
  }

  const now = new Date().toISOString()

  updateDb((db) => {
    const target = db.participants.find((p) => p.id === participant.id)
    if (!target) return
    if (body.action === 'accept_terms') {
      target.termsAcceptedAt = target.termsAcceptedAt ?? now
    } else if (body.action === 'complete_orientation') {
      target.orientationCompletedAt = target.orientationCompletedAt ?? now
    } else if (body.action === 'update_profile') {
      if (typeof body.bio === 'string') target.bio = body.bio.trim()
      if (typeof body.title === 'string' && body.title.trim()) target.title = body.title.trim()
      if (typeof body.sector === 'string' && body.sector.trim()) target.sector = body.sector.trim()
    }
  })

  return NextResponse.json({ ok: true })
}
