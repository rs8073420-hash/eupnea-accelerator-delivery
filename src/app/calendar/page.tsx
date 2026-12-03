'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CalendarCheck2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Filter,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { ResolvedCalendarEvent, usePortal } from '@/components/portal-context'
import {
  ActiveFiltersSummary,
  FilterField,
  FilterGroupCard,
  FilterSearchInput,
  FilterSelect,
  QueueTabsBar,
  type ActiveFilterChip,
  type QueueTabItem,
} from '@/components/filter-panel'
import { matchesSearch } from '@/lib/filters'
import { addDaysIso, formatFullDate, formatShortDate } from '@/lib/progress'
import type { CalendarCategory } from '@/lib/types'

const CATEGORY_LABELS: Record<CalendarCategory | 'all' | 'my_bookings' | 'bookable_now', string> = {
  all: 'All Schedule',
  my_bookings: 'My Confirmed',
  bookable_now: 'Available to Book',
  deadline: 'Deadlines',
  workshop: 'Friday Workshops',
  mentoring: 'Mentoring (BM*)',
  guest_speaker: 'Guest Speakers',
  partner_clinic: 'Partner Clinics',
  program_milestone: 'Milestones',
}

function CalendarContent() {
  const { data, refresh } = usePortal()
  const [filter, setFilter] = useState<CalendarCategory | 'all' | 'my_bookings' | 'bookable_now'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [weekScope, setWeekScope] = useState('all')
  const [timeWindow, setTimeWindow] = useState<'all' | 'upcoming' | 'next_7_days' | 'past'>('all')
  const [hostFilter, setHostFilter] = useState('all')
  const [bookingStateFilter, setBookingStateFilter] = useState<'all' | 'booked' | 'unbooked_bookable' | 'deadline_only'>('all')
  const [sortOrder, setSortOrder] = useState<'date_asc' | 'bookable_first'>('date_asc')
  const [showDetailedFilters, setShowDetailedFilters] = useState(true)

  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date()
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() }
  })
  const [selectedDateIso, setSelectedDateIso] = useState<string>('')
  const [bookWeekNum, setBookWeekNum] = useState<number>(1)
  const [selectedMentoringDay, setSelectedMentoringDay] = useState<'wed' | 'thu'>('wed')
  const [selectedSlotId, setSelectedSlotId] = useState<string>('')
  const [bookingMsg, setBookingMsg] = useState<string>('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const events = useMemo(() => data?.calendarEvents ?? [], [data?.calendarEvents])
  const bookings = useMemo(() => data?.bookings ?? [], [data?.bookings])
  const referenceDate = data?.referenceDate ?? new Date().toISOString().slice(0, 10)
  const plus7Date = addDaysIso(referenceDate, 7)

  const activeBookingsByEventId = useMemo(() => {
    const map = new Map<string, (typeof bookings)[number]>()
    for (const b of bookings) {
      if (b.status !== 'Cancelled' && b.eventId) map.set(b.eventId, b)
    }
    return map
  }, [bookings])

  const uniqueHosts = useMemo(
    () => Array.from(new Set(events.map((e) => e.host).filter(Boolean))).sort(),
    [events]
  )

  const queueCounts = useMemo(
    () => ({
      all: events.length,
      my_bookings: events.filter((e) => activeBookingsByEventId.has(e.id)).length,
      bookable_now: events.filter((e) => e.bookable && !activeBookingsByEventId.has(e.id)).length,
      workshop: events.filter((e) => e.category === 'workshop').length,
      mentoring: events.filter((e) => e.category === 'mentoring' || e.id.includes('-bm-')).length,
      guest_speaker: events.filter((e) => e.category === 'guest_speaker').length,
      partner_clinic: events.filter((e) => e.category === 'partner_clinic').length,
      deadline: events.filter((e) => e.category === 'deadline').length,
    }),
    [events, activeBookingsByEventId]
  )

  const filteredEvents = useMemo(() => {
    const matched = events.filter((e) => {
      if (filter === 'my_bookings' && !activeBookingsByEventId.has(e.id)) return false
      if (filter === 'bookable_now' && !(e.bookable && !activeBookingsByEventId.has(e.id))) return false
      if (filter === 'mentoring' && !(e.category === 'mentoring' || e.id.includes('-bm-'))) {
        return false
      }
      if (
        filter !== 'all' &&
        filter !== 'my_bookings' &&
        filter !== 'bookable_now' &&
        filter !== 'mentoring' &&
        e.category !== filter
      ) {
        return false
      }

      if (hostFilter !== 'all' && e.host !== hostFilter) return false

      if (weekScope === 'foundations' && (!e.weekNumber || e.weekNumber > 4)) return false
      if (weekScope === 'scale' && (!e.weekNumber || e.weekNumber <= 4)) return false
      if (/^[1-8]$/.test(weekScope) && e.weekNumber !== Number(weekScope)) return false

      if (timeWindow === 'upcoming' && e.resolvedDate < referenceDate) return false
      if (timeWindow === 'next_7_days' && (e.resolvedDate < referenceDate || e.resolvedDate > plus7Date)) {
        return false
      }
      if (timeWindow === 'past' && e.resolvedDate >= referenceDate) return false

      if (bookingStateFilter === 'booked' && !activeBookingsByEventId.has(e.id)) return false
      if (
        bookingStateFilter === 'unbooked_bookable' &&
        !(e.bookable && !activeBookingsByEventId.has(e.id))
      ) {
        return false
      }
      if (bookingStateFilter === 'deadline_only' && e.category !== 'deadline') return false

      if (searchQuery.trim()) {
        const hit = matchesSearch(searchQuery, [
          e.title,
          e.description,
          e.host,
          e.category,
          e.weekNumber ? `Week ${e.weekNumber}` : 'General',
          e.resolvedDate,
        ])
        if (!hit) return false
      }
      return true
    })

    return [...matched].sort((a, b) => {
      if (sortOrder === 'bookable_first') {
        const ab = a.bookable && !activeBookingsByEventId.has(a.id) ? 1 : 0
        const bb = b.bookable && !activeBookingsByEventId.has(b.id) ? 1 : 0
        if (ab !== bb) return bb - ab
      }
      return a.resolvedDate.localeCompare(b.resolvedDate) || a.startTime.localeCompare(b.startTime)
    })
  }, [
    events,
    filter,
    hostFilter,
    weekScope,
    timeWindow,
    referenceDate,
    plus7Date,
    bookingStateFilter,
    searchQuery,
    sortOrder,
    activeBookingsByEventId,
  ])

  const resetAllFilters = () => {
    setFilter('all')
    setSearchQuery('')
    setWeekScope('all')
    setTimeWindow('all')
    setHostFilter('all')
    setBookingStateFilter('all')
    setSortOrder('date_asc')
  }

  const activeChips: ActiveFilterChip[] = []
  if (filter !== 'all') {
    activeChips.push({
      key: 'cat',
      label: `Queue: ${CATEGORY_LABELS[filter]}`,
      onClear: () => setFilter('all'),
    })
  }
  if (searchQuery.trim()) {
    activeChips.push({
      key: 'q',
      label: `Search: "${searchQuery.trim()}"`,
      onClear: () => setSearchQuery(''),
    })
  }
  if (weekScope !== 'all') {
    activeChips.push({
      key: 'wk',
      label:
        weekScope === 'foundations'
          ? 'Weeks 1–4'
          : weekScope === 'scale'
            ? 'Weeks 5–8'
            : `Week ${weekScope}`,
      onClear: () => setWeekScope('all'),
    })
  }
  if (timeWindow !== 'all') {
    activeChips.push({
      key: 'win',
      label: `Time: ${timeWindow.replace('_', ' ')}`,
      onClear: () => setTimeWindow('all'),
    })
  }
  if (hostFilter !== 'all') {
    activeChips.push({
      key: 'host',
      label: `Host: ${hostFilter}`,
      onClear: () => setHostFilter('all'),
    })
  }
  if (bookingStateFilter !== 'all') {
    activeChips.push({
      key: 'bstate',
      label: `Status: ${bookingStateFilter.replace('_', ' ')}`,
      onClear: () => setBookingStateFilter('all'),
    })
  }
  if (sortOrder !== 'date_asc') {
    activeChips.push({
      key: 'sort',
      label: 'Sort: Bookable First',
      onClear: () => setSortOrder('date_asc'),
    })
  }

  if (!data) return null

  const firstDayOfMonth = new Date(Date.UTC(viewMonth.year, viewMonth.month, 1))
  const startWeekday = (firstDayOfMonth.getUTCDay() + 6) % 7 // Monday = 0
  const daysInMonth = new Date(Date.UTC(viewMonth.year, viewMonth.month + 1, 0)).getUTCDate()
  const monthLabel = firstDayOfMonth.toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

  const calendarCells: Array<{ day: number | null; iso: string | null }> = []
  for (let i = 0; i < startWeekday; i++) calendarCells.push({ day: null, iso: null })
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    calendarCells.push({ day: d, iso })
  }

  const handleBook = async (evt: ResolvedCalendarEvent) => {
    setBusyId(evt.id)
    try {
      await fetch('/api/calendar/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'book', eventId: evt.id }),
      })
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmPending = async (bookingId: string) => {
    setBusyId(bookingId)
    try {
      await fetch('/api/calendar/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'confirm_pending', bookingId }),
      })
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  const handleCancel = async (bookingId: string) => {
    setBusyId(bookingId)
    try {
      await fetch('/api/calendar/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', bookingId }),
      })
      await refresh()
    } finally {
      setBusyId(null)
    }
  }

  const selectedWeekObj = data.weeks.find((w) => w.weekNumber === bookWeekNum) ?? data.weeks[0]
  const weekMonday = selectedWeekObj?.weekStartDate ?? data.participant.startDate
  const allowedWedIso = addDaysIso(weekMonday, 2)
  const allowedThuIso = addDaysIso(weekMonday, 3)
  const allowedFriIso = addDaysIso(weekMonday, 4)

  const filteredMentoringSlots = (selectedWeekObj?.mentoringSlots ?? []).filter((slot) =>
    selectedMentoringDay === 'thu'
      ? slot.dayLabel.toLowerCase().includes('thu')
      : slot.dayLabel.toLowerCase().includes('wed')
  )
  const activeMentoringSlot =
    filteredMentoringSlots.find((s) => s.id === selectedSlotId) ??
    filteredMentoringSlots[0] ??
    selectedWeekObj?.mentoringSlots[0]

  const handleBookScheduledWorkshop = async () => {
    setBusyId('sched-ws')
    setBookingMsg('')
    try {
      const res = await fetch(`/api/weeks/${bookWeekNum}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'book_workshop', selectedDate: allowedFriIso }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setBookingMsg(json.error || 'Could not confirm workshop.')
      } else {
        setBookingMsg(`Confirmed Week ${bookWeekNum} Friday Workshop (${formatShortDate(allowedFriIso)}).`)
        await refresh()
      }
    } finally {
      setBusyId(null)
    }
  }

  const handleBookScheduledMentoring = async () => {
    if (!activeMentoringSlot) return
    setBusyId('sched-mt')
    setBookingMsg('')
    const targetIso = selectedMentoringDay === 'thu' ? allowedThuIso : allowedWedIso
    try {
      const res = await fetch(`/api/weeks/${bookWeekNum}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'book_mentoring',
          slotId: activeMentoringSlot.id,
          selectedDate: targetIso,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setBookingMsg(json.error || 'Could not book mentoring slot.')
      } else {
        setBookingMsg(
          `Confirmed Week ${bookWeekNum} Mentoring on ${selectedMentoringDay === 'thu' ? 'Thursday' : 'Wednesday'} (${formatShortDate(targetIso)}).`
        )
        await refresh()
      }
    } finally {
      setBusyId(null)
    }
  }

  const downloadIcs = (evt: { title: string; date: string; startTime: string; endTime: string; description: string }) => {
    const cleanDate = evt.date.replace(/-/g, '')
    const start = evt.startTime.replace(':', '') + '00Z'
    const end = evt.endTime.replace(':', '') + '00Z'
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Eupnea Accelerator//EN',
      'BEGIN:VEVENT',
      `SUMMARY:${evt.title}`,
      `DTSTART:${cleanDate}T${start}`,
      `DTEND:${cleanDate}T${end}`,
      `DESCRIPTION:${evt.description.replace(/\n/g, ' ')}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${evt.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
    a.click()
    URL.revokeObjectURL(url)
  }

  const pendingSpeakerBookings = bookings.filter((b) => b.status === 'PendingConfirmation')
  const activeBookings = bookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'Attended'
  )
  const inspectedDate = selectedDateIso || data.referenceDate
  const inspectedDayEvents = filteredEvents.filter((e) => e.resolvedDate === inspectedDate)

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              <CalendarDays className="size-4" />
              Program Schedule, Deadlines &amp; Participant Bookings
            </span>
            <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
              Accelerator Calendar
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Every Monday release, Tuesday mentoring cutoff, Wednesday assignment deadline, Friday workshop, guest speaker, and partner clinic—synchronised to your cohort start date ({formatFullDate(data.participant.startDate)}).
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface-stone/70 px-4 py-3 text-xs">
            <p className="font-mono font-bold text-primary">
              {activeBookings.length} Confirmed Bookings
            </p>
            <p className="text-muted-foreground mt-0.5">
              Mentoring, Workshops, Speakers &amp; Partners
            </p>
          </div>
        </div>

        {/* Multi-Dimensional Schedule Filter Console */}
        <div className="mt-5 border-t border-border pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <QueueTabsBar<CalendarCategory | 'all' | 'my_bookings' | 'bookable_now'>
              active={filter}
              onChange={setFilter}
              tabs={
                [
                  { id: 'all', label: 'All Schedule', count: queueCounts.all, tone: 'cerulean' },
                  { id: 'my_bookings', label: 'My Confirmed', count: queueCounts.my_bookings, tone: 'teal' },
                  { id: 'bookable_now', label: 'Available to Book', count: queueCounts.bookable_now, tone: 'amber' },
                  { id: 'workshop', label: 'Workshops', count: queueCounts.workshop, tone: 'neutral' },
                  { id: 'mentoring', label: 'Mentoring (BM*)', count: queueCounts.mentoring, tone: 'neutral' },
                  { id: 'guest_speaker', label: 'Speakers', count: queueCounts.guest_speaker, tone: 'neutral' },
                  { id: 'partner_clinic', label: 'Partners', count: queueCounts.partner_clinic, tone: 'neutral' },
                  { id: 'deadline', label: 'Deadlines', count: queueCounts.deadline, tone: 'rose' },
                ] as QueueTabItem<CalendarCategory | 'all' | 'my_bookings' | 'bookable_now'>[]
              }
            />
            <button
              type="button"
              onClick={() => setShowDetailedFilters((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary transition cursor-pointer"
            >
              <Filter className="size-3.5 text-primary" />
              {showDetailedFilters ? 'Hide Detailed Filters' : 'Detailed Filters'}
            </button>
          </div>

          {showDetailedFilters && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <FilterGroupCard
                stepLabel="1. Session & Host"
                title="Search & Facilitator"
                subtitle="Title & Host"
                accent="cerulean"
              >
                <FilterField label="Search Events, Topics & Notes">
                  <FilterSearchInput
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="e.g. Friday Workshop, Panagiotis, AWS, pitch..."
                  />
                </FilterField>
                <FilterField label="Host / Program Lead / Partner">
                  <FilterSelect
                    value={hostFilter}
                    onChange={setHostFilter}
                    options={[
                      { value: 'all', label: 'All Hosts & Facilitators' },
                      ...uniqueHosts.map((h) => ({ value: h, label: h })),
                    ]}
                  />
                </FilterField>
              </FilterGroupCard>

              <FilterGroupCard
                stepLabel="2. Week & Timing"
                title="Cohort Window"
                subtitle="Date Scope"
                accent="teal"
              >
                <FilterField label="Program Week Scope">
                  <FilterSelect
                    value={weekScope}
                    onChange={setWeekScope}
                    options={[
                      { value: 'all', label: 'All Program Weeks (1–8)' },
                      { value: 'foundations', label: 'Weeks 1–4 · Core Foundations' },
                      { value: 'scale', label: 'Weeks 5–8 · Commercial Scale' },
                      ...[1, 2, 3, 4, 5, 6, 7, 8].map((w) => ({
                        value: String(w),
                        label: `Week ${w} Only`,
                      })),
                    ]}
                  />
                </FilterField>
                <FilterField label="Timeframe Relative to Today">
                  <FilterSelect
                    value={timeWindow}
                    onChange={(v) =>
                      setTimeWindow(v as 'all' | 'upcoming' | 'next_7_days' | 'past')
                    }
                    options={[
                      { value: 'all', label: 'All Cohort Dates' },
                      { value: 'upcoming', label: 'Upcoming & Today Onward' },
                      { value: 'next_7_days', label: 'Next 7 Days Focus' },
                      { value: 'past', label: 'Already Passed' },
                    ]}
                  />
                </FilterField>
              </FilterGroupCard>

              <FilterGroupCard
                stepLabel="3. Actionability"
                title="Booking Status & Sort"
                subtitle="Reserve / Deadlines"
                accent="ink"
              >
                <FilterField label="Booking & Requirement Status">
                  <FilterSelect
                    value={bookingStateFilter}
                    onChange={(v) =>
                      setBookingStateFilter(
                        v as 'all' | 'booked' | 'unbooked_bookable' | 'deadline_only'
                      )
                    }
                    options={[
                      { value: 'all', label: 'All Event States' },
                      { value: 'unbooked_bookable', label: 'Bookable Now (Action Open)' },
                      { value: 'booked', label: 'Confirmed By Me' },
                      { value: 'deadline_only', label: 'Hard Deadlines Only (DD / SA / BW)' },
                    ]}
                  />
                </FilterField>
                <FilterField label="Sort Schedule Results">
                  <FilterSelect
                    value={sortOrder}
                    onChange={(v) => setSortOrder(v as 'date_asc' | 'bookable_first')}
                    options={[
                      { value: 'date_asc', label: 'Chronological (Earliest First)' },
                      { value: 'bookable_first', label: 'Bookable Sessions First' },
                    ]}
                  />
                </FilterField>
              </FilterGroupCard>
            </div>
          )}

          <ActiveFiltersSummary
            matchedCount={filteredEvents.length}
            totalCount={events.length}
            entityLabel="Schedule Events"
            chips={activeChips}
            onResetAll={resetAllFilters}
            rightExtra={
              filteredEvents.length === 0 ? (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground cursor-pointer"
                >
                  <RotateCcw className="size-3" />
                  Clear Filters
                </button>
              ) : null
            }
          />
        </div>
      </section>

      {/* Sree Dedicated Meeting Booking Links (Fridays Workshops & Wed/Thu Mentoring) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Workshop Bookings (Specific Fridays ONLY) */}
        <div className="min-w-0 rounded-2xl border border-border bg-card p-5 space-y-3.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-surface-mist px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-primary">
                Workshops · Specific Fridays Only
              </span>
              <h2 className="mt-1.5 font-serif text-lg font-bold text-foreground">
                Book Friday Workshop Session
              </h2>
            </div>
            <a
              href={data.settings.workshopBookingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-surface-mist px-3 py-1.5 text-xs font-bold text-primary hover:border-primary"
            >
              Sree’s Workshop Booking Link
              <ExternalLink className="size-3" />
            </a>
          </div>

          <p className="text-xs text-muted-foreground">
            Only scheduled <strong>Fridays</strong> from your 8-week cohort calendar may be booked for Workshops.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-foreground">
                Select Program Week
              </label>
              <select
                value={bookWeekNum}
                onChange={(e) => setBookWeekNum(Number(e.target.value))}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              >
                {data.weeks.map((w) => (
                  <option key={w.weekNumber} value={w.weekNumber}>
                    Week {w.weekNumber}: {w.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-foreground">
                Allowed Friday Date
              </label>
              <div className="rounded-xl border border-border bg-surface-stone/60 px-3 py-2 font-mono text-xs font-bold text-foreground">
                Fri · {formatFullDate(allowedFriIso)}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={busyId === 'sched-ws'}
            onClick={() => void handleBookScheduledWorkshop()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            <CalendarCheck2 className="size-3.5" />
            Confirm Week {bookWeekNum} Friday Workshop ({formatShortDate(allowedFriIso)})
          </button>
        </div>

        {/* Mentoring Bookings (Wednesdays & Thursdays ONLY) */}
        <div className="min-w-0 rounded-2xl border border-border bg-card p-5 space-y-3.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full border border-dashed border-amber-500 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                Mentoring · Wednesdays &amp; Thursdays Only
              </span>
              <h2 className="mt-1.5 font-serif text-lg font-bold text-foreground">
                Book 1-to-1 Mentoring Session
              </h2>
            </div>
            <a
              href={data.settings.mentoringBookingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal/40 bg-surface-sage/60 px-3 py-1.5 text-xs font-bold text-teal hover:border-teal"
            >
              Sree’s Mentoring Booking Link
              <ExternalLink className="size-3" />
            </a>
          </div>

          <p className="text-xs text-muted-foreground">
            Only scheduled <strong>Wednesdays and Thursdays</strong> may be booked for Mentoring sessions (Week {bookWeekNum}:{' '}
            {formatShortDate(allowedWedIso)} or {formatShortDate(allowedThuIso)}).
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-foreground">
                Select Allowed Day (Wed / Thu)
              </label>
              <select
                value={selectedMentoringDay}
                onChange={(e) => setSelectedMentoringDay(e.target.value as 'wed' | 'thu')}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              >
                <option value="wed">Wednesday · {formatFullDate(allowedWedIso)}</option>
                <option value="thu">Thursday · {formatFullDate(allowedThuIso)}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-foreground">
                Select Mentor &amp; Time
              </label>
              <select
                value={activeMentoringSlot?.id ?? ''}
                onChange={(e) => setSelectedSlotId(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              >
                {(filteredMentoringSlots.length
                  ? filteredMentoringSlots
                  : selectedWeekObj?.mentoringSlots ?? []
                ).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.timeLabel} · {s.mentorName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={busyId === 'sched-mt'}
            onClick={() => void handleBookScheduledMentoring()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-primary bg-primary/10 px-4 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-60 cursor-pointer"
          >
            <CalendarCheck2 className="size-3.5" />
            Book {selectedMentoringDay === 'thu' ? 'Thursday' : 'Wednesday'} Mentoring Slot
          </button>
        </div>
      </section>

      {bookingMsg && (
        <div className="rounded-xl border border-teal/40 bg-surface-sage/60 px-4 py-2.5 text-xs font-bold text-teal">
          {bookingMsg}
        </div>
      )}

      {/* Pending Guest Speaker Q&A Confirmations */}
      {pendingSpeakerBookings.length > 0 && (
        <section className="rounded-2xl border border-amber-400/60 bg-amber-50/70 dark:bg-amber-950/25 p-5 sm:p-6 space-y-3">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Action Required · Released 1–2 Weeks Ahead
            </span>
            <h2 className="font-serif text-xl font-bold text-foreground">
              Pending Guest Speaker Attendance Confirmation ({pendingSpeakerBookings.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {pendingSpeakerBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 min-w-0">
                  <span className="inline-block rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-200">
                    Pending Confirmation · {formatShortDate(b.date)} · {b.timeLabel}
                  </span>
                  <p className="text-sm font-bold text-foreground">{b.title}</p>
                  <p className="text-muted-foreground">{b.hostName} · {b.topicNotes}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => void handleConfirmPending(b.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                  >
                    <CalendarCheck2 className="size-3.5" />
                    Confirm Attendance
                  </button>
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => void handleCancel(b.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Participant Bookings Summary */}
      {activeBookings.length > 0 && (
        <section className="rounded-2xl border border-teal/35 bg-surface-sage/50 p-5 sm:p-6 space-y-3">
          <h2 className="font-serif text-xl font-bold text-foreground">
            Your Confirmed Session Bookings
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {activeBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-teal/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-teal">
                      {b.bookingType.replace('_', ' ')}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {formatShortDate(b.date)} · {b.timeLabel}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-foreground">{b.title}</p>
                  <p className="text-muted-foreground">Host: {b.hostName}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadIcs({
                        title: b.title,
                        date: b.date,
                        startTime: b.timeLabel.split('–')[0] || '10:00',
                        endTime: b.timeLabel.split('–')[1]?.replace(' GMT', '') || '11:00',
                        description: b.topicNotes,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold hover:bg-muted"
                  >
                    <Download className="size-3" />
                    .ics
                  </button>
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => void handleCancel(b.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
                  >
                    <XCircle className="size-3" />
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Monthly Calendar Grid */}
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-foreground">{monthLabel}</h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setViewMonth((prev) =>
                  prev.month === 0
                    ? { year: prev.year - 1, month: 11 }
                    : { year: prev.year, month: prev.month - 1 }
                )
              }
              className="rounded-lg border border-border p-1.5 hover:bg-muted"
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setViewMonth((prev) =>
                  prev.month === 11
                    ? { year: prev.year + 1, month: 0 }
                    : { year: prev.year, month: prev.month + 1 }
                )
              }
              className="rounded-lg border border-border p-1.5 hover:bg-muted"
              aria-label="Next month"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center font-mono text-[11px] font-semibold text-muted-foreground">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((cell, idx) => {
            if (!cell.day || !cell.iso) {
              return <div key={`empty-${idx}`} className="min-h-[82px] rounded-xl bg-muted/25" />
            }
            const dayEvents = filteredEvents.filter((e) => e.resolvedDate === cell.iso)
            const isToday = cell.iso === data.referenceDate
            return (
              <button
                type="button"
                key={cell.iso}
                onClick={() => setSelectedDateIso(cell.iso!)}
                className={`min-h-[82px] rounded-xl border p-1.5 text-left transition-colors cursor-pointer flex flex-col justify-start ${
                  cell.iso === inspectedDate
                    ? 'border-primary ring-1 ring-primary bg-surface-mist/70'
                    : isToday
                      ? 'border-primary/60 bg-surface-mist/40'
                      : 'border-border/70 bg-background/50 hover:border-primary/40'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      isToday ? 'text-primary' : 'text-foreground'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {isToday && (
                    <>
                      <span className="size-1.5 rounded-full bg-primary sm:hidden" aria-label="Today" />
                      <span className="hidden sm:inline-block rounded bg-primary px-1 font-mono text-[8px] font-bold text-white">
                        TODAY
                      </span>
                    </>
                  )}
                </div>
                <div className="mt-1 space-y-1">
                  {dayEvents.slice(0, 2).map((evt) => {
                    const booked = activeBookingsByEventId.has(evt.id)
                    return (
                      <div
                        key={evt.id}
                        title={`${evt.startTime} · ${evt.title}`}
                        className={`truncate rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                          booked
                            ? 'bg-teal text-white'
                            : evt.category === 'deadline'
                              ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                              : 'bg-surface-mist text-primary'
                        }`}
                      >
                        {evt.title}
                      </div>
                    )
                  })}
                  {dayEvents.length > 2 && (
                    <p className="px-1 font-mono text-[9px] text-muted-foreground">
                      +{dayEvents.length - 2} more
                    </p>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {/* Interactive Selected Date Inspector (Per-week schedules live in /weeks/[n]) */}
        <div className="border-t border-border pt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-lg font-bold text-foreground">
              Events on {formatFullDate(inspectedDate)} ({inspectedDayEvents.length})
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Full week-by-week deadlines &amp; materials are available inside each Program Week page (`Week 1–8`).
            </span>
          </div>

          {inspectedDayEvents.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
              No scheduled sessions or cutoffs on {formatShortDate(inspectedDate)}. Click any highlighted date in the calendar grid above to inspect that day’s events.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {inspectedDayEvents.map((evt) => {
                const booked = activeBookingsByEventId.get(evt.id)
                return (
                  <div
                    key={evt.id}
                    className="flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-primary">
                          <Clock className="size-3" />
                          {evt.startTime}–{evt.endTime} GMT
                        </span>
                        {evt.weekNumber && (
                          <Link
                            href={`/weeks/${evt.weekNumber}`}
                            className="font-bold text-primary hover:underline"
                          >
                            Week {evt.weekNumber} →
                          </Link>
                        )}
                      </div>
                      <p className="font-bold text-foreground">{evt.title}</p>
                      <p className="text-[11px] text-muted-foreground">{evt.host}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          downloadIcs({
                            title: evt.title,
                            date: evt.resolvedDate,
                            startTime: evt.startTime,
                            endTime: evt.endTime,
                            description: evt.description,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold hover:bg-muted"
                      >
                        <Download className="size-3" />
                        .ics
                      </button>
                      {evt.bookable && !booked && (
                        <button
                          type="button"
                          disabled={busyId === evt.id}
                          onClick={() => void handleBook(evt)}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground cursor-pointer"
                        >
                          Book
                        </button>
                      )}
                      {booked && (
                        <span className="rounded-lg bg-teal/15 px-2.5 py-1 text-[11px] font-bold text-teal">
                          {booked.status === 'PendingConfirmation' ? 'Pending Confirm' : 'Booked'}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default function CalendarPage() {
  return (
    <PortalShell>
      <CalendarContent />
    </PortalShell>
  )
}
