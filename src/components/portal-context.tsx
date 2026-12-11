'use client'

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type {
  CalendarEvent,
  CommunityPost,
  DirectMessage,
  FinalSurveySubmission,
  GuestSpeakerAnnouncement,
  Participant,
  ParticipantBooking,
  ParticipantWeekRecord,
  PartnerInterestExpression,
  PartnerSupportRequest,
  ProgramPartner,
  ProgramWeek,
  SystemSettings,
  WeekProgressSummary,
} from '@/lib/types'

export interface WeekWithProgress extends ProgramWeek {
  record: ParticipantWeekRecord | null
  progress: WeekProgressSummary
  weekStartDate: string
  workshopDate: string
  workshopDayName: string
  displayRange: string
  isUnlocked: boolean
  holidayNote?: string | null
  partnerSession?: {
    id: string
    name: string
    title: string
    time: string
  } | null
}

export interface ResolvedCalendarEvent extends CalendarEvent {
  resolvedDate: string
}

export interface AdminFounderOverview extends Omit<Participant, 'accessCode'> {
  accessCode?: string
  currentWeek: number
  overallPercent: number
  completedWeeksCount: number
  weekSummaries: WeekProgressSummary[]
}

export interface PortalState {
  participant: Omit<Participant, 'accessCode'>
  settings: SystemSettings
  referenceDate: string
  currentWeek: number
  isPreRollout: boolean
  isWeek8Unlocked: boolean
  overallProgress: {
    overallPercent: number
    completedWeeksCount: number
  }
  weeks: WeekWithProgress[]
  calendarEvents: ResolvedCalendarEvent[]
  bookings: ParticipantBooking[]
  communityPosts: CommunityPost[]
  directMessages: DirectMessage[]
  finalSurvey: FinalSurveySubmission | null
  peers: Array<{
    id: string
    name: string
    title: string
    company: string
    sector: string
    stage: string
    cohort: string
    bio: string
  }>
  partners: ProgramPartner[]
  partnerSupportRequest: PartnerSupportRequest | null
  partnerInterests: PartnerInterestExpression[]
  guestSpeakers: GuestSpeakerAnnouncement[]
  adminData?: {
    founders: AdminFounderOverview[]
    weeksCatalog: ProgramWeek[]
    allWeekRecords: ParticipantWeekRecord[]
    allBookings: ParticipantBooking[]
    allDirectMessages: DirectMessage[]
    allFinalSurveys: FinalSurveySubmission[]
    allPartnerSupportRequests: PartnerSupportRequest[]
    allPartnerInterests: PartnerInterestExpression[]
  }
}

interface PortalContextValue {
  data: PortalState | null
  loading: boolean
  refresh: () => Promise<void>
  logout: () => Promise<void>
}

const PortalContext = createContext<PortalContextValue>({
  data: null,
  loading: true,
  refresh: async () => {},
  logout: async () => {},
})

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PortalState | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/portal', { cache: 'no-store' })
      if (res.ok) {
        const json = (await res.json()) as PortalState
        setData(json)
      } else {
        setData(null)
      }
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setData(null)
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.location.href = '/'
    }
  }, [])

  return (
    <PortalContext.Provider value={{ data, loading, refresh, logout }}>
      {children}
    </PortalContext.Provider>
  )
}

export function usePortal() {
  return useContext(PortalContext)
}
