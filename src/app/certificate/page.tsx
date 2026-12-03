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

      {/* Rendered Midnight Velvet & Burnished Gold Foil Certificate Artwork */}
      <section className="rounded-3xl border-2 border-[#D4AF6A]/65 bg-[#071121] p-3 sm:p-5 text-[#F2ECE1] shadow-2xl">
        <div className="rounded-2xl border border-[#D4AF6A]/45 bg-gradient-to-br from-[#0A172B] via-[#0F213B] to-[#081324] overflow-hidden">
          {/* Deep Obsidian Ribbon */}
          <div className="bg-[#050C18] border-b border-[#D4AF6A]/35 px-6 py-5 sm:px-10 flex flex-wrap items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-3">
              <img
                src="/media/eupnea-logo.png"
                alt="Eupnea"
                className="size-10 rounded-lg bg-[#EAE1CF] p-1 object-contain"
              />
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-widest text-amber-300 uppercase">
                  Eupnea · London Management Consulting &amp; Accelerator
                </p>
                <p className="font-serif text-sm italic text-slate-300">
                  Creating a brighter future for businesses
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold ${
                isEligible ? 'bg-[#0D7A6F] text-white' : 'bg-white/10 text-amber-200 border border-[#D4AF6A]/40'
              }`}
            >
              {isEligible ? 'VERIFIED COMPLETION' : 'FINAL PRESENTATION PENDING'}
            </span>
          </div>

          {/* Main Certificate Body */}
          <div className="px-6 py-10 sm:px-14 sm:py-14 text-center space-y-6">
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-amber-300/90">
                Official Recognition
              </p>
              <h2 className="font-serif text-3xl font-bold text-[#F5EFE4] sm:text-5xl">
                Certificate of Program Completion
              </h2>
            </div>

            <p className="text-sm text-slate-300">This certifies that</p>

            <div className="space-y-1">
              <p className="font-serif text-4xl font-bold text-sky-300 sm:text-5xl">
                {participant.name}
              </p>
              <p className="text-sm font-bold text-teal-300 sm:text-base">
                {participant.title} · {participant.company}
              </p>
            </div>

            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-200/90">
              has successfully completed the <strong className="text-white">8-Week Eupnea Accelerator Program</strong> ({participant.cohort}),
              having submitted their Final Presentation / Pitch and participated in the Final Day Panel Presentation
              across Discovery, Value Proposition, Market Positioning, Go-to-Market Roadmap, Strategy Validation, Investor Pitching, and Review.
            </p>

            {/* Signature Footer with Archival Crest Seal */}
            <div className="grid gap-8 border-t border-[#D4AF6A]/30 pt-8 sm:grid-cols-3 text-left max-w-3xl mx-auto items-center">
              <div>
                <p className="font-serif text-2xl italic text-[#F5EFE4]">Founder of Eupnea</p>
                <div className="mt-1 border-t border-[#D4AF6A]/45 pt-1.5">
                  <p className="text-xs font-bold text-amber-200">Founder of Eupnea</p>
                  <p className="text-[11px] text-slate-300">Accelerator Program Director, Eupnea Ltd</p>
                </div>
              </div>

              <div className="flex justify-center">
                <div className="flex size-20 flex-col items-center justify-center rounded-full border-2 border-[#D4AF6A] bg-[#060E1B] p-1 text-center shadow-lg">
                  <div className="flex size-full flex-col items-center justify-center rounded-full border border-[#D4AF6A]/65">
                    <span className="font-serif text-[10px] font-bold tracking-widest text-amber-200">
                      EUPNEA
                    </span>
                    <span className="font-mono text-[8px] uppercase tracking-wider text-teal-300">
                      London
                    </span>
                  </div>
                </div>
              </div>

              <div className="sm:text-right">
                <p className="font-mono text-sm font-bold text-[#F5EFE4]">
                  Start Date: {formatFullDate(participant.startDate)}
                </p>
                <div className="mt-1 border-t border-[#D4AF6A]/45 pt-1.5">
                  <p className="text-xs font-bold text-amber-200">
                    Certificate ID: EUP-{participant.id.toUpperCase()}
                  </p>
                  <p className="text-[11px] text-slate-300">London, United Kingdom</p>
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
