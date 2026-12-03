'use client'

import React from 'react'
import Link from 'next/link'
import { Award, CheckCircle2, Clock, Download, Printer } from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import { formatFullDate } from '@/lib/progress'

function CertificateContent() {
  const { data } = usePortal()

  if (!data) return null

  const { participant, overallProgress, finalSurvey, weeks } = data
  const allWeeksComplete = overallProgress.completedWeeksCount === 8
  const isEligible = allWeeksComplete && Boolean(participant.termsAcceptedAt)

  return (
    <div className="space-y-7 max-w-5xl">
      {/* Header */}
      <section className="no-print rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-teal">
              <Award className="size-4" />
              Program Graduation &amp; Verification
            </span>
            <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
              Completion and Certificate
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Review your graduation checklist across Weeks 1–8 and download your personalised PDF Certificate signed by Panagiotis Dimitrelis.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a
              href="/api/downloads/certificate"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90"
            >
              <Download className="size-4" />
              Download Certificate (PDF)
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
            >
              <Printer className="size-4" />
              Print
            </button>
          </div>
        </div>

        {/* Checklist */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-background/60 p-4 flex items-start gap-3">
            {participant.termsAcceptedAt ? (
              <CheckCircle2 className="size-4 text-teal shrink-0 mt-0.5" />
            ) : (
              <Clock className="size-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <p className="font-bold text-foreground">Terms &amp; Conditions</p>
              <p className="text-muted-foreground mt-0.5">
                {participant.termsAcceptedAt ? 'Accepted & on record' : 'Pending acceptance'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background/60 p-4 flex items-start gap-3">
            {allWeeksComplete ? (
              <CheckCircle2 className="size-4 text-teal shrink-0 mt-0.5" />
            ) : (
              <Clock className="size-4 text-primary shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <p className="font-bold text-foreground">8-Week Core Curriculum</p>
              <p className="text-muted-foreground mt-0.5">
                {overallProgress.completedWeeksCount}/8 weeks at 100% ({overallProgress.overallPercent}% overall)
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background/60 p-4 flex items-start gap-3">
            {finalSurvey ? (
              <CheckCircle2 className="size-4 text-teal shrink-0 mt-0.5" />
            ) : (
              <Clock className="size-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <p className="font-bold text-foreground">Final Program Survey</p>
              <p className="text-muted-foreground mt-0.5">
                {finalSurvey ? (
                  'Submitted'
                ) : (
                  <Link href="/survey" className="font-semibold text-primary hover:underline">
                    Complete survey →
                  </Link>
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Rendered Certificate Artwork */}
      <section className="rounded-3xl border-2 border-[#0A1628] bg-[#F7F4ED] p-3 sm:p-5 text-[#0C1A2E] shadow-md">
        <div className="rounded-2xl border border-[#0166A8]/50 bg-[#FDFCF9] overflow-hidden">
          {/* Navy Top Ribbon */}
          <div className="bg-[#0A1628] px-6 py-5 sm:px-10 flex flex-wrap items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-3">
              <img
                src="/media/eupnea-logo.png"
                alt="Eupnea"
                className="size-10 rounded-lg bg-white p-1 object-contain"
              />
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-widest text-sky-300 uppercase">
                  Eupnea · London Management Consulting &amp; Accelerator
                </p>
                <p className="font-serif text-sm italic text-slate-300">
                  Creating a brighter future for businesses
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold ${
                isEligible ? 'bg-[#0D7A6F] text-white' : 'bg-white/10 text-sky-200'
              }`}
            >
              {isEligible ? 'VERIFIED COMPLETION' : `IN PROGRESS · ${overallProgress.overallPercent}%`}
            </span>
          </div>

          {/* Main Certificate Body */}
          <div className="px-6 py-10 sm:px-14 sm:py-14 text-center space-y-6">
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0166A8]">
                Official Recognition
              </p>
              <h2 className="font-serif text-3xl font-bold text-[#0A1628] sm:text-5xl">
                Certificate of Program Completion
              </h2>
            </div>

            <p className="text-sm text-[#4C5B70]">This certifies that</p>

            <div className="space-y-1">
              <p className="font-serif text-4xl font-bold text-[#0166A8] sm:text-5xl">
                {participant.name}
              </p>
              <p className="text-sm font-bold text-[#0D7A6F] sm:text-base">
                {participant.title} · {participant.company}
              </p>
            </div>

            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#3E4C60]">
              has participated in the <strong>8-Week Eupnea Accelerator Program</strong> ({participant.cohort}),
              achieving <strong>{overallProgress.overallPercent}%</strong> core deliverable completion across{' '}
              <strong>{overallProgress.completedWeeksCount} of 8</strong> weeks spanning Strategy, Customer, Product, Marketing, Channels &amp; Services, Customer Service, Operations, and Investor Readiness.
            </p>

            {/* Week Status Strip */}
            <div className="mx-auto flex max-w-xl flex-wrap justify-center gap-2 pt-2">
              {weeks.map((w) => (
                <span
                  key={w.weekNumber}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold ${
                    w.progress.percent === 100
                      ? 'border-[#0D7A6F]/40 bg-[#E6F2EF] text-[#0D7A6F]'
                      : 'border-[#DDD5C5] bg-[#F5F2EB] text-[#4C5B70]'
                  }`}
                >
                  W{w.weekNumber}: {w.progress.percent}%
                </span>
              ))}
            </div>

            {/* Signature Footer */}
            <div className="grid gap-8 border-t border-[#E4DDD0] pt-8 sm:grid-cols-2 text-left max-w-3xl mx-auto">
              <div>
                <p className="font-serif text-2xl italic text-[#0A1628]">Panagiotis Dimitrelis</p>
                <div className="mt-1 border-t border-[#0A1628]/40 pt-1.5">
                  <p className="text-xs font-bold text-[#0A1628]">Panagiotis Dimitrelis</p>
                  <p className="text-[11px] text-[#4C5B70]">Founder &amp; Program Director, Eupnea Ltd</p>
                </div>
              </div>

              <div className="sm:text-right">
                <p className="font-mono text-sm font-bold text-[#0A1628]">
                  Cohort Start: {formatFullDate(participant.startDate)}
                </p>
                <div className="mt-1 border-t border-[#0A1628]/40 pt-1.5">
                  <p className="text-xs font-bold text-[#0A1628]">
                    Certificate ID: EUP-{participant.id.toUpperCase()}
                  </p>
                  <p className="text-[11px] text-[#4C5B70]">London, United Kingdom</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default function CertificatePage() {
  return (
    <PortalShell>
      <CertificateContent />
    </PortalShell>
  )
}
