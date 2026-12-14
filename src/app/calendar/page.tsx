'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CalendarCheck2,
  CalendarClock,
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
  RescheduleSessionPanel,
  type RescheduleSubmitPayload,
} from '@/components/reschedule-session-panel'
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
import {
  addDaysIso,
  formatFullDate,
  formatShortDate,
  HUBSPOT_BOOKING_LINKS,
  resolveWorkshopBookingLink,
} from '@/lib/progress'
import type { CalendarCategory, ParticipantBooking } from '@/lib/types'

const CATEGORY_LABELS: Record<CalendarCategory | 'all' | 'my_bookings' | 'bookable_now', string> = {
  all: 'All Schedule',
  my_bookings: 'My Confirmed',
  bookable_now: 'Available to Book',
  deadline: 'Deadlines',
  workshop: 'Friday Workshops',
  mentoring: 'Mentoring (Optional)',
  guest_speaker: 'Guest Speakers',
  partner_clinic: 'Partner Clinics',
  program_milestone: 'Milestones',
}

const WORKSHOP_TIME_SLOTS = [
  '10:00–11:30 GMT',
  '13:00–14:30 GMT',
  '15:30–17:00 GMT',
]

function CalendarContent() {
  const { data, refresh } = usePortal()
  const [filter, setFilter] = useState<CalendarCategory | 'all' | 'my_bookings' | 'bookable_now'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [weekScope, setWeekScope] = useState('all')
  const [timeWindow, setTimeWindow] = useState<'all' | 'upcoming' | 'next_7_days' | 'past'>('all')
  const [hostFilter, setHostFilter] = useState('all')
  const [bookingStateFilter, setBookingStateFilter] = useState<'all' | 'booked' | 'unbooked_bookable' | 'deadline_only'>('all')
  const [sortOrder, setSortOrder] = useState<'date_asc' | 'bookable_first'>('date_asc')

  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date()
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() }
  })
  const [selectedDateIso, setSelectedDateIso] = useState<string>('')
  const [bookWeekNum, setBookWeekNum] = useState<number>(1)
  const [selectedWorkshopSlot, setSelectedWorkshopSlot] = useState<string>('13:00–14:30 GMT')
  const [selectedMentoringDay, setSelectedMentoringDay] = useState<'tue' | 'wed' | 'thu'>('tue')
  const [selectedSlotId, setSelectedSlotId] = useState<string>('')
  const [bookingMsg, setBookingMsg] = useState<string>('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [rescheduleBooking, setRescheduleBooking] = useState<ParticipantBooking | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !data?.weeks?.length) return
    const wkParam = Number(new URLSearchParams(window.location.search).get('week') || '')
    if (wkParam >= 1 && wkParam <= 8) {
      const targetWk = data.weeks.find((w) => w.weekNumber === wkParam)
      setBookWeekNum(wkParam)
      if (targetWk?.workshopDate) {
        const [y, m] = targetWk.workshopDate.split('-').map(Number)
        setViewMonth({ year: y, month: m - 1 })
        setSelectedDateIso(targetWk.workshopDate)
      }
    }
  }, [data?.weeks])

  const events = useMemo(
    () =>
      (data?.calendarEvents ?? []).filter(
        (e) =>
          e.category !== 'deadline' &&
          !e.id.endsWith('-release') &&
          !e.id.endsWith('-recommendations')
      ),
    [data?.calendarEvents]
  )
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

  const liveBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'Cancelled'),
    [bookings]
  )

  const queueCounts = useMemo(
    () => {
      const bookingOnlyIds = new Set(liveBookings.map((b) => b.eventId).filter(Boolean))
      const extraEvents = events.filter((e) => !bookingOnlyIds.has(e.id))
      return {
        all: liveBookings.length + extraEvents.length,
        my_bookings: bookings.filter((b) => b.status === 'Confirmed' || b.status === 'Attended').length,
        bookable_now: events.filter((e) => e.bookable && !activeBookingsByEventId.has(e.id)).length,
        workshop:
          liveBookings.filter((b) => b.bookingType === 'workshop').length +
          extraEvents.filter((e) => e.category === 'workshop').length,
        mentoring:
          liveBookings.filter((b) => b.bookingType === 'mentoring').length +
          extraEvents.filter((e) => e.category === 'mentoring').length,
        guest_speaker:
          liveBookings.filter((b) => b.bookingType === 'guest_speaker').length +
          extraEvents.filter((e) => e.category === 'guest_speaker').length,
        partner_clinic:
          liveBookings.filter((b) => b.bookingType === 'partner_clinic').length +
          extraEvents.filter((e) => e.category === 'partner_clinic').length,
        deadline: 0,
      }
    },
    [events, liveBookings, bookings, activeBookingsByEventId]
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

  const trackHubspotClick = (weekNumber: number, bookingType: 'workshop' | 'mentoring') => {
    void fetch('/api/calendar/book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'track_hubspot_click', weekNumber, bookingType }),
    }).then(() => void refresh())
  }

  const confirmHubspotSlot = async (weekNumber: number, bookingType: 'workshop' | 'mentoring') => {
    setBusyId(`hs-${bookingType}-${weekNumber}`)
    try {
      const res = await fetch('/api/calendar/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'confirm_hubspot_slot', weekNumber, bookingType }),
      })
      if (res.ok) {
        setBookingMsg(`Week ${weekNumber} ${bookingType === 'workshop' ? 'Workshop' : 'Mentoring'} HubSpot slot marked confirmed in your workspace.`)
        await refresh()
      }
    } finally {
      setBusyId('')
    }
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

  const handleSubmitParticipantReschedule = async (payload: RescheduleSubmitPayload) => {
    if (!rescheduleBooking) return
    setBusyId(rescheduleBooking.id)
    setBookingMsg('')
    try {
      const res = await fetch('/api/calendar/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reschedule',
          bookingId: rescheduleBooking.id,
          newDate: payload.newDate,
          newTimeLabel: payload.newTimeLabel,
          rescheduledBy: payload.rescheduledBy,
          reason: payload.reason,
        }),
      })
      if (res.ok) {
        setBookingMsg(
          `Rescheduled "${rescheduleBooking.title}" to ${formatShortDate(payload.newDate)} (${payload.newTimeLabel}). Your Program Team has been notified.`
        )
        setRescheduleBooking(null)
        await refresh()
      }
    } finally {
      setBusyId(null)
    }
  }

  const bookableWeeks = data.weeks
  const selectedWeekObj =
    bookableWeeks.find((w) => w.weekNumber === bookWeekNum) ?? bookableWeeks[0]
  const weekMonday = selectedWeekObj?.weekStartDate ?? data.participant.startDate
  const allowedTueIso = addDaysIso(weekMonday, 1)
  const allowedWedIso = addDaysIso(weekMonday, 2)
  const allowedThuIso = addDaysIso(weekMonday, 3)
  const allowedWorkshopIso = selectedWeekObj?.workshopDate ?? addDaysIso(weekMonday, 4)
  const allowedWorkshopDay = selectedWeekObj?.workshopDayName || 'Friday'

  const handleSelectWeekForBooking = (wn: number) => {
    setBookWeekNum(wn)
    const wk = bookableWeeks.find((w) => w.weekNumber === wn)
    if (wk?.workshopDate) {
      const [y, m] = wk.workshopDate.split('-').map(Number)
      setViewMonth({ year: y, month: m - 1 })
      setSelectedDateIso(wk.workshopDate)
    }
  }

  const filteredMentoringSlots = (selectedWeekObj?.mentoringSlots ?? []).filter((slot) => {
    const lower = slot.dayLabel.toLowerCase()
    if (selectedMentoringDay === 'tue') return lower.includes('tue')
    if (selectedMentoringDay === 'thu') return lower.includes('thu')
    return lower.includes('wed')
  })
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
        body: JSON.stringify({
          action: 'book_workshop',
          selectedDate: allowedWorkshopIso,
          selectedTimeSlot: selectedWorkshopSlot,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setBookingMsg(json.error || 'Could not confirm workshop.')
      } else {
        setBookingMsg(
          `Confirmed Week ${bookWeekNum} ${allowedWorkshopDay} Workshop (${formatShortDate(allowedWorkshopIso)} · ${selectedWorkshopSlot}).`
        )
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
    const targetIso =
      selectedMentoringDay === 'tue'
        ? allowedTueIso
        : selectedMentoringDay === 'thu'
          ? allowedThuIso
          : allowedWedIso
    const dayTitle =
      selectedMentoringDay === 'tue'
        ? 'Tuesday'
        : selectedMentoringDay === 'thu'
          ? 'Thursday'
          : 'Wednesday'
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
        setBookingMsg(`Confirmed Week ${bookWeekNum} Mentoring on ${dayTitle} (${formatShortDate(targetIso)}).`)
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
      {/* Bespoke Editorial Header with Calendar Still-Life Photography */}
      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                <CalendarDays className="size-4" />
                Sessions &amp; Participant Bookings
              </span>
              <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
                Accelerator Calendar
              </h1>
              <p className="text-sm text-muted-foreground max-w-xl">
                Book Friday workshops, Tue–Thu mentoring, and confirm guest speakers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-border bg-surface-stone/70 px-3.5 py-2 text-xs">
                <span className="font-mono font-bold text-primary">{activeBookings.length} Confirmed</span>
                <span className="text-muted-foreground"> · Workshops, Mentoring &amp; Partners</span>
              </div>
            </div>
          </div>

          <div className="relative min-h-[190px] lg:col-span-5 border-t lg:border-t-0 lg:border-l border-border">
            <img
              src="/media/calendar-bespoke-desk.jpg"
              alt="Linen schedule notebook and brass pen on travertine desk"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628]/65 via-transparent to-transparent" />
            <p className="absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
              Advance Booking Calendar · GMT
            </p>
          </div>
        </div>

        {/* Clean Session Filter Tabs */}
        <div className="border-t border-border px-6 py-4 sm:px-8">
          <QueueTabsBar<CalendarCategory | 'all' | 'my_bookings' | 'bookable_now'>
            active={filter}
            onChange={setFilter}
            tabs={
              [
                { id: 'all', label: 'All Sessions', count: queueCounts.all, tone: 'cerulean' },
                { id: 'my_bookings', label: 'My Confirmed', count: queueCounts.my_bookings, tone: 'teal' },
                { id: 'bookable_now', label: 'Available to Book', count: queueCounts.bookable_now, tone: 'amber' },
                { id: 'workshop', label: 'Workshops', count: queueCounts.workshop, tone: 'neutral' },
                { id: 'mentoring', label: 'Mentoring (Optional)', count: queueCounts.mentoring, tone: 'neutral' },
                { id: 'guest_speaker', label: 'Speakers', count: queueCounts.guest_speaker, tone: 'neutral' },
                { id: 'partner_clinic', label: 'Partners', count: queueCounts.partner_clinic, tone: 'neutral' },
              ] as QueueTabItem<CalendarCategory | 'all' | 'my_bookings' | 'bookable_now'>[]
            }
          />
        </div>
      </section>

      {/* Advance Booking Section (Fridays Workshops & Tue–Thu Mentoring across all 8 weeks) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Workshop Bookings (Specific Fridays ONLY + Time Slot Choice) */}
        <div className="relative overflow-hidden min-w-0 rounded-2xl border border-emerald-500/35 bg-card p-5 space-y-3.5 shadow-xs">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                Workshops · Specific Fridays Only
              </span>
              <h2 className="mt-1.5 font-serif text-lg font-bold text-foreground">
                Book Friday Workshop Session
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={resolveWorkshopBookingLink(data.settings, allowedWorkshopIso)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackHubspotClick(bookWeekNum, 'workshop')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:border-emerald-400"
              >
                {allowedWorkshopIso.startsWith('2027') ? '2027' : '2026'} Workshop HubSpot Link
                <ExternalLink className="size-3" />
              </a>
              <a
                href={data.settings.workshopBookingLink || HUBSPOT_BOOKING_LINKS.workshop2026}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackHubspotClick(bookWeekNum, 'workshop')}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 text-[10.5px] font-mono font-semibold text-muted-foreground hover:text-foreground"
              >
                2026 <ExternalLink className="size-2.5" />
              </a>
              <a
                href={data.settings.workshopBookingLink2027 || HUBSPOT_BOOKING_LINKS.workshop2027}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackHubspotClick(bookWeekNum, 'workshop')}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 text-[10.5px] font-mono font-semibold text-muted-foreground hover:text-foreground"
              >
                2027 <ExternalLink className="size-2.5" />
              </a>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Book current or future <strong>Friday</strong> workshops in advance from your 8-week schedule.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-foreground">
                Program Week
              </label>
              <select
                value={bookWeekNum}
                onChange={(e) => handleSelectWeekForBooking(Number(e.target.value))}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              >
                {bookableWeeks.map((w) => (
                  <option key={w.weekNumber} value={w.weekNumber}>
                    Week {w.weekNumber}: {w.title} ({w.isUnlocked ? 'Active' : `Advance · Unlocks ${formatShortDate(w.weekStartDate)}`})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-foreground">
                {allowedWorkshopDay} Date
              </label>
              <div className="rounded-xl border border-border bg-surface-stone/60 px-3 py-2 font-mono text-xs font-bold text-foreground">
                {allowedWorkshopDay.slice(0, 3)} · {formatFullDate(allowedWorkshopIso)}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-foreground">
                Time Slot (GMT)
              </label>
              <select
                value={selectedWorkshopSlot}
                onChange={(e) => setSelectedWorkshopSlot(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              >
                {WORKSHOP_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyId === 'sched-ws'}
              onClick={() => void handleBookScheduledWorkshop()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <CalendarCheck2 className="size-3.5" />
              Confirm Week {bookWeekNum} {allowedWorkshopDay} Workshop ({formatShortDate(allowedWorkshopIso)})
            </button>
            <button
              type="button"
              disabled={busyId === `hs-workshop-${bookWeekNum}`}
              onClick={() => void confirmHubspotSlot(bookWeekNum, 'workshop')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            >
              Booked via HubSpot? Mark Confirmed ✓
            </button>
          </div>
        </div>

        {/* Mentoring Bookings (Tuesday to Thursday ONLY) */}
        <div className="relative overflow-hidden min-w-0 rounded-2xl border border-violet-500/35 bg-card p-5 space-y-3.5 shadow-xs">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full border border-dashed border-violet-400/60 bg-violet-500/12 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-violet-800 dark:text-violet-300">
                Optional Mentoring · Tuesday to Thursday
              </span>
              <h2 className="mt-1.5 font-serif text-lg font-bold text-foreground">
                Book 1-to-1 Mentoring Session
              </h2>
            </div>
            <a
              href={data.settings.mentoringBookingLink || HUBSPOT_BOOKING_LINKS.mentoring}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackHubspotClick(bookWeekNum, 'mentoring')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/40 bg-violet-500/12 px-3 py-1.5 text-xs font-bold text-violet-700 dark:text-violet-300 hover:border-violet-400"
            >
              HubSpot Mentoring Link
              <ExternalLink className="size-3" />
            </a>
          </div>

          <p className="text-xs text-muted-foreground">
            Book optional Week {bookWeekNum} or future mentoring sessions in advance between{' '}
            <strong>Tuesday and Thursday</strong> ({formatShortDate(allowedTueIso)} – {formatShortDate(allowedThuIso)}). Shown in your calendar &amp; schedule; excluded from core progress %.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-foreground">
                Select Day (Tuesday to Thursday)
              </label>
              <select
                value={selectedMentoringDay}
                onChange={(e) => setSelectedMentoringDay(e.target.value as 'tue' | 'wed' | 'thu')}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
              >
                <option value="tue">Tuesday · {formatFullDate(allowedTueIso)}</option>
                <option value="wed">Wednesday · {formatFullDate(allowedWedIso)}</option>
                <option value="thu">Thursday · {formatFullDate(allowedThuIso)}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-foreground">
                Select Advisor &amp; Time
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyId === 'sched-mt'}
              onClick={() => void handleBookScheduledMentoring()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary bg-primary/10 px-4 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-60 cursor-pointer"
            >
              <CalendarCheck2 className="size-3.5" />
              Book {selectedMentoringDay === 'tue' ? 'Tuesday' : selectedMentoringDay === 'thu' ? 'Thursday' : 'Wednesday'} Mentoring Slot
            </button>
            <button
              type="button"
              disabled={busyId === `hs-mentoring-${bookWeekNum}`}
              onClick={() => void confirmHubspotSlot(bookWeekNum, 'mentoring')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/45 bg-violet-500/10 px-3 py-2 text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-500/20 cursor-pointer"
            >
              Booked via HubSpot? Mark Confirmed ✓
            </button>
          </div>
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
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-teal/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-teal">
                      {b.bookingType.replace('_', ' ')}
                    </span>
                    {b.rescheduledAt && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300">
                        Rescheduled
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {formatShortDate(b.date)} · {b.timeLabel}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-foreground">{b.title}</p>
                  <p className="text-muted-foreground">Host: {b.hostName}</p>
                  {b.rescheduledAt && b.previousDate && (
                    <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      Moved from {formatShortDate(b.previousDate)} ({b.previousTimeLabel})
                      {b.rescheduleReason ? ` · ${b.rescheduleReason}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRescheduleBooking(b)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-500/45 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300 cursor-pointer"
                  >
                    <CalendarClock className="size-3" />
                    Reschedule
                  </button>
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
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold hover:bg-muted cursor-pointer"
                  >
                    <Download className="size-3" />
                    .ics
                  </button>
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => void handleCancel(b.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <XCircle className="size-3" />
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>

          {rescheduleBooking && (
            <RescheduleSessionPanel
              title={`Reschedule: ${rescheduleBooking.title}`}
              subtitle="Use this if both parties could not fit the originally scheduled date and have agreed another time."
              currentDate={rescheduleBooking.date}
              currentTimeLabel={rescheduleBooking.timeLabel}
              history={rescheduleBooking.rescheduleHistory}
              busy={busyId === rescheduleBooking.id}
              onCancel={() => setRescheduleBooking(null)}
              onSubmit={handleSubmitParticipantReschedule}
            />
          )}
        </section>
      )}

      {/* Friday Workshops & Partner Sessions Roadmap */}
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-primary">
              Full Cohort Timetable · Holidays &amp; Partner Sessions
            </span>
            <h2 className="font-serif text-xl font-bold text-foreground">
              Friday Workshops &amp; Partner Spotlight Schedule
            </h2>
          </div>
          <span className="rounded-full border border-border bg-surface-stone/70 px-3 py-1 font-mono text-[11px] text-muted-foreground">
            {data.participant.programWeeksCount ?? 9}-Week Holiday-Adjusted Schedule
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {bookableWeeks.map((wk) => {
            const wsBooked = Boolean(wk.record?.bwBookedAt)
            return (
              <div
                key={`sched-wk-${wk.weekNumber}`}
                className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-xs ${
                  wk.weekNumber === bookWeekNum
                    ? 'border-primary bg-surface-mist/50'
                    : 'border-border bg-background/60'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-primary">
                      Week {wk.weekNumber} · {wk.displayRange}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {wk.holidayNote && (
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300">
                          Holiday Shift (Wed 30/12)
                        </span>
                      )}
                      {wsBooked && (
                        <span className="rounded bg-teal/15 px-2 py-0.5 font-mono text-[10px] font-bold text-teal">
                          Booked ✓
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="font-bold text-foreground">{wk.workshop.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Workshop: {wk.workshopDayName || 'Friday'} {formatFullDate(wk.workshopDate)} · {wk.workshop.timeLabel.replace(/^[A-Za-z]+\s*·\s*/i, '')}
                  </p>
                  {wk.partnerSession && (
                    <p className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/35 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 dark:text-indigo-200">
                      Partner Session: {wk.partnerSession.name} · {wk.partnerSession.time}
                    </p>
                  )}
                  {wk.holidayNote && (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      {wk.holidayNote}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {wk.isUnlocked ? 'Unlocked' : `Unlocks Mon ${formatShortDate(wk.weekStartDate).replace(/^[A-Za-z]+\s/, '')}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectWeekForBooking(wk.weekNumber)}
                    className="rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                  >
                    Select &amp; Book
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Monthly Calendar Grid */}
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-xl font-bold text-foreground">{monthLabel}</h2>
            <div className="flex items-center gap-1">
              {[
                { label: 'Dec 2026', year: 2026, month: 11 },
                { label: 'Jan 2027', year: 2027, month: 0 },
                { label: 'Feb 2027', year: 2027, month: 1 },
              ].map((mBtn) => (
                <button
                  key={mBtn.label}
                  type="button"
                  onClick={() => setViewMonth({ year: mBtn.year, month: mBtn.month })}
                  className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                    viewMonth.year === mBtn.year && viewMonth.month === mBtn.month
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {mBtn.label}
                </button>
              ))}
            </div>
          </div>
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

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center font-mono text-[10px] sm:text-[11px] font-semibold text-muted-foreground">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {calendarCells.map((cell, idx) => {
            if (!cell.day || !cell.iso) {
              return <div key={`empty-${idx}`} className="min-h-[54px] sm:min-h-[90px] rounded-xl bg-muted/25" />
            }
            const dayEvents = filteredEvents.filter((e) => e.resolvedDate === cell.iso)
            const dayBookings = activeBookings.filter((b) => b.date === cell.iso)
            const isToday = cell.iso === data.referenceDate
            return (
              <button
                type="button"
                key={cell.iso}
                onClick={() => setSelectedDateIso(cell.iso!)}
                className={`min-h-[54px] sm:min-h-[90px] rounded-xl border p-1 sm:p-1.5 text-left transition-colors cursor-pointer flex flex-col justify-between sm:justify-start ${
                  cell.iso === inspectedDate
                    ? 'border-primary ring-1 ring-primary bg-surface-mist/70'
                    : isToday
                      ? 'border-primary/60 bg-surface-mist/40'
                      : 'border-border/70 bg-background/50 hover:border-primary/40'
                }`}
              >
                <div className="flex items-center justify-between px-0.5 sm:px-1">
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

                {/* Compact dot indicators on narrow phones */}
                {(dayBookings.length > 0 || dayEvents.length > 0) && (
                  <div className="mt-1 flex flex-wrap gap-1 px-0.5 sm:hidden">
                    {dayBookings.slice(0, 3).map((bk) => (
                      <span
                        key={`dot-bk-${bk.id}`}
                        className="size-2 rounded-full bg-emerald-500"
                        title={bk.title}
                      />
                    ))}
                    {dayEvents
                      .filter((evt) => !dayBookings.some((bk) => bk.eventId === evt.id))
                      .slice(0, 3)
                      .map((evt) => (
                        <span
                          key={`dot-evt-${evt.id}`}
                          className={`size-2 rounded-full ${
                            evt.category === 'mentoring'
                              ? 'bg-violet-400'
                              : evt.category === 'workshop'
                                ? 'bg-emerald-400'
                                : 'bg-sky-400'
                          }`}
                          title={evt.title}
                        />
                      ))}
                  </div>
                )}

                {/* Full event badges on tablet & PC */}
                <div className="mt-1 hidden space-y-1 sm:block">
                  {dayBookings.slice(0, 2).map((bk) => (
                    <div
                      key={`cell-bk-${bk.id}`}
                      title={`Booked · ${bk.timeLabel} · ${bk.title}`}
                      className="truncate rounded bg-emerald-600 px-1.5 py-0.5 text-[9.5px] font-semibold text-white"
                    >
                      ✓ {bk.title}
                    </div>
                  ))}
                  {dayEvents
                    .filter((evt) => !dayBookings.some((bk) => bk.eventId === evt.id))
                    .slice(0, Math.max(0, 2 - dayBookings.length))
                    .map((evt) => {
                      const booked = activeBookingsByEventId.has(evt.id)
                      return (
                        <div
                          key={evt.id}
                          title={`${evt.startTime} · ${evt.title}`}
                          className={`truncate rounded px-1.5 py-0.5 text-[9.5px] font-semibold ${
                            booked
                              ? 'bg-emerald-600 text-white'
                              : evt.category === 'mentoring'
                                ? 'bg-violet-500/20 text-violet-900 dark:text-violet-200'
                                : 'bg-surface-mist text-primary'
                          }`}
                        >
                          {evt.title}
                        </div>
                      )
                    })}
                  {dayEvents.length + dayBookings.length > 2 && (
                    <p className="px-1 font-mono text-[9px] text-muted-foreground">
                      +{dayEvents.length + dayBookings.length - 2} more
                    </p>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {/* Interactive Selected Date Inspector (Shows both bookings and scheduled events) */}
        <div className="border-t border-border pt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-lg font-bold text-foreground">
              Events &amp; Bookings on {formatFullDate(inspectedDate)} (
              {inspectedDayEvents.length + activeBookings.filter((b) => b.date === inspectedDate).length})
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Full week-by-week deadlines &amp; materials are inside each Program Week page (Week 1–8).
            </span>
          </div>

          {activeBookings.filter((b) => b.date === inspectedDate).length > 0 && (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {activeBookings
                .filter((b) => b.date === inspectedDate)
                .map((bk) => (
                  <div
                    key={`insp-bk-${bk.id}`}
                    className="flex flex-col gap-2 rounded-xl border border-teal/50 bg-surface-sage/50 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-teal px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          Booked · {bk.timeLabel}
                        </span>
                      </div>
                      <p className="font-bold text-foreground">{bk.title}</p>
                      <p className="text-[11px] text-muted-foreground">{bk.hostName}</p>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {inspectedDayEvents.length === 0 &&
          activeBookings.filter((b) => b.date === inspectedDate).length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
              <span>
                No scheduled sessions or bookings on {formatShortDate(inspectedDate)}. Click any highlighted date in the calendar grid above to inspect that day’s events.
              </span>
              {filteredEvents.find((e) => e.resolvedDate >= inspectedDate) && (
                <button
                  type="button"
                  onClick={() => {
                    const nextEvt = filteredEvents.find((e) => e.resolvedDate >= inspectedDate)
                    if (!nextEvt) return
                    const [y, m] = nextEvt.resolvedDate.split('-').map(Number)
                    setViewMonth({ year: y, month: m - 1 })
                    setSelectedDateIso(nextEvt.resolvedDate)
                  }}
                  className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-1 font-bold text-primary hover:bg-primary hover:text-primary-foreground cursor-pointer"
                >
                  Jump to Next Scheduled Session →
                </button>
              )}
            </div>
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
