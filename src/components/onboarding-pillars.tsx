import React from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Globe2,
  Mail,
  MessageSquare,
  Target,
  TrendingUp,
} from 'lucide-react'
import {
  COHORT_OVERVIEW,
  POST_PROGRAM_SUPPORT,
  PROGRAM_MANAGER_CONTACT,
  TARGETED_CHALLENGES,
} from '@/lib/onboarding-spec'

export function HolidayNoticeBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5 sm:px-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300">
            <CalendarClock className="size-4" />
          </span>
          <div className="space-y-1 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-200">
                {COHORT_OVERVIEW.cohortBadge} · {COHORT_OVERVIEW.programTrackLabel}
              </span>
              <span className="rounded-full border border-sky-500/35 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                {COHORT_OVERVIEW.focusLabel}
              </span>
            </div>
            <p className="text-foreground font-medium leading-relaxed">
              {COHORT_OVERVIEW.holidayAnnouncement}
            </p>
          </div>
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px]">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card/85 px-3 py-1.5 font-bold text-foreground">
              <Clock3 className="size-3.5 text-primary" />
              {COHORT_OVERVIEW.weeklyCommitment} · {COHORT_OVERVIEW.weeklyCommitmentDetail}
            </span>
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center gap-2 border-t border-amber-500/20 pt-2 text-[11.5px] font-medium text-amber-900 dark:text-amber-200">
        <AlertTriangle className="size-3.5 shrink-0" />
        <span>
          <strong>Important Reminder:</strong> {COHORT_OVERVIEW.preWorkReminder}
        </span>
      </div>
    </div>
  )
}

export function ProgramSupportOverviewGrid() {
  return (
    <section className="grid gap-6 lg:grid-cols-12">
      {/* Targeted Impact: Top 5 Challenges We Will Solve */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-7 space-y-4 lg:col-span-6">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
            <Target className="size-4" />
            Targeted Impact
          </span>
          <h2 className="font-serif text-2xl font-bold text-foreground">
            The Top 5 Challenges We Will Solve
          </h2>
          <p className="text-xs text-muted-foreground">
            How the 8-module UK expansion curriculum directly removes primary early-stage failure drivers.
          </p>
        </div>

        <div className="space-y-2.5">
          {TARGETED_CHALLENGES.map((item) => (
            <div
              key={item.challenge}
              className="flex items-start gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5"
            >
              <span
                className={`inline-flex w-12 shrink-0 items-center justify-center rounded-lg py-1 font-mono text-xs font-extrabold ${item.accentClass}`}
              >
                {item.stat}
              </span>
              <div className="min-w-0 text-xs leading-relaxed">
                <p className="font-bold text-foreground">{item.challenge}</p>
                <p className="text-muted-foreground">{item.solution}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 12-Month & Multi-Year Post-Program Partnership */}
      <div className="rounded-2xl border border-emerald-500/30 bg-card p-6 sm:p-7 flex flex-col justify-between space-y-4 lg:col-span-6">
        <div className="space-y-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
              <TrendingUp className="size-4" />
              12-Month &amp; Multi-Year Support
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Your Long-Term Partner (Post-Program)
            </h2>
            <p className="text-xs text-muted-foreground">
              Dedicated UK incorporation, multi-year board advisory, GTM rollout, and UK fundraising support beyond Week 8.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {POST_PROGRAM_SUPPORT.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-border bg-background/60 p-4 space-y-1.5"
              >
                <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {item.badge}
                </span>
                <h3 className="font-serif text-base font-bold text-foreground">{item.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-surface-sage/40 px-4 py-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <Globe2 className="size-4 text-teal" />
            {COHORT_OVERVIEW.kickoffDateLabel} → {COHORT_OVERVIEW.endDateLabel}
          </span>
          <span className="font-mono text-[11px] font-bold text-primary">
            {COHORT_OVERVIEW.programTrackLabel}
          </span>
        </div>
      </div>
    </section>
  )
}

export function ProgramManagerContactCard() {
  return (
    <section className="rounded-2xl border border-sky-500/30 bg-card p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
            <CheckCircle2 className="size-3.5" />
            Need Help? · Participant Support
          </span>
          <h2 className="font-serif text-xl font-bold text-foreground">
            {PROGRAM_MANAGER_CONTACT.name} · {PROGRAM_MANAGER_CONTACT.title}
          </h2>
          <p className="text-xs text-muted-foreground">
            Email{' '}
            <a
              href={`mailto:${PROGRAM_MANAGER_CONTACT.email}`}
              className="font-mono font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:rounded-xs"
            >
              {PROGRAM_MANAGER_CONTACT.email}
            </a>{' '}
            or message the Delivery Team directly inside the portal for scheduling, pre-work uploads, or partner introductions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={`mailto:${PROGRAM_MANAGER_CONTACT.email}`}
            className="whitespace-nowrap inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Mail className="size-3.5 text-primary" />
            Email Sree
          </a>
          <Link
            href="/community?tab=dm"
            className="whitespace-nowrap inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <MessageSquare className="size-3.5" />
            Direct Message
          </Link>
        </div>
      </div>
    </section>
  )
}
