import { getWeekScheduleDates } from './progress'
import { safeCsvCell } from './request-safety'
import type {
  Participant,
  ParticipantBooking,
  ParticipantWeekRecord,
  SessionAttendanceStatus,
  WeekOpsTracking,
} from './types'

export const ATTENDANCE_STATUS_OPTIONS: SessionAttendanceStatus[] = [
  'Pending',
  'Attended',
  'No-Show',
  'Rescheduled by Mentor',
  'Rescheduled by Participant',
  'Rescheduled (Mutual)',
]

export const SESSION_TIME_SLOTS = [
  '09:30–10:15 GMT',
  '10:30–11:15 GMT',
  '11:30–12:15 GMT',
  '13:00–14:30 GMT',
  '14:00–14:45 GMT',
  '15:00–15:45 GMT',
  '16:00–16:45 GMT',
  '17:00–17:45 GMT',
] as const

export type OpsFounderLike = Pick<
  Participant,
  'id' | 'name' | 'title' | 'company' | 'email' | 'startDate' | 'customWeekSchedules' | 'mentorOptedIn'
>

export function resolveAttendanceStatus(
  attended: boolean | undefined,
  explicit?: SessionAttendanceStatus
): SessionAttendanceStatus {
  if (explicit) return explicit
  return attended ? 'Attended' : 'Pending'
}

export function isRescheduledStatus(status: SessionAttendanceStatus): boolean {
  return status.startsWith('Rescheduled')
}

export function isoToUkDate(isoOrDateTime: string | null | undefined): string {
  if (!isoOrDateTime) return ''
  const datePart = isoOrDateTime.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return isoOrDateTime
  const [y, m, d] = datePart.split('-')
  return `${d}/${m}/${y}`
}

export interface WeekOpsRow {
  weekNumber: number
  weekStartDate: string
  assignmentDeadlineDate: string
  workshopDate: string
  workshopDayName: string
  displayRange: string
  mentorOptedIn: boolean
  // Materials & Assignments
  materialSent: boolean
  materialSentAt: string | null
  additionalMaterialSent: boolean
  additionalMaterialSentAt: string | null
  assignmentSubmitted: boolean
  assignmentSubmittedAt: string | null
  assignmentTimely: boolean
  submissionsCount: number
  additionalMaterialCompleted: boolean
  additionalMaterialCompletedAt: string | null
  // Mentoring
  mentoringBooking: ParticipantBooking | null
  mentoringBooked: boolean
  mentoringBookedAt: string | null
  mentoringBookedTimely: boolean
  mentoringClickedAt: string | null
  mentoringStatus: SessionAttendanceStatus
  mentoringAttended: boolean
  mentoringAttendedAt: string | null
  mentoringFeedbackSent: boolean
  // Workshop
  workshopBooking: ParticipantBooking | null
  workshopBooked: boolean
  workshopBookedAt: string | null
  workshopBookedTimely: boolean
  workshopClickedAt: string | null
  workshopStatus: SessionAttendanceStatus
  workshopAttended: boolean
  workshopAttendedAt: string | null
  workshopFeedbackSent: boolean
  // Guest Speaker / Interactive Session
  interactiveBooking: ParticipantBooking | null
  interactiveBooked: boolean
  interactiveAttended: boolean
  interactiveStatus: SessionAttendanceStatus
  // Consulting Recommendation
  recommendationsSent: boolean
  recommendationsSentAt: string | null
  // Program Comms Tracking
  opsSheet: WeekOpsTracking
  commsDoneCount: number
  commsTargetCount: number
  commsTimely: boolean
  // Reschedule visibility
  rescheduledBookings: ParticipantBooking[]
}

export interface OpsMetricRow {
  key:
    | 'commsTimely'
    | 'assignmentsTimely'
    | 'mentoringBookedTimely'
    | 'workshopsBookedTimely'
    | 'assignmentsCompleted'
    | 'mentoringAttended'
    | 'workshopsAttended'
  group: 'Program Schedule Management' | 'Participant Engagement & Attendance'
  label: string
  actual: number
  target: number
}

