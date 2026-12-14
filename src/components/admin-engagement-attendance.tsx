'use client'

import React, { useMemo, useState } from 'react'
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Search,
  Users,
} from 'lucide-react'
import type { AdminFounderOverview } from './portal-context'
import {
  RescheduleSessionPanel,
  type RescheduleSubmitPayload,
} from './reschedule-session-panel'
import {
  ATTENDANCE_STATUS_OPTIONS,
  computeCohortOpsAggregate,
  computeFounderOpsScorecard,
  isoToUkDate,
  isRescheduledStatus,
  type WeekOpsRow,
} from '@/lib/ops-tracker'
import { formatShortDate } from '@/lib/progress'
import type {
  ParticipantBooking,
  ParticipantWeekRecord,
  SessionAttendanceStatus,
  WeekOpsTracking,
} from '@/lib/types'

interface AdminEngagementAttendanceProps {
  founders: AdminFounderOverview[]
  allWeekRecords: ParticipantWeekRecord[]
  allBookings: ParticipantBooking[]
  onRefresh: () => Promise<void>
}

type SheetViewMode = 'founder_sheet' | 'cohort_week'

const SHORT_METRIC_LABELS: Record<string, string> = {
  commsTimely: 'Comms Sent Timely',
  assignmentsTimely: 'Assignments Timely',
  mentoringBookedTimely: 'Mentoring Booked',
  workshopsBookedTimely: 'Workshops Booked',
  assignmentsCompleted: 'Assignments Done',
  mentoringAttended: 'Mentoring Attended',
  workshopsAttended: 'Workshops Attended',
}

function statusBadgeStyle(status: SessionAttendanceStatus): string {
  if (status === 'Attended') {
    return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
  }
  if (isRescheduledStatus(status)) {
    return 'border-amber-500/45 bg-amber-500/15 text-amber-800 dark:text-amber-300'
  }
  if (status === 'No-Show') {
    return 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
  }
  return 'border-border bg-background text-muted-foreground'
}

