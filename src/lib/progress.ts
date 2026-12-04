import type { Participant, ParticipantWeekRecord, ProgressTile, WeekProgressSummary } from './types'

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
  referenceDateIso: string
): WeekProgressSummary {
  const w = weekNumber
  const monday = addDaysIso(cohortStartDate, (w - 1) * 7)
  const tuesday = addDaysIso(monday, 1)
  const wednesday = addDaysIso(monday, 2)
  const thursday = addDaysIso(monday, 3)
  const friday = addDaysIso(monday, 4)
  const nextTuesday = addDaysIso(monday, 8)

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
      label: 'Book Mentoring (Opt-in)',
      description: 'Opt-in: Book a Wednesday or Thursday 1-to-1 mentoring slot via the mentoring booking link. Excluded from %.',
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
      label: 'Attend Mentoring (Opt-in)',
      description: 'Opt-in: Attend your booked Wednesday or Thursday weekly mentoring session. Excluded from %.',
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
      label: 'Attend Workshop',
      description: "Completed when you attend Friday's workshop.",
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
  const [sy, sm, sd] = participant.startDate.split('-').map(Number)
  const [ry, rm, rd] = referenceDateIso.split('-').map(Number)
  const startMs = Date.UTC(sy, sm - 1, sd)
  const refMs = Date.UTC(ry, rm - 1, rd)
  const diffDays = Math.floor((refMs - startMs) / (1000 * 60 * 60 * 24))
  if (diffDays < 0) return 1
  const week = Math.floor(diffDays / 7) + 1
  return Math.min(8, Math.max(1, week))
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
    return computeWeekProgress(weekNumber, participant.startDate, rec, referenceDateIso)
  })

  const totalCoreCompleted = weeks.reduce((acc, w) => acc + w.completedCoreCount, 0)
  const overallPercent = Math.round((totalCoreCompleted / 40) * 100)
  const completedWeeksCount = weeks.filter((w) => w.percent === 100).length

  return { overallPercent, completedWeeksCount, weeks }
}

/**
 * Sequential Cohort Progression Rule:
 * - Week 1 is always visible/active once cohort starts (week1Monday <= referenceDate).
 * - Week N (2..8) becomes visible & unlocked ONLY after Week N-1 reaches 100% completion.
 */
export function isWeekSequentiallyUnlocked(
  weekNumber: number,
  weekSummaries: WeekProgressSummary[]
): boolean {
  if (weekNumber <= 1) return true
  const prevSummary = weekSummaries.find((s) => s.weekNumber === weekNumber - 1)
  return prevSummary?.percent === 100
}
