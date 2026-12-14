export type UserRole = 'founder' | 'admin'

export interface WeekScheduleOverride {
  startDate: string // ISO YYYY-MM-DD (when this week unlocks)
  workshopDate: string // ISO YYYY-MM-DD (usually Friday, or shifted Wednesday e.g. 2026-12-30 on Christmas holiday week)
  displayRange?: string // e.g., "21–30 Dec · Wed 30 Dec"
}

export interface ProgramPartner {
  id: string
  name: string
  logoUrl?: string
  category: string
  perks: string
  contactLead: string
  officeHours: string // Exact scheduled day/time when scheduled, empty otherwise
  isScheduled: boolean // False -> displays "{contactLead} · Not Scheduled Yet"; True -> displays "{contactLead} · {officeHours || 'Scheduled'}"
  fridayWeekNumber?: number // Program week Friday (1-8) spotlight session
  fridaySessionTitle?: string // Topic for scheduled Friday partner clinic
  fridaySessionTime?: string // e.g., "15:00–15:45 GMT"
  participantId?: string | null // null / 'all' = shown to cohort; specific ID = shown specifically to that founder
  description: string
}

export interface SurveyConfig {
  title: string
  intro: string
  customQuestionLabel?: string
  updatedBy?: string
  updatedAt?: string
}

export interface Participant {
  id: string
  role: UserRole
  name: string
  title: string
  email: string
  accessCode: string
  company: string
  sector: string
  stage: string
  cohort: string
  startDate: string // ISO YYYY-MM-DD (Monday of Week 1)
  programWeeksCount?: number // 8 standard weeks, or 9 / 10 weeks when bank holidays extend delivery
  customWeekSchedules?: Record<number, WeekScheduleOverride>
  bio: string
  leadAdvisor: string
  mentorOptedIn?: boolean
  termsAcceptedAt: string | null
  termsDownloadedAt: string | null
  orientationCompletedAt: string | null
  createdAt: string
}

export type MaterialSessionType = 'General Week Pack' | 'Workshop Material' | 'Mentoring Material'

export interface WeekDownloadItem {
  id: string
  title: string
  description: string
  fileType: 'PDF Guide' | 'Workbook' | 'Deck Template' | 'Checklist' | 'Slides / Deck' | 'PowerPoint (.pptx)'
  sessionType?: MaterialSessionType
  fileSize: string
  isCoreMaterial: boolean // Downloading any core material completes XDD
}

export interface QuestionnaireQuestion {
  id: string
  prompt: string
  type: 'familiarity' | 'reflection'
  helperText?: string
}

export interface MentoringSlot {
  id: string
  mentorName: string
  mentorRole: string
  dayLabel: string // e.g., "Tuesday" or "Wednesday"
  timeLabel: string
  topicFocus: string
}

export interface ProgramWeek {
  weekNumber: number
  title: string
  consultingPillar: string
  briefDescription: string
  learningOutcomes: string[]
  downloads: WeekDownloadItem[]
  questionnaire: QuestionnaireQuestion[]
  assignment: {
    title: string
    brief: string
    deliverables: string[]
    dueDayLabel: string
  }
  mentoringSlots: MentoringSlot[]
  workshop: {
    title: string
    facilitator: string
    timeLabel: string
    format: string
    summary: string
    joinLink: string
  }
}

export interface AssignmentSubmission {
  id: string
  title: string
  notes: string
  presentationUrl: string
  fileName: string | null
  storedFileName: string | null
  fileSize: number | null
  submittedAt: string
  status: 'Submitted' | 'Under Review' | 'Reviewed'
  reviewerNote?: string
}

export interface ConsultingRecommendation {
  summary: string
  strengths: string[]
  priorityActions: string[]
  advisorName: string
  publishedAt: string
}

export interface QuestionnaireResponse {
  submittedAt: string
  answers: Record<string, string | number>
  averageFamiliarity: number
}

export interface WeeklyFeedback {
  submittedAt: string
  materialRating: number
  sessionRating: number
  clarityRating: number
  highlights: string
  improvements: string
}

export type SessionAttendanceStatus =
  | 'Pending'
  | 'Attended'
  | 'No-Show'
  | 'Rescheduled by Mentor'
  | 'Rescheduled by Participant'
  | 'Rescheduled (Mutual)'

