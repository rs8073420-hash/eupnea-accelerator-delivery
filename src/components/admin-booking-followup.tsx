'use client'

import React, { useMemo, useState } from 'react'
import {
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  MessageSquare,
  Send,
  Search,
  AlertCircle,
} from 'lucide-react'
import type { AdminFounderOverview } from './portal-context'
import {
  RescheduleSessionPanel,
  type RescheduleSubmitPayload,
} from './reschedule-session-panel'
import {
  ATTENDANCE_STATUS_OPTIONS,
  isoToUkDate,
  isRescheduledStatus,
  resolveAttendanceStatus,
} from '@/lib/ops-tracker'
import type {
  DirectMessage,
  ParticipantBooking,
  ParticipantWeekRecord,
  SessionAttendanceStatus,
} from '@/lib/types'
import { formatShortDate } from '@/lib/progress'

interface AdminBookingFollowupProps {
  founders: AdminFounderOverview[]
  allWeekRecords: ParticipantWeekRecord[]
  allBookings: ParticipantBooking[]
  allDirectMessages: DirectMessage[]
  onSelectDmTarget: (participantId: string) => void
  onRefresh: () => Promise<void>
}

type BookingTrackerFilter =
  | 'all'
  | 'not_booked'
  | 'hubspot_opened'
  | 'workshop_booked'
  | 'mentoring_booked'

function fmtShortTime(iso: string | null | undefined): string {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso.slice(0, 16)
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }) + ' UTC'
  } catch {
    return iso.slice(0, 16)
  }
}