export function AdminEngagementAttendance({
  founders,
  allWeekRecords,
  allBookings,
  onRefresh,
}: AdminEngagementAttendanceProps) {
  const [viewMode, setViewMode] = useState<SheetViewMode>('founder_sheet')
  const [selectedFounderId, setSelectedFounderId] = useState<string>(founders[0]?.id ?? '')
  const [cohortWeekNum, setCohortWeekNum] = useState<number>(1)
  const [search, setSearch] = useState('')
  const [busyKey, setBusyKey] = useState('')
  const [expandedCommsWeek, setExpandedCommsWeek] = useState<number | null>(null)
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({})
  const [speakerDrafts, setSpeakerDrafts] = useState<Record<string, string>>({})

  const [rescheduleTarget, setRescheduleTarget] = useState<{
    founderId: string
    founderName: string
    company: string
    weekNumber: number
    bookingType: 'workshop' | 'mentoring'
    booking: ParticipantBooking | null
    currentDate: string
    currentTimeLabel: string
  } | null>(null)

  const activeFounder = useMemo(
    () => founders.find((f) => f.id === selectedFounderId) ?? founders[0] ?? null,
    [founders, selectedFounderId]
  )

  const cohortAggregate = useMemo(
    () => computeCohortOpsAggregate(founders, allWeekRecords, allBookings, 8),
    [founders, allWeekRecords, allBookings]
  )

  const founderScorecard = useMemo(() => {
    if (!activeFounder) return null
    return computeFounderOpsScorecard(activeFounder, allWeekRecords, allBookings, 8)
  }, [activeFounder, allWeekRecords, allBookings])

  const cohortWeekRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return founders
      .filter((f) => {
        if (!q) return true
        return `${f.name} ${f.company} ${f.email}`.toLowerCase().includes(q)
      })
      .map((founder) => {
        const sc = computeFounderOpsScorecard(founder, allWeekRecords, allBookings, 8)
        const row = sc.rows.find((r) => r.weekNumber === cohortWeekNum) as WeekOpsRow
        return { founder, row }
      })
  }, [founders, allWeekRecords, allBookings, cohortWeekNum, search])

  const updateSheet = async (
    key: string,
    payload: {
      participantId: string
      weekNumber?: number
      mentorOptedIn?: boolean
      mAttendanceStatus?: SessionAttendanceStatus
      mAttendanceNote?: string
      wAttendanceStatus?: SessionAttendanceStatus
      wAttendanceNote?: string
      iBooked?: boolean
      iAttendanceStatus?: SessionAttendanceStatus
      ddCompleted?: boolean
      opsSheet?: Partial<WeekOpsTracking>
    }
  ) => {
    setBusyKey(key)
    try {
      await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_attendance_sheet',
          ...payload,
        }),
      })
      await onRefresh()
    } finally {
      setBusyKey('')
    }
  }

  const toggleCommsTimestamp = async (
    participantId: string,
    weekNumber: number,
    field: keyof WeekOpsTracking,
    currentVal: string | null | undefined
  ) => {
    const today = new Date().toISOString().slice(0, 10)
    await updateSheet(`${participantId}-${weekNumber}-${String(field)}`, {
      participantId,
      weekNumber,
      opsSheet: {
        [field]: currentVal ? null : today,
      },
    })
  }

  const handleSaveReschedule = async (payload: RescheduleSubmitPayload) => {
    if (!rescheduleTarget) return
    setBusyKey(`rs-${rescheduleTarget.founderId}-${rescheduleTarget.weekNumber}`)
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'admin_reschedule_booking',
          participantId: rescheduleTarget.founderId,
          bookingId: rescheduleTarget.booking?.id,
          weekNumber: rescheduleTarget.weekNumber,
          bookingType: rescheduleTarget.bookingType,
          newDate: payload.newDate,
          newTimeLabel: payload.newTimeLabel,
          rescheduledBy: payload.rescheduledBy,
          reason: payload.reason,
          markPriorAttemptStatus: true,
          notifyParticipant: payload.notifyParticipant,
        }),
      })
      if (res.ok) {
        setRescheduleTarget(null)
        await onRefresh()
      }
    } finally {
      setBusyKey('')
    }
  }

  const openRescheduleFor = (
    founder: AdminFounderOverview,
    row: WeekOpsRow,
    bookingType: 'workshop' | 'mentoring'
  ) => {
    const booking =
      bookingType === 'workshop' ? row.workshopBooking : row.mentoringBooking
    const defaultDate = bookingType === 'workshop' ? row.workshopDate : row.weekStartDate
    setRescheduleTarget({
      founderId: founder.id,
      founderName: founder.name,
      company: founder.company,
      weekNumber: row.weekNumber,
      bookingType,
      booking,
      currentDate: booking?.date || defaultDate,
      currentTimeLabel: booking?.timeLabel || (bookingType === 'workshop' ? '13:00–14:30 GMT' : '10:30–11:15 GMT'),
    })
  }

  return (
    <div className="space-y-6">
      {/* Header + Mode Switcher + Spreadsheet CSV Export */}
      <section className="rounded-2xl border border-teal/35 bg-card p-6 space-y-5 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-teal">
              <FileSpreadsheet className="size-3.5" />
              Operations-Only Tracker · Cohort Engagement, Attendance &amp; Comms Sheet
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground mt-0.5">
              Streamlined Engagement, Attendance &amp; Rescheduling Desk
            </h2>
            <p className="text-xs text-muted-foreground max-w-3xl">
              Mirrors the previous cohort sheet end-to-end: tracks weekly materials sent, assignments submitted timely vs late, mentoring opt-in, workshop &amp; mentoring bookings/attendance (Attended, No-Show, or Rescheduled), comms emails, and agreed reschedules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/api/admin?export=attendance_csv"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal px-3.5 py-2 text-xs font-bold text-white hover:opacity-90"
            >
              <Download className="size-3.5" />
              Export Engagement &amp; Attendance CSV
            </a>
          </div>
        </div>

        {/* Cohort Analysis Aggregate (Actual vs Target Across Cohort) */}
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
            Cohort Analysis · Actual vs Target Across All {founders.length} Participating Ventures (Weeks 1–8)
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {cohortAggregate.map((metric) => {
              const pct = metric.target > 0 ? Math.min(100, Math.round((metric.actual / metric.target) * 100)) : 0
              return (
                <div
                  key={metric.key}
                  title={metric.label}
                  className="rounded-xl border border-border bg-background/70 p-2.5 space-y-1.5"
                >
                  <p className="text-[10.5px] font-semibold text-muted-foreground leading-tight min-h-[26px]">
                    {SHORT_METRIC_LABELS[metric.key] || metric.label}
                  </p>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="font-mono text-lg font-bold text-foreground">
                      {metric.actual}
                      <span className="text-xs font-normal text-muted-foreground">/{metric.target}</span>
                    </span>
                    <span className="font-mono text-[10px] font-bold text-teal">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-teal transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* View Toggle + Selector */}
        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('founder_sheet')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                viewMode === 'founder_sheet'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-background text-foreground hover:bg-muted'
              }`}
            >
              <ClipboardCheck className="size-3.5" />
              Founder 8-Week Sheet
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cohort_week')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                viewMode === 'cohort_week'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-background text-foreground hover:bg-muted'
              }`}
            >
              <Users className="size-3.5" />
              Cohort Week Snapshot (All Ventures)
            </button>
          </div>

          {viewMode === 'founder_sheet' && activeFounder ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={activeFounder.id}
                onChange={(e) => {
                  setSelectedFounderId(e.target.value)
                  setExpandedCommsWeek(null)
                }}
                className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground"
              >
                {founders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.company} — {f.name} ({f.title})
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={busyKey === `${activeFounder.id}-mentor-opt`}
                onClick={() =>
                  void updateSheet(`${activeFounder.id}-mentor-opt`, {
                    participantId: activeFounder.id,
                    mentorOptedIn: activeFounder.mentorOptedIn === false,
                  })
                }
                className={`rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                  activeFounder.mentorOptedIn !== false
                    ? 'border-violet-500/40 bg-violet-500/12 text-violet-700 dark:text-violet-300'
                    : 'border-border bg-background text-muted-foreground'
                }`}
              >
                Opted Into Mentor: {activeFounder.mentorOptedIn !== false ? 'Yes' : 'No'}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter founder or company..."
                  className="rounded-xl border border-border bg-background pl-8 pr-3 py-1.5 text-xs text-foreground"
                />
              </div>
              <select
                value={cohortWeekNum}
                onChange={(e) => setCohortWeekNum(Number(e.target.value))}
                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-foreground"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                  <option key={w} value={w}>
                    Week {w}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {/* Active Reschedule Drawer when triggered */}
      {rescheduleTarget && (
        <RescheduleSessionPanel
          title={`Reschedule Week ${rescheduleTarget.weekNumber} ${
            rescheduleTarget.bookingType === 'workshop' ? 'Workshop' : '1-to-1 Mentoring'
          }`}
          subtitle={`${rescheduleTarget.founderName} (${rescheduleTarget.company})`}
          currentDate={rescheduleTarget.currentDate}
          currentTimeLabel={rescheduleTarget.currentTimeLabel}
          history={rescheduleTarget.booking?.rescheduleHistory}
          isAdmin
          busy={busyKey.startsWith('rs-')}
          onCancel={() => setRescheduleTarget(null)}
          onSubmit={handleSaveReschedule}
        />
      )}

      {/* VIEW 1: Selected Founder 8-Week Sheet + Bottom 7-Row Scorecard */}
      {viewMode === 'founder_sheet' && activeFounder && founderScorecard && (
        <section className="rounded-2xl border border-border bg-card p-5 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-xl font-bold text-foreground">
                {activeFounder.company} — {activeFounder.name} ({activeFounder.title})
              </h3>
              <p className="text-xs text-muted-foreground">
                Start Date: {formatShortDate(activeFounder.startDate)} · Mentor Opt-In:{' '}
                <strong>{activeFounder.mentorOptedIn !== false ? 'Yes' : 'No'}</strong> · All week actions &amp; attendance update the founder record automatically.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-surface-stone/70 border-b border-border text-[11px] font-bold text-muted-foreground">
                <tr>
                  <th className="p-2.5">Week &amp; Deadline</th>
                  <th className="p-2.5">Materials &amp; Submission</th>
                  <th className="p-2.5">Mentoring (Opt-In)</th>
                  <th className="p-2.5">Workshop (Fri / Wed)</th>
                  <th className="p-2.5">Speaker &amp; Recs (R)</th>
                  <th className="p-2.5 text-right">Comms &amp; Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-background/40">
                {founderScorecard.rows.map((row) => {
                  const commsExpanded = expandedCommsWeek === row.weekNumber
                  const noteKey = `${activeFounder.id}-${row.weekNumber}`
                  const noteVal =
                    noteDrafts[noteKey] !== undefined
                      ? noteDrafts[noteKey]
                      : row.opsSheet.notes || ''
                  const spkVal =
                    speakerDrafts[noteKey] !== undefined
                      ? speakerDrafts[noteKey]
                      : row.opsSheet.guestSpeakerName || ''

                  return (
                    <React.Fragment key={`${activeFounder.id}-ops-w${row.weekNumber}`}>
                      <tr className="hover:bg-muted/35 align-top">
                        {/* Week & Deadline */}
                        <td className="p-2.5 whitespace-nowrap space-y-1">
                          <span className="inline-block rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10.5px] font-bold text-primary">
                            Week {row.weekNumber}
                          </span>
                          <p className="text-[11px] font-semibold text-foreground">{row.displayRange}</p>
                          <p className="text-[10px] text-muted-foreground">
                            Due: {isoToUkDate(row.assignmentDeadlineDate)}
                          </p>
                        </td>

                        {/* Materials & Assignment Submissions */}
                        <td className="p-2.5 space-y-1.5 min-w-[155px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void updateSheet(`${noteKey}-mat`, {
                                  participantId: activeFounder.id,
                                  weekNumber: row.weekNumber,
                                  ddCompleted: !row.materialSent,
                                  opsSheet: {
                                    assignmentMaterialSent: !row.materialSent,
                                    assignmentMaterialSentAt: !row.materialSent
                                      ? new Date().toISOString().slice(0, 10)
                                      : null,
                                  },
                                })
                              }
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                                row.materialSent
                                  ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              Pack Sent: {row.materialSent ? `Y (${isoToUkDate(row.materialSentAt)})` : 'N'}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-bold ${
                                row.assignmentSubmitted
                                  ? row.assignmentTimely
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {row.assignmentSubmitted
                                ? `Submitted: Y (${isoToUkDate(row.assignmentSubmittedAt)}${
                                    row.assignmentTimely ? ' · Timely' : ' · Late'
                                  })`
                                : 'Submitted: Pending'}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                void updateSheet(`${noteKey}-addsent`, {
                                  participantId: activeFounder.id,
                                  weekNumber: row.weekNumber,
                                  opsSheet: {
                                    additionalMaterialSent: !row.additionalMaterialSent,
                                    additionalMaterialSentAt: !row.additionalMaterialSent
                                      ? new Date().toISOString().slice(0, 10)
                                      : null,
                                  },
                                })
                              }
                              className={`rounded border px-1.5 py-0.5 text-[9.5px] font-semibold cursor-pointer ${
                                row.additionalMaterialSent
                                  ? 'border-teal/40 bg-teal/10 text-teal'
                                  : 'border-border text-muted-foreground'
                              }`}
                            >
                              Addl Sent: {row.additionalMaterialSent ? 'Y' : 'N'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void updateSheet(`${noteKey}-adddone`, {
                                  participantId: activeFounder.id,
                                  weekNumber: row.weekNumber,
                                  opsSheet: {
                                    additionalMaterialCompleted: !row.additionalMaterialCompleted,
                                    additionalMaterialCompletedAt: !row.additionalMaterialCompleted
                                      ? new Date().toISOString().slice(0, 10)
                                      : null,
                                  },
                                })
                              }
                              className={`rounded border px-1.5 py-0.5 text-[9.5px] font-semibold cursor-pointer ${
                                row.additionalMaterialCompleted
                                  ? 'border-teal/40 bg-teal/10 text-teal'
                                  : 'border-border text-muted-foreground'
                              }`}
                            >
                              Addl Done: {row.additionalMaterialCompleted ? 'Y' : 'N'}
                            </button>
                          </div>
                        </td>

                        {/* Mentoring Booked, Attendance & Reschedule */}
                        <td className="p-2.5 space-y-1.5 min-w-[165px]">
                          <div className="text-[10.5px]">
                            <span className="font-semibold text-foreground">
                              {row.mentoringBooked
                                ? row.mentoringBooking
                                  ? `Booked: ${formatShortDate(row.mentoringBooking.date)} (${row.mentoringBooking.timeLabel})`
                                  : `Booked: ${isoToUkDate(row.mentoringBookedAt)}`
                                : row.mentoringClickedAt
                                  ? `HubSpot Opened (${isoToUkDate(row.mentoringClickedAt)})`
                                  : row.mentorOptedIn
                                    ? 'Not Booked'
                                    : 'Opted Out'}
                            </span>
                            {row.mentoringBooking?.rescheduledAt && row.mentoringBooking.previousDate && (
                              <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                Moved: {formatShortDate(row.mentoringBooking.previousDate)} →{' '}
                                {formatShortDate(row.mentoringBooking.date)}
                              </p>
                            )}
                          </div>

                          <select
                            aria-label={`Week ${row.weekNumber} mentoring attendance status`}
                            value={row.mentoringStatus}
                            onChange={(e) =>
                              void updateSheet(`${noteKey}-mstat`, {
                                participantId: activeFounder.id,
                                weekNumber: row.weekNumber,
                                mAttendanceStatus: e.target.value as SessionAttendanceStatus,
                              })
                            }
                            className={`w-full rounded-lg border px-2 py-1 text-[10.5px] font-bold ${statusBadgeStyle(
                              row.mentoringStatus
                            )}`}
                          >
                            {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openRescheduleFor(activeFounder, row, 'mentoring')}
                              className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                            >
                              <CalendarClock className="size-3" />
                              Reschedule
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void updateSheet(`${noteKey}-mfb`, {
                                  participantId: activeFounder.id,
                                  weekNumber: row.weekNumber,
                                  opsSheet: {
                                    mentoringFeedbackSent: !row.mentoringFeedbackSent,
                                    mentoringFeedbackSentAt: !row.mentoringFeedbackSent
                                      ? new Date().toISOString().slice(0, 10)
                                      : null,
                                  },
                                })
                              }
                              className={`text-[10px] font-semibold hover:underline cursor-pointer ${
                                row.mentoringFeedbackSent ? 'text-teal' : 'text-muted-foreground'
                              }`}
                            >
                              Feedback: {row.mentoringFeedbackSent ? 'Sent Y' : 'N'}
                            </button>
                          </div>
                        </td>

                        {/* Workshop Booked, Attendance & Reschedule */}
                        <td className="p-2.5 space-y-1.5 min-w-[165px]">
                          <div className="text-[10.5px]">
                            <span className="font-semibold text-foreground">
                              {row.workshopBooked
                                ? row.workshopBooking
                                  ? `Booked: ${formatShortDate(row.workshopBooking.date)} (${row.workshopBooking.timeLabel})`
                                  : `Booked: ${isoToUkDate(row.workshopBookedAt)}`
                                : row.workshopClickedAt
                                  ? `HubSpot Opened (${isoToUkDate(row.workshopClickedAt)})`
                                  : 'Not Booked'}
                            </span>
                            {row.workshopBooking?.rescheduledAt && row.workshopBooking.previousDate && (
                              <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                Moved: {formatShortDate(row.workshopBooking.previousDate)} →{' '}
                                {formatShortDate(row.workshopBooking.date)}
                              </p>
                            )}
                          </div>

                          <select
                            aria-label={`Week ${row.weekNumber} workshop attendance status`}
                            value={row.workshopStatus}
                            onChange={(e) =>
                              void updateSheet(`${noteKey}-wstat`, {
                                participantId: activeFounder.id,
                                weekNumber: row.weekNumber,
                                wAttendanceStatus: e.target.value as SessionAttendanceStatus,
                              })
                            }
                            className={`w-full rounded-lg border px-2 py-1 text-[10.5px] font-bold ${statusBadgeStyle(
                              row.workshopStatus
                            )}`}
                          >
                            {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openRescheduleFor(activeFounder, row, 'workshop')}
                              className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                            >
                              <CalendarClock className="size-3" />
                              Reschedule
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void updateSheet(`${noteKey}-wfb`, {
                                  participantId: activeFounder.id,
                                  weekNumber: row.weekNumber,
                                  opsSheet: {
                                    workshopFeedbackSent: !row.workshopFeedbackSent,
                                    workshopFeedbackSentAt: !row.workshopFeedbackSent
                                      ? new Date().toISOString().slice(0, 10)
                                      : null,
                                  },
                                })
                              }
                              className={`text-[10px] font-semibold hover:underline cursor-pointer ${
                                row.workshopFeedbackSent ? 'text-teal' : 'text-muted-foreground'
                              }`}
                            >
                              Feedback: {row.workshopFeedbackSent ? 'Sent Y' : 'N'}
                            </button>
                          </div>
                        </td>

                        {/* Interactive Session & Consulting Recommendations */}
                        <td className="p-2.5 space-y-1.5 min-w-[145px]">
                          <div className="flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                void updateSheet(`${noteKey}-ibk`, {
                                  participantId: activeFounder.id,
                                  weekNumber: row.weekNumber,
                                  iBooked: !row.interactiveBooked,
                                })
                              }
                              className={`rounded border px-1.5 py-0.5 text-[9.5px] font-bold cursor-pointer ${
                                row.interactiveBooked
                                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                                  : 'border-border text-muted-foreground'
                              }`}
                            >
                              Speaker Bk: {row.interactiveBooked ? 'Y' : 'N'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void updateSheet(`${noteKey}-iatt`, {
                                  participantId: activeFounder.id,
                                  weekNumber: row.weekNumber,
                                  iAttendanceStatus: row.interactiveAttended ? 'Pending' : 'Attended',
                                })
                              }
                              className={`rounded border px-1.5 py-0.5 text-[9.5px] font-bold cursor-pointer ${
                                row.interactiveAttended
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'border-border text-muted-foreground'
                              }`}
                            >
                              Speaker Att: {row.interactiveAttended ? 'Y' : 'N'}
                            </button>
                          </div>

                          <div
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              row.recommendationsSent
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            <CheckCircle2 className="size-3" />
                            Recs (R): {row.recommendationsSent ? `Sent (${isoToUkDate(row.recommendationsSentAt)})` : 'Pending'}
                          </div>
                        </td>

                        {/* Comms Plan Drawer Toggle */}
                        <td className="p-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCommsWeek(commsExpanded ? null : row.weekNumber)
                            }
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                              row.commsTimely
                                ? 'border-teal/40 bg-teal/10 text-teal'
                                : 'border-border bg-card text-foreground hover:bg-muted'
                            }`}
                          >
                            Comms ({row.commsDoneCount})
                            {commsExpanded ? (
                              <ChevronUp className="size-3.5" />
                            ) : (
                              <ChevronDown className="size-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Communication Plan & Notes Row */}
                      {commsExpanded && (
                        <tr className="bg-surface-mist/35">
                          <td colSpan={6} className="p-4 space-y-3">
                            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
                              Week {row.weekNumber} Program Communication Plan &amp; Ops Notes (Click pill to stamp/clear today&apos;s date)
                            </p>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px]">
                              <div className="rounded-xl border border-border bg-card p-2.5 space-y-1.5">
                                <p className="font-bold text-foreground">Assignment Emails</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(
                                    [
                                      ['commsAssignmentInitialSentAt', 'Initial'],
                                      ['commsAssignmentReminder1SentAt', 'Reminder 1'],
                                      ['commsAssignmentReminder2SentAt', 'Reminder 2'],
                                    ] as const
                                  ).map(([field, label]) => {
                                    const val = row.opsSheet[field]
                                    return (
                                      <button
                                        key={field}
                                        type="button"
                                        onClick={() =>
                                          void toggleCommsTimestamp(
                                            activeFounder.id,
                                            row.weekNumber,
                                            field,
                                            val
                                          )
                                        }
                                        className={`rounded-lg border px-2 py-1 text-[10.5px] font-bold cursor-pointer ${
                                          val
                                            ? 'border-teal/40 bg-teal/15 text-teal'
                                            : 'border-border bg-background text-muted-foreground'
                                        }`}
                                      >
                                        {label}: {val ? isoToUkDate(val) : 'Pending'}
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>

                              <div className="rounded-xl border border-border bg-card p-2.5 space-y-1.5">
                                <p className="font-bold text-foreground">Mentoring Emails</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(
                                    [
                                      ['commsMentoringInitialSentAt', 'Initial'],
                                      ['commsMentoringReminder1SentAt', 'Reminder 1'],
                                      ['commsMentoringReminder2SentAt', 'Reminder 2'],
                                    ] as const
                                  ).map(([field, label]) => {
                                    const val = row.opsSheet[field]
                                    return (
                                      <button
                                        key={field}
                                        type="button"
                                        onClick={() =>
                                          void toggleCommsTimestamp(
                                            activeFounder.id,
                                            row.weekNumber,
                                            field,
                                            val
                                          )
                                        }
                                        className={`rounded-lg border px-2 py-1 text-[10.5px] font-bold cursor-pointer ${
                                          val
                                            ? 'border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                                            : 'border-border bg-background text-muted-foreground'
                                        }`}
                                      >
                                        {label}: {val ? isoToUkDate(val) : 'Pending'}
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>

                              <div className="rounded-xl border border-border bg-card p-2.5 space-y-1.5">
                                <p className="font-bold text-foreground">Workshop &amp; Guest Speaker Emails</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(
                                    [
                                      ['commsWorkshopInitialSentAt', 'Workshop Initial'],
                                      ['commsWorkshopReminder1SentAt', 'Reminder 1'],
                                      ['commsWorkshopReminder2SentAt', 'Reminder 2'],
                                      ['commsGuestSpeakerEmailSentAt', 'Guest Speaker'],
                                    ] as const
                                  ).map(([field, label]) => {
                                    const val = row.opsSheet[field]
                                    return (
                                      <button
                                        key={field}
                                        type="button"
                                        onClick={() =>
                                          void toggleCommsTimestamp(
                                            activeFounder.id,
                                            row.weekNumber,
                                            field,
                                            val
                                          )
                                        }
                                        className={`rounded-lg border px-2 py-1 text-[10.5px] font-bold cursor-pointer ${
                                          val
                                            ? 'border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                            : 'border-border bg-background text-muted-foreground'
                                        }`}
                                      >
                                        {label}: {val ? isoToUkDate(val) : 'Pending'}
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end text-[11px]">
                              <div className="sm:col-span-4">
                                <label className="mb-1 block font-semibold text-foreground">
                                  Guest Speaker Name (if applicable)
                                </label>
                                <input
                                  type="text"
                                  value={spkVal}
                                  onChange={(e) =>
                                    setSpeakerDrafts((prev) => ({ ...prev, [noteKey]: e.target.value }))
                                  }
                                  placeholder="e.g. Dr. Jacqui Taylor"
                                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs"
                                />
                              </div>
                              <div className="sm:col-span-6">
                                <label className="mb-1 block font-semibold text-foreground">
                                  Ops / Reschedule Note
                                </label>
                                <input
                                  type="text"
                                  value={noteVal}
                                  onChange={(e) =>
                                    setNoteDrafts((prev) => ({ ...prev, [noteKey]: e.target.value }))
                                  }
                                  placeholder="e.g. Mentor agreed Thursday 15:00 GMT"
                                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-xs"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateSheet(`${noteKey}-notes`, {
                                      participantId: activeFounder.id,
                                      weekNumber: row.weekNumber,
                                      opsSheet: {
                                        guestSpeakerName: spkVal.trim() || null,
                                        notes: noteVal.trim(),
                                      },
                                    })
                                  }
                                  className="w-full rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
                                >
                                  Save Note
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Exact 7-Metric Participant Scorecard (Actual vs Target from Previous Cohort CSV) */}
          <div className="rounded-xl border border-border bg-background/60 p-4 space-y-2.5">
            <h4 className="font-mono text-[11px] font-bold uppercase tracking-wider text-teal">
              {activeFounder.company} · Engagement &amp; Schedule KPI Scorecard (Actual vs Target)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="border-b border-border text-[11px] text-muted-foreground">
                  <tr>
                    <th className="py-1.5 pr-3">Tracking Group</th>
                    <th className="py-1.5 pr-3">Metric (Previous Cohort Benchmark)</th>
                    <th className="py-1.5 px-3 text-right">Actual</th>
                    <th className="py-1.5 pl-3 text-right">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {founderScorecard.metrics.map((m) => (
                    <tr key={m.key}>
                      <td className="py-2 pr-3 font-mono text-[10.5px] text-muted-foreground">
                        {m.group}
                      </td>
                      <td className="py-2 pr-3 font-medium text-foreground">{m.label}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-foreground">
                        {m.actual}
                      </td>
                      <td className="py-2 pl-3 text-right font-mono text-muted-foreground">
                        {m.target}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* VIEW 2: Cohort Week Snapshot (All Ventures for Selected Week) */}
      {viewMode === 'cohort_week' && (
        <section className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xs">
          <h3 className="font-serif text-xl font-bold text-foreground">
            Week {cohortWeekNum} Snapshot Across All Ventures ({cohortWeekRows.length})
          </h3>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-surface-stone/70 border-b border-border text-[11px] font-bold text-muted-foreground">
                <tr>
                  <th className="p-3">Venture &amp; Founder</th>
                  <th className="p-3">Pack &amp; Assignment</th>
                  <th className="p-3">Mentoring Status</th>
                  <th className="p-3">Workshop Status</th>
                  <th className="p-3 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-background/40">
                {cohortWeekRows.map(({ founder, row }) => (
                  <tr key={founder.id} className="hover:bg-muted/35 align-top">
                    <td className="p-3">
                      <p className="font-bold text-foreground">{founder.company}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {founder.name} · Opt-in: {row.mentorOptedIn ? 'Yes' : 'No'}
                      </p>
                    </td>
                    <td className="p-3 space-y-1">
                      <p className="text-[11px]">
                        Pack: <strong>{row.materialSent ? 'Sent Y' : 'N'}</strong> · Assign:{' '}
                        <strong>
                          {row.assignmentSubmitted
                            ? row.assignmentTimely
                              ? 'Submitted (Timely)'
                              : 'Submitted (Late)'
                            : 'Pending'}
                        </strong>
                      </p>
                    </td>
                    <td className="p-3 space-y-1">
                      <p className="text-[10.5px] text-muted-foreground">
                        {row.mentoringBooked
                          ? row.mentoringBooking
                            ? `${formatShortDate(row.mentoringBooking.date)} · ${row.mentoringBooking.timeLabel}`
                            : 'Booked'
                          : row.mentorOptedIn
                            ? 'Not Booked'
                            : 'Opted Out'}
                      </p>
                      <select
                        value={row.mentoringStatus}
                        onChange={(e) =>
                          void updateSheet(`cw-${founder.id}-m`, {
                            participantId: founder.id,
                            weekNumber: cohortWeekNum,
                            mAttendanceStatus: e.target.value as SessionAttendanceStatus,
                          })
                        }
                        className={`rounded-lg border px-2 py-1 text-[10.5px] font-bold ${statusBadgeStyle(
                          row.mentoringStatus
                        )}`}
                      >
                        {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 space-y-1">
                      <p className="text-[10.5px] text-muted-foreground">
                        {row.workshopBooked
                          ? row.workshopBooking
                            ? `${formatShortDate(row.workshopBooking.date)} · ${row.workshopBooking.timeLabel}`
                            : 'Booked'
                          : 'Not Booked'}
                      </p>
                      <select
                        value={row.workshopStatus}
                        onChange={(e) =>
                          void updateSheet(`cw-${founder.id}-w`, {
                            participantId: founder.id,
                            weekNumber: cohortWeekNum,
                            wAttendanceStatus: e.target.value as SessionAttendanceStatus,
                          })
                        }
                        className={`rounded-lg border px-2 py-1 text-[10.5px] font-bold ${statusBadgeStyle(
                          row.workshopStatus
                        )}`}
                      >
                        {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openRescheduleFor(founder, row, 'mentoring')}
                        className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10.5px] font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
                      >
                        Reschedule Mentor
                      </button>
                      <button
                        type="button"
                        onClick={() => openRescheduleFor(founder, row, 'workshop')}
                        className="rounded-lg border border-primary/40 bg-primary/10 px-2 py-1 text-[10.5px] font-bold text-primary cursor-pointer"
                      >
                        Reschedule Workshop
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
