import { getOrCreateWeekRecord } from './db'
import { formatShortDate, getWeekScheduleDates } from './progress'
import type {
  AcceleratorDatabase,
  BookingRescheduleEntry,
  Participant,
  ParticipantBooking,
  SessionAttendanceStatus,
} from './types'

export interface ApplyRescheduleInput {
  participant: Participant
  booking?: ParticipantBooking
  bookingType: 'mentoring' | 'workshop' | 'guest_speaker' | 'partner_clinic'
  weekNumber: number | null
  newDate: string
  newTimeLabel: string
  rescheduledBy: 'participant' | 'mentor_ops' | 'mutual'
  reason: string
  now: string
  markPriorAttemptStatus?: boolean
  notifyInMessages?: boolean
  senderId?: string
  senderName?: string
  senderRole?: 'founder' | 'admin'
}

function mapRescheduleToAttendance(
  by: 'participant' | 'mentor_ops' | 'mutual'
): SessionAttendanceStatus {
  if (by === 'mentor_ops') return 'Rescheduled by Mentor'
  if (by === 'participant') return 'Rescheduled by Participant'
  return 'Rescheduled (Mutual)'
}

export function applyBookingReschedule(
  db: AcceleratorDatabase,
  input: ApplyRescheduleInput
): ParticipantBooking {
  const {
    participant,
    bookingType,
    weekNumber,
    newDate,
    newTimeLabel,
    rescheduledBy,
    reason,
    now,
    markPriorAttemptStatus = false,
    notifyInMessages = false,
    senderId,
    senderName,
    senderRole,
  } = input

  let targetBooking = input.booking

  if (!targetBooking && weekNumber && weekNumber >= 1 && weekNumber <= 8) {
    targetBooking = db.bookings.find(
      (b) =>
        b.participantId === participant.id &&
        b.weekNumber === weekNumber &&
        b.bookingType === bookingType &&
        b.status !== 'Cancelled'
    )
  }

  const sched =
    weekNumber && weekNumber >= 1 && weekNumber <= 8
      ? getWeekScheduleDates(participant, weekNumber)
      : null

  const fallbackOldDate =
    targetBooking?.date ||
    (sched
      ? bookingType === 'workshop'
        ? sched.workshopDate
        : sched.tuesdayDate
      : newDate)
  const fallbackOldTime = targetBooking?.timeLabel || 'Original scheduled slot'

  const historyEntry: BookingRescheduleEntry = {
    fromDate: fallbackOldDate,
    fromTimeLabel: fallbackOldTime,
    toDate: newDate,
    toTimeLabel: newTimeLabel,
    rescheduledBy,
    reason,
    at: now,
  }

  if (targetBooking) {
    targetBooking.previousDate = targetBooking.date
    targetBooking.previousTimeLabel = targetBooking.timeLabel
    targetBooking.date = newDate
    targetBooking.timeLabel = newTimeLabel
    targetBooking.rescheduledAt = now
    targetBooking.rescheduledBy = rescheduledBy
    targetBooking.rescheduleReason = reason
    targetBooking.status = 'Confirmed'
    targetBooking.rescheduleHistory = [
      ...(targetBooking.rescheduleHistory ?? []),
      historyEntry,
    ]
  } else {
    const wk = weekNumber ? db.weeks.find((w) => w.weekNumber === weekNumber) : null
    const defaultTitle =
      bookingType === 'workshop'
        ? wk?.workshop.title || `Week ${weekNumber || ''} Workshop (Rescheduled)`.trim()
        : bookingType === 'mentoring'
          ? `Week ${weekNumber || ''} 1-to-1 Mentoring (Rescheduled)`.trim()
          : `Rescheduled Session`

    targetBooking = {
      id: `bk-rs-${Date.now()}`,
      participantId: participant.id,
      eventId:
        weekNumber && bookingType === 'workshop'
          ? `evt-w${weekNumber}-bw-deadline`
          : weekNumber && bookingType === 'mentoring'
            ? `evt-w${weekNumber}-bm-deadline`
            : null,
      weekNumber,
      bookingType,
      title: defaultTitle,
      date: newDate,
      timeLabel: newTimeLabel,
      hostName: 'Eupnea Advisory Team',
      topicNotes: reason ? `Rescheduled: ${reason}` : 'Rescheduled agreed slot',
      status: 'Confirmed',
      previousDate: fallbackOldDate,
      previousTimeLabel: fallbackOldTime,
      rescheduledAt: now,
      rescheduledBy,
      rescheduleReason: reason,
      rescheduleHistory: [historyEntry],
      createdAt: now,
    }
    db.bookings.push(targetBooking)
  }

  if (weekNumber && weekNumber >= 1 && weekNumber <= 8) {
    const rec = getOrCreateWeekRecord(db, participant.id, weekNumber)
    if (bookingType === 'workshop') {
      rec.bwBookedAt = rec.bwBookedAt ?? now
      if (markPriorAttemptStatus) {
        rec.wAttendanceStatus = mapRescheduleToAttendance(rescheduledBy)
        rec.wAttended = false
        rec.wAttendedAt = null
        rec.wAttendanceNote = reason || `Moved from ${fallbackOldDate} to ${newDate}`
      }
    } else if (bookingType === 'mentoring') {
      rec.bmBookedAt = rec.bmBookedAt ?? now
      if (markPriorAttemptStatus) {
        rec.mAttendanceStatus = mapRescheduleToAttendance(rescheduledBy)
        rec.mAttended = false
        rec.mAttendedAt = null
        rec.mAttendanceNote = reason || `Moved from ${fallbackOldDate} to ${newDate}`
      }
    }
  }

  if (notifyInMessages) {
    const cleanReason = reason ? ` Note: ${reason}` : ''
    db.directMessages.push({
      id: `dm-rs-${Date.now()}`,
      participantId: participant.id,
      senderId: senderId || participant.id,
      senderName: senderName || participant.name,
      senderRole: senderRole || 'admin',
      body: `Session Rescheduled (${targetBooking.title}): Updated from ${formatShortDate(fallbackOldDate)} (${fallbackOldTime}) to ${formatShortDate(newDate)} (${newTimeLabel}).${cleanReason}`,
      createdAt: now,
    })
  }

  return targetBooking
}
