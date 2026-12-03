import type { WeekWithProgress } from '@/components/portal-context'
import type { ParticipantBooking, ParticipantWeekRecord, ProgramWeek } from './types'

export function normalizeText(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase()
}

export function matchesSearch(query: string, fields: Array<string | number | null | undefined>): boolean {
  const needle = normalizeText(query)
  if (!needle) return true
  const tokens = needle.split(/\s+/).filter(Boolean)
  const haystack = fields
    .filter((f) => f !== null && f !== undefined)
    .map((f) => String(f).toLowerCase())
    .join(' ')
  return tokens.every((t) => haystack.includes(t))
}

export type TileFilterCode = 'all' | 'DD' | 'SA' | 'BW' | 'W' | 'R' | 'OPT_IN'

export function isTilePendingByCode(
  week: Pick<WeekWithProgress, 'weekNumber' | 'progress'>,
  tileCode: Exclude<TileFilterCode, 'all'>
): boolean {
  const tiles = week.progress.tiles
  if (tileCode === 'OPT_IN') {
    const bm = tiles.find((t) => t.key.endsWith('BM*'))
    const m = tiles.find((t) => t.key.endsWith('M*'))
    return Boolean((bm && !bm.completed) || (m && !m.completed))
  }
  const suffixMap: Record<Exclude<TileFilterCode, 'all' | 'OPT_IN'>, string> = {
    DD: 'DD',
    SA: 'SA',
    BW: 'BW',
    W: 'W',
    R: 'R',
  }
  const target = tiles.find((t) => t.key.endsWith(suffixMap[tileCode]))
  return target ? !target.completed : false
}

export function getWeekStatusBucket(
  week: WeekWithProgress
): 'complete' | 'recommendations_ready' | 'action_due' | 'in_progress' | 'not_started' {
  if (week.progress.percent === 100) return 'complete'
  if (Boolean(week.record?.recommendation)) return 'recommendations_ready'
  const hasDuePendingCore = week.progress.tiles.some(
    (t) => t.kind === 'core' && !t.completed && t.dueDate
  )
  if (week.progress.completedCoreCount === 0 && !week.record?.bmBookedAt) {
    return 'not_started'
  }
  if (hasDuePendingCore) return 'action_due'
  return 'in_progress'
}

export function getNextPendingAction(weeks: WeekWithProgress[]): {
  weekNumber: number
  weekTitle: string
  tileCode: string
  tileLabel: string
  dueDate: string
  kind: 'core' | 'opt_in'
} | null {
  for (const w of weeks) {
    const nextCore = w.progress.tiles.find((t) => t.kind === 'core' && !t.completed)
    if (nextCore) {
      return {
        weekNumber: w.weekNumber,
        weekTitle: w.title,
        tileCode: nextCore.code,
        tileLabel: nextCore.label,
        dueDate: nextCore.dueDate,
        kind: 'core',
      }
    }
  }
  for (const w of weeks) {
    const nextOpt = w.progress.tiles.find((t) => t.kind === 'opt_in' && !t.completed)
    if (nextOpt) {
      return {
        weekNumber: w.weekNumber,
        weekTitle: w.title,
        tileCode: nextOpt.code,
        tileLabel: nextOpt.label,
        dueDate: nextOpt.dueDate,
        kind: 'opt_in',
      }
    }
  }
  return null
}

export function computeFounderMetrics(weeks: WeekWithProgress[]) {
  const assignmentsSubmitted = weeks.filter((w) => (w.record?.submissions?.length ?? 0) > 0).length
  const recommendationsReady = weeks.filter((w) => Boolean(w.record?.recommendation)).length
  const materialsDownloaded = weeks.filter((w) => Boolean(w.record?.ddCompletedAt)).length
  const workshopsAttended = weeks.filter((w) => Boolean(w.record?.wAttended)).length
  const optInCount = weeks.reduce((acc, w) => acc + w.progress.optInCompletedCount, 0)
  const familiarityValues = weeks
    .map((w) => w.record?.questionnaireResponse?.averageFamiliarity)
    .filter((v): v is number => typeof v === 'number' && v > 0)
  const avgFamiliarity =
    familiarityValues.length > 0
      ? Number((familiarityValues.reduce((a, b) => a + b, 0) / familiarityValues.length).toFixed(1))
      : null

  return {
    assignmentsSubmitted,
    recommendationsReady,
    materialsDownloaded,
    workshopsAttended,
    optInCount,
    avgFamiliarity,
  }
}

