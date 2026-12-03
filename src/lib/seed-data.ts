import type {
  AcceleratorDatabase,
  CalendarEvent,
  CommunityPost,
  DirectMessage,
  GuestSpeakerAnnouncement,
  Participant,
  ParticipantBooking,
  ParticipantWeekRecord,
  ProgramWeek,
} from './types'

export const PARTNER_SUPPORT_DESCRIPTION =
  'Our accelerator has partnered with a broad range of businesses that can help a startup participating in our program to implement their GTM plan, for example to create their workplace, build their team, do banking for business, deploy a sales platform, provide customer service, design marketing activities, form partnerships, etc.'

export const PARTNER_SUPPORT_AREAS = [
  'Create workplace',
  'Build team',
  'Banking for business',
  'Deploy a sales platform',
  'Provide customer service',
  'Design marketing activities',
  'Form partnerships',
] as const

export const EUPNEA_PARTNERS = [
  {
    id: 'partner-hubspot',
    name: 'HubSpot',
    logoUrl: '/media/partners/hubspot.svg',
    category: 'Sales Platform, Marketing & Customer Service',
    perks: 'CRM startup onboarding, sales pipeline setup & marketing automation guidance',
    contactLead: 'HubSpot for Startups Desk',
    officeHours: 'Wednesdays · 14:00–16:00 GMT',
    description:
      'All-in-one customer platform to deploy your sales pipeline, run targeted marketing campaigns, and manage customer service at startup scale.',
  },
  {
    id: 'partner-iwg',
    name: 'IWG',
    logoUrl: '/media/partners/iwg.svg',
    category: 'Flexible Workplaces & Office Infrastructure',
    perks: 'Access to global Regus, Spaces & HQ flexible offices and meeting rooms',
    contactLead: 'IWG Founder Workspace Desk',
    officeHours: 'Tuesdays & Thursdays · 10:00–12:00 GMT',
    description:
      'Create your flexible workplace anywhere with on-demand workspaces, co-working desks, business addresses, and client meeting rooms worldwide.',
  },
  {
    id: 'partner-wise',
    name: 'WISE',
    logoUrl: '/media/partners/wise.svg',
    category: 'Business Banking & Global Payments',
    perks: 'Multi-currency business accounts, international payouts & transparent FX',
    contactLead: 'Wise Business Startup Support',
    officeHours: 'Thursdays · 13:00–15:00 GMT',
    description:
      'Fast, low-cost international business banking with multi-currency local account details, batch supplier payouts, and corporate expense cards.',
  },
  {
    id: 'partner-papayaglobal',
    name: 'papayaglobal',
    logoUrl: '/media/partners/papayaglobal.svg',
    category: 'Global Team Building, Payroll & EOR',
    perks: 'Employer of Record (EOR), compliant international hiring & global payroll',
    contactLead: 'Papaya Global Startup Growth Team',
    officeHours: 'Wednesdays · 11:00–13:00 GMT',
    description:
      'Build and scale your team internationally with compliant Employer of Record hiring, automated multi-country payroll, and contractor payments.',
  },
]

// Guest speakers are released dynamically by the Program Team 1-2 weeks prior (never fixed in advance).
export const GUEST_SPEAKERS: GuestSpeakerAnnouncement[] = []

