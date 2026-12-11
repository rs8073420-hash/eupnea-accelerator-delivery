'use client'

import React, { useEffect, useState } from 'react'
import { CalendarDays, ClipboardCheck, Handshake, Plus, Trash2 } from 'lucide-react'
import type { AdminFounderOverview } from './portal-context'
import type { ProgramPartner, SurveyConfig } from '@/lib/types'
import { buildHolidayAwareSchedule } from '@/lib/progress'

interface AdminProgramControlsProps {
  founders: AdminFounderOverview[]
  partners: ProgramPartner[]
  surveyConfig?: SurveyConfig
  onRefresh: () => Promise<void>
}

export function AdminProgramControls({
  founders,
  partners,
  surveyConfig,
  onRefresh,
}: AdminProgramControlsProps) {
  // 1. Dynamic Partner Creator + Schedule Manager
  const [pName, setPName] = useState('')
  const [pCategory, setPCategory] = useState('')
  const [pPerks, setPPerks] = useState('')
  const [pLead, setPLead] = useState('')
  const [pDesc, setPDesc] = useState('')
  const [pTarget, setPTarget] = useState('all')
  const [pScheduled, setPScheduled] = useState(false)
  const [pHours, setPHours] = useState('')
  const [pLogoUrl, setPLogoUrl] = useState('')
  const [partnerBusy, setPartnerBusy] = useState(false)
  const [partnerMsg, setPartnerMsg] = useState('')
  const [hoursDrafts, setHoursDrafts] = useState<Record<string, string>>({})

  // 2. Participant Schedule & Holiday Duration Confirmation (8, 9, or 10 weeks)
  const [schedFounderId, setSchedFounderId] = useState(founders[0]?.id ?? '')
  const [schedStart, setSchedStart] = useState(founders[0]?.startDate ?? '2026-12-14')
  const [schedWeeksCount, setSchedWeeksCount] = useState(founders[0]?.programWeeksCount ?? 9)
  const [holidayWkNum, setHolidayWkNum] = useState(2)
  const [w3WorkshopDate, setW3WorkshopDate] = useState('2026-12-30')
  const [schedMsg, setSchedMsg] = useState('')

  // 3. Final Program Survey Config (Sree)
  const [surveyTitle, setSurveyTitle] = useState(surveyConfig?.title || 'Final Program Survey')
  const [surveyIntro, setSurveyIntro] = useState(
    surveyConfig?.intro ||
      'Prepared by Accelerator Program Manager (Sree). Complete in Week 8 to unlock your Final Certificate.'
  )
  const [surveyPrompt, setSurveyPrompt] = useState(
    surveyConfig?.customQuestionLabel ||
      'Key commercial, product, or fundraising milestones achieved during the cohort'
  )
  const [surveyMsg, setSurveyMsg] = useState('')

  useEffect(() => {
    const f = founders.find((x) => x.id === schedFounderId) ?? founders[0]
    if (!f) return
    if (!schedFounderId) setSchedFounderId(f.id)
    setSchedStart(f.startDate)
    const computedPlan = buildHolidayAwareSchedule(f.startDate)
    setSchedWeeksCount(f.programWeeksCount ?? computedPlan.programWeeksCount)
    const shiftedEntry = Object.entries(f.customWeekSchedules || computedPlan.schedules).find(
      ([, v]) => new Date(`${v.workshopDate}T12:00:00Z`).getUTCDay() === 3
    )
    if (shiftedEntry) {
      setHolidayWkNum(Number(shiftedEntry[0]))
      setW3WorkshopDate(shiftedEntry[1].workshopDate)
    }
  }, [schedFounderId, founders])

  useEffect(() => {
    const map: Record<string, string> = {}
    partners.forEach((p) => {
      map[p.id] = p.officeHours || ''
    })
    setHoursDrafts(map)
  }, [partners])

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault()
    setPartnerBusy(true)
    setPartnerMsg('')
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_partner',
          name: pName,
          category: pCategory,
          perks: pPerks,
          contactLead: pLead,
          description: pDesc,
          participantId: pTarget,
          isScheduled: pScheduled,
          officeHours: pHours,
          logoUrl: pLogoUrl,
        }),
      })
      if (res.ok) {
        setPartnerMsg(`Added Partner: ${pName}`)
        setPName('')
        setPCategory('')
        setPPerks('')
        setPLead('')
        setPDesc('')
        setPHours('')
        setPLogoUrl('')
        await onRefresh()
      }
    } finally {
      setPartnerBusy(false)
    }
  }

  const handleTogglePartnerSchedule = async (partnerId: string, nextScheduled: boolean) => {
    const hours = (hoursDrafts[partnerId] || '').trim()
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'toggle_partner_schedule',
        partnerId,
        isScheduled: nextScheduled,
        officeHours: hours,
      }),
    })
    await onRefresh()
  }

  const handleDeletePartner = async (partnerId: string) => {
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_partner', partnerId }),
    })
    await onRefresh()
  }

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!schedFounderId) return
    setSchedMsg('')
    const plan = buildHolidayAwareSchedule(schedStart)
    const autoShiftedWk =
      Number(
        Object.entries(plan.schedules).find(
          ([, v]) => new Date(`${v.workshopDate}T12:00:00Z`).getUTCDay() === 3
        )?.[0]
      ) || holidayWkNum
    const mergedSchedules = {
      ...plan.schedules,
      ...(w3WorkshopDate && plan.schedules[autoShiftedWk]
        ? {
            [autoShiftedWk]: {
              ...plan.schedules[autoShiftedWk],
              workshopDate: w3WorkshopDate,
            },
          }
        : {}),
    }
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_participant_schedule',
        participantId: schedFounderId,
        startDate: schedStart,
        programWeeksCount: Number(schedWeeksCount),
        customWeekSchedules: mergedSchedules,
      }),
    })
    if (res.ok) {
      setSchedMsg('Confirmed participant program schedule updated.')
      await onRefresh()
    }
  }

  const handleSaveSurveyConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    setSurveyMsg('')
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_survey_config',
        title: surveyTitle,
        intro: surveyIntro,
        customQuestionLabel: surveyPrompt,
      }),
    })
    if (res.ok) {
      setSurveyMsg('Final Program Survey saved (Unlocks in Week 8).')
      await onRefresh()
    }
  }

  return (
    <div className="space-y-6 mt-6">
      {/* Dynamic Program Partners Manager */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleAddPartner}
          className="rounded-2xl border border-border bg-card p-6 space-y-3 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
              <Handshake className="size-4 text-primary" />
              Add Program Partner
            </h2>
            <span className="rounded-full bg-surface-mist px-2.5 py-0.5 font-mono text-[10px] font-bold text-primary">
              Dynamic UI Sync
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            New partners appear automatically in Orientation &amp; Partners for all founders or a selected participant.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Partner Name (e.g. Stripe)"
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
            />
            <select
              value={pTarget}
              onChange={(e) => setPTarget(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
            >
              <option value="all">All Cohort Participants</option>
              {founders.map((f) => (
                <option key={f.id} value={f.id}>
                  Only: {f.name} ({f.company})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              required
              value={pLead}
              onChange={(e) => setPLead(e.target.value)}
              placeholder="Desk Label (e.g. Partner Startup Desk)"
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={pCategory}
              onChange={(e) => setPCategory(e.target.value)}
              placeholder="Category (e.g. Payments & Billing)"
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
            />
          </div>

          <input
            type="text"
            value={pPerks}
            onChange={(e) => setPPerks(e.target.value)}
            placeholder="Founder Perks / Focus..."
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 items-center">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={pScheduled}
                onChange={(e) => setPScheduled(e.target.checked)}
              />
              <span>Mark as Scheduled</span>
            </label>
            <input
              type="text"
              value={pHours}
              onChange={(e) => setPHours(e.target.value)}
              disabled={!pScheduled}
              placeholder="Exact Time (e.g. Wed · 14:00 GMT)"
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs disabled:opacity-50"
            />
          </div>

          <input
            type="text"
            value={pLogoUrl}
            onChange={(e) => setPLogoUrl(e.target.value)}
            placeholder="Optional Logo URL (/media/partners/...)"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
          />

          <textarea
            rows={2}
            value={pDesc}
            onChange={(e) => setPDesc(e.target.value)}
            placeholder="Short partner description shown in Orientation & Partners..."
            className="w-full rounded-xl border border-border bg-background p-3 text-xs"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={partnerBusy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="size-3.5" />
              {partnerBusy ? 'Adding...' : 'Add Partner'}
            </button>
            {partnerMsg && <span className="text-xs font-bold text-teal">{partnerMsg}</span>}
          </div>
        </form>

        {/* Active Partners List & Schedule Controls */}
        <div className="rounded-2xl border border-border bg-card p-6 space-y-3 lg:col-span-7">
          <h2 className="font-serif text-xl font-bold">
            Active Partners &amp; Schedule Status ({partners.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            Shows &ldquo;Not Scheduled Yet&rdquo; in Orientation &amp; Partners until you set Scheduled (with optional exact time).
          </p>

          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {partners.map((partner) => {
              const targetFounder =
                partner.participantId && partner.participantId !== 'all'
                  ? founders.find((f) => f.id === partner.participantId)
                  : null
              return (
                <div
                  key={partner.id}
                  className="rounded-xl border border-border bg-background/60 p-3.5 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-foreground">
                        {partner.name} ·{' '}
                        <span className="font-normal text-muted-foreground">{partner.contactLead}</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Scope: {targetFounder ? `${targetFounder.name} (${targetFounder.company})` : 'All Cohort Founders'}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                        partner.isScheduled
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {partner.isScheduled ? partner.officeHours || 'Scheduled' : 'Not Scheduled Yet'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={hoursDrafts[partner.id] ?? ''}
                      onChange={(e) =>
                        setHoursDrafts((prev) => ({ ...prev, [partner.id]: e.target.value }))
                      }
                      placeholder="Optional schedule time (e.g. Wednesdays · 14:00–16:00 GMT)"
                      className="min-w-[210px] flex-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void handleTogglePartnerSchedule(partner.id, !partner.isScheduled)}
                      className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-[11px] font-bold text-primary hover:bg-primary hover:text-white cursor-pointer"
                    >
                      {partner.isScheduled ? 'Set Not Scheduled' : 'Save & Mark Scheduled'}
                    </button>
                    {partner.isScheduled && (
                      <button
                        type="button"
                        onClick={() => void handleTogglePartnerSchedule(partner.id, true)}
                        className="rounded-lg bg-teal px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Update Time
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeletePartner(partner.id)}
                      aria-label={`Remove ${partner.name}`}
                      className="rounded-lg border border-rose-400/40 p-1.5 text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Confirm Participant Holiday Schedule + Provide Final Program Survey */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveSchedule}
          className="rounded-2xl border border-border bg-card p-6 space-y-3 lg:col-span-6"
        >
          <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
            <CalendarDays className="size-4 text-teal" />
            Confirm Participant Cohort Duration (8–10 Weeks)
          </h2>
          <p className="text-xs text-muted-foreground">
            Confirm each founder&apos;s Monday intake, holiday-extended duration (8, 9, or 10 weeks), and any holiday-adjusted workshop date (e.g. Week {holidayWkNum} · Wed 30/12).
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              value={schedFounderId}
              onChange={(e) => setSchedFounderId(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold"
            >
              {founders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.company})
                </option>
              ))}
            </select>
            <select
              value={schedWeeksCount}
              onChange={(e) => setSchedWeeksCount(Number(e.target.value))}
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
            >
              <option value={8}>8 Weeks (Standard)</option>
              <option value={9}>9 Weeks (Bank Holiday Extension)</option>
              <option value={10}>10 Weeks (Major Holiday Extension)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                Confirmed Week 1 Monday
              </label>
              <input
                type="date"
                value={schedStart}
                onChange={(e) => setSchedStart(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                Holiday-Adjusted Week {holidayWkNum} Workshop Date (e.g. Wed 30/12)
              </label>
              <input
                type="date"
                value={w3WorkshopDate}
                onChange={(e) => setW3WorkshopDate(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="rounded-xl bg-teal px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Confirm Participant Schedule
            </button>
            {schedMsg && <span className="text-xs font-bold text-teal">{schedMsg}</span>}
          </div>
        </form>

        <form
          onSubmit={handleSaveSurveyConfig}
          className="rounded-2xl border border-border bg-card p-6 space-y-3 lg:col-span-6"
        >
          <h2 className="inline-flex items-center gap-2 font-serif text-xl font-bold">
            <ClipboardCheck className="size-4 text-primary" />
            Provide &amp; Edit Final Program Survey (Sree · Week 8)
          </h2>
          <p className="text-xs text-muted-foreground">
            Customize the Final Program Survey unlocked for participants in Week 8.
          </p>
          <input
            type="text"
            value={surveyTitle}
            onChange={(e) => setSurveyTitle(e.target.value)}
            placeholder="Survey Title"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
          />
          <textarea
            rows={2}
            value={surveyIntro}
            onChange={(e) => setSurveyIntro(e.target.value)}
            placeholder="Survey instructions / intro..."
            className="w-full rounded-xl border border-border bg-background p-3 text-xs"
          />
          <input
            type="text"
            value={surveyPrompt}
            onChange={(e) => setSurveyPrompt(e.target.value)}
            placeholder="Milestone reflection question prompt..."
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              Save Final Survey Configuration
            </button>
            {surveyMsg && <span className="text-xs font-bold text-teal">{surveyMsg}</span>}
          </div>
        </form>
      </div>
    </div>
  )
}
