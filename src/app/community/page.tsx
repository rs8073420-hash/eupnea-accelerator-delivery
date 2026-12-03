'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Building2,
  CalendarDays,
  Filter,
  Handshake,
  MessageSquare,
  Mic2,
  RotateCcw,
  Send,
  Shield,
  Users,
} from 'lucide-react'
import { PortalShell } from '@/components/portal-shell'
import { usePortal } from '@/components/portal-context'
import {
  ActiveFiltersSummary,
  FilterField,
  FilterGroupCard,
  FilterSearchInput,
  FilterSelect,
  type ActiveFilterChip,
} from '@/components/filter-panel'
import { matchesSearch } from '@/lib/filters'
import { formatShortDate } from '@/lib/progress'
import { PARTNER_SUPPORT_AREAS, PARTNER_SUPPORT_DESCRIPTION } from '@/lib/seed-data'
import type { CommunityChannel } from '@/lib/types'

type CommunityTab = 'dm' | 'team' | 'speakers' | 'partners' | 'peers'

function CommunityContent() {
  const { data, refresh } = usePortal()
  const [activeTab, setActiveTab] = useState<CommunityTab>('peers')

  useEffect(() => {
    const tabParam = new URLSearchParams(window.location.search).get('tab')
    if (
      tabParam === 'dm' ||
      tabParam === 'team' ||
      tabParam === 'speakers' ||
      tabParam === 'partners' ||
      tabParam === 'peers'
    ) {
      setActiveTab(tabParam)
    }
  }, [])

  // Multi-facet Directory & Thread filters
  const [searchQuery, setSearchQuery] = useState('')
  const [sectorFilter, setSectorFilter] = useState('all')
  const [stageFilter, setStageFilter] = useState('all')
  const [topicFilter, setTopicFilter] = useState('all')
  const [replyStateFilter, setReplyStateFilter] = useState<'all' | 'unanswered' | 'answered' | 'mine'>('all')
  const [threadSort, setThreadSort] = useState<'newest' | 'most_replied'>('newest')
  const [showFilters, setShowFilters] = useState(true)

  // New post composer
  const [postTitle, setPostTitle] = useState('')
  const [postBody, setPostBody] = useState('')
  const [postTag, setPostTag] = useState('peer-exchange')
  const [posting, setPosting] = useState(false)

  // Reply state per post
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})

  // Direct message state
  const [dmBody, setDmBody] = useState('')
  const [dmSending, setDmSending] = useState(false)

  // Program Partner Support Form & Express Interest state
  const [selectedAreas, setSelectedAreas] = useState<string[]>([])
  const [otherChecked, setOtherChecked] = useState(false)
  const [otherSpecify, setOtherSpecify] = useState('')
  const [supportNotes, setSupportNotes] = useState('')
  const [supportSaving, setSupportSaving] = useState(false)
  const [supportSavedMsg, setSupportSavedMsg] = useState('')
  const [interestBusyId, setInterestBusyId] = useState<string | null>(null)
  const [interestNotice, setInterestNotice] = useState('')

  useEffect(() => {
    const req = data?.partnerSupportRequest
    if (!req) return
    setSelectedAreas(req.supportAreas || [])
    if (req.otherSpecify) {
      setOtherChecked(true)
      setOtherSpecify(req.otherSpecify)
    }
    setSupportNotes(req.notes || '')
  }, [data?.partnerSupportRequest])

  const handleToggleArea = (area: string) => {
    setSelectedAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    )
  }

  const handleSubmitPartnerSupport = async (e: React.FormEvent) => {
    e.preventDefault()
    setSupportSaving(true)
    setSupportSavedMsg('')
    try {
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_partner_support',
          supportAreas: selectedAreas,
          otherSpecify: otherChecked ? otherSpecify : '',
          notes: supportNotes,
        }),
      })
      const json = (await res.json()) as { error?: string }
      if (!res.ok) {
        setSupportSavedMsg(json.error || 'Please select at least one support area.')
      } else {
        setSupportSavedMsg('Partner support request saved and sent to Sree & our team.')
        await refresh()
      }
    } finally {
      setSupportSaving(false)
    }
  }

  const handleExpressPartnerInterest = async (partnerId: string, partnerName: string) => {
    setInterestBusyId(partnerId)
    setInterestNotice('')
    try {
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'express_partner_interest',
          partnerId,
          partnerName,
        }),
      })
      if (res.ok) {
        setInterestNotice(`Your interest to interact with ${partnerName} has been shared with Sree!`)
        await refresh()
      }
    } finally {
      setInterestBusyId(null)
    }
  }

  const communityPosts = useMemo(() => data?.communityPosts ?? [], [data?.communityPosts])
  const peersList = useMemo(() => data?.peers ?? [], [data?.peers])
  const partnersList = useMemo(() => data?.partners ?? [], [data?.partners])
  const speakersList = useMemo(() => data?.guestSpeakers ?? [], [data?.guestSpeakers])
  const dmsList = useMemo(() => data?.directMessages ?? [], [data?.directMessages])
  const currentUserId = data?.participant?.id ?? ''

  const allSectors = useMemo(
    () =>
      Array.from(
        new Set([...peersList.map((p) => p.sector), ...partnersList.map((p) => p.category)])
      )
        .filter(Boolean)
        .sort(),
    [peersList, partnersList]
  )

  const allStages = useMemo(
    () => Array.from(new Set(peersList.map((p) => p.stage))).filter(Boolean).sort(),
    [peersList]
  )

  const allTopics = useMemo(
    () =>
      Array.from(new Set(communityPosts.flatMap((p) => p.tags || [])))
        .filter(Boolean)
        .sort(),
    [communityPosts]
  )

  const filteredPeers = useMemo(
    () =>
      peersList.filter((peer) => {
        if (sectorFilter !== 'all' && peer.sector !== sectorFilter) return false
        if (stageFilter !== 'all' && peer.stage !== stageFilter) return false
        return matchesSearch(searchQuery, [
          peer.name,
          peer.company,
          peer.sector,
          peer.stage,
          peer.bio,
        ])
      }),
    [peersList, sectorFilter, stageFilter, searchQuery]
  )

  const filteredPartners = useMemo(
    () =>
      partnersList.filter((p) => {
        if (sectorFilter !== 'all' && p.category !== sectorFilter) return false
        return matchesSearch(searchQuery, [
          p.name,
          p.category,
          p.perks,
          p.contactLead,
          p.description,
        ])
      }),
    [partnersList, sectorFilter, searchQuery]
  )

  const filteredSpeakers = useMemo(
    () =>
      speakersList.filter((sp) =>
        matchesSearch(searchQuery, [
          sp.name,
          sp.role,
          sp.topic,
          sp.bio,
          `Week ${sp.weekFocus}`,
        ])
      ),
    [speakersList, searchQuery]
  )

  const filteredDms = useMemo(
    () =>
      dmsList.filter((m) =>
        matchesSearch(searchQuery, [m.senderName, m.body, m.createdAt])
      ),
    [dmsList, searchQuery]
  )

  const visiblePosts = useMemo(() => {
    if (activeTab === 'dm') return []
    const channelMap: Record<Exclude<CommunityTab, 'dm'>, CommunityChannel[]> = {
      team: ['announcements', 'team'],
      speakers: ['speakers'],
      partners: ['partners'],
      peers: ['peers'],
    }
    const base = communityPosts.filter((p) => channelMap[activeTab].includes(p.channel))
    const matched = base.filter((p) => {
      if (topicFilter !== 'all' && !(p.tags || []).includes(topicFilter)) return false
      if (replyStateFilter === 'unanswered' && p.replies.length > 0) return false
      if (replyStateFilter === 'answered' && p.replies.length === 0) return false
      if (replyStateFilter === 'mine' && p.authorId !== currentUserId) return false
      return matchesSearch(searchQuery, [
        p.title,
        p.body,
        p.authorName,
        p.authorCompany,
        (p.tags || []).join(' '),
        p.replies.map((r) => `${r.authorName} ${r.body}`).join(' '),
      ])
    })

    return [...matched].sort((a, b) => {
      if (threadSort === 'most_replied') {
        return b.replies.length - a.replies.length || b.createdAt.localeCompare(a.createdAt)
      }
      return b.createdAt.localeCompare(a.createdAt)
    })
  }, [
    activeTab,
    communityPosts,
    topicFilter,
    replyStateFilter,
    currentUserId,
    searchQuery,
    threadSort,
  ])

  const resetAllFilters = () => {
    setSearchQuery('')
    setSectorFilter('all')
    setStageFilter('all')
    setTopicFilter('all')
    setReplyStateFilter('all')
    setThreadSort('newest')
  }

  const activeChips: ActiveFilterChip[] = []
  if (searchQuery.trim()) {
    activeChips.push({ key: 'q', label: `Search: "${searchQuery.trim()}"`, onClear: () => setSearchQuery('') })
  }
  if (sectorFilter !== 'all') {
    activeChips.push({ key: 'sector', label: `Sector: ${sectorFilter}`, onClear: () => setSectorFilter('all') })
  }
  if (stageFilter !== 'all') {
    activeChips.push({ key: 'stage', label: `Stage: ${stageFilter}`, onClear: () => setStageFilter('all') })
  }
  if (topicFilter !== 'all') {
    activeChips.push({ key: 'topic', label: `Topic: #${topicFilter}`, onClear: () => setTopicFilter('all') })
  }
  if (replyStateFilter !== 'all') {
    activeChips.push({
      key: 'rep',
      label: `Threads: ${replyStateFilter}`,
      onClear: () => setReplyStateFilter('all'),
    })
  }
  if (threadSort !== 'newest') {
    activeChips.push({ key: 'sort', label: 'Sort: Most Discussed', onClear: () => setThreadSort('newest') })
  }

  if (!data) return null

  const { directMessages } = data

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!postTitle.trim() || !postBody.trim() || activeTab === 'dm') return
    setPosting(true)
    try {
      const targetChannel: CommunityChannel =
        activeTab === 'team' ? 'team' : activeTab
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_post',
          channel: targetChannel,
          title: postTitle,
          body: postBody,
          tags: [postTag],
        }),
      })
      if (res.ok) {
        setPostTitle('')
        setPostBody('')
        await refresh()
      }
    } finally {
      setPosting(false)
    }
  }

  const handleReply = async (postId: string) => {
    const body = (replyDrafts[postId] || '').trim()
    if (!body) return
    await fetch('/api/community', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reply_post', postId, body }),
    })
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }))
    await refresh()
  }

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dmBody.trim()) return
    setDmSending(true)
    try {
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_dm', body: dmBody }),
      })
      if (res.ok) {
        setDmBody('')
        await refresh()
      }
    } finally {
      setDmSending(false)
    }
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-xs">
        <div className="space-y-2 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
            <Users className="size-4" />
            Program Community &amp; Ecosystem Network
          </span>
          <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">
            Program Team, Speakers, Partners &amp; Peers
          </h1>
          <p className="text-sm text-muted-foreground">
            Connect directly with Panagiotis and Sree, submit questions to visiting guest speakers, access technology partner clinics, and collaborate with fellow cohort founders.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { id: 'peers' as const, label: 'Program Peers', icon: Users },
            { id: 'team' as const, label: 'Program Team', icon: Shield },
            { id: 'speakers' as const, label: 'Guest Speakers', icon: Mic2 },
            { id: 'partners' as const, label: 'Program Partners', icon: Handshake },
            { id: 'dm' as const, label: 'Direct Message (Sree & Panagiotis)', icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-background text-foreground hover:bg-muted'
                }`}
              >
                <Icon className="size-3.5" />
                {tab.label}
              </button>
            )
          })}
        </div>
      </section>

      {/* Multi-Facet Network & Discussion Filter Console */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-primary" />
            <h2 className="font-serif text-base font-bold text-foreground sm:text-lg">
              Filter Network Directory &amp; Discussion Threads
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="rounded-lg border border-border bg-background px-3 py-1 text-xs font-semibold text-foreground hover:border-primary transition cursor-pointer"
          >
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <FilterGroupCard
              stepLabel="1. Search"
              title="Directory & Threads"
              subtitle="Names, Perks, Posts"
              accent="cerulean"
            >
              <FilterField label="Keyword Search">
                <FilterSearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="e.g. Microsoft, BioTech, pricing, Elena..."
                />
              </FilterField>
              <FilterField label="Discussion Topic Tag">
                <FilterSelect
                  value={topicFilter}
                  onChange={setTopicFilter}
                  options={[
                    { value: 'all', label: 'All Discussion Topics' },
                    ...allTopics.map((t) => ({ value: t, label: `#${t}` })),
                  ]}
                />
              </FilterField>
            </FilterGroupCard>

            <FilterGroupCard
              stepLabel="2. Cohort Fit"
              title="Sector & Stage"
              subtitle="Peers & Partners"
              accent="teal"
            >
              <FilterField label="Sector / Partner Category">
                <FilterSelect
                  value={sectorFilter}
                  onChange={setSectorFilter}
                  options={[
                    { value: 'all', label: 'All Sectors & Partner Tracks' },
                    ...allSectors.map((s) => ({ value: s, label: s })),
                  ]}
                />
              </FilterField>
              <FilterField label="Founder Stage">
                <FilterSelect
                  value={stageFilter}
                  onChange={setStageFilter}
                  options={[
                    { value: 'all', label: 'All Funding Stages' },
                    ...allStages.map((st) => ({ value: st, label: st })),
                  ]}
                />
              </FilterField>
            </FilterGroupCard>

            <FilterGroupCard
              stepLabel="3. Activity"
              title="Replies & Order"
              subtitle="Thread Status"
              accent="ink"
            >
              <FilterField label="Thread Reply State">
                <FilterSelect
                  value={replyStateFilter}
                  onChange={(v) =>
                    setReplyStateFilter(v as 'all' | 'unanswered' | 'answered' | 'mine')
                  }
                  options={[
                    { value: 'all', label: 'All Discussions' },
                    { value: 'unanswered', label: 'Unanswered (Needs Reply)' },
                    { value: 'answered', label: 'Answered Threads (1+ Replies)' },
                    { value: 'mine', label: 'Started By Me' },
                  ]}
                />
              </FilterField>
              <FilterField label="Sort Threads">
                <FilterSelect
                  value={threadSort}
                  onChange={(v) => setThreadSort(v as 'newest' | 'most_replied')}
                  options={[
                    { value: 'newest', label: 'Newest Activity First' },
                    { value: 'most_replied', label: 'Most Discussed First' },
                  ]}
                />
              </FilterField>
            </FilterGroupCard>
          </div>
        )}

        <ActiveFiltersSummary
          matchedCount={
            activeTab === 'dm'
              ? filteredDms.length
              : activeTab === 'peers'
                ? filteredPeers.length
                : activeTab === 'partners'
                  ? filteredPartners.length
                  : activeTab === 'speakers'
                    ? filteredSpeakers.length
                    : visiblePosts.length
          }
          totalCount={
            activeTab === 'dm'
              ? directMessages.length
              : activeTab === 'peers'
                ? peersList.length
                : activeTab === 'partners'
                  ? partnersList.length
                  : activeTab === 'speakers'
                    ? speakersList.length
                    : communityPosts.length
          }
          entityLabel={
            activeTab === 'dm'
              ? 'Messages'
              : activeTab === 'peers'
                ? `Peers (${visiblePosts.length} threads)`
                : activeTab === 'partners'
                  ? `Partners (${visiblePosts.length} threads)`
                  : activeTab === 'speakers'
                    ? `Speakers (${visiblePosts.length} threads)`
                    : 'Threads'
          }
          chips={activeChips}
          onResetAll={resetAllFilters}
        />
      </section>

      {/* Context Directory Cards per Tab */}
      {activeTab === 'team' && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase text-primary">Program Founder &amp; Lead Advisor</p>
            <h2 className="font-serif text-xl font-bold text-foreground">Panagiotis Dimitrelis</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Leads Friday Strategy &amp; Business Model workshops, reviews weekly assignments, and publishes Tuesday Consulting Recommendations.
            </p>
            <p className="font-mono text-[11px] text-foreground pt-1">pdimitrelis@eupnea.co.uk</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border bg-card p-5 space-y-2">
            <p className="font-mono text-[11px] font-bold uppercase text-teal">Operations, Bookings &amp; Communications</p>
            <h2 className="font-serif text-xl font-bold text-foreground">Sree</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your day-to-day contact for session bookings, calendar scheduling, partner clinics, feedback collection, and cohort reporting.
            </p>
            <p className="font-mono text-[11px] text-foreground pt-1">clientservices@eupnea.co.uk</p>
          </div>
        </section>
      )}

      {activeTab === 'speakers' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-2 text-xs">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
              Guest Speaker Coordination Policy
            </span>
            <h2 className="font-serif text-xl font-bold text-foreground">
              Upcoming &amp; Released Guest Speaker Sessions
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              We do not publish guest speaker details far in advance on the platform. Guest speaker Q&amp;A sessions are announced <strong>1–2 weeks prior</strong>, creating a pending attendance confirmation directly inside your <strong>Calendar</strong>. For non-Q&amp;A 1-to-1 sessions, Sree or Panagiotis will message you to agree a convenient time and then add the confirmed meeting to your Calendar.
            </p>
          </div>

          {filteredSpeakers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
              No guest speaker sessions have been released yet for your upcoming 1–2 week window. When a session is released, you will see it here and in your Calendar for attendance confirmation.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredSpeakers.map((sp) => (
                <div key={sp.id} className="min-w-0 rounded-2xl border border-border bg-card p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-surface-mist px-2.5 py-0.5 font-mono text-[10px] font-bold text-primary">
                      {sp.sessionFormat === 'qa' ? 'Q&A Session' : '1-to-1 Meeting'} · {formatShortDate(sp.sessionDate)}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">{sp.timeLabel}</span>
                  </div>
                  <h2 className="font-serif text-lg font-bold text-foreground">{sp.name}</h2>
                  <p className="text-xs font-semibold text-primary">{sp.role}</p>
                  <p className="text-xs font-bold text-foreground">Topic: {sp.topic}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{sp.bio}</p>
                  <Link href="/calendar" className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold text-teal hover:underline">
                    <CalendarDays className="size-3.5" />
                    Confirm Attendance / View in Calendar →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'partners' && (
        <section className="space-y-6">
          {/* Exact Partner Overview Description + Partner Support Needs Form */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="space-y-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-primary">
                Program Partners &amp; GTM Support
              </span>
              <h2 className="font-serif text-xl font-bold text-foreground">
                Request Support From Our Program Partners
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {PARTNER_SUPPORT_DESCRIPTION}
              </p>
            </div>

            <form onSubmit={handleSubmitPartnerSupport} className="space-y-4 border-t border-border pt-4">
              <div>
                <p className="mb-2 text-xs font-bold text-foreground">
                  Select the areas where your startup needs support from a program partner:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {PARTNER_SUPPORT_AREAS.map((area) => {
                    const checked = selectedAreas.includes(area)
                    return (
                      <label
                        key={area}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                          checked
                            ? 'border-primary bg-surface-mist/60 text-foreground'
                            : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleArea(area)}
                          className="rounded border-border text-primary"
                        />
                        <span>{area}</span>
                      </label>
                    )
                  })}
                  <label
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                      otherChecked
                        ? 'border-primary bg-surface-mist/60 text-foreground'
                        : 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={otherChecked}
                      onChange={(e) => setOtherChecked(e.target.checked)}
                      className="rounded border-border text-primary"
                    />
                    <span>Other (Specify)</span>
                  </label>
                </div>
              </div>

              {otherChecked && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-foreground">
                    Other (Specify) — Describe the specific support area needed
                  </label>
                  <input
                    type="text"
                    required={otherChecked}
                    value={otherSpecify}
                    onChange={(e) => setOtherSpecify(e.target.value)}
                    placeholder="Specify any other partner or GTM support area..."
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-foreground">
                  Additional Context / Timeline (Optional)
                </label>
                <textarea
                  rows={2}
                  value={supportNotes}
                  onChange={(e) => setSupportNotes(e.target.value)}
                  placeholder="Any target launch dates, regional office needs, team hiring locations, or banking/CRM requirements..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={supportSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  <Handshake className="size-3.5" />
                  {supportSaving ? 'Submitting...' : 'Submit Partner Support Request'}
                </button>
                {supportSavedMsg && (
                  <span className="text-xs font-bold text-teal">{supportSavedMsg}</span>
                )}
              </div>
            </form>
          </div>

          {/* Exact Heading + Key Partner Logos, Descriptions & Express Interest Button */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold text-foreground">
                Some of our key program partners are
              </h2>
              {interestNotice && (
                <span className="rounded-full bg-teal/15 px-3 py-1 text-xs font-bold text-teal">
                  {interestNotice}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredPartners.map((p) => {
                const alreadyExpressed = (data.partnerInterests ?? []).some(
                  (i) => i.partnerId === p.id
                )
                return (
                  <div
                    key={p.id}
                    className="min-w-0 rounded-2xl border border-border bg-card p-5 flex flex-col justify-between space-y-4 shadow-xs"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="rounded-lg bg-white px-2.5 py-1.5 border border-border/70">
                          <img
                            src={p.logoUrl}
                            alt={`${p.name} logo`}
                            className="h-7 w-auto object-contain"
                          />
                        </div>
                        <span className="rounded-full bg-surface-stone px-2.5 py-0.5 text-[10px] font-semibold text-foreground">
                          {p.category}
                        </span>
                      </div>

                      <h3 className="font-serif text-lg font-bold text-foreground">{p.name}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{p.description}</p>
                      <p className="text-xs font-semibold text-foreground">Support Focus: {p.perks}</p>
                      <p className="font-mono text-[11px] text-teal">
                        {p.contactLead} · {p.officeHours}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={interestBusyId === p.id}
                      onClick={() => void handleExpressPartnerInterest(p.id, p.name)}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                        alreadyExpressed
                          ? 'border border-teal bg-surface-sage text-teal'
                          : 'bg-primary text-primary-foreground hover:opacity-90'
                      }`}
                    >
                      <Handshake className="size-3.5" />
                      {interestBusyId === p.id
                        ? 'Sending...'
                        : alreadyExpressed
                          ? `Interest Expressed (${p.name}) ✓`
                          : `Express Interest to Interact with ${p.name}`}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {activeTab === 'peers' && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {filteredPeers.map((peer) => (
            <div key={peer.id} className="min-w-0 rounded-2xl border border-border bg-card p-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-primary">
                  <Building2 className="size-3" />
                  {peer.stage}
                </span>
                <span className="text-[10px] text-muted-foreground">{peer.cohort}</span>
              </div>
              <h2 className="font-serif text-lg font-bold text-foreground">{peer.name}</h2>
              <p className="text-xs font-bold text-teal">
                {peer.company} · {peer.sector}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">{peer.bio}</p>
            </div>
          ))}
        </section>
      )}

      {/* Direct Messages View */}
      {activeTab === 'dm' ? (
        <section className="rounded-2xl border border-border bg-card p-6 space-y-5 shadow-xs">
          <div>
            <h2 className="font-serif text-2xl font-bold text-foreground">
              Direct Messages with Sree &amp; Panagiotis
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Private thread for scheduling questions, submission extensions, partner intros, or quick guidance.
            </p>
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {filteredDms.length === 0 ? (
              <p className="rounded-xl border border-border bg-background/60 p-4 text-xs text-muted-foreground">
                {directMessages.length === 0
                  ? 'No direct messages yet. Send a quick note to Sree or Panagiotis below.'
                  : 'No messages match your search filter.'}
              </p>
            ) : (
              filteredDms.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-4 text-xs space-y-1 ${
                    m.senderRole === 'admin'
                      ? 'border-primary/25 bg-surface-mist/50'
                      : 'border-border bg-background/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground">{m.senderName}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {formatShortDate(m.createdAt.slice(0, 10))}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-foreground">{m.body}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendDm} className="flex flex-wrap gap-2.5 pt-2 border-t border-border">
            <input
              type="text"
              value={dmBody}
              onChange={(e) => setDmBody(e.target.value)}
              placeholder="Write a message to Sree or Panagiotis..."
              className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={dmSending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              <Send className="size-3.5" />
              Send
            </button>
          </form>
        </section>
      ) : (
        /* Channel Discussion Threads */
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreatePost}
            className="min-w-0 rounded-2xl border border-border bg-card p-5 space-y-3.5 lg:col-span-4 self-start"
          >
            <h3 className="font-serif text-lg font-bold text-foreground">
              Start a Discussion
            </h3>
            <input
              type="text"
              required
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Topic or question title..."
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
            />
            <select
              value={postTag}
              onChange={(e) => setPostTag(e.target.value)}
              aria-label="Select discussion topic tag"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
            >
              <option value="peer-exchange">Tag: #peer-exchange</option>
              <option value="strategy">Tag: #strategy</option>
              <option value="customer-discovery">Tag: #customer-discovery</option>
              <option value="pricing">Tag: #pricing</option>
              <option value="partner-perks">Tag: #partner-perks</option>
              <option value="fundraising">Tag: #fundraising</option>
            </select>
            <textarea
              rows={4}
              required
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder="Share feedback, ask a guest speaker, or request partner advice..."
              className="w-full rounded-xl border border-border bg-background p-3 text-xs text-foreground focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={posting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <Send className="size-3.5" />
              {posting ? 'Posting...' : 'Post to Channel'}
            </button>
          </form>

          <div className="min-w-0 space-y-4 lg:col-span-8">
            {visiblePosts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center space-y-2.5">
                <p className="font-serif text-lg font-bold text-foreground">
                  No discussion threads match these filters
                </p>
                <p className="text-xs text-muted-foreground">
                  Reset the keyword, topic tag, or reply-status filter to see all threads in this channel.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  Reset Filters
                </button>
              </div>
            ) : (
            visiblePosts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-primary">
                      {post.authorName} · <span className="font-normal text-muted-foreground">{post.authorRoleLabel}</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(post.tags || []).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setTopicFilter(tag)}
                          className="rounded-full bg-surface-mist px-2 py-0.5 font-mono text-[10px] font-semibold text-primary hover:opacity-80 cursor-pointer"
                        >
                          #{tag}
                        </button>
                      ))}
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {formatShortDate(post.createdAt.slice(0, 10))}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-foreground">{post.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{post.body}</p>
                </div>

                {post.replies.length > 0 && (
                  <div className="space-y-2 border-l-2 border-border pl-4">
                    {post.replies.map((rep) => (
                      <div key={rep.id} className="rounded-xl bg-background/70 p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-foreground">{rep.authorName}</span>
                          <span className="text-[10px] text-muted-foreground">{rep.authorRoleLabel}</span>
                        </div>
                        <p className="text-muted-foreground leading-relaxed">{rep.body}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    value={replyDrafts[post.id] || ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                    placeholder="Write a reply..."
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleReply(post.id)}
                    className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-foreground hover:border-primary hover:text-primary cursor-pointer"
                  >
                    Reply
                  </button>
                </div>
              </article>
            ))
            )}
          </div>
        </section>
      )}
    </div>
  )
}

export default function CommunityPage() {
  return (
    <PortalShell>
      <CommunityContent />
    </PortalShell>
  )
}
