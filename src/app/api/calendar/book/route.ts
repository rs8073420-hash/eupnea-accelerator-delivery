import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { getOrCreateWeekRecord, readDb, updateDb } from '@/lib/db'
import { addDaysIso, getWeekScheduleDates } from '@/lib/progress'
import { EUPNEA_PARTNERS } from '@/lib/seed-data'
import { applyBookingReschedule } from '@/lib/booking-reschedule'
import { isValidIsoDate, parseJsonObject } from '@/lib/request-safety'

export async function POST(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data
  const action = typeof body.action === 'string' ? body.action : undefined
  const bookingId = typeof body.bookingId === 'string' ? body.bookingId : undefined
  const topicNotes = typeof body.topicNotes === 'string' ? body.topicNotes.trim() : ''

  if (body.selectedDate !== undefined && !isValidIsoDate(body.selectedDate)) {
    return NextResponse.json({ error: 'selectedDate must be a valid YYYY-MM-DD date.' }, { status: 400 })
  }
  const requestedSelectedDate = typeof body.selectedDate === 'string' ? body.selectedDate.trim() : ''

  const now = new Date().toISOString()

  if (action === 'track_hubspot_click') {
    const weekNumber = Number(body.weekNumber)
    const bookingType = body.bookingType === 'mentoring' ? 'mentoring' : 'workshop'
    if (weekNumber >= 1 && weekNumber <= 8) {
      updateDb((draft) => {
        const rec = getOrCreateWeekRecord(draft, participant.id, weekNumber)
        if (bookingType === 'mentoring') {
          rec.hsMentoringClickedAt = now
        } else {
          rec.hsWorkshopClickedAt = now
        }
      })
    }
    return NextResponse.json({ ok: true })
  }

  if (action === 'confirm_hubspot_slot') {
    const weekNumber = Number(body.weekNumber)
    const bookingType = body.bookingType === 'mentoring' ? 'mentoring' : 'workshop'
    if (weekNumber < 1 || weekNumber > 8) {
      return NextResponse.json({ error: 'Valid weekNumber (1-8) required.' }, { status: 400 })
    }
    const sched = getWeekScheduleDates(participant, weekNumber)
    const targetDate = bookingType === 'workshop' ? sched.workshopDate : sched.tuesdayDate
    updateDb((draft) => {
      const wk = draft.weeks.find((w) => w.weekNumber === weekNumber)
      const rec = getOrCreateWeekRecord(draft, participant.id, weekNumber)
      if (bookingType === 'mentoring') {
        rec.bmBookedAt = rec.bmBookedAt ?? now
        rec.hsMentoringClickedAt = rec.hsMentoringClickedAt ?? now
      } else {
        rec.bwBookedAt = rec.bwBookedAt ?? now
        rec.hsWorkshopClickedAt = rec.hsWorkshopClickedAt ?? now
      }
      const exists = draft.bookings.find(
        (b) =>
          b.participantId === participant.id &&
          b.weekNumber === weekNumber &&
          b.bookingType === bookingType &&
          b.status !== 'Cancelled'
      )
      if (!exists) {
        draft.bookings.push({
          id: `bk-hs-${Date.now()}`,
          participantId: participant.id,
          eventId: bookingType === 'workshop' ? `evt-w${weekNumber}-bw-deadline` : `evt-w${weekNumber}-bm-deadline`,
          weekNumber,
          bookingType,
          title:
            bookingType === 'workshop'
              ? wk?.workshop.title || `Week ${weekNumber} Workshop (HubSpot)`
              : `Week ${weekNumber} Mentoring (HubSpot)`,
          date: targetDate,
          timeLabel: 'Booked via HubSpot Scheduler',
          hostName: 'Shruti Sharma / Eupnea Advisory Team',
          topicNotes: 'Confirmed via HubSpot Scheduler link',
          status: 'Confirmed',
          createdAt: now,
        })
      }
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'confirm_pending' && bookingId) {
    let found = false
    updateDb((db) => {
      const booking = db.bookings.find(
        (b) => b.id === bookingId && b.participantId === participant.id
      )
      if (!booking) return
      found = true
      booking.status = 'Confirmed'
    })
    if (!found) {
      return NextResponse.json({ error: 'Pending booking not found.' }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  }

  if (action === 'reschedule' && bookingId) {
    const newDate = typeof body.newDate === 'string' ? body.newDate.trim() : ''
    const newTimeLabel = typeof body.newTimeLabel === 'string' ? body.newTimeLabel.trim() : ''
    const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
    const rescheduledBy =
      body.rescheduledBy === 'mutual' ? 'mutual' : 'participant'
    if (!isValidIsoDate(newDate) || !newTimeLabel) {
      return NextResponse.json(
        { error: 'Please select a valid new agreed date (YYYY-MM-DD) and time slot.' },
        { status: 400 }
      )
    }

    let updatedId: string | null = null
    updateDb((db) => {
      const booking = db.bookings.find(
        (b) => b.id === bookingId && b.participantId === participant.id && b.status !== 'Cancelled'
      )
      if (!booking) return
      const res = applyBookingReschedule(db, {
        participant,
        booking,
        bookingType: booking.bookingType,
        weekNumber: booking.weekNumber,
        newDate,
        newTimeLabel,
        rescheduledBy,
        reason: reason || 'Mutually agreed alternative date/time.',
        now,
        notifyInMessages: true,
        senderId: participant.id,
        senderName: participant.name,
        senderRole: 'founder',
      })
      updatedId = res.id
    })
    if (!updatedId) {
      return NextResponse.json({ error: 'Booking not found to reschedule.' }, { status: 404 })
    }
    return NextResponse.json({ ok: true, bookingId: updatedId })
  }

  if (action === 'cancel' && bookingId) {
    updateDb((db) => {
      const booking = db.bookings.find(
        (b) => b.id === bookingId && b.participantId === participant.id
      )
      if (!booking) return
      booking.status = 'Cancelled'
      if (booking.weekNumber && booking.bookingType === 'mentoring') {
        const rec = getOrCreateWeekRecord(db, participant.id, booking.weekNumber)
        rec.bmBookedAt = null
        rec.bmSlotId = null
      }
      if (booking.weekNumber && booking.bookingType === 'workshop') {
        const rec = getOrCreateWeekRecord(db, participant.id, booking.weekNumber)
        rec.bwBookedAt = null
      }
    })
    return NextResponse.json({ ok: true })
  }

  const eventId = typeof body.eventId === 'string' ? body.eventId.trim() : ''
  if (!eventId) {
    return NextResponse.json({ error: 'eventId is required.' }, { status: 400 })
  }
  const db = readDb()
  let evt = db.calendarEvents.find((e) => e.id === eventId)
  if (!evt) {
    // Support dynamic holiday-aware week & partner calendar event IDs
    const mBm = /^evt-w([1-8])-bm-deadline$/.exec(eventId)
    const mWs = /^evt-w([1-8])-(workshop|bw-deadline)$/.exec(eventId)
    if (mBm) {
      const wn = Number(mBm[1])
      const sched = getWeekScheduleDates(participant, wn)
      evt = {
        id: eventId,
        title: `Week ${wn} Optional 1-to-1 Mentoring (Tue–Thu)`,
        category: 'mentoring',
        weekNumber: wn,
        dayOffsetFromStart: 0,
        date: sched.tuesdayDate,
        startTime: '10:30',
        endTime: '11:15',
        host: 'Accelerator Program Manager & Eupnea Advisors',
        description: `Optional 1-to-1 mentoring session for Week ${wn} (Tuesday to Thursday).`,
        locationOrLink: `/weeks/${wn}#sessions`,
        bookable: true,
      }
    } else if (mWs) {
      const wn = Number(mWs[1])
      const sched = getWeekScheduleDates(participant, wn)
      const wk = db.weeks.find((w) => w.weekNumber === wn)
      evt = {
        id: eventId,
        title: wk?.workshop.title || `Week ${wn} Live Workshop`,
        category: 'workshop',
        weekNumber: wn,
        dayOffsetFromStart: 0,
        date: sched.workshopDate,
        startTime: '13:00',
        endTime: '14:30',
        host: 'Founder of Eupnea & Advisory Team',
        description: `Scheduled ${sched.workshopDayName} Workshop for Week ${wn}.`,
        locationOrLink: `/weeks/${wn}#sessions`,
        bookable: true,
      }
    } else if (eventId.startsWith('evt-partner-')) {
      const rawPid = eventId.replace(/^evt-/, '')
      const ptr = (db.partners?.length ? db.partners : EUPNEA_PARTNERS).find(
        (p) => p.id === rawPid || p.id.endsWith(rawPid)
      )
      const wn = ptr?.fridayWeekNumber || 4
      const sched = getWeekScheduleDates(participant, wn)
      evt = {
        id: eventId,
        title: ptr ? `${ptr.name}: ${ptr.fridaySessionTitle || ptr.perks}` : 'Partner Clinic Session',
        category: 'partner_clinic',
        weekNumber: wn,
        dayOffsetFromStart: 0,
        date: sched.workshopDate,
        startTime: '15:00',
        endTime: '15:45',
        host: ptr?.contactLead || 'Eupnea Partner Desk',
        description: ptr?.description || 'Scheduled Partner GTM Clinic.',
        locationOrLink: '/community?tab=partners',
        bookable: true,
      }
    }
  }
  if (!evt) {
    return NextResponse.json({ error: 'Calendar event not found.' }, { status: 404 })
  }

  const schedForEvent = evt.weekNumber ? getWeekScheduleDates(participant, evt.weekNumber) : null
  const baseResolvedDate =
    evt.date ??
    (schedForEvent
      ? evt.category === 'workshop'
        ? schedForEvent.workshopDate
        : schedForEvent.tuesdayDate
      : addDaysIso(participant.startDate, evt.dayOffsetFromStart))
  const resolvedDate = requestedSelectedDate || baseResolvedDate
  const bookingType =
    evt.category === 'mentoring' || evt.id.includes('bm-')
      ? 'mentoring'
      : evt.category === 'workshop' || evt.id.includes('bw-deadline')
        ? 'workshop'
        : evt.category === 'guest_speaker'
          ? 'guest_speaker'
          : evt.category === 'partner_clinic'
            ? 'partner_clinic'
            : 'mentoring'

  if (bookingType === 'workshop') {
    const day = new Date(`${resolvedDate}T12:00:00Z`).getUTCDay()
    const matchesScheduledHolidayWorkshop =
      Boolean(schedForEvent && resolvedDate === schedForEvent.workshopDate)
    if (day !== 5 && !matchesScheduledHolidayWorkshop) {
      return NextResponse.json(
        { error: 'Workshops can only be booked on your scheduled workshop day.' },
        { status: 400 }
      )
    }
  }

  if (bookingType === 'mentoring') {
    const day = new Date(`${resolvedDate}T12:00:00Z`).getUTCDay()
    if (day !== 2 && day !== 3 && day !== 4) {
      return NextResponse.json(
        { error: 'Mentoring sessions can only be booked Tuesday to Thursday based on program schedule.' },
        { status: 400 }
      )
    }
  }

  updateDb((draft) => {
    const existing = draft.bookings.find(
      (b) => b.participantId === participant.id && b.eventId === evt.id && b.status !== 'Cancelled'
    )
    if (!existing) {
      draft.bookings.push({
        id: `bk-${Date.now()}`,
        participantId: participant.id,
        eventId: evt.id,
        weekNumber: evt.weekNumber,
        bookingType,
        title: evt.title,
        date: resolvedDate,
        timeLabel: `${evt.startTime}–${evt.endTime} GMT`,
        hostName: evt.host,
        topicNotes: topicNotes || evt.description,
        status: 'Confirmed',
        createdAt: now,
      })
    }

    if (evt.weekNumber) {
      const rec = getOrCreateWeekRecord(draft, participant.id, evt.weekNumber)
      if (bookingType === 'mentoring' && !rec.bmBookedAt) {
        rec.bmBookedAt = now
      }
      if (bookingType === 'workshop' && !rec.bwBookedAt) {
        rec.bwBookedAt = now
      }
    }
  })

  return NextResponse.json({ ok: true })
}
