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
    .filter((e) => e.resolvedDate >= referenceDate)
    .slice(0, 4)

  const activeBookingsCount = bookings.filter((b) => b.status === 'Confirmed').length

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
      {/* Warm human welcome banner */}
      <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 max-w-2xl">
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
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {participant.role === 'admin'
                ? 'You are viewing the Eupnea Accelerator Delivery Platform as Delivery Team. Switch to the Delivery Team Console anytime to manage participants, curriculum materials, attendance, and consulting recommendations.'
                : participant.startDate > referenceDate
                  ? `Your cohort begins on Monday ${formatFullDate(participant.startDate)}. You can review the Terms & Conditions, explore Orientation, preview Week 1 materials, and book your introductory mentoring session ahead of kickoff.`
                  : 'Your central workspace for weekly program materials, assignments, live workshops, mentoring bookings, and tailored consulting recommendations from Eupnea.'}
            </p>
          </div>

          {/* Calm Overall Completion Snapshot */}
          <div className="shrink-0 rounded-2xl border border-border bg-surface-stone/70 p-5 sm:min-w-[270px]">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Overall Program
              </span>
              <span className="font-mono text-lg font-bold text-teal">
                {overallProgress.overallPercent}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-teal transition-all duration-500"
                style={{ width: `${overallProgress.overallPercent}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-muted-foreground">
              {overallProgress.completedWeeksCount} of 8 weeks fully completed · Lead Advisor:{' '}
              <span className="font-semibold text-foreground">{participant.leadAdvisor}</span>
            </p>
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

        {/* Program Orientation */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                <Compass className="size-3.5" />
                Start Here
              </span>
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
            <h2 className="font-serif text-xl font-bold text-foreground">
              Orientation
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Understand how each week flows from Monday materials through Friday workshops and Tuesday consulting recommendations, and explore our Accelerator Program Manager support and key partners.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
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
      </section>

      {/* Program Weeks 1 to 8 + Program Readiness Statistics */}
      <section className="space-y-4">
        {/* Program Readiness KPI Strip & Next Best Action */}
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4">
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
                All Core &amp; Opt-In Activities Complete
              </span>
            )}
          </div>

          {/* Calibrated Program Telemetry Strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Core Progress
              </p>
              <p className="font-serif text-lg font-bold text-foreground">
                {overallProgress.overallPercent}%
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Materials Pack
              </p>
              <p className="font-serif text-lg font-bold text-foreground">
                {metrics.materialsDownloaded} / 8
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Submitted Work
              </p>
              <p className="font-serif text-lg font-bold text-foreground">
                {metrics.assignmentsSubmitted} / 8
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Workshops
              </p>
              <p className="font-serif text-lg font-bold text-foreground">
                {metrics.workshopsAttended} / 8
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Consulting Advice
              </p>
              <p className="font-serif text-lg font-bold text-teal">
                {metrics.recommendationsReady} / 8
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Opt-In Mentoring
              </p>
              <p className="font-serif text-lg font-bold text-foreground">
                {metrics.optInCount} done
                {metrics.avgFamiliarity !== null ? (
                  <span className="ml-1 font-mono text-[11px] font-normal text-muted-foreground">
                    · {metrics.avgFamiliarity}/5
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            Click any week title to open its Schedule &amp; Deadlines, Questionnaire, Weekly Assignment, Downloads &amp; Feedback. Click any box below for details.
          </p>
        </div>

        <div className="space-y-4">
          {weeks.map((week) => (
            <article
              key={week.weekNumber}
              className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs transition-colors hover:border-primary/40"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-surface-stone px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                      Starts {formatShortDate(week.weekStartDate)}
                    </span>
                    <span className="rounded-full bg-surface-mist px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      {week.consultingPillar}
                    </span>
                    {participant.role === 'admin' || week.weekStartDate <= referenceDate ? (
                      <span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal">
                        Materials Unlocked
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                        Materials Unlock {formatShortDate(week.weekStartDate)}
                      </span>
                    )}
                    {week.record?.questionnaireResponse && (
                      <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        Familiarity {week.record.questionnaireResponse.averageFamiliarity}/5
                      </span>
                    )}
                    {week.record?.recommendation && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal">
                        <Sparkles className="size-3" />
                        Recommendations Ready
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

                  <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                    {week.briefDescription}
                  </p>
                </div>

                <Link
                  href={`/weeks/${week.weekNumber}`}
                  className="shrink-0 self-start rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  Open Week {week.weekNumber} →
                </Link>
              </div>

              <div className="mt-5 border-t border-border/70 pt-4">
                <CoreProgressBar
                  summary={week.progress}
                  weekHrefBase={`/weeks/${week.weekNumber}`}
                />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Calendar, Network, Final Survey & Certificate */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Upcoming Calendar & Participant Bookings */}
        <div className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6 lg:col-span-6 flex flex-col justify-between shadow-xs">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-5 shrink-0 text-primary" />
                <h2 className="font-serif text-xl font-bold text-foreground">Calendar &amp; Bookings</h2>
              </div>
              <span className="rounded-full bg-surface-mist px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                {activeBookingsCount} Booked
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              View all program milestones, submission &amp; booking deadlines, and your confirmed mentoring, workshop, guest speaker, and partner sessions.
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
                        {formatShortDate(evt.resolvedDate)} · {evt.startTime} GMT · {evt.host}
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

          <div className="mt-5">
            <Link
              href="/calendar"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90"
            >
              Open Full Calendar &amp; Book Sessions
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* Network, Final Program Survey & Completion Certificate */}
        <div className="min-w-0 space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="min-w-0 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                  <MessageSquareHeart className="size-3.5" />
                  Program Ecosystem
                </span>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Delivery Team, Speakers &amp; Program Partners
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Message our Delivery Team, submit your GTM Partner Support Request, and express interest in HubSpot, IWG, WISE &amp; papayaglobal.
                </p>
              </div>
              <Link
                href="/community"
                className="self-start shrink-0 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-bold text-foreground hover:border-primary hover:text-primary"
              >
                Open Network →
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