export function computeParticipantWeekOpsRow(
  founder: OpsFounderLike,
  weekNumber: number,
  record: ParticipantWeekRecord | undefined,
  bookings: ParticipantBooking[]
): WeekOpsRow {
  const sched = getWeekScheduleDates(founder, weekNumber)
  const ops: WeekOpsTracking = record?.opsSheet ?? {}
  const mentorOptedIn = founder.mentorOptedIn !== false

  const activeForWeek = bookings.filter(
    (b) => b.participantId === founder.id && b.weekNumber === weekNumber && b.status !== 'Cancelled'
  )
  const workshopBooking = activeForWeek.find((b) => b.bookingType === 'workshop') ?? null
  const mentoringBooking = activeForWeek.find((b) => b.bookingType === 'mentoring') ?? null
  const interactiveBooking = activeForWeek.find((b) => b.bookingType === 'guest_speaker') ?? null

  const materialSent =
    ops.assignmentMaterialSent !== undefined && ops.assignmentMaterialSent !== null
      ? Boolean(ops.assignmentMaterialSent)
      : Boolean(record?.ddCompletedAt)
  const materialSentAt = ops.assignmentMaterialSentAt ?? record?.ddCompletedAt ?? null

  const additionalMaterialSent = Boolean(ops.additionalMaterialSent)
  const additionalMaterialSentAt = ops.additionalMaterialSentAt ?? null

  const assignmentSubmitted = Boolean(record?.saSubmittedAt || (record?.submissions?.length ?? 0) > 0)
  const assignmentSubmittedAt =
    record?.saSubmittedAt ?? record?.submissions?.[0]?.submittedAt ?? null
  const assignmentTimely = Boolean(
    assignmentSubmitted &&
      assignmentSubmittedAt &&
      assignmentSubmittedAt.slice(0, 10) <= sched.wednesdayDate
  )

  const mentoringBooked = Boolean(record?.bmBookedAt || mentoringBooking)
  const mentoringBookedAt = record?.bmBookedAt ?? mentoringBooking?.createdAt ?? null
  const mentoringBookedTimely = Boolean(
    mentoringBooked &&
      mentoringBookedAt &&
      mentoringBookedAt.slice(0, 10) <= sched.thursdayDate
  )
  const mentoringStatus = resolveAttendanceStatus(record?.mAttended, record?.mAttendanceStatus)
  const mentoringAttended = mentoringStatus === 'Attended'

  const workshopBooked = Boolean(record?.bwBookedAt || workshopBooking)
  const workshopBookedAt = record?.bwBookedAt ?? workshopBooking?.createdAt ?? null
  const workshopBookedTimely = Boolean(
    workshopBooked &&
      workshopBookedAt &&
      workshopBookedAt.slice(0, 10) <= sched.workshopDate
  )
  const workshopStatus = resolveAttendanceStatus(record?.wAttended, record?.wAttendanceStatus)
  const workshopAttended = workshopStatus === 'Attended'

  const interactiveBooked = Boolean(record?.iBookedAt || interactiveBooking)
  const interactiveStatus = resolveAttendanceStatus(
    record?.iAttended ?? interactiveBooking?.status === 'Attended',
    record?.iAttendanceStatus
  )
  const interactiveAttended = interactiveStatus === 'Attended'

  const coreCommsFields = [
    ops.commsAssignmentInitialSentAt,
    ops.commsWorkshopInitialSentAt,
    ...(mentorOptedIn ? [ops.commsMentoringInitialSentAt] : []),
  ]
  const commsDoneCount = [
    ops.commsAssignmentInitialSentAt,
    ops.commsAssignmentReminder1SentAt,
    ops.commsAssignmentReminder2SentAt,
    ops.commsMentoringInitialSentAt,
    ops.commsMentoringReminder1SentAt,
    ops.commsMentoringReminder2SentAt,
    ops.commsWorkshopInitialSentAt,
    ops.commsWorkshopReminder1SentAt,
    ops.commsWorkshopReminder2SentAt,
    ops.commsGuestSpeakerEmailSentAt,
  ].filter(Boolean).length
  const commsTargetCount = mentorOptedIn ? 3 : 2
  const commsTimely = coreCommsFields.every(Boolean)

  const rescheduledBookings = activeForWeek.filter(
    (b) => Boolean(b.rescheduledAt) || (b.rescheduleHistory?.length ?? 0) > 0 || b.status === 'Rescheduled'
  )

  return {
    weekNumber,
    weekStartDate: sched.weekStartDate,
    assignmentDeadlineDate: sched.wednesdayDate,
    workshopDate: sched.workshopDate,
    workshopDayName: sched.workshopDayName,
    displayRange: sched.displayRange,
    mentorOptedIn,
    materialSent,
    materialSentAt,
    additionalMaterialSent,
    additionalMaterialSentAt,
    assignmentSubmitted,
    assignmentSubmittedAt,
    assignmentTimely,
    submissionsCount: record?.submissions?.length ?? 0,
    additionalMaterialCompleted: Boolean(ops.additionalMaterialCompleted),
    additionalMaterialCompletedAt: ops.additionalMaterialCompletedAt ?? null,
    mentoringBooking,
    mentoringBooked,
    mentoringBookedAt,
    mentoringBookedTimely,
    mentoringClickedAt: record?.hsMentoringClickedAt ?? null,
    mentoringStatus,
    mentoringAttended,
    mentoringAttendedAt: record?.mAttendedAt ?? null,
    mentoringFeedbackSent: Boolean(ops.mentoringFeedbackSent),
    workshopBooking,
    workshopBooked,
    workshopBookedAt,
    workshopBookedTimely,
    workshopClickedAt: record?.hsWorkshopClickedAt ?? null,
    workshopStatus,
    workshopAttended,
    workshopAttendedAt: record?.wAttendedAt ?? null,
    workshopFeedbackSent: Boolean(ops.workshopFeedbackSent),
    interactiveBooking,
    interactiveBooked,
    interactiveAttended,
    interactiveStatus,
    recommendationsSent: Boolean(record?.rPublishedAt),
    recommendationsSentAt: record?.rPublishedAt ?? null,
    opsSheet: ops,
    commsDoneCount,
    commsTargetCount,
    commsTimely,
    rescheduledBookings,
  }
}

