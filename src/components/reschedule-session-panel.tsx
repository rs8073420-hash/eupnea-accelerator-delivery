'use client'

import React, { useState } from 'react'
import { CalendarClock, History, X } from 'lucide-react'
import { SESSION_TIME_SLOTS } from '@/lib/ops-tracker'
import { formatShortDate } from '@/lib/progress'
import type { BookingRescheduleEntry } from '@/lib/types'

export interface RescheduleSubmitPayload {
  newDate: string
  newTimeLabel: string
  rescheduledBy: 'participant' | 'mentor_ops' | 'mutual'
  reason: string
  notifyParticipant: boolean
}

interface RescheduleSessionPanelProps {
  title: string
  subtitle?: string
  currentDate: string
  currentTimeLabel: string
  history?: BookingRescheduleEntry[]
  isAdmin?: boolean
  busy?: boolean
  onCancel: () => void
  onSubmit: (payload: RescheduleSubmitPayload) => Promise<void>
}

export function RescheduleSessionPanel({
  title,
  subtitle,
  currentDate,
  currentTimeLabel,
  history,
  isAdmin = false,
  busy = false,
  onCancel,
  onSubmit,
}: RescheduleSessionPanelProps) {
  const isPreset = SESSION_TIME_SLOTS.includes(
    currentTimeLabel as (typeof SESSION_TIME_SLOTS)[number]
  )
  const [newDate, setNewDate] = useState(currentDate || new Date().toISOString().slice(0, 10))
  const [slotChoice, setSlotChoice] = useState<string>(
    isPreset ? currentTimeLabel : 'custom'
  )
  const [customTime, setCustomTime] = useState(
    isPreset ? '' : currentTimeLabel || '15:00–15:45 GMT'
  )
  const [rescheduledBy, setRescheduledBy] = useState<
    'participant' | 'mentor_ops' | 'mutual'
  >('mutual')
  const [reason, setReason] = useState('')
  const [notifyParticipant, setNotifyParticipant] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    const resolvedTime = slotChoice === 'custom' ? customTime.trim() : slotChoice
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
      setErrorMsg('Please select a valid new agreed date.')
      return
    }
    if (!resolvedTime) {
      setErrorMsg('Please provide the new agreed session time.')
      return
    }
    await onSubmit({
      newDate,
      newTimeLabel: resolvedTime,
      rescheduledBy,
      reason: reason.trim(),
      notifyParticipant,
    })
  }

  return (
    <form
      onSubmit={(e) => void handleFormSubmit(e)}
      className="rounded-2xl border border-amber-500/45 bg-amber-50/75 dark:bg-amber-950/25 p-4 sm:p-5 space-y-3 text-xs shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            <CalendarClock className="size-3.5" />
            Reschedule Agreed Date &amp; Time
          </span>
          <h3 className="text-sm font-bold text-foreground mt-0.5">{title}</h3>
          {subtitle && <p className="text-[11px] text-muted-foreground">{subtitle}</p>}
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Current slot: <strong>{formatShortDate(currentDate)}</strong> ·{' '}
            <strong>{currentTimeLabel}</strong> (flexible date allowed when both parties agree)
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <X className="size-3" />
          Close
        </button>
      </div>

      {history && history.length > 0 && (
        <div className="rounded-xl border border-border/70 bg-card/70 p-2.5 space-y-1 text-[11px]">
          <p className="font-mono text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1">
            <History className="size-3" />
            Previous Reschedule History ({history.length})
          </p>
          {history.slice(-3).map((entry, idx) => (
            <p key={`${entry.at}-${idx}`} className="text-muted-foreground">
              • {formatShortDate(entry.fromDate)} ({entry.fromTimeLabel}) →{' '}
              <strong className="text-foreground">{formatShortDate(entry.toDate)}</strong> ({entry.toTimeLabel})
              {entry.reason ? ` — ${entry.reason}` : ''}
            </p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-foreground">
            New Agreed Date
          </label>
          <input
            type="date"
            required
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-foreground">
            New Agreed Time (GMT)
          </label>
          <select
            value={slotChoice}
            onChange={(e) => setSlotChoice(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
          >
            {SESSION_TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
            <option value="custom">Custom Time Window...</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-foreground">
            Rescheduled By
          </label>
          <select
            value={rescheduledBy}
            onChange={(e) =>
              setRescheduledBy(e.target.value as 'participant' | 'mentor_ops' | 'mutual')
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
          >
            <option value="mutual">Mutually Agreed (Both Parties)</option>
            {isAdmin && <option value="mentor_ops">Rescheduled by Mentor / Team</option>}
            <option value="participant">Requested by Participant</option>
          </select>
        </div>
      </div>

      {slotChoice === 'custom' && (
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-foreground">
            Custom Agreed Time Label
          </label>
          <input
            type="text"
            required
            value={customTime}
            onChange={(e) => setCustomTime(e.target.value)}
            placeholder="e.g. 16:30–17:15 GMT"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
          />
        </div>
      )}

      <div>
        <label className="mb-1 block text-[11px] font-semibold text-foreground">
          Reason / Mutual Agreement Note
        </label>
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Standard Tue–Thu / Friday dates clashed — both parties agreed alternative date"
          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
        />
      </div>

      {isAdmin && (
        <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={notifyParticipant}
            onChange={(e) => setNotifyParticipant(e.target.checked)}
            className="rounded border-border"
          />
          Notify participant automatically in workspace Direct Messages
        </label>
      )}

      {errorMsg && <p className="text-[11px] font-bold text-rose-600">{errorMsg}</p>}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
        >
          <CalendarClock className="size-3.5" />
          {busy ? 'Saving Reschedule...' : 'Confirm Rescheduled Slot'}
        </button>
      </div>
    </form>
  )
}
