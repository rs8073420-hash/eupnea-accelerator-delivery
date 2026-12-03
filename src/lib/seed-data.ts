import type {
  AcceleratorDatabase,
  CalendarEvent,
  CommunityPost,
  DirectMessage,
  Participant,
  ParticipantBooking,
  ParticipantWeekRecord,
  ProgramWeek,
} from './types'

export const EUPNEA_PARTNERS = [
  {
    id: 'partner-microsoft',
    name: 'Microsoft',
    category: 'Cloud & AI Infrastructure',
    perks: 'Azure startup architecture review & AI readiness credits advisory',
    contactLead: 'Charlotte Evans (Partner Architect)',
    officeHours: 'Wednesdays · 14:00–15:30 GMT',
    description:
      'Modernise cloud architecture, adopt secure AI co-pilots, and align enterprise infrastructure for scalable deployment.',
  },
  {
    id: 'partner-adobe',
    name: 'Adobe',
    category: 'Customer Experience & Content',
    perks: 'Digital journey mapping & content-led enterprise GTM sessions',
    contactLead: 'Daniel Hoffman (DX Strategist)',
    officeHours: 'Thursdays · 11:00–12:30 GMT',
    description:
      'Design personalised multi-channel customer experiences and content workflows that accelerate sales cycles.',
  },
  {
    id: 'partner-hubspot',
    name: 'HubSpot',
    category: 'CRM, Marketing & Sales Growth',
    perks: 'Growth CRM setup & demand-gen attribution coaching',
    contactLead: 'Nadia Patel (Scale Partner Manager)',
    officeHours: 'Tuesdays · 15:00–16:30 GMT',
    description:
      'Build repeatable pipeline conversion from audience targeting through structured sales execution and service retention.',
  },
  {
    id: 'partner-celonis',
    name: 'Celonis',
    category: 'Process Mining & Operations',
    perks: 'Operational bottleneck discovery & process efficiency diagnostics',
    contactLead: 'Lukas Weber (Process Excellence Lead)',
    officeHours: 'Fridays · 10:00–11:30 GMT',
    description:
      'Spot operational friction early, unlock capacity across order and delivery flows, and automate high-leverage workflows.',
  },
  {
    id: 'partner-informatica',
    name: 'Informatica',
    category: 'Data Governance & Cloud Intelligence',
    perks: 'Business 360 data architecture & UK/EU compliance blueprint',
    contactLead: 'Hannah Brooks (Data Governance Specialist)',
    officeHours: 'Thursdays · 15:00–16:00 GMT',
    description:
      'Establish clean customer, product, and operational data foundations ready for enterprise procurement and AI.',
  },
]

