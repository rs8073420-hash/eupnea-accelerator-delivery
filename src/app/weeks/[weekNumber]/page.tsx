'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Download,
  ExternalLink,
  FileUp,
  LayoutGrid,
  Lock,
  MessageCircle,
  Sparkles,
  Star,
  Video,
} from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import { CoreProgressBar } from '@/components/core-progress-bar'
import { WeekUnlockCelebration } from '@/components/week-unlock-celebration'
import { AdminMaterialUploader } from '@/components/admin-material-uploader'
import {
  addDaysIso,
  formatFullDate,
  formatShortDate,
  resolveWorkshopBookingLink,
} from '@/lib/progress'

type WeekStepTab = 'pack' | 'work' | 'sessions' | 'feedback'

const TAB_FROM_HASH: Record<string, WeekStepTab> = {
  '#downloads': 'pack',
  '#recommendations': 'pack',
  '#questionnaire': 'work',
  '#assignment': 'work',
  '#sessions': 'sessions',
  '#week-schedule': 'sessions',
  '#feedback': 'feedback',
}

function WeekDetailContent() {
  const params = useParams<{ weekNumber: string }>()
  const weekNumber = Number(params.weekNumber)
  const { data, refresh } = usePortal()

  const week = data?.weeks.find((w) => w.weekNumber === weekNumber)

  // Compact workspace navigation state
  const [activeTab, setActiveTab] = useState<WeekStepTab>('pack')
  const [showAll, setShowAll] = useState(false)
  const [showOutcomes, setShowOutcomes] = useState(false)
  const [showPrepCoach, setShowPrepCoach] = useState(false)

  // Questionnaire state
  const [qAnswers, setQAnswers] = useState<Record<string, string | number>>({})
  const [qSaving, setQSaving] = useState(false)
  const [qSavedMsg, setQSavedMsg] = useState('')

  // Assignment upload state
  const [assignTitle, setAssignTitle] = useState('')
  const [assignUrl, setAssignUrl] = useState('')
  const [assignNotes, setAssignNotes] = useState('')
  const [assignFile, setAssignFile] = useState<File | null>(null)
  const [assignSaving, setAssignSaving] = useState(false)
  const [assignMsg, setAssignMsg] = useState('')

  // Mentoring & Workshop booking state
  const [selectedSlotId, setSelectedSlotId] = useState('')
  const [selectedMentoringDate, setSelectedMentoringDate] = useState('')
  const [selectedWorkshopSlot, setSelectedWorkshopSlot] = useState('13:00–14:30 GMT')
  const [mentorNotes, setMentorNotes] = useState('')
  const [bookingBusy, setBookingBusy] = useState(false)
  const [bookingMsg, setBookingMsg] = useState('')

  // Feedback state
  const [matRating, setMatRating] = useState(5)
  const [sesRating, setSesRating] = useState(5)
  const [clarRating, setClarRating] = useState(5)
  const [highlights, setHighlights] = useState('')
  const [improvements, setImprovements] = useState('')
  const [fbSaving, setFbSaving] = useState(false)
  const [fbSavedMsg, setFbSavedMsg] = useState('')

  // Startup Prep Brief state
  const [coachQuestion, setCoachQuestion] = useState('')
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachSource, setCoachSource] = useState('')
  const [coachBrief, setCoachBrief] = useState<{
    focusAngle: string
    whyItMatters: string
    prepChecklist: string[]
    mentorQuestion: string
  } | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const h = window.location.hash
    if (h && TAB_FROM_HASH[h]) {
      setActiveTab(TAB_FROM_HASH[h])
    }
  }, [weekNumber])

  useEffect(() => {
    if (!week) return
    setAssignTitle(week.assignment.title)
    if (week.mentoringSlots[0]) {
      setSelectedSlotId(week.record?.bmSlotId || week.mentoringSlots[0].id)
    }
    if (week.record?.questionnaireResponse) {
      setQAnswers(week.record.questionnaireResponse.answers)
    } else {
      const defaults: Record<string, string | number> = {}
      week.questionnaire.forEach((q) => {
        defaults[q.id] = q.type === 'familiarity' ? 3 : ''
      })
      setQAnswers(defaults)
    }
    if (week.record?.feedback) {
      setMatRating(week.record.feedback.materialRating)
      setSesRating(week.record.feedback.sessionRating)
      setClarRating(week.record.feedback.clarityRating)
      setHighlights(week.record.feedback.highlights)
      setImprovements(week.record.feedback.improvements)
    } else {
      setMatRating(5)
      setSesRating(5)
      setClarRating(5)
      setHighlights('')
      setImprovements('')
    }
  }, [week?.weekNumber, week?.record?.questionnaireResponse?.submittedAt, week?.record?.feedback?.submittedAt])

  if (!data) return null

  if (!week) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
        <h1 className="font-serif text-2xl font-bold">Program Week Not Found</h1>
        <p className="text-sm text-muted-foreground">Please select a week between 1 and 8.</p>
        <Link href="/" className="inline-block rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground">
          Back to Program Overview
        </Link>
      </div>
    )
  }

  const record = week.record

  const handleAnchorSwitch = (anchor: string) => {
    const mapped = TAB_FROM_HASH[anchor]
    if (mapped) {
      setActiveTab(mapped)
      setShowAll(false)
    }
  }

  const handleGenerateBrief = async (e: React.FormEvent) => {
    e.preventDefault()
    setCoachLoading(true)
    setCoachSource('')
    try {
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'founder_week_brief',
          weekNumber: week.weekNumber,
          focusQuestion: coachQuestion,
        }),
      })
      const json = (await res.json()) as {
        source?: string
        data?: {
          focusAngle: string
          whyItMatters: string
          prepChecklist: string[]
          mentorQuestion: string
        }
      }
      if (res.ok && json.data) {
        setCoachBrief(json.data)
        setCoachSource(
          json.source === 'gemini-4-hydrogen'
            ? 'Live via Gemini API'
            : 'Eupnea Structured Coach'
        )
      }
    } finally {
      setCoachLoading(false)
    }
  }

  const handleQuestionnaireSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setQSaving(true)
    setQSavedMsg('')
    try {
      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submit_questionnaire', answers: qAnswers }),
      })
      if (res.ok) {
        setQSavedMsg('Familiarity assessment saved.')
        await refresh()
      }
    } finally {
      setQSaving(false)
    }
  }

  const handleAssignmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAssignSaving(true)
    setAssignMsg('')
    try {
      const formData = new FormData()
      formData.append('title', assignTitle || week.assignment.title)
      formData.append('presentationUrl', assignUrl)
      formData.append('notes', assignNotes)
      if (assignFile) formData.append('file', assignFile)

      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        body: formData,
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setAssignMsg(json.error || 'Could not submit assignment.')
      } else {
        setAssignFile(null)
        setAssignUrl('')
        setAssignNotes('')
        setAssignMsg(`Submitted! Week ${week.weekNumber} work recorded.`)
        await refresh()
      }
    } finally {
      setAssignSaving(false)
    }
  }

  const handleBookMentoring = async () => {
    setBookingBusy(true)
    setBookingMsg('')
    try {
      const slotObj = week.mentoringSlots.find((s) => s.id === selectedSlotId)
      const lowerDay = slotObj?.dayLabel.toLowerCase() ?? ''
      const defaultDayDate = lowerDay.includes('tue')
        ? addDaysIso(week.weekStartDate, 1)
        : lowerDay.includes('thu')
          ? addDaysIso(week.weekStartDate, 3)
          : addDaysIso(week.weekStartDate, 2)
      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'book_mentoring',
          slotId: selectedSlotId,
          selectedDate: selectedMentoringDate || defaultDayDate,
          topicNotes: mentorNotes,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setBookingMsg(json.error || 'Could not book mentoring slot.')
      } else {
        setBookingMsg('Mentoring session confirmed (Tuesday–Thursday) & added to Calendar.')
        await refresh()
      }
    } finally {
      setBookingBusy(false)
    }
  }

  const handleBookWorkshop = async () => {
    setBookingBusy(true)
    setBookingMsg('')
    try {
      const workshopIso = week.workshopDate || addDaysIso(week.weekStartDate, 4)
      const dayLabel = week.workshopDayName || 'Friday'
      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'book_workshop',
          selectedDate: workshopIso,
          selectedTimeSlot: selectedWorkshopSlot,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setBookingMsg(json.error || 'Could not confirm workshop booking.')
      } else {
        setBookingMsg(
          `${dayLabel} Workshop (${formatShortDate(workshopIso)} · ${selectedWorkshopSlot}) seat confirmed!`
        )
        await refresh()
      }
    } finally {
      setBookingBusy(false)
    }
  }

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFbSaving(true)
    setFbSavedMsg('')
    try {
      const res = await fetch(`/api/weeks/${week.weekNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_feedback',
          materialRating: matRating,
          sessionRating: sesRating,
          clarityRating: clarRating,
          highlights,
          improvements,
        }),
      })
      if (res.ok) {
        setFbSavedMsg('Thank you — your feedback has been sent to our Delivery Team.')
        await refresh()
      }
    } finally {
      setFbSaving(false)
    }
  }

  const isLockedFutureWeek = !week.isUnlocked
  const nextWeekObj = data.weeks.find((w) => w.weekNumber === week.weekNumber + 1)
  const canJumpNext = Boolean(nextWeekObj?.isUnlocked)
  const isFreshlyUnlocked = !data.isPreRollout && week.weekNumber > 1 && week.isUnlocked && week.progress.percent === 0
  const workshopIso = week.workshopDate || addDaysIso(week.weekStartDate, 4)
  const workshopDayName = week.workshopDayName || 'Friday'

  if (isLockedFutureWeek) {
    const unlockedWeeks = data.weeks.filter((w) => w.isUnlocked)
    const highestOpen = unlockedWeeks.slice(-1)[0]?.weekNumber
    return (
      <div className="animate-enter mx-auto max-w-2xl rounded-3xl border border-amber-500/40 bg-card p-8 sm:p-10 text-center space-y-5 shadow-lg">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-500 animate-float-slow">
          <Lock className="size-7" />
        </span>
        <div className="space-y-2">
          <span className="inline-block rounded-full bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Stage {week.weekNumber} Locked · {week.displayRange}
          </span>
          <h1 className="font-serif text-3xl font-bold text-foreground">
            Week {week.weekNumber} Unlocks Monday {formatFullDate(week.weekStartDate)}
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Materials &amp; tasks unlock automatically on their scheduled Monday independent of prior assignment submissions. Advance bookings for Friday workshops and mentoring remain open now.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {highestOpen ? (
            <Link
              href={`/weeks/${highestOpen}`}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95"
            >
              <ArrowLeft className="size-3.5" />
              Go to Week {highestOpen}
            </Link>
          ) : (
            <Link
              href={`/calendar?week=${week.weekNumber}`}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95"
            >
              <CalendarCheck2 className="size-3.5" />
              Book Sessions in Calendar →
            </Link>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted"
          >
            Program Overview
          </Link>
        </div>
      </div>
    )
  }

  const tabs = [
    {
      id: 'pack' as const,
      label: '1. Pack & Advice',
      done: Boolean(record?.ddCompletedAt),
      accent: 'from-sky-500 to-blue-600',
    },
    {
      id: 'work' as const,
      label: '2. Quiz & Work',
      done: Boolean(record?.saSubmittedAt),
      accent: 'from-indigo-500 to-violet-600',
    },
    {
      id: 'sessions' as const,
      label: '3. Sessions',
      done: Boolean(record?.bwBookedAt),
      accent: 'from-emerald-500 to-teal-600',
    },
    {
      id: 'feedback' as const,
      label: '4. Feedback',
      done: Boolean(record?.feedback),
      accent: 'from-amber-500 to-orange-500',
    },
  ]

  return (
    <div className="space-y-5">
      <WeekUnlockCelebration
        participantId={data.participant.id}
        weeks={data.weeks}
        isPreRollout={data.isPreRollout}
      />

      {/* Compact Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-3.5" />
          Program Overview
        </Link>

        <div className="flex items-center gap-2">
          {week.weekNumber > 1 && (
            <Link
              href={`/weeks/${week.weekNumber - 1}`}
              className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted"
            >
              ← Week {week.weekNumber - 1}
            </Link>
          )}
          {canJumpNext && (
            <Link
              href={`/weeks/${week.weekNumber + 1}`}
              className="rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
            >
              Week {week.weekNumber + 1} →
            </Link>
          )}
        </div>
      </div>

      {/* Streamlined Compact Week Hero */}
      <section
        className={`${isFreshlyUnlocked ? 'animate-unlock-card border-emerald-400/60' : 'animate-enter border-border'} relative overflow-hidden rounded-3xl border bg-card shadow-sm`}
      >
        <div className="animate-shimmer-bar pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 via-violet-500 to-emerald-500" />
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-5 sm:p-6 lg:col-span-9 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                Week {week.weekNumber} of 8
              </span>
              <span className="rounded-full border border-border bg-background/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                {week.displayRange || formatShortDate(week.weekStartDate)}
              </span>
              {isFreshlyUnlocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="size-3" />
                  Newly Unlocked
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground">
                {week.title}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
                {week.briefDescription}
              </p>
              {week.holidayNote && (
                <p className="mt-1 rounded-xl border border-amber-400/50 bg-amber-500/12 px-3 py-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-200">
                  {week.holidayNote}
                </p>
              )}
              {week.partnerSession && (
                <p className="mt-1 rounded-xl border border-indigo-400/40 bg-indigo-500/10 px-3 py-1.5 text-[11px] font-semibold text-indigo-800 dark:text-indigo-200">
                  Featured Friday Partner Session: {week.partnerSession.name} — {week.partnerSession.title} ({week.partnerSession.time})
                </p>
              )}
            </div>

            {week.learningOutcomes.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowOutcomes((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                >
                  <ChevronDown className={`size-3.5 transition-transform duration-200 ${showOutcomes ? 'rotate-180' : ''}`} />
                  {showOutcomes ? 'Hide Key Outcomes' : 'View Key Focus Outcomes (3)'}
                </button>
                {showOutcomes && (
                  <div className="mt-2 grid gap-2 sm:grid-cols-3 animate-enter">
                    {week.learningOutcomes.map((outcome) => (
                      <div
                        key={outcome}
                        className="flex items-start gap-2 rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-[11px] leading-snug text-foreground"
                      >
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-teal" />
                        <span>{outcome}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="relative hidden lg:block lg:col-span-3 border-l border-border min-h-[160px]">
            <img
              src="/media/atelier-strategy-table.jpg"
              alt={`Week ${week.weekNumber} workspace`}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1628]/75 via-transparent to-transparent" />
            <p className="absolute bottom-2.5 left-3.5 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
              Week {week.weekNumber}
            </p>
          </div>
        </div>

        <div className="border-t border-border px-5 py-4 sm:px-6">
          <CoreProgressBar
            summary={week.progress}
            workshopDayName={workshopDayName}
            onTileAction={handleAnchorSwitch}
          />
        </div>
      </section>

      {/* Clean Single-Row Step Workspace Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {tabs.map((tab) => {
            const active = !showAll && activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id)
                  setShowAll(false)
                }}
                className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? `bg-gradient-to-r ${tab.accent} text-white shadow-sm`
                    : 'border border-border bg-card text-foreground hover:bg-muted'
                }`}
              >
                <span>{tab.label}</span>
                {tab.done && (
                  <CheckCircle2 className={`size-3.5 ${active ? 'text-white' : 'text-emerald-500'}`} />
                )}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold transition-colors cursor-pointer ${
            showAll
              ? 'border-primary bg-primary/15 text-primary'
              : 'border-border bg-card text-muted-foreground hover:text-foreground'
          }`}
        >
          <LayoutGrid className="size-3.5" />
          {showAll ? 'Step View' : 'View All'}
        </button>
      </div>

      {/* PANEL 1: PACK & ADVISORY NOTES */}
      {(showAll || activeTab === 'pack') && (
        <div key="tab-pack" className="animate-enter space-y-4">
          <section id="downloads" className="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-card p-5 space-y-4 shadow-xs">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">
                  Monday Materials Pack
                </h2>
                <p className="text-xs text-muted-foreground">
                  Download Week {week.weekNumber} frameworks, templates &amp; checklist.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {data.participant.role === 'admin' && (
                  <Link
                    href={`/admin?tab=curriculum&week=${week.weekNumber}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/50 bg-indigo-500/12 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-200 hover:bg-indigo-500/20"
                  >
                    <FileUp className="size-3.5" />
                    Full Admin Upload Desk →
                  </Link>
                )}
                {record?.ddCompletedAt && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-3 py-1 text-xs font-bold text-teal">
                    <CheckCircle2 className="size-3.5" />
                    Downloaded
                  </span>
                )}
              </div>
            </div>

            {data.participant.role === 'admin' && (
              <AdminMaterialUploader
                weekNumber={week.weekNumber}
                downloads={week.downloads}
                defaultSessionType="Workshop Material"
                onSaved={refresh}
                compact
              />
            )}

            <div className="grid gap-3 md:grid-cols-3">
              {week.downloads.map((item) => {
                const downloaded = record?.downloadedMaterialIds.includes(item.id)
                return (
                  <div
                    key={item.id}
                    className="card-hover flex flex-col justify-between rounded-xl border border-border bg-background/60 p-4 space-y-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="rounded-md bg-surface-stone px-2 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                            {item.fileType}
                          </span>
                          {item.sessionType && (
                            <span
                              className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                                item.sessionType === 'Workshop Material'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : item.sessionType === 'Mentoring Material'
                                    ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                                    : 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                              }`}
                            >
                              {item.sessionType}
                            </span>
                          )}
                        </div>
                        {item.isCoreMaterial && (
                          <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-bold text-primary">
                            Core
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-foreground leading-snug">{item.title}</h3>
                      <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-[11px] text-muted-foreground">{item.fileSize}</span>
                      <a
                        href={`/viewer?kind=material&week=${week.weekNumber}&id=${encodeURIComponent(item.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setTimeout(() => void refresh(), 750)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                          downloaded
                            ? 'bg-teal/15 text-teal hover:bg-teal/25'
                            : 'bg-primary text-primary-foreground hover:opacity-90'
                        }`}
                      >
                        <ExternalLink className="size-3.5" />
                        {downloaded ? 'Open Again' : 'Open Material'}
                      </a>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section
            id="recommendations"
            className={`rounded-2xl border p-5 shadow-xs ${
              record?.recommendation
                ? 'border-teal/40 bg-surface-sage/70'
                : 'border-border bg-card'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className={`size-4 ${record?.recommendation ? 'text-teal' : 'text-primary'}`} />
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Consulting Recommendations
                </h2>
              </div>
              {record?.recommendation ? (
                <span className="rounded-full bg-teal px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  Published · {formatShortDate(record.recommendation.publishedAt.slice(0, 10))}
                </span>
              ) : (
                <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                  Following Tuesday
                </span>
              )}
            </div>

            {record?.recommendation ? (
              <div className="mt-3 space-y-3">
                <p className="text-xs sm:text-sm leading-relaxed text-foreground">
                  {record.recommendation.summary}
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-border/70 bg-card/90 p-3.5">
                    <p className="font-mono text-[10px] font-bold uppercase text-teal">Strengths</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-foreground">
                      {record.recommendation.strengths.map((s) => (
                        <li key={s}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-card/90 p-3.5">
                    <p className="font-mono text-[10px] font-bold uppercase text-primary">Priority Actions</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-foreground">
                      {record.recommendation.priorityActions.map((a) => (
                        <li key={a}>→ {a}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Published Tuesday following review of your assignment &amp; live workshop.
              </p>
            )}
          </section>

          {/* Compact Collapsible Prep Brief */}
          <div className="rounded-2xl border border-border bg-card px-5 py-3.5">
            <button
              type="button"
              onClick={() => setShowPrepCoach((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2 text-xs font-bold text-foreground cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="size-3.5 text-primary" />
                Startup Preparation Brief for {data.participant.company}
              </span>
              <ChevronDown className={`size-4 text-muted-foreground transition-transform ${showPrepCoach ? 'rotate-180' : ''}`} />
            </button>

            {showPrepCoach && (
              <div className="mt-3 pt-3 border-t border-border space-y-3 animate-enter">
                <form onSubmit={handleGenerateBrief} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={coachQuestion}
                    onChange={(e) => setCoachQuestion(e.target.value)}
                    placeholder={`Focus question for ${week.consultingPillar}...`}
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={coachLoading}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    <Sparkles className="size-3.5" />
                    {coachLoading ? 'Generating...' : 'Generate Brief'}
                  </button>
                </form>

                {coachBrief && (
                  <div className="rounded-xl border border-border bg-background/60 p-4 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-serif text-sm font-bold text-foreground">{coachBrief.focusAngle}</p>
                      {coachSource && (
                        <span className="rounded-full bg-surface-mist px-2 py-0.5 font-mono text-[10px] text-primary">
                          {coachSource}
                        </span>
                      )}
                    </div>
                    <p className="text-muted-foreground">{coachBrief.whyItMatters}</p>
                    <ul className="space-y-1 text-foreground">
                      {coachBrief.prepChecklist.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PANEL 2: QUESTIONNAIRE & WEEKLY ASSIGNMENT */}
      {(showAll || activeTab === 'work') && (
        <div key="tab-work" className="animate-enter space-y-5">
          {/* Compact Familiarity Questionnaire */}
          <section id="questionnaire" className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-card p-5 space-y-4 shadow-xs">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">
                  Familiarity Questionnaire
                </h2>
                <p className="text-xs text-muted-foreground">
                  Quick 1–5 familiarity check for Week {week.weekNumber} concepts.
                </p>
              </div>
              {record?.questionnaireResponse && (
                <span className="rounded-xl bg-teal/15 px-3 py-1 font-mono text-xs font-bold text-teal">
                  Avg: {record.questionnaireResponse.averageFamiliarity} / 5.0
                </span>
              )}
            </div>

            <form onSubmit={handleQuestionnaireSubmit} className="space-y-3">
              {week.questionnaire.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-border/80 bg-background/60 p-3.5 space-y-2"
                >
                  <label className="block text-xs sm:text-sm font-semibold text-foreground">
                    {idx + 1}. {q.prompt}
                  </label>
                  {q.type === 'familiarity' ? (
                    <div className="grid grid-cols-5 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
                      {[
                        { val: 1, label: '1 · New' },
                        { val: 2, label: '2 · Basic' },
                        { val: 3, label: '3 · Applied' },
                        { val: 4, label: '4 · Solid' },
                        { val: 5, label: '5 · Expert' },
                      ].map((opt) => {
                        const selected = qAnswers[q.id] === opt.val
                        return (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => setQAnswers((prev) => ({ ...prev, [q.id]: opt.val }))}
                            className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                              selected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-card text-foreground hover:border-primary/50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <textarea
                      rows={2}
                      value={String(qAnswers[q.id] ?? '')}
                      onChange={(e) => setQAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="Optional context or question for advisors..."
                      className="w-full rounded-xl border border-border bg-card p-2.5 text-xs text-foreground focus:border-primary focus:outline-none"
                    />
                  )}
                </div>
              ))}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={qSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  <ClipboardList className="size-3.5" />
                  {qSaving ? 'Saving...' : 'Save Questionnaire'}
                </button>
                {qSavedMsg && <span className="text-xs font-semibold text-teal">{qSavedMsg}</span>}
              </div>
            </form>
          </section>

          {/* Compact Weekly Assignment */}
          <section id="assignment" className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-card p-5 space-y-4 shadow-xs">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-600" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">Weekly Assignment</h2>
                <p className="text-xs text-muted-foreground">Due {week.assignment.dueDayLabel}</p>
              </div>
              {record?.saSubmittedAt && (
                <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-3 py-1 text-xs font-bold text-teal">
                  <CheckCircle2 className="size-3.5" />
                  Submitted
                </span>
              )}
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <div className="rounded-xl border border-border bg-surface-stone/60 p-4 space-y-2.5 lg:col-span-5">
                <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-foreground">
                  <BookOpen className="size-3.5 text-primary" />
                  {week.assignment.title}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">{week.assignment.brief}</p>
                <ul className="space-y-1 text-[11px] text-foreground pt-1">
                  {week.assignment.deliverables.map((d) => (
                    <li key={d}>• {d}</li>
                  ))}
                </ul>
              </div>

              <form onSubmit={handleAssignmentSubmit} className="space-y-3 lg:col-span-7">
                <input
                  type="text"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="Submission Title"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                />

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-background/60 px-4 py-4 text-center transition-colors hover:border-primary">
                  <FileUp className="size-5 text-primary mb-1" />
                  <span className="text-xs font-semibold text-foreground">
                    {assignFile ? assignFile.name : 'Click to attach PDF, PPTX, DOCX, or XLSX'}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => setAssignFile(e.target.files?.[0] ?? null)}
                  />
                </label>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="url"
                    value={assignUrl}
                    onChange={(e) => setAssignUrl(e.target.value)}
                    placeholder="Or Slides / Notion URL (Optional)"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                  <input
                    type="text"
                    value={assignNotes}
                    onChange={(e) => setAssignNotes(e.target.value)}
                    placeholder="Summary notes (Optional)"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={assignSaving}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    <FileUp className="size-3.5" />
                    {assignSaving ? 'Uploading...' : 'Submit Assignment'}
                  </button>
                  {assignMsg && <span className="text-xs font-semibold text-teal">{assignMsg}</span>}
                </div>
              </form>
            </div>

            {record && record.submissions.length > 0 && (
              <div className="border-t border-border pt-3 space-y-2">
                {record.submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-xs"
                  >
                    <p className="font-semibold text-foreground truncate">
                      {sub.title} · <span className="font-normal text-muted-foreground">{formatShortDate(sub.submittedAt.slice(0, 10))}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[10px] font-bold text-teal">{sub.status}</span>
                      {sub.storedFileName && (
                        <a
                          href={`/viewer?kind=submission&file=${encodeURIComponent(sub.storedFileName)}&name=${encodeURIComponent(sub.fileName || sub.storedFileName)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-semibold hover:bg-muted"
                        >
                          Open File
                        </a>
                      )}
                      {sub.presentationUrl && (
                        <a href={sub.presentationUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-semibold hover:bg-muted">
                          Link
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* PANEL 3: BOOKINGS & WEEKLY TIMELINE */}
      {(showAll || activeTab === 'sessions') && (
        <div key="tab-sessions" className="animate-enter space-y-4">
          <section id="sessions" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Opt-in Mentoring */}
            <div className="relative overflow-hidden min-w-0 rounded-2xl border border-violet-500/35 bg-card p-5 space-y-3 shadow-xs">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full border border-dashed border-violet-400/60 bg-violet-500/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-violet-800 dark:text-violet-300">
                    Optional · Tue–Thu · Excluded from %
                  </span>
                  <h2 className="mt-1.5 font-serif text-lg font-bold text-foreground">
                    1-to-1 Weekly Mentoring
                  </h2>
                </div>
                {record?.bmBookedAt && (
                  <span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-bold text-teal">
                    {record.mAttended ? 'Attended' : 'Booked'}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                {week.mentoringSlots.map((slot) => {
                  const lower = slot.dayLabel.toLowerCase()
                  const slotIso = lower.includes('tue')
                    ? addDaysIso(week.weekStartDate, 1)
                    : lower.includes('thu')
                      ? addDaysIso(week.weekStartDate, 3)
                      : addDaysIso(week.weekStartDate, 2)
                  return (
                    <label
                      key={slot.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-xs transition-colors ${
                        selectedSlotId === slot.id
                          ? 'border-primary bg-surface-mist/50'
                          : 'border-border bg-background/50 hover:bg-muted/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`mentoring-slot-${week.weekNumber}`}
                        checked={selectedSlotId === slot.id}
                        onChange={() => {
                          setSelectedSlotId(slot.id)
                          setSelectedMentoringDate(slotIso)
                        }}
                      />
                      <span className="font-semibold text-foreground truncate">
                        {slot.dayLabel} ({formatShortDate(slotIso)}) · {slot.timeLabel} — {slot.mentorName}
                      </span>
                    </label>
                  )
                })}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  value={selectedMentoringDate || addDaysIso(week.weekStartDate, 2)}
                  onChange={(e) => setSelectedMentoringDate(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
                >
                  <option value={addDaysIso(week.weekStartDate, 1)}>Tue · {formatShortDate(addDaysIso(week.weekStartDate, 1))}</option>
                  <option value={addDaysIso(week.weekStartDate, 2)}>Wed · {formatShortDate(addDaysIso(week.weekStartDate, 2))}</option>
                  <option value={addDaysIso(week.weekStartDate, 3)}>Thu · {formatShortDate(addDaysIso(week.weekStartDate, 3))}</option>
                </select>
                <input
                  type="text"
                  value={mentorNotes}
                  onChange={(e) => setMentorNotes(e.target.value)}
                  placeholder="Optional topic..."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={bookingBusy}
                  onClick={() => void handleBookMentoring()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-primary bg-primary/10 px-4 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
                >
                  <CalendarCheck2 className="size-3.5" />
                  {record?.bmBookedAt ? 'Update Mentoring' : 'Book Mentoring'}
                </button>
                <a
                  href={data.settings.mentoringBookingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    void fetch('/api/calendar/book', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        action: 'track_hubspot_click',
                        weekNumber: week.weekNumber,
                        bookingType: 'mentoring',
                      }),
                    }).then(() => void refresh())
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                >
                  HubSpot Mentoring Link <ExternalLink className="size-3" />
                </a>
                {data.participant.role === 'admin' && (
                  <Link
                    href={`/admin?tab=curriculum&week=${week.weekNumber}&session=Mentoring%20Material`}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/50 bg-indigo-500/12 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-200 hover:bg-indigo-500/20"
                  >
                    <FileUp className="size-3" />
                    + Upload Mentoring Material
                  </Link>
                )}
              </div>

              {week.downloads.filter((d) => d.sessionType === 'Mentoring Material').length > 0 && (
                <div className="border-t border-border/80 pt-3 space-y-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                    Mentoring Session Materials
                  </p>
                  <div className="space-y-1.5">
                    {week.downloads
                      .filter((d) => d.sessionType === 'Mentoring Material')
                      .map((mat) => (
                        <div
                          key={mat.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-violet-400/30 bg-violet-500/8 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">{mat.title}</p>
                            <p className="text-[10px] font-mono text-muted-foreground">
                              {mat.fileType} · {mat.fileSize}
                            </p>
                          </div>
                          <a
                            href={`/viewer?kind=material&week=${week.weekNumber}&id=${encodeURIComponent(mat.id)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setTimeout(() => void refresh(), 750)}
                            className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-violet-700"
                          >
                            <ExternalLink className="size-3" />
                            Open
                          </a>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* Live Cohort Workshop */}
            <div className="relative overflow-hidden min-w-0 rounded-2xl border border-emerald-500/35 bg-card p-5 flex flex-col justify-between space-y-3 shadow-xs">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      Core {workshopDayName} Workshop
                    </span>
                    <h2 className="mt-1.5 font-serif text-lg font-bold text-foreground">
                      {week.workshop.title}
                    </h2>
                  </div>
                  {record?.wAttended ? (
                    <span className="rounded-full bg-teal px-2.5 py-0.5 text-[11px] font-bold text-white">Attended</span>
                  ) : record?.bwBookedAt ? (
                    <span className="rounded-full bg-teal/15 px-2.5 py-0.5 text-[11px] font-bold text-teal">Seat Confirmed</span>
                  ) : null}
                </div>

                <p className="text-xs text-muted-foreground">{week.workshop.summary}</p>
                {week.partnerSession && (
                  <p className="rounded-xl border border-indigo-400/35 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-800 dark:text-indigo-200">
                    Partner Session: {week.partnerSession.name} · {week.partnerSession.time}
                  </p>
                )}

                <div className="rounded-xl border border-border/80 bg-background/60 p-3 text-xs space-y-2">
                  <p>
                    <strong className="text-foreground">Scheduled Date:</strong>{' '}
                    {formatFullDate(workshopIso)} ({workshopDayName})
                  </p>
                  <select
                    value={selectedWorkshopSlot}
                    onChange={(e) => setSelectedWorkshopSlot(e.target.value)}
                    className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs text-foreground"
                  >
                    <option value="10:00–11:30 GMT">Morning · 10:00–11:30 GMT</option>
                    <option value="13:00–14:30 GMT">Midday · 13:00–14:30 GMT</option>
                    <option value="15:30–17:00 GMT">Afternoon · 15:30–17:00 GMT</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={bookingBusy}
                  onClick={() => void handleBookWorkshop()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 cursor-pointer"
                >
                  <CalendarCheck2 className="size-3.5" />
                  {record?.bwBookedAt
                    ? `Update ${workshopDayName} Seat`
                    : `Confirm ${formatShortDate(workshopIso)} Seat`}
                </button>

                <div className="flex items-center gap-3">
                  <a
                    href={resolveWorkshopBookingLink(data.settings, workshopIso)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      void fetch('/api/calendar/book', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          action: 'track_hubspot_click',
                          weekNumber: week.weekNumber,
                          bookingType: 'workshop',
                        }),
                      }).then(() => void refresh())
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                  >
                    {workshopIso.slice(0, 4)} Workshop Scheduler <ExternalLink className="size-3" />
                  </a>
                  {week.workshop.joinLink && (
                    <a
                      href={week.workshop.joinLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-bold hover:bg-muted"
                    >
                      <Video className="size-3 text-primary" />
                      Join Room
                    </a>
                  )}
                  {data.participant.role === 'admin' && (
                    <Link
                      href={`/admin?tab=curriculum&week=${week.weekNumber}&session=Workshop%20Material`}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/50 bg-indigo-500/12 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-200 hover:bg-indigo-500/20"
                    >
                      <FileUp className="size-3" />
                      + Upload Workshop Material
                    </Link>
                  )}
                </div>
              </div>

              {week.downloads.filter((d) => d.sessionType === 'Workshop Material').length > 0 && (
                <div className="border-t border-border/80 pt-3 space-y-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Workshop Materials (PowerPoint)
                  </p>
                  <div className="space-y-1.5">
                    {week.downloads
                      .filter((d) => d.sessionType === 'Workshop Material')
                      .map((mat) => (
                        <div
                          key={mat.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/8 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">{mat.title}</p>
                            <p className="text-[10px] font-mono text-muted-foreground">
                              PowerPoint (.pptx) · {mat.fileSize}
                            </p>
                          </div>
                          <a
                            href={`/viewer?kind=material&week=${week.weekNumber}&id=${encodeURIComponent(mat.id)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setTimeout(() => void refresh(), 750)}
                            className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            <ExternalLink className="size-3" />
                            Open Slides
                          </a>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {bookingMsg && (
            <p className="rounded-xl border border-teal/40 bg-surface-sage/60 px-4 py-2.5 text-xs font-bold text-teal">
              {bookingMsg}
            </p>
          )}

          {/* Slim Compact 5-Step Weekly Timeline Strip */}
          <section id="week-schedule" className="rounded-2xl border border-border bg-card p-4 shadow-xs">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2.5">
              Week {week.weekNumber} Schedule Overview
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 text-xs">
              {[
                { day: `Mon · ${formatShortDate(week.weekStartDate).replace(/^[A-Za-z]+\s/, '')}`, label: 'Pack Unlocks', done: Boolean(record?.ddCompletedAt) },
                { day: 'Tue–Thu', label: 'Opt-in Mentoring', done: Boolean(record?.bmBookedAt) },
                { day: `Wed · ${formatShortDate(addDaysIso(week.weekStartDate, 2)).replace(/^[A-Za-z]+\s/, '')}`, label: 'Submit Work', done: Boolean(record?.saSubmittedAt) },
                { day: `${workshopDayName.slice(0, 3)} · ${formatShortDate(workshopIso).replace(/^[A-Za-z]+\s/, '')}`, label: 'Live Workshop', done: Boolean(record?.bwBookedAt) },
                { day: 'Following Tue', label: 'Advisory Notes', done: Boolean(record?.rPublishedAt) },
              ].map((step) => (
                <div
                  key={step.label}
                  className={`rounded-xl border p-2.5 ${
                    step.done
                      ? 'border-emerald-500/45 bg-emerald-500/10'
                      : 'border-border/80 bg-background/50'
                  }`}
                >
                  <p className="font-mono text-[10px] font-bold text-primary">{step.day}</p>
                  <p className="font-semibold text-foreground truncate">{step.label}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* PANEL 4: FEEDBACK */}
      {(showAll || activeTab === 'feedback') && (
        <section key="tab-feedback" id="feedback" className="animate-enter relative overflow-hidden rounded-2xl border border-amber-500/30 bg-card p-5 space-y-4 shadow-xs">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-rose-500" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl font-bold text-foreground">Weekly Feedback</h2>
              <p className="text-xs text-muted-foreground">
                Quick rating for Week {week.weekNumber} materials, session &amp; pacing.
              </p>
            </div>
            {record?.feedback && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal/15 px-3 py-1 text-xs font-bold text-teal">
                <CheckCircle2 className="size-3.5" />
                Recorded
              </span>
            )}
          </div>

          <form onSubmit={handleFeedbackSubmit} className="space-y-4">
            <div className="grid gap-3 grid-cols-1 xl:grid-cols-3">
              {[
                { label: 'Program Material Value', value: matRating, setter: setMatRating },
                { label: 'Workshop / Mentoring Value', value: sesRating, setter: setSesRating },
                { label: 'Clarity & Pace', value: clarRating, setter: setClarRating },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-xs font-bold text-foreground mb-2">{item.label}</p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        onClick={() => item.setter(score)}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg border py-1 text-xs font-bold cursor-pointer ${
                          item.value >= score
                            ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                            : 'border-border bg-card text-muted-foreground'
                        }`}
                      >
                        <Star className="size-3 fill-current" />
                        {score}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <textarea
                rows={2}
                value={highlights}
                onChange={(e) => setHighlights(e.target.value)}
                placeholder="What helped most this week?"
                className="w-full rounded-xl border border-border bg-background p-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
              <textarea
                rows={2}
                value={improvements}
                onChange={(e) => setImprovements(e.target.value)}
                placeholder="What could we improve next week?"
                className="w-full rounded-xl border border-border bg-background p-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={fbSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <MessageCircle className="size-3.5" />
                {fbSaving ? 'Sending...' : 'Submit Feedback'}
              </button>
              {fbSavedMsg && <span className="text-xs font-semibold text-teal">{fbSavedMsg}</span>}
            </div>
          </form>
        </section>
      )}
    </div>
  )
}

export default function WeekDetailPage() {
  return (
    <PortalShell>
      <WeekDetailContent />
    </PortalShell>
  )
}