function buildWeeks(): ProgramWeek[] {
  const weekDefs: Array<{
    weekNumber: number
    title: string
    consultingPillar: string
    briefDescription: string
    learningOutcomes: string[]
    coreMaterialTitle: string
    coreMaterialDesc: string
    assignmentTitle: string
    assignmentBrief: string
    deliverables: string[]
    workshopTitle: string
    workshopSummary: string
    familiarityTopics: string[]
  }> = [
    {
      weekNumber: 1,
      title: 'Discovery & Diagnostics',
      consultingPillar: 'Discovery & Diagnostics',
      briefDescription:
        'Audit your current business baseline, uncover growth bottlenecks, and lock clear 8-week diagnostic priorities with Eupnea advisors.',
      learningOutcomes: [
        'Complete a candid 360-degree commercial, product, and operational diagnostic',
        'Separate urgent buyer pain from secondary distractions using Eupnea’s framework',
        'Lock measurable 8-week outcomes ahead of your go-to-market execution plan',
      ],
      coreMaterialTitle: 'Week 1 Core Pack: Discovery & Diagnostics Framework',
      coreMaterialDesc:
        'Monday diagnostic workbook covering commercial audit criteria, capability scoring, and 8-week milestone planning.',
      assignmentTitle: 'Startup Diagnostic Baseline & 8-Week Priority Charter',
      assignmentBrief:
        'Document your startup’s current baseline metrics, key commercial risks, target buyer hypothesis, and top three priorities for the next 8 weeks.',
      deliverables: [
        'Completed Startup Diagnostic Matrix (PDF or deck)',
        '3 measurable 8-week cohort objectives with baseline metrics',
        'Top 2 critical questions for Eupnea consulting review',
      ],
      workshopTitle: 'Friday Workshop: Discovery & Diagnostic Stress-Test',
      workshopSummary:
        'Interactive Friday workshop dissecting diagnostic blind spots, commercial friction, and immediate strategic priorities.',
      familiarityTopics: [
        'Conducting objective capability and commercial readiness diagnostics',
        'Quantifying customer pain severity vs. nice-to-have workflow benefits',
        'Prioritising high-leverage 8-week execution milestones',
      ],
    },
    {
      weekNumber: 2,
      title: 'Value Proposition',
      consultingPillar: 'Value Proposition',
      briefDescription:
        'Define an unmistakable, evidence-backed value proposition tailored to the highest-propensity customer segments and buying triggers.',
      learningOutcomes: [
        'Articulate clear measurable ROI and differentiation for decision-makers',
        'Validate problem-solution urgency across target customer interviews',
        'Align packaging and value outcomes with customer willingness-to-pay',
      ],
      coreMaterialTitle: 'Week 2 Core Pack: Value Proposition Architecture & Proof Kit',
      coreMaterialDesc:
        'Value proposition canvas, customer interview synthesis guide, and B2B ROI articulation playbook.',
      assignmentTitle: 'Validated Value Proposition Canvas & Buyer Evidence Summary',
      assignmentBrief:
        'Submit your refined value proposition statement, quantified buyer outcomes, and evidence gathered from target customer conversations.',
      deliverables: [
        'Core Value Proposition Canvas & ROI breakdown',
        'Summary notes from 3–5 customer discovery conversations',
        'Objection-handling and value-proof hypotheses for Friday workshop',
      ],
      workshopTitle: 'Friday Workshop: Value Proposition Precision Clinic',
      workshopSummary:
        'Live workshop refining value messaging, ROI proof, and buyer urgency with Panagiotis and fellow founders.',
      familiarityTopics: [
        'Translating technical features into tangible buyer economic value',
        'Distinguishing champion motivation from budget-holder approval criteria',
        'Validating value messaging through structured discovery calls',
      ],
    },
    {
      weekNumber: 3,
      title: 'Market Positioning',
      consultingPillar: 'Market Positioning',
      briefDescription:
        'Carve out a clear, defensible competitive position in your category so target buyers immediately understand why you win.',
      learningOutcomes: [
        'Define your competitive category wedge and clear "why you, why now" stance',
        'Map competitive alternatives cleanly without falling into feature parity traps',
        'Align brand messaging and market narrative around defensible strengths',
      ],
      coreMaterialTitle: 'Week 3 Core Pack: Category & Market Positioning Playbook',
      coreMaterialDesc:
        'Positioning matrix, competitive differentiation framework, and category narrative worksheets.',
      assignmentTitle: 'Market Positioning Matrix & Category Narrative Brief',
      assignmentBrief:
        'Present your competitive landscape, target beachhead segment, differentiation wedge, and crisp positioning statement.',
      deliverables: [
        'Competitive positioning map (your startup vs. status quo & rivals)',
        'Sharpened one-line positioning statement and 3 differentiation pillars',
        'Buyer messaging proof checklist',
      ],
      workshopTitle: 'Friday Workshop: Positioning Differentiation & Messaging Lab',
      workshopSummary:
        'Live Friday teardown sharpening competitive positioning, narrative clarity, and buyer resonance.',
      familiarityTopics: [
        'Winning a focused beachhead market before broad category expansion',
        'Comparing against status-quo workflows vs. direct software competitors',
        'Maintaining consistent positioning across product, sales, and pitch materials',
      ],
    },
    {
      weekNumber: 4,
      title: 'Go-to-Market Roadmap',
      consultingPillar: 'Go-to-Market Roadmap',
      briefDescription:
        'Design an actionable Go-to-Market plan covering channels, sales motion, customer support, and partner enablement.',
      learningOutcomes: [
        'Build a 90-day GTM execution plan with concrete pipeline targets and channel owners',
        'Identify where HubSpot, IWG, WISE, or papayaglobal accelerate operational rollout',
        'Connect demand generation campaigns directly to repeatable sales qualification',
      ],
      coreMaterialTitle: 'Week 4 Core Pack: Go-to-Market Roadmap & Partner Blueprint',
      coreMaterialDesc:
        'Channel selection matrix, CRM/funnel playbook, and GTM resource planning templates.',
      assignmentTitle: '90-Day Go-to-Market Roadmap & Channel Execution Plan',
      assignmentBrief:
        'Submit your target acquisition channels, sales funnel milestones, partner/tool stack requirements, and next 20 target accounts.',
      deliverables: [
        '90-day GTM execution timeline with channel KPIs',
        'Sales qualification stages and outreach cadence',
        'GTM partner support requirements checklist',
      ],
      workshopTitle: 'Friday Workshop: Go-to-Market Roadmap & Funnel Inspection',
      workshopSummary:
        'Hands-on Friday GTM clinic pressure-testing acquisition channels, sales handoffs, and launch velocity.',
      familiarityTopics: [
        'Sequencing outbound, partner-led, and inbound channels without spreading thin',
        'Structuring pilot-to-paid conversion gates inside a repeatable sales pipeline',
        'Using specialist GTM partners for sales CRM, workspace, banking, and hiring',
      ],
    },
    {
      weekNumber: 5,
      title: 'Business Strategy Validation',
      consultingPillar: 'Business Strategy Validation',
      briefDescription:
        'Stress-test revenue assumptions, pricing economics, delivery capacity, and strategic risks against live market evidence.',
      learningOutcomes: [
        'Validate unit economics, gross margins, and customer acquisition payback periods',
        'Eliminate fragile assumptions from your operating model using live traction signals',
        'Strengthen commercial governance and partner commitments',
      ],
      coreMaterialTitle: 'Week 5 Core Pack: Strategy Validation & Unit Economics Kit',
      coreMaterialDesc:
        'Business model validation rubric, pricing sensitivity sheet, and risk-mitigation templates.',
      assignmentTitle: 'Strategy Validation Dossier & Unit Economics Model',
      assignmentBrief:
        'Document tested vs. untested business assumptions, updated pricing/margin model, and mitigation actions for top risks.',
      deliverables: [
        'Assumptions validation log (validated vs. open experiments)',
        'Updated 12-month unit economics and cash runway view',
        'Operational bottleneck & delivery readiness notes',
      ],
      workshopTitle: 'Friday Workshop: Business Strategy & Economics Validation Lab',
      workshopSummary:
        'Cohort Friday clinic testing margin drivers, pricing models, and commercial viability.',
      familiarityTopics: [
        'Testing pricing tiers and contract structure with real buyer commitments',
        'Tracking contribution margin, CAC payback, and working-capital dynamics',
        'De-risking operational bottlenecks before rapid commercial scaling',
      ],
    },
    {
      weekNumber: 6,
      title: 'Funding Strategy Foundations and Investor Pitch Creation & Preparation',
      consultingPillar: 'Funding & Investor Pitch',
      briefDescription:
        'Align your capital strategy (angel, SEIS/EIS, VC, or non-dilutive) and craft an institutional-grade investor pitch deck.',
      learningOutcomes: [
        'Select the right funding path, round timing, and milestone-driven target raise',
        'Structure a sharp investor narrative connecting market proof, traction, and capital allocation',
        'Prepare clean data room fundamentals and tough diligence Q&A answers',
      ],
      coreMaterialTitle: 'Week 6 Core Pack: Funding Strategy & Investor Pitch Guide',
      coreMaterialDesc:
        'Capital strategy blueprint, 10-slide investor deck template, and diligence readiness checklist.',
      assignmentTitle: 'Funding Strategy Plan & Draft Investor Pitch Deck',
      assignmentBrief:
        'Submit your funding roadmap (target amount, use of funds, investor profile) together with your draft investor pitch deck.',
      deliverables: [
        'Draft Investor Pitch Deck (10–12 slides PDF or presentation link)',
        'Capital allocation & 18-month runway plan',
        'Top 10 investor Q&A preparation responses',
      ],
      workshopTitle: 'Friday Workshop: Investor Pitch Construction & Storytelling Clinic',
      workshopSummary:
        'Interactive Friday session refining slide sequencing, investment thesis clarity, and financial narrative.',
      familiarityTopics: [
        'Matching capital sources (SEIS/EIS angels, seed VCs, grants) to traction stage',
        'Tying raise size directly to value-inflection milestones for the next round',
        'Anticipating and answering investor diligence objections concisely',
      ],
    },
    {
      weekNumber: 7,
      title: 'Peer Reviews',
      consultingPillar: 'Peer Reviews',
      briefDescription:
        'Structured cohort peer critique rounds to sharpen pitches, challenge blind spots, and rehearse tough Q&A before Week 8 Showcase.',
      learningOutcomes: [
        'Deliver high-signal, constructive peer critique across strategy, GTM, and pitch clarity',
        'Refine slides and verbal delivery using direct feedback from fellow founders and advisors',
        'Polish demo timing and executive confidence under Q&A pressure',
      ],
      coreMaterialTitle: 'Week 7 Core Pack: Peer Review Rubric & Rehearsal Toolkit',
      coreMaterialDesc:
        'Structured peer-evaluation scorecard, presentation timing guide, and Q&A sparring prompts.',
      assignmentTitle: 'Peer Critique Synthesis & Rehearsal Deck Update',
      assignmentBrief:
        'Submit your updated presentation deck incorporating peer review findings plus structured feedback notes for your peer pod.',
      deliverables: [
        'Updated presentation deck (version-stamped after peer feedback)',
        'Completed Peer Review Scorecards for assigned cohort ventures',
        'Final polish action list ahead of Week 8 Showcase',
      ],
      workshopTitle: 'Friday Workshop: Full Cohort Peer Pitch Rehearsal',
      workshopSummary:
        'Moderated Friday peer-review pitch round where every founder presents and receives candid diagnostic feedback.',
      familiarityTopics: [
        'Spotting narrative gaps and unsupported claims during live founder pitches',
        'Delivering a crisp executive pitch within strict time boundaries',
        'Converting peer observations into rapid pre-Demo improvements',
      ],
    },
    {
      weekNumber: 8,
      title: 'Final Presentation & Review',
      consultingPillar: 'Final Presentation & Review',
      briefDescription:
        'Deliver your final accelerator presentation to Eupnea advisors, review cohort outcomes, and lock your post-program growth plan.',
      learningOutcomes: [
        'Present a refined, investor- and enterprise-ready final showcase deck',
        'Synthesise 8 weeks of progress into a 12-month post-accelerator action roadmap',
        'Complete Final Program Survey to unlock your Eupnea Completion Certificate',
      ],
      coreMaterialTitle: 'Week 8 Core Pack: Final Presentation Brief & Graduation Checklist',
      coreMaterialDesc:
        'Final presentation format guidelines, post-accelerator growth template, and completion checklist.',
      assignmentTitle: 'Final Accelerator Presentation & 12-Month Growth Roadmap',
      assignmentBrief:
        'Submit your final presentation deck and post-program execution roadmap ahead of Friday Final Presentation Showcase and Tuesday Final Review.',
      deliverables: [
        'Final Accelerator Presentation Deck (PDF or link)',
        '12-Month Post-Accelerator Execution & Hiring Roadmap',
        'Final Program Survey reflection notes',
      ],
      workshopTitle: 'Friday Workshop: Final Founder Presentations & Advisory Review',
      workshopSummary:
        'Culminating Friday presentation day with Panagiotis, Sree, advisors, and cohort peers.',
      familiarityTopics: [
        'Synthesising 8-week learnings into crisp strategic commitments',
        'Communicating traction proof points with executive brevity',
        'Executing next-90-day milestones seamlessly after program completion',
      ],
    },
  ]

  return weekDefs.map((w) => ({
    weekNumber: w.weekNumber,
    title: w.title,
    consultingPillar: w.consultingPillar,
    briefDescription: w.briefDescription,
    learningOutcomes: w.learningOutcomes,
    downloads: [
      {
        id: `w${w.weekNumber}-core`,
        title: w.coreMaterialTitle,
        description: w.coreMaterialDesc,
        fileType: 'PDF Guide',
        fileSize: `${1.4 + w.weekNumber * 0.1} MB`,
        isCoreMaterial: true,
      },
      {
        id: `w${w.weekNumber}-workbook`,
        title: `Week ${w.weekNumber} Applied Worksheet & Scoring Matrix`,
        description: `Structured working template to prepare your ${w.assignmentTitle}.`,
        fileType: 'Workbook',
        fileSize: '640 KB',
        isCoreMaterial: false,
      },
      {
        id: `w${w.weekNumber}-deck`,
        title: `Week ${w.weekNumber} Presentation Slide Template`,
        description: 'Clean Eupnea-structured deck layout for your Wednesday assignment submission.',
        fileType: 'Deck Template',
        fileSize: '890 KB',
        isCoreMaterial: false,
      },
    ],
    questionnaire: [
      {
        id: `w${w.weekNumber}-q1`,
        prompt: w.familiarityTopics[0],
        type: 'familiarity',
        helperText: '1 = Brand new to us · 3 = Partially applied · 5 = Deeply embedded & confident',
      },
      {
        id: `w${w.weekNumber}-q2`,
        prompt: w.familiarityTopics[1],
        type: 'familiarity',
        helperText: '1 = Brand new to us · 3 = Partially applied · 5 = Deeply embedded & confident',
      },
      {
        id: `w${w.weekNumber}-q3`,
        prompt: w.familiarityTopics[2],
        type: 'familiarity',
        helperText: '1 = Brand new to us · 3 = Partially applied · 5 = Deeply embedded & confident',
      },
      {
        id: `w${w.weekNumber}-q4`,
        prompt: `What is the single most important question or challenge from Week ${w.weekNumber} (${w.consultingPillar}) you want Panagiotis and our advisory team to examine?`,
        type: 'reflection',
      },
    ],
    assignment: {
      title: w.assignmentTitle,
      brief: w.assignmentBrief,
      deliverables: w.deliverables,
      dueDayLabel: 'Wednesday by 18:00 GMT',
    },
    mentoringSlots: [
      {
        id: `w${w.weekNumber}-slot-wed-am`,
        mentorName: 'Panagiotis Dimitrelis',
        mentorRole: 'Founder & Lead Strategist, Eupnea',
        dayLabel: 'Wednesday',
        timeLabel: '10:30–11:15 GMT',
        topicFocus: `${w.consultingPillar} Deep-Dive & Advisory Review`,
      },
      {
        id: `w${w.weekNumber}-slot-wed-pm`,
        mentorName: 'Sree',
        mentorRole: 'Program Operations & Growth Advisor',
        dayLabel: 'Wednesday',
        timeLabel: '15:00–15:45 GMT',
        topicFocus: 'Execution Roadmap, Partner Intros & Assignment Prep',
      },
      {
        id: `w${w.weekNumber}-slot-thu-am`,
        mentorName: 'Eupnea Senior Practice Advisor',
        mentorRole: `${w.consultingPillar} Practice Lead`,
        dayLabel: 'Thursday',
        timeLabel: '11:00–11:45 GMT',
        topicFocus: 'Post-Submission Review & Friday Workshop Readiness',
      },
    ],
    workshop: {
      title: w.workshopTitle,
      facilitator: 'Panagiotis Dimitrelis & Eupnea Consulting Team',
      timeLabel: 'Friday · 13:00–14:30 GMT',
      format: 'Live Interactive Cohort Workshop (Zoom + Breakout Pods)',
      summary: w.workshopSummary,
      joinLink: `https://meet.eupnea.co.uk/accelerator-week-${w.weekNumber}`,
    },
  }))
}

