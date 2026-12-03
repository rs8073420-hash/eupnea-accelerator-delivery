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
  MessageSquareHeart,
  Sparkles,
} from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import { CoreProgressBar } from '@/components/core-progress-bar'
import { computeFounderMetrics, getNextPendingAction } from '@/lib/filters'
import { formatFullDate, formatShortDate } from '@/lib/progress'

function OverviewContent() {
  const { data, refresh } = usePortal()
  const [acceptingTerms, setAcceptingTerms] = useState(false)

  const weeksList = useMemo(() => data?.weeks ?? [], [data?.weeks])
  const metrics = useMemo(() => computeFounderMetrics(weeksList), [weeksList])
  const nextAction = useMemo(() => getNextPendingAction(weeksList), [weeksList])

  if (!data) return null

  const { participant, weeks, overallProgress, calendarEvents, bookings, finalSurvey, referenceDate } = data
  const upcomingEvents = calendarEvents
    .filter(
      (e) =>
        e.resolvedDate >= referenceDate &&
        (e.category === 'workshop' ||
          e.category === 'mentoring' ||
          e.category === 'guest_speaker' ||
          e.category === 'partner_clinic')
    )
    .slice(0, 4)

  const activeBookingsCount = bookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'Attended'
  ).length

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
    <div className="space-y-8">
      {/* Bespoke Mayfair Editorial Hero with Architectural Photography */}
      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="inline-flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-surface-mist px-3 py-1 font-mono text-[11px] font-semibold text-primary">
                  {participant.cohort}
                </span>
                <span className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
                  {participant.company} · {participant.stage}
                </span>
              </div>
              <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Welcome, {participant.name.split(' ')[0]}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base max-w-xl">
                {participant.role === 'admin'
                  ? 'Viewing the Eupnea Accelerator Delivery Platform. Use the Delivery Team Console to coordinate participants, materials, and advisory reviews.'
                  : participant.startDate > referenceDate
                    ? `Your programme begins on Monday ${formatFullDate(participant.startDate)}. Complete your Terms & Conditions, explore Orientation, and book upcoming workshops or Tuesday–Thursday mentoring in advance.`
                    : 'Your private venture workspace for weekly unlocked materials, advance workshop and mentoring bookings, partner introductions, and bespoke consulting guidance from Eupnea.'}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface-stone/70 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Programme Journey
                </span>
                <span className="font-mono text-lg font-bold text-teal tabular-nums">
                  {overallProgress.overallPercent}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background">
                <div
                  className="h-full rounded-full bg-teal transition-all duration-500"
                  style={{ width: `${overallProgress.overallPercent}%` }}
                />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Lead Advisor: <strong className="text-foreground">{participant.leadAdvisor}</strong>
                </span>
                <span>{activeBookingsCount} Confirmed Bookings</span>
              </div>
            </div>
          </div>

          <div className="relative min-h-[220px] lg:col-span-5 border-t lg:border-t-0 lg:border-l border-border">
            <img
              src="/media/hero-mayfair-salon.jpg"
              alt="Eupnea Mayfair advisory studio"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628]/80 via-[#0A1628]/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
                Eupnea Atelier · London
              </p>
              <p className="font-serif text-base font-semibold leading-snug">
                Executive Advisory, Strategy &amp; Partner Support
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Step 1 & 2: Terms & Conditions + Orientation */}
      <section className="grid gap-5 md:grid-cols-2">
        {/* Terms and Conditions for Participation */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                <FileCheck2 className="size-3.5" />
                Participation Agreement
              </span>
              {participant.termsAcceptedAt ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-bold text-teal">
                  <CheckCircle2 className="size-3" />
                  Accepted
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                  Action Required
                </span>
              )}
            </div>
            <h2 className="font-serif text-xl font-bold text-foreground">
              Terms and Conditions for Participation
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Open or download the official Terms and Conditions PDF, then accept below to continue.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href="/api/downloads/terms"
              onClick={() => setTimeout(() => void refresh(), 700)}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-muted"
            >
              <Download className="size-3.5 text-primary" />
              Download T&amp;Cs (PDF)
            </a>
            {!participant.termsAcceptedAt && (
              <button
                type="button"
                disabled={acceptingTerms}
                onClick={() => void handleAcceptTerms()}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <CheckCircle2 className="size-3.5" />
                {acceptingTerms ? 'Recording...' : 'Acknowledge & Accept Terms'}
              </button>
            )}
          </div>
        </div>

        {/* Program Orientation with Editorial Photo Header */}
        <div className="overflow-hidden flex flex-col justify-between rounded-2xl border border-border bg-card shadow-xs">
          <div className="relative h-36 overflow-hidden border-b border-border">
            <img
              src="/media/advisory-salon-dialogue.jpg"
              alt="Founder and mentor discussion in Mayfair atrium"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628]/60 via-transparent to-transparent" />
            <span className="absolute bottom-3 left-5 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF6A]/45 bg-[#0A1628]/88 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F2ECE1] backdrop-blur-md shadow-xs">
              <Compass className="size-3 text-amber-300" />
              Start Here
            </span>
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-bold text-foreground">
                  Orientation
                </h2>
                {participant.orientationCompletedAt ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-bold text-teal">
                    <CheckCircle2 className="size-3" />
                    Completed
                  </span>
                ) : (
                  <span className="rounded-full bg-surface-mist px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    Recommended First
                  </span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Understand how each week unlocks every Monday, how Tuesday–Thursday mentoring and Friday workshops fit in, and how to connect with our key partners.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/orientation"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Open Program Orientation
                <ArrowRight className="size-3.5" />
              </Link>
              <a
                href="/api/downloads/orientation"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-muted"
              >
                <Download className="size-3.5 text-primary" />
                Orientation Pack (PDF)
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Program Weeks 1 to 8 (Clean Executive Overview without Syllabus Clutter) */}
      <section className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                8-Week Accelerator Curriculum
              </p>
              <h2 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">
                Program Weeks 1–8
              </h2>
            </div>

            {nextAction ? (
              <Link
                href={`/weeks/${nextAction.weekNumber}`}
                className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-primary/30 bg-surface-mist px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary"
              >
                <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-foreground">
                  NEXT · WEEK {nextAction.weekNumber}
                </span>
                <span>
                  {nextAction.tileLabel} (Week {nextAction.weekNumber} · due {formatShortDate(nextAction.dueDate)})
                </span>
                <ArrowRight className="size-3.5 text-primary" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal/15 px-3.5 py-2 text-xs font-semibold text-teal">
                <CheckCircle2 className="size-4" />
                All Core Activities Complete
              </span>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Current-week materials unlock each Monday; future weeks remain locked while upcoming Friday workshops and Tuesday–Thursday mentoring can be booked in advance.
          </p>
        </div>

        <div className="space-y-4">
          {weeks.map((week) => {
            const isUnlocked = participant.role === 'admin' || week.weekStartDate <= referenceDate
            return (
              <article
                key={week.weekNumber}
                className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-surface-stone px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                        Starts {formatShortDate(week.weekStartDate)}
                      </span>
                      {isUnlocked ? (
                        <span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal">
                          Materials Unlocked
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                          Materials Unlock {formatShortDate(week.weekStartDate)}
                        </span>
                      )}
                      {isUnlocked && week.record?.recommendation && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal">
                          <Sparkles className="size-3" />
                          Advisory Notes Ready
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
                      <Link
                        href={`/weeks/${week.weekNumber}`}
                        className="inline-flex items-center gap-2 hover:text-primary transition-colors"
                      >
                        <span>
                          Program Week {week.weekNumber}: {week.title}
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-primary" />
                      </Link>
                    </h3>
                  </div>

                  <Link
                    href={`/weeks/${week.weekNumber}`}
                    className="shrink-0 self-start rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    {isUnlocked ? `Open Week ${week.weekNumber} →` : `Book Sessions →`}
                  </Link>
                </div>

                <div className="mt-4 border-t border-border/70 pt-4">
                  <CoreProgressBar
                    summary={week.progress}
                    weekHrefBase={`/weeks/${week.weekNumber}`}
                  />
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* Calendar, Partners, Final Survey & Certificate Showcase */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Upcoming Calendar & Participant Bookings */}
        <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card lg:col-span-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="relative h-36 overflow-hidden border-b border-border">
              <img
                src="/media/calendar-bespoke-desk.jpg"
                alt="Editorial linen planner and schedule desk"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628]/70 via-[#0A1628]/15 to-transparent" />
              <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-sky-300" />
                  <h2 className="font-serif text-xl font-bold">Calendar &amp; Bookings</h2>
                </div>
                <span className="rounded-full border border-[#D4AF6A]/45 bg-[#0A1628]/88 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#F2ECE1] backdrop-blur-md">
                  {activeBookingsCount} Booked
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <p className="text-sm text-muted-foreground">
                Book Friday workshops with preferred time slots and Tuesday–Thursday mentoring sessions in advance, and confirm guest speaker attendance.
              </p>

              <div className="space-y-2">
                {upcomingEvents.map((evt) => {
                  const isBooked = bookings.some(
                    (b) => b.eventId === evt.id && b.status !== 'Cancelled'
                  )
                  return (
                    <div
                      key={evt.id}
                      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-foreground">{evt.title}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {formatShortDate(evt.resolvedDate)} · {evt.startTime} GMT
                        </p>
                      </div>
                      {isBooked ? (
                        <span className="self-start sm:self-center shrink-0 rounded-full bg-teal/15 px-2.5 py-0.5 text-[10px] font-bold text-teal">
                          Confirmed
                        </span>
                      ) : (
                        <span className="self-start sm:self-center shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground capitalize">
                          {evt.category.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="px-5 pb-5 sm:px-6 sm:pb-6">
            <Link
              href="/calendar"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90"
            >
              Open Calendar &amp; Book Sessions
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* Partners, Final Program Survey & Completion Certificate */}
        <div className="min-w-0 space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            <div className="relative h-28 overflow-hidden border-b border-border">
              <img
                src="/media/partners-city-atrium.jpg"
                alt="City of London golden hour executive lounge"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628]/75 via-[#0A1628]/20 to-transparent" />
              <span className="absolute bottom-3 left-5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <MessageSquareHeart className="size-3.5" />
                Partner Ecosystem &amp; Support
              </span>
            </div>
            <div className="p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0 space-y-1.5">
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Delivery Team, Speakers &amp; Program Partners
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Message our Delivery Team privately, submit your GTM Partner Support Request, and contact HubSpot, IWG, WISE &amp; papayaglobal directly.
                </p>
              </div>
              <Link
                href="/community"
                className="self-start shrink-0 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-bold text-foreground hover:border-primary hover:text-primary"
              >
                Open Partners →
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                  <ClipboardCheck className="size-3.5" />
                  Week 8 Wrap-Up
                </span>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Final Program Survey
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {finalSurvey
                    ? `Submitted on ${formatShortDate(finalSurvey.submittedAt.slice(0, 10))}. Thank you for sharing your program evaluation.`
                    : 'Share your end-of-cohort reflections across curriculum, mentoring, workshops, and platform experience.'}
                </p>
              </div>
              <Link
                href="/survey"
                className="self-start shrink-0 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-bold text-foreground hover:border-primary hover:text-primary"
              >
                {finalSurvey ? 'View Survey' : 'Complete Survey →'}
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-teal">
                  <Award className="size-3.5" />
                  Graduation
                </span>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Completion and Certificate
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Confirm your final presentation &amp; final day panel attendance and download your personalised Eupnea Accelerator Certificate.
                </p>
              </div>
              <Link
                href="/certificate"
                className="self-start shrink-0 rounded-xl bg-teal px-3.5 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                View Certificate →
              </Link>
            </div>
          </div>
        </div>
      </section>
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
