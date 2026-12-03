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
  Filter,
  MessageSquareHeart,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import { CoreProgressBar } from '@/components/core-progress-bar'
import {
  ActiveFiltersSummary,
  FilterField,
  FilterGroupCard,
  FilterSearchInput,
  FilterSelect,
  QueueTabsBar,
  type ActiveFilterChip,
  type QueueTabItem,
} from '@/components/filter-panel'
import {
  computeFounderMetrics,
  getNextPendingAction,
  isTilePendingByCode,
  matchesSearch,
  type TileFilterCode,
} from '@/lib/filters'
import { formatFullDate, formatShortDate } from '@/lib/progress'

type WeekQueueTab = 'all' | 'needs_action' | 'recommendations_ready' | 'opt_in_open' | 'complete'

function OverviewContent() {
  const { data, refresh } = usePortal()
  const [acceptingTerms, setAcceptingTerms] = useState(false)

  // Detailed multi-facet filters (Eupnea 3-Group + Queue Tabs standard)
  const [queueTab, setQueueTab] = useState<WeekQueueTab>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [pillarFilter, setPillarFilter] = useState('all')
  const [phaseFilter, setPhaseFilter] = useState<'all' | 'foundations' | 'scale'>('all')
  const [tilePendingFilter, setTilePendingFilter] = useState<TileFilterCode>('all')
  const [familiarityFilter, setFamiliarityFilter] = useState<
    'all' | 'low' | 'solid' | 'unanswered'
  >('all')
  const [minCompletion, setMinCompletion] = useState<number>(0)
  const [sortBy, setSortBy] = useState<
    'week_asc' | 'percent_asc' | 'percent_desc' | 'recs_first'
  >('week_asc')
  const [showDetailedFilters, setShowDetailedFilters] = useState(true)

  const weeksList = useMemo(() => data?.weeks ?? [], [data?.weeks])

  const pillars = useMemo(
    () => Array.from(new Set(weeksList.map((w) => w.consultingPillar))),
    [weeksList]
  )

  const metrics = useMemo(() => computeFounderMetrics(weeksList), [weeksList])
  const nextAction = useMemo(() => getNextPendingAction(weeksList), [weeksList])

  const queueCounts = useMemo(
    () => ({
      all: weeksList.length,
      needs_action: weeksList.filter((w) => w.progress.percent < 100).length,
      recommendations_ready: weeksList.filter((w) => Boolean(w.record?.recommendation)).length,
      opt_in_open: weeksList.filter((w) => isTilePendingByCode(w, 'OPT_IN')).length,
      complete: weeksList.filter((w) => w.progress.percent === 100).length,
    }),
    [weeksList]
  )

  const filteredWeeks = useMemo(() => {
    const matched = weeksList.filter((week) => {
      if (queueTab === 'needs_action' && week.progress.percent === 100) return false
      if (queueTab === 'recommendations_ready' && !week.record?.recommendation) return false
      if (queueTab === 'opt_in_open' && !isTilePendingByCode(week, 'OPT_IN')) return false
      if (queueTab === 'complete' && week.progress.percent < 100) return false

      if (pillarFilter !== 'all' && week.consultingPillar !== pillarFilter) return false
      if (phaseFilter === 'foundations' && week.weekNumber > 4) return false
      if (phaseFilter === 'scale' && week.weekNumber <= 4) return false

      if (tilePendingFilter !== 'all' && !isTilePendingByCode(week, tilePendingFilter)) {
        return false
      }

      const fam = week.record?.questionnaireResponse?.averageFamiliarity ?? null
      if (familiarityFilter === 'low' && (fam === null || fam >= 3.5)) return false
      if (familiarityFilter === 'solid' && (fam === null || fam < 3.5)) return false
      if (familiarityFilter === 'unanswered' && fam !== null) return false

      if (week.progress.percent < minCompletion) return false

      if (searchQuery.trim()) {
        const hit = matchesSearch(searchQuery, [
          `Week ${week.weekNumber}`,
          week.title,
          week.consultingPillar,
          week.briefDescription,
          week.learningOutcomes.join(' '),
          week.assignment.title,
          week.assignment.brief,
          week.downloads.map((d) => `${d.title} ${d.description}`).join(' '),
          week.workshop.title,
        ])
        if (!hit) return false
      }
      return true
    })

    return [...matched].sort((a, b) => {
      if (sortBy === 'percent_asc') return a.progress.percent - b.progress.percent || a.weekNumber - b.weekNumber
      if (sortBy === 'percent_desc') return b.progress.percent - a.progress.percent || a.weekNumber - b.weekNumber
      if (sortBy === 'recs_first') {
        const ra = a.record?.recommendation ? 1 : 0
        const rb = b.record?.recommendation ? 1 : 0
        return rb - ra || a.weekNumber - b.weekNumber
      }
      return a.weekNumber - b.weekNumber
    })
  }, [
    weeksList,
    queueTab,
    pillarFilter,
    phaseFilter,
    tilePendingFilter,
    familiarityFilter,
    minCompletion,
    searchQuery,
    sortBy,
  ])

  const resetAllFilters = () => {
    setQueueTab('all')
    setSearchQuery('')
    setPillarFilter('all')
    setPhaseFilter('all')
    setTilePendingFilter('all')
    setFamiliarityFilter('all')
    setMinCompletion(0)
    setSortBy('week_asc')
  }

  const activeChips: ActiveFilterChip[] = []
  if (queueTab !== 'all') {
    const labelMap: Record<Exclude<WeekQueueTab, 'all'>, string> = {
      needs_action: 'Needs Action',
      recommendations_ready: '1R Recommendations Ready',
      opt_in_open: 'Opt-In BM*/M* Open',
      complete: '100% Complete',
    }
    activeChips.push({
      key: 'queueTab',
      label: `View: ${labelMap[queueTab]}`,
      onClear: () => setQueueTab('all'),
    })
  }
  if (searchQuery.trim()) {
    activeChips.push({
      key: 'search',
      label: `Search: "${searchQuery.trim()}"`,
      onClear: () => setSearchQuery(''),
    })
  }
  if (pillarFilter !== 'all') {
    activeChips.push({
      key: 'pillar',
      label: `Pillar: ${pillarFilter}`,
      onClear: () => setPillarFilter('all'),
    })
  }
  if (phaseFilter !== 'all') {
    activeChips.push({
      key: 'phase',
      label: phaseFilter === 'foundations' ? 'Weeks 1–4 Foundations' : 'Weeks 5–8 Scale',
      onClear: () => setPhaseFilter('all'),
    })
  }
  if (tilePendingFilter !== 'all') {
    activeChips.push({
      key: 'tile',
      label: `Pending Tile: ${tilePendingFilter}`,
      onClear: () => setTilePendingFilter('all'),
    })
  }
  if (familiarityFilter !== 'all') {
    activeChips.push({
      key: 'fam',
      label: `Familiarity: ${familiarityFilter}`,
      onClear: () => setFamiliarityFilter('all'),
    })
  }
  if (minCompletion > 0) {
    activeChips.push({
      key: 'minPct',
      label: `Min Completion: ≥ ${minCompletion}%`,
      onClear: () => setMinCompletion(0),
    })
  }
  if (sortBy !== 'week_asc') {
    activeChips.push({
      key: 'sort',
      label: `Sort: ${sortBy}`,
      onClear: () => setSortBy('week_asc'),
    })
  }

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
                ? 'You are viewing the Eupnea Accelerator Delivery Platform as Program Team. Switch to the Sree & Team Operations Console anytime to manage founders, curriculum materials, attendance, and consulting recommendations.'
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
              Review IP ownership protections, cohort confidentiality, session booking etiquette, and Eupnea’s UN Global Compact commitment.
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
              Understand how each week flows from Monday materials through Friday workshops and Tuesday consulting recommendations, plus meet Panagiotis, Sree, and ecosystem partners.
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

      {/* Program Weeks 1 to 8 + Detailed Multi-Facet Explorer */}
      <section className="space-y-4">
        {/* Program Readiness KPI Strip & Next Best Action */}
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                8-Week Accelerator Curriculum &amp; Filter Engine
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
                  NEXT {nextAction.weekNumber}
                  {nextAction.tileCode}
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
                Materials (DD)
              </p>
              <p className="font-serif text-lg font-bold text-foreground">
                {metrics.materialsDownloaded} / 8
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Submitted (SA)
              </p>
              <p className="font-serif text-lg font-bold text-foreground">
                {metrics.assignmentsSubmitted} / 8
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Workshops (W)
              </p>
              <p className="font-serif text-lg font-bold text-foreground">
                {metrics.workshopsAttended} / 8
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Advice (R)
              </p>
              <p className="font-serif text-lg font-bold text-teal">
                {metrics.recommendationsReady} / 8
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-surface-stone/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Opt-In (BM*/M*)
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

          {/* Queue Tabs + Toggle Button */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <QueueTabsBar<WeekQueueTab>
              active={queueTab}
              onChange={setQueueTab}
              tabs={
                [
                  { id: 'all', label: 'All Weeks', count: queueCounts.all, tone: 'cerulean' },
                  { id: 'needs_action', label: 'Needs Action', count: queueCounts.needs_action, tone: 'amber' },
                  { id: 'recommendations_ready', label: '1R Recommendations', count: queueCounts.recommendations_ready, tone: 'teal' },
                  { id: 'opt_in_open', label: 'Opt-In BM*/M* Open', count: queueCounts.opt_in_open, tone: 'neutral' },
                  { id: 'complete', label: '100% Complete', count: queueCounts.complete, tone: 'teal' },
                ] as QueueTabItem<WeekQueueTab>[]
              }
            />

            <button
              type="button"
              onClick={() => setShowDetailedFilters((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary transition cursor-pointer"
            >
              <Filter className="size-3.5 text-primary" />
              {showDetailedFilters ? 'Hide Detailed Filters' : 'Show Detailed Filters'}
            </button>
          </div>

          {/* 3-Group Detailed Filter Console */}
          {showDetailedFilters && (
            <div className="grid grid-cols-1 gap-3 pt-1 lg:grid-cols-3">
              <FilterGroupCard
                stepLabel="1. Curriculum"
                title="Topic & Phase"
                subtitle="Search & Pillar"
                accent="cerulean"
              >
                <FilterField label="Keyword Search (Title, Brief, Outcomes, Materials)">
                  <FilterSearchInput
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="e.g. Value Proposition, pricing, cashflow, CRM..."
                  />
                </FilterField>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <FilterField label="Consulting Pillar">
                    <FilterSelect
                      value={pillarFilter}
                      onChange={setPillarFilter}
                      options={[
                        { value: 'all', label: 'All 8 Consulting Pillars' },
                        ...pillars.map((p) => ({ value: p, label: p })),
                      ]}
                    />
                  </FilterField>
                  <FilterField label="Program Phase">
                    <FilterSelect
                      value={phaseFilter}
                      onChange={(v) => setPhaseFilter(v as 'all' | 'foundations' | 'scale')}
                      options={[
                        { value: 'all', label: 'Weeks 1–8 (Full Program)' },
                        { value: 'foundations', label: 'Weeks 1–4 (Foundations)' },
                        { value: 'scale', label: 'Weeks 5–8 (Commercial Scale)' },
                      ]}
                    />
                  </FilterField>
                </div>
              </FilterGroupCard>

              <FilterGroupCard
                stepLabel="2. Progress Tiles"
                title="Core & Opt-In Action"
                subtitle="13-Tile Filter"
                accent="teal"
              >
                <FilterField label="Pending Core / Opt-In Activity">
                  <FilterSelect
                    value={tilePendingFilter}
                    onChange={(v) => setTilePendingFilter(v as TileFilterCode)}
                    options={[
                      { value: 'all', label: 'Any Tile State (All Weeks)' },
                      { value: 'DD', label: 'DD · Program Material Not Downloaded' },
                      { value: 'SA', label: 'SA · Weekly Assignment Pending' },
                      { value: 'BW', label: 'BW · Workshop Booking Pending' },
                      { value: 'W', label: 'W · Friday Workshop Pending' },
                      { value: 'R', label: 'R · Awaiting Consulting Recommendations' },
                      { value: 'OPT_IN', label: 'BM* / M* · Opt-In Mentoring Open' },
                    ]}
                  />
                </FilterField>
                <FilterField label="Familiarity Questionnaire Calibration">
                  <FilterSelect
                    value={familiarityFilter}
                    onChange={(v) =>
                      setFamiliarityFilter(v as 'all' | 'low' | 'solid' | 'unanswered')
                    }
                    options={[
                      { value: 'all', label: 'Any Familiarity Score' },
                      { value: 'low', label: 'Needs Depth (< 3.5 / 5 Score)' },
                      { value: 'solid', label: 'Solid Confidence (3.5+ / 5)' },
                      { value: 'unanswered', label: 'Questionnaire Not Submitted' },
                    ]}
                  />
                </FilterField>
              </FilterGroupCard>

              <FilterGroupCard
                stepLabel="3. Thresholds"
                title="Readiness & Order"
                subtitle="Score Slider & Sort"
                accent="ink"
              >
                <FilterField label={`Minimum Core Completion: ${minCompletion}%`}>
                  <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-1.5">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={20}
                      value={minCompletion}
                      onChange={(e) => setMinCompletion(Number(e.target.value))}
                      aria-label="Minimum core completion percentage"
                      className="w-full accent-[#0166A8] cursor-pointer"
                    />
                    <span className="w-10 shrink-0 text-right font-mono text-xs font-bold text-primary">
                      {minCompletion}%
                    </span>
                  </div>
                </FilterField>
                <FilterField label="Sort Weeks By">
                  <FilterSelect
                    value={sortBy}
                    onChange={(v) =>
                      setSortBy(
                        v as 'week_asc' | 'percent_asc' | 'percent_desc' | 'recs_first'
                      )
                    }
                    options={[
                      { value: 'week_asc', label: 'Curriculum Order (Week 1 → 8)' },
                      { value: 'percent_asc', label: 'Lowest % First (Priority Action)' },
                      { value: 'percent_desc', label: 'Highest % First (Completed)' },
                      { value: 'recs_first', label: 'Recommendations Ready First' },
                    ]}
                  />
                </FilterField>
              </FilterGroupCard>
            </div>
          )}

          <ActiveFiltersSummary
            matchedCount={filteredWeeks.length}
            totalCount={weeksList.length}
            entityLabel="Program Weeks"
            chips={activeChips}
            onResetAll={resetAllFilters}
            rightExtra={
              <span className="text-[11px] text-muted-foreground">
                Click any week or individual tile (`1D`–`1R`) to inspect &amp; complete.
              </span>
            }
          />
        </div>

        <div className="space-y-4">
          {filteredWeeks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center space-y-3">
              <p className="font-serif text-lg font-bold text-foreground">
                No program weeks match your active filters
              </p>
              <p className="mx-auto max-w-md text-xs text-muted-foreground">
                Clear one or more constraints (for example minimum completion slider, pending tile filter, or search text) to view matching weeks.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                Reset All Filters
              </button>
            </div>
          ) : (
            filteredWeeks.map((week) => (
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
            ))
          )}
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
                  Interact with Team, Speakers, Partners &amp; Peers
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Direct message Sree &amp; Panagiotis, ask questions to guest speakers, book Microsoft / Adobe / HubSpot / Celonis / Informatica clinics, and collaborate with cohort peers.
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
                  Track your graduation status across Weeks 1–8 and download your personalised Eupnea Accelerator Certificate signed by Panagiotis Dimitrelis.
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