export interface WeekOpsTracking {
  assignmentMaterialSent?: boolean | null
  assignmentMaterialSentAt?: string | null
  additionalMaterialSent?: boolean | null
  additionalMaterialSentAt?: string | null
  additionalMaterialCompleted?: boolean | null
  additionalMaterialCompletedAt?: string | null
  mentoringFeedbackSent?: boolean
  mentoringFeedbackSentAt?: string | null
  workshopFeedbackSent?: boolean
  workshopFeedbackSentAt?: string | null
  commsAssignmentInitialSentAt?: string | null
  commsAssignmentReminder1SentAt?: string | null
  commsAssignmentReminder2SentAt?: string | null
  commsMentoringInitialSentAt?: string | null
  commsMentoringReminder1SentAt?: string | null
  commsMentoringReminder2SentAt?: string | null
  commsWorkshopInitialSentAt?: string | null
  commsWorkshopReminder1SentAt?: string | null
  commsWorkshopReminder2SentAt?: string | null
  commsGuestSpeakerEmailSentAt?: string | null
  guestSpeakerName?: string | null
  guestSpeakerConfirmedDate?: string | null
  notes?: string
}

export interface ParticipantWeekRecord {
  participantId: string
  weekNumber: number
  downloadedMaterialIds: string[]
  ddCompletedAt: string | null
  bmBookedAt: string | null
  bmSlotId: string | null
  mAttended: boolean
  mAttendedAt: string | null
  mAttendanceStatus?: SessionAttendanceStatus
  mAttendanceNote?: string
  saSubmittedAt: string | null
  bwBookedAt: string | null
  wAttended: boolean
  wAttendedAt: string | null
  wAttendanceStatus?: SessionAttendanceStatus
  wAttendanceNote?: string
  iBookedAt?: string | null
  iAttended?: boolean
  iAttendedAt?: string | null
  iAttendanceStatus?: SessionAttendanceStatus
  rPublishedAt: string | null
  hsWorkshopClickedAt?: string | null
  hsMentoringClickedAt?: string | null
  opsSheet?: WeekOpsTracking
  recommendation: ConsultingRecommendation | null
  questionnaireResponse: QuestionnaireResponse | null
  submissions: AssignmentSubmission[]
  feedback: WeeklyFeedback | null
}

export type CalendarCategory =
  | 'program_milestone'
  | 'deadline'
  | 'mentoring'
  | 'workshop'
  | 'guest_speaker'
  | 'partner_clinic'

export interface CalendarEvent {
  id: string
  participantId?: string
  title: string
  category: CalendarCategory
  weekNumber: number | null
  dayOffsetFromStart: number // Days from participant's Week 1 Monday (or fixed cohort date)
  date?: string // Optional fixed ISO date for guest speakers / special clinics
  startTime: string
  endTime: string
  host: string
  description: string
  locationOrLink: string
  bookable: boolean
  sessionFormat?: 'qa' | 'one_on_one'
}

export interface BookingRescheduleEntry {
  fromDate: string
  fromTimeLabel: string
  toDate: string
  toTimeLabel: string
  rescheduledBy: 'participant' | 'mentor_ops' | 'mutual'
  reason: string
  at: string
}

export interface ParticipantBooking {
  id: string
  participantId: string
  eventId: string | null
  weekNumber: number | null
  bookingType: 'mentoring' | 'workshop' | 'guest_speaker' | 'partner_clinic'
  title: string
  date: string
  timeLabel: string
  hostName: string
  topicNotes: string
  status: 'PendingConfirmation' | 'Confirmed' | 'Attended' | 'Rescheduled' | 'Cancelled'
  rescheduledAt?: string | null
  rescheduledBy?: 'participant' | 'mentor_ops' | 'mutual'
  rescheduleReason?: string
  previousDate?: string | null
  previousTimeLabel?: string | null
  rescheduleHistory?: BookingRescheduleEntry[]
  createdAt: string
}

export interface GuestSpeakerAnnouncement {
  id: string
  name: string
  role: string
  topic: string
  weekFocus: number | null
  sessionDate: string
  timeLabel: string
  bio: string
  sessionFormat: 'qa' | 'one_on_one'
  meetingLink?: string
  releasedAt: string
}

