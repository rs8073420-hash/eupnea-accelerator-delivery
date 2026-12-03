'use client'

import React, { useMemo, useState } from 'react'
import {
  Award,
  BookOpen,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Download,
  FileUp,
  Handshake,
  KeyRound,
  MessageSquare,
  Search,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import type { AdminFounderOverview } from './portal-context'
import type {
  DirectMessage,
  FinalSurveySubmission,
  ParticipantBooking,
  ParticipantWeekRecord,
  PartnerInterestExpression,
  PartnerSupportRequest,
  ProgramWeek,
} from '@/lib/types'
import { formatShortDate } from '@/lib/progress'

interface AdminMembersRecordsProps {
  founders: AdminFounderOverview[]
  weeksCatalog: ProgramWeek[]
  allWeekRecords: ParticipantWeekRecord[]
  allBookings: ParticipantBooking[]
  allDirectMessages: DirectMessage[]
  allFinalSurveys: FinalSurveySubmission[]
  allPartnerRequests: PartnerSupportRequest[]
  allPartnerInterests: PartnerInterestExpression[]
  onRefresh: () => Promise<void>
}

export function AdminMembersRecords({
  founders,
  weeksCatalog,
  allWeekRecords,
  allBookings,
  allDirectMessages,
  allFinalSurveys,
  allPartnerRequests,
  allPartnerInterests,
  onRefresh,
}: AdminMembersRecordsProps) {
  // Onboarding form state
  const [newName, setNewName] = useState('')
  const [newTitle, setNewTitle] = useState('Founder')
  const [newEmail, setNewEmail] = useState('')
  const [newCompany, setNewCompany] = useState('')
  const [newSector, setNewSector] = useState('')
  const [newStage, setNewStage] = useState('Growth')
  const [newStartDate, setNewStartDate] = useState('2026-11-30')
  const [newCode, setNewCode] = useState('')
  const [creating, setCreating] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [issuedInvite, setIssuedInvite] = useState<{
    id: string
    name: string
    email: string
    accessCode: string
  } | null>(null)

  // Directory search & expanded record tracking
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState('')

  const copyInvite = async (key: string, name: string, email: string, code: string) => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://eupnea-accelerator-delivery.onrender.com'
    const text = `Hi ${name},\n\nYour private Eupnea Accelerator Portal account is ready:\nPortal URL: ${origin}\nEmail: ${email}\nAccess Code: ${code}\n\nSign in with these details—only you can access your workspace.`
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(''), 2000)
    } catch {
      setCopiedKey('')
    }
  }

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    setStatusMsg('')
    setIssuedInvite(null)
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_participant',
          name: newName,
          title: newTitle,
          email: newEmail,
          company: newCompany,
          sector: newSector || 'Technology',
          stage: newStage || 'Growth',
          startDate: newStartDate,
          accessCode: newCode,
        }),
      })
      const json = (await res.json()) as {
        ok?: boolean
        id?: string
        email?: string
        accessCode?: string
        error?: string
      }
      if (!res.ok) {
        setStatusMsg(json.error || 'Could not create member account.')
      } else {
        setStatusMsg(`Member added: ${newName.trim()}`)
        if (json.id && json.accessCode) {
          setIssuedInvite({
            id: json.id,
            name: newName.trim(),
            email: json.email || newEmail.trim().toLowerCase(),
            accessCode: json.accessCode,
          })
          setExpandedId(json.id)
        }
        setNewName('')
        setNewEmail('')
        setNewCompany('')
        setNewSector('')
        setNewCode('')
        await onRefresh()
      }
    } finally {
      setCreating(false)
    }
  }

  const handleRegenerateCode = async (participantId: string) => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'regenerate_access_code', participantId }),
    })
    if (res.ok) await onRefresh()
  }

  const handleDeleteMember = async (participantId: string) => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_participant', participantId }),
    })
    if (res.ok) {
      if (expandedId === participantId) setExpandedId(null)
      await onRefresh()
    }
  }

  const filteredFounders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = q
      ? founders.filter((f) =>
          [f.name, f.email, f.company, f.sector, f.id, f.accessCode ?? '']
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
      : founders
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [founders, searchQuery])

  const summaryStats = useMemo(() => {
    const total = founders.length
    const termsSigned = founders.filter((f) => Boolean(f.termsAcceptedAt)).length
    const surveysDone = founders.filter((f) =>
      allFinalSurveys.some((s) => s.participantId === f.id)
    ).length
    const avgScore = total
      ? Math.round(founders.reduce((sum, f) => sum + f.overallPercent, 0) / total)
      : 0
    return { total, termsSigned, surveysDone, avgScore }
  }, [founders, allFinalSurveys])

  return (
    <div className="space-y-6">
      {/* 1. Dedicated Onboard New Member & Credential Issuer Section */}
      <section className="relative overflow-hidden rounded-3xl border border-sky-500/35 bg-card p-6 sm:p-7 shadow-sm space-y-5">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-indigo-500 via-violet-500 to-emerald-500" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
              <UserPlus className="size-3.5" />
              New Member Provisioning
            </span>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Add Member &amp; Issue Private User ID
            </h2>
            <p className="text-xs text-muted-foreground">
              Every member gets an isolated User ID &amp; Access Code. Track all scores, files &amp; records directly below.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
              {summaryStats.total} Members
            </span>
            <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
              Avg {summaryStats.avgScore}%
            </span>
            <span className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 font-mono text-xs font-bold text-violet-700 dark:text-violet-300">
              {summaryStats.termsSigned}/{summaryStats.total} T&amp;Cs
            </span>
            <span className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 font-mono text-xs font-bold text-amber-800 dark:text-amber-300">
              {summaryStats.surveysDone} Surveys
            </span>
          </div>
        </div>

        <form onSubmit={handleCreateMember} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-foreground">
              Member Full Name *
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Elena Vance"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-foreground">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="founder@startup.co.uk"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-foreground">
              Startup / Venture *
            </label>
            <input
              type="text"
              required
              value={newCompany}
              onChange={(e) => setNewCompany(e.target.value)}
              placeholder="Startup Name Ltd"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-foreground">
              Role / Title
            </label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Founder & CEO"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-foreground">
              Sector
            </label>
            <input
              type="text"
              value={newSector}
              onChange={(e) => setNewSector(e.target.value)}
              placeholder="B2B SaaS, FinTech..."
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-foreground">
              Stage
            </label>
            <select
              value={newStage}
              onChange={(e) => setNewStage(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground"
            >
              <option value="Pre-Seed">Pre-Seed</option>
              <option value="Seed">Seed</option>
              <option value="Growth">Growth</option>
              <option value="Series A">Series A</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-foreground">
              Week 1 Monday
            </label>
            <input
              type="date"
              value={newStartDate}
              onChange={(e) => setNewStartDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-foreground">
              Access Code
            </label>
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="Auto if blank"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-500 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              <UserPlus className="size-4" />
              {creating ? 'Creating Account...' : 'Create Member & Generate User ID'}
            </button>
            {statusMsg && (
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                {statusMsg}
              </span>
            )}
          </div>
        </form>

        {issuedInvite && (
          <div className="rounded-2xl border border-amber-500/45 bg-amber-500/12 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1 text-xs">
              <p className="font-bold text-foreground">
                Ready to Share Private Credentials — {issuedInvite.name}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground">
                User ID: <span className="text-foreground font-semibold">{issuedInvite.id}</span> ·
                Email: <span className="text-foreground font-semibold">{issuedInvite.email}</span> ·
                Code:{' '}
                <strong className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-800 dark:text-amber-300">
                  {issuedInvite.accessCode}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void copyInvite(
                  'issued-hero',
                  issuedInvite.name,
                  issuedInvite.email,
                  issuedInvite.accessCode
                )
              }
              className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {copiedKey === 'issued-hero' ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copiedKey === 'issued-hero' ? 'Invite Copied!' : 'Copy Login Invite'}
            </button>
          </div>
        )}
      </section>

      {/* 2. Complete Member Directory: Statuses, Scores & Full 360° Records */}
      <section className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300">
              <Users className="size-3.5" />
              Complete Member Ledger
            </span>
            <h2 className="font-serif text-xl font-bold text-foreground">
              All Members — Status, Scores &amp; Complete Records ({filteredFounders.length})
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, company, email, ID..."
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground"
            />
          </div>
        </div>

        {filteredFounders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
            No matching members found.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFounders.map((member) => {
              const memberRecords = allWeekRecords.filter((r) => r.participantId === member.id)
              const memberBookings = allBookings.filter(
                (b) => b.participantId === member.id && b.status !== 'Cancelled'
              )
              const memberDms = allDirectMessages.filter((m) => m.participantId === member.id)
              const memberSurvey = allFinalSurveys.find((s) => s.participantId === member.id) ?? null
              const memberSupportReq =
                allPartnerRequests.find((r) => r.participantId === member.id) ?? null
              const memberInterests = allPartnerInterests.filter(
                (i) => i.participantId === member.id
              )

              // Compute complete scores & records metrics
              const downloadedWeeks = memberRecords.filter((r) => Boolean(r.ddCompletedAt)).length
              const totalSubmissions = memberRecords.reduce(
                (sum, r) => sum + (r.submissions?.length ?? 0),
                0
              )
              const workshopsAttended = memberRecords.filter((r) => r.wAttended).length
              const mentoringAttended = memberRecords.filter((r) => r.mAttended).length
              const recsPublished = memberRecords.filter((r) => Boolean(r.recommendation)).length

              const famScores = memberRecords
                .map((r) => r.questionnaireResponse?.averageFamiliarity)
                .filter((v): v is number => typeof v === 'number' && v > 0)
              const avgFamScore = famScores.length
                ? (famScores.reduce((a, b) => a + b, 0) / famScores.length).toFixed(1)
                : null

              const fbEntries = memberRecords
                .map((r) => r.feedback)
                .filter((fb): fb is NonNullable<typeof fb> => Boolean(fb))
              const avgFeedback = fbEntries.length
                ? (
                    fbEntries.reduce(
                      (sum, fb) => sum + (fb.materialRating + fb.sessionRating + fb.clarityRating) / 3,
                      0
                    ) / fbEntries.length
                  ).toFixed(1)
                : null

              const week8Rec = memberRecords.find((r) => r.weekNumber === 8)
              const finalPitchDone = Boolean(
                week8Rec?.saSubmittedAt || (week8Rec?.submissions?.length ?? 0) > 0
              )
              const finalPanelDone = Boolean(week8Rec?.wAttended)
              const certEligible =
                finalPitchDone && finalPanelDone && Boolean(member.termsAcceptedAt)

              const isExpanded = expandedId === member.id

              return (
                <article
                  key={member.id}
                  className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-violet-500 to-emerald-500" />

                  {/* Member Header + Quick Credentials & Actions */}
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-xl font-bold text-foreground">
                          {member.name}
                        </h3>
                        <span className="rounded-full bg-sky-500/15 border border-sky-500/35 px-2.5 py-0.5 text-[10.5px] font-bold text-sky-700 dark:text-sky-300">
                          {member.company}
                        </span>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
                          {member.sector} · {member.stage}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>Email: <strong className="text-foreground">{member.email}</strong></span>
                        <span className="font-mono text-[11px] text-primary">ID: {member.id}</span>
                        <span className="font-mono text-[11px]">Start: {member.startDate}</span>
                        <span>
                          Code:{' '}
                          <strong className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] text-amber-800 dark:text-amber-300">
                            {member.accessCode ?? 'Hidden'}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {member.accessCode && (
                        <button
                          type="button"
                          onClick={() =>
                            void copyInvite(
                              `card-${member.id}`,
                              member.name,
                              member.email,
                              member.accessCode || ''
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                        >
                          {copiedKey === `card-${member.id}` ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                          {copiedKey === `card-${member.id}` ? 'Copied' : 'Copy Invite'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleRegenerateCode(member.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-amber-400 cursor-pointer"
                      >
                        <KeyRound className="size-3.5" />
                        Reset Code
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteMember(member.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : member.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                        {isExpanded ? 'Hide Details' : 'Full Score & Record'}
                      </button>
                    </div>
                  </div>

                  {/* All Scores & Onboarding KPI Grid */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 text-xs">
                    <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Core Progress</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-sky-700 dark:text-sky-300">
                        {member.overallPercent}%{' '}
                        <span className="text-[11px] font-normal">({member.completedWeeksCount}/8w)</span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Files &amp; Packs</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-indigo-700 dark:text-indigo-300">
                        {totalSubmissions} sub · {downloadedWeeks}/8 pk
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Sessions</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                        {workshopsAttended}W · {mentoringAttended}M
                      </p>
                    </div>

                    <div className="rounded-xl border border-violet-500/25 bg-violet-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Familiarity Avg</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-violet-700 dark:text-violet-300">
                        {avgFamScore ? `${avgFamScore} / 5.0` : '—'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Feedback Avg</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-amber-800 dark:text-amber-300">
                        {avgFeedback ? `${avgFeedback} / 5.0` : '—'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Survey &amp; Cert</p>
                      <p className="mt-1 font-mono text-xs font-extrabold text-rose-700 dark:text-rose-300">
                        {memberSurvey ? `NPS ${memberSurvey.wouldRecommendNps}/10` : 'Survey Pending'} ·{' '}
                        {certEligible ? 'Cert ✓' : 'Cert Lock'}
                      </p>
                    </div>
                  </div>

                  {/* Quick Compliance & Engagement Badges */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                        member.termsAcceptedAt
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      <CheckCircle2 className="size-3" />
                      T&amp;Cs: {member.termsAcceptedAt ? `Signed (${formatShortDate(member.termsAcceptedAt.slice(0, 10))})` : 'Pending'}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                        member.orientationCompletedAt
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <BookOpen className="size-3" />
                      Orientation: {member.orientationCompletedAt ? 'Complete' : 'Pending'}
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-semibold text-foreground">
                      <CalendarCheck2 className="size-3 text-sky-500" />
                      Bookings: {memberBookings.length}
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-semibold text-foreground">
                      <Sparkles className="size-3 text-rose-500" />
                      Recommendations: {recsPublished}/8
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-semibold text-foreground">
                      <MessageSquare className="size-3 text-indigo-500" />
                      DMs: {memberDms.length}
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-semibold text-foreground">
                      <Handshake className="size-3 text-amber-500" />
                      Partners: {memberInterests.length ? memberInterests.map((i) => i.partnerName).join(', ') : 'None'}
                    </span>
                  </div>

                  {/* Expanded Full 360° Drilldown (Week 1–8 Records, Submissions, Bookings, Survey & DMs) */}
                  {isExpanded && (
                    <div className="border-t border-border pt-4 space-y-5">
                      {/* Weekly 1–8 Complete Record Cards */}
                      <div className="space-y-2.5">
                        <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-primary">
                          Week-by-Week Score, Submissions &amp; Advisory Record (W1–W8)
                        </h4>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {weeksCatalog.map((wk) => {
                            const rec = memberRecords.find((r) => r.weekNumber === wk.weekNumber)
                            const prog = member.weekSummaries.find(
                              (w) => w.weekNumber === wk.weekNumber
                            )
                            return (
                              <div
                                key={`${member.id}-wk-${wk.weekNumber}`}
                                className="rounded-xl border border-border bg-background/60 p-3.5 text-xs space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-bold text-foreground">
                                    Week {wk.weekNumber}: {wk.title}
                                  </p>
                                  <span className="rounded-full bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                                    {prog?.percent ?? 0}%
                                  </span>
                                </div>

                                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-muted-foreground">
                                  <span>Pack: <strong className="text-foreground">{rec?.ddCompletedAt ? 'Downloaded ✓' : '—'}</strong></span>
                                  <span>Familiarity: <strong className="text-foreground">{rec?.questionnaireResponse ? `${rec.questionnaireResponse.averageFamiliarity}/5` : '—'}</strong></span>
                                  <span>Workshop: <strong className="text-foreground">{rec?.wAttended ? 'Attended ✓' : rec?.bwBookedAt ? 'Booked' : '—'}</strong></span>
                                  <span>Mentoring: <strong className="text-foreground">{rec?.mAttended ? 'Attended ✓' : rec?.bmBookedAt ? 'Booked' : '—'}</strong></span>
                                </div>

                                {rec?.submissions && rec.submissions.length > 0 && (
                                  <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2 space-y-1">
                                    <p className="font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                                      <FileUp className="size-3" />
                                      Submissions ({rec.submissions.length})
                                    </p>
                                    {rec.submissions.map((sub) => (
                                      <div key={sub.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                        <span className="font-semibold text-foreground truncate">{sub.title}</span>
                                        {sub.storedFileName && (
                                          <a
                                            href={`/api/downloads/submission/${sub.storedFileName}`}
                                            className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                                          >
                                            <Download className="size-3" />
                                            Download
                                          </a>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {rec?.feedback && (
                                  <p className="text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-1">
                                    <Star className="size-3 fill-current shrink-0" />
                                    Feedback: Mat {rec.feedback.materialRating}/5 · Ses {rec.feedback.sessionRating}/5 · Clarity {rec.feedback.clarityRating}/5
                                    {rec.feedback.highlights ? ` — "${rec.feedback.highlights}"` : ''}
                                  </p>
                                )}

                                {rec?.recommendation && (
                                  <p className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2 text-[11px] text-foreground">
                                    <strong className="text-emerald-700 dark:text-emerald-300">Recommendation: </strong>
                                    {rec.recommendation.summary}
                                  </p>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      {/* Bookings, Partner Requests, Final Survey & DM Summary */}
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
                        <div className="rounded-xl border border-border bg-background/60 p-3.5 space-y-2">
                          <p className="font-mono text-[10.5px] font-bold uppercase text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                            <CalendarCheck2 className="size-3.5" />
                            Session Bookings ({memberBookings.length})
                          </p>
                          {memberBookings.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">No active bookings yet.</p>
                          ) : (
                            <ul className="space-y-1 text-[11px]">
                              {memberBookings.map((b) => (
                                <li key={b.id} className="border-b border-border/50 pb-1 last:border-0">
                                  <span className="font-semibold text-foreground">{b.title}</span>
                                  <span className="block text-muted-foreground">
                                    {formatShortDate(b.date)} · {b.timeLabel} · {b.status}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="rounded-xl border border-border bg-background/60 p-3.5 space-y-2">
                          <p className="font-mono text-[10.5px] font-bold uppercase text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                            <Handshake className="size-3.5" />
                            Partner Support Request
                          </p>
                          {memberSupportReq ? (
                            <div className="space-y-1 text-[11px]">
                              <p className="font-semibold text-foreground">
                                {memberSupportReq.supportAreas.join(', ') || 'Custom only'}
                              </p>
                              {memberSupportReq.otherSpecify && (
                                <p className="text-muted-foreground">Other: {memberSupportReq.otherSpecify}</p>
                              )}
                              {memberSupportReq.notes && (
                                <p className="text-muted-foreground">Notes: {memberSupportReq.notes}</p>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">No partner request submitted.</p>
                          )}
                        </div>

                        <div className="rounded-xl border border-border bg-background/60 p-3.5 space-y-2">
                          <p className="font-mono text-[10.5px] font-bold uppercase text-violet-600 dark:text-violet-300 flex items-center gap-1.5">
                            <ClipboardCheck className="size-3.5" />
                            Final Survey &amp; Graduation
                          </p>
                          {memberSurvey ? (
                            <div className="space-y-1 text-[11px]">
                              <p className="font-semibold text-foreground">
                                Overall {memberSurvey.overallRating}/5 · NPS {memberSurvey.wouldRecommendNps}/10
                              </p>
                              <p className="text-muted-foreground">Top Week: {memberSurvey.mostValuableWeek}</p>
                              {memberSurvey.keyMilestonesAchieved && (
                                <p className="text-muted-foreground">Milestones: {memberSurvey.keyMilestonesAchieved}</p>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">Survey not submitted yet.</p>
                          )}
                          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground pt-1">
                            <Award className="size-3.5 text-amber-500" />
                            Final Pitch: {finalPitchDone ? '✓' : 'Pending'} · Final Panel: {finalPanelDone ? '✓' : 'Pending'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
