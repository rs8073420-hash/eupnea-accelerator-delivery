import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { getOrCreateWeekRecord, readDb, updateDb } from '@/lib/db'
import { addDaysIso } from '@/lib/progress'

export async function POST(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json()) as {
    action?: 'book' | 'cancel' | 'confirm_pending'
    eventId?: string
    bookingId?: string
    selectedDate?: string
    topicNotes?: string
  }

  const now = new Date().toISOString()

  if (body.action === 'confirm_pending' && body.bookingId) {
    let found = false
    updateDb((db) => {
      const booking = db.bookings.find(
        (b) => b.id === body.bookingId && b.participantId === participant.id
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

  if (body.action === 'cancel' && body.bookingId) {
    updateDb((db) => {
      const booking = db.bookings.find(
        (b) => b.id === body.bookingId && b.participantId === participant.id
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

  const eventId = String(body.eventId || '')
  const db = readDb()
  const evt = db.calendarEvents.find((e) => e.id === eventId)
  if (!evt) {
    return NextResponse.json({ error: 'Calendar event not found.' }, { status: 404 })
  }

  const baseResolvedDate = evt.date ?? addDaysIso(participant.startDate, evt.dayOffsetFromStart)
  const resolvedDate = body.selectedDate?.trim() || baseResolvedDate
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
    if (day !== 5) {
      return NextResponse.json(
        { error: 'Workshops can only be booked on scheduled Fridays.' },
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
        topicNotes: (body.topicNotes || '').trim() || evt.description,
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