export interface PartnerSupportRequest {
  id: string
  participantId: string
  supportAreas: string[]
  otherSpecify: string
  notes: string
  submittedAt: string
}

export interface PartnerInterestExpression {
  id: string
  participantId: string
  partnerId: string
  partnerName: string
  note: string
  expressedAt: string
}

export type CommunityChannel = 'announcements' | 'team' | 'speakers' | 'partners' | 'peers'

export interface CommunityReply {
  id: string
  authorId: string
  authorName: string
  authorRoleLabel: string
  body: string
  createdAt: string
}

export interface CommunityPost {
  id: string
  channel: CommunityChannel
  authorId: string
  authorName: string
  authorRoleLabel: string
  authorCompany: string
  title: string
  body: string
  tags: string[]
  createdAt: string
  replies: CommunityReply[]
}

export interface DirectMessage {
  id: string
  participantId: string
  senderId: string
  senderName: string
  senderRole: UserRole
  body: string
  createdAt: string
}

export interface FinalSurveySubmission {
  participantId: string
  submittedAt: string
  overallRating: number
  curriculumScore: number
  mentoringScore: number
  workshopsScore: number
  platformUsabilityScore: number
  mostValuableWeek: string
  keyMilestonesAchieved: string
  wouldRecommendNps: number
  testimonialConsent: boolean
  additionalComments: string
}

export type RolloutLockMode = 'auto' | 'open_all' | 'lock_schedule'

export interface SystemSettings {
  cohortName: string
  referenceDateOverride: string | null // YYYY-MM-DD override for testing Day tiles in review calls
  rolloutLockDate?: string | null // ISO YYYY-MM-DD (Monday when cohort starts & Week 1 unlocks, default 2026-12-14)
  rolloutMode?: RolloutLockMode // 'lock_schedule' enforces weekly Monday unlocks by timeline; 'open_all' opens all areas manually; 'auto' unlocks all pre-rollout then locks by schedule
  preRolloutUnlockedAt?: string | null // Legacy marker
  cohortLaunchAlignedV2?: boolean // One-time alignment migration to Monday 2026-12-14 rollout & strict timeline lock
  onboardingDeckAlignedV1?: boolean // Sync contact email/title & Dec 2026 cohort metadata from Onboarding PPT
  workshopPptxAlignedV1?: boolean // Ensure workshop materials use PowerPoint (.pptx)
  hubspotBookingLinksAlignedV1?: boolean // Migrate from legacy Calendly URLs to Shruti's HubSpot schedulers
  termsVersion: string
  workshopBookingLink: string
  workshopBookingLink2027?: string
  mentoringBookingLink: string
  surveyConfig?: SurveyConfig
  updatedAt: string
}

export interface AcceleratorDatabase {
  settings: SystemSettings
  participants: Participant[]
  weeks: ProgramWeek[]
  weekRecords: ParticipantWeekRecord[]
  calendarEvents: CalendarEvent[]
  bookings: ParticipantBooking[]
  communityPosts: CommunityPost[]
  directMessages: DirectMessage[]
  finalSurveys: FinalSurveySubmission[]
  guestSpeakers: GuestSpeakerAnnouncement[]
  partners: ProgramPartner[]
  partnerSupportRequests: PartnerSupportRequest[]
  partnerInterests: PartnerInterestExpression[]
}

// Computed Tile representation for UI
export type TileKind = 'day' | 'core' | 'opt_in'

export interface ProgressTile {
  key: string // e.g., "1D-mon", "1DD", "1BM*", ...
  code: string // e.g., "1D", "1DD", "1BM*", "1M*", "1SA", "1BW", "1W", "1R"
  kind: TileKind
  countedInPercent: boolean
  dayGroup: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Following Tuesday'
  label: string
  description: string
  dueDate: string // YYYY-MM-DD
  completed: boolean
  isToday: boolean
  completedAt: string | null
  actionAnchor?: string
}

export interface WeekProgressSummary {
  weekNumber: number
  tiles: ProgressTile[]
  completedCoreCount: number
  totalCoreCount: number // Always 5 (DD, SA, BW, W, R)
  percent: number // 0..100 (100% when all 5 core activities completed; BM* & M* excluded)
  completedDayCount: number
  totalDayCount: number // Always 6
  optInCompletedCount: number
}