function buildCalendarEvents(): CalendarEvent[] {
  const events: CalendarEvent[] = [
    {
      id: 'evt-orientation',
      title: 'Cohort Orientation & Platform Onboarding',
      category: 'program_milestone',
      weekNumber: null,
      dayOffsetFromStart: 0,
      startTime: '09:30',
      endTime: '10:30',
      host: 'Panagiotis Dimitrelis & Sree',
      description: 'Welcome briefing, T&Cs walk-through, 8-week cadence overview, and founder introductions.',
      locationOrLink: 'https://meet.eupnea.co.uk/accelerator-orientation',
      bookable: false,
    },
  ]

  for (let w = 1; w <= 8; w++) {
    const base = (w - 1) * 7
    events.push(
      {
        id: `evt-w${w}-release`,
        title: `Week ${w} Materials Release (DD)`,
        category: 'program_milestone',
        weekNumber: w,
        dayOffsetFromStart: base,
        startTime: '09:00',
        endTime: '09:30',
        host: 'Eupnea Program Desk',
        description: `Download Week ${w} core material pack on Monday to complete tile ${w}DD.`,
        locationOrLink: `/weeks/${w}#downloads`,
        bookable: false,
      },
      {
        id: `evt-w${w}-bm-deadline`,
        title: `Week ${w} Mentoring Window (Wed/Thu Opt-in BM*)`,
        category: 'mentoring',
        weekNumber: w,
        dayOffsetFromStart: base + 2, // Wednesday of that week (Wed/Thu only)
        startTime: '10:30',
        endTime: '11:15',
        host: 'Sree & Panagiotis Dimitrelis',
        description: `Opt-in 1-to-1 mentoring slots available exclusively on Wednesdays and Thursdays for Week ${w} (completes ${w}BM*, excluded from %).`,
        locationOrLink: `/weeks/${w}#sessions`,
        bookable: true,
      },
      {
        id: `evt-w${w}-sa-deadline`,
        title: `Week ${w} Assignment Submission Deadline (SA)`,
        category: 'deadline',
        weekNumber: w,
        dayOffsetFromStart: base + 2,
        startTime: '18:00',
        endTime: '18:30',
        host: 'Eupnea Advisory Team',
        description: `Submit your Week ${w} assignment & presentation deck to complete tile ${w}SA.`,
        locationOrLink: `/weeks/${w}#assignment`,
        bookable: false,
      },
      {
        id: `evt-w${w}-bw-deadline`,
        title: `Book Friday Workshop Cutoff (BW)`,
        category: 'deadline',
        weekNumber: w,
        dayOffsetFromStart: base + 3,
        startTime: '17:00',
        endTime: '17:30',
        host: 'Sree · Program Operations',
        description: `Confirm your seat for Week ${w} Friday Workshop by Thursday to complete tile ${w}BW.`,
        locationOrLink: `/weeks/${w}#sessions`,
        bookable: true,
      },
      {
        id: `evt-w${w}-workshop`,
        title: `Week ${w} Friday Live Workshop (W)`,
        category: 'workshop',
        weekNumber: w,
        dayOffsetFromStart: base + 4, // Friday ONLY
        startTime: '13:00',
        endTime: '14:30',
        host: 'Panagiotis Dimitrelis & Practice Leads',
        description: `Scheduled Friday-only cohort live workshop for Week ${w}. Attendance completes tile ${w}W.`,
        locationOrLink: `https://meet.eupnea.co.uk/accelerator-week-${w}`,
        bookable: true,
      },
      {
        id: `evt-w${w}-recommendations`,
        title: `Week ${w} Consulting Recommendations Published (R)`,
        category: 'program_milestone',
        weekNumber: w,
        dayOffsetFromStart: base + 8,
        startTime: '12:00',
        endTime: '12:30',
        host: 'Panagiotis Dimitrelis & Advisory Team',
        description: `Tailored consulting recommendations following your Week ${w} work & Friday workshop (${w}R).`,
        locationOrLink: `/weeks/${w}#recommendations`,
        bookable: false,
      }
    )
  }

  // Partner clinic session (scheduled Thu Week 4)
  events.push({
    id: 'evt-partner-hubspot',
    title: 'HubSpot Partner Session: Deploy Sales & Marketing Funnel',
    category: 'partner_clinic',
    weekNumber: 4,
    dayOffsetFromStart: 24,
    startTime: '15:00',
    endTime: '16:30',
    host: 'HubSpot for Startups Desk',
    description: 'Set up scalable deal pipelines, customer service workflows, and GTM attribution.',
    locationOrLink: '/community?tab=partners',
    bookable: true,
  })

  return events
}