export function AdminBookingFollowupTracker({
  founders,
  allWeekRecords,
  allBookings,
  allDirectMessages,
  onSelectDmTarget,
  onRefresh,
}: AdminBookingFollowupProps) {
  const [selectedWeek, setSelectedWeek] = useState<number>(1)
  const [statusFilter, setStatusFilter] = useState<BookingTrackerFilter>('all')
  const [search, setSearch] = useState('')
  const [busyKey, setBusyKey] = useState('')

  const [followupFounder, setFollowupFounder] = useState<{
    id: string
    name: string
    company: string
  } | null>(null)
  const [followupDraft, setFollowupDraft] = useState('')
  const [sendingDm, setSendingDm] = useState(false)
  const [sentNotice, setSentNotice] = useState('')

  const [rescheduleTarget, setRescheduleTarget] = useState<{
    founderId: string
    founderName: string
    company: string
    bookingType: 'workshop' | 'mentoring'
    booking: ParticipantBooking | null
    currentDate: string
    currentTimeLabel: string
  } | null>(null)

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return founders
      .map((founder) => {
        const rec = allWeekRecords.find(
          (r) => r.participantId === founder.id && r.weekNumber === selectedWeek
        )
        const wsBooking = allBookings.find(
          (b) =>
            b.participantId === founder.id &&
            b.weekNumber === selectedWeek &&
            b.bookingType === 'workshop' &&
            b.status !== 'Cancelled'
        )
        const mtBooking = allBookings.find(
          (b) =>
            b.participantId === founder.id &&
            b.weekNumber === selectedWeek &&
            b.bookingType === 'mentoring' &&
            b.status !== 'Cancelled'
        )
        const wsBooked = Boolean(rec?.bwBookedAt || wsBooking)
        const mtBooked = Boolean(rec?.bmBookedAt || mtBooking)
        const wsClickedAt = rec?.hsWorkshopClickedAt || null
        const mtClickedAt = rec?.hsMentoringClickedAt || null
        const dmCount = allDirectMessages.filter(
          (m) => m.participantId === founder.id
        ).length

        return {
          founder,
          rec,
          wsBooking,
          mtBooking,
          wsBooked,
          mtBooked,
          wsClickedAt,
          mtClickedAt,
          dmCount,
        }
      })
      .filter((item) => {
        if (q) {
          const hay = `${item.founder.name} ${item.founder.company} ${item.founder.email}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        if (statusFilter === 'not_booked') {
          return !item.wsBooked
        }
        if (statusFilter === 'hubspot_opened') {
          return (!item.wsBooked && Boolean(item.wsClickedAt)) || (!item.mtBooked && Boolean(item.mtClickedAt))
        }
        if (statusFilter === 'workshop_booked') {
          return item.wsBooked
        }
        if (statusFilter === 'mentoring_booked') {
          return item.mtBooked
        }
        return true
      })
  }, [founders, allWeekRecords, allBookings, allDirectMessages, selectedWeek, statusFilter, search])

  const counts = useMemo(() => {
    let wsBookedN = 0
    let mtBookedN = 0
    let hsOpenedN = 0
    let notBookedN = 0
    for (const f of founders) {
      const rec = allWeekRecords.find(
        (r) => r.participantId === f.id && r.weekNumber === selectedWeek
      )
      const hasWs = Boolean(
        rec?.bwBookedAt ||
          allBookings.some(
            (b) =>
              b.participantId === f.id &&
              b.weekNumber === selectedWeek &&
              b.bookingType === 'workshop' &&
              b.status !== 'Cancelled'
          )
      )
      const hasMt = Boolean(
        rec?.bmBookedAt ||
          allBookings.some(
            (b) =>
              b.participantId === f.id &&
              b.weekNumber === selectedWeek &&
              b.bookingType === 'mentoring' &&
              b.status !== 'Cancelled'
          )
      )
      if (hasWs) wsBookedN += 1
      else {
        notBookedN += 1
        if (rec?.hsWorkshopClickedAt) hsOpenedN += 1
      }
      if (hasMt) mtBookedN += 1
    }
    return {
      total: founders.length,
      wsBookedN,
      mtBookedN,
      hsOpenedN,
      notBookedN,
    }
  }, [founders, allWeekRecords, allBookings, selectedWeek])

  const handleToggleConfirm = async (
    participantId: string,
    bookingType: 'workshop' | 'mentoring',
    booked: boolean
  ) => {
    const key = `${participantId}-${bookingType}`
    setBusyKey(key)
    try {
      await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'admin_confirm_booking',
          participantId,
          weekNumber: selectedWeek,
          bookingType,
          booked,
        }),
      })
      await onRefresh()
    } finally {
      setBusyKey('')
    }
  }

  const handleAttendanceStatusChange = async (
    participantId: string,
    bookingType: 'workshop' | 'mentoring',
    status: SessionAttendanceStatus
  ) => {
    setBusyKey(`${participantId}-att-${bookingType}`)
    try {
      await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_attendance_sheet',
          participantId,
          weekNumber: selectedWeek,
          ...(bookingType === 'workshop'
            ? { wAttendanceStatus: status }
            : { mAttendanceStatus: status }),
        }),
      })
      await onRefresh()
    } finally {
      setBusyKey('')
    }
  }

  const handleSaveReschedule = async (payload: RescheduleSubmitPayload) => {
    if (!rescheduleTarget) return
    setBusyKey(`rs-${rescheduleTarget.founderId}-${rescheduleTarget.bookingType}`)
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'admin_reschedule_booking',
          participantId: rescheduleTarget.founderId,
          bookingId: rescheduleTarget.booking?.id,
          weekNumber: selectedWeek,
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

  const openFollowupComposer = (
    row: (typeof rows)[number]
  ) => {
    const first = row.founder.name.split(' ')[0] || row.founder.name
    let draft = ''
    if (!row.wsBooked && row.wsClickedAt) {
      draft = `Hi ${first}, we noticed you opened Shruti's Week ${selectedWeek} Workshop scheduler on HubSpot. Could you confirm once your slot is locked in (or click "Mark Confirmed" inside Calendar & Bookings)?`
    } else if (!row.wsBooked) {
      draft = `Hi ${first}, quick follow-up from the Eupnea Program Team — please reserve your Week ${selectedWeek} Workshop slot using Shruti's HubSpot link inside Calendar & Bookings or Week ${selectedWeek}.`
    } else if (!row.mtBooked) {
      draft = `Hi ${first}, great to see your Week ${selectedWeek} Workshop slot booked! If you'd also like an optional Tue–Thu 1-to-1 Mentoring slot, feel free to book via Shruti's Mentoring HubSpot link in Calendar.`
    } else {
      draft = `Hi ${first}, your Week ${selectedWeek} Workshop and Mentoring sessions are confirmed. Let us know here if you need anything ahead of your call.`
    }
    setFollowupFounder({
      id: row.founder.id,
      name: row.founder.name,
      company: row.founder.company,
    })
    setFollowupDraft(draft)
    setSentNotice('')
    onSelectDmTarget(row.founder.id)
  }

  const handleSendFollowupDm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!followupFounder || !followupDraft.trim()) return
    setSendingDm(true)
    setSentNotice('')
    try {
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_dm',
          targetParticipantId: followupFounder.id,
          body: followupDraft.trim(),
        }),
      })
      if (res.ok) {
        setSentNotice(`Follow-up sent to ${followupFounder.name}'s workspace DM.`)
        setFollowupDraft('')
        await onRefresh()
      }
    } finally {
      setSendingDm(false)
    }
  }

  return (
    <div className="rounded-2xl border border-primary/30 bg-card p-6 space-y-4 shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-primary">
            <CalendarCheck2 className="size-3.5" />
            Participant Slot Booking &amp; Follow-Up Tracker
          </span>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-foreground mt-0.5">
            See Who Booked vs Who Needs a Follow-Up
          </h2>
          <p className="text-xs text-muted-foreground">
            Check every participant’s Workshop and Mentoring status (in-portal bookings + HubSpot link opens/confirmations) and message them directly from this space.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/admin?export=attendance_csv"
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal/40 bg-teal/10 px-3 py-2 text-xs font-bold text-teal hover:bg-teal/20"
          >
            <Download className="size-3.5" />
            Export Attendance Sheet
          </a>
          <select
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(Number(e.target.value))}
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((wk) => (
              <option key={wk} value={wk}>
                Week {wk} Schedule
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live Summary KPI Filter Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
            statusFilter === 'all' ? 'border-primary bg-primary/10' : 'border-border bg-background/60 hover:bg-muted'
          }`}
        >
          <p className="font-mono text-[10px] uppercase text-muted-foreground">Total Cohort</p>
          <p className="font-mono text-lg font-bold text-foreground">{counts.total} Ventures</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('workshop_booked')}
          className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
            statusFilter === 'workshop_booked' ? 'border-emerald-500 bg-emerald-500/12' : 'border-border bg-background/60 hover:bg-muted'
          }`}
        >
          <p className="font-mono text-[10px] uppercase text-emerald-700 dark:text-emerald-300">Workshop Booked</p>
          <p className="font-mono text-lg font-bold text-foreground">
            {counts.wsBookedN}/{counts.total}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('not_booked')}
          className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
            statusFilter === 'not_booked' ? 'border-rose-500 bg-rose-500/12' : 'border-border bg-background/60 hover:bg-muted'
          }`}
        >
          <p className="font-mono text-[10px] uppercase text-rose-600 dark:text-rose-300">Not Booked Yet</p>
          <p className="font-mono text-lg font-bold text-foreground">
            {counts.notBookedN} Need Follow-Up
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('mentoring_booked')}
          className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
            statusFilter === 'mentoring_booked' ? 'border-violet-500 bg-violet-500/12' : 'border-border bg-background/60 hover:bg-muted'
          }`}
        >
          <p className="font-mono text-[10px] uppercase text-violet-700 dark:text-violet-300">Mentoring Booked</p>
          <p className="font-mono text-lg font-bold text-foreground">
            {counts.mtBookedN}/{counts.total}
          </p>
        </button>
      </div>

      {/* Filter & Search Row */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 size-3.5 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter participant by name, venture, or email..."
            className="w-full rounded-xl border border-border bg-background pl-8 pr-3 py-2 text-xs text-foreground"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as BookingTrackerFilter)}
          className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground"
        >
          <option value="all">Show All Participants ({counts.total})</option>
          <option value="not_booked">Not Booked Workshop Yet ({counts.notBookedN})</option>
          <option value="hubspot_opened">Opened HubSpot Scheduler — Pending Confirm</option>
          <option value="workshop_booked">Workshop Booked ({counts.wsBookedN})</option>
          <option value="mentoring_booked">Mentoring Booked ({counts.mtBookedN})</option>
        </select>
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-surface-stone/70 border-b border-border text-muted-foreground font-semibold">
            <tr>
              <th className="p-3">Participant &amp; Venture</th>
              <th className="p-3">Week {selectedWeek} Workshop Slot</th>
              <th className="p-3">Week {selectedWeek} Mentoring (Optional)</th>
              <th className="p-3 text-right">Follow Up / Message</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-background/40">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-xs text-muted-foreground">
                  No participants match this filter for Week {selectedWeek}.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const f = row.founder
                const submitted = Boolean(row.rec?.saSubmittedAt || (row.rec?.submissions?.length ?? 0) > 0)
                const wsAttendance = resolveAttendanceStatus(row.rec?.wAttended, row.rec?.wAttendanceStatus)
                const mtAttendance = resolveAttendanceStatus(row.rec?.mAttended, row.rec?.mAttendanceStatus)
                return (
                  <tr key={f.id} className="hover:bg-muted/40 align-top">
                    <td className="p-3 space-y-1">
                      <p className="font-bold text-foreground">{f.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {f.company} · {f.email}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          submitted
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <FileCheck2 className="size-3" />
                        Materials: {submitted ? `Submitted (${isoToUkDate(row.rec?.saSubmittedAt || row.rec?.submissions?.[0]?.submittedAt)})` : 'Not submitted'}
                      </span>
                    </td>

                    <td className="p-3 space-y-1.5">
                      {row.wsBooked ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="size-3" />
                            Booked
                          </span>
                          <p className="text-[11px] text-muted-foreground">
                            {row.wsBooking
                              ? `${formatShortDate(row.wsBooking.date)} · ${row.wsBooking.timeLabel}`
                              : fmtShortTime(row.rec?.bwBookedAt)}
                          </p>
                          {row.wsBooking?.rescheduledAt && row.wsBooking.previousDate && (
                            <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                              Rescheduled: {formatShortDate(row.wsBooking.previousDate)} → {formatShortDate(row.wsBooking.date)}
                            </p>
                          )}
                        </div>
                      ) : row.wsClickedAt ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                            <Clock className="size-3" />
                            HubSpot Link Opened
                          </span>
                          <p className="text-[10.5px] text-muted-foreground">
                            Clicked {fmtShortTime(row.wsClickedAt)}
                          </p>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                          <AlertCircle className="size-3" />
                          Not Booked
                        </span>
                      )}

                      <div>
                        <select
                          aria-label={`Week ${selectedWeek} workshop attendance for ${f.name}`}
                          value={wsAttendance}
                          onChange={(e) =>
                            void handleAttendanceStatusChange(
                              f.id,
                              'workshop',
                              e.target.value as SessionAttendanceStatus
                            )
                          }
                          className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-bold ${
                            wsAttendance === 'Attended'
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : isRescheduledStatus(wsAttendance)
                                ? 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                : 'border-border bg-background text-muted-foreground'
                          }`}
                        >
                          {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              Attendance: {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyKey === `${f.id}-workshop`}
                          onClick={() => void handleToggleConfirm(f.id, 'workshop', !row.wsBooked)}
                          className="text-[10.5px] font-semibold text-primary hover:underline cursor-pointer"
                        >
                          {row.wsBooked ? 'Clear Booking' : 'Mark Confirmed Manually'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRescheduleTarget({
                              founderId: f.id,
                              founderName: f.name,
                              company: f.company,
                              bookingType: 'workshop',
                              booking: row.wsBooking ?? null,
                              currentDate: row.wsBooking?.date || f.startDate,
                              currentTimeLabel: row.wsBooking?.timeLabel || '13:00–14:30 GMT',
                            })
                          }
                          className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                        >
                          <CalendarClock className="size-3" />
                          Reschedule
                        </button>
                      </div>
                    </td>

                    <td className="p-3 space-y-1.5">
                      {row.mtBooked ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:text-violet-300">
                            <CheckCircle2 className="size-3" />
                            Booked
                          </span>
                          <p className="text-[11px] text-muted-foreground">
                            {row.mtBooking
                              ? `${formatShortDate(row.mtBooking.date)} · ${row.mtBooking.timeLabel}`
                              : fmtShortTime(row.rec?.bmBookedAt)}
                          </p>
                          {row.mtBooking?.rescheduledAt && row.mtBooking.previousDate && (
                            <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                              Rescheduled: {formatShortDate(row.mtBooking.previousDate)} → {formatShortDate(row.mtBooking.date)}
                            </p>
                          )}
                        </div>
                      ) : row.mtClickedAt ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                            <Clock className="size-3" />
                            HubSpot Link Opened
                          </span>
                          <p className="text-[10.5px] text-muted-foreground">
                            Clicked {fmtShortTime(row.mtClickedAt)}
                          </p>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                          Not Booked
                        </span>
                      )}

                      <div>
                        <select
                          aria-label={`Week ${selectedWeek} mentoring attendance for ${f.name}`}
                          value={mtAttendance}
                          onChange={(e) =>
                            void handleAttendanceStatusChange(
                              f.id,
                              'mentoring',
                              e.target.value as SessionAttendanceStatus
                            )
                          }
                          className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-bold ${
                            mtAttendance === 'Attended'
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : isRescheduledStatus(mtAttendance)
                                ? 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                : 'border-border bg-background text-muted-foreground'
                          }`}
                        >
                          {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              Attendance: {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyKey === `${f.id}-mentoring`}
                          onClick={() => void handleToggleConfirm(f.id, 'mentoring', !row.mtBooked)}
                          className="text-[10.5px] font-semibold text-primary hover:underline cursor-pointer"
                        >
                          {row.mtBooked ? 'Clear Booking' : 'Mark Confirmed Manually'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRescheduleTarget({
                              founderId: f.id,
                              founderName: f.name,
                              company: f.company,
                              bookingType: 'mentoring',
                              booking: row.mtBooking ?? null,
                              currentDate: row.mtBooking?.date || f.startDate,
                              currentTimeLabel: row.mtBooking?.timeLabel || '10:30–11:15 GMT',
                            })
                          }
                          className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                        >
                          <CalendarClock className="size-3" />
                          Reschedule
                        </button>
                      </div>
                    </td>

                    <td className="p-3 text-right whitespace-nowrap space-y-1">
                      <button
                        type="button"
                        onClick={() => openFollowupComposer(row)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                          !row.wsBooked
                            ? 'bg-primary text-primary-foreground hover:opacity-90'
                            : 'border border-border bg-card text-foreground hover:bg-muted'
                        }`}
                      >
                        <MessageSquare className="size-3.5" />
                        {row.wsBooked ? `Message (${row.dmCount})` : 'Follow Up / Message'}
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Inline Reschedule Panel Directly Inside Tracker */}
      {rescheduleTarget && (
        <RescheduleSessionPanel
          title={`Reschedule Week ${selectedWeek} ${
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

      {/* Inline Follow-Up Composer Directly Inside Tracker */}
      {followupFounder && (
        <form
          onSubmit={(e) => void handleSendFollowupDm(e)}
          className="rounded-2xl border border-primary/35 bg-surface-mist/40 p-4 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-foreground">
              Send Direct Message / Booking Follow-Up to {followupFounder.name} ({followupFounder.company})
            </p>
            <button
              type="button"
              onClick={() => setFollowupFounder(null)}
              className="text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Close
            </button>
          </div>
          <textarea
            rows={2}
            value={followupDraft}
            onChange={(e) => setFollowupDraft(e.target.value)}
            className="w-full rounded-xl border border-border bg-background p-3 text-xs text-foreground focus:border-primary focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-teal font-semibold">{sentNotice}</span>
            <button
              type="submit"
              disabled={sendingDm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <Send className="size-3.5" />
              {sendingDm ? 'Sending...' : 'Send Direct Message to Workspace'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
