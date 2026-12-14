'use client'

import React, { useMemo, useState } from 'react'
import {
  Award,
  CalendarCheck2,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  Handshake,
  KeyRound,
  MessageSquare,
  Search,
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

function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Pending'
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }) + ' UTC'
  } catch {
    return iso
  }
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
  const [newStartDate, setNewStartDate] = useState('2026-12-14')
  const [newCode, setNewCode] = useState('')
  const [creating, setCreating] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [issuedInvite, setIssuedInvite] = useState<{
    id: string
    name: string
    email: string
    accessCode: string
  } | null>(null)

  // Search + Expanded details state (members show full details cleanly; user can collapse/expand any)
  const [searchQuery, setSearchQuery] = useState('')
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({})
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
          setCollapsedMap((prev) => ({ ...prev, [json.id as string]: false }))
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
    if (res.ok) await onRefresh()
  }

  const downloadMemberDossier = (member: AdminFounderOverview) => {
    const payload = {
      profile: member,
      weekRecords: allWeekRecords.filter((r) => r.participantId === member.id),
      bookings: allBookings.filter((b) => b.participantId === member.id),
      partnerSupportRequest: allPartnerRequests.find((r) => r.participantId === member.id) ?? null,
      partnerInterests: allPartnerInterests.filter((i) => i.participantId === member.id),
      finalSurvey: allFinalSurveys.find((s) => s.participantId === member.id) ?? null,
      directMessages: allDirectMessages.filter((m) => m.participantId === member.id),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `member-record-${member.company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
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

  const toggleAllExpanded = (expand: boolean) => {
    const next: Record<string, boolean> = {}
    filteredFounders.forEach((f) => {
      next[f.id] = !expand
    })
    setCollapsedMap(next)
  }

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
              Provisioning a startup account creates an isolated workspace displaying their startup name (replacing &ldquo;Participating Venture&rdquo;) with access strictly restricted to that startup and authorised Program Admins.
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

      {/* 2. Complete 360° Member Ledger (Detailed by Default) */}
      <section className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300">
              <Users className="size-3.5" />
              Complete Member Ledger
            </span>
            <h2 className="font-serif text-xl font-bold text-foreground">
              Detailed Member Status, Scores &amp; Records ({filteredFounders.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, venture, ID..."
                className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground"
              />
            </div>
            <button
              type="button"
              onClick={() => toggleAllExpanded(true)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary cursor-pointer"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={() => toggleAllExpanded(false)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary cursor-pointer"
            >
              Collapse All
            </button>
          </div>
        </div>

        {filteredFounders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
            No matching members found.
          </div>
        ) : (
          <div className="space-y-5">
            {filteredFounders.map((member) => {
              const memberRecords = allWeekRecords.filter((r) => r.participantId === member.id)
              const memberBookings = allBookings.filter((b) => b.participantId === member.id)
              const activeBookingsCount = memberBookings.filter(
                (b) => b.status !== 'Cancelled'
              ).length
              const memberDms = allDirectMessages
                .filter((m) => m.participantId === member.id)
                .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
              const memberSurvey = allFinalSurveys.find((s) => s.participantId === member.id) ?? null
              const memberSupportReq =
                allPartnerRequests.find((r) => r.participantId === member.id) ?? null
              const memberInterests = allPartnerInterests.filter(
                (i) => i.participantId === member.id
              )

              // Aggregate Metrics
              const downloadedWeeks = memberRecords.filter((r) => Boolean(r.ddCompletedAt)).length
              const totalCoreCompleted = member.weekSummaries.reduce(
                (sum, ws) => sum + ws.completedCoreCount,
                0
              )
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
                      (sum, fb) =>
                        sum + (fb.materialRating + fb.sessionRating + fb.clarityRating) / 3,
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

              // Default OPEN so every member detail & record is visible right away
              const isExpanded = !(collapsedMap[member.id] ?? false)

              return (
                <article
                  key={member.id}
                  className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-violet-500 to-emerald-500" />

                  {/* Member Header + Credentials & Controls */}
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
                          {member.name}
                        </h3>
                        <span className="rounded-full bg-sky-500/15 border border-sky-500/35 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                          {member.company} · {member.title}
                        </span>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                          {member.sector} · {member.stage}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>Email: <strong className="text-foreground">{member.email}</strong></span>
                        <span className="font-mono text-[11px] text-primary">ID: {member.id}</span>
                        <span>
                          Access Code:{' '}
                          <strong className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] text-amber-800 dark:text-amber-300">
                            {member.accessCode ?? 'Hidden'}
                          </strong>
                        </span>
                        <span className="font-mono text-[11px]">Week 1 Start: {member.startDate}</span>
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
                        onClick={() => downloadMemberDossier(member)}
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                      >
                        <Download className="size-3.5" />
                        Export JSON
                      </button>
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
                        onClick={() =>
                          setCollapsedMap((prev) => ({
                            ...prev,
                            [member.id]: isExpanded,
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                        {isExpanded ? 'Collapse' : 'Expand Details'}
                      </button>
                    </div>
                  </div>

                  {/* Top 6 Complete Score Cards */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 text-xs">
                    <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Core Progress</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-sky-700 dark:text-sky-300">
                        {member.overallPercent}%{' '}
                        <span className="text-[11px] font-normal">({totalCoreCompleted}/40 steps)</span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Files &amp; Packs</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-indigo-700 dark:text-indigo-300">
                        {totalSubmissions} files · {downloadedWeeks}/8 wk
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Live Attendance</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                        {workshopsAttended}/8 Fri · {mentoringAttended} Men
                      </p>
                    </div>

                    <div className="rounded-xl border border-violet-500/25 bg-violet-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Familiarity Avg</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-violet-700 dark:text-violet-300">
                        {avgFamScore ? `${avgFamScore} / 5.0` : 'No scores'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3">
                      <p className="text-[10.5px] font-semibold text-muted-foreground">Feedback Avg</p>
                      <p className="mt-1 font-mono text-base font-extrabold text-amber-800 dark:text-amber-300">
                        {avgFeedback ? `${avgFeedback} / 5.0` : 'No ratings'}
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

                  {isExpanded && (
                    <div className="border-t border-border pt-5 space-y-6">
                      {/* Section A: Complete Profile & Onboarding Audit Timestamps */}
                      <div className="rounded-2xl border border-border bg-background/50 p-4 space-y-3 text-xs">
                        <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300 flex items-center gap-1.5">
                          <FileText className="size-3.5" />
                          Profile, Onboarding &amp; Compliance Audit Log
                        </p>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                          <div className="rounded-xl border border-border/70 bg-card/70 p-2.5">
                            <p className="text-[10px] text-muted-foreground uppercase font-mono">Account Created</p>
                            <p className="font-semibold text-foreground mt-0.5">{fmtDateTime(member.createdAt)}</p>
                          </div>
                          <div className="rounded-xl border border-border/70 bg-card/70 p-2.5">
                            <p className="text-[10px] text-muted-foreground uppercase font-mono">T&amp;Cs PDF Downloaded</p>
                            <p className="font-semibold text-foreground mt-0.5">{fmtDateTime(member.termsDownloadedAt)}</p>
                          </div>
                          <div className="rounded-xl border border-border/70 bg-card/70 p-2.5">
                            <p className="text-[10px] text-muted-foreground uppercase font-mono">T&amp;Cs Accepted</p>
                            <p className="font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                              {fmtDateTime(member.termsAcceptedAt)}
                            </p>
                          </div>
                          <div className="rounded-xl border border-border/70 bg-card/70 p-2.5">
                            <p className="text-[10px] text-muted-foreground uppercase font-mono">Orientation Completed</p>
                            <p className="font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                              {fmtDateTime(member.orientationCompletedAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-muted-foreground pt-1">
                          <span>Cohort: <strong className="text-foreground">{member.cohort}</strong></span>
                          <span>Lead Advisor: <strong className="text-foreground">{member.leadAdvisor}</strong></span>
                          <span>Recommendations Published: <strong className="text-foreground">{recsPublished}/8</strong></span>
                          <span>Active Bookings: <strong className="text-foreground">{activeBookingsCount}</strong></span>
                          {member.bio && <span>Bio: <strong className="text-foreground">{member.bio}</strong></span>}
                        </div>
                      </div>

                      {/* Section B: Detailed Week-by-Week Score, Questionnaires, Files & Recommendations */}
                      <div className="space-y-3">
                        <h4 className="font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                          Detailed Week-by-Week Scores, Questionnaire Answers, Files &amp; Feedback (Week 1 – Week 8)
                        </h4>
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                          {weeksCatalog.map((wk) => {
                            const rec = memberRecords.find((r) => r.weekNumber === wk.weekNumber)
                            const prog = member.weekSummaries.find(
                              (w) => w.weekNumber === wk.weekNumber
                            )
                            const downloadedItems = wk.downloads.filter((d) =>
                              rec?.downloadedMaterialIds.includes(d.id)
                            )

                            return (
                              <div
                                key={`${member.id}-wk-${wk.weekNumber}`}
                                className="rounded-2xl border border-border bg-background/60 p-4 text-xs space-y-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                                  <div>
                                    <p className="font-serif text-base font-bold text-foreground">
                                      Week {wk.weekNumber}: {wk.title}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">{wk.consultingPillar}</p>
                                  </div>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                                      (prog?.percent ?? 0) === 100
                                        ? 'bg-emerald-500 text-white'
                                        : (prog?.percent ?? 0) > 0
                                          ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                                          : 'bg-muted text-muted-foreground'
                                    }`}
                                  >
                                    {prog?.percent ?? 0}% ({prog?.completedCoreCount ?? 0}/5 core)
                                  </span>
                                </div>

                                {/* Step Timestamps Grid */}
                                <div className="grid grid-cols-2 gap-2 text-[11px] bg-card/60 rounded-xl p-2.5 border border-border/60">
                                  <div>
                                    <span className="text-muted-foreground">Materials (DD): </span>
                                    <strong className="text-foreground">
                                      {rec?.ddCompletedAt ? fmtDateTime(rec.ddCompletedAt) : 'Not downloaded'}
                                    </strong>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Assignment (SA): </span>
                                    <strong className="text-foreground">
                                      {rec?.saSubmittedAt ? fmtDateTime(rec.saSubmittedAt) : 'Not submitted'}
                                    </strong>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Workshop (BW/W): </span>
                                    <strong className="text-foreground">
                                      {rec?.wAttended
                                        ? `Attended (${fmtDateTime(rec.wAttendedAt)})`
                                        : rec?.bwBookedAt
                                          ? `Booked (${fmtDateTime(rec.bwBookedAt)})`
                                          : 'Not booked'}
                                    </strong>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Mentoring (BM*/M*): </span>
                                    <strong className="text-foreground">
                                      {rec?.mAttended
                                        ? `Attended (${fmtDateTime(rec.mAttendedAt)})`
                                        : rec?.bmBookedAt
                                          ? `Booked (${fmtDateTime(rec.bmBookedAt)})`
                                          : 'Not opted in'}
                                    </strong>
                                  </div>
                                </div>

                                {/* Downloaded Packs List */}
                                {downloadedItems.length > 0 && (
                                  <div className="text-[11px]">
                                    <p className="font-semibold text-sky-700 dark:text-sky-300">
                                      Downloaded Files ({downloadedItems.length}):
                                    </p>
                                    <ul className="mt-0.5 space-y-0.5 text-muted-foreground">
                                      {downloadedItems.map((item) => (
                                        <li key={item.id}>• {item.title} ({item.fileType})</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                {/* Exact Familiarity Questionnaire Q&A Scores */}
                                {rec?.questionnaireResponse ? (
                                  <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-2.5 space-y-1.5 text-[11px]">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-violet-800 dark:text-violet-300">
                                        Questionnaire Answers (Avg {rec.questionnaireResponse.averageFamiliarity} / 5.0)
                                      </span>
                                      <span className="text-[10px] text-muted-foreground">
                                        {fmtDateTime(rec.questionnaireResponse.submittedAt)}
                                      </span>
                                    </div>
                                    <ul className="space-y-1">
                                      {wk.questionnaire.map((q) => {
                                        const ans = rec.questionnaireResponse?.answers[q.id]
                                        return (
                                          <li key={q.id} className="text-foreground">
                                            <span className="text-muted-foreground">{q.prompt}: </span>
                                            <strong>
                                              {ans !== undefined && ans !== ''
                                                ? q.type === 'familiarity'
                                                  ? `${ans}/5`
                                                  : String(ans)
                                                : '—'}
                                            </strong>
                                          </li>
                                        )
                                      })}
                                    </ul>
                                  </div>
                                ) : null}

                                {/* Exact Assignment Submissions */}
                                {rec?.submissions && rec.submissions.length > 0 && (
                                  <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-2.5 space-y-2 text-[11px]">
                                    <p className="font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1">
                                      <FileUp className="size-3.5" />
                                      Assignment Submissions ({rec.submissions.length})
                                    </p>
                                    {rec.submissions.map((sub) => (
                                      <div key={sub.id} className="rounded-lg bg-card/70 p-2 space-y-1 border border-border/50">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <strong className="text-foreground">{sub.title}</strong>
                                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                            {sub.status}
                                          </span>
                                        </div>
                                        <p className="text-[10px] text-muted-foreground">
                                          Submitted: {fmtDateTime(sub.submittedAt)}
                                          {sub.fileName ? ` · File: ${sub.fileName}` : ''}
                                          {sub.fileSize ? ` (${Math.max(1, Math.round(sub.fileSize / 1024))} KB)` : ''}
                                        </p>
                                        {sub.notes && (
                                          <p className="text-foreground">Notes: &ldquo;{sub.notes}&rdquo;</p>
                                        )}
                                        <div className="flex flex-wrap gap-3 pt-0.5">
                                          {sub.storedFileName && (
                                            <a
                                              href={`/viewer?kind=submission&file=${encodeURIComponent(sub.storedFileName)}&name=${encodeURIComponent(sub.fileName || sub.storedFileName)}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                                            >
                                              <ExternalLink className="size-3" />
                                              Open Uploaded File
                                            </a>
                                          )}
                                          {sub.presentationUrl && (
                                            <a
                                              href={sub.presentationUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1 font-bold text-sky-600 dark:text-sky-300 hover:underline"
                                            >
                                              <ExternalLink className="size-3" />
                                              Open Presentation Link
                                            </a>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Full Weekly Feedback Scores & Text */}
                                {rec?.feedback && (
                                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 space-y-1 text-[11px]">
                                    <div className="flex flex-wrap items-center justify-between gap-1">
                                      <span className="font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1">
                                        <Star className="size-3 fill-current" />
                                        Weekly Feedback: Material {rec.feedback.materialRating}/5 · Session {rec.feedback.sessionRating}/5 · Clarity {rec.feedback.clarityRating}/5
                                      </span>
                                      <span className="text-[10px] text-muted-foreground">
                                        {fmtDateTime(rec.feedback.submittedAt)}
                                      </span>
                                    </div>
                                    {rec.feedback.highlights && (
                                      <p className="text-foreground">
                                        <strong>Highlights:</strong> {rec.feedback.highlights}
                                      </p>
                                    )}
                                    {rec.feedback.improvements && (
                                      <p className="text-foreground">
                                        <strong>Improvements:</strong> {rec.feedback.improvements}
                                      </p>
                                    )}
                                  </div>
                                )}

                                {/* Full Consulting Recommendations */}
                                {rec?.recommendation && (
                                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 space-y-1.5 text-[11px]">
                                    <div className="flex flex-wrap items-center justify-between gap-1">
                                      <span className="font-bold text-emerald-700 dark:text-emerald-300">
                                        Consulting Recommendation · {rec.recommendation.advisorName}
                                      </span>
                                      <span className="text-[10px] text-muted-foreground">
                                        {fmtDateTime(rec.recommendation.publishedAt)}
                                      </span>
                                    </div>
                                    <p className="text-foreground">{rec.recommendation.summary}</p>
                                    {rec.recommendation.strengths.length > 0 && (
                                      <div>
                                        <p className="font-semibold text-emerald-700 dark:text-emerald-300">Strengths:</p>
                                        <ul className="text-muted-foreground">
                                          {rec.recommendation.strengths.map((s) => (
                                            <li key={s}>• {s}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                    {rec.recommendation.priorityActions.length > 0 && (
                                      <div>
                                        <p className="font-semibold text-primary">Priority Actions:</p>
                                        <ul className="text-muted-foreground">
                                          {rec.recommendation.priorityActions.map((a) => (
                                            <li key={a}>→ {a}</li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      {/* Section C: Complete Bookings, Partners, Final Survey & Direct Message History */}
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 text-xs">
                        {/* All Bookings (Active + Pending + Cancelled) */}
                        <div className="rounded-2xl border border-border bg-background/60 p-4 space-y-2.5">
                          <p className="font-mono text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                            <CalendarCheck2 className="size-4" />
                            Complete Session Bookings History ({memberBookings.length})
                          </p>
                          {memberBookings.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">No session bookings recorded.</p>
                          ) : (
                            <div className="space-y-2">
                              {memberBookings.map((b) => (
                                <div key={b.id} className="rounded-xl border border-border/70 bg-card/70 p-2.5 space-y-1 text-[11px]">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <strong className="text-foreground">{b.title}</strong>
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        b.status === 'Confirmed' || b.status === 'Attended'
                                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                          : b.status === 'PendingConfirmation'
                                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                      }`}
                                    >
                                      {b.status}
                                    </span>
                                  </div>
                                  <p className="text-muted-foreground">
                                    {formatShortDate(b.date)} · {b.timeLabel} · {b.bookingType.replace('_', ' ')} · Host: {b.hostName}
                                  </p>
                                  {b.topicNotes && <p className="text-foreground">Notes: {b.topicNotes}</p>}
                                  <p className="text-[10px] text-muted-foreground">Booked: {fmtDateTime(b.createdAt)}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Partner Support & Expressed Partner Interests */}
                        <div className="rounded-2xl border border-border bg-background/60 p-4 space-y-3">
                          <p className="font-mono text-[11px] font-bold uppercase text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                            <Handshake className="size-4" />
                            Partner Support Request &amp; Partner Interests
                          </p>
                          {memberSupportReq ? (
                            <div className="rounded-xl border border-border/70 bg-card/70 p-3 space-y-1 text-[11px]">
                              <p className="font-bold text-foreground">
                                Requested Areas: {memberSupportReq.supportAreas.join(', ') || 'Other specified only'}
                              </p>
                              {memberSupportReq.otherSpecify && (
                                <p className="text-foreground">Other (Specify): {memberSupportReq.otherSpecify}</p>
                              )}
                              {memberSupportReq.notes && (
                                <p className="text-muted-foreground">Context: {memberSupportReq.notes}</p>
                              )}
                              <p className="text-[10px] text-muted-foreground">
                                Submitted: {fmtDateTime(memberSupportReq.submittedAt)}
                              </p>
                            </div>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">No partner GTM support form submitted.</p>
                          )}

                          <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold text-foreground">
                              Expressed Partner Interests ({memberInterests.length}):
                            </p>
                            {memberInterests.length === 0 ? (
                              <p className="text-[11px] text-muted-foreground">None yet.</p>
                            ) : (
                              <div className="space-y-1.5">
                                {memberInterests.map((i) => (
                                  <div key={i.id} className="rounded-lg border border-border/60 bg-card/60 px-3 py-1.5 text-[11px] flex flex-wrap justify-between gap-2">
                                    <strong className="text-foreground">{i.partnerName}</strong>
                                    <span className="text-muted-foreground">{fmtDateTime(i.expressedAt)}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Complete Final Survey & Graduation Verification */}
                        <div className="rounded-2xl border border-border bg-background/60 p-4 space-y-2.5">
                          <p className="font-mono text-[11px] font-bold uppercase text-violet-600 dark:text-violet-300 flex items-center gap-1.5">
                            <ClipboardCheck className="size-4" />
                            Final Program Survey &amp; Graduation Record
                          </p>
                          <div className="flex flex-wrap gap-2 text-[11px]">
                            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${member.termsAcceptedAt ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-muted text-muted-foreground'}`}>
                              T&amp;Cs Accepted: {member.termsAcceptedAt ? 'Yes' : 'No'}
                            </span>
                            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${finalPitchDone ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-muted text-muted-foreground'}`}>
                              Final Pitch: {finalPitchDone ? 'Submitted' : 'Pending'}
                            </span>
                            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${finalPanelDone ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-muted text-muted-foreground'}`}>
                              Final Panel: {finalPanelDone ? 'Attended' : 'Pending'}
                            </span>
                            <span className={`rounded-full px-2.5 py-0.5 font-bold inline-flex items-center gap-1 ${certEligible ? 'bg-emerald-600 text-white' : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'}`}>
                              <Award className="size-3" />
                              {certEligible ? 'Certificate Eligible' : 'Certificate Locked'}
                            </span>
                          </div>

                          {memberSurvey ? (
                            <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 space-y-2 text-[11px]">
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 font-mono">
                                <span>Overall: <strong>{memberSurvey.overallRating}/5</strong></span>
                                <span>Materials: <strong>{memberSurvey.curriculumScore}/5</strong></span>
                                <span>Mentoring: <strong>{memberSurvey.mentoringScore}/5</strong></span>
                                <span>Workshops: <strong>{memberSurvey.workshopsScore}/5</strong></span>
                                <span>Platform: <strong>{memberSurvey.platformUsabilityScore}/5</strong></span>
                                <span>NPS: <strong>{memberSurvey.wouldRecommendNps}/10</strong></span>
                              </div>
                              <p className="text-foreground"><strong>Top Week:</strong> {memberSurvey.mostValuableWeek}</p>
                              {memberSurvey.keyMilestonesAchieved && (
                                <p className="text-foreground"><strong>Milestones:</strong> {memberSurvey.keyMilestonesAchieved}</p>
                              )}
                              {memberSurvey.additionalComments && (
                                <p className="text-foreground"><strong>Comments:</strong> {memberSurvey.additionalComments}</p>
                              )}
                              <p className="text-[10px] text-muted-foreground">
                                Testimonial Consent: {memberSurvey.testimonialConsent ? 'Yes' : 'No'} · Submitted {fmtDateTime(memberSurvey.submittedAt)}
                              </p>
                            </div>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">Final Program Survey not submitted yet.</p>
                          )}
                        </div>

                        {/* Complete Direct Message Conversation Thread */}
                        <div className="rounded-2xl border border-border bg-background/60 p-4 space-y-2.5">
                          <p className="font-mono text-[11px] font-bold uppercase text-sky-600 dark:text-sky-300 flex items-center gap-1.5">
                            <MessageSquare className="size-4" />
                            Private Direct Message Log ({memberDms.length})
                          </p>
                          {memberDms.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">No direct messages yet.</p>
                          ) : (
                            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                              {memberDms.map((dm) => (
                                <div
                                  key={dm.id}
                                  className={`rounded-xl border p-2.5 text-[11px] space-y-0.5 ${
                                    dm.senderRole === 'admin'
                                      ? 'border-sky-500/30 bg-sky-500/10'
                                      : 'border-border bg-card/70'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <strong className="text-foreground">{dm.senderName}</strong>
                                    <span className="text-[10px] text-muted-foreground">{fmtDateTime(dm.createdAt)}</span>
                                  </div>
                                  <p className="text-foreground leading-relaxed">{dm.body}</p>
                                </div>
                              ))}
                            </div>
                          )}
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