export type ReviewQueueStage =
  | 'all'
  | 'needs_recommendation'
  | 'submission_pending_review'
  | 'needs_attendance'
  | 'low_familiarity'
  | 'reviewed'

export interface ReviewQueueEntry {
  key: string
  participantId: string
  participantName: string
  company: string
  sector: string
  stage: string
  weekNumber: number
  weekTitle: string
  consultingPillar: string
  record: ParticipantWeekRecord | null
  hasSubmission: boolean
  hasRecommendation: boolean
  wAttended: boolean
  mAttended: boolean
  avgFamiliarity: number | null
  queueStage: Exclude<ReviewQueueStage, 'all'>
}

export function buildReviewQueueEntries(params: {
  founders: Array<{
    id: string
    name: string
    company: string
    sector: string
    stage: string
  }>
  weeks: ProgramWeek[]
  allWeekRecords: ParticipantWeekRecord[]
}): ReviewQueueEntry[] {
  const out: ReviewQueueEntry[] = []
  for (const founder of params.founders) {
    for (const week of params.weeks) {
      const rec =
        params.allWeekRecords.find(
          (r) => r.participantId === founder.id && r.weekNumber === week.weekNumber
        ) ?? null
      const hasSubmission = (rec?.submissions?.length ?? 0) > 0
      const hasRecommendation = Boolean(rec?.recommendation)
      const wAttended = Boolean(rec?.wAttended)
      const mAttended = Boolean(rec?.mAttended)
      const avgFamiliarity = rec?.questionnaireResponse?.averageFamiliarity ?? null

      let queueStage: Exclude<ReviewQueueStage, 'all'> = 'needs_attendance'
      if (hasRecommendation) {
        queueStage = 'reviewed'
      } else if (hasSubmission && wAttended) {
        queueStage = 'needs_recommendation'
      } else if (hasSubmission) {
        queueStage = 'submission_pending_review'
      } else if (avgFamiliarity !== null && avgFamiliarity < 3.5) {
        queueStage = 'low_familiarity'
      } else if (rec?.bwBookedAt || rec?.bmBookedAt || rec?.ddCompletedAt) {
        queueStage = 'needs_attendance'
      } else {
        continue
      }

      out.push({
        key: `${founder.id}:${week.weekNumber}`,
        participantId: founder.id,
        participantName: founder.name,
        company: founder.company,
        sector: founder.sector,
        stage: founder.stage,
        weekNumber: week.weekNumber,
        weekTitle: week.title,
        consultingPillar: week.consultingPillar,
        record: rec,
        hasSubmission,
        hasRecommendation,
        wAttended,
        mAttended,
        avgFamiliarity,
        queueStage,
      })
    }
  }
  return out
}

export function filterBookingsList(
  bookings: ParticipantBooking[],
  opts: {
    query?: string
    bookingType?: string
    status?: string
    weekFilter?: string
    participantMap?: Record<string, { name: string; company: string }>
  }
): ParticipantBooking[] {
  return bookings.filter((b) => {
    if (opts.bookingType && opts.bookingType !== 'all' && b.bookingType !== opts.bookingType) {
      return false
    }
    if (opts.status && opts.status !== 'all' && b.status !== opts.status) {
      return false
    }
    if (opts.weekFilter && opts.weekFilter !== 'all') {
      const wn = Number(opts.weekFilter)
      if (!Number.isNaN(wn) && b.weekNumber !== wn) return false
    }
    if (opts.query) {
      const founderInfo = opts.participantMap?.[b.participantId]
      return matchesSearch(opts.query, [
        b.title,
        b.hostName,
        b.topicNotes,
        b.date,
        b.bookingType,
        founderInfo?.name,
        founderInfo?.company,
      ])
    }
    return true
  })
}

export function triggerCsvDownload(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (cell: string | number) => `"${String(cell ?? '').replace(/"/g, '""')}"`
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