export const GUEST_SPEAKERS = [
  {
    id: 'speaker-mark-costello',
    name: 'Mark Costello',
    role: 'CEO, Hubb',
    topic: 'Scaling B2B Commercial Engines Without Losing Founder Focus',
    weekFocus: 2,
    sessionDate: '2026-12-10',
    timeLabel: '16:00–17:00 GMT',
    bio: 'Seasoned software CEO featured on Eupnea Leader Insights, sharing lessons on enterprise buyer trust and pricing clarity.',
  },
  {
    id: 'speaker-claire-bennett',
    name: 'Claire Bennett',
    role: 'Managing Partner, Thames Seed Syndicate',
    topic: 'What UK SEIS/EIS Angels & Seed Lead VCs Expect in Your Data Room',
    weekFocus: 4,
    sessionDate: '2026-12-24',
    timeLabel: '15:30–16:30 GMT',
    bio: 'Led 24 UK B2B pre-seed and seed investments across climate, fintech, and industrial workflow automation.',
  },
  {
    id: 'speaker-dr-arjun-mehta',
    name: 'Dr. Arjun Mehta',
    role: 'VP Applied AI, Meridian Enterprise Labs',
    topic: 'Deploying Practical AI Into Regulated Enterprise Workflows',
    weekFocus: 3,
    sessionDate: '2026-12-17',
    timeLabel: '16:00–17:00 GMT',
    bio: 'Advises Fortune 500 and high-growth startups on moving AI prototypes into reliable, auditable production.',
  },
  {
    id: 'speaker-sophia-lindqvist',
    name: 'Sophia Lindqvist',
    role: 'Former COO, Nordic Freight Exchange',
    topic: 'Designing Unit Economics & Delivery Operations Before Series A',
    weekFocus: 7,
    sessionDate: '2027-01-14',
    timeLabel: '16:00–17:00 GMT',
    bio: 'Scaled cross-border European logistics operations from 12 to 180 staff while improving gross margins by 19 points.',
  },
]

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
      title: 'Strategic Foundation & Value Architecture',
      consultingPillar: 'Strategy',
      briefDescription:
        'Clarify your sharp market wedge, test core commercial assumptions, and lock your 8-week execution thesis with Eupnea advisors.',
      learningOutcomes: [
        'Articulate a defensible problem-value thesis grounded in measurable buyer urgency',
        'Separate signal from noise in early growth priorities using Eupnea’s Strategy Matrix',
        'Set concrete 8-week commercial and product milestones ahead of Demo Review',
      ],
      coreMaterialTitle: 'Week 1 Core Pack: Strategic Foundation & Value Architecture',
      coreMaterialDesc:
        'Essential Monday reading pack covering value proposition architecture, market wedge selection, and 8-week KPI alignment.',
      assignmentTitle: '1-Page Strategic Wedge & 8-Week Milestone Charter',
      assignmentBrief:
        'Distil your startup’s core positioning, target buyer pain, why-now catalyst, and three measurable outcomes for the next 8 weeks.',
      deliverables: [
        'Completed Strategic Wedge Canvas (PDF or slide deck)',
        '3 measurable 8-week cohort milestones with baseline metrics',
        'Top 2 strategic risks you want Eupnea consulting review on',
      ],
      workshopTitle: 'Friday Workshop: Stress-Testing Your Market Wedge Live',
      workshopSummary:
        'Interactive peer & advisor workshop dissecting positioning clarity, competitive differentiation, and strategic trade-offs.',
      familiarityTopics: [
        'Defining a quantifiable customer pain point vs. generic feature value',
        'Structuring a 90-day strategic milestone tree with leading indicators',
        'Evaluating competitive moats across switching costs, data, and distribution',
      ],
    },
    {
      weekNumber: 2,
      title: 'Customer Discovery & Precision Segmentation',
      consultingPillar: 'Customer',
      briefDescription:
        'Map your highest-propensity customer segments, sharpen ideal buyer personas, and run structured discovery validation interviews.',
      learningOutcomes: [
        'Segment buyers by willingness-to-pay, urgency, and sales cycle velocity',
        'Identify economic buyers vs. champions inside B2B or B2C funnels',
        'Translate qualitative customer interviews into repeatable ICP criteria',
      ],
      coreMaterialTitle: 'Week 2 Core Pack: Customer Segmentation & Discovery Playbook',
      coreMaterialDesc:
        'Eupnea’s analytical customer profiling framework, interview script kit, and willingness-to-pay diagnostic.',
      assignmentTitle: 'ICP Matrix & 5-Interview Validation Summary',
      assignmentBrief:
        'Submit your segmented target customer matrix along with synthesis notes from customer discovery conversations and friction points.',
      deliverables: [
        'Primary vs. Secondary ICP scoring sheet or presentation slides',
        'Evidence log from 3–5 buyer conversations (objections & triggers)',
        'Updated pricing/packaging hypothesis for Friday review',
      ],
      workshopTitle: 'Friday Workshop: Buyer Psychology & Segmentation Clinics',
      workshopSummary:
        'Hands-on segmentation teardown with Eupnea consultants—refine your ICP and remove low-converting segments.',
      familiarityTopics: [
        'Propensity-based segmentation vs. broad demographic targeting',
        'Separating stated buyer interest from actual budget-backed urgency',
        'Structuring non-leading discovery interviews to uncover true workflows',
      ],
    },
    {
      weekNumber: 3,
      title: 'Product Readiness & Practical AI Capability',
      consultingPillar: 'Product',
      briefDescription:
        'Align your product roadmap around retention-driving capabilities and evaluate where responsible AI elevates customer value.',
      learningOutcomes: [
        'Prioritise product backlog items by customer impact vs. engineering effort',
        'Design practical, trustworthy AI/automation capabilities without over-engineering',
        'Prepare product proof narratives that shorten enterprise pilot approvals',
      ],
      coreMaterialTitle: 'Week 3 Core Pack: Product Architecture & AI Readiness Guide',
      coreMaterialDesc:
        'Frameworks for roadmap discipline, onboarding time-to-value, and responsible AI adoption aligned with Microsoft & Informatica.',
      assignmentTitle: 'Product Value Loop & 60-Day Roadmap Deck',
      assignmentBrief:
        'Present your core user activation journey, top retention lever, and how technology or AI amplifies customer ROI.',
      deliverables: [
        'Annotated product journey / activation flow (slides or PDF)',
        'Now / Next / Later roadmap tied to customer feedback',
        'AI & data readiness self-assessment notes',
      ],
      workshopTitle: 'Friday Workshop: Time-to-Value & Product Architecture Teardown',
      workshopSummary:
        'Live walkthrough of founder product demos, onboarding friction audits, and defensible capability roadmaps.',
      familiarityTopics: [
        'Measuring time-to-first-value and leading activation cohorts',
        'Evaluating build-vs-buy and human-in-the-loop reliability for AI features',
        'Linking product telemetry directly to commercial expansion triggers',
      ],
    },
    {
      weekNumber: 4,
      title: 'Positioning, Narrative & Demand Marketing',
      consultingPillar: 'Marketing',
      briefDescription:
        'Craft unmistakable brand messaging, sharpen demand generation economics, and turn customer proof into inbound momentum.',
      learningOutcomes: [
        'Rewrite homepage and pitch narratives for immediate executive comprehension',
        'Design high-intent marketing experiments across content, partnerships, and outbound',
        'Connect marketing attribution directly to qualified sales pipeline',
      ],
      coreMaterialTitle: 'Week 4 Core Pack: Narrative Engineering & Demand Playbook',
      coreMaterialDesc:
        'Messaging hierarchy toolkit, Adobe/HubSpot alignment notes, and B2B demand funnel benchmarks.',
      assignmentTitle: 'Messaging Hierarchy & 30-Day Demand Experiment Plan',
      assignmentBrief:
        'Submit your refreshed one-liner, narrative arc, target channel mix, and two measurable demand campaigns.',
      deliverables: [
        'Before/after value messaging deck (max 6 slides)',
        'Channel CAC & conversion assumptions sheet',
        'Draft flagship case-study or proof narrative outline',
      ],
      workshopTitle: 'Friday Workshop: Pitch Narrative & Messaging Critique',
      workshopSummary:
        'Live message testing with Panagiotis and fellow founders—eliminate jargon and sharpen conversion clarity.',
      familiarityTopics: [
        'Structuring category narrative vs. feature-list marketing',
        'Measuring full-funnel pipeline attribution from first touch to close',
        'Turning early design partners into credible proof assets',
      ],
    },
    {
      weekNumber: 5,
      title: 'Channels, Enterprise Sales & Partner GTM',
      consultingPillar: 'Channels & Services',
      briefDescription:
        'Architect repeatable sales processes, qualification playbooks, and ecosystem partner distribution routes.',
      learningOutcomes: [
        'Map a structured B2B sales motion from qualification through commercial close',
        'Handle procurement, pricing, and security objections with confidence',
        'Evaluate co-selling and ecosystem channel leverage (Microsoft, HubSpot, Adobe)',
      ],
      coreMaterialTitle: 'Week 5 Core Pack: Sales Velocity & Channel GTM Blueprint',
      coreMaterialDesc:
        'Enterprise deal-stage checklist, objection handling scripts, and partner co-sell structuring guide.',
      assignmentTitle: 'Repeatable Sales Playbook & Pipeline Forecast',
      assignmentBrief:
        'Document your qualification criteria, stage exit gates, average deal size model, and next 20 target accounts.',
      deliverables: [
        'Sales stage playbook & discovery call scorecard',
        'Named 20-account outreach & channel plan',
        'Pricing & proposal summary sheet',
      ],
      workshopTitle: 'Friday Workshop: Live Deal Inspection & Negotiation Lab',
      workshopSummary:
        'Role-play real buyer objections, tighten commercial proposals, and diagnose stalled pipeline deals.',
      familiarityTopics: [
        'Stage-gate pipeline hygiene and realistic probability weighting',
        'Structuring pilot-to-annual commercial contracts without discounting',
        'Evaluating direct sales vs. ecosystem partner distribution economics',
      ],
    },
    {
      weekNumber: 6,
      title: 'Customer Experience, Onboarding & Retention',
      consultingPillar: 'Customer Service',
      briefDescription:
        'Build friction-free onboarding, proactive health scoring, and expansion loops that drive net revenue retention.',
      learningOutcomes: [
        'Design a repeatable 30-day customer onboarding journey with clear handoffs',
        'Spot early churn risk signals before renewal conversations',
        'Embed structured feedback loops into service delivery and product improvement',
      ],
      coreMaterialTitle: 'Week 6 Core Pack: Customer Success & Retention Systems',
      coreMaterialDesc:
        'Onboarding blueprint, customer health scorecard template, and net dollar retention levers.',
      assignmentTitle: '30-Day Onboarding Blueprint & Health Scorecard',
      assignmentBrief:
        'Submit your end-to-end post-sale customer journey, SLA standards, and expansion triggers.',
      deliverables: [
        'Post-sale onboarding checklist & milestone timeline',
        'Customer health metrics & escalation protocol',
        'Expansion / upsell trigger hypothesis',
      ],
      workshopTitle: 'Friday Workshop: Turning Early Customers Into Champions',
      workshopSummary:
        'Peer review of onboarding bottlenecks, QBR templates, and repeatable referral generation.',
      familiarityTopics: [
        'Designing handoffs from sales close to customer success activation',
        'Leading indicators of churn vs. lagging cancellation metrics',
        'Structuring executive business reviews that unlock expansion',
      ],
    },
    {
      weekNumber: 7,
      title: 'Operational Excellence & Scalable Delivery',
      consultingPillar: 'Operations',
      briefDescription:
        'Eliminate operational bottlenecks, tighten unit economics, and introduce governance and automation before scaling headcount.',
      learningOutcomes: [
        'Identify high-leverage process bottlenecks using process-mining principles',
        'Improve gross margin, cash runway visibility, and delivery repeatability',
        'Prepare operational & compliance readiness for institutional partners',
      ],
      coreMaterialTitle: 'Week 7 Core Pack: Operations Scaling & Unit Economics Kit',
      coreMaterialDesc:
        'Process mapping toolkit (Celonis-inspired principles), delivery KPI dashboard, and unit economics workbook.',
      assignmentTitle: 'Core Workflow Bottleneck Audit & Unit Economics Model',
      assignmentBrief:
        'Map your highest-volume internal delivery workflow, quantify cost/time leakage, and outline 3 automation/process fixes.',
      deliverables: [
        'As-is / To-be operational process map',
        'Updated unit economics & 12-month cash runway snapshot',
        'Data privacy & vendor compliance readiness checklist',
      ],
      workshopTitle: 'Friday Workshop: Operational Leverage & Margin Clinic',
      workshopSummary:
        'Hands-on operational audit reviewing fulfillment bottlenecks, tooling consolidation, and margin levers.',
      familiarityTopics: [
        'Mapping end-to-end delivery cycle times and handoff failure points',
        'Calculating contribution margin, CAC payback, and runway sensitivities',
        'Implementing lightweight SOPs that empower new hires without bureaucracy',
      ],
    },
    {
      weekNumber: 8,
      title: 'Organisational Readiness, Investor Narrative & Scale Plan',
      consultingPillar: 'Organisation & Capital',
      briefDescription:
        'Synthesise your 8-week transformation into an investor-grade pitch narrative, hiring sequence, and 12-month growth roadmap.',
      learningOutcomes: [
        'Deliver a crisp 10-slide executive & investor narrative backed by 8-week proof',
        'Sequence key leadership hires and capability building across your next 12 months',
        'Graduate with a tailored Eupnea Post-Accelerator Action Roadmap',
      ],
      coreMaterialTitle: 'Week 8 Core Pack: Final Pitch Narrative & Scale Blueprint',
      coreMaterialDesc:
        'Investor narrative structure, hiring sequence template, and Final Program Graduation checklist.',
      assignmentTitle: 'Final Accelerator Presentation Deck & 12-Month Scale Plan',
      assignmentBrief:
        'Submit your final executive presentation deck and 12-month post-accelerator execution plan for Friday Demo & Tuesday Final Recommendations.',
      deliverables: [
        'Final Presentation Deck (10–14 slides PDF or link)',
        '12-Month Hiring & Capital Allocation Roadmap',
        'Data room readiness index',
      ],
      workshopTitle: 'Friday Workshop: Final Founder Showcase & Panel Review',
      workshopSummary:
        'Culminating Friday presentation showcase with Panagiotis, Sree, advisors, and cohort peers ahead of final recommendations.',
      familiarityTopics: [
        'Connecting commercial traction metrics directly to valuation and round milestones',
        'Building resilient founding team culture and role clarity during rapid growth',
        'Preparing a diligence-ready data room for UK/EU angels and institutional VCs',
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
        id: `w${w.weekNumber}-slot-tue-am`,
        mentorName: 'Panagiotis Dimitrelis',
        mentorRole: 'Founder & Lead Strategist, Eupnea',
        dayLabel: 'Tuesday',
        timeLabel: '10:30–11:15 GMT',
        topicFocus: `${w.consultingPillar} Deep-Dive & Decision Clinic`,
      },
      {
        id: `w${w.weekNumber}-slot-tue-pm`,
        mentorName: 'Sree',
        mentorRole: 'Program Operations & Growth Advisor',
        dayLabel: 'Tuesday',
        timeLabel: '14:30–15:15 GMT',
        topicFocus: 'Execution Roadmap, Partner Intros & Assignment Prep',
      },
      {
        id: `w${w.weekNumber}-slot-wed-am`,
        mentorName: 'Eupnea Senior Practice Advisor',
        mentorRole: `${w.consultingPillar} Practice Lead`,
        dayLabel: 'Wednesday',
        timeLabel: '11:00–11:45 GMT',
        topicFocus: 'Assignment Pre-Submission Review',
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
        title: `Week ${w} Mentoring Booking Cutoff (BM*)`,
        category: 'deadline',
        weekNumber: w,
        dayOffsetFromStart: base + 1,
        startTime: '17:00',
        endTime: '17:30',
        host: 'Sree · Program Operations',
        description: `Opt-in mentoring booking deadline for Week ${w} (completes ${w}BM*, excluded from %).`,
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
        dayOffsetFromStart: base + 4,
        startTime: '13:00',
        endTime: '14:30',
        host: 'Panagiotis Dimitrelis & Practice Leads',
        description: `Cohort-wide live interactive workshop for Week ${w}. Attendance completes tile ${w}W.`,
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

  // Guest speaker sessions
  for (const sp of GUEST_SPEAKERS) {
    events.push({
      id: `evt-${sp.id}`,
      title: `Guest Speaker: ${sp.name} (${sp.role})`,
      category: 'guest_speaker',
      weekNumber: sp.weekFocus,
      dayOffsetFromStart: (sp.weekFocus - 1) * 7 + 3,
      date: sp.sessionDate,
      startTime: sp.timeLabel.split('–')[0],
      endTime: sp.timeLabel.split('–')[1]?.replace(' GMT', '') || '17:00',
      host: `${sp.name} · ${sp.role}`,
      description: sp.topic,
      locationOrLink: `https://meet.eupnea.co.uk/${sp.id}`,
      bookable: true,
    })
  }

  // Partner clinic sessions
  events.push(
    {
      id: 'evt-partner-microsoft',
      title: 'Microsoft Partner Clinic: Cloud & AI Architecture',
      category: 'partner_clinic',
      weekNumber: 3,
      dayOffsetFromStart: 16,
      startTime: '14:00',
      endTime: '15:30',
      host: 'Charlotte Evans (Microsoft Partner Architect)',
      description: '1-to-1 architectural clinics and Azure startup roadmap reviews.',
      locationOrLink: 'https://meet.eupnea.co.uk/partner-microsoft',
      bookable: true,
    },
    {
      id: 'evt-partner-hubspot',
      title: 'HubSpot Partner Clinic: CRM & Funnel Attribution',
      category: 'partner_clinic',
      weekNumber: 4,
      dayOffsetFromStart: 22,
      startTime: '15:00',
      endTime: '16:30',
      host: 'Nadia Patel (HubSpot Scale Partner)',
      description: 'Set up scalable deal pipelines, lifecycle stages, and marketing attribution.',
      locationOrLink: 'https://meet.eupnea.co.uk/partner-hubspot',
      bookable: true,
    },
    {
      id: 'evt-partner-celonis',
      title: 'Celonis Partner Clinic: Process Excellence Audit',
      category: 'partner_clinic',
      weekNumber: 7,
      dayOffsetFromStart: 46,
      startTime: '10:00',
      endTime: '11:30',
      host: 'Lukas Weber (Celonis Process Lead)',
      description: 'Identify delivery bottlenecks and workflow automation candidates.',
      locationOrLink: 'https://meet.eupnea.co.uk/partner-celonis',
      bookable: true,
    }
  )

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
      title: 'Week 3 Mentoring · Panagiotis Dimitrelis',
      date: '2026-12-01',
      timeLabel: '10:30–11:15 GMT',
      hostName: 'Panagiotis Dimitrelis',
      topicNotes: 'Reviewing MHRA 1-click export prototype before Wednesday submission.',
      status: 'Confirmed',
      createdAt: '2026-12-01T11:20:00.000Z',
    },
    {
      id: 'bk-marcus-msft',
      participantId: 'founder-marcus',
      eventId: 'evt-partner-microsoft',
      weekNumber: 3,
      bookingType: 'partner_clinic',
      title: 'Microsoft Partner Clinic: Cloud & AI Architecture',
      date: '2026-12-02',
      timeLabel: '14:00–15:30 GMT',
      hostName: 'Charlotte Evans (Microsoft Partner Architect)',
      topicNotes: 'Azure IoT Hub cold-chain telemetry security architecture.',
      status: 'Confirmed',
      createdAt: '2026-11-30T14:00:00.000Z',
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
      body: 'Welcome founders. Every week follows a deliberate rhythm: download your core material on Monday (DD), optionally book 1-to-1 mentoring by Tuesday (BM*), submit your assignment by Wednesday (SA), reserve your Friday Workshop seat by Thursday (BW), join us live on Friday (W), and receive tailored consulting recommendations the following Tuesday (R). Stay focused, ignore the noise, and use Sree and our advisory team whenever you need clarity.',
      tags: ['Orientation', 'Program Cadence', 'Welcome'],
      createdAt: '2026-11-30T09:00:00.000Z',
      replies: [
        {
          id: 'rep-1',
          authorId: 'admin-sree',
          authorName: 'Sree',
          authorRoleLabel: 'Program Operations Lead',
          body: 'Hi everyone! Message me anytime here or in Direct Messages if you need help adjusting mentoring slots, booking partner clinics (Microsoft, Adobe, HubSpot, Celonis, Informatica), or accessing templates.',
          createdAt: '2026-11-30T09:15:00.000Z',
        },
      ],
    },
    {
      id: 'post-speaker-mark',
      channel: 'speakers',
      authorId: 'admin-sree',
      authorName: 'Sree',
      authorRoleLabel: 'Program Operations Lead',
      authorCompany: 'Eupnea Ltd',
      title: 'Pre-Session Q&A Thread: Mark Costello (CEO, Hubb) — Scaling B2B Commercial Engines',
      body: 'Mark joins us Thursday 10 Dec at 16:00 GMT. Post any specific commercial, pricing, or enterprise buyer trust questions below so Mark can address your startup context live during the session.',
      tags: ['Guest Speaker', 'B2B Sales', 'Week 2'],
      createdAt: '2026-12-01T14:00:00.000Z',
      replies: [
        {
          id: 'rep-2',
          authorId: 'founder-marcus',
          authorName: 'Marcus Thorne',
          authorRoleLabel: 'Founder · Kestrel BioLogistics',
          body: 'Mark — when selling into quality & compliance teams, how did you turn an unpaid 30-day pilot into a full multi-site annual contract without giving away too much custom work?',
          createdAt: '2026-12-01T16:10:00.000Z',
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
      title: 'Ecosystem Partner Office Hours Open: Microsoft, Adobe, HubSpot, Celonis & Informatica',
      body: 'All cohort founders can reserve partner architecture & GTM clinics directly from the Calendar or this Partner channel. Drop your questions below to connect directly with our partner leads.',
      tags: ['Microsoft', 'HubSpot', 'Celonis', 'Adobe', 'Informatica'],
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
      body: 'Hey cohort! We are building cold-chain compliance automation for clinical biologics couriers in the UK. Happy to swap feedback on anyone’s Week 1–3 decks ahead of Friday’s workshops!',
      tags: ['Peer Feedback', 'HealthTech', 'Pricing'],
      createdAt: '2026-12-02T10:15:00.000Z',
      replies: [
        {
          id: 'rep-3',
          authorId: 'founder-priya',
          authorName: 'Priya Nair',
          authorRoleLabel: 'Founder · Aurelia Treasury (Graduating)',
          body: 'Welcome Marcus and incoming Monday founders! Happy to share how we structured our pilot-to-annual contract clauses during Week 5 — it helped close two mid-market buyers right after Demo review.',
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
      body: 'Marcus, your Week 2 Consulting Recommendations are live. Looking forward to your Week 3 Product & AI Roadmap submission today.',
      createdAt: '2026-12-01T12:20:00.000Z',
    },
  ]

  return {
    settings: {
      cohortName: 'Eupnea Accelerator Program',
      referenceDateOverride: null,
      termsVersion: 'October 2026 Edition (v2.1)',
      updatedAt: '2026-12-02T12:00:00.000Z',
    },
    participants,
    weeks: buildWeeks(),
    weekRecords,
    calendarEvents: buildCalendarEvents(),
    bookings,
    communityPosts,
    directMessages,
    finalSurveys: [],
  }
}
