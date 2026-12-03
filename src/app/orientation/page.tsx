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
  { label: 'Day', badge: 'bg-slate-500/20 text-foreground border border-slate-500/35', title: 'Day Elapsed Marker', rule: 'Marked automatically when Mon, Tue, Wed, Thu, Fri, and Following Tuesday end.' },
  { label: 'Mon · Pack', badge: 'bg-sky-500 text-white', title: 'Download Material', rule: 'Current-week pack unlocks Monday (future weeks stay locked). Counts toward %.' },
  { label: 'Wed · Work', badge: 'bg-indigo-500 text-white', title: 'Submit Weekly Work', rule: 'Upload weekly assignment or pitch deck by Wednesday (counts toward %).' },
  { label: 'Thu · Seat', badge: 'bg-amber-500 text-white', title: 'Book Friday Workshop', rule: 'Choose your Friday time slot in advance (counts toward %).' },
  { label: 'Fri · Live', badge: 'bg-emerald-600 text-white', title: 'Attend Friday Workshop', rule: 'Live cohort session every Friday (counts toward %).' },
  { label: 'Tue+1 · Notes', badge: 'bg-rose-500 text-white', title: 'Advisory Notes', rule: 'Tailored guidance from the Founder of Eupnea & Delivery Team (counts toward %).' },
  { label: 'Tue–Thu · Schedule', badge: 'border border-dashed border-violet-400 bg-violet-500/15 text-violet-700 dark:text-violet-300', title: 'Optional Mentoring (Schedule)', rule: 'Bookable Tuesday–Thursday in Weekly Schedule & Calendar. Excluded from progress bar.' },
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
      {/* Split Architectural Hero Header with Mayfair Boardroom Photo */}
      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-2.5">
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
                how current-week materials unlock every Monday, how bookings work, key support contacts, and our Terms &amp; Conditions.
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
              alt="Eupnea executive boardroom in Mayfair London"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628]/70 via-transparent to-transparent" />
            <p className="absolute bottom-3.5 left-4 right-4 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
              Mayfair · London Advisory Studio
            </p>
          </div>
        </div>
      </section>

      {/* Welcome Note from Founder of Eupnea & Accelerator Program Manager */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-7 space-y-4">
          <div className="grid gap-4 sm:grid-cols-12 sm:items-center">
            <div className="overflow-hidden rounded-xl border border-border sm:col-span-4">
              <img
                src="/media/advisory-salon-dialogue.jpg"
                alt="Founder advisory session"
                className="h-32 w-full object-cover sm:h-28"
              />
            </div>
            <h2 className="font-serif text-2xl font-bold text-foreground sm:col-span-8">
              A Note from the Founder of Eupnea &amp; Accelerator Program Manager
            </h2>
          </div>
          <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              Welcome to Eupnea. Over the next eight weeks, we bring more than two decades of London management consulting, predictive customer analytics, and venture scaling straight into your weekly execution rhythm.
            </p>
            <p>
              Our Accelerator is structured around steady weekly momentum: current-week materials unlock every Monday (with future weeks remaining locked until their Monday), mid-week assignments sharpen your real numbers, Friday live workshops deepen strategy, and every following Tuesday delivers tailored written recommendations from our advisory team.
            </p>
            <p>
              Our <strong className="text-foreground">Accelerator Program Manager</strong> coordinates day-to-day communications, advance Tuesday–Thursday mentoring &amp; Friday workshop bookings, feedback collection, and partner support—reach out anytime via Direct Messages inside the platform or by email.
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
            <p className="text-xs leading-relaxed text-muted-foreground">
              Open or download the official Terms and Conditions PDF document, then confirm your acceptance below.
            </p>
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
              <p className="pt-1 font-mono text-[11px] text-teal">{partner.officeHours}</p>
            </div>
          ))}
          <div className="rounded-xl border border-dashed border-border bg-surface-sage/50 p-4 flex flex-col justify-between space-y-2">
            <div>
              <p className="flex items-center gap-1.5 font-serif text-lg font-bold text-foreground">
                <Users className="size-4 text-teal" />
                Request GTM Partner Support
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Select the GTM areas where your startup needs support and express interest directly with our four key partners.
              </p>
            </div>
            <Link href="/community?tab=partners" className="text-xs font-bold text-primary hover:underline">
              Open Partner Support Form →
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
