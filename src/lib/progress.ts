import type {
  Participant,
  ParticipantWeekRecord,
  ProgressTile,
  RolloutLockMode,
  WeekProgressSummary,
  WeekScheduleOverride,
} from './types'

export const DEFAULT_COHORT_START_ISO = '2026-12-14'
export const DEFAULT_ROLLOUT_LOCK_ISO = '2026-12-14'

export const HUBSPOT_BOOKING_LINKS = {
  mentoring: 'https://meetings-eu1.hubspot.com/shruti-sharma/mentoring-scheduler-accelerator',
  workshop2026:
    'https://meetings-eu1.hubspot.com/shruti-sharma/accelerator-workshop-scheduler?uuid=246d93ca-4bd2-4875-a67d-c0c3b8d1f361',
  workshop2027: 'https://meetings-eu1.hubspot.com/shruti-sharma/accelerator-workshop-scheduler-2027',
} as const

export function resolveWorkshopBookingLink(
  settings: { workshopBookingLink?: string; workshopBookingLink2027?: string } | undefined,
  workshopIsoDate?: string | null
): string {
  const link2026 =
    settings?.workshopBookingLink && !settings.workshopBookingLink.includes('calendly.com')
      ? settings.workshopBookingLink
      : HUBSPOT_BOOKING_LINKS.workshop2026
  const link2027 =
    settings?.workshopBookingLink2027 && !settings.workshopBookingLink2027.includes('calendly.com')
      ? settings.workshopBookingLink2027
      : HUBSPOT_BOOKING_LINKS.workshop2027

  if (workshopIsoDate && Number(workshopIsoDate.slice(0, 4)) >= 2027) {
    return link2027
  }
  return link2026
}

/**
 * Returns whole calendar day difference (toIso - fromIso).
 */
export function diffDaysIso(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split('-').map(Number)
  const [y2, m2, d2] = toIso.split('-').map(Number)
  const t1 = Date.UTC(y1, m1 - 1, d1)
  const t2 = Date.UTC(y2, m2 - 1, d2)
  return Math.round((t2 - t1) / 86_400_000)
}

/**
 * Adds `days` to an ISO YYYY-MM-DD string in UTC to avoid DST shifts.
 */
export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  dt.setUTCDate(dt.getUTCDate() + days)
  return dt.toISOString().slice(0, 10)
}

export function getTodayIso(referenceDateOverride?: string | null): string {
  if (referenceDateOverride && /^\d{4}-\d{2}-\d{2}$/.test(referenceDateOverride)) {
    return referenceDateOverride
  }
  return new Date().toISOString().slice(0, 10)
}

/**
 * Builds the 8-week schedule for a given Monday startDate.
 * When starting Monday 2026-12-14, Week 2 spans UK Christmas Day (25 Dec) & New Year's Day (1 Jan),
 * so Week 2 extends by 3 working days (21–30/12 Wednesday) with the live workshop on Wed 30 Dec,
 * shifting Weeks 3–8 cleanly to Jan 4 – Feb 12 (9 calendar weeks total).
 */
