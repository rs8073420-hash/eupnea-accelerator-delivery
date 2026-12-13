import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { getOrCreateWeekRecord, readDb, updateDb, UPLOADS_DIR } from '@/lib/db'
import {
  getTodayIso,
  getWeekScheduleDates,
  isWeekUnlockedBySchedule,
} from '@/lib/progress'
import { isValidIsoDate, parseBoundedInt, parseJsonObject } from '@/lib/request-safety'

export async function POST(
  request: Request,
  context: { params: Promise<{ weekNumber: string }> }
) {
  const participant = await getCurrentParticipant()
  if (!participant) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { weekNumber: weekStr } = await context.params
  const weekNumber = Number(weekStr)
  if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 8) {
    return NextResponse.json({ error: 'Invalid program week' }, { status: 400 })
  }

  const snapshot = readDb()
  const sched = getWeekScheduleDates(participant, weekNumber)
  const weekMonday = sched.weekStartDate
  const refDate = getTodayIso(snapshot.settings.referenceDateOverride)
  const isLockedFutureWeek = !isWeekUnlockedBySchedule(
    weekMonday,
    refDate,
    snapshot.settings,
    participant.role
  )

  const contentType = request.headers.get('content-type') || ''
  const now = new Date().toISOString()

  // Handle multipart file upload for Weekly Assignment (SA)
  if (contentType.includes('multipart/form-data')) {
    if (isLockedFutureWeek) {
      return NextResponse.json(
        { error: `Week ${weekNumber} assignments unlock on Monday ${weekMonday}.` },
        { status: 403 }
      )
    }
    const formData = await request.formData()
    const title = String(formData.get('title') || `Week ${weekNumber} Assignment`).trim()
    const notes = String(formData.get('notes') || '').trim()
    const presentationUrl = String(formData.get('presentationUrl') || '').trim()
    const file = formData.get('file')

    let fileName: string | null = null
    let storedFileName: string | null = null
    let fileSize: number | null = null

    if (file && file instanceof File && file.size > 0) {
      if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true })
      const cleanOriginal = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_')
      storedFileName = `${participant.id}-w${weekNumber}-${Date.now()}-${cleanOriginal}`
      fileName = file.name
      fileSize = file.size
      const bytes = Buffer.from(await file.arrayBuffer())
      fs.writeFileSync(path.join(UPLOADS_DIR, storedFileName), bytes)
    }

    if (!fileName && !presentationUrl && !notes) {
      return NextResponse.json(
        { error: 'Please attach a presentation/assignment file, link, or written summary.' },
        { status: 400 }
      )
    }

    updateDb((db) => {
      const rec = getOrCreateWeekRecord(db, participant.id, weekNumber)
      rec.submissions.unshift({
        id: `sub-${Date.now()}`,
        title,
        notes,
        presentationUrl,
        fileName,
        storedFileName,
        fileSize,
        submittedAt: now,
        status: 'Submitted',
      })
      if (!rec.saSubmittedAt) {
        rec.saSubmittedAt = now
      }
    })

    return NextResponse.json({ ok: true })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data
  const action = typeof body.action === 'string' ? body.action : ''

  if (action === 'submit_questionnaire') {
    if (isLockedFutureWeek) {
      return NextResponse.json(
        { error: `Week ${weekNumber} questionnaire unlocks on Monday ${weekMonday}.` },
        { status: 403 }
      )
    }
    if (
      body.answers !== undefined &&
      (typeof body.answers !== 'object' || body.answers === null || Array.isArray(body.answers))
    ) {
      return NextResponse.json({ error: 'answers must be a key-value object.' }, { status: 400 })
    }
    const answers = (body.answers ?? {}) as Record<string, string | number>
    const numericScores = Object.values(answers).filter((v): v is number => typeof v === 'number')
    const averageFamiliarity = numericScores.length
      ? Number((numericScores.reduce((a, b) => a + b, 0) / numericScores.length).toFixed(1))
      : 0

    updateDb((db) => {
      const rec = getOrCreateWeekRecord(db, participant.id, weekNumber)
      rec.questionnaireResponse = {
        submittedAt: now,
        answers,
        averageFamiliarity,
      }
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'book_mentoring') {
    const slotId = typeof body.slotId === 'string' ? body.slotId.trim() : ''
    if (body.selectedDate !== undefined && !isValidIsoDate(body.selectedDate)) {
      return NextResponse.json({ error: 'selectedDate must be a valid YYYY-MM-DD date.' }, { status: 400 })
    }
    const requestedDate = typeof body.selectedDate === 'string' ? body.selectedDate.trim() : ''
    const topicNotes = typeof body.topicNotes === 'string' ? body.topicNotes.trim() : ''
    const db = readDb()
    const week = db.weeks.find((w) => w.weekNumber === weekNumber)
    const slot = week?.mentoringSlots.find((s) => s.id === slotId)
    if (!slot) {
      return NextResponse.json({ error: 'Selected mentoring slot not found.' }, { status: 404 })
    }

    const tuesday = sched.tuesdayDate
    const wednesday = sched.wednesdayDate
    const thursday = sched.thursdayDate

    const lowerDay = slot.dayLabel.toLowerCase()
    const derivedDate = lowerDay.includes('tue')
      ? tuesday
      : lowerDay.includes('thu')
        ? thursday
        : wednesday
    const slotDate = requestedDate || derivedDate

    // Strict Tuesday to Thursday schedule validation per Panagiotis specification
    const utcDay = new Date(`${slotDate}T12:00:00Z`).getUTCDay()
    if (utcDay !== 2 && utcDay !== 3 && utcDay !== 4) {
      return NextResponse.json(
        {
          error:
            'Mentoring sessions can only be booked Tuesday to Thursday based on your program schedule.',
        },
        { status: 400 }
      )
    }

    const dayName = utcDay === 2 ? 'Tuesday' : utcDay === 3 ? 'Wednesday' : 'Thursday'

    updateDb((draft) => {
      const rec = getOrCreateWeekRecord(draft, participant.id, weekNumber)
      rec.bmBookedAt = rec.bmBookedAt ?? now
      rec.bmSlotId = slot.id

      // Remove previous mentoring booking for same week if rescheduling
      draft.bookings = draft.bookings.filter(
        (b) =>
          !(
            b.participantId === participant.id &&
            b.weekNumber === weekNumber &&
            b.bookingType === 'mentoring'
          )
      )

      draft.bookings.push({
        id: `bk-${Date.now()}`,
        participantId: participant.id,
        eventId: `evt-w${weekNumber}-bm-deadline`,
        weekNumber,
        bookingType: 'mentoring',
        title: `Week ${weekNumber} Mentoring · ${slot.mentorName} (${dayName})`,
        date: slotDate,
        timeLabel: slot.timeLabel,
        hostName: slot.mentorName,
        topicNotes: topicNotes || slot.topicFocus,
        status: 'Confirmed',
        createdAt: now,
      })
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'book_workshop') {
    const db = readDb()
    const week = db.weeks.find((w) => w.weekNumber === weekNumber)
    if (!week) {
      return NextResponse.json({ error: 'Week not found' }, { status: 404 })
    }
    const topicNotes = String(body.topicNotes || '').trim()
    const scheduledWorkshopDate = sched.workshopDate
    const requestedDate = typeof body.selectedDate === 'string' ? body.selectedDate.trim() : scheduledWorkshopDate
    const requestedTimeSlot =
      typeof body.selectedTimeSlot === 'string' && body.selectedTimeSlot.trim()
        ? body.selectedTimeSlot.trim()
        : `${sched.workshopDayName} · 13:00–14:30 GMT`.replace(/^[A-Za-z]+\s*·\s*/i, '')

    // Strict scheduled Workshop date enforcement (Friday normally, or Wednesday e.g. 2026-12-30 on Christmas bank holiday week)
    if (requestedDate !== scheduledWorkshopDate) {
      return NextResponse.json(
        {
          error: `Workshops may only be booked on your scheduled Week ${weekNumber} ${sched.workshopDayName} (${scheduledWorkshopDate}).`,
        },
        { status: 400 }
      )
    }

    updateDb((draft) => {
      const rec = getOrCreateWeekRecord(draft, participant.id, weekNumber)
      rec.bwBookedAt = rec.bwBookedAt ?? now
      const existing = draft.bookings.find(
        (b) =>
          b.participantId === participant.id &&
          b.weekNumber === weekNumber &&
          b.bookingType === 'workshop' &&
          b.status !== 'Cancelled'
      )
      if (existing) {
        existing.timeLabel = requestedTimeSlot
        if (topicNotes) existing.topicNotes = topicNotes
      } else {
        draft.bookings.push({
          id: `bk-ws-${Date.now()}`,
          participantId: participant.id,
          eventId: `evt-w${weekNumber}-workshop`,
          weekNumber,
          bookingType: 'workshop',
          title: week.workshop.title,
          date: scheduledWorkshopDate,
          timeLabel: requestedTimeSlot,
          hostName: 'Founder of Eupnea & Advisory Team',
          topicNotes: topicNotes || `Confirmed Friday Workshop seat (${requestedTimeSlot})`,
          status: 'Confirmed',
          createdAt: now,
        })
      }
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'submit_feedback') {
    if (isLockedFutureWeek) {
      return NextResponse.json(
        { error: `Week ${weekNumber} feedback unlocks on Monday ${weekMonday}.` },
        { status: 403 }
      )
    }
    const materialRating = parseBoundedInt(body.materialRating, 1, 5, 5)
    const sessionRating = parseBoundedInt(body.sessionRating, 1, 5, 5)
    const clarityRating = parseBoundedInt(body.clarityRating, 1, 5, 5)
    if (materialRating === null || sessionRating === null || clarityRating === null) {
      return NextResponse.json(
        { error: 'Feedback ratings must be integers between 1 and 5.' },
        { status: 400 }
      )
    }
    const highlights = typeof body.highlights === 'string' ? body.highlights.trim() : ''
    const improvements = typeof body.improvements === 'string' ? body.improvements.trim() : ''

    updateDb((draft) => {
      const rec = getOrCreateWeekRecord(draft, participant.id, weekNumber)
      rec.feedback = {
        submittedAt: now,
        materialRating,
        sessionRating,
        clarityRating,
        highlights,
        improvements,
      }
    })
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
}
