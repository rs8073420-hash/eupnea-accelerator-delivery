'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Award, CheckCircle2, ClipboardCheck, Lock, Star } from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import { formatFullDate, formatShortDate } from '@/lib/progress'

function SurveyContent() {
  const { data, refresh } = usePortal()

  const [overallRating, setOverallRating] = useState(5)
  const [curriculumScore, setCurriculumScore] = useState(5)
  const [mentoringScore, setMentoringScore] = useState(5)
  const [workshopsScore, setWorkshopsScore] = useState(5)
  const [platformUsabilityScore, setPlatformUsabilityScore] = useState(5)
  const [mostValuableWeek, setMostValuableWeek] = useState('Week 1: Discovery & Diagnostics')
  const [keyMilestonesAchieved, setKeyMilestonesAchieved] = useState('')
  const [wouldRecommendNps, setWouldRecommendNps] = useState(9)
  const [testimonialConsent, setTestimonialConsent] = useState(true)
  const [additionalComments, setAdditionalComments] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedBanner, setSavedBanner] = useState(false)

  useEffect(() => {
    const existing = data?.finalSurvey
    if (!existing) return
    setOverallRating(existing.overallRating)
    setCurriculumScore(existing.curriculumScore)
    setMentoringScore(existing.mentoringScore)
    setWorkshopsScore(existing.workshopsScore)
    setPlatformUsabilityScore(existing.platformUsabilityScore)
    setMostValuableWeek(existing.mostValuableWeek)
    setKeyMilestonesAchieved(existing.keyMilestonesAchieved)
    setWouldRecommendNps(existing.wouldRecommendNps)
    setTestimonialConsent(existing.testimonialConsent)
    setAdditionalComments(existing.additionalComments)
  }, [data?.finalSurvey])

  if (!data) return null

  const canOpenWeek8 = data.isWeek8Unlocked || data.participant.role === 'admin'
  const week8Start = data.weeks.find((w) => w.weekNumber === 8)?.weekStartDate
  const surveyCfg = data.settings.surveyConfig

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
            Final Program Survey
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {week8Start
              ? `Unlocks automatically in Week 8 on Monday ${formatFullDate(week8Start)}. Provided by our Accelerator Program Manager (Sree).`
              : 'Unlocks in Week 8 ahead of program graduation.'}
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSavedBanner(false)
    try {
      const res = await fetch('/api/survey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          overallRating,
          curriculumScore,
          mentoringScore,
          workshopsScore,
          platformUsabilityScore,
          mostValuableWeek,
          keyMilestonesAchieved,
          wouldRecommendNps,
          testimonialConsent,
          additionalComments,
        }),
      })
      if (res.ok) {
        setSavedBanner(true)
        await refresh()
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-7 max-w-4xl">
      <section className="relative overflow-hidden rounded-3xl border border-violet-500/30 bg-card p-6 sm:p-8 shadow-xs">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-300">
              <ClipboardCheck className="size-4" />
              End-of-Cohort Evaluation
            </span>
            <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
              {surveyCfg?.title || 'Final Program Survey'}
            </h1>
            <p className="text-sm text-muted-foreground max-w-xl">
              {surveyCfg?.intro || 'Rate your cohort experience ahead of graduation and Certificate issue.'}
            </p>
          </div>

          {data.finalSurvey && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal/15 px-3.5 py-1.5 text-xs font-bold text-teal">
              <CheckCircle2 className="size-4" />
              Submitted {formatShortDate(data.finalSurvey.submittedAt.slice(0, 10))}
            </span>
          )}
        </div>
      </section>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6 shadow-xs">
        {/* Core Ratings */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: 'Overall Accelerator Experience', val: overallRating, set: setOverallRating },
            { label: 'Weekly Materials & Assignments', val: curriculumScore, set: setCurriculumScore },
            { label: '1-to-1 Mentoring & Advisory', val: mentoringScore, set: setMentoringScore },
            { label: 'Friday Cohort Workshops', val: workshopsScore, set: setWorkshopsScore },
            { label: 'Delivery Platform Usability', val: platformUsabilityScore, set: setPlatformUsabilityScore },
          ].map((metric) => (
            <div key={metric.label} className="min-w-0 rounded-xl border border-border bg-background/60 p-4 space-y-2">
              <p className="text-xs font-bold text-foreground">{metric.label}</p>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => metric.set(num)}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-bold cursor-pointer ${
                      metric.val >= num
                        ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'border-border bg-card text-muted-foreground'
                    }`}
                  >
                    <Star className="size-3 fill-current" />
                    {num}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* NPS 0-10 */}
          <div className="rounded-xl border border-border bg-background/60 p-4 space-y-2">
            <p className="text-xs font-bold text-foreground">Recommend Eupnea (0–10)</p>
            <div className="grid grid-cols-5 gap-1.5">
              {[6, 7, 8, 9, 10].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setWouldRecommendNps(n)}
                  className={`rounded-lg border py-1.5 text-center font-mono text-xs font-bold cursor-pointer ${
                    wouldRecommendNps === n
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Most Valuable Week */}
        <div>
          <label className="block text-xs font-bold text-foreground mb-1.5">
            Which Program Week created the biggest breakthrough for your venture?
          </label>
          <select
            value={mostValuableWeek}
            onChange={(e) => setMostValuableWeek(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            {data.weeks.map((w) => {
              const label = `Week ${w.weekNumber}: ${w.title}`
              return (
                <option key={w.weekNumber} value={label}>
                  {label}
                </option>
              )
            })}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-foreground mb-1.5">
            {surveyCfg?.customQuestionLabel ||
              'Key Commercial, Product, or Fundraising Milestones Achieved During the Cohort'}
          </label>
          <textarea
            rows={3}
            value={keyMilestonesAchieved}
            onChange={(e) => setKeyMilestonesAchieved(e.target.value)}
            placeholder="e.g., Sharpened enterprise ICP, closed 2 design partners, refined seed deck..."
            className="w-full rounded-xl border border-border bg-background p-3.5 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-foreground mb-1.5">
            Additional Reflections or Suggestions for our Accelerator Program Manager &amp; Delivery Team
          </label>
          <textarea
            rows={3}
            value={additionalComments}
            onChange={(e) => setAdditionalComments(e.target.value)}
            placeholder="What should we keep, expand, or adjust for incoming founders?"
            className="w-full rounded-xl border border-border bg-background p-3.5 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <label className="flex items-center gap-2.5 text-xs text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={testimonialConsent}
            onChange={(e) => setTestimonialConsent(e.target.checked)}
          />
          <span>
            Eupnea may quote my feedback (with attribution to {data.participant.name}, {data.participant.company}) in future cohort materials.
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            <ClipboardCheck className="size-4" />
            {saving ? 'Submitting...' : data.finalSurvey ? 'Update Final Program Survey' : 'Submit Final Program Survey'}
          </button>

          {savedBanner && (
            <span className="text-xs font-bold text-teal">
              Survey recorded! You can now preview your Certificate.
            </span>
          )}

          <Link
            href="/certificate"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            <Award className="size-4" />
            Go to Completion &amp; Certificate →
          </Link>
        </div>
      </form>
    </div>
  )
}

export default function SurveyPage() {
  return (
    <PortalShell>
      <SurveyContent />
    </PortalShell>
  )
}
