'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  BookOpen,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileUp,
  Filter,
  KeyRound,
  MessageSquare,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Wand2,
} from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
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
  buildReviewQueueEntries,
  filterBookingsList,
  matchesSearch,
  triggerCsvDownload,
  type ReviewQueueStage,
} from '@/lib/filters'
import { formatShortDate } from '@/lib/progress'
import { AdminMembersRecords } from '@/components/admin-members-records'
import { AdminProgramControls } from '@/components/admin-program-controls'

type AdminTab = 'members' | 'cohort' | 'review' | 'curriculum' | 'comms'
type CohortQueueTab = 'all' | 'needs_action' | 'at_risk' | 'terms_pending' | 'complete'

function AdminContent() {
  const { data, refresh } = usePortal()
  const [tab, setTab] = useState<AdminTab>('members')

  // Detailed Cohort Matrix filters
  const [cohortQueueTab, setCohortQueueTab] = useState<CohortQueueTab>('all')
  const [cohortSearch, setCohortSearch] = useState('')
  const [cohortSector, setCohortSector] = useState('all')
  const [cohortStage, setCohortStage] = useState('all')
  const [cohortTermsFilter, setCohortTermsFilter] = useState<'all' | 'signed' | 'pending'>('all')
  const [cohortSurveyFilter, setCohortSurveyFilter] = useState<'all' | 'submitted' | 'pending'>('all')
  const [cohortMinPercent, setCohortMinPercent] = useState(0)
  const [cohortSort, setCohortSort] = useState<'percent_desc' | 'percent_asc' | 'name_asc' | 'start_asc'>('percent_desc')
  const [showCohortFilters, setShowCohortFilters] = useState(true)

  // Detailed Review Queue filters & Gemini AI Drafter
  const [reviewQueueStage, setReviewQueueStage] = useState<ReviewQueueStage>('all')
  const [reviewQueueSearch, setReviewQueueSearch] = useState('')
  const [reviewQueueWeekFilter, setReviewQueueWeekFilter] = useState('all')
  const [aiDrafting, setAiDrafting] = useState(false)
  const [aiDraftSource, setAiDraftSource] = useState('')

  // Detailed Comms (Bookings & Feedback) filters
  const [bookingSearch, setBookingSearch] = useState('')
  const [bookingTypeFilter, setBookingTypeFilter] = useState('all')
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all')
  const [bookingWeekFilter, setBookingWeekFilter] = useState('all')
  const [feedbackSearch, setFeedbackSearch] = useState('')
  const [feedbackToneFilter, setFeedbackToneFilter] = useState<'all' | 'attention' | 'positive'>('all')
  const [feedbackScopeFilter, setFeedbackScopeFilter] = useState<'all' | 'weekly' | 'final'>('all')

  const [copiedKey, setCopiedKey] = useState<string>('')

  // Review & Recommendations state
  const [reviewFounderId, setReviewFounderId] = useState('')
  const [reviewWeek, setReviewWeek] = useState(1)
  const [recSummary, setRecSummary] = useState('')
  const [recStrengths, setRecStrengths] = useState('')
  const [recActions, setRecActions] = useState('')
  const [reviewSaving, setReviewSaving] = useState(false)
  const [reviewMsg, setReviewMsg] = useState('')

  // Curriculum editor state
  const [editWeekNum, setEditWeekNum] = useState(1)
  const [editTitle, setEditTitle] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editAssignTitle, setEditAssignTitle] = useState('')
  const [editAssignBrief, setEditAssignBrief] = useState('')
  const [editWsTitle, setEditWsTitle] = useState('')
  const [editWsSummary, setEditWsSummary] = useState('')
  const [editWsJoinLink, setEditWsJoinLink] = useState('')
  const [editOutcomes, setEditOutcomes] = useState('')
  const [matReplaceId, setMatReplaceId] = useState('')
  const [matFileType, setMatFileType] = useState<
    'PDF Guide' | 'Workbook' | 'Deck Template' | 'Checklist' | 'Slides / Deck'
  >('PDF Guide')
  const [matSessionType, setMatSessionType] = useState<
    'General Week Pack' | 'Workshop Material' | 'Mentoring Material'
  >('Workshop Material')
  const [matTitle, setMatTitle] = useState('')
  const [matDesc, setMatDesc] = useState('')
  const [matIsCore, setMatIsCore] = useState(false)
  const [matFile, setMatFile] = useState<File | null>(null)
  const [currMsg, setCurrMsg] = useState('')

  // Calendar Event creator
  const [evtTitle, setEvtTitle] = useState('')
  const [evtDate, setEvtDate] = useState('2026-12-11')
  const [evtCategory, setEvtCategory] = useState<'guest_speaker' | 'workshop' | 'partner_clinic'>('guest_speaker')
  const [evtHost, setEvtHost] = useState('')
  const [evtDesc, setEvtDesc] = useState('')

  // Direct message reply
  const [dmReplyTarget, setDmReplyTarget] = useState('')
  const [dmReplyBody, setDmReplyBody] = useState('')

  // Sree Separate Booking Links & Guest Speaker release state
  const [wsLink, setWsLink] = useState('')
  const [mtLink, setMtLink] = useState('')
  const [linksSavedMsg, setLinksSavedMsg] = useState('')
  const [spkName, setSpkName] = useState('')
  const [spkRole, setSpkRole] = useState('')
  const [spkTopic, setSpkTopic] = useState('')
  const [spkDate, setSpkDate] = useState('2026-12-17')
  const [spkStart, setSpkStart] = useState('16:00')
  const [spkEnd, setSpkEnd] = useState('17:00')
  const [spkTarget, setSpkTarget] = useState('all')
  const [spkFormat, setSpkFormat] = useState<'qa' | 'one_on_one'>('qa')
  const [spkMsgText, setSpkMsgText] = useState('')

  // Date simulator
  const [simDate, setSimDate] = useState('')

  const founders = useMemo(() => data?.adminData?.founders ?? [], [data?.adminData?.founders])
  const allWeekRecordsMemo = useMemo(
    () => data?.adminData?.allWeekRecords ?? [],
    [data?.adminData?.allWeekRecords]
  )
  const allBookingsMemo = useMemo(
    () => data?.adminData?.allBookings ?? [],
    [data?.adminData?.allBookings]
  )
  const allSurveysMemo = useMemo(
    () => data?.adminData?.allFinalSurveys ?? [],
    [data?.adminData?.allFinalSurveys]
  )
  const allPartnerRequests = data?.adminData?.allPartnerSupportRequests ?? []
  const allPartnerInterests = data?.adminData?.allPartnerInterests ?? []

  useEffect(() => {
    if (!data?.settings) return
    setWsLink(data.settings.workshopBookingLink || '')
    setMtLink(data.settings.mentoringBookingLink || '')
  }, [data?.settings])
  const weeksCatalog = useMemo(
    () => data?.adminData?.weeksCatalog ?? data?.weeks ?? [],
    [data?.adminData?.weeksCatalog, data?.weeks]
  )

  const surveyFounderIds = useMemo(
    () => new Set(allSurveysMemo.map((s) => s.participantId)),
    [allSurveysMemo]
  )

  const uniqueCohortSectors = useMemo(
    () => Array.from(new Set(founders.map((f) => f.sector).filter(Boolean))).sort(),
    [founders]
  )
  const uniqueCohortStages = useMemo(
    () => Array.from(new Set(founders.map((f) => f.stage).filter(Boolean))).sort(),
    [founders]
  )

  const cohortQueueCounts = useMemo(
    () => ({
      all: founders.length,
      needs_action: founders.filter((f) => f.overallPercent < 100).length,
      at_risk: founders.filter((f) => f.overallPercent < 40).length,
      terms_pending: founders.filter((f) => !f.termsAcceptedAt).length,
      complete: founders.filter((f) => f.overallPercent === 100).length,
    }),
    [founders]
  )

  const filteredFounders = useMemo(() => {
    const matched = founders.filter((f) => {
      if (cohortQueueTab === 'needs_action' && f.overallPercent >= 100) return false
      if (cohortQueueTab === 'at_risk' && f.overallPercent >= 40) return false
      if (cohortQueueTab === 'terms_pending' && Boolean(f.termsAcceptedAt)) return false
      if (cohortQueueTab === 'complete' && f.overallPercent < 100) return false

      if (cohortSector !== 'all' && f.sector !== cohortSector) return false
      if (cohortStage !== 'all' && f.stage !== cohortStage) return false
      if (cohortTermsFilter === 'signed' && !f.termsAcceptedAt) return false
      if (cohortTermsFilter === 'pending' && Boolean(f.termsAcceptedAt)) return false

      const hasSurvey = surveyFounderIds.has(f.id)
      if (cohortSurveyFilter === 'submitted' && !hasSurvey) return false
      if (cohortSurveyFilter === 'pending' && hasSurvey) return false

      if (f.overallPercent < cohortMinPercent) return false

      return matchesSearch(cohortSearch, [
        f.name,
        f.company,
        f.email,
        f.sector,
        f.stage,
        f.cohort,
      ])
    })

    return [...matched].sort((a, b) => {
      if (cohortSort === 'percent_asc') return a.overallPercent - b.overallPercent || a.name.localeCompare(b.name)
      if (cohortSort === 'name_asc') return a.name.localeCompare(b.name)
      if (cohortSort === 'start_asc') return a.startDate.localeCompare(b.startDate)
      return b.overallPercent - a.overallPercent || a.name.localeCompare(b.name)
    })
  }, [
    founders,
    cohortQueueTab,
    cohortSector,
    cohortStage,
    cohortTermsFilter,
    cohortSurveyFilter,
    surveyFounderIds,
    cohortMinPercent,
    cohortSearch,
    cohortSort,
  ])

  const reviewQueueAll = useMemo(
    () =>
      buildReviewQueueEntries({
        founders,
        weeks: weeksCatalog,
        allWeekRecords: allWeekRecordsMemo,
      }),
    [founders, weeksCatalog, allWeekRecordsMemo]
  )

  const reviewQueueCounts = useMemo(
    () => ({
      all: reviewQueueAll.length,
      needs_recommendation: reviewQueueAll.filter((e) => e.queueStage === 'needs_recommendation').length,
      submission_pending_review: reviewQueueAll.filter(
        (e) => e.queueStage === 'submission_pending_review'
      ).length,
      low_familiarity: reviewQueueAll.filter((e) => e.queueStage === 'low_familiarity').length,
      needs_attendance: reviewQueueAll.filter((e) => e.queueStage === 'needs_attendance').length,
      reviewed: reviewQueueAll.filter((e) => e.queueStage === 'reviewed').length,
    }),
    [reviewQueueAll]
  )

  const filteredReviewQueue = useMemo(
    () =>
      reviewQueueAll.filter((entry) => {
        if (reviewQueueStage !== 'all' && entry.queueStage !== reviewQueueStage) return false
        if (reviewQueueWeekFilter !== 'all' && entry.weekNumber !== Number(reviewQueueWeekFilter)) {
          return false
        }
        return matchesSearch(reviewQueueSearch, [
          entry.participantName,
          entry.company,
          entry.sector,
          `Week ${entry.weekNumber}`,
          entry.weekTitle,
          entry.consultingPillar,
        ])
      }),
    [reviewQueueAll, reviewQueueStage, reviewQueueWeekFilter, reviewQueueSearch]
  )

  const participantLookup = useMemo(() => {
    const map: Record<string, { name: string; company: string }> = {}
    for (const f of founders) map[f.id] = { name: f.name, company: f.company }
    return map
  }, [founders])

  const filteredAdminBookings = useMemo(
    () =>
      filterBookingsList(allBookingsMemo, {
        query: bookingSearch,
        bookingType: bookingTypeFilter,
        status: bookingStatusFilter,
        weekFilter: bookingWeekFilter,
        participantMap: participantLookup,
      }),
    [
      allBookingsMemo,
      bookingSearch,
      bookingTypeFilter,
      bookingStatusFilter,
      bookingWeekFilter,
      participantLookup,
    ]
  )

  const filteredWeeklyFeedback = useMemo(
    () =>
      allWeekRecordsMemo.filter((r) => {
        if (!r.feedback || feedbackScopeFilter === 'final') return false
        const avg = (r.feedback.materialRating + r.feedback.sessionRating + r.feedback.clarityRating) / 3
        if (feedbackToneFilter === 'attention' && avg > 3.5) return false
        if (feedbackToneFilter === 'positive' && avg <= 3.5) return false
        const founder = participantLookup[r.participantId]
        return matchesSearch(feedbackSearch, [
          founder?.name,
          founder?.company,
          `Week ${r.weekNumber}`,
          r.feedback.highlights,
          r.feedback.improvements,
        ])
      }),
    [allWeekRecordsMemo, feedbackScopeFilter, feedbackToneFilter, feedbackSearch, participantLookup]
  )

  const filteredFinalSurveys = useMemo(
    () =>
      allSurveysMemo.filter((s) => {
        if (feedbackScopeFilter === 'weekly') return false
        if (feedbackToneFilter === 'attention' && s.overallRating > 3) return false
        if (feedbackToneFilter === 'positive' && s.overallRating <= 3) return false
        const founder = participantLookup[s.participantId]
        return matchesSearch(feedbackSearch, [
          founder?.name,
          founder?.company,
          s.keyMilestonesAchieved,
          s.additionalComments,
        ])
      }),
    [allSurveysMemo, feedbackScopeFilter, feedbackToneFilter, feedbackSearch, participantLookup]
  )

  const resetCohortFilters = () => {
    setCohortQueueTab('all')
    setCohortSearch('')
    setCohortSector('all')
    setCohortStage('all')
    setCohortTermsFilter('all')
    setCohortSurveyFilter('all')
    setCohortMinPercent(0)
    setCohortSort('percent_desc')
  }

  const cohortChips: ActiveFilterChip[] = []
  if (cohortQueueTab !== 'all') {
    cohortChips.push({
      key: 'cq',
      label: `Queue: ${cohortQueueTab.replace('_', ' ')}`,
      onClear: () => setCohortQueueTab('all'),
    })
  }
  if (cohortSearch.trim()) {
    cohortChips.push({
      key: 'cs',
      label: `Search: "${cohortSearch.trim()}"`,
      onClear: () => setCohortSearch(''),
    })
  }
  if (cohortSector !== 'all') {
    cohortChips.push({ key: 'csec', label: `Sector: ${cohortSector}`, onClear: () => setCohortSector('all') })
  }
  if (cohortStage !== 'all') {
    cohortChips.push({ key: 'cstg', label: `Stage: ${cohortStage}`, onClear: () => setCohortStage('all') })
  }
  if (cohortTermsFilter !== 'all') {
    cohortChips.push({ key: 'cterm', label: `T&Cs: ${cohortTermsFilter}`, onClear: () => setCohortTermsFilter('all') })
  }
  if (cohortSurveyFilter !== 'all') {
    cohortChips.push({ key: 'csurv', label: `Survey: ${cohortSurveyFilter}`, onClear: () => setCohortSurveyFilter('all') })
  }
  if (cohortMinPercent > 0) {
    cohortChips.push({ key: 'cpct', label: `Min %: ≥ ${cohortMinPercent}%`, onClear: () => setCohortMinPercent(0) })
  }

  useEffect(() => {
    if (founders.length && !reviewFounderId) {
      setReviewFounderId(founders[0].id)
      setDmReplyTarget(founders[0].id)
    }
  }, [founders, reviewFounderId])

  useEffect(() => {
    if (!data) return
    setSimDate(data.settings.referenceDateOverride || '')
  }, [data?.settings.referenceDateOverride])

  useEffect(() => {
    const wk = weeksCatalog.find((w) => w.weekNumber === editWeekNum)
    if (!wk) return
    setEditTitle(wk.title)
    setEditDesc(wk.briefDescription)
    setEditAssignTitle(wk.assignment.title)
    setEditAssignBrief(wk.assignment.brief)
    setEditWsTitle(wk.workshop.title)
    setEditWsSummary(wk.workshop.summary)
    setEditWsJoinLink(wk.workshop.joinLink)
    setEditOutcomes((wk.learningOutcomes || []).join('\n'))
    setMatReplaceId('')
  }, [editWeekNum, weeksCatalog])

  useEffect(() => {
    if (!data?.adminData || !reviewFounderId) return
    const rec = data.adminData.allWeekRecords.find(
      (r) => r.participantId === reviewFounderId && r.weekNumber === reviewWeek
    )
    if (rec?.recommendation) {
      setRecSummary(rec.recommendation.summary)
      setRecStrengths(rec.recommendation.strengths.join('\n'))
      setRecActions(rec.recommendation.priorityActions.join('\n'))
    } else {
      setRecSummary('')
      setRecStrengths('')
      setRecActions('')
    }
  }, [reviewFounderId, reviewWeek, data?.adminData])

  if (!data) return null

  if (data.participant.role !== 'admin' || !data.adminData) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
        <h1 className="font-serif text-2xl font-bold">Program Team Access Only</h1>
        <p className="text-sm text-muted-foreground">
          This console is reserved for Sree, Panagiotis, and Eupnea program administrators.
        </p>
        <Link href="/" className="inline-block rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground">
          Return to Program Overview
        </Link>
      </div>
    )
  }

  const { allWeekRecords, allBookings, allDirectMessages, allFinalSurveys } = data.adminData

  const selectedFounderRecord = allWeekRecords.find(
    (r) => r.participantId === reviewFounderId && r.weekNumber === reviewWeek
  )

  const copyParticipantInvite = async (key: string, name: string, email: string, code: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://eupnea-accelerator-delivery.onrender.com'
    const text = `Hi ${name},\n\nYour private Eupnea Accelerator Portal account is ready:\nPortal URL: ${origin}\nEmail: ${email}\nAccess Code: ${code}\n\nPlease sign in with these details—only you can access your workspace.`
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(''), 2000)
    } catch {
      setCopiedKey('')
    }
  }

  const handleRegenerateCode = async (participantId: string) => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'regenerate_access_code', participantId }),
    })
    if (res.ok) await refresh()
  }

  const handleDeleteParticipant = async (participantId: string) => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_participant', participantId }),
    })
    if (res.ok) await refresh()
  }

  const toggleAttendance = async (field: 'mAttended' | 'wAttended', value: boolean) => {
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_participant_progress',
        participantId: reviewFounderId,
        weekNumber: reviewWeek,
        [field]: value,
      }),
    })
    await refresh()
  }

  const handleDraftWithAi = async () => {
    if (!reviewFounderId) return
    setAiDrafting(true)
    setReviewMsg('')
    setAiDraftSource('')
    try {
      const res = await fetch('/api/ai/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'admin_draft_recommendation',
          participantId: reviewFounderId,
          weekNumber: reviewWeek,
        }),
      })
      const json = (await res.json()) as {
        source?: string
        model?: string
        notice?: string
        data?: { summary?: string; strengths?: string[]; priorityActions?: string[] }
        error?: string
      }
      if (res.ok && json.data) {
        if (json.data.summary) setRecSummary(json.data.summary)
        if (json.data.strengths?.length) setRecStrengths(json.data.strengths.join('\n'))
        if (json.data.priorityActions?.length) setRecActions(json.data.priorityActions.join('\n'))
        setAiDraftSource(
          json.source === 'gemini-4-hydrogen'
            ? 'Drafted live via Gemini API (gemini-4-hydrogen)'
            : `Drafted via Eupnea Consulting Engine${json.notice ? ` (${json.notice})` : ''}`
        )
      } else {
        setAiDraftSource(json.error || 'Could not draft recommendation.')
      }
    } finally {
      setAiDrafting(false)
    }
  }

  const handlePublishRecommendation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!recSummary.trim()) return
    setReviewSaving(true)
    setReviewMsg('')
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_participant_progress',
          participantId: reviewFounderId,
          weekNumber: reviewWeek,
          recommendationSummary: recSummary,
          strengths: recStrengths,
          priorityActions: recActions,
        }),
      })
      if (res.ok) {
        setReviewMsg(`Published Week ${reviewWeek} Recommendations — tile ${reviewWeek}R is now complete!`)
        await refresh()
      }
    } finally {
      setReviewSaving(false)
    }
  }

  const handleSaveWeekContent = async (e: React.FormEvent) => {
    e.preventDefault()
    setCurrMsg('')
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_week_content',
        weekNumber: editWeekNum,
        title: editTitle,
        briefDescription: editDesc,
        assignmentTitle: editAssignTitle,
        assignmentBrief: editAssignBrief,
        workshopTitle: editWsTitle,
        workshopSummary: editWsSummary,
        workshopJoinLink: editWsJoinLink,
        learningOutcomes: editOutcomes,
      }),
    })
    if (res.ok) {
      setCurrMsg(`Saved updates for Week ${editWeekNum}.`)
      await refresh()
    }
  }

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!matTitle.trim() && !matReplaceId) return
    const fd = new FormData()
    fd.append('weekNumber', String(editWeekNum))
    if (matReplaceId) fd.append('replaceMaterialId', matReplaceId)
    fd.append('fileType', matFileType)
    fd.append('sessionType', matSessionType)
    fd.append('title', matTitle)
    fd.append('description', matDesc)
    fd.append('isCoreMaterial', String(matIsCore))
    if (matFile) fd.append('file', matFile)
    const res = await fetch('/api/admin', { method: 'POST', body: fd })
    if (res.ok) {
      setMatReplaceId('')
      setMatTitle('')
      setMatDesc('')
      setMatFile(null)
      setCurrMsg(`${matReplaceId ? 'Updated' : 'Published'} ${matSessionType} for Week ${editWeekNum}.`)
      await refresh()
    }
  }

  const handleDeleteWeekMaterial = async (materialId: string, title: string) => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_week_material', weekNumber: editWeekNum, materialId }),
    })
    if (res.ok) {
      setCurrMsg(`Removed "${title}" from Week ${editWeekNum}.`)
      await refresh()
    }
  }

  const handleSaveBookingLinks = async (e: React.FormEvent) => {
    e.preventDefault()
    setLinksSavedMsg('')
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_booking_links',
        workshopBookingLink: wsLink,
        mentoringBookingLink: mtLink,
      }),
    })
    if (res.ok) {
      setLinksSavedMsg('Booking links updated for all founders.')
      await refresh()
    }
  }

  const handleReleaseGuestSpeaker = async (e: React.FormEvent) => {
    e.preventDefault()
    setSpkMsgText('')
    if (spkFormat === 'qa') {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'release_guest_speaker_qa',
          name: spkName,
          role: spkRole || 'Guest Speaker',
          topic: spkTopic,
          date: spkDate,
          startTime: spkStart,
          endTime: spkEnd,
          targetParticipantId: spkTarget,
        }),
      })
      if (res.ok) {
        setSpkMsgText('Released Q&A session — Pending Calendar Confirmation added for founder(s).')
        setSpkName('')
        setSpkTopic('')
        await refresh()
      }
    } else {
      const targetId = spkTarget === 'all' ? founders[0]?.id : spkTarget
      if (!targetId) return
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'schedule_agreed_speaker_meeting',
          targetParticipantId: targetId,
          name: spkName,
          role: spkRole || 'Guest Speaker',
          topic: spkTopic,
          date: spkDate,
          startTime: spkStart,
          endTime: spkEnd,
        }),
      })
      if (res.ok) {
        setSpkMsgText('Confirmed 1-to-1 Guest Speaker meeting added directly to founder Calendar.')
        setSpkName('')
        setSpkTopic('')
        await refresh()
      }
    }
  }

  const handleSendSpeakerTimeMessage = async () => {
    const targetId = spkTarget === 'all' ? founders[0]?.id : spkTarget
    if (!targetId || !spkName.trim()) return
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'send_speaker_time_request',
        targetParticipantId: targetId,
        name: spkName,
        topic: spkTopic,
        proposedTimes: `${spkDate} (${spkStart}–${spkEnd} GMT)`,
      }),
    })
    if (res.ok) {
      setSpkMsgText('Sent Direct Message proposing convenient Guest Speaker times to founder.')
      await refresh()
    }
  }

  const handleAddCalendarEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_calendar_event',
        title: evtTitle,
        date: evtDate,
        category: evtCategory,
        host: evtHost || data.participant.name,
        description: evtDesc,
      }),
    })
    if (res.ok) {
      setEvtTitle('')
      setEvtDesc('')
      setCurrMsg('Added event to Cohort Calendar.')
      await refresh()
    }
  }

  const handleSetSimDate = async (val: string | null) => {
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'set_reference_date', referenceDateOverride: val }),
    })
    await refresh()
  }

  const handleSetRolloutMode = async (mode: 'auto' | 'open_all' | 'lock_schedule') => {
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'set_rollout_mode',
        rolloutMode: mode,
        rolloutLockDate: data?.settings.rolloutLockDate || '2026-12-07',
      }),
    })
    await refresh()
  }

  const handleSendAdminDm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dmReplyBody.trim() || !dmReplyTarget) return
    await fetch('/api/community', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'send_dm',
        targetParticipantId: dmReplyTarget,
        body: dmReplyBody,
      }),
    })
    setDmReplyBody('')
    await refresh()
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="rounded-3xl border border-teal/35 bg-card p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-teal">
              <Settings2 className="size-4" />
              Sree &amp; Panagiotis · Program Operations Console
            </span>
            <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
              Accelerator Operations &amp; Reporting Desk
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Onboard incoming founders, gradually populate weekly materials, verify workshop/mentoring attendance, publish Tuesday recommendations, and export cohort reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/api/admin?export=csv"
              className="inline-flex items-center gap-2 rounded-xl bg-teal px-4 py-2.5 text-xs font-bold text-white hover:opacity-90"
            >
              <Download className="size-4" />
              Export Cohort CSV Report
            </a>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'members' as const, label: 'Members, Onboarding & Complete Records', icon: UserPlus },
            { id: 'cohort' as const, label: 'Cohort Filter Matrix', icon: Users },
            { id: 'review' as const, label: 'Review, Attendance & Recommendations (R)', icon: Sparkles },
            { id: 'curriculum' as const, label: 'Populate Materials & Calendar', icon: BookOpen },
            { id: 'comms' as const, label: 'Bookings, Feedback & Messages', icon: MessageSquare },
          ].map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                  tab === item.id
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-background text-foreground hover:bg-muted'
                }`}
              >
                <Icon className="size-3.5" />
                {item.label}
              </button>
            )
          })}
        </div>

        {/* Review Testing Date Simulator & Rollout Lock Control */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-stone/60 px-4 py-3 text-xs lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div>
              <span className="font-bold text-foreground">Rollout Schedule &amp; Date Control: </span>
              <span className="text-muted-foreground">
                Active Date:{' '}
                <strong className="whitespace-nowrap font-mono text-primary">{data.referenceDate}</strong>
                {' · '}
                {data.isPreRollout ? (
                  <strong className="text-emerald-700 dark:text-emerald-300">
                    All 8 Weeks Open Today (Monday Lock starts {data.settings.rolloutLockDate || '2026-12-07'})
                  </strong>
                ) : (
                  <strong className="text-amber-700 dark:text-amber-300">
                    Monday Rollout Lock Active
                  </strong>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-muted-foreground">Platform Access Mode:</span>
              {(
                [
                  { id: 'open_all', label: 'Unlock All Areas (Pre-Rollout)' },
                  { id: 'lock_schedule', label: 'Lock Schedule Now (Rollout)' },
                  { id: 'auto', label: 'Auto Date Schedule' },
                ] as const
              ).map((m) => {
                const activeMode = (data.settings.rolloutMode || 'open_all') === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => void handleSetRolloutMode(m.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      activeMode
                        ? 'bg-teal text-white'
                        : 'border border-border bg-card text-foreground hover:bg-muted'
                    }`}
                  >
                    {m.label}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              type="date"
              value={simDate}
              onChange={(e) => setSimDate(e.target.value)}
              className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => void handleSetSimDate(simDate || '2026-12-07')}
              className="rounded-lg bg-primary px-3 py-1 font-bold text-primary-foreground cursor-pointer"
            >
              Apply Test Date
            </button>
            {data.settings.referenceDateOverride && (
              <button
                type="button"
                onClick={() => void handleSetSimDate(null)}
                className="rounded-lg border border-border bg-card px-3 py-1 font-semibold cursor-pointer"
              >
                Reset to Live Today
              </button>
            )}
          </div>
        </div>
      </section>

      {/* NEW DEDICATED SECTION: Member Onboarding, Credentials & Full 360° Score + Record Inspector */}
      {tab === 'members' && (
        <AdminMembersRecords
          founders={founders}
          weeksCatalog={weeksCatalog}
          allWeekRecords={allWeekRecordsMemo}
          allBookings={allBookingsMemo}
          allDirectMessages={data.adminData.allDirectMessages}
          allFinalSurveys={allSurveysMemo}
          allPartnerRequests={allPartnerRequests}
          allPartnerInterests={allPartnerInterests}
          onRefresh={refresh}
        />
      )}

      {/* TAB 1: Cohort Matrix */}
      {tab === 'cohort' && (
        <section className="space-y-5">
          {/* Cohort Multi-Facet Filter Console */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <QueueTabsBar<CohortQueueTab>
                active={cohortQueueTab}
                onChange={setCohortQueueTab}
                tabs={
                  [
                    { id: 'all', label: 'All Founders', count: cohortQueueCounts.all, tone: 'cerulean' },
                    { id: 'needs_action', label: 'Needs Action', count: cohortQueueCounts.needs_action, tone: 'amber' },
                    { id: 'at_risk', label: 'At-Risk (<40%)', count: cohortQueueCounts.at_risk, tone: 'rose' },
                    { id: 'terms_pending', label: 'T&Cs Pending', count: cohortQueueCounts.terms_pending, tone: 'neutral' },
                    { id: 'complete', label: '100% Complete', count: cohortQueueCounts.complete, tone: 'teal' },
                  ] as QueueTabItem<CohortQueueTab>[]
                }
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerCsvDownload(
                      `eupnea-filtered-cohort-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Name', 'Email', 'Company', 'Sector', 'Stage', 'Start Date', 'T&Cs Accepted', 'Overall %', 'Completed Weeks'],
                      filteredFounders.map((f) => [
                        f.name,
                        f.email,
                        f.company,
                        f.sector,
                        f.stage,
                        f.startDate,
                        f.termsAcceptedAt ? 'Yes' : 'Pending',
                        `${f.overallPercent}%`,
                        `${f.completedWeeksCount}/8`,
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal/40 bg-surface-sage/70 px-3 py-1.5 text-xs font-bold text-teal hover:opacity-90 cursor-pointer"
                >
                  <Download className="size-3.5" />
                  Export Filtered CSV ({filteredFounders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowCohortFilters((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary transition cursor-pointer"
                >
                  <Filter className="size-3.5 text-primary" />
                  {showCohortFilters ? 'Hide Filters' : 'Detailed Filters'}
                </button>
              </div>
            </div>

            {showCohortFilters && (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <FilterGroupCard
                  stepLabel="1. Founder & Startup"
                  title="Identity & Vertical"
                  subtitle="Search, Sector, Stage"
                  accent="cerulean"
                >
                  <FilterField label="Search Founder, Startup, or Email">
                    <FilterSearchInput
                      value={cohortSearch}
                      onChange={setCohortSearch}
                      placeholder="e.g. Elena, Veridian, FinTech..."
                    />
                  </FilterField>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <FilterField label="Sector">
                      <FilterSelect
                        value={cohortSector}
                        onChange={setCohortSector}
                        options={[
                          { value: 'all', label: 'All Sectors' },
                          ...uniqueCohortSectors.map((s) => ({ value: s, label: s })),
                        ]}
                      />
                    </FilterField>
                    <FilterField label="Stage">
                      <FilterSelect
                        value={cohortStage}
                        onChange={setCohortStage}
                        options={[
                          { value: 'all', label: 'All Stages' },
                          ...uniqueCohortStages.map((s) => ({ value: s, label: s })),
                        ]}
                      />
                    </FilterField>
                  </div>
                </FilterGroupCard>

                <FilterGroupCard
                  stepLabel="2. Compliance"
                  title="T&Cs & Final Survey"
                  subtitle="Enrollment Readiness"
                  accent="teal"
                >
                  <FilterField label="Terms & Conditions Status">
                    <FilterSelect
                      value={cohortTermsFilter}
                      onChange={(v) => setCohortTermsFilter(v as 'all' | 'signed' | 'pending')}
                      options={[
                        { value: 'all', label: 'All T&Cs States' },
                        { value: 'signed', label: 'Signed & Downloaded' },
                        { value: 'pending', label: 'Signature Pending' },
                      ]}
                    />
                  </FilterField>
                  <FilterField label="Final Program Survey Status">
                    <FilterSelect
                      value={cohortSurveyFilter}
                      onChange={(v) => setCohortSurveyFilter(v as 'all' | 'submitted' | 'pending')}
                      options={[
                        { value: 'all', label: 'All Survey States' },
                        { value: 'submitted', label: 'Final Survey Submitted' },
                        { value: 'pending', label: 'Survey Not Submitted' },
                      ]}
                    />
                  </FilterField>
                </FilterGroupCard>

                <FilterGroupCard
                  stepLabel="3. Performance"
                  title="Progress Band & Sort"
                  subtitle="Calibration"
                  accent="ink"
                >
                  <FilterField label={`Minimum Overall Program %: ${cohortMinPercent}%`}>
                    <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-1.5">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={10}
                        value={cohortMinPercent}
                        onChange={(e) => setCohortMinPercent(Number(e.target.value))}
                        aria-label="Minimum founder completion percentage"
                        className="w-full accent-[#0D7A6F] cursor-pointer"
                      />
                      <span className="w-10 shrink-0 text-right font-mono text-xs font-bold text-teal">
                        {cohortMinPercent}%
                      </span>
                    </div>
                  </FilterField>
                  <FilterField label="Sort Cohort By">
                    <FilterSelect
                      value={cohortSort}
                      onChange={(v) =>
                        setCohortSort(v as 'percent_desc' | 'percent_asc' | 'name_asc' | 'start_asc')
                      }
                      options={[
                        { value: 'percent_desc', label: 'Highest % First' },
                        { value: 'percent_asc', label: 'Lowest % First (At-Risk Priority)' },
                        { value: 'start_asc', label: 'Intake Start Date' },
                        { value: 'name_asc', label: 'Founder Name (A → Z)' },
                      ]}
                    />
                  </FilterField>
                </FilterGroupCard>
              </div>
            )}

            <ActiveFiltersSummary
              matchedCount={filteredFounders.length}
              totalCount={founders.length}
              entityLabel="Founders"
              chips={cohortChips}
              onResetAll={resetCohortFilters}
              rightExtra={
                <span className="font-mono text-[11px] text-muted-foreground">
                  Avg Filtered Completion:{' '}
                  <strong className="text-foreground">
                    {filteredFounders.length
                      ? Math.round(
                          filteredFounders.reduce((sum, f) => sum + f.overallPercent, 0) /
                            filteredFounders.length
                        )
                      : 0}
                    %
                  </strong>
                </span>
              }
            />
          </div>

          <div className="min-w-0 rounded-2xl border border-border bg-card p-6 space-y-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold text-foreground">
                Participating Founders Progress Matrix ({filteredFounders.length} of {founders.length})
              </h2>
              <button
                type="button"
                onClick={() => setTab('members')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <UserPlus className="size-3.5" />
                Add Member &amp; View Complete Records →
              </button>
            </div>
              {filteredFounders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-6 text-center space-y-2">
                  <p className="text-sm font-bold text-foreground">No founders match the active cohort filters.</p>
                  <button
                    type="button"
                    onClick={resetCohortFilters}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset Filters
                  </button>
                </div>
              ) : (
                <>
                  {/* Mobile / Phone Card Stack */}
                  <div className="space-y-3 md:hidden">
                    {filteredFounders.map((f) => (
                      <div
                        key={`mob-${f.id}`}
                        className="rounded-xl border border-border bg-background/60 p-3.5 text-xs space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-foreground truncate">{f.name}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {f.company} · {f.email}
                            </p>
                            <p className="font-mono text-[10px] text-primary truncate">ID: {f.id}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-teal">
                            {f.overallPercent}%
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground">
                            Start: <strong className="text-foreground">{f.startDate}</strong>
                          </span>
                          <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300">
                            Code: {f.accessCode ?? 'Hidden'}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          {f.accessCode && (
                            <button
                              type="button"
                              onClick={() =>
                                void copyParticipantInvite(f.id, f.name, f.email, f.accessCode || '')
                              }
                              className="inline-flex items-center justify-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 py-1.5 text-[11px] font-bold text-sky-700 dark:text-sky-300 cursor-pointer"
                            >
                              {copiedKey === f.id ? <Check className="size-3" /> : <Copy className="size-3" />}
                              {copiedKey === f.id ? 'Copied' : 'Invite'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleRegenerateCode(f.id)}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-card py-1.5 text-[11px] font-semibold cursor-pointer"
                          >
                            <KeyRound className="size-3" />
                            Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteParticipant(f.id)}
                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 py-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="size-3" />
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full min-w-[740px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-[11px] font-mono text-muted-foreground">
                      <th className="py-2 pr-3">Founder / Startup &amp; User ID</th>
                      <th className="py-2 px-2">Start</th>
                      <th className="py-2 px-2">Access Code</th>
                      <th className="py-2 px-2">W1–W8 %</th>
                      <th className="py-2 px-2">Overall</th>
                      <th className="py-2 pl-2 text-right">Credentials</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {filteredFounders.map((f) => (
                      <tr key={f.id}>
                        <td className="py-3 pr-3">
                          <p className="font-bold text-foreground">{f.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {f.company} · {f.email}
                          </p>
                          <p className="font-mono text-[10px] text-primary">ID: {f.id}</p>
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap font-mono text-[11px]">{f.startDate}</td>
                        <td className="py-3 px-2">
                          <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300">
                            {f.accessCode ?? 'Hidden'}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex gap-1">
                            {f.weekSummaries.map((ws) => (
                              <span
                                key={ws.weekNumber}
                                title={`Week ${ws.weekNumber}: ${ws.percent}%`}
                                className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                  ws.percent === 100
                                    ? 'bg-teal text-white'
                                    : ws.percent > 0
                                      ? 'bg-primary/15 text-primary'
                                      : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                {ws.percent}%
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-2 font-mono font-bold text-teal">{f.overallPercent}%</td>
                        <td className="py-3 pl-2 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {f.accessCode && (
                              <button
                                type="button"
                                onClick={() =>
                                  void copyParticipantInvite(f.id, f.name, f.email, f.accessCode || '')
                                }
                                title="Copy private login invite"
                                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-[10px] font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 cursor-pointer"
                              >
                                {copiedKey === f.id ? <Check className="size-3" /> : <Copy className="size-3" />}
                                {copiedKey === f.id ? 'Copied' : 'Invite'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleRegenerateCode(f.id)}
                              title="Issue new access code"
                              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 text-[10px] font-semibold hover:border-amber-400 cursor-pointer"
                            >
                              <KeyRound className="size-3" />
                              Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteParticipant(f.id)}
                              title="Revoke participant account"
                              className="inline-flex items-center rounded-lg border border-rose-500/35 bg-rose-500/10 p-1 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                  </div>
                </>
              )}
          </div>
        </section>
      )}

      {/* TAB 2: Review Submissions, Mark Attendance & Publish Consulting Recommendations (R) */}
      {tab === 'review' && (
        <section className="space-y-5">
          {/* Eupnea 6-State Review Queue Bar */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
                  Eupnea Review Queue Engine
                </p>
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Founder Submission &amp; Recommendation Queue
                </h2>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">
                Click any queue card below to inspect files and publish XR recommendations
              </span>
            </div>

            <QueueTabsBar<ReviewQueueStage>
              active={reviewQueueStage}
              onChange={setReviewQueueStage}
              tabs={
                [
                  { id: 'all', label: 'All Queue Items', count: reviewQueueCounts.all, tone: 'cerulean' },
                  { id: 'needs_recommendation', label: 'Ready for 1R Review', count: reviewQueueCounts.needs_recommendation, tone: 'amber' },
                  { id: 'submission_pending_review', label: 'Submitted (Needs W)', count: reviewQueueCounts.submission_pending_review, tone: 'neutral' },
                  { id: 'low_familiarity', label: 'Low Familiarity (<3.5)', count: reviewQueueCounts.low_familiarity, tone: 'rose' },
                  { id: 'needs_attendance', label: 'Active / Attendance Open', count: reviewQueueCounts.needs_attendance, tone: 'neutral' },
                  { id: 'reviewed', label: '1R Published', count: reviewQueueCounts.reviewed, tone: 'teal' },
                ] as QueueTabItem<ReviewQueueStage>[]
              }
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <FilterSearchInput
                value={reviewQueueSearch}
                onChange={setReviewQueueSearch}
                placeholder="Search founder, startup, or pillar..."
              />
              <FilterSelect
                value={reviewQueueWeekFilter}
                onChange={setReviewQueueWeekFilter}
                options={[
                  { value: 'all', label: 'All Program Weeks (1–8)' },
                  ...[1, 2, 3, 4, 5, 6, 7, 8].map((w) => ({
                    value: String(w),
                    label: `Week ${w} Only`,
                  })),
                ]}
              />
              <div className="flex items-center justify-between rounded-lg border border-border bg-surface-stone/60 px-3 py-1.5 text-xs">
                <span className="font-mono text-[11px] font-semibold text-primary">
                  {filteredReviewQueue.length} of {reviewQueueAll.length} Queue Items
                </span>
                {(reviewQueueStage !== 'all' || reviewQueueSearch || reviewQueueWeekFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setReviewQueueStage('all')
                      setReviewQueueSearch('')
                      setReviewQueueWeekFilter('all')
                    }}
                    className="font-mono text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {filteredReviewQueue.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 max-h-52 overflow-y-auto pr-1">
                {filteredReviewQueue.map((entry) => {
                  const isSelected =
                    entry.participantId === reviewFounderId && entry.weekNumber === reviewWeek
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => {
                        setReviewFounderId(entry.participantId)
                        setReviewWeek(entry.weekNumber)
                      }}
                      className={`text-left rounded-xl border p-3 text-xs transition cursor-pointer ${
                        isSelected
                          ? 'border-primary bg-surface-mist/70 shadow-xs'
                          : 'border-border bg-background/70 hover:border-primary/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-primary">
                          Week {entry.weekNumber}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                            entry.queueStage === 'reviewed'
                              ? 'bg-teal/15 text-teal'
                              : entry.queueStage === 'needs_recommendation'
                                ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : entry.queueStage === 'low_familiarity'
                                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                  : 'bg-surface-stone text-muted-foreground'
                          }`}
                        >
                          {entry.queueStage.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="mt-1 font-bold text-foreground truncate">{entry.participantName}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {entry.company} · {entry.hasSubmission ? 'SA Submitted' : 'SA Open'} ·{' '}
                        {entry.avgFamiliarity !== null ? `${entry.avgFamiliarity}/5` : 'No Q'}
                      </p>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="block text-xs font-bold mb-1.5">Select Participant</label>
                <select
                  value={reviewFounderId}
                  onChange={(e) => setReviewFounderId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
                >
                  {founders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} — {f.company}
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-bold mb-1.5">Select Program Week</label>
                <select
                  value={reviewWeek}
                  onChange={(e) => setReviewWeek(Number(e.target.value))}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
                >
                  {weeksCatalog.map((w) => (
                    <option key={w.weekNumber} value={w.weekNumber}>
                      Week {w.weekNumber}: {w.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

          {/* Attendance Toggles & Submissions Inspector */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 rounded-xl border border-border bg-background/60 p-4 lg:col-span-5">
              <h3 className="text-sm font-bold text-foreground">
                Attendance &amp; Submission Status (Week {reviewWeek})
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void toggleAttendance('mAttended', !selectedFounderRecord?.mAttended)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                    selectedFounderRecord?.mAttended
                      ? 'border-teal bg-teal text-white'
                      : 'border-border bg-card text-foreground'
                  }`}
                >
                  {reviewWeek}M* Mentoring: {selectedFounderRecord?.mAttended ? 'Attended ✓' : 'Mark Attended'}
                </button>
                <button
                  type="button"
                  onClick={() => void toggleAttendance('wAttended', !selectedFounderRecord?.wAttended)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                    selectedFounderRecord?.wAttended
                      ? 'border-teal bg-teal text-white'
                      : 'border-border bg-card text-foreground'
                  }`}
                >
                  {reviewWeek}W Workshop: {selectedFounderRecord?.wAttended ? 'Attended ✓' : 'Mark Attended'}
                </button>
              </div>

              <div className="border-t border-border pt-3 text-xs space-y-2">
                <p className="font-bold">
                  Questionnaire Familiarity:{' '}
                  {selectedFounderRecord?.questionnaireResponse
                    ? `${selectedFounderRecord.questionnaireResponse.averageFamiliarity} / 5.0`
                    : 'Not submitted yet'}
                </p>

                <p className="font-bold">Assignment Submissions ({selectedFounderRecord?.submissions.length ?? 0}):</p>
                {selectedFounderRecord?.submissions.map((sub) => (
                  <div key={sub.id} className="rounded-lg border border-border bg-card p-2.5 space-y-1">
                    <p className="font-bold">{sub.title}</p>
                    {sub.notes && <p className="text-muted-foreground">{sub.notes}</p>}
                    <div className="flex flex-wrap gap-2">
                      {sub.storedFileName && (
                        <a
                          href={`/api/downloads/submission/${sub.storedFileName}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          Download File ({sub.fileName})
                        </a>
                      )}
                      {sub.presentationUrl && (
                        <a
                          href={sub.presentationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-primary hover:underline"
                        >
                          Open Link
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Publish Recommendations Form (XR) + Eupnea AI Draft Copilot */}
            <form onSubmit={handlePublishRecommendation} className="min-w-0 space-y-3.5 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-serif text-xl font-bold text-foreground">
                    Publish Consulting Recommendations ({reviewWeek}R)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Publishing recommendations marks tile <strong>{reviewWeek}R</strong> complete on the founder’s dashboard.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={aiDrafting || !reviewFounderId}
                  onClick={() => void handleDraftWithAi()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-surface-mist px-3 py-2 text-xs font-bold text-primary hover:border-primary disabled:opacity-60 cursor-pointer shrink-0"
                >
                  <Wand2 className="size-3.5" />
                  {aiDrafting ? 'Drafting via AI...' : `Draft ${reviewWeek}R with Gemini AI`}
                </button>
              </div>
              {aiDraftSource && (
                <p className="rounded-lg border border-primary/20 bg-surface-mist/50 px-3 py-1.5 font-mono text-[11px] text-primary">
                  {aiDraftSource}
                </p>
              )}

              <div>
                <label className="block text-xs font-bold mb-1">Executive Advisory Summary</label>
                <textarea
                  rows={3}
                  required
                  value={recSummary}
                  onChange={(e) => setRecSummary(e.target.value)}
                  placeholder="Tailored synthesis of their Week assignment and Friday workshop..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold mb-1">Key Strengths (one per line)</label>
                  <textarea
                    rows={3}
                    value={recStrengths}
                    onChange={(e) => setRecStrengths(e.target.value)}
                    placeholder="Clear unit economics&#10;Compelling buyer interviews"
                    className="w-full rounded-xl border border-border bg-background p-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Priority Actions (one per line)</label>
                  <textarea
                    rows={3}
                    value={recActions}
                    onChange={(e) => setRecActions(e.target.value)}
                    placeholder="Focus Week +1 on Tier-2 ICP&#10;Book Microsoft clinic"
                    className="w-full rounded-xl border border-border bg-background p-3 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={reviewSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                >
                  <CheckCircle2 className="size-3.5" />
                  {reviewSaving ? 'Publishing...' : `Publish ${reviewWeek}R Recommendations`}
                </button>
                {reviewMsg && <span className="text-xs font-bold text-teal">{reviewMsg}</span>}
              </div>
            </form>
          </div>
          </div>
        </section>
      )}

      {/* TAB 3: Populate Curriculum, Materials & Calendar */}
      {tab === 'curriculum' && (
        <section className="space-y-6">
          {currMsg && (
            <div className="rounded-xl border border-teal/40 bg-surface-sage p-3 text-xs font-bold text-teal">
              {currMsg}
            </div>
          )}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Edit Week Content */}
            <form
              onSubmit={handleSaveWeekContent}
              className="rounded-2xl border border-border bg-card p-6 space-y-3.5 lg:col-span-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-bold">Edit Week Copy &amp; Brief</h2>
                <select
                  value={editWeekNum}
                  onChange={(e) => setEditWeekNum(Number(e.target.value))}
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-bold"
                >
                  {weeksCatalog.map((w) => (
                    <option key={w.weekNumber} value={w.weekNumber}>
                      Week {w.weekNumber}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Week Title"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
              />
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Brief Description"
                className="w-full rounded-xl border border-border bg-background p-3 text-xs"
              />
              <input
                type="text"
                value={editAssignTitle}
                onChange={(e) => setEditAssignTitle(e.target.value)}
                placeholder="Assignment Title"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={editAssignBrief}
                onChange={(e) => setEditAssignBrief(e.target.value)}
                placeholder="Assignment Brief"
                className="w-full rounded-xl border border-border bg-background p-3 text-xs"
              />
              <div className="border-t border-border pt-3 space-y-2.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-teal">
                  Workshop Content &amp; Live Meeting Details
                </p>
                <input
                  type="text"
                  value={editWsTitle}
                  onChange={(e) => setEditWsTitle(e.target.value)}
                  placeholder="Workshop Title"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={editWsSummary}
                  onChange={(e) => setEditWsSummary(e.target.value)}
                  placeholder="Workshop agenda / summary..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-xs"
                />
                <input
                  type="url"
                  value={editWsJoinLink}
                  onChange={(e) => setEditWsJoinLink(e.target.value)}
                  placeholder="Live Workshop Meeting URL (Zoom / Google Meet)"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 font-mono text-xs"
                />
                <textarea
                  rows={3}
                  value={editOutcomes}
                  onChange={(e) => setEditOutcomes(e.target.value)}
                  placeholder="Key Learning Outcomes (1 per line)"
                  className="w-full rounded-xl border border-border bg-background p-3 text-xs"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground cursor-pointer"
              >
                Save Week {editWeekNum} Details
              </button>
            </form>

            {/* Upload / Replace Material + Add Calendar Event */}
            <div className="space-y-6 lg:col-span-6">
              <form
                onSubmit={handleAddMaterial}
                className="rounded-2xl border border-border bg-card p-6 space-y-3"
              >
                <h2 className="inline-flex items-center gap-2 font-serif text-lg font-bold">
                  <FileUp className="size-4 text-primary" />
                  Upload Week {editWeekNum} Materials (Workshops, Mentoring &amp; Pack)
                </h2>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={matSessionType}
                    onChange={(e) =>
                      setMatSessionType(
                        e.target.value as 'General Week Pack' | 'Workshop Material' | 'Mentoring Material'
                      )
                    }
                    className="rounded-xl border border-indigo-400/60 bg-indigo-500/10 px-3 py-2 text-xs font-bold text-foreground"
                  >
                    <option value="Workshop Material">For: Workshop Material</option>
                    <option value="Mentoring Material">For: Mentoring Session Material</option>
                    <option value="General Week Pack">For: General Week Pack</option>
                  </select>
                  <select
                    value={matReplaceId}
                    onChange={(e) => {
                      const id = e.target.value
                      setMatReplaceId(id)
                      const wk = weeksCatalog.find((w) => w.weekNumber === editWeekNum)
                      const existing = wk?.downloads.find((d) => d.id === id)
                      if (existing) {
                        setMatTitle(existing.title)
                        setMatDesc(existing.description)
                        setMatFileType(existing.fileType)
                        setMatSessionType(existing.sessionType || 'General Week Pack')
                        setMatIsCore(existing.isCoreMaterial)
                      }
                    }}
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold"
                  >
                    <option value="">+ Add New Material Item</option>
                    {(weeksCatalog.find((w) => w.weekNumber === editWeekNum)?.downloads ?? []).map((d) => (
                      <option key={d.id} value={d.id}>
                        Replace: {d.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={matFileType}
                    onChange={(e) =>
                      setMatFileType(
                        e.target.value as
                          | 'PDF Guide'
                          | 'Workbook'
                          | 'Deck Template'
                          | 'Checklist'
                          | 'Slides / Deck'
                      )
                    }
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold"
                  >
                    <option value="PDF Guide">PDF Guide</option>
                    <option value="Slides / Deck">Slides / Deck (PPTX/PDF)</option>
                    <option value="Workbook">Workbook</option>
                    <option value="Deck Template">Deck Template</option>
                    <option value="Checklist">Checklist</option>
                  </select>
                </div>
                <input
                  type="text"
                  required={!matReplaceId}
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="Document Title (e.g., Week 1 Workshop Slides & Workbook)"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={matDesc}
                  onChange={(e) => setMatDesc(e.target.value)}
                  placeholder="Short description..."
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
                />
                <input
                  type="file"
                  onChange={(e) => setMatFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-muted-foreground"
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={matIsCore}
                    onChange={(e) => setMatIsCore(e.target.checked)}
                  />
                  <span>Downloading this file completes Core Material tile ({editWeekNum}DD)</span>
                </label>
                <button
                  type="submit"
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground cursor-pointer"
                >
                  {matReplaceId ? 'Save & Replace Material' : 'Publish Material'}
                </button>

                <div className="border-t border-border pt-3 space-y-1.5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Current Week {editWeekNum} Materials
                  </p>
                  {(weeksCatalog.find((w) => w.weekNumber === editWeekNum)?.downloads ?? []).map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-background/60 px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="truncate font-medium">
                        <span className="mr-1.5 rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-700 dark:text-indigo-300">
                          {d.sessionType || 'Week Pack'}
                        </span>
                        [{d.fileType}] {d.title} ({d.fileSize})
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteWeekMaterial(d.id, d.title)}
                        className="shrink-0 text-rose-500 hover:underline font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </form>

              {/* Separate Booking Links Manager */}
              <form
                onSubmit={handleSaveBookingLinks}
                className="rounded-2xl border border-border bg-card p-6 space-y-3"
              >
                <h2 className="font-serif text-lg font-bold text-foreground">
                  Workshop &amp; Mentoring Booking Links (Fridays / Wed Holiday &amp; Tue–Thu)
                </h2>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold">
                    Workshop Booking Link (Specific Fridays Only)
                  </label>
                  <input
                    type="url"
                    required
                    value={wsLink}
                    onChange={(e) => setWsLink(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold">
                    Mentoring Booking Link (Wednesdays &amp; Thursdays Only)
                  </label>
                  <input
                    type="url"
                    required
                    value={mtLink}
                    onChange={(e) => setMtLink(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground cursor-pointer"
                  >
                    Save Booking Links
                  </button>
                  {linksSavedMsg && <span className="text-xs font-bold text-teal">{linksSavedMsg}</span>}
                </div>
              </form>

              {/* Guest Speaker Release & Agreed 1-to-1 Coordination */}
              <form
                onSubmit={handleReleaseGuestSpeaker}
                className="rounded-2xl border border-border bg-card p-6 space-y-3"
              >
                <h2 className="inline-flex items-center gap-2 font-serif text-lg font-bold">
                  <CalendarPlus className="size-4 text-teal" />
                  Release Guest Speaker Session (1–2 Weeks Prior)
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Choose <strong>Q&amp;A Session</strong> to push a Pending Attendance confirmation into founders’ calendars, or use <strong>1-to-1 Meeting</strong> to message a founder for convenient times and book once agreed.
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <select
                    value={spkFormat}
                    onChange={(e) => setSpkFormat(e.target.value as 'qa' | 'one_on_one')}
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  >
                    <option value="qa">Q&amp;A Session (Pending Calendar Confirm)</option>
                    <option value="one_on_one">Non-Q&amp;A 1-to-1 Meeting (Agreed Time)</option>
                  </select>
                  <select
                    value={spkTarget}
                    onChange={(e) => setSpkTarget(e.target.value)}
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  >
                    {spkFormat === 'qa' && <option value="all">All Active Cohort Founders</option>}
                    {founders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.company})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={spkName}
                    onChange={(e) => setSpkName(e.target.value)}
                    placeholder="Guest Speaker Full Name"
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={spkRole}
                    onChange={(e) => setSpkRole(e.target.value)}
                    placeholder="Role / Company"
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={spkTopic}
                  onChange={(e) => setSpkTopic(e.target.value)}
                  placeholder="Guest Speaker Session Topic..."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="date"
                    value={spkDate}
                    onChange={(e) => setSpkDate(e.target.value)}
                    className="rounded-xl border border-border bg-background px-2.5 py-2 font-mono text-xs"
                  />
                  <input
                    type="time"
                    value={spkStart}
                    onChange={(e) => setSpkStart(e.target.value)}
                    className="rounded-xl border border-border bg-background px-2.5 py-2 font-mono text-xs"
                  />
                  <input
                    type="time"
                    value={spkEnd}
                    onChange={(e) => setSpkEnd(e.target.value)}
                    className="rounded-xl border border-border bg-background px-2.5 py-2 font-mono text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-teal px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    {spkFormat === 'qa'
                      ? 'Release Q&A (Add Pending Booking)'
                      : 'Add Agreed 1-to-1 Booking to Calendar'}
                  </button>
                  {spkFormat === 'one_on_one' && (
                    <button
                      type="button"
                      onClick={() => void handleSendSpeakerTimeMessage()}
                      className="rounded-xl border border-primary bg-surface-mist px-3 py-2 text-xs font-bold text-primary cursor-pointer"
                    >
                      Message Founder First
                    </button>
                  )}
                </div>
                {spkMsgText && <p className="text-xs font-bold text-teal">{spkMsgText}</p>}
              </form>

              <form
                onSubmit={handleAddCalendarEvent}
                className="rounded-2xl border border-border bg-card p-6 space-y-3"
              >
                <h2 className="inline-flex items-center gap-2 font-serif text-lg font-bold">
                  <CalendarPlus className="size-4 text-teal" />
                  Add Guest Speaker / Clinic to Calendar
                </h2>
                <input
                  type="text"
                  required
                  value={evtTitle}
                  onChange={(e) => setEvtTitle(e.target.value)}
                  placeholder="Session Title"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={evtDate}
                    onChange={(e) => setEvtDate(e.target.value)}
                    className="rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs"
                  />
                  <select
                    value={evtCategory}
                    onChange={(e) =>
                      setEvtCategory(e.target.value as 'guest_speaker' | 'workshop' | 'partner_clinic')
                    }
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  >
                    <option value="guest_speaker">Guest Speaker</option>
                    <option value="partner_clinic">Partner Clinic</option>
                    <option value="workshop">Workshop</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={evtHost}
                  onChange={(e) => setEvtHost(e.target.value)}
                  placeholder="Speaker or Host Name"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={evtDesc}
                  onChange={(e) => setEvtDesc(e.target.value)}
                  placeholder="Session summary"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-teal px-4 py-2 text-xs font-bold text-white"
                >
                  Add to Program Calendar
                </button>
              </form>
            </div>
          </div>
          <AdminProgramControls
            founders={founders}
            partners={data.partners}
            surveyConfig={data.settings.surveyConfig}
            onRefresh={refresh}
          />
        </section>
      )}

      {/* TAB 4: Bookings, Feedback & Direct Messages */}
      {tab === 'comms' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 lg:col-span-6">
            {/* All Bookings + Detailed Filter Bar */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-bold">
                  All Participant Bookings ({filteredAdminBookings.length} / {allBookings.length})
                </h2>
                {(bookingSearch || bookingTypeFilter !== 'all' || bookingStatusFilter !== 'all' || bookingWeekFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setBookingSearch('')
                      setBookingTypeFilter('all')
                      setBookingStatusFilter('all')
                      setBookingWeekFilter('all')
                    }}
                    className="font-mono text-[11px] text-primary hover:underline cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <FilterSearchInput
                  value={bookingSearch}
                  onChange={setBookingSearch}
                  placeholder="Search founder, event, host..."
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <FilterSelect
                    value={bookingTypeFilter}
                    onChange={setBookingTypeFilter}
                    options={[
                      { value: 'all', label: 'All Types' },
                      { value: 'workshop', label: 'Workshop' },
                      { value: 'mentoring', label: 'Mentoring' },
                      { value: 'guest_speaker', label: 'Speaker' },
                      { value: 'partner_clinic', label: 'Partner' },
                    ]}
                  />
                  <FilterSelect
                    value={bookingStatusFilter}
                    onChange={setBookingStatusFilter}
                    options={[
                      { value: 'all', label: 'All Status' },
                      { value: 'Confirmed', label: 'Confirmed' },
                      { value: 'Attended', label: 'Attended' },
                      { value: 'Cancelled', label: 'Cancelled' },
                    ]}
                  />
                  <FilterSelect
                    value={bookingWeekFilter}
                    onChange={setBookingWeekFilter}
                    options={[
                      { value: 'all', label: 'All Wks' },
                      ...[1, 2, 3, 4, 5, 6, 7, 8].map((w) => ({
                        value: String(w),
                        label: `W${w}`,
                      })),
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {filteredAdminBookings.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                    No bookings match these filters.
                  </p>
                ) : (
                  filteredAdminBookings.map((b) => {
                    const founder = founders.find((f) => f.id === b.participantId)
                    return (
                      <div key={b.id} className="rounded-xl border border-border bg-background/60 p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-foreground">
                            {founder?.name || b.participantId} · {b.title}
                          </span>
                          <span className="rounded bg-surface-mist px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                            {b.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {formatShortDate(b.date)} · {b.timeLabel} · {b.topicNotes}
                        </p>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Feedback & Final Surveys + Detailed Filters */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-bold">
                  Collected Feedback &amp; Final Surveys ({filteredWeeklyFeedback.length + filteredFinalSurveys.length})
                </h2>
                {(feedbackSearch || feedbackToneFilter !== 'all' || feedbackScopeFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackSearch('')
                      setFeedbackToneFilter('all')
                      setFeedbackScopeFilter('all')
                    }}
                    className="font-mono text-[11px] text-primary hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <FilterSearchInput
                  value={feedbackSearch}
                  onChange={setFeedbackSearch}
                  placeholder="Search founder or notes..."
                />
                <FilterSelect
                  value={feedbackToneFilter}
                  onChange={(v) => setFeedbackToneFilter(v as 'all' | 'attention' | 'positive')}
                  options={[
                    { value: 'all', label: 'All Ratings' },
                    { value: 'attention', label: 'Needs Attention (≤3.5)' },
                    { value: 'positive', label: 'Positive (>3.5 / 5)' },
                  ]}
                />
                <FilterSelect
                  value={feedbackScopeFilter}
                  onChange={(v) => setFeedbackScopeFilter(v as 'all' | 'weekly' | 'final')}
                  options={[
                    { value: 'all', label: 'Weekly + Final' },
                    { value: 'weekly', label: 'Weekly Only' },
                    { value: 'final', label: 'Final Surveys Only' },
                  ]}
                />
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {filteredWeeklyFeedback.length === 0 && filteredFinalSurveys.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                    No feedback or survey entries match these filters.
                  </p>
                ) : (
                  <>
                    {filteredWeeklyFeedback.map((r) => {
                      const founder = founders.find((f) => f.id === r.participantId)
                      return (
                        <div key={`${r.participantId}-${r.weekNumber}`} className="rounded-xl border border-border bg-background/60 p-3 text-xs space-y-1">
                          <p className="font-bold">
                            {founder?.name} — Week {r.weekNumber} (Material {r.feedback?.materialRating}/5 · Session {r.feedback?.sessionRating}/5)
                          </p>
                          <p className="text-muted-foreground">{r.feedback?.highlights}</p>
                        </div>
                      )
                    })}
                    {filteredFinalSurveys.map((s) => {
                      const founder = founders.find((f) => f.id === s.participantId)
                      return (
                        <div key={s.participantId} className="rounded-xl border border-teal/40 bg-surface-sage/50 p-3 text-xs space-y-1">
                          <p className="font-bold text-teal">
                            Final Program Survey · {founder?.name} (Overall {s.overallRating}/5 · NPS {s.wouldRecommendNps}/10)
                          </p>
                          <p className="text-foreground">{s.keyMilestonesAchieved || s.additionalComments}</p>
                        </div>
                      )
                    })}
                  </>
                )}
              </div>
            </div>

            {/* Founder Partner Support Requests & Partner Interest Inbox */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
              <h2 className="font-serif text-xl font-bold">
                Program Partner Support Requests ({allPartnerRequests.length}) &amp; Partner Interests ({allPartnerInterests.length})
              </h2>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
                {allPartnerRequests.length === 0 && allPartnerInterests.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-4 text-muted-foreground">
                    No partner support forms or partner interactions submitted yet.
                  </p>
                ) : (
                  <>
                    {allPartnerRequests.map((req) => {
                      const founder = founders.find((f) => f.id === req.participantId)
                      return (
                        <div key={req.id} className="rounded-xl border border-primary/25 bg-surface-mist/40 p-3 space-y-1">
                          <p className="font-bold text-foreground">
                            GTM Support Areas · {founder?.name} ({founder?.company})
                          </p>
                          <p className="text-primary font-semibold">
                            {req.supportAreas.join(', ')}
                            {req.otherSpecify ? ` | Other: ${req.otherSpecify}` : ''}
                          </p>
                          {req.notes && <p className="text-muted-foreground">{req.notes}</p>}
                        </div>
                      )
                    })}
                    {allPartnerInterests.map((pi) => {
                      const founder = founders.find((f) => f.id === pi.participantId)
                      return (
                        <div key={pi.id} className="rounded-xl border border-teal/35 bg-surface-sage/40 p-3">
                          <p className="font-bold text-teal">
                            Partner Interest: {pi.partnerName} · {founder?.name} ({founder?.company})
                          </p>
                          <p className="text-muted-foreground text-[11px]">{pi.note}</p>
                        </div>
                      )
                    })}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Direct Messages Inbox */}
          <div className="min-w-0 rounded-2xl border border-border bg-card p-6 space-y-4 lg:col-span-6 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-bold">Founder Direct Messages</h2>
                <select
                  value={dmReplyTarget}
                  onChange={(e) => setDmReplyTarget(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-bold"
                >
                  {founders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.company})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {allDirectMessages
                  .filter((m) => m.participantId === dmReplyTarget)
                  .map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3 text-xs ${
                        m.senderRole === 'admin'
                          ? 'border-primary/30 bg-surface-mist/50'
                          : 'border-border bg-background/70'
                      }`}
                    >
                      <p className="font-bold">{m.senderName}</p>
                      <p className="mt-1 text-foreground">{m.body}</p>
                    </div>
                  ))}
              </div>
            </div>

            <form onSubmit={handleSendAdminDm} className="flex gap-2 pt-3 border-t border-border">
              <input
                type="text"
                value={dmReplyBody}
                onChange={(e) => setDmReplyBody(e.target.value)}
                placeholder="Reply to founder as Sree / Program Team..."
                className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
              >
                <Send className="size-3.5" />
                Reply
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  )
}

export default function AdminPage() {
  return (
    <PortalShell>
      <AdminContent />
    </PortalShell>
  )
}
