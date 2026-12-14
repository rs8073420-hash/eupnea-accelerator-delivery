'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  Download,
  FileCheck2,
  Handshake,
  Mail,
  Users,
} from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import {
  HolidayNoticeBanner,
  ProgramManagerContactCard,
  ProgramSupportOverviewGrid,
} from '@/components/onboarding-pillars'
import { COHORT_OVERVIEW, PROGRAM_CADENCE_ITEMS } from '@/lib/onboarding-spec'
import { formatFullDate } from '@/lib/progress'

const TILE_GUIDE = [
  { label: 'Day', badge: 'bg-slate-500/20 text-foreground border border-slate-500/35', title: 'Day Elapsed Marker', rule: 'Marked automatically when Mon, Tue, Wed, Thu, Fri, and Following Tuesday end.' },
  { label: 'Mon · Pack', badge: 'bg-sky-500 text-white', title: 'Download Material', rule: 'Current-week pack unlocks Monday (future weeks stay locked). Counts toward Weekly Milestones %.' },
  { label: 'Tue · Mentor Slot', badge: 'border border-dashed border-violet-400 bg-violet-500/15 text-violet-700 dark:text-violet-300', title: 'Book Session with Mentor', rule: 'Optional: reserve a Tue–Thu 1-to-1 mentoring slot. Shown on progress bar; excluded from Weekly Milestones %.' },
  { label: 'Wed · Mentoring Session', badge: 'border border-dashed border-violet-400 bg-violet-500/15 text-violet-700 dark:text-violet-300', title: 'Mentoring Session', rule: 'Optional: attend your booked Tue–Thu 1-to-1 mentoring call. Shown on progress bar; excluded from Weekly Milestones %.' },
  { label: 'Wed · Work', badge: 'bg-indigo-500 text-white', title: 'Submit Weekly Work', rule: 'Upload weekly assignment or pitch deck by Wednesday (counts toward Weekly Milestones %).' },
  { label: 'Thu · Seat', badge: 'bg-amber-500 text-white', title: 'Book Workshop', rule: 'Choose your Friday (or holiday Wednesday) workshop slot in advance (counts toward Weekly Milestones %).' },
  { label: 'Workshop', badge: 'bg-emerald-600 text-white', title: 'Workshop', rule: 'Live cohort session each program week (counts toward Weekly Milestones %).' },
  { label: 'Tue+1 · Notes', badge: 'bg-rose-500 text-white', title: 'Advisory Notes', rule: 'Tailored guidance from the Founder of Eupnea & Delivery Team (counts toward Weekly Milestones %).' },
]