export function buildHolidayAwareSchedule(startDateIso: string): {
  programWeeksCount: number
  schedules: Record<number, WeekScheduleOverride>
} {
  if (startDateIso === '2026-12-14') {
    return {
      programWeeksCount: 9,
      schedules: {
        1: { startDate: '2026-12-14', workshopDate: '2026-12-18', displayRange: '14–18/12 Friday' },
        2: { startDate: '2026-12-21', workshopDate: '2026-12-30', displayRange: '21–30/12 Wednesday' },
        3: { startDate: '2027-01-04', workshopDate: '2027-01-08', displayRange: '4–8/1 Friday' },
        4: { startDate: '2027-01-11', workshopDate: '2027-01-15', displayRange: '11–15/1 Friday' },
        5: { startDate: '2027-01-18', workshopDate: '2027-01-22', displayRange: '18–22/1 Friday' },
        6: { startDate: '2027-01-25', workshopDate: '2027-01-29', displayRange: '25–29/1 Friday' },
        7: { startDate: '2027-02-01', workshopDate: '2027-02-05', displayRange: '1–5/2 Friday' },
        8: { startDate: '2027-02-08', workshopDate: '2027-02-12', displayRange: '8–12/2 Friday' },
      },
    }
  }

  if (startDateIso === '2026-12-07') {
    return {
      programWeeksCount: 9,
      schedules: {
        1: { startDate: '2026-12-07', workshopDate: '2026-12-11', displayRange: '7–11/12 Friday' },
        2: { startDate: '2026-12-14', workshopDate: '2026-12-18', displayRange: '14–18/12 Friday' },
        3: { startDate: '2026-12-21', workshopDate: '2026-12-30', displayRange: '21–30/12 Wednesday' },
        4: { startDate: '2027-01-04', workshopDate: '2027-01-08', displayRange: '4–8/1 Friday' },
        5: { startDate: '2027-01-11', workshopDate: '2027-01-15', displayRange: '11–15/1 Friday' },
        6: { startDate: '2027-01-18', workshopDate: '2027-01-22', displayRange: '18–22/1 Friday' },
        7: { startDate: '2027-01-25', workshopDate: '2027-01-29', displayRange: '25–29/1 Friday' },
        8: { startDate: '2027-02-01', workshopDate: '2027-02-05', displayRange: '1–5/2 Friday' },
      },
    }
  }

  const schedules: Record<number, WeekScheduleOverride> = {}
  let weekOffsetDays = 0
  let totalWeeks = 8

  for (let w = 1; w <= 8; w += 1) {
    const mon = addDaysIso(startDateIso, weekOffsetDays)
    const fri = addDaysIso(mon, 4)
    const mmDdFri = fri.slice(5)
    // Automatically skip Christmas Day (12-25) & New Year's Day (01-01) bank-holiday Fridays
    if (mmDdFri === '12-25' || mmDdFri === '01-01') {
      const wed = addDaysIso(mon, 9) // Wednesday of following week (+3 working days)
      schedules[w] = {
        startDate: mon,
        workshopDate: wed,
        displayRange: `${Number(mon.slice(8))}–${Number(wed.slice(8))}/${Number(wed.slice(5, 7))} Wednesday`,
      }
      weekOffsetDays += 14
      totalWeeks += 1
    } else {
      schedules[w] = {
        startDate: mon,
        workshopDate: fri,
        displayRange: `${Number(mon.slice(8))}–${Number(fri.slice(8))}/${Number(fri.slice(5, 7))} Friday`,
      }
      weekOffsetDays += 7
    }
  }

  return { programWeeksCount: Math.min(10, totalWeeks), schedules }
}