export function createInitialDatabase(): AcceleratorDatabase {
  const participants: Participant[] = [
    {
      id: 'founder-elena',
      role: 'founder',
      name: 'Elena Vance',
      title: 'Founder & CEO',
      email: 'elena@veridiangrid.co.uk',
      accessCode: 'EUPNEA-MON26',
      company: 'Veridian Grid AI',
      sector: 'CleanTech & Grid Intelligence',
      stage: 'Pre-Seed',
      cohort: 'December 2026 Intake',
      startDate: '2026-12-07', // Starts NEXT MONDAY! Ideal for Monday rollout walkthrough
      bio: 'Building real-time grid flexibility forecasting for commercial microgrids across the UK.',
      leadAdvisor: 'Panagiotis Dimitrelis',
      termsAcceptedAt: null,
      termsDownloadedAt: null,
      orientationCompletedAt: null,
      createdAt: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 'founder-marcus',
      role: 'founder',
      name: 'Marcus Thorne',
      title: 'Co-Founder & Managing Director',
      email: 'marcus@kestrelbio.io',
      accessCode: 'EUPNEA-W3',
      company: 'Kestrel BioLogistics',
      sector: 'HealthTech & Cold-Chain Operations',
      stage: 'Seed',
      cohort: 'Autumn 2026 Cohort',
      startDate: '2026-11-16', // Currently in Week 3 (since today is 2026-12-02!)
      bio: 'Autonomous cold-chain telemetry and compliance routing for biologics trials.',
      leadAdvisor: 'Panagiotis Dimitrelis',
      termsAcceptedAt: '2026-11-15T16:20:00.000Z',
      termsDownloadedAt: '2026-11-15T16:18:00.000Z',
      orientationCompletedAt: '2026-11-16T11:00:00.000Z',
      createdAt: '2026-11-10T09:00:00.000Z',
    },
    {
      id: 'founder-priya',
      role: 'founder',
      name: 'Priya Nair',
      title: 'Founder',
      email: 'priya@aureliapay.com',
      accessCode: 'EUPNEA-W8',
      company: 'Aurelia Treasury',
      sector: 'B2B FinTech Infrastructure',
      stage: 'Seed',
      cohort: 'Early Autumn 2026 Cohort',
      startDate: '2026-10-05', // All 8 weeks completed!
      bio: 'Multi-currency liquidity automation for European mid-market importers.',
      leadAdvisor: 'Panagiotis Dimitrelis',
      termsAcceptedAt: '2026-10-04T14:00:00.000Z',
      termsDownloadedAt: '2026-10-04T13:58:00.000Z',
      orientationCompletedAt: '2026-10-05T11:30:00.000Z',
      createdAt: '2026-10-01T09:00:00.000Z',
    },
    {
      id: 'admin-sree',
      role: 'admin',
      name: 'Sree',
      title: 'Program Communications & Operations Lead',
      email: 'sree@eupnea.co.uk',
      accessCode: 'SREE-OPS-2026',
      company: 'Eupnea Ltd',
      sector: 'Program Operations',
      stage: 'Program Team',
      cohort: 'All Cohorts',
      startDate: '2026-10-05',
      bio: 'Manages founder communications, session bookings, feedback collection, attendance verification, and cohort reporting.',
      leadAdvisor: 'Panagiotis Dimitrelis',
      termsAcceptedAt: '2026-10-01T09:00:00.000Z',
      termsDownloadedAt: '2026-10-01T09:00:00.000Z',
      orientationCompletedAt: '2026-10-01T09:00:00.000Z',
      createdAt: '2026-10-01T09:00:00.000Z',
    },
    {
      id: 'admin-panagiotis',
      role: 'admin',
      name: 'Panagiotis Dimitrelis',
      title: 'Founder & Lead Strategic Advisor',
      email: 'pdimitrelis@eupnea.co.uk',
      accessCode: 'PANAGIOTIS-2026',
      company: 'Eupnea Ltd',
      sector: 'Management Consulting & Accelerator',
      stage: 'Program Director',
      cohort: 'All Cohorts',
      startDate: '2026-10-05',
      bio: 'Founder of Eupnea. Over 20 years of corporate, analytical, and entrepreneurial leadership across UK and European markets.',
      leadAdvisor: 'Panagiotis Dimitrelis',
      termsAcceptedAt: '2026-10-01T09:00:00.000Z',
      termsDownloadedAt: '2026-10-01T09:00:00.000Z',
      orientationCompletedAt: '2026-10-01T09:00:00.000Z',
      createdAt: '2026-10-01T09:00:00.000Z',
    },
  ]

  const weekRecords: ParticipantWeekRecord[] = []

  // Seed Marcus (active Week 3): Weeks 1 & 2 100% done (Week 2 intentionally skipped opt-in mentoring to prove 100% still holds!), Week 3 partially completed
  for (let w = 1; w <= 8; w++) {
    if (w === 1) {
      weekRecords.push({
        participantId: 'founder-marcus',
        weekNumber: 1,
        downloadedMaterialIds: ['w1-core', 'w1-workbook'],
        ddCompletedAt: '2026-11-16T09:40:00.000Z',
        bmBookedAt: '2026-11-17T10:15:00.000Z',
        bmSlotId: 'w1-slot-tue-am',
        mAttended: true,
        mAttendedAt: '2026-11-17T11:15:00.000Z',
        saSubmittedAt: '2026-11-18T16:40:00.000Z',
        bwBookedAt: '2026-11-19T11:00:00.000Z',
        wAttended: true,
        wAttendedAt: '2026-11-20T14:30:00.000Z',
        rPublishedAt: '2026-11-24T12:15:00.000Z',
        recommendation: {
          summary:
            'Strong clinical cold-chain problem framing. Focus your Week 2 segmentation strictly on mid-tier UK biologics distributors rather than Tier-1 pharma procurement where sales cycles exceed 12 months.',
          strengths: [
            'Quantified £180k annual spoilage cost per regional depot clearly',
            'Sharp differentiation around real-time MHRA compliance audit logs',
          ],
          priorityActions: [
            'Narrow Week 2 discovery interviews to 5 Quality Assurance Directors at clinical logistics operators',
            'Replace generic ROI claims with pilot payback within 45 days',
          ],
          advisorName: 'Panagiotis Dimitrelis',
          publishedAt: '2026-11-24T12:15:00.000Z',
        },
        questionnaireResponse: {
          submittedAt: '2026-11-17T15:00:00.000Z',
          answers: {
            'w1-q1': 4,
            'w1-q2': 3,
            'w1-q3': 4,
            'w1-q4': 'Should we target NHS trusts directly or via private clinical logistics partners first?',
          },
          averageFamiliarity: 3.7,
        },
        submissions: [
          {
            id: 'sub-marcus-w1',
            title: 'Kestrel Strategic Wedge & 8-Week Milestone Charter',
            notes: 'Focused on MHRA-compliant cold-chain monitoring wedge for UK biologics couriers.',
            presentationUrl: 'https://docs.kestrelbio.io/eupnea-week1-charter',
            fileName: 'Kestrel_Week1_Strategic_Wedge.pdf',
            storedFileName: null,
            fileSize: 1245000,
            submittedAt: '2026-11-18T16:40:00.000Z',
            status: 'Reviewed',
            reviewerNote: 'Reviewed by Panagiotis prior to Tuesday recommendations release.',
          },
        ],
        feedback: {
          submittedAt: '2026-11-20T16:00:00.000Z',
          materialRating: 5,
          sessionRating: 5,
          clarityRating: 5,
          highlights: 'The Friday market-wedge teardown saved us months of pursuing the wrong buyer persona.',
          improvements: 'Would love an extra 10 minutes on UK NHS procurement paths.',
        },
      })
    } else if (w === 2) {
      weekRecords.push({
        participantId: 'founder-marcus',
        weekNumber: 2,
        downloadedMaterialIds: ['w2-core'],
        ddCompletedAt: '2026-11-23T09:15:00.000Z',
        bmBookedAt: null, // Intentionally NOT opted into mentoring in Week 2 -> still shows 100%!
        bmSlotId: null,
        mAttended: false,
        mAttendedAt: null,
        saSubmittedAt: '2026-11-25T17:10:00.000Z',
        bwBookedAt: '2026-11-26T10:05:00.000Z',
        wAttended: true,
        wAttendedAt: '2026-11-27T14:30:00.000Z',
        rPublishedAt: '2026-12-01T12:10:00.000Z',
        recommendation: {
          summary:
            'Your 5 QA Director interviews validated the £42k/year compliance reporting pain. Move into Week 3 by turning those audit exports into your primary Day-1 product activation hook.',
          strengths: [
            'Crisp separation between Quality Assurance champions and Finance budget sign-off',
            'Compelling pricing anchor at £950/month per depot',
          ],
          priorityActions: [
            'Build an interactive 1-click MHRA temperature excursion PDF preview in Week 3',
            'Join Wednesday Microsoft Partner Clinic to review Azure IoT ingestion security',
          ],
          advisorName: 'Panagiotis Dimitrelis',
          publishedAt: '2026-12-01T12:10:00.000Z',
        },
        questionnaireResponse: {
          submittedAt: '2026-11-24T13:20:00.000Z',
          answers: {
            'w2-q1': 4,
            'w2-q2': 4,
            'w2-q3': 3,
            'w2-q4': 'How should we weight multi-site operators vs single-hub labs in our ICP scoring?',
          },
          averageFamiliarity: 3.7,
        },
        submissions: [
          {
            id: 'sub-marcus-w2',
            title: 'Kestrel ICP Matrix & 5 QA Director Interviews',
            notes: 'Interviewed 5 regional UK biologics logistics QA directors.',
            presentationUrl: '',
            fileName: 'Kestrel_Week2_ICP_Synthesis.pdf',
            storedFileName: null,
            fileSize: 980400,
            submittedAt: '2026-11-25T17:10:00.000Z',
            status: 'Reviewed',
          },
        ],
        feedback: {
          submittedAt: '2026-11-27T15:30:00.000Z',
          materialRating: 5,
          sessionRating: 4,
          clarityRating: 5,
          highlights: 'Discovery interview script helped get immediate candid responses from prospects.',
          improvements: 'All clear this week.',
        },
      })
    } else if (w === 3) {
      weekRecords.push({
        participantId: 'founder-marcus',
        weekNumber: 3,
        downloadedMaterialIds: ['w3-core'],
        ddCompletedAt: '2026-11-30T09:30:00.000Z',
        bmBookedAt: '2026-12-01T11:20:00.000Z',
        bmSlotId: 'w3-slot-tue-am',
        mAttended: false,
        mAttendedAt: null,
        saSubmittedAt: null, // Today is Wednesday Dec 2 — due today!
        bwBookedAt: null,
        wAttended: false,
        wAttendedAt: null,
        rPublishedAt: null,
        recommendation: null,
        questionnaireResponse: null,
        submissions: [],
        feedback: null,
      })
    }
  }

  // Seed Priya (Weeks 1–8 completed -> eligible for Final Survey & Certificate!)
  for (let w = 1; w <= 8; w++) {
    weekRecords.push({
      participantId: 'founder-priya',
      weekNumber: w,
      downloadedMaterialIds: [`w${w}-core`],
      ddCompletedAt: `2026-10-${String(Math.min(28, 5 + (w - 1) * 3)).padStart(2, '0')}T09:15:00.000Z`,
      bmBookedAt: w % 2 === 1 ? `2026-10-${String(Math.min(28, 6 + (w - 1) * 3)).padStart(2, '0')}T10:00:00.000Z` : null,
      bmSlotId: w % 2 === 1 ? `w${w}-slot-tue-am` : null,
      mAttended: w % 2 === 1,
      mAttendedAt: w % 2 === 1 ? `2026-10-${String(Math.min(28, 7 + (w - 1) * 3)).padStart(2, '0')}T11:00:00.000Z` : null,
      saSubmittedAt: `2026-10-${String(Math.min(28, 7 + (w - 1) * 3)).padStart(2, '0')}T16:45:00.000Z`,
      bwBookedAt: `2026-10-${String(Math.min(28, 8 + (w - 1) * 3)).padStart(2, '0')}T10:20:00.000Z`,
      wAttended: true,
      wAttendedAt: `2026-10-${String(Math.min(28, 9 + (w - 1) * 3)).padStart(2, '0')}T14:30:00.000Z`,
      rPublishedAt: `2026-10-${String(Math.min(28, 12 + (w - 1) * 3)).padStart(2, '0')}T12:00:00.000Z`,
      recommendation: {
        summary: `Week ${w} deliverables demonstrated disciplined execution across Aurelia Treasury's UK-EU FX corridor wedge and clear investor-grade unit economics.`,
        strengths: [
          `Strong quantitative clarity across Week ${w} assignment criteria`,
          'Active contribution during Friday peer workshop clinic',
        ],
        priorityActions: [
          'Maintain weekly cadence with design partners and keep pipeline hygiene tight',
        ],
        advisorName: 'Panagiotis Dimitrelis',
        publishedAt: `2026-10-${String(Math.min(28, 12 + (w - 1) * 3)).padStart(2, '0')}T12:00:00.000Z`,
      },
      questionnaireResponse: {
        submittedAt: `2026-10-${String(Math.min(28, 7 + (w - 1) * 3)).padStart(2, '0')}T14:00:00.000Z`,
        answers: { [`w${w}-q1`]: 4, [`w${w}-q2`]: 5, [`w${w}-q3`]: 4, [`w${w}-q4`]: 'Reviewed with advisor.' },
        averageFamiliarity: 4.3,
      },
      submissions: [
        {
          id: `sub-priya-w${w}`,
          title: `Aurelia Treasury — Week ${w} Deliverable`,
          notes: `Completed Week ${w} module workbook and executive deck.`,
          presentationUrl: `https://aureliapay.com/deck-w${w}`,
          fileName: `Aurelia_Week${w}_Submission.pdf`,
          storedFileName: null,
          fileSize: 1510000,
          submittedAt: `2026-10-${String(Math.min(28, 7 + (w - 1) * 3)).padStart(2, '0')}T16:45:00.000Z`,
          status: 'Reviewed',
        },
      ],
      feedback: {
        submittedAt: `2026-10-${String(Math.min(28, 9 + (w - 1) * 3)).padStart(2, '0')}T16:00:00.000Z`,
        materialRating: 5,
        sessionRating: 5,
        clarityRating: 5,
        highlights: 'Clear, pragmatic frameworks grounded in real European commercial scaling.',
        improvements: 'None.',
      },
    })
  }

  const bookings: ParticipantBooking[] = [
    {
      id: 'bk-marcus-w3-mentoring',
      participantId: 'founder-marcus',
      eventId: 'evt-w3-bm-deadline',
      weekNumber: 3,
      bookingType: 'mentoring',
      title: 'Week 3 Mentoring · Panagiotis Dimitrelis (Wednesday)',
      date: '2026-12-02',
      timeLabel: '10:30–11:15 GMT',
      hostName: 'Panagiotis Dimitrelis',
      topicNotes: 'Reviewing MHRA 1-click export market positioning before Friday workshop.',
      status: 'Confirmed',
      createdAt: '2026-12-01T11:20:00.000Z',
    },
    {
      id: 'bk-marcus-hubspot',
      participantId: 'founder-marcus',
      eventId: 'evt-partner-hubspot',
      weekNumber: 4,
      bookingType: 'partner_clinic',
      title: 'HubSpot Partner Session: Deploy Sales & Marketing Funnel',
      date: '2026-12-10',
      timeLabel: '15:00–16:30 GMT',
      hostName: 'HubSpot for Startups Desk',
      topicNotes: 'Sales CRM pipeline setup ahead of Week 4 Go-to-Market Roadmap.',
      status: 'Confirmed',
      createdAt: '2026-12-01T14:00:00.000Z',
    },
  ]

  const communityPosts: CommunityPost[] = [
    {
      id: 'post-welcome-cohort',
      channel: 'announcements',
      authorId: 'admin-panagiotis',
      authorName: 'Panagiotis Dimitrelis',
      authorRoleLabel: 'Program Founder · Eupnea',
      authorCompany: 'Eupnea Ltd',
      title: 'Welcome to the Eupnea Accelerator Delivery Platform — Cohort Cadence & Expectations',
      body: 'Welcome founders. Every week follows a deliberate rhythm: download your core material on Monday (DD), optionally book a Wednesday/Thursday 1-to-1 mentoring slot via Sree’s mentoring link (BM*), submit your assignment by Wednesday (SA), book your specific Friday Workshop via Sree’s workshop link (BW), join us live on Friday (W), and receive tailored consulting recommendations the following Tuesday (R).',
      tags: ['Orientation', 'Program Cadence', 'Welcome'],
      createdAt: '2026-11-30T09:00:00.000Z',
      replies: [
        {
          id: 'rep-1',
          authorId: 'admin-sree',
          authorName: 'Sree',
          authorRoleLabel: 'Program Operations Lead',
          body: 'Hi everyone! Message me anytime here or in Direct Messages if you need help with Friday workshop bookings, Wed/Thu mentoring links, partner introductions (HubSpot, IWG, WISE, papayaglobal), or upcoming Guest Speaker sessions.',
          createdAt: '2026-11-30T09:15:00.000Z',
        },
      ],
    },
    {
      id: 'post-partner-perks',
      channel: 'partners',
      authorId: 'admin-sree',
      authorName: 'Sree',
      authorRoleLabel: 'Program Operations Lead',
      authorCompany: 'Eupnea Ltd',
      title: 'GTM Execution Support & Key Partners: HubSpot, IWG, WISE & papayaglobal',
      body: 'Complete the Partner Support Request form in the Program Partners tab to tell us which GTM areas you need support in (workplace, team building, business banking, sales platform, customer service, marketing, partnerships, or Other). You can also express direct interest to interact with HubSpot, IWG, WISE, and papayaglobal.',
      tags: ['HubSpot', 'IWG', 'WISE', 'papayaglobal'],
      createdAt: '2026-12-01T11:30:00.000Z',
      replies: [],
    },
    {
      id: 'post-peer-intros',
      channel: 'peers',
      authorId: 'founder-marcus',
      authorName: 'Marcus Thorne',
      authorRoleLabel: 'Founder · Kestrel BioLogistics',
      authorCompany: 'Kestrel BioLogistics',
      title: 'Cohort Intro & Looking for Feedback on Our Pilot Pricing Structure',
      body: 'Hey cohort! We are building cold-chain compliance automation for clinical biologics couriers in the UK. Happy to swap feedback on anyone’s Discovery & Value Proposition work ahead of Friday’s workshops!',
      tags: ['Peer Feedback', 'HealthTech', 'Pricing'],
      createdAt: '2026-12-02T10:15:00.000Z',
      replies: [
        {
          id: 'rep-3',
          authorId: 'founder-priya',
          authorName: 'Priya Nair',
          authorRoleLabel: 'Founder · Aurelia Treasury (Graduating)',
          body: 'Welcome Marcus and incoming Monday founders! Happy to share how we framed our Go-to-Market Roadmap and Funding Strategy pitch deck.',
          createdAt: '2026-12-02T11:05:00.000Z',
        },
      ],
    },
  ]

  const directMessages: DirectMessage[] = [
    {
      id: 'dm-elena-1',
      participantId: 'founder-elena',
      senderId: 'admin-sree',
      senderName: 'Sree (Program Operations)',
      senderRole: 'admin',
      body: 'Hi Elena — excited to welcome Veridian Grid AI on Monday 7 Dec! Feel free to download the Terms & Conditions, explore Orientation, and message me here if you need anything before kickoff.',
      createdAt: '2026-12-02T12:00:00.000Z',
    },
    {
      id: 'dm-marcus-1',
      participantId: 'founder-marcus',
      senderId: 'admin-panagiotis',
      senderName: 'Panagiotis Dimitrelis',
      senderRole: 'admin',
      body: 'Marcus, your Week 2 Consulting Recommendations are live. Looking forward to your Week 3 Market Positioning submission today.',
      createdAt: '2026-12-01T12:20:00.000Z',
    },
  ]

  return {
    settings: {
      cohortName: 'Eupnea Accelerator Program',
      referenceDateOverride: null,
      termsVersion: 'October 2026 Edition (v2.1)',
      workshopBookingLink: 'https://calendly.com/sree-eupnea/friday-workshops',
      mentoringBookingLink: 'https://calendly.com/sree-eupnea/mentoring-wed-thu',
      updatedAt: '2026-12-03T12:00:00.000Z',
    },
    participants,
    weeks: buildWeeks(),
    weekRecords,
    calendarEvents: buildCalendarEvents(),
    bookings,
    communityPosts,
    directMessages,
    finalSurveys: [],
    guestSpeakers: GUEST_SPEAKERS,
    partnerSupportRequests: [],
    partnerInterests: [],
  }
}