export function computeFounderOpsScorecard(
  founder: OpsFounderLike,
  allWeekRecords: ParticipantWeekRecord[],
  allBookings: ParticipantBooking[],
  totalWeeks = 8
): { rows: WeekOpsRow[]; metrics: OpsMetricRow[] } {
  const rows: WeekOpsRow[] = []
  const mentorOptedIn = founder.mentorOptedIn !== false

  for (let w = 1; w <= totalWeeks; w += 1) {
    const rec = allWeekRecords.find((r) => r.participantId === founder.id && r.weekNumber === w)
    rows.push(computeParticipantWeekOpsRow(founder, w, rec, allBookings))
  }

  const metrics: OpsMetricRow[] = [
    {
      key: 'commsTimely',
      group: 'Program Schedule Management',
      label: 'Number of Related Program Communications Sent Out Timely?',
      actual: rows.filter((r) => r.commsTimely).length,
      target: totalWeeks,
    },
    {
      key: 'assignmentsTimely',
      group: 'Program Schedule Management',
      label: 'Number of Weeks Where Assignment Work Was Submitted Timely?',
      actual: rows.filter((r) => r.assignmentTimely).length,
      target: totalWeeks,
    },
    {
      key: 'mentoringBookedTimely',
      group: 'Program Schedule Management',
      label: 'Number of Weeks Where a Mentoring Session Was Booked Timely?',
      actual: rows.filter((r) => r.mentoringBookedTimely).length,
      target: mentorOptedIn ? totalWeeks : 0,
    },
    {
      key: 'workshopsBookedTimely',
      group: 'Program Schedule Management',
      label: 'Number of Weeks Where a Workshop Session Was Booked Timely?',
      actual: rows.filter((r) => r.workshopBookedTimely).length,
      target: totalWeeks,
    },
    {
      key: 'assignmentsCompleted',
      group: 'Participant Engagement & Attendance',
      label: 'Number of Weekly Assignments Completed',
      actual: rows.filter((r) => r.assignmentSubmitted).length,
      target: totalWeeks,
    },
    {
      key: 'mentoringAttended',
      group: 'Participant Engagement & Attendance',
      label: 'Number of Mentoring Sessions Attended',
      actual: rows.filter((r) => r.mentoringAttended).length,
      target: mentorOptedIn ? totalWeeks : 0,
    },
    {
      key: 'workshopsAttended',
      group: 'Participant Engagement & Attendance',
      label: 'Number of Workshop Sessions Attended',
      actual: rows.filter((r) => r.workshopAttended).length,
      target: totalWeeks,
    },
  ]

  return { rows, metrics }
}

