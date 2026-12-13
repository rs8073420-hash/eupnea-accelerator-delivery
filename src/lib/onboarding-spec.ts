export interface ChallengeImpactItem {
  stat: string
  challenge: string
  solution: string
  accentClass: string
}

export interface PostProgramSupportItem {
  title: string
  badge: string
  detail: string
}

export interface ProgramCadenceItem {
  label: string
  summary: string
}

export const COHORT_OVERVIEW = {
  cohortBadge: 'DECEMBER 2026 COHORT',
  cohortDisplayName: 'December 2026 Cohort · UK Market Expansion',
  programTrackLabel: '9-Week Extended Holiday Track',
  focusLabel: 'UK Market Expansion',
  kickoffDateLabel: 'Monday, Dec 14, 2026',
  endDateLabel: 'Friday, Feb 12, 2027',
  weeklyCommitment: '8–10 hrs/week',
  weeklyCommitmentDetail: 'Prep + Workshop + Submissions',
  holidayAnnouncement:
    'No workshops on Friday, 25 December (Christmas Day) and Friday, 1 January (New Year’s Day). Week 2 extends +3 working days with its workshop moved to Wednesday, Dec 30; Week 3 resumes Monday, Jan 4.',
  preWorkReminder: 'Upload all pre-work to the workspace before each workshop call.',
} as const

export const PROGRAM_MANAGER_CONTACT = {
  id: 'admin-sree',
  name: 'Sreelakshmi Ajith K (Sree)',
  title: 'Accelerator Program Manager',
  email: 'sreelakshmi.ajithk@eupnea.co.uk',
  legacyEmailAlias: 'sree@eupnea.co.uk',
  secondarySupportEmail: 'clientservices@eupnea.co.uk',
  workspaceUrl: 'https://eupnea-accelerator-delivery.onrender.com/',
} as const

export const PROGRAM_CADENCE_ITEMS: ProgramCadenceItem[] = [
  {
    label: 'Weekly Unlocks (Monday)',
    summary: 'Modules unlock automatically every scheduled Monday regardless of prior submissions.',
  },
  {
    label: 'Optional Mentoring (Tue–Thu)',
    summary: 'Book 1:1 sessions with your Strategic Advisor in Calendar (excluded from completion %).',
  },
  {
    label: 'Pre-Work & Submissions (Wed)',
    summary: 'Upload all pre-work and weekly deliverables before each workshop call.',
  },
  {
    label: 'Consultative Workshops (Fri)',
    summary: 'Live Friday cohort sessions (Week 2 rescheduled to Wednesday, Dec 30 due to UK holidays).',
  },
]

export const TARGETED_CHALLENGES: ChallengeImpactItem[] = [
  {
    stat: '41%',
    challenge: 'Misreading Market Demand',
    solution: 'Deep knowledge of the UK market',
    accentClass: 'bg-amber-500 text-slate-950',
  },
  {
    stat: '29%',
    challenge: 'Insufficient Funds',
    solution: 'Investor pitch prep, funding strategy, and seed investor speakers',
    accentClass: 'bg-amber-400 text-slate-950',
  },
  {
    stat: '23%',
    challenge: 'Right Skills & Chemistry',
    solution: 'Talent development and dedicated Strategic Advisor',
    accentClass: 'bg-blue-600 text-white',
  },
  {
    stat: '19%',
    challenge: 'Outpaced by Competitors',
    solution: 'Accurate UK positioning to accelerate growth',
    accentClass: 'bg-sky-500 text-slate-950',
  },
  {
    stat: '18%',
    challenge: 'Unsustainable Costs',
    solution: 'Effective GTM budgeting and managed UK entity setup',
    accentClass: 'bg-slate-900 text-white dark:bg-slate-200 dark:text-slate-950',
  },
]

export const POST_PROGRAM_SUPPORT: PostProgramSupportItem[] = [
  {
    title: 'UK Entity Setup',
    badge: 'Within 150 Days',
    detail: 'Managed UK incorporation within 150 days of starting the program.',
  },
  {
    title: 'Strategic Advisor',
    badge: '3 Years · Up to 5% Equity',
    detail: 'Eupnea consultant on your UK/Group board for 3 years (up to 5% equity).',
  },
  {
    title: 'GTM Implementation',
    badge: 'Months 4–12',
    detail: 'Hands-on rollout support for your Go-to-Market plan across Months 4–12.',
  },
  {
    title: 'Investor Readiness',
    badge: 'UK Capital Network',
    detail: 'Ongoing network access and investor introductions to raise UK funding.',
  },
]
