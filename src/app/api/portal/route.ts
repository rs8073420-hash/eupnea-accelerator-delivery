import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { readDb, sanitizeParticipant, updateDb } from '@/lib/db'
import { isMondayIsoDate, parseJsonObject } from '@/lib/request-safety'
import {
  addDaysIso,
  buildHolidayAwareSchedule,
  computeOverallProgramPercent,
  getParticipantCurrentWeek,
  getTodayIso,
  getWeekScheduleDates,
  isPreRolloutOpenAll,
  isWeekUnlockedBySchedule,
} from '@/lib/progress'
import { EUPNEA_PARTNERS } from '@/lib/seed-data'

export async function GET() {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = readDb()
  const referenceDate = getTodayIso(db.settings.referenceDateOverride)
  const isPreRollout = isPreRolloutOpenAll(referenceDate, db.settings)
  const overall = computeOverallProgramPercent(participant, db.weekRecords, referenceDate)
  const currentWeek = getParticipantCurrentWeek(participant, referenceDate)

  const isAdmin = participant.role === 'admin'
  const visiblePartners = (db.partners?.length ? db.partners : EUPNEA_PARTNERS).filter(
    (ptr) =>
      isAdmin ||
      !ptr.participantId ||
      ptr.participantId === 'all' ||
      ptr.participantId === participant.id
  )

  const weeks = db.weeks.map((week, idx) => {
    const record =
      db.weekRecords.find(
        (r) => r.participantId === participant.id && r.weekNumber === week.weekNumber
      ) ?? null
    const sched = getWeekScheduleDates(participant, week.weekNumber)
    const weekStartDate = sched.weekStartDate
    const isUnlocked = isWeekUnlockedBySchedule(
      weekStartDate,
      referenceDate,
      db.settings,
      participant.role
    )
    const weekPartners = visiblePartners.filter((ptr) => ptr.fridayWeekNumber === week.weekNumber)
    const partnerSpotlight = weekPartners[0] ?? null
    const holidayNote =
      sched.workshopDayName === 'Wednesday'
        ? `Holiday-adjusted schedule: spans Christmas Day (Fri 25 Dec) & New Year’s Day (Fri 1 Jan) UK Bank Holidays — live workshop runs Wednesday ${sched.workshopDate}.`
        : null

    const scopedWeek = isUnlocked
      ? {
          ...week,
          workshop: {
            ...week.workshop,
            timeLabel: `${sched.workshopDayName} · 13:00–14:30 GMT`,
          },
        }
      : {
          ...week,
          briefDescription: `Week ${week.weekNumber} unlocks automatically on Monday ${weekStartDate}. Advance session bookings remain open.`,
          learningOutcomes: [],
          downloads: week.downloads.map((d) => ({
            ...d,
            description: `Unlocks Monday ${weekStartDate}`,
          })),
          questionnaire: [],
          assignment: {
            ...week.assignment,
            brief: `Assignment instructions unlock on Monday ${weekStartDate}.`,
            deliverables: [],
          },
          workshop: {
            ...week.workshop,
            timeLabel: `${sched.workshopDayName} · 13:00–14:30 GMT`,
            summary: `Advance seat booking is open for scheduled ${sched.workshopDayName} slots. Full workshop details unlock on Monday ${weekStartDate}.`,
            joinLink: '',
          },
        }

    return {
      ...scopedWeek,
      record,
      progress: overall.weeks[idx],
      weekStartDate,
      workshopDate: sched.workshopDate,
      workshopDayName: sched.workshopDayName,
      displayRange: sched.displayRange,
      isUnlocked,
      holidayNote,
      partnerSession: partnerSpotlight
        ? {
            id: partnerSpotlight.id,
            name: partnerSpotlight.name,
            title: partnerSpotlight.fridaySessionTitle || partnerSpotlight.perks,
            time: partnerSpotlight.fridaySessionTime || partnerSpotlight.officeHours || '15:00–15:45 GMT',
          }
        : null,
    }
  })

  const week8Sched = getWeekScheduleDates(participant, 8)
  const isWeek8Unlocked = isAdmin || isPreRollout || week8Sched.weekStartDate <= referenceDate

  const customEvents = db.calendarEvents
    .filter((evt) => isAdmin || !evt.participantId || evt.participantId === participant.id)
    .map((evt) => {
      const sched = evt.weekNumber ? getWeekScheduleDates(participant, evt.weekNumber) : null
      const resolvedDate =
        evt.date ??
        (sched
          ? evt.category === 'workshop'
            ? sched.workshopDate
            : sched.tuesdayDate
          : addDaysIso(participant.startDate, evt.dayOffsetFromStart))
      return {
        ...evt,
        resolvedDate,
      }
    })

  const customIds = new Set(customEvents.map((e) => e.id))
  const scheduleEvents = db.weeks.flatMap((wk) => {
    const sched = getWeekScheduleDates(participant, wk.weekNumber)
    const partnerForWeek = visiblePartners.filter((ptr) => ptr.fridayWeekNumber === wk.weekNumber)
    const out: Array<(typeof customEvents)[number]> = []

    const wsId = `evt-w${wk.weekNumber}-workshop`
    if (!customIds.has(wsId)) {
      const partnerNames = partnerForWeek.map((p) => p.name).join(' & ')
      out.push({
        id: wsId,
        title: wk.workshop.title,
        category: 'workshop',
        weekNumber: wk.weekNumber,
        dayOffsetFromStart: 0,
        date: sched.workshopDate,
        resolvedDate: sched.workshopDate,
        startTime: '13:00',
        endTime: '14:30',
        host: partnerNames
          ? `Founder of Eupnea & Advisory Team · Partner Spotlight: ${partnerNames}`
          : 'Founder of Eupnea & Advisory Team',
        description:
          sched.workshopDayName === 'Wednesday'
            ? `${wk.workshop.summary} (Holiday-adjusted to Wed 30 Dec for Christmas & New Year bank holidays.)`
            : wk.workshop.summary,
        locationOrLink: `/weeks/${wk.weekNumber}#sessions`,
        bookable: true,
      })
    }

    const mtId = `evt-w${wk.weekNumber}-bm-deadline`
    if (!customIds.has(mtId)) {
      out.push({
        id: mtId,
        title: `Week ${wk.weekNumber} Optional 1-to-1 Mentoring (Tue–Thu)`,
        category: 'mentoring',
        weekNumber: wk.weekNumber,
        dayOffsetFromStart: 0,
        date: sched.tuesdayDate,
        resolvedDate: sched.tuesdayDate,
        startTime: '10:30',
        endTime: '11:15',
        host: 'Accelerator Program Manager & Eupnea Advisors',
        description: `Book optional 1-to-1 mentoring during Tue–Thu (${sched.tuesdayDate} to ${sched.thursdayDate}).`,
        locationOrLink: `/weeks/${wk.weekNumber}#sessions`,
        bookable: true,
      })
    }

    for (const ptr of partnerForWeek) {
      const pEvtId = `evt-${ptr.id}`
      if (!customIds.has(pEvtId)) {
        const timeRange = (ptr.fridaySessionTime || '15:00–15:45 GMT').replace(/\s*GMT$/i, '')
        const [st, en] = timeRange.split(/[–-]/).map((s) => s.trim())
        out.push({
          id: pEvtId,
          title: `${ptr.name}: ${ptr.fridaySessionTitle || ptr.perks}`,
          category: 'partner_clinic',
          weekNumber: wk.weekNumber,
          dayOffsetFromStart: 0,
          date: sched.workshopDate,
          resolvedDate: sched.workshopDate,
          startTime: st || '15:00',
          endTime: en || '15:45',
          host: ptr.contactLead,
          description: `${ptr.description} Coordinated via Eupnea Program Team on ${sched.workshopDayName}.`,
          locationOrLink: '/community?tab=partners',
          bookable: true,
        })
      }
    }

    return out
  })

  const calendarEvents = [...customEvents, ...scheduleEvents].sort(
    (a, b) => a.resolvedDate.localeCompare(b.resolvedDate) || a.startTime.localeCompare(b.startTime)
  )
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
    isPreRollout,
    isWeek8Unlocked,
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
    partners: visiblePartners,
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

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data
  const action = typeof body.action === 'string' ? body.action : ''

  if (
    action !== 'accept_terms' &&
    action !== 'complete_orientation' &&
    action !== 'update_profile' &&
    action !== 'select_start_date'
  ) {
    return NextResponse.json({ error: 'Unsupported portal action.' }, { status: 400 })
  }

  if (action === 'select_start_date' && !isMondayIsoDate(body.startDate)) {
    return NextResponse.json(
      { error: 'Please provide a valid Monday start date (YYYY-MM-DD).' },
      { status: 400 }
    )
  }

  const now = new Date().toISOString()

  updateDb((db) => {
    const target = db.participants.find((p) => p.id === participant.id)
    if (!target) return
    if (action === 'accept_terms') {
      target.termsAcceptedAt = target.termsAcceptedAt ?? now
    } else if (action === 'complete_orientation') {
      target.orientationCompletedAt = target.orientationCompletedAt ?? now
    } else if (action === 'update_profile') {
      if (typeof body.bio === 'string') target.bio = body.bio.trim()
      if (typeof body.title === 'string' && body.title.trim()) target.title = body.title.trim()
      if (typeof body.sector === 'string' && body.sector.trim()) target.sector = body.sector.trim()
    } else if (action === 'select_start_date' && typeof body.startDate === 'string') {
      const cleanStart = body.startDate.trim()
      const plan = buildHolidayAwareSchedule(cleanStart)
      target.startDate = cleanStart
      target.programWeeksCount = plan.programWeeksCount
      target.customWeekSchedules = plan.schedules
    }
  })

  return NextResponse.json({ ok: true })
}
