'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  FileUp,
  Lock,
  MessageCircle,
  Sparkles,
  Star,
  Video,
} from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import { CoreProgressBar } from '@/components/core-progress-bar'
import { WeekUnlockCelebration } from '@/components/week-unlock-celebration'
import { addDaysIso, formatFullDate, formatShortDate } from '@/lib/progress'

function WeekDetailContent() {
  const params = useParams<{ weekNumber: string }>()
  const weekNumber = Number(params.weekNumber)
  const { data, refresh } = usePortal()

  const week = data?.weeks.find((w) => w.weekNumber === weekNumber)

  // Questionnaire state
  const [qAnswers, setQAnswers] = useState<Record<string, string | number>>({})
  const [qSaving, setQSaving] = useState(false)
  const [qSavedMsg, setQSavedMsg] = useState('')

  // Assignment upload state
  const [assignTitle, setAssignTitle] = useState('')
  const [assignUrl, setAssignUrl] = useState('')
  const [assignNotes, setAssignNotes] = useState('')
  const [assignFile, setAssignFile] = useState<File | null>(null)
  const [assignSaving, setAssignSaving] = useState(false)
  const [assignMsg, setAssignMsg] = useState('')

  // Mentoring & Workshop booking state
  const [selectedSlotId, setSelectedSlotId] = useState('')
  const [selectedMentoringDate, setSelectedMentoringDate] = useState('')
  const [selectedWorkshopSlot, setSelectedWorkshopSlot] = useState('13:00–14:30 GMT')
  const [mentorNotes, setMentorNotes] = useState('')
  const [bookingBusy, setBookingBusy] = useState(false)
  const [bookingMsg, setBookingMsg] = useState('')

  // Feedback state
  const [matRating, setMatRating] = useState(5)
  const [sesRating, setSesRating] = useState(5)
  const [clarRating, setClarRating] = useState(5)
  const [highlights, setHighlights] = useState('')
  const [improvements, setImprovements] = useState('')
  const [fbSaving, setFbSaving] = useState(false)
  const [fbSavedMsg, setFbSavedMsg] = useState('')

  // Eupnea AI Coach state (gemini-4-hydrogen)
  const [coachQuestion, setCoachQuestion] = useState('')
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachSource, setCoachSource] = useState('')
  const [coachBrief, setCoachBrief] = useState<{
    focusAngle: string
    whyItMatters: string
    prepChecklist: string[]
    mentorQuestion: string
  } | null>(null)

  const handleGenerateBrief = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!week) return
    setCoachLoading(true)
    setCoachSource('')
    try {
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'founder_week_brief',
          weekNumber: week.weekNumber,
          focusQuestion: coachQuestion,
        }),
      })
      const json = (await res.json()) as {
        source?: string
        data?: {
          focusAngle: string
          whyItMatters: string
          prepChecklist: string[]
          mentorQuestion: string
        }
      }
      if (res.ok && json.data) {
        setCoachBrief(json.data)
        setCoachSource(
          json.source === 'gemini-4-hydrogen'
            ? 'Live via Gemini API (gemini-4-hydrogen)'
            : 'Eupnea Structured Coach'
        )
      }
    } finally {
      setCoachLoading(false)
    }
  }

  useEffect(() => {
    if (!week) return
    setAssignTitle(week.assignment.title)
    if (week.mentoringSlots[0]) {
      setSelectedSlotId(week.record?.bmSlotId || week.mentoringSlots[0].id)
    }
    if (week.record?.questionnaireResponse) {
      setQAnswers(week.record.questionnaireResponse.answers)
    } else {
      const defaults: Record<string, string | number> = {}
      week.questionnaire.forEach((q) => {
        if (q.type === 'familiarity') defaults[q.id] = 3
        else defaults[q.id] = ''
      })
      setQAnswers(defaults)
    }
    if (week.record?.feedback) {
      setMatRating(week.record.feedback.materialRating)
      setSesRating(week.record.feedback.sessionRating)
      setClarRating(week.record.feedback.clarityRating)
      setHighlights(week.record.feedback.highlights)
      setImprovements(week.record.feedback.improvements)
    } else {
      setMatRating(5)
      setSesRating(5)
      setClarRating(5)
      setHighlights('')
      setImprovements('')
    }
  }, [week?.weekNumber, week?.record?.questionnaireResponse?.submittedAt, week?.record?.feedback?.submittedAt])

  if (!data) return null

  if (!week) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
        <h1 className="font-serif text-2xl font-bold">Program Week Not Found</h1>
        <p className="text-sm text-muted-foreground">Please select a week between 1 and 8.</p>
        <Link href="/" className="inline-block rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground">
          Back to Program Overview
        </Link>
      </div>
    )
  }

  const record = week.record

  const handleQuestionnaireSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setQSaving(true)
    setQSavedMsg('')
    try {
      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submit_questionnaire', answers: qAnswers }),
      })
      if (res.ok) {
        setQSavedMsg('Familiarity assessment saved.')
        await refresh()
      }
    } finally {
      setQSaving(false)
    }
  }

  const handleAssignmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAssignSaving(true)
    setAssignMsg('')
    try {
      const formData = new FormData()
      formData.append('title', assignTitle || week.assignment.title)
      formData.append('presentationUrl', assignUrl)
      formData.append('notes', assignNotes)
      if (assignFile) formData.append('file', assignFile)

      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        body: formData,
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setAssignMsg(json.error || 'Could not submit assignment.')
      } else {
        setAssignFile(null)
        setAssignUrl('')
        setAssignNotes('')
        setAssignMsg(`Submitted! Your Week ${week.weekNumber} assignment is recorded as complete.`)
        await refresh()
      }
    } finally {
      setAssignSaving(false)
    }
  }

  const handleBookMentoring = async () => {
    setBookingBusy(true)
    setBookingMsg('')
    try {
      const slotObj = week.mentoringSlots.find((s) => s.id === selectedSlotId)
      const lowerDay = slotObj?.dayLabel.toLowerCase() ?? ''
      const defaultDayDate = lowerDay.includes('tue')
        ? addDaysIso(week.weekStartDate, 1)
        : lowerDay.includes('thu')
          ? addDaysIso(week.weekStartDate, 3)
          : addDaysIso(week.weekStartDate, 2)
      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'book_mentoring',
          slotId: selectedSlotId,
          selectedDate: selectedMentoringDate || defaultDayDate,
          topicNotes: mentorNotes,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setBookingMsg(json.error || 'Could not book mentoring slot.')
      } else {
        setBookingMsg('Mentoring session confirmed (Tuesday–Thursday schedule) and added to your Calendar.')
        await refresh()
      }
    } finally {
      setBookingBusy(false)
    }
  }

  const handleBookWorkshop = async () => {
    setBookingBusy(true)
    setBookingMsg('')
    try {
      const workshopIso = week.workshopDate || addDaysIso(week.weekStartDate, 4)
      const dayLabel = week.workshopDayName || 'Friday'
      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'book_workshop',
          selectedDate: workshopIso,
          selectedTimeSlot: selectedWorkshopSlot,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setBookingMsg(json.error || 'Could not confirm workshop booking.')
      } else {
        setBookingMsg(
          `${dayLabel} Workshop (${formatShortDate(workshopIso)} · ${selectedWorkshopSlot}) seat confirmed!`
        )
        await refresh()
      }
    } finally {
      setBookingBusy(false)
    }
  }

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFbSaving(true)
    setFbSavedMsg('')
    try {
      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_feedback',
          materialRating: matRating,
          sessionRating: sesRating,
          clarityRating: clarRating,
          highlights,
          improvements,
        }),
      })
      if (res.ok) {
        setFbSavedMsg('Thank you — your feedback has been sent to our Accelerator Program Manager & Delivery Team.')
        await refresh()
      }
    } finally {
      setFbSaving(false)
    }
  }

  const isLockedFutureWeek = !week.isUnlocked
  const nextWeekObj = data.weeks.find((w) => w.weekNumber === week.weekNumber + 1)
  const canJumpNext = Boolean(nextWeekObj?.isUnlocked)
  const isFreshlyUnlocked = week.weekNumber > 1 && week.isUnlocked && week.progress.percent === 0
  const workshopIso = week.workshopDate || addDaysIso(week.weekStartDate, 4)
  const workshopDayName = week.workshopDayName || 'Friday'

  if (isLockedFutureWeek) {
    const highestOpen =
      data.weeks.filter((w) => w.isUnlocked).slice(-1)[0]?.weekNumber ?? 1
    return (
      <div className="animate-enter mx-auto max-w-2xl rounded-3xl border border-amber-500/40 bg-card p-8 sm:p-10 text-center space-y-5 shadow-lg">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-500 animate-float-slow">
          <Lock className="size-7" />
        </span>
        <div className="space-y-2">
          <span className="inline-block rounded-full bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Stage {week.weekNumber} Locked
          </span>
          <h1 className="font-serif text-3xl font-bold text-foreground">
            Week {week.weekNumber} Unlocks Monday {formatFullDate(week.weekStartDate)}
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Materials &amp; tasks unlock automatically on their scheduled Monday regardless of prior week completion.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href={`/weeks/${highestOpen}`}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95"
          >
            <ArrowLeft className="size-3.5" />
            Go to Week {highestOpen}
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            Program Overview
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-7">
      <WeekUnlockCelebration participantId={data.participant.id} weeks={data.weeks} />

      {/* Top Breadcrumb & Week Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-3.5" />
          Back to Program Overview
        </Link>

        <div className="flex items-center gap-2">
          {week.weekNumber > 1 && (
            <Link
              href={`/weeks/${week.weekNumber - 1}`}
              className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted"
            >
              ← Week {week.weekNumber - 1}
            </Link>
          )}
          {canJumpNext && (
            <Link
              href={`/weeks/${week.weekNumber + 1}`}
              className="rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
            >
              Week {week.weekNumber + 1} →
            </Link>
          )}
        </div>
      </div>

      {/* Bespoke Editorial Week Hero with Strategy Desk Photography */}
      <section className={`${isFreshlyUnlocked ? 'animate-unlock-card border-emerald-400/60' : 'animate-enter border-border'} relative overflow-hidden rounded-3xl border bg-card shadow-sm`}>
        {isFreshlyUnlocked && (
          <div className="animate-shimmer-bar pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400" />
        )}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-surface-mist px-3 py-1 font-mono text-[11px] font-semibold text-primary">
                Week {week.weekNumber} of 8 · {week.consultingPillar}
              </span>
              <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
                Unlocks Monday {formatFullDate(week.weekStartDate)}
              </span>
              {isFreshlyUnlocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 px-3 py-1 text-[11px] font-bold text-white shadow-xs">
                  <Sparkles className="size-3" />
                  Newly Unlocked Stage
                </span>
              )}
              {isLockedFutureWeek && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                  Future Week Locked Until Monday
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
              Program Week {week.weekNumber}: {week.title}
            </h1>

            {!isLockedFutureWeek ? (
              <>
                <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {week.briefDescription}
                </p>

                <div className="grid gap-2.5 pt-2 sm:grid-cols-3">
                  {week.learningOutcomes.map((outcome) => (
                    <div
                      key={outcome}
                      className="flex items-start gap-2 rounded-xl border border-border/80 bg-background/60 p-3 text-xs leading-relaxed text-foreground"
                    >
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-teal" />
                      <span>{outcome}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="max-w-xl text-sm text-muted-foreground">
                Materials &amp; tasks unlock on{' '}
                <strong className="text-foreground">Mon {formatFullDate(week.weekStartDate)}</strong>. Advance bookings are open below.
              </p>
            )}
          </div>

          <div className="relative min-h-[190px] lg:col-span-4 border-t lg:border-t-0 lg:border-l border-border">
            <img
              src="/media/atelier-strategy-table.jpg"
              alt="Strategy matrix notebook and brass pen on slate studio desk"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628]/70 via-transparent to-transparent" />
            <p className="absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
              Week {week.weekNumber} Workspace
            </p>
          </div>
        </div>

        {!isLockedFutureWeek && (
          <div className="border-t border-border px-6 py-5 sm:px-8">
            <CoreProgressBar summary={week.progress} />
          </div>
        )}

        {!isLockedFutureWeek && (
          <div className="flex gap-2 overflow-x-auto border-t border-border/70 px-4 py-3.5 sm:flex-wrap sm:overflow-visible sm:px-8 sm:py-4">
            {[
              { href: '#week-schedule', label: 'Schedule & Deadlines' },
              { href: '#downloads', label: '1. Downloads' },
              { href: '#questionnaire', label: '2. Questionnaire' },
              { href: '#assignment', label: '3. Weekly Assignment' },
              { href: '#sessions', label: 'Mentoring & Workshop Bookings' },
              { href: '#recommendations', label: 'Consulting Recommendations' },
              { href: '#feedback', label: '4. Feedback' },
            ].map((pill) => (
              <a
                key={pill.href}
                href={pill.href}
                className="shrink-0 whitespace-nowrap rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {pill.label}
              </a>
            ))}
          </div>
        )}
      </section>

      {isLockedFutureWeek ? (
        <section className="rounded-2xl border border-amber-500/40 bg-amber-500/12 p-5 text-sm text-amber-950 dark:text-amber-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 font-serif text-base sm:text-lg font-bold">
              <Lock className="size-4 text-amber-500 shrink-0" />
              Week {week.weekNumber} Materials Locked Until Mon {formatFullDate(week.weekStartDate)}
            </p>
            <span className="text-xs font-medium">
              Advance mentoring &amp; Friday workshop booking open below.
            </span>
          </div>
          {data.participant.role === 'admin' && (
            <p className="text-xs text-amber-800 dark:text-amber-300/90">
              Delivery Team view mirrors participant Monday-unlock rules. To upload future materials or simulate future Mondays, open{' '}
              <Link href="/admin" className="font-bold underline">
                Delivery Team Console
              </Link>
              .
            </p>
          )}
        </section>
      ) : (
        <>

      {/* Week Schedule & Deadlines (Shows mentoring sessions in weekly schedule while excluded from progress bar %) */}
      <section id="week-schedule" className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-primary">
              Week {week.weekNumber} Timeline · Future Sessions Bookable in Advance
            </p>
            <h2 className="font-serif text-xl font-bold text-foreground">
              Week {week.weekNumber} Schedule &amp; Deadlines
            </h2>
          </div>
          <span className="rounded-full bg-surface-stone px-3 py-1 font-mono text-[11px] text-foreground">
            {formatShortDate(week.weekStartDate)} – {formatShortDate(addDaysIso(week.weekStartDate, 8))}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              id: `sched-w${week.weekNumber}-mon`,
              date: week.weekStartDate,
              time: '09:00 GMT',
              badge: 'Core · Monday',
              title: `Week ${week.weekNumber} Materials Unlock`,
              description: week.downloads[0]?.title || 'Download Monday core pack & checklist.',
              host: 'Eupnea Program Desk',
              booked: Boolean(record?.ddCompletedAt),
            },
            {
              id: `sched-w${week.weekNumber}-men`,
              date: addDaysIso(week.weekStartDate, 1),
              time: 'Tue–Thu Slots',
              badge: 'Optional Mentoring · Excluded from %',
              title: '1-to-1 Weekly Mentoring (Tue–Thu)',
              description: 'Optional session bookable Tuesday to Thursday in advance.',
              host: 'Advisory Team',
              booked: Boolean(record?.bmBookedAt),
            },
            {
              id: `sched-w${week.weekNumber}-sa`,
              date: addDaysIso(week.weekStartDate, 2),
              time: '18:00 GMT',
              badge: 'Core · Wednesday',
              title: `Assignment Due: ${week.assignment.title}`,
              description: 'Submit deck, notes, or file before workshop synthesis.',
              host: 'Advisory Team',
              booked: Boolean(record?.saSubmittedAt),
            },
            {
              id: `sched-w${week.weekNumber}-ws`,
              date: workshopIso,
              time: `${workshopDayName.slice(0, 3)} · GMT Slots`,
              badge: `Core · ${workshopDayName}`,
              title: week.workshop.title,
              description: `Scheduled ${workshopDayName} live workshop — reserve preferred time slot.`,
              host: 'Founder of Eupnea',
              booked: Boolean(record?.bwBookedAt),
            },
            {
              id: `sched-w${week.weekNumber}-rec`,
              date: addDaysIso(week.weekStartDate, 8),
              time: '12:00 GMT',
              badge: 'Core · Next Tuesday',
              title: `Week ${week.weekNumber} Consulting Recommendations`,
              description: 'Written recommendations published following workshop review.',
              host: 'Founder of Eupnea',
              booked: Boolean(record?.rPublishedAt),
            },
          ].map((slot) => {
            const matchingBooking = data.bookings.find(
              (b) =>
                b.weekNumber === week.weekNumber &&
                b.status !== 'Cancelled' &&
                ((slot.id.endsWith('-men') && b.bookingType === 'mentoring') ||
                  (slot.id.endsWith('-ws') && b.bookingType === 'workshop'))
            )
            return (
              <div
                key={slot.id}
                className={`min-w-0 rounded-xl border p-3.5 text-xs space-y-1.5 ${
                  matchingBooking || slot.booked
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-border/80 bg-background/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="rounded bg-surface-mist px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                    {formatShortDate(matchingBooking?.date ?? slot.date)} ·{' '}
                    {matchingBooking?.timeLabel ?? slot.time}
                  </span>
                  <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                    {slot.badge}
                  </span>
                </div>
                <p className="font-bold text-foreground">
                  {matchingBooking ? `${matchingBooking.title} ✓` : slot.title}
                </p>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{slot.description}</p>
                <p className="text-[10px] font-mono text-muted-foreground">
                  Host: {matchingBooking?.hostName ?? slot.host}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Consulting Recommendations Spotlight (XR) */}
      <section
        id="recommendations"
        className={`rounded-2xl border p-6 shadow-xs ${
          record?.recommendation
            ? 'border-teal/40 bg-surface-sage/70'
            : 'border-border bg-card'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className={`size-5 ${record?.recommendation ? 'text-teal' : 'text-primary'}`} />
            <h2 className="font-serif text-xl font-bold text-foreground">
              Consulting Recommendations
            </h2>
          </div>
          {record?.recommendation ? (
            <span className="rounded-full bg-teal px-3 py-1 font-mono text-[11px] font-bold text-white">
              Published · {formatShortDate(record.recommendation.publishedAt.slice(0, 10))}
            </span>
          ) : (
            <span className="rounded-full bg-muted px-3 py-1 font-mono text-[11px] font-semibold text-muted-foreground">
              Unlocks Tuesday Following Workshop
            </span>
          )}
        </div>

        {record?.recommendation ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-foreground">
              {record.recommendation.summary}
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-card/90 p-4">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-teal">
                  Key Strengths Observed
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-foreground">
                  {record.recommendation.strengths.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-border/70 bg-card/90 p-4">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-primary">
                  Priority Actions For Next Week
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-foreground">
                  {record.recommendation.priorityActions.map((a) => (
                    <li key={a}>→ {a}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Reviewed by <strong className="text-foreground">{record.recommendation.advisorName}</strong>
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Normally published on Tuesday the following week after our advisory team reviews your Week {week.weekNumber} assignment submission and Friday workshop participation.
          </p>
        )}
      </section>

      {/* Personalized Weekly Preparation Brief */}
      <section className="rounded-2xl border border-primary/25 bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
              Eupnea Advisory Preparation Brief
            </p>
            <h2 className="font-serif text-xl font-bold text-foreground">
              Tailor Week {week.weekNumber} to {data.participant.company}
            </h2>
          </div>
          {coachSource && (
            <span className="rounded-full bg-surface-mist px-2.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
              {coachSource}
            </span>
          )}
        </div>

        <form onSubmit={handleGenerateBrief} className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={coachQuestion}
            onChange={(e) => setCoachQuestion(e.target.value)}
            placeholder={`Optional focus question for ${week.consultingPillar} (e.g. pricing tier, pilot scope, customer proof)...`}
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={coachLoading}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer shrink-0"
          >
            <Sparkles className="size-3.5" />
            {coachLoading ? 'Generating Brief...' : 'Generate Startup Prep Brief'}
          </button>
        </form>

        {coachBrief && (
          <div className="rounded-xl border border-border bg-surface-stone/60 p-4 space-y-3 text-xs">
            <p className="font-serif text-base font-bold text-foreground">{coachBrief.focusAngle}</p>
            <p className="text-muted-foreground leading-relaxed">{coachBrief.whyItMatters}</p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="min-w-0 rounded-lg border border-border bg-card p-3 space-y-1.5">
                <p className="font-mono text-[10px] font-bold uppercase text-teal">
                  3-Step Prep Checklist
                </p>
                <ul className="space-y-1 text-foreground">
                  {coachBrief.prepChecklist.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div className="min-w-0 rounded-lg border border-border bg-card p-3 space-y-1.5">
                <p className="font-mono text-[10px] font-bold uppercase text-primary">
                  Suggested Question for Mentoring / Friday Workshop
                </p>
                <p className="text-foreground leading-relaxed">{coachBrief.mentorQuestion}</p>
              </div>
            </div>
          </div>
        )}
      </section>
        </>
      )}

      {/* Weekly Bookings & Attendance (Always Open for Advance Bookings) */}
      <section id="sessions" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Opt-in Mentoring (Tuesday to Thursday ONLY) */}
        <div className="relative overflow-hidden min-w-0 rounded-2xl border border-violet-500/35 bg-card p-6 space-y-4 shadow-xs">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-violet-400/60 bg-violet-500/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-violet-800 dark:text-violet-300">
                Optional · Tuesday to Thursday · Excluded from %
              </span>
              <h2 className="mt-2 font-serif text-xl font-bold text-foreground">
                Weekly Mentoring Session
              </h2>
            </div>
            {record?.bmBookedAt && (
              <span className="rounded-full bg-teal/15 px-2.5 py-1 text-[11px] font-bold text-teal">
                {record.mAttended ? 'Attended' : 'Booked'}
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Optional 1-to-1 mentoring sessions can be booked in advance on{' '}
            <strong>Tuesday to Thursday</strong> (Tue {formatShortDate(addDaysIso(week.weekStartDate, 1))}, Wed{' '}
            {formatShortDate(addDaysIso(week.weekStartDate, 2))}, or Thu{' '}
            {formatShortDate(addDaysIso(week.weekStartDate, 3))}). Shown in your weekly schedule &amp; Calendar, and excluded from your progress bar %.
          </p>

          <div className="rounded-xl border border-primary/25 bg-surface-mist/50 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-foreground">Accelerator Program Manager’s Mentoring Link (Tue–Thu)</span>
            <a
              href={data.settings.mentoringBookingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
            >
              Open Mentoring Booking Link
              <ExternalLink className="size-3" />
            </a>
          </div>

          <div className="space-y-2">
            {week.mentoringSlots.map((slot) => {
              const lower = slot.dayLabel.toLowerCase()
              const slotIso = lower.includes('tue')
                ? addDaysIso(week.weekStartDate, 1)
                : lower.includes('thu')
                  ? addDaysIso(week.weekStartDate, 3)
                  : addDaysIso(week.weekStartDate, 2)
              return (
                <label
                  key={slot.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition-colors ${
                    selectedSlotId === slot.id
                      ? 'border-primary bg-surface-mist/50'
                      : 'border-border bg-background/50 hover:bg-muted/50'
                  }`}
                >
                  <input
                    type="radio"
                    name={`mentoring-slot-${week.weekNumber}`}
                    checked={selectedSlotId === slot.id}
                    onChange={() => {
                      setSelectedSlotId(slot.id)
                      setSelectedMentoringDate(slotIso)
                    }}
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <p className="font-bold text-foreground">
                      {slot.dayLabel} ({formatShortDate(slotIso)}) · {slot.timeLabel} — {slot.mentorName}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {slot.mentorRole} · {slot.topicFocus}
                    </p>
                  </div>
                </label>
              )
            })}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-foreground">
              Preferred Mentoring Day (Tuesday to Thursday)
            </label>
            <select
              value={selectedMentoringDate || addDaysIso(week.weekStartDate, 2)}
              onChange={(e) => setSelectedMentoringDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
            >
              <option value={addDaysIso(week.weekStartDate, 1)}>
                Tuesday · {formatFullDate(addDaysIso(week.weekStartDate, 1))}
              </option>
              <option value={addDaysIso(week.weekStartDate, 2)}>
                Wednesday · {formatFullDate(addDaysIso(week.weekStartDate, 2))}
              </option>
              <option value={addDaysIso(week.weekStartDate, 3)}>
                Thursday · {formatFullDate(addDaysIso(week.weekStartDate, 3))}
              </option>
            </select>
          </div>

          <input
            type="text"
            value={mentorNotes}
            onChange={(e) => setMentorNotes(e.target.value)}
            placeholder="Optional agenda or specific question for your mentor..."
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
          />

          <button
            type="button"
            disabled={bookingBusy}
            onClick={() => void handleBookMentoring()}
            className="inline-flex items-center gap-2 rounded-xl border border-primary bg-primary/10 px-4 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-60 cursor-pointer"
          >
            <CalendarCheck2 className="size-3.5" />
            {record?.bmBookedAt ? 'Update Mentoring Slot' : 'Book Opt-in Mentoring'}
          </button>
          {bookingMsg && <p className="text-xs font-semibold text-teal">{bookingMsg}</p>}
        </div>

        {/* Friday Workshop (Scheduled Fridays ONLY + Time Slot Selection) */}
        <div className="relative overflow-hidden min-w-0 rounded-2xl border border-emerald-500/35 bg-card p-6 flex flex-col justify-between space-y-4 shadow-xs">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  Core Friday Activity · Book by Thursday
                </span>
                <h2 className="mt-2 font-serif text-xl font-bold text-foreground">
                  {week.workshop.title}
                </h2>
              </div>
              {record?.wAttended ? (
                <span className="rounded-full bg-teal px-2.5 py-1 text-[11px] font-bold text-white">
                  Attended
                </span>
              ) : record?.bwBookedAt ? (
                <span className="rounded-full bg-teal/15 px-2.5 py-1 text-[11px] font-bold text-teal">
                  Seat Confirmed
                </span>
              ) : null}
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              {week.workshop.summary}
            </p>

            <div className="rounded-xl border border-primary/25 bg-surface-mist/50 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-foreground">Accelerator Program Manager’s Workshop Link (Fridays Only)</span>
              <a
                href={data.settings.workshopBookingLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
              >
                Open Workshop Booking Link
                <ExternalLink className="size-3" />
              </a>
            </div>

            <div className="rounded-xl border border-border/80 bg-background/60 p-3.5 text-xs space-y-2">
              <p>
                <strong className="text-foreground">Scheduled {workshopDayName} Date:</strong>{' '}
                {formatFullDate(workshopIso)}
              </p>
              <p>
                <strong className="text-foreground">Facilitator:</strong> Founder of Eupnea &amp; Advisory Team
              </p>
              <p>
                <strong className="text-foreground">Format:</strong> {week.workshop.format}
              </p>
              <div className="pt-1">
                <label className="mb-1 block text-[11px] font-bold text-foreground">
                  Choose Available {workshopDayName} Time Slot (GMT)
                </label>
                <select
                  value={selectedWorkshopSlot}
                  onChange={(e) => setSelectedWorkshopSlot(e.target.value)}
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground"
                >
                  <option value="10:00–11:30 GMT">Morning Cohort Session · 10:00–11:30 GMT</option>
                  <option value="13:00–14:30 GMT">Midday Cohort Session · 13:00–14:30 GMT</option>
                  <option value="15:30–17:00 GMT">Afternoon Cohort Session · 15:30–17:00 GMT</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={bookingBusy}
              onClick={() => void handleBookWorkshop()}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer ${
                record?.bwBookedAt
                  ? 'border border-teal bg-surface-sage text-teal hover:bg-teal hover:text-white'
                  : 'bg-primary text-primary-foreground hover:opacity-90'
              }`}
            >
              <CalendarCheck2 className="size-3.5" />
              {record?.bwBookedAt
                ? `Update ${workshopDayName} ${formatShortDate(workshopIso)} Time Slot`
                : `Confirm ${workshopDayName} ${formatShortDate(workshopIso)} Seat`}
            </button>

            {!isLockedFutureWeek && week.workshop.joinLink && (
              <a
                href={week.workshop.joinLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted"
              >
                <Video className="size-3.5 text-primary" />
                Workshop Room Link
                <ExternalLink className="size-3" />
              </a>
            )}
          </div>
          {record?.bwBookedAt && !record?.wAttended && (
            <p className="text-[11px] text-muted-foreground">
              Seat reserved. Attendance is verified by our Delivery Team following Friday’s workshop.
            </p>
          )}
        </div>
      </section>

      {!isLockedFutureWeek && (
        <>
      {/* SECTION 1: DOWNLOADS (Unlocks Current Week Each Monday) */}
      <section id="downloads" className="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-card p-6 sm:p-7 space-y-4 shadow-xs">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-300">
              Section 1 · Monday Program Materials
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground">Downloads</h2>
          </div>
          {week.weekStartDate > data.referenceDate ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
              Unlocks Monday {formatShortDate(week.weekStartDate)}
            </span>
          ) : record?.ddCompletedAt ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal/15 px-3 py-1 text-xs font-bold text-teal">
              <CheckCircle2 className="size-3.5" />
              Materials Downloaded
            </span>
          ) : null}
        </div>

        {week.weekStartDate > data.referenceDate && (
          <div className="rounded-xl border border-amber-300/80 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/25 px-4 py-3 text-xs text-amber-950 dark:text-amber-200">
            <strong>Future Week Materials Locked:</strong> Week {week.weekNumber} materials unlock automatically on{' '}
            <strong>Monday {formatFullDate(week.weekStartDate)}</strong>. You can still book Week {week.weekNumber} mentoring sessions (Tue–Thu) and Friday Workshop seats in advance above.
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          {week.downloads.map((item) => {
            const downloaded = record?.downloadedMaterialIds.includes(item.id)
            const locked = week.weekStartDate > data.referenceDate
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-background/60 p-4 space-y-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-surface-stone px-2 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                      {item.fileType}
                    </span>
                    {item.isCoreMaterial && (
                      <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-bold text-primary">
                        Core Material
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-[11px] text-muted-foreground">{item.fileSize}</span>
                  {locked ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                      Unlocks {formatShortDate(week.weekStartDate)}
                    </span>
                  ) : (
                    <a
                      href={`/api/downloads/material/${week.weekNumber}/${item.id}`}
                      onClick={() => setTimeout(() => void refresh(), 750)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        downloaded
                          ? 'bg-teal/15 text-teal hover:bg-teal/25'
                          : 'bg-primary text-primary-foreground hover:opacity-90'
                      }`}
                    >
                      <Download className="size-3.5" />
                      {downloaded ? 'Download Again' : 'Download'}
                    </a>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* SECTION 2: QUESTIONNAIRE */}
      <section id="questionnaire" className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-card p-6 sm:p-7 space-y-5 shadow-xs">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-300">
              Section 2 · Concept Familiarity Check
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground">Questionnaire</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Help the Founder of Eupnea and our Delivery Team gauge how familiar you are with the concepts covered in Week {week.weekNumber}.
            </p>
          </div>
          {record?.questionnaireResponse && (
            <div className="rounded-xl bg-teal/15 px-3.5 py-2 text-right">
              <p className="font-mono text-[10px] font-bold uppercase text-teal">Saved Familiarity</p>
              <p className="font-mono text-base font-bold text-teal">
                {record.questionnaireResponse.averageFamiliarity} / 5.0
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleQuestionnaireSubmit} className="space-y-4">
          {week.questionnaire.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-xl border border-border/80 bg-background/60 p-4 space-y-2.5"
            >
              <label className="block text-sm font-semibold text-foreground">
                {idx + 1}. {q.prompt}
              </label>
              {q.helperText && <p className="text-xs text-muted-foreground">{q.helperText}</p>}

              {q.type === 'familiarity' ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {[
                    { val: 1, label: '1 · Brand New' },
                    { val: 2, label: '2 · Familiar by Name' },
                    { val: 3, label: '3 · Partially Applied' },
                    { val: 4, label: '4 · Confident' },
                    { val: 5, label: '5 · Mastered' },
                  ].map((opt) => {
                    const selected = qAnswers[q.id] === opt.val
                    return (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setQAnswers((prev) => ({ ...prev, [q.id]: opt.val }))}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card text-foreground hover:border-primary/50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <textarea
                  rows={3}
                  value={String(qAnswers[q.id] ?? '')}
                  onChange={(e) => setQAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Share any context or specific question for our advisors..."
                  className="w-full rounded-xl border border-border bg-card p-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              )}
            </div>
          ))}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={qSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              <ClipboardList className="size-3.5" />
              {qSaving ? 'Saving...' : 'Save Familiarity Questionnaire'}
            </button>
            {qSavedMsg && <span className="text-xs font-semibold text-teal">{qSavedMsg}</span>}
          </div>
        </form>
      </section>

      {/* SECTION 3: WEEKLY ASSIGNMENT */}
      <section id="assignment" className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-card p-6 sm:p-7 space-y-5 shadow-xs">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-600" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              Section 3 · Due {week.assignment.dueDayLabel}
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground">Weekly Assignment</h2>
          </div>
          {record?.saSubmittedAt && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal/15 px-3 py-1 text-xs font-bold text-teal">
              <CheckCircle2 className="size-3.5" />
              Submitted
            </span>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Assignment Brief */}
          <div className="rounded-xl border border-border bg-surface-stone/60 p-5 space-y-3 lg:col-span-5">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-foreground">
              <BookOpen className="size-3.5 text-primary" />
              {week.assignment.title}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">{week.assignment.brief}</p>
            <div className="pt-1">
              <p className="text-xs font-bold text-foreground">Expected Deliverables:</p>
              <ul className="mt-1.5 space-y-1.5 text-xs text-muted-foreground">
                {week.assignment.deliverables.map((d) => (
                  <li key={d}>• {d}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Submission Form */}
          <form onSubmit={handleAssignmentSubmit} className="space-y-4 lg:col-span-7">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Submission Title
              </label>
              <input
                type="text"
                value={assignTitle}
                onChange={(e) => setAssignTitle(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Upload Presentation / Assignment File (PDF, PPTX, DOCX, XLSX)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-background/60 px-4 py-5 text-center transition-colors hover:border-primary">
                <FileUp className="size-6 text-primary mb-1.5" />
                <span className="text-xs font-semibold text-foreground">
                  {assignFile ? assignFile.name : 'Click to attach your assignment or pitch deck'}
                </span>
                <span className="mt-0.5 text-[11px] text-muted-foreground">
                  Stored securely for Founder of Eupnea &amp; Advisory Team review
                </span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setAssignFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Or Link to Presentation / Notion / Slides (Optional)
              </label>
              <input
                type="url"
                value={assignUrl}
                onChange={(e) => setAssignUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Summary Notes for Advisory Review
              </label>
              <textarea
                rows={3}
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                placeholder="Highlight what changed this week or where you'd like direct feedback..."
                className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={assignSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <FileUp className="size-3.5" />
                {assignSaving ? 'Uploading...' : 'Submit Weekly Assignment'}
              </button>
              {assignMsg && <span className="text-xs font-semibold text-teal">{assignMsg}</span>}
            </div>
          </form>
        </div>

        {/* Submission History */}
        {record && record.submissions.length > 0 && (
          <div className="border-t border-border pt-4 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Your Submitted Files &amp; Versions
            </h3>
            <div className="space-y-2">
              {record.submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-4 py-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-bold text-foreground">{sub.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Submitted {formatShortDate(sub.submittedAt.slice(0, 10))}
                      {sub.fileName ? ` · File: ${sub.fileName}` : ''}
                      {sub.notes ? ` · "${sub.notes}"` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-[10px] font-bold text-teal">
                      {sub.status}
                    </span>
                    {sub.storedFileName && (
                      <a
                        href={`/api/downloads/submission/${sub.storedFileName}`}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-semibold hover:bg-muted"
                      >
                        Download
                      </a>
                    )}
                    {sub.presentationUrl && (
                      <a
                        href={sub.presentationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-semibold hover:bg-muted"
                      >
                        Open Link
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 4: FEEDBACK */}
      <section id="feedback" className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-card p-6 sm:p-7 space-y-5 shadow-xs">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-rose-500" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
              Section 4 · Continuous Program Improvement
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground">Feedback</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Share candid weekly feedback with our Accelerator Program Manager and Delivery Team on materials, mentoring, and workshop delivery.
            </p>
          </div>
          {record?.feedback && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal/15 px-3 py-1 text-xs font-bold text-teal">
              <CheckCircle2 className="size-3.5" />
              Feedback Recorded
            </span>
          )}
        </div>

        <form onSubmit={handleFeedbackSubmit} className="space-y-4">
          <div className="grid gap-4 grid-cols-1 xl:grid-cols-3">
            {[
              { label: 'Program Material Value', value: matRating, setter: setMatRating },
              { label: 'Workshop / Mentoring Value', value: sesRating, setter: setSesRating },
              { label: 'Clarity & Pace', value: clarRating, setter: setClarRating },
            ].map((item) => (
              <div key={item.label} className="min-w-0 rounded-xl border border-border bg-background/60 p-3.5">
                <p className="text-xs font-bold text-foreground mb-2">{item.label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      type="button"
                      onClick={() => item.setter(score)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                        item.value >= score
                          ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                          : 'border-border bg-card text-muted-foreground'
                      }`}
                    >
                      <Star className="size-3 fill-current" />
                      {score}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                What stood out or helped most this week?
              </label>
              <textarea
                rows={3}
                value={highlights}
                onChange={(e) => setHighlights(e.target.value)}
                placeholder="Key insights, exercises, or advisor moments..."
                className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                What could our Delivery Team improve next week?
              </label>
              <textarea
                rows={3}
                value={improvements}
                onChange={(e) => setImprovements(e.target.value)}
                placeholder="Pacing, extra templates, guest topics, or booking times..."
                className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={fbSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              <MessageCircle className="size-3.5" />
              {fbSaving ? 'Sending...' : 'Submit Weekly Feedback'}
            </button>
            {fbSavedMsg && <span className="text-xs font-semibold text-teal">{fbSavedMsg}</span>}
          </div>
        </form>
      </section>
        </>
      )}
    </div>
  )
}

export default function WeekDetailPage() {
  return (
    <PortalShell>
      <WeekDetailContent />
    </PortalShell>
  )
}
