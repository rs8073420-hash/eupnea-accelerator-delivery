'use client'

import React from 'react'
import Link from 'next/link'
import { Award, CheckCircle2, Clock, Download, Lock, Printer } from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import { addDaysIso, formatFullDate } from '@/lib/progress'

function formatCohortMonthSpan(startIso: string, weeksCount = 9): string {
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number)
    return new Date(Date.UTC(y, m - 1, d))
      .toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .toUpperCase()
  }
  const endIso = addDaysIso(startIso, Math.max(8, weeksCount) * 7 - 3)
  const a = fmt(startIso)
  const b = fmt(endIso)
  return a === b ? a : `${a} - ${b}`
}

function CertificateContent() {
  const { data } = usePortal()

  if (!data) return null

  const { participant, finalSurvey, weeks, isWeek8Unlocked } = data
  const canOpenWeek8 = isWeek8Unlocked || participant.role === 'admin'
  const week8 = weeks.find((w) => w.weekNumber === 8)

  if (!canOpenWeek8) {
    return (
      <div className="animate-enter mx-auto max-w-2xl rounded-3xl border border-amber-500/40 bg-card p-8 sm:p-10 text-center space-y-5 shadow-lg">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-500 animate-float-slow">
          <Lock className="size-7" />
        </span>
        <div className="space-y-2">
          <span className="inline-block rounded-full bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Locked Until Week 8
          </span>
          <h1 className="font-serif text-3xl font-bold text-foreground">
            Completion and Certificate
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {week8?.weekStartDate
              ? `Unlocks automatically in Week 8 on Monday ${formatFullDate(week8.weekStartDate)}.`
              : 'Unlocks in Week 8 upon Final Presentation & Review.'}
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
        >
          Back to Program Overview
        </Link>
      </div>
    )
  }
  const finalPresentationSubmitted = Boolean(
    week8?.record?.saSubmittedAt || (week8?.record?.submissions?.length ?? 0) > 0
  )
  const finalPanelAttended = Boolean(week8?.record?.wAttended)
  const isEligible =
    finalPresentationSubmitted && finalPanelAttended && Boolean(participant.termsAcceptedAt)

  return (
    <div className="space-y-7 max-w-5xl">
      {/* Header */}
      <section className="no-print relative overflow-hidden rounded-3xl border border-amber-500/35 bg-card p-6 sm:p-8 shadow-xs">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-500" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
              <Award className="size-4" />
              Program Graduation
            </span>
            <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
              Completion and Certificate
            </h1>
            <p className="text-sm text-muted-foreground max-w-xl">
              Complete your Final Presentation &amp; Panel to unlock your personalised PDF Certificate.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a
              href="/viewer?kind=certificate"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90"
            >
              <Download className="size-4" />
              Open Certificate (PDF)
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted cursor-pointer"
            >
              <Printer className="size-4" />
              Print
            </button>
          </div>
        </div>

        {/* Completion Checklist (Final Presentation + Final Panel + Survey/T&Cs; No weekly % strip) */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
            {finalPresentationSubmitted ? (
              <CheckCircle2 className="size-4 text-teal shrink-0 mt-0.5" />
            ) : (
              <Clock className="size-4 text-primary shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <p className="font-bold text-foreground">Final Presentation / Pitch</p>
              <p className="text-muted-foreground mt-0.5">
                {finalPresentationSubmitted ? (
                  'Submitted (Week 8)'
                ) : (
                  <Link href="/weeks/8#assignment" className="font-semibold text-primary hover:underline">
                    Submit in Week 8 →
                  </Link>
                )}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background/60 p-4 flex items-start gap-3">
            {finalPanelAttended ? (
              <CheckCircle2 className="size-4 text-teal shrink-0 mt-0.5" />
            ) : (
              <Clock className="size-4 text-primary shrink-0 mt-0.5" />
            )}
            <div className="text-xs">
              <p className="font-bold text-foreground">Final Day Panel</p>
              <p className="text-muted-foreground mt-0.5">
                {finalPanelAttended ? 'Panel presentation attended' : 'Pending Week 8 Friday panel'}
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

      {/* Official CERTIFICATE 2.pdf Layout Framed Inside Obsidian Velvet & Brass Folio */}
      <section className="rounded-3xl border-2 border-[#D4AF6A]/65 bg-[#071121] p-3 sm:p-6 shadow-2xl">
        <div className="mx-auto max-w-4xl border-[1.5px] border-[#8F6C2A]/60 bg-[#EFE5D2] text-[#454A52] shadow-xl">
          <div className="px-6 py-8 sm:px-14 sm:py-10 text-center space-y-5">
            {/* Official 3D Sphere Emblem from CERTIFICATE 2.pdf */}
            <div className="flex justify-center">
              <img
                src="/media/cert-sphere-logo.png"
                alt="Eupnea Emblem"
                className="h-14 w-auto object-contain sm:h-16"
              />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-serif text-xl sm:text-3xl md:text-4xl font-normal tracking-wide text-[#8F6C2A] break-words">
                CERTIFICATE OF PARTICIPATION
              </h2>
              <p className="font-sans text-[11px] sm:text-sm tracking-[0.14em] text-[#585C64] uppercase">
                THIS CERTIFIES THAT
              </p>
            </div>

            <div className="space-y-1 py-1">
              <p className="font-serif text-2xl sm:text-4xl md:text-5xl font-normal tracking-wide text-[#8F6C2A] break-words">
                {(participant.company || participant.name).toUpperCase()}
              </p>
              {participant.company && participant.name && participant.name !== participant.company && (
                <p className="text-xs font-semibold text-[#585C64] sm:text-sm">
                  {participant.name} · {participant.title}
                </p>
              )}
            </div>

            <p className="mx-auto max-w-xl font-sans text-sm leading-relaxed text-[#585C64] sm:text-base">
              Successfully completed the 8-week Eupnea Accelerator
              <br />
              Program.
            </p>
          </div>

          {/* Warm Sand Horizontal Cohort Date Ribbon matching CERTIFICATE 2.pdf */}
          <div className="bg-[#E5D8C0] border-y border-[#D4C3A3] py-4 px-6 text-center">
            <p className="font-sans text-sm font-bold tracking-[0.08em] text-[#454A52] sm:text-base">
              {formatCohortMonthSpan(participant.startDate, participant.programWeeksCount ?? 9)}
            </p>
          </div>

          {/* Handwritten Panagiotis Dimitrelis Signature Block from CERTIFICATE 2.pdf */}
          <div className="px-6 py-7 sm:px-14 sm:py-9 text-center space-y-1.5">
            <div className="flex justify-center pb-1">
              <img
                src="/media/cert-signature.png"
                alt="Panagiotis Dimitrelis signature"
                className="h-12 w-auto object-contain sm:h-14"
              />
            </div>
            <p className="font-serif text-base text-[#585C64] sm:text-lg">
              Panagiotis Dimitrelis, Founder
            </p>
            <p className="font-serif text-base text-[#585C64] sm:text-lg">Eupnea</p>
            <div className="pt-2">
              <span
                className={`inline-block rounded-full px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                  isEligible
                    ? 'bg-[#0D7A6F] text-white'
                    : 'border border-[#8F6C2A]/40 bg-[#F9F3E7] text-[#8F6C2A]'
                }`}
              >
                {isEligible ? 'Verified Completion' : 'Final Presentation Pending'}
              </span>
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
