'use client'

import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Download,
  FileCheck2,
  FileUp,
  Layers,
  Lock,
  MessageSquareHeart,
  Sparkles,
  Users,
  Video,
} from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import { WeekUnlockCelebration } from '@/components/week-unlock-celebration'
import {
  HolidayNoticeBanner,
  ProgramManagerContactCard,
  ProgramSupportOverviewGrid,
} from '@/components/onboarding-pillars'
import { COHORT_OVERVIEW } from '@/lib/onboarding-spec'
import { getNextPendingAction } from '@/lib/filters'
import { diffDaysIso, formatFullDate, formatShortDate } from '@/lib/progress'

const WEEK_ACCENTS = [
  {
    stripe: 'from-sky-500 via-blue-500 to-cyan-400',
    num: 'from-sky-500 to-blue-600 shadow-sky-500/25',
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
    borderHover: 'hover:border-sky-400/70',
  },
  {
    stripe: 'from-indigo-500 via-violet-500 to-purple-400',
    num: 'from-indigo-500 to-violet-600 shadow-indigo-500/25',
    badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/35',
    borderHover: 'hover:border-indigo-400/70',
  },
  {
    stripe: 'from-violet-500 via-fuchsia-500 to-pink-400',
    num: 'from-violet-500 to-fuchsia-600 shadow-violet-500/25',
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35',
    borderHover: 'hover:border-violet-400/70',
  },
  {
    stripe: 'from-emerald-500 via-teal-500 to-cyan-400',
    num: 'from-emerald-500 to-teal-600 shadow-emerald-500/25',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
    borderHover: 'hover:border-emerald-400/70',
  },
  {
    stripe: 'from-cyan-500 via-sky-500 to-indigo-400',
    num: 'from-cyan-500 to-sky-600 shadow-cyan-500/25',
    badge: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/35',
    borderHover: 'hover:border-cyan-400/70',
  },
  {
    stripe: 'from-amber-500 via-orange-500 to-yellow-400',
    num: 'from-amber-500 to-orange-600 shadow-amber-500/25',
    badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35',
    borderHover: 'hover:border-amber-400/70',
  },
  {
    stripe: 'from-rose-500 via-pink-500 to-amber-400',
    num: 'from-rose-500 to-pink-600 shadow-rose-500/25',
    badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
    borderHover: 'hover:border-rose-400/70',
  },
  {
    stripe: 'from-amber-400 via-emerald-500 to-sky-500',
    num: 'from-amber-500 to-emerald-600 shadow-emerald-500/25',
    badge: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/35',
    borderHover: 'hover:border-emerald-400/70',
  },
]