export function getWeekScheduleDates(
  participant: Pick<Participant, 'startDate' | 'customWeekSchedules'>,
  weekNumber: number
): {
  weekStartDate: string
  workshopDate: string
  workshopDayName: string
  displayRange: string
  tuesdayDate: string
  wednesdayDate: string
  thursdayDate: string
  reviewTuesdayDate: string
} {
  const auto = buildHolidayAwareSchedule(participant.startDate).schedules[weekNumber]
  const custom = participant.customWeekSchedules?.[weekNumber]
  const weekStartDate = custom?.startDate ?? auto?.startDate ?? addDaysIso(participant.startDate, (weekNumber - 1) * 7)
  const workshopDate = custom?.workshopDate ?? auto?.workshopDate ?? addDaysIso(weekStartDate, 4)
  const workshopUtcDay = new Date(`${workshopDate}T12:00:00Z`).getUTCDay()
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const workshopDayName = dayNames[workshopUtcDay] || 'Friday'
  const displayRange = custom?.displayRange ?? auto?.displayRange ?? `${formatShortDate(weekStartDate)} – ${formatShortDate(workshopDate)}`

  return {
    weekStartDate,
    workshopDate,
    workshopDayName,
    displayRange,
    tuesdayDate: addDaysIso(weekStartDate, 1),
    wednesdayDate: addDaysIso(weekStartDate, 2),
    thursdayDate: addDaysIso(weekStartDate, 3),
    reviewTuesdayDate: workshopUtcDay === 3 ? addDaysIso(workshopDate, 6) : addDaysIso(weekStartDate, 8),
  }
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

export function formatFullDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/**
 * Computes Panagiotis's exact 13-tile Core Progress Bar for a given week (1..8):
 *
 * 1.  {w}D  (Monday)           — completed when Monday of Week w has ended
 * 2.  {w}DD                    — completed when founder downloads Week w program material (Mon)
 * 3.  {w}D  (Tuesday)          — completed when Tuesday of Week w has ended
 * 4.  {w}BM*                   — OPT-IN: Book weekly mentoring session (by Tue) [NOT counted in %]
 * 5.  {w}D  (Wednesday)        — completed when Wednesday of Week w has ended
 * 6.  {w}M*                    — OPT-IN: Attend weekly mentoring session [NOT counted in %]
 * 7.  {w}SA                    — completed when founder submits weekly assignment (by Wed)
 * 8.  {w}D  (Thursday)         — completed when Thursday of Week w has ended
 * 9.  {w}BW                    — completed when founder books Friday's workshop (by Thu)
 * 10. {w}D  (Friday)           — completed when Friday of Week w has ended
 * 11. {w}W                     — completed when founder attends Friday's workshop
 * 12. {w}D  (Following Tue)    — completed when Tuesday of following week has ended
 * 13. {w}R                     — completed when founder receives consulting recommendations (Following Tue)
 *
 * Percentage calculation:
 *   BM* and M* are excluded from the progress bar %.
 *   If all core activities (DD, SA, BW, W, R) are completed -> 100%.
 */
export function computeWeekProgress(
  weekNumber: number,
  cohortStartDate: string,
  record: ParticipantWeekRecord | undefined,
  referenceDateIso: string,
  customWeekSchedules?: Record<number, WeekScheduleOverride>
): WeekProgressSummary {
  const sched = getWeekScheduleDates(
    { startDate: cohortStartDate, customWeekSchedules },
    weekNumber
  )
  const monday = sched.weekStartDate
  const tuesday = sched.tuesdayDate
  const wednesday = sched.wednesdayDate
  const thursday = sched.thursdayDate
  const friday = sched.workshopDate
  const nextTuesday = sched.reviewTuesdayDate

  const w = weekNumber
  const dayEnded = (isoDay: string) => referenceDateIso > isoDay
  const isToday = (isoDay: string) => referenceDateIso === isoDay

  const ddDone = Boolean(record?.ddCompletedAt)
  const bmDone = Boolean(record?.bmBookedAt)
  const mDone = Boolean(record?.mAttended)
  const saDone = Boolean(record?.saSubmittedAt)
  const bwDone = Boolean(record?.bwBookedAt)
  const wDone = Boolean(record?.wAttended)
  const rDone = Boolean(record?.rPublishedAt)

  const tiles: ProgressTile[] = [
    {
      key: `${w}D-mon`,
      code: `${w}D`,
      kind: 'day',
      countedInPercent: false,
      dayGroup: 'Monday',
      label: 'Monday Elapsed',
      description: 'Completed automatically when Monday of this week ends (precedes material download).',
      dueDate: monday,
      completed: dayEnded(monday),
      isToday: isToday(monday),
      completedAt: dayEnded(monday) ? monday : null,
    },
    {
      key: `${w}DD`,
      code: `${w}DD`,
      kind: 'core',
      countedInPercent: true,
      dayGroup: 'Monday',
      label: 'Download Material',
      description: 'Completed when you download the Week program material (normally on Monday).',
      dueDate: monday,
      completed: ddDone,
      isToday: isToday(monday),
      completedAt: record?.ddCompletedAt ?? null,
      actionAnchor: '#downloads',
    },
    {
      key: `${w}D-tue`,
      code: `${w}D`,
      kind: 'day',
      countedInPercent: false,
      dayGroup: 'Tuesday',
      label: 'Tuesday Elapsed',
      description: 'Completed automatically when Tuesday of this week ends.',
      dueDate: tuesday,
      completed: dayEnded(tuesday),
      isToday: isToday(tuesday),
      completedAt: dayEnded(tuesday) ? tuesday : null,
    },
    {
      key: `${w}BM*`,
      code: `${w}BM*`,
      kind: 'opt_in',
      countedInPercent: false,
      dayGroup: 'Tuesday',
      label: 'Book Session with Mentor',
      description: 'Optional: Book a Tuesday–Thursday 1-to-1 mentoring session via Calendar. Not counted in Weekly Milestones.',
      dueDate: wednesday,
      completed: bmDone,
      isToday: isToday(tuesday),
      completedAt: record?.bmBookedAt ?? null,
      actionAnchor: '#sessions',
    },
    {
      key: `${w}D-wed`,
      code: `${w}D`,
      kind: 'day',
      countedInPercent: false,
      dayGroup: 'Wednesday',
      label: 'Wednesday Elapsed',
      description: 'Completed automatically when Wednesday of this week ends.',
      dueDate: wednesday,
      completed: dayEnded(wednesday),
      isToday: isToday(wednesday),
      completedAt: dayEnded(wednesday) ? wednesday : null,
    },
    {
      key: `${w}M*`,
      code: `${w}M*`,
      kind: 'opt_in',
      countedInPercent: false,
      dayGroup: 'Wednesday',
      label: 'Mentoring Session',
      description: 'Optional: Attend your booked Tuesday–Thursday 1-to-1 mentoring session. Not counted in Weekly Milestones.',
      dueDate: wednesday,
      completed: mDone,
      isToday: isToday(wednesday),
      completedAt: record?.mAttendedAt ?? null,
      actionAnchor: '#sessions',
    },
    {
      key: `${w}SA`,
      code: `${w}SA`,
      kind: 'core',
      countedInPercent: true,
      dayGroup: 'Wednesday',
      label: 'Submit Assignment',
      description: 'Completed when you submit your weekly assignment / presentation (normally by Wednesday).',
      dueDate: wednesday,
      completed: saDone,
      isToday: isToday(wednesday),
      completedAt: record?.saSubmittedAt ?? null,
      actionAnchor: '#assignment',
    },
    {
      key: `${w}D-thu`,
      code: `${w}D`,
      kind: 'day',
      countedInPercent: false,
      dayGroup: 'Thursday',
      label: 'Thursday Elapsed',
      description: 'Completed automatically when Thursday of this week ends.',
      dueDate: thursday,
      completed: dayEnded(thursday),
      isToday: isToday(thursday),
      completedAt: dayEnded(thursday) ? thursday : null,
    },
    {
      key: `${w}BW`,
      code: `${w}BW`,
      kind: 'core',
      countedInPercent: true,
      dayGroup: 'Thursday',
      label: 'Book Friday Workshop',
      description: "Completed when you book your attendance to Friday's workshop (normally by Thursday).",
      dueDate: thursday,
      completed: bwDone,
      isToday: isToday(thursday),
      completedAt: record?.bwBookedAt ?? null,
      actionAnchor: '#sessions',
    },
    {
      key: `${w}D-fri`,
      code: `${w}D`,
      kind: 'day',
      countedInPercent: false,
      dayGroup: 'Friday',
      label: 'Friday Elapsed',
      description: 'Completed automatically when Friday of this week ends.',
      dueDate: friday,
      completed: dayEnded(friday),
      isToday: isToday(friday),
      completedAt: dayEnded(friday) ? friday : null,
    },
    {
      key: `${w}W`,
      code: `${w}W`,
      kind: 'core',
      countedInPercent: true,
      dayGroup: 'Friday',
      label: 'Workshop',
      description: 'Completed when you attend the cohort workshop.',
      dueDate: friday,
      completed: wDone,
      isToday: isToday(friday),
      completedAt: record?.wAttendedAt ?? null,
      actionAnchor: '#sessions',
    },
    {
      key: `${w}D-next-tue`,
      code: `${w}D`,
      kind: 'day',
      countedInPercent: false,
      dayGroup: 'Following Tuesday',
      label: 'Review Tue Elapsed',
      description: 'Completed automatically when Tuesday of the following week ends.',
      dueDate: nextTuesday,
      completed: dayEnded(nextTuesday),
      isToday: isToday(nextTuesday),
      completedAt: dayEnded(nextTuesday) ? nextTuesday : null,
    },
    {
      key: `${w}R`,
      code: `${w}R`,
      kind: 'core',
      countedInPercent: true,
      dayGroup: 'Following Tuesday',
      label: 'Consulting Recommendations',
      description:
        'Completed when you receive Eupnea consulting recommendations (normally Tuesday following your assignment & Friday workshop).',
      dueDate: nextTuesday,
      completed: rDone,
      isToday: isToday(nextTuesday),
      completedAt: record?.rPublishedAt ?? null,
      actionAnchor: '#recommendations',
    },
  ]

  const coreTiles = tiles.filter((t) => t.kind === 'core')
  const completedCoreCount = coreTiles.filter((t) => t.completed).length
  const totalCoreCount = coreTiles.length // 5
  const percent = Math.round((completedCoreCount / totalCoreCount) * 100)

  const dayTiles = tiles.filter((t) => t.kind === 'day')
  const completedDayCount = dayTiles.filter((t) => t.completed).length
  const optInCompletedCount = tiles.filter((t) => t.kind === 'opt_in' && t.completed).length

  return {
    weekNumber,
    tiles,
    completedCoreCount,
    totalCoreCount,
    percent,
    completedDayCount,
    totalDayCount: dayTiles.length,
    optInCompletedCount,
  }
}

export function getParticipantCurrentWeek(participant: Participant, referenceDateIso: string): number {
  let latestOpen = 1
  for (let w = 1; w <= 8; w += 1) {
    const sched = getWeekScheduleDates(participant, w)
    if (sched.weekStartDate <= referenceDateIso) {
      latestOpen = w
    }
  }
  return latestOpen
}

export function computeOverallProgramPercent(
  participant: Participant,
  records: ParticipantWeekRecord[],
  referenceDateIso: string
): {
  overallPercent: number
  completedWeeksCount: number
  weeks: WeekProgressSummary[]
} {
  const weeks = Array.from({ length: 8 }, (_, idx) => {
    const weekNumber = idx + 1
    const rec = records.find((r) => r.participantId === participant.id && r.weekNumber === weekNumber)
    return computeWeekProgress(
      weekNumber,
      participant.startDate,
      rec,
      referenceDateIso,
      participant.customWeekSchedules
    )
  })

  const totalCoreCompleted = weeks.reduce((acc, w) => acc + w.completedCoreCount, 0)
  const overallPercent = Math.round((totalCoreCompleted / 40) * 100)
  const completedWeeksCount = weeks.filter((w) => w.percent === 100).length

  return { overallPercent, completedWeeksCount, weeks }
}

/**
 * Determines whether all 8 weeks are currently manually opened for pre-rollout review/setup:
 * - 'lock_schedule' (default): strictly unlocks Week 1 on 2026-12-14 and subsequent weeks on their scheduled Mondays, independent of assignment completion.
 * - 'open_all': keeps all 8 weeks open manually (Admin preview override).
 * - 'auto': keeps all weeks open before rolloutLockDate and enforces Monday schedule on/after rolloutLockDate.
 */
export function isPreRolloutOpenAll(
  referenceDateIso: string,
  settings?: { rolloutLockDate?: string | null; rolloutMode?: RolloutLockMode }
): boolean {
  const mode = settings?.rolloutMode ?? 'lock_schedule'
  if (mode === 'open_all') return true
  if (mode === 'lock_schedule') return false
  const rolloutIso = settings?.rolloutLockDate || DEFAULT_ROLLOUT_LOCK_ISO
  return referenceDateIso < rolloutIso
}

/**
 * Time-Based Monday Unlock Rule:
 * - Program Admins (`role === 'admin'`) always retain full access to inspect & upload materials across Weeks 1–8.
 * - Participating founders unlock Week 1 from cohort launch Monday (`weekStartDate <= referenceDateIso`, default `2026-12-14`)
 *   and subsequent weeks automatically on each scheduled Monday regardless of prior assignment submissions.
 */
export function isWeekUnlockedBySchedule(
  weekStartDate: string,
  referenceDateIso: string,
  settings?: { rolloutLockDate?: string | null; rolloutMode?: RolloutLockMode },
  role?: 'founder' | 'admin'
): boolean {
  if (role === 'admin') {
    return true
  }
  if (isPreRolloutOpenAll(referenceDateIso, settings)) {
    return true
  }
  return weekStartDate <= referenceDateIso
}