function OrientationContent() {
  const { data, refresh } = usePortal()
  const [busy, setBusy] = useState(false)
  const [selectedMonday, setSelectedMonday] = useState(data?.participant.startDate ?? '2026-12-14')
  const [savingMonday, setSavingMonday] = useState(false)
  const [mondayMsg, setMondayMsg] = useState('')

  useEffect(() => {
    if (data?.participant.startDate) {
      setSelectedMonday(data.participant.startDate)
    }
  }, [data?.participant.startDate])

  if (!data) return null
  const { participant, partners, referenceDate, weeks } = data

  const handleSaveStartMonday = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMonday) return
    const utcDay = new Date(`${selectedMonday}T12:00:00Z`).getUTCDay()
    if (utcDay !== 1) {
      setMondayMsg('Please choose a Monday as your cohort start date.')
      return
    }
    setSavingMonday(true)
    setMondayMsg('')
    try {
      const res = await fetch('/api/portal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'select_start_date', startDate: selectedMonday }),
      })
      if (res.ok) {
        setMondayMsg('Schedule updated — Delivery Team confirms final bank-holiday adjustments.')
        await refresh()
      }
    } finally {
      setSavingMonday(false)
    }
  }

  const markOrientationDone = async () => {
    setBusy(true)
    try {
      await fetch('/api/portal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'complete_orientation' }),
      })
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  const acceptTerms = async () => {
    setBusy(true)
    try {
      await fetch('/api/portal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accept_terms' }),
      })
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Split Architectural Hero Header with Mayfair Boardroom Photo */}
      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                <Compass className="size-4" />
                {COHORT_OVERVIEW.cohortBadge} · {COHORT_OVERVIEW.programTrackLabel}
              </span>
              <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
                Welcome to the Eupnea Accelerator Program
              </h1>
              <p className="text-sm text-muted-foreground">
                Your Journey to UK Market Entry Starts Here ·{' '}
                {participant.startDate > referenceDate
                  ? `Starts ${formatFullDate(participant.startDate)}`
                  : `Started ${formatFullDate(participant.startDate)}`}{' '}
                ({participant.programWeeksCount ?? 9}-Week · {COHORT_OVERVIEW.weeklyCommitment}).
              </p>

              <form onSubmit={handleSaveStartMonday} className="flex flex-wrap items-center gap-2 pt-1">
                <label className="text-[11px] font-semibold text-muted-foreground">
                  Preferred Start Monday:
                </label>
                <input
                  type="date"
                  value={selectedMonday}
                  onChange={(e) => setSelectedMonday(e.target.value)}
                  className="rounded-lg border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground"
                />
                <button
                  type="submit"
                  disabled={savingMonday}
                  className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                >
                  {savingMonday ? 'Updating...' : 'Update Monday'}
                </button>
                {mondayMsg && <span className="text-[11px] font-semibold text-teal">{mondayMsg}</span>}
              </form>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href="/viewer?kind=orientation"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
              >
                <Download className="size-4 text-primary" />
                Orientation Guide (PDF)
              </a>
              {participant.orientationCompletedAt ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal/15 px-4 py-2.5 text-xs font-bold text-teal">
                  <CheckCircle2 className="size-4" />
                  Orientation Completed
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void markOrientationDone()}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="size-4" />
                  Mark Orientation Complete
                </button>
              )}
            </div>
          </div>

          <div className="relative min-h-[210px] lg:col-span-5 border-t lg:border-t-0 lg:border-l border-border">
            <img
              src="/media/hero-mayfair-salon.jpg"
              alt="Eupnea virtual accelerator discussion"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628]/70 via-transparent to-transparent" />
            <p className="absolute bottom-3.5 left-4 right-4 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
              {COHORT_OVERVIEW.programTrackLabel} · Dec 14, 2026 – Feb 12, 2027
            </p>
          </div>
        </div>
      </section>

      <HolidayNoticeBanner />

      {/* Welcome Note & Weekly Program Cadence */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-card p-6 lg:col-span-7 space-y-4">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-indigo-500 to-teal-500" />
          <div className="grid gap-4 sm:grid-cols-12 sm:items-center">
            <div className="overflow-hidden rounded-xl border border-border sm:col-span-4">
              <img
                src="/media/advisory-salon-dialogue.jpg"
                alt="Founder advisory session"
                className="h-32 w-full object-cover sm:h-28"
              />
            </div>
            <div className="sm:col-span-8 space-y-1">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                Program Cadence · {COHORT_OVERVIEW.weeklyCommitment}
              </span>
              <h2 className="font-serif text-2xl font-bold text-foreground">
                The Weekly Rhythm &amp; Time Commitment
              </h2>
            </div>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
            {PROGRAM_CADENCE_ITEMS.map((item) => (
              <li key={item.label} className="flex items-start gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sky-400" />
                <span>
                  <strong className="text-foreground">{item.label}:</strong> {item.summary}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/weeks/1"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90"
            >
              <BookOpen className="size-3.5" />
              Jump to Program Week 1
              <ArrowRight className="size-3.5" />
            </Link>
            <Link
              href="/community?tab=dm"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-foreground hover:bg-muted"
            >
              <Mail className="size-3.5 text-primary" />
              Message our Delivery Team
            </Link>
          </div>
        </div>

        {/* Simplified Terms & Conditions Box (PDF link + Acceptance only) */}
        <div className="rounded-2xl border border-border bg-surface-stone/60 p-6 lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                <FileCheck2 className="size-4" />
                Phase 1 &amp; Phase 2 Roadmap · T&amp;Cs
              </span>
              {participant.termsAcceptedAt && (
                <span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-bold text-teal">
                  Accepted
                </span>
              )}
            </div>
            <h3 className="font-serif text-xl font-bold text-foreground">
              Terms and Conditions for Participation
            </h3>
            <div className="space-y-2 text-xs text-muted-foreground">
              <p>Active Schedule ({participant.programWeeksCount ?? 9}-Week · Dec 14, 2026 – Feb 12, 2027):</p>
              <div className="space-y-1.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                  Phase 1 Roadmap (Weeks 1–4)
                </p>
                {weeks.filter((wk) => wk.weekNumber <= 4).map((wk) => (
                  <p key={wk.weekNumber} className="font-mono text-[11px] text-foreground">
                    Week {wk.weekNumber} ({wk.displayRange}): {wk.title}
                    {wk.holidayNote ? ' — Holiday Week (Workshop Wed, Dec 30)' : ''}
                    {wk.partnerSession ? ` · Partner: ${wk.partnerSession.name}` : ''}
                  </p>
                ))}
              </div>
              <div className="space-y-1.5 pt-1">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  Phase 2 Roadmap (Weeks 5–8)
                </p>
                {weeks.filter((wk) => wk.weekNumber >= 5).map((wk) => (
                  <p key={wk.weekNumber} className="font-mono text-[11px] text-foreground">
                    Week {wk.weekNumber} ({wk.displayRange}): {wk.title}
                    {wk.partnerSession ? ` · Partner: ${wk.partnerSession.name}` : ''}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <a
              href="/api/downloads/terms"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setTimeout(() => void refresh(), 700)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
            >
              <Download className="size-4 text-primary" />
              T&amp;Cs (PDF)
            </a>
            {!participant.termsAcceptedAt && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void acceptTerms()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="size-4" />
                Acknowledge &amp; Accept Terms
              </button>
            )}
          </div>
        </div>
      </section>

      {/* How the Weekly Progress Bar Works */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
            Understanding Your Weekly Progress
          </span>
          <h2 className="font-serif text-2xl font-bold text-foreground">
            How the Core Progress Bar Works Each Week
          </h2>
          <p className="text-sm text-muted-foreground">
            Completing all 5 required weekly activities gives <strong>100%</strong>. Optional mentoring sessions (Tuesday to Thursday) appear in your weekly schedule and Calendar but are excluded from your progress %.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TILE_GUIDE.map((item) => (
            <div key={item.title} className="rounded-xl border border-border bg-background/60 p-4 space-y-2">
              <span className={`inline-flex items-center rounded-md px-2.5 py-1 font-mono text-xs font-bold ${item.badge}`}>
                {item.label}
              </span>
              <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">{item.rule}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Program Partners & Delivery Support */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              <Handshake className="size-4" />
              Program Partners
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Key Program Partners &amp; GTM Support
            </h2>
          </div>
          <Link
            href="/community?tab=partners"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-bold text-foreground hover:border-primary hover:text-primary"
          >
            <CalendarDays className="size-3.5 text-primary" />
            Open Partner Support Area
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {partners.map((partner) => (
            <div key={partner.id} className="rounded-xl border border-border bg-background/60 p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-serif text-lg font-bold text-foreground">{partner.name}</p>
                <span className="rounded-full bg-surface-mist px-2 py-0.5 text-[10px] font-semibold text-primary">
                  {partner.category}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{partner.description}</p>
              <p className={`pt-1 font-mono text-[11px] ${partner.isScheduled ? 'text-teal font-semibold' : 'text-amber-600 dark:text-amber-300'}`}>
                {partner.contactLead} · {partner.isScheduled ? (partner.officeHours || 'Scheduled') : 'Not Scheduled Yet'}
              </p>
            </div>
          ))}
          <div className="rounded-xl border border-dashed border-border bg-surface-sage/50 p-4 flex flex-col justify-between space-y-2">
            <div>
              <p className="flex items-center gap-1.5 font-serif text-lg font-bold text-foreground">
                <Users className="size-4 text-teal" />
                Request GTM Partner Support
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                All introductions between participants and program partners happen through our Program Team.
              </p>
            </div>
            <Link href="/community?tab=partners" className="text-xs font-bold text-primary hover:underline">
              Open Partner Support Form →
            </Link>
          </div>
        </div>
      </section>

      <ProgramSupportOverviewGrid />

      <ProgramManagerContactCard />
    </div>
  )
}

export default function OrientationPage() {
  return (
    <PortalShell>
      <OrientationContent />
    </PortalShell>
  )
}