function OverviewContent() {
  const { data, refresh } = usePortal()
  const [acceptingTerms, setAcceptingTerms] = useState(false)

  const visibleWeeks = useMemo(
    () => (data?.weeks ?? []).filter((w) => w.isUnlocked),
    [data?.weeks]
  )
  const nextAction = useMemo(() => getNextPendingAction(visibleWeeks), [visibleWeeks])

  if (!data) return null

  const { participant, weeks, overallProgress, calendarEvents, bookings, finalSurvey, referenceDate, isPreRollout, isWeek8Unlocked } = data
  const canOpenWeek8 = isWeek8Unlocked || participant.role === 'admin'
  const activeOrPendingBookings = bookings.filter((b) => b.status !== 'Cancelled')
  const upcomingItems = [
    ...activeOrPendingBookings.map((b) => ({
      id: b.id,
      title: b.title,
      date: b.date,
      timeLabel: b.timeLabel,
      statusLabel: b.status === 'PendingConfirmation' ? 'Pending Confirm' : 'Confirmed',
      isConfirmed: b.status !== 'PendingConfirmation',
    })),
    ...calendarEvents
      .filter(
        (e) =>
          e.category === 'guest_speaker' &&
          !activeOrPendingBookings.some((b) => b.eventId === e.id)
      )
      .map((e) => ({
        id: e.id,
        title: e.title,
        date: e.resolvedDate,
        timeLabel: `${e.startTime} GMT`,
        statusLabel: e.category.replace('_', ' '),
        isConfirmed: false,
      })),
  ]
    .filter((item) => item.date >= referenceDate)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4)

  const daysToLaunch =
    participant.startDate > referenceDate
      ? diffDaysIso(referenceDate, participant.startDate)
      : 0

  const activeBookingsCount = bookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'Attended'
  ).length

  const unlockedCount = visibleWeeks.length

  const handleAcceptTerms = async () => {
    setAcceptingTerms(true)
    try {
      await fetch('/api/portal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accept_terms' }),
      })
      await refresh()
    } finally {
      setAcceptingTerms(false)
    }
  }

  return (
    <div className="space-y-7">
      <WeekUnlockCelebration
        participantId={participant.id}
        weeks={weeks}
        isPreRollout={isPreRollout}
      />

      {/* Executive Editorial Hero */}
      <section className="animate-enter relative overflow-hidden rounded-3xl border border-sky-500/25 bg-card shadow-lg">
        <div className="animate-shimmer-bar pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-indigo-500 via-amber-400 to-emerald-500" />
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="inline-flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-gradient-to-r from-sky-500/20 to-indigo-500/20 border border-sky-400/35 px-3 py-1 font-mono text-[11px] font-bold text-sky-700 dark:text-sky-300">
                  {participant.cohort}
                </span>
                <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {participant.company}
                </span>
              </div>
              <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Welcome, {participant.name.split(' ')[0]}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-muted-foreground max-w-xl">
                  {participant.startDate > referenceDate
                    ? `Starts ${formatFullDate(participant.startDate)} · ${participant.programWeeksCount ?? 9}-Week · ${COHORT_OVERVIEW.weeklyCommitment}.`
                    : `Started ${formatFullDate(participant.startDate)} · ${participant.programWeeksCount ?? 9}-Week · ${COHORT_OVERVIEW.weeklyCommitment}.`}
                </p>
                {daysToLaunch > 0 && (
                  <span className="rounded-full border border-sky-500/40 bg-sky-500/12 px-3 py-0.5 font-mono text-[11px] font-bold text-sky-700 dark:text-sky-300">
                    Launches in {daysToLaunch} {daysToLaunch === 1 ? 'day' : 'days'}
                  </span>
                )}
              </div>
            </div>

            {/* Crisp Visual Highlights Row */}
            <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
              <div className="animate-enter stagger-1 card-hover rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3">
                <div className="flex items-center gap-2">
                  <span className="animate-float-slow flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white">
                    <Sparkles className="size-3.5" />
                  </span>
                  <span className="font-mono text-base font-bold text-foreground tabular-nums">
                    {overallProgress.overallPercent}%
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">Core Progress</p>
              </div>

              <div className="animate-enter stagger-2 card-hover rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
                    <Layers className="size-3.5" />
                  </span>
                  <span className="font-mono text-base font-bold text-foreground tabular-nums">
                    {unlockedCount}/8
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">Weeks Unlocked</p>
              </div>

              <div className="animate-enter stagger-3 card-hover rounded-2xl border border-violet-500/30 bg-violet-500/10 p-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white">
                    <CalendarDays className="size-3.5" />
                  </span>
                  <span className="font-mono text-base font-bold text-foreground tabular-nums">
                    {activeBookingsCount}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">Booked Sessions</p>
              </div>

              <div className="animate-enter stagger-4 card-hover rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white">
                    <Award className="size-3.5" />
                  </span>
                  <span className="text-[11.5px] font-bold leading-tight text-foreground">
                    {participant.leadAdvisor}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">Lead Advisor</p>
              </div>
            </div>
          </div>

          <div className="relative min-h-[210px] lg:col-span-5 border-t lg:border-t-0 lg:border-l border-border">
            <img
              src="/media/hero-mayfair-salon.jpg"
              alt="Eupnea virtual accelerator workspace"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B18]/85 via-[#060B18]/25 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300">
                100% Online Delivery · {COHORT_OVERVIEW.focusLabel}
              </p>
              <p className="font-serif text-lg font-semibold leading-snug">
                Founder Advisory &amp; Partner Hub
              </p>
            </div>
          </div>
        </div>
      </section>

      <HolidayNoticeBanner compact />

      {/* Step 1 & 2: T&Cs + Orientation (Ultra-Clean Visual Cards) */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="card-hover relative overflow-hidden flex flex-col justify-between rounded-2xl border border-indigo-500/30 bg-card p-6 shadow-xs">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-sky-500 to-amber-400" />
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <FileCheck2 className="size-3.5" />
                Participation T&amp;Cs
              </span>
              {participant.termsAcceptedAt ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="size-3" />
                  Accepted
                </span>
              ) : (
                <span className="rounded-full bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  Pending
                </span>
              )}
            </div>
            <h2 className="font-serif text-xl font-bold text-foreground">
              Terms and Conditions for Participation
            </h2>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <a
              href="/api/downloads/terms"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setTimeout(() => void refresh(), 700)}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/10 px-4 py-2 text-xs font-bold text-indigo-800 dark:text-indigo-200 transition-colors hover:bg-indigo-500/20"
            >
              <Download className="size-3.5 text-indigo-500 dark:text-indigo-300" />
              T&amp;Cs (PDF)
            </a>
            {!participant.termsAcceptedAt && (
              <button
                type="button"
                disabled={acceptingTerms}
                onClick={() => void handleAcceptTerms()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="size-3.5" />
                {acceptingTerms ? 'Saving...' : 'Accept Terms'}
              </button>
            )}
          </div>
        </div>

        <div className="card-hover overflow-hidden flex flex-col justify-between rounded-2xl border border-emerald-500/30 bg-card shadow-xs">
          <div className="relative h-32 overflow-hidden border-b border-border">
            <img
              src="/media/advisory-salon-dialogue.jpg"
              alt="Executive online advisory discussion"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B18]/70 via-transparent to-transparent" />
            <span className="absolute bottom-3 left-5 inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-[#0A1628]/88 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F2ECE1] backdrop-blur-md">
              <Compass className="size-3 text-amber-300" />
              Start Here
            </span>
          </div>
          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-bold text-foreground">
                  Orientation Guide
                </h2>
                {participant.orientationCompletedAt ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="size-3" />
                    Completed
                  </span>
                ) : (
                  <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                    Quick Read
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Monday unlocks, Tue–Thu mentoring, Friday workshops &amp; partners.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/orientation"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
              >
                Open Orientation
                <ArrowRight className="size-3.5" />
              </Link>
              <a
                href="/viewer?kind=orientation"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-background/60 px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-muted"
              >
                <Download className="size-3.5 text-primary" />
                Pack (PDF)
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 8-Week Timeline Roadmap — Time-Based Monday Unlocks (Independent of Assignment Submissions) */}
      <section className="space-y-4">
        <div className="animate-enter stagger-2 relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="animate-shimmer-bar pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-violet-500 via-amber-500 to-emerald-500" />
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
              {isPreRollout
                ? 'Pre-Rollout Open Access · Admin Override Active'
                : unlockedCount === 0
                  ? `Launching ${formatFullDate(weeks[0]?.weekStartDate ?? participant.startDate)} · Timeline Unlock Active`
                  : unlockedCount < 8
                    ? `Active Stage · ${unlockedCount} of 8 Weeks Unlocked`
                    : 'All 8 Stages Unlocked'}
            </p>
            <h2 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">
              Program Weeks 1–8
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isPreRollout
                ? 'Admin preview override active: all weeks opened manually.'
                : unlockedCount === 0
                  ? `Week 1 unlocks automatically on ${formatFullDate(weeks[0]?.weekStartDate ?? participant.startDate)}. Subsequent weeks unlock each scheduled Monday regardless of prior assignment submissions.`
                  : unlockedCount < 8
                    ? `Weeks unlock automatically on their scheduled Monday regardless of assignment submissions · ${participant.programWeeksCount ?? 9}-Week Holiday-Adjusted Schedule.`
                    : 'All 8 cohort weeks unlocked on schedule.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            {participant.role === 'admin' && (
              <Link
                href="/admin?tab=curriculum"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:opacity-95"
              >
                <FileUp className="size-3.5" />
                Upload Materials (Workshops &amp; Mentoring)
              </Link>
            )}
            {nextAction ? (
              <Link
                href={`/weeks/${nextAction.weekNumber}`}
                className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/12 px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-sky-400"
              >
                <span className="rounded bg-gradient-to-r from-sky-500 to-indigo-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  NEXT · W{nextAction.weekNumber}
                </span>
                <span>{nextAction.tileLabel}</span>
                <ArrowRight className="size-3.5 text-sky-500" />
              </Link>
            ) : unlockedCount === 0 ? (
              <Link
                href="/calendar"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/12 px-3.5 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:border-sky-400"
              >
                <CalendarDays className="size-4" />
                Reserve Sessions in Calendar →
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-4" />
                All Unlocked Weeks Complete
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {weeks.map((week, idx) => {
            const theme = WEEK_ACCENTS[idx % WEEK_ACCENTS.length]
            const workshopIso = week.workshopDate || week.weekStartDate
            const mentoringBooked = Boolean(week.record?.bmBookedAt)
            const workshopBooked = Boolean(week.record?.bwBookedAt)
            const isFreshlyUnlocked =
              week.isUnlocked && !isPreRollout && week.weekNumber > 1 && week.progress.percent === 0
            const coreMaterial = week.downloads.find((d) => d.isCoreMaterial) ?? week.downloads[0]

            return (
              <article
                key={week.weekNumber}
                className={`${
                  !week.isUnlocked
                    ? 'animate-enter border-border/80 bg-card/75 opacity-95'
                    : isFreshlyUnlocked
                      ? 'animate-unlock-card border-emerald-400/65'
                      : 'animate-enter border-border'
                } card-hover relative overflow-hidden rounded-2xl border bg-card p-4 sm:p-5 shadow-xs ${theme.borderHover}`}
                style={{ animationDelay: isFreshlyUnlocked ? '0ms' : `${Math.min(idx, 6) * 60}ms` }}
              >
                <div
                  className={`${isFreshlyUnlocked ? 'animate-shimmer-bar' : ''} pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
                    week.isUnlocked ? theme.stripe : 'from-slate-400/60 via-slate-500/50 to-slate-400/60'
                  }`}
                />

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-extrabold shadow-md ${
                        week.isUnlocked
                          ? `bg-gradient-to-br ${theme.num} text-white ${isFreshlyUnlocked ? 'animate-float-slow' : ''}`
                          : 'border border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {week.isUnlocked ? `0${week.weekNumber}` : <Lock className="size-4" />}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!week.isUnlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/12 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
                            <Lock className="size-3" />
                            Locked · Unlocks {formatShortDate(week.weekStartDate)}
                          </span>
                        ) : isFreshlyUnlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 px-2.5 py-0.5 text-[10.5px] font-bold text-white shadow-xs">
                            <Sparkles className="size-3" />
                            Newly Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="size-3" />
                            {week.progress.percent === 100 ? 'Completed' : 'Active'}
                          </span>
                        )}
                        <span className="rounded-full border border-border bg-background/70 px-2.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                          {week.displayRange}
                        </span>
                        {week.holidayNote && (
                          <span
                            title={week.holidayNote}
                            className="rounded-full border border-amber-400/50 bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:text-amber-200"
                          >
                            Holiday-Adjusted (Christmas/New Year)
                          </span>
                        )}
                        {week.partnerSession && (
                          <span className="rounded-full border border-indigo-400/40 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                            Partner: {week.partnerSession.name}
                          </span>
                        )}
                        {week.isUnlocked && (
                          <span className={`rounded-full border px-2 py-0.5 font-mono text-[10.5px] font-bold ${theme.badge}`}>
                            {week.progress.percent}% ({week.progress.completedCoreCount}/{week.progress.totalCoreCount})
                          </span>
                        )}
                      </div>

                      <h3 className="font-serif text-lg sm:text-xl font-bold text-foreground truncate">
                        {week.isUnlocked ? (
                          <Link
                            href={`/weeks/${week.weekNumber}`}
                            className="hover:text-primary transition-colors"
                          >
                            0{week.weekNumber} · {week.title}
                          </Link>
                        ) : (
                          <span>
                            0{week.weekNumber} · {week.title}
                          </span>
                        )}
                      </h3>
                      {week.holidayNote && (
                        <p className="text-[11px] text-amber-800 dark:text-amber-300">
                          {week.holidayNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {week.isUnlocked && coreMaterial && (
                      <a
                        href={`/viewer?kind=material&week=${week.weekNumber}&id=${encodeURIComponent(coreMaterial.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setTimeout(() => void refresh(), 750)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/12 px-3 py-1.5 text-[11px] font-bold text-sky-800 dark:text-sky-200 hover:bg-sky-500/20 transition-colors"
                      >
                        <Download className="size-3.5" />
                        Open Material
                      </a>
                    )}

                    <Link
                      href={week.isUnlocked ? `/weeks/${week.weekNumber}#sessions` : `/calendar?week=${week.weekNumber}`}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                        mentoringBooked
                          ? 'border-violet-500/50 bg-violet-500/18 text-violet-900 dark:text-violet-200'
                          : 'border-violet-400/35 bg-violet-500/10 text-violet-800 dark:text-violet-300 hover:border-violet-400'
                      }`}
                    >
                      <Users className="size-3.5" />
                      {mentoringBooked ? 'Mentoring ✓' : 'Mentoring · Tue–Thu'}
                    </Link>

                    <Link
                      href={week.isUnlocked ? `/weeks/${week.weekNumber}#sessions` : `/calendar?week=${week.weekNumber}`}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                        workshopBooked
                          ? 'border-emerald-500/50 bg-emerald-500/18 text-emerald-900 dark:text-emerald-200'
                          : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 hover:border-emerald-400'
                      }`}
                    >
                      <Video className="size-3.5" />
                      {workshopBooked
                        ? 'Workshop ✓'
                        : `${(week.workshopDayName || 'Friday').slice(0, 3)} · ${formatShortDate(workshopIso).replace(/^[A-Za-z]+\s/, '')}`}
                    </Link>

                    {week.isUnlocked ? (
                      <Link
                        href={`/weeks/${week.weekNumber}`}
                        className={`rounded-xl bg-gradient-to-r ${theme.num} px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95 transition-opacity`}
                      >
                        Open →
                      </Link>
                    ) : (
                      <Link
                        href={`/weeks/${week.weekNumber}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/15"
                      >
                        <Lock className="size-3" />
                        Locked
                      </Link>
                    )}
                  </div>
                </div>

                {week.isUnlocked && (
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-300/60 dark:bg-slate-800/80">
                    <div
                      className={`animate-shimmer-bar h-full rounded-full bg-gradient-to-r ${theme.stripe} transition-all duration-700 ease-out`}
                      style={{ width: `${week.progress.percent}%` }}
                    />
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {/* Bottom Dashboard Showcase */}
      <section className="animate-enter stagger-3 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="card-hover min-w-0 overflow-hidden rounded-2xl border border-sky-500/30 bg-card lg:col-span-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="relative h-32 overflow-hidden border-b border-border">
              <img
                src="/media/calendar-bespoke-desk.jpg"
                alt="Editorial linen planner"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B18]/75 via-[#060B18]/20 to-transparent" />
              <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-sky-300" />
                  <h2 className="font-serif text-xl font-bold">Calendar &amp; Bookings</h2>
                </div>
                <span className="rounded-full border border-sky-400/50 bg-[#0A1628]/88 px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-200 backdrop-blur-md">
                  {activeBookingsCount} Booked
                </span>
              </div>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-muted-foreground">
                Reserve Friday workshops and Tue–Thu sessions with a mentor.
              </p>

              <div className="space-y-2">
                {upcomingItems.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border/80 bg-background/40 px-4 py-4 text-xs text-muted-foreground text-center">
                    No sessions scheduled yet. Reserve a Friday workshop or Tue–Thu mentoring session time slot in Calendar.
                  </p>
                ) : (
                  upcomingItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-foreground">{item.title}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {formatShortDate(item.date)} · {item.timeLabel}
                        </p>
                      </div>
                      {item.isConfirmed ? (
                        <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                          {item.statusLabel}
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 capitalize">
                          {item.statusLabel}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="px-5 pb-5">
            <Link
              href="/calendar"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2 text-xs font-bold text-white hover:opacity-95"
            >
              Open Calendar
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-6">
          <div className="card-hover overflow-hidden rounded-2xl border border-amber-500/30 bg-card shadow-xs">
            <div className="relative h-28 overflow-hidden border-b border-border">
              <img
                src="/media/partners-city-atrium.jpg"
                alt="London partner atrium lounge"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060B18]/80 via-[#060B18]/20 to-transparent" />
              <span className="absolute bottom-3 left-5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <MessageSquareHeart className="size-3.5" />
                Partners &amp; Support
              </span>
            </div>
            <div className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <h2 className="font-serif text-lg font-bold text-foreground">
                  HubSpot, IWG, WISE &amp; papayaglobal
                </h2>
                <p className="text-xs text-muted-foreground">
                  Request GTM partner introductions or message our Delivery Team.
                </p>
              </div>
              <Link
                href="/community"
                className="self-start sm:self-center shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-xs font-bold text-white hover:opacity-95"
              >
                Partners →
              </Link>
            </div>
          </div>

          <div className="card-hover relative overflow-hidden rounded-2xl border border-violet-500/30 bg-card p-5 shadow-xs">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300">
                    <ClipboardCheck className="size-3.5" />
                    Cohort Feedback
                  </span>
                  {!canOpenWeek8 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      <Lock className="size-3" />
                      Locked · Week 8
                    </span>
                  )}
                </div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Final Program Survey
                </h2>
                <p className="text-xs text-muted-foreground">
                  {!canOpenWeek8
                    ? 'Unlocks in Week 8.'
                    : finalSurvey
                      ? `Submitted ${formatShortDate(finalSurvey.submittedAt.slice(0, 10))}.`
                      : 'Share final cohort feedback in Week 8.'}
                </p>
              </div>
              {canOpenWeek8 ? (
                <Link
                  href="/survey"
                  className="self-start sm:self-center shrink-0 rounded-xl border border-violet-400/40 bg-violet-500/15 px-3.5 py-2 text-xs font-bold text-violet-800 dark:text-violet-200 hover:bg-violet-500 hover:text-white transition-colors"
                >
                  {finalSurvey ? 'View →' : 'Survey →'}
                </Link>
              ) : (
                <Link
                  href="/survey"
                  className="self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-700 dark:text-amber-300"
                >
                  <Lock className="size-3" />
                  Locked
                </Link>
              )}
            </div>
          </div>

          <div className="card-hover relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-card p-5 shadow-xs">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 via-emerald-500 to-teal-500" />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                    <Award className="size-3.5" />
                    Graduation
                  </span>
                  {!canOpenWeek8 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      <Lock className="size-3" />
                      Locked · Week 8
                    </span>
                  )}
                </div>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Completion and Certificate
                </h2>
                <p className="text-xs text-muted-foreground">
                  {!canOpenWeek8
                    ? 'Unlocks in Week 8.'
                    : 'Download your personalised Eupnea Certificate.'}
                </p>
              </div>
              {canOpenWeek8 ? (
                <Link
                  href="/certificate"
                  className="self-start sm:self-center shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:opacity-95"
                >
                  Certificate →
                </Link>
              ) : (
                <Link
                  href="/certificate"
                  className="self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-700 dark:text-amber-300"
                >
                  <Lock className="size-3" />
                  Locked
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <ProgramSupportOverviewGrid />

      <ProgramManagerContactCard />
    </div>
  )
}

export default function HomePage() {
  return (
    <PortalShell>
      <OverviewContent />
    </PortalShell>
  )
}
