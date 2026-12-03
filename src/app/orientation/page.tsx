'use client'

import React, { useState } from 'react'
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
import { formatFullDate } from '@/lib/progress'

const TILE_GUIDE = [
  { code: 'D', badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200', title: 'Day Elapsed Marker', rule: 'Automatically completed when each scheduled action day ends (Mon, Tue, Wed, Thu, Fri, and Following Tuesday).' },
  { code: 'DD', badge: 'bg-teal text-white', title: 'Download Program Material (Monday)', rule: 'Completed when you download the week’s core program material pack (counts toward %).' },
  { code: 'BM*', badge: 'border border-dashed border-amber-500 text-amber-800 dark:text-amber-300', title: 'Book Mentoring Session (By Tuesday)', rule: 'Opt-in activity: reserve your 1-to-1 mentoring slot. Excluded from progress bar %.' },
  { code: 'M*', badge: 'border border-dashed border-amber-500 text-amber-800 dark:text-amber-300', title: 'Attend Mentoring Session (Mid-Week)', rule: 'Opt-in activity: attend your booked mentoring session. Excluded from progress bar %.' },
  { code: 'SA', badge: 'bg-teal text-white', title: 'Submit Weekly Assignment (By Wednesday)', rule: 'Completed when you submit your weekly assignment / presentation deck (counts toward %).' },
  { code: 'BW', badge: 'bg-teal text-white', title: 'Book Friday Workshop (By Thursday)', rule: 'Completed when you confirm your attendance for Friday’s workshop (counts toward %).' },
  { code: 'W', badge: 'bg-teal text-white', title: 'Attend Friday Workshop (Friday)', rule: 'Completed upon attending Friday’s live cohort workshop (counts toward %).' },
  { code: 'R', badge: 'bg-teal text-white', title: 'Consulting Recommendations (Following Tuesday)', rule: 'Completed when Eupnea publishes tailored recommendations reviewing your assignment & workshop work (counts toward %).' },
]

function OrientationContent() {
  const { data, refresh } = usePortal()
  const [busy, setBusy] = useState(false)

  if (!data) return null
  const { participant, partners } = data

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
      {/* Header */}
      <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              <Compass className="size-4" />
              Program Orientation &amp; Terms
            </span>
            <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
              Welcome to the Eupnea Accelerator Program
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Everything you need for a confident start on{' '}
              <span className="font-semibold text-foreground">{formatFullDate(participant.startDate)}</span>:
              how our weekly cadence works, how your progress bar is calculated, key contacts, and our Terms &amp; Conditions.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href="/api/downloads/orientation"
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
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60"
              >
                <CheckCircle2 className="size-4" />
                Mark Orientation Complete
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Welcome Note from Panagiotis & Sree */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-7 space-y-4">
          <h2 className="font-serif text-2xl font-bold text-foreground">
            A Note from Panagiotis Dimitrelis &amp; Sree
          </h2>
          <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              Welcome to Eupnea. Over the next eight weeks, we bring more than two decades of London management consulting, predictive customer analytics, and venture scaling straight into your weekly execution rhythm.
            </p>
            <p>
              Our Accelerator is intentionally structured around steady weekly momentum rather than passive videos. Each Monday opens a crisp consulting theme, mid-week assignments force clarity on your real numbers and buyer conversations, Friday workshops test your thinking alongside peers, and every following Tuesday delivers bespoke written recommendations from our advisory team.
            </p>
            <p>
              <strong className="text-foreground">Sree</strong> manages all day-to-day communications, mentoring &amp; partner bookings, feedback collection, and cohort coordination—reach out anytime via Direct Messages inside the platform or by email.
            </p>
          </div>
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
              Message Sree Directly
            </Link>
          </div>
        </div>

        {/* Terms & Conditions Box */}
        <div className="rounded-2xl border border-border bg-surface-stone/60 p-6 lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                <FileCheck2 className="size-4" />
                Terms &amp; Conditions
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
            <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <li>• 100% Founder IP retention across all decks, models, and assignments.</li>
              <li>• Strict confidentiality across advisory reviews and Friday peer rooms.</li>
              <li>• 12-hour notice for mentoring or partner clinic rescheduling via Calendar.</li>
              <li>• Alignment with Eupnea’s UN Global Compact responsible business principles.</li>
            </ul>
          </div>

          <div className="space-y-2.5 pt-2">
            <a
              href="/api/downloads/terms"
              onClick={() => setTimeout(() => void refresh(), 700)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
            >
              <Download className="size-4 text-primary" />
              Download Official T&amp;Cs (PDF)
            </a>
            {!participant.termsAcceptedAt && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void acceptTerms()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
              >
                <CheckCircle2 className="size-4" />
                Acknowledge &amp; Accept Terms
              </button>
            )}
          </div>
        </div>
      </section>

      {/* How the Core Progress Bar & Weekly Rhythm Work */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
            Understanding Your Weekly Progress Tiles
          </span>
          <h2 className="font-serif text-2xl font-bold text-foreground">
            How the Core Progress Bar Works Each Week
          </h2>
          <p className="text-sm text-muted-foreground">
            Every week features 13 ordered progress tiles. Completing all 5 core activities (<strong>DD, SA, BW, W, R</strong>) gives <strong>100%</strong>. Opt-in mentoring activities (<strong>BM*</strong> and <strong>M*</strong>) never penalise your score.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TILE_GUIDE.map((item) => (
            <div key={item.code} className="rounded-xl border border-border bg-background/60 p-4 space-y-2">
              <span className={`inline-flex items-center rounded-md px-2.5 py-1 font-mono text-xs font-bold ${item.badge}`}>
                1{item.code}
              </span>
              <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">{item.rule}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Program Team & Technology Partners */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              <Handshake className="size-4" />
              Ecosystem Partners
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Technology Partners Available to Your Venture
            </h2>
          </div>
          <Link
            href="/calendar"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-bold text-foreground hover:border-primary hover:text-primary"
          >
            <CalendarDays className="size-3.5 text-primary" />
            Book Partner Office Hours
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
              <p className="pt-1 font-mono text-[11px] text-teal">{partner.officeHours}</p>
            </div>
          ))}
          <div className="rounded-xl border border-dashed border-border bg-surface-sage/50 p-4 flex flex-col justify-between space-y-2">
            <div>
              <p className="flex items-center gap-1.5 font-serif text-lg font-bold text-foreground">
                <Users className="size-4 text-teal" />
                Meet Your Cohort Peers
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Introduce your startup in the Cohort Lounge and exchange feedback ahead of Week 1’s Friday workshop.
              </p>
            </div>
            <Link href="/community" className="text-xs font-bold text-primary hover:underline">
              Visit Cohort Network →
            </Link>
          </div>
        </div>
      </section>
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
