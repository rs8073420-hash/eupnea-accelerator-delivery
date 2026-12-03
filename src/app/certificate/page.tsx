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

  const { participant, finalSurvey, weeks } = data
  const week8 = weeks.find((w) => w.weekNumber === 8)
  const finalPresentationSubmitted = Boolean(
    week8?.record?.saSubmittedAt || (week8?.record?.submissions?.length ?? 0) > 0
  )
  const finalPanelAttended = Boolean(week8?.record?.wAttended)
  const isEligible =
    finalPresentationSubmitted && finalPanelAttended && Boolean(participant.termsAcceptedAt)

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
              Confirm completion of your Final Presentation submission and Final Day Panel Presentation to unlock your personalised Eupnea Accelerator Certificate.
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
              {isEligible ? 'VERIFIED COMPLETION' : 'FINAL PRESENTATION PENDING'}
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
              has successfully completed the <strong>8-Week Eupnea Accelerator Program</strong> ({participant.cohort}),
              having submitted their Final Presentation / Pitch and participated in the Final Day Panel Presentation
              across Discovery, Value Proposition, Market Positioning, Go-to-Market Roadmap, Strategy Validation, Investor Pitching, and Review.
            </p>

            {/* Signature Footer with Archival Crest Seal */}
            <div className="grid gap-8 border-t border-[#E4DDD0] pt-8 sm:grid-cols-3 text-left max-w-3xl mx-auto items-center">
              <div>
                <p className="font-serif text-2xl italic text-[#0A1628]">Founder of Eupnea</p>
                <div className="mt-1 border-t border-[#0A1628]/40 pt-1.5">
                  <p className="text-xs font-bold text-[#0A1628]">Founder of Eupnea</p>
                  <p className="text-[11px] text-[#4C5B70]">Accelerator Program Director, Eupnea Ltd</p>
                </div>
              </div>

              <div className="flex justify-center">
                <div className="flex size-20 flex-col items-center justify-center rounded-full border-2 border-[#B58E4C] bg-[#FDFCF9] p-1 text-center shadow-xs">
                  <div className="flex size-full flex-col items-center justify-center rounded-full border border-[#B58E4C]/60">
                    <span className="font-serif text-[10px] font-bold tracking-widest text-[#0A1628]">
                      EUPNEA
                    </span>
                    <span className="font-mono text-[8px] uppercase tracking-wider text-[#0D7A6F]">
                      London
                    </span>
                  </div>
                </div>
              </div>

              <div className="sm:text-right">
                <p className="font-mono text-sm font-bold text-[#0A1628]">
                  Start Date: {formatFullDate(participant.startDate)}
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