export function computeCohortOpsAggregate(
  founders: OpsFounderLike[],
  allWeekRecords: ParticipantWeekRecord[],
  allBookings: ParticipantBooking[],
  totalWeeks = 8
): OpsMetricRow[] {
  const scorecards = founders.map((f) =>
    computeFounderOpsScorecard(f, allWeekRecords, allBookings, totalWeeks)
  )
  const base = computeFounderOpsScorecard(
    {
      id: '__template__',
      name: '',
      title: '',
      company: '',
      email: '',
      startDate: '2026-12-14',
      mentorOptedIn: true,
    },
    [],
    [],
    totalWeeks
  ).metrics

  return base.map((templateMetric, idx) => ({
    ...templateMetric,
    actual: scorecards.reduce((sum, sc) => sum + (sc.metrics[idx]?.actual ?? 0), 0),
    target: scorecards.reduce((sum, sc) => sum + (sc.metrics[idx]?.target ?? 0), 0),
  }))
}

export function buildEngagementAttendanceCsv(
  founders: OpsFounderLike[],
  allWeekRecords: ParticipantWeekRecord[],
  allBookings: ParticipantBooking[]
): string {
  const lines: string[] = []
  const pushRow = (cells: Array<string | number | null | undefined>) => {
    lines.push(cells.map((c) => safeCsvCell(c ?? '')).join(','))
  }

  pushRow([
    '',
    '',
    '',
    '',
    'Program Communication Plan',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Participant Engagement & Attendance',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Consulting Team',
    '',
  ])

  pushRow([
    'Business Name',
    'Participant Name and Role',
    'Has Participant Opted to Have Mentor?',
    'Program Week',
    'Assignment Deadline',
    'Initial Email Assignment Sent',
    'Reminder 1 Assignment Sent',
    'Reminder 2 Assignment Sent',
    'Initial Email Mentoring Sent',
    'Reminder 1 Mentoring Sent',
    'Reminder 2 Mentoring Sent',
    'Initial Email Workshop Sent',
    'Reminder 1 Workshop Sent',
    'Reminder 2 Workshop Sent',
    'Guest Speaker Email / Agreed Date',
    'Weekly Assignment Material Sent?',
    'When Material Sent',
    'Additional Material Sent?',
    'Assignment Completed by Participant?',
    'When Submitted',
    'Additional Material Completed?',
    'Mentoring Session Booked?',
    'Mentoring Booking Date / Window',
    'Mentoring Session Attended / Status',
    'When Attended',
    'Mentoring Feedback Sent?',
    'Workshop Session Booked?',
    'Workshop Booking Date / Window',
    'Workshop Session Attended / Status',
    'When Attended',
    'Workshop Feedback Sent?',
    'Interactive Session Booked / Attended',
    'Consulting Recommendations Sent?',
    'When Recommendations Sent',
    'Reschedule History & Notes',
  ])

  for (const founder of founders) {
    const { rows, metrics } = computeFounderOpsScorecard(founder, allWeekRecords, allBookings, 8)
    rows.forEach((row, idx) => {
      const rescheduleSummary = [
        ...row.rescheduledBookings.map(
          (b) =>
            `${b.bookingType}: ${b.previousDate || '?'} (${b.previousTimeLabel || '?'}) -> ${b.date} (${b.timeLabel})${b.rescheduleReason ? ` [${b.rescheduleReason}]` : ''}`
        ),
        row.opsSheet.notes || '',
      ]
        .filter(Boolean)
        .join(' | ')

      pushRow([
        idx === 0 ? founder.company : '',
        idx === 0 ? `${founder.name}, ${founder.title}` : '',
        idx === 0 ? (founder.mentorOptedIn !== false ? 'Yes' : 'No') : '',
        `Week ${row.weekNumber} (${row.displayRange})`,
        isoToUkDate(row.assignmentDeadlineDate),
        isoToUkDate(row.opsSheet.commsAssignmentInitialSentAt),
        isoToUkDate(row.opsSheet.commsAssignmentReminder1SentAt),
        isoToUkDate(row.opsSheet.commsAssignmentReminder2SentAt),
        isoToUkDate(row.opsSheet.commsMentoringInitialSentAt),
        isoToUkDate(row.opsSheet.commsMentoringReminder1SentAt),
        isoToUkDate(row.opsSheet.commsMentoringReminder2SentAt),
        isoToUkDate(row.opsSheet.commsWorkshopInitialSentAt),
        isoToUkDate(row.opsSheet.commsWorkshopReminder1SentAt),
        isoToUkDate(row.opsSheet.commsWorkshopReminder2SentAt),
        [row.opsSheet.guestSpeakerName, isoToUkDate(row.opsSheet.commsGuestSpeakerEmailSentAt)]
          .filter(Boolean)
          .join(' '),
        row.materialSent ? 'Y' : 'N',
        isoToUkDate(row.materialSentAt),
        row.additionalMaterialSent ? 'Y' : 'N',
        row.assignmentSubmitted ? 'Y' : 'N',
        isoToUkDate(row.assignmentSubmittedAt),
        row.additionalMaterialCompleted ? 'Y' : 'N',
        row.mentoringBooked ? 'Y' : row.mentoringClickedAt ? 'HubSpot Opened' : 'N',
        row.mentoringBooking
          ? `${isoToUkDate(row.mentoringBooking.date)} ${row.mentoringBooking.timeLabel}`
          : isoToUkDate(row.mentoringBookedAt),
        row.mentoringStatus === 'Attended'
          ? 'Y'
          : row.mentoringStatus === 'Pending'
            ? 'Pending'
            : `N (${row.mentoringStatus})`,
        isoToUkDate(row.mentoringAttendedAt),
        row.mentoringFeedbackSent ? 'Y' : 'N',
        row.workshopBooked ? 'Y' : row.workshopClickedAt ? 'HubSpot Opened' : 'N',
        row.workshopBooking
          ? `${isoToUkDate(row.workshopBooking.date)} ${row.workshopBooking.timeLabel}`
          : isoToUkDate(row.workshopBookedAt),
        row.workshopStatus === 'Attended'
          ? 'Y'
          : row.workshopStatus === 'Pending'
            ? 'Pending'
            : `N (${row.workshopStatus})`,
        isoToUkDate(row.workshopAttendedAt),
        row.workshopFeedbackSent ? 'Y' : 'N',
        `${row.interactiveBooked ? 'Y' : 'N'} / ${row.interactiveAttended ? 'Y' : row.interactiveStatus}`,
        row.recommendationsSent ? 'Y' : 'N',
        isoToUkDate(row.recommendationsSentAt),
        rescheduleSummary,
      ])
    })

    for (const metric of metrics) {
      pushRow([`${metric.group}: ${metric.label}`, '', '', 'Actual', metric.actual])
      pushRow(['', '', '', 'Target', metric.target])
    }
    pushRow([])
  }

  const aggregate = computeCohortOpsAggregate(founders, allWeekRecords, allBookings, 8)
  pushRow(['Cohort Analysis', '', '', 'Weeks 1-8'])
  for (const metric of aggregate) {
    pushRow([`${metric.group}: ${metric.label}`, '', '', 'Actual', metric.actual])
    pushRow(['', '', '', 'Target', metric.target])
  }

  return lines.join('\n')
}
