import fs from 'node:fs'
import path from 'node:path'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { Participant, ProgramWeek, WeekDownloadItem } from './types'
import { addDaysIso, formatFullDate } from './progress'

const NAVY = rgb(10 / 255, 22 / 255, 40 / 255)
const CERULEAN = rgb(1 / 255, 102 / 255, 168 / 255)
const TEAL = rgb(13 / 255, 122 / 255, 111 / 255)
const SLATE = rgb(62 / 255, 76 / 255, 96 / 255)
const STONE_BG = rgb(247 / 255, 244 / 255, 237 / 255)
const BORDER = rgb(212 / 255, 204 / 255, 190 / 255)

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim()
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

export async function generateTermsPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const serif = await doc.embedFont(StandardFonts.TimesRomanBold)
  const sans = await doc.embedFont(StandardFonts.Helvetica)
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold)

  const page = doc.addPage([595.28, 841.89]) // A4
  const { width, height } = page.getSize()

  // Warm header band
  page.drawRectangle({ x: 0, y: height - 110, width, height: 110, color: NAVY })
  page.drawText('EUPNEA ACCELERATOR PROGRAM', {
    x: 48,
    y: height - 42,
    size: 10,
    font: sansBold,
    color: rgb(147 / 255, 197 / 255, 253 / 255),
  })
  page.drawText('Terms and Conditions for Participation', {
    x: 48,
    y: height - 72,
    size: 22,
    font: serif,
    color: rgb(1, 1, 1),
  })
  page.drawText('Eupnea Ltd · Suite Ra01, 195-197 Wood Street, London, E17 3NU, United Kingdom · Oct 2026 Edition', {
    x: 48,
    y: height - 93,
    size: 8.5,
    font: sans,
    color: rgb(203 / 255, 213 / 255, 225 / 255),
  })

  const clauses = [
    {
      heading: '1. Program Participation & Founder Commitment',
      body: 'Participating founders agree to engage earnestly across the 8-week Eupnea Accelerator Program, completing weekly activities: downloading current-week Monday program materials, submitting Wednesday assignments, reserving seats for Friday Workshops, attending Friday Workshops, and reviewing Tuesday consulting recommendations. Optional mentoring sessions (Tuesday to Thursday) support your venture without affecting core completion metrics.',
    },
    {
      heading: '2. Confidentiality & Intellectual Property Ownership',
      body: 'Every startup retains 100% ownership of all pre-existing and newly developed intellectual property, pitch decks, financial models, and software submitted inside the Accelerator Delivery Platform. Eupnea advisors, guest speakers, and staff treat all participant submissions as strictly confidential.',
    },
    {
      heading: '3. Constructive Program Conduct & Privacy',
      body: 'Founders commit to maintaining a respectful, confidential environment across workshops, advisory clinics, and partner introductions. Programme materials are licensed for each participating company and must not be redistributed externally.',
    },
    {
      heading: '4. Bookings, Cancellations & Communications',
      body: 'Bookings for optional 1-to-1 mentoring sessions (Tuesday to Thursday) and Friday Workshops (Week 2 shifted to Wednesday, Dec 30 due to Christmas/New Year holidays) should be confirmed via the platform Calendar at least 12 hours in advance. Support enquiries are managed by our Accelerator Program Manager, Sreelakshmi Ajith K (Sree), at sreelakshmi.ajithk@eupnea.co.uk or clientservices@eupnea.co.uk.',
    },
    {
      heading: '5. Responsible Growth & UN Global Compact Alignment',
      body: 'Eupnea is committed to responsible business counsel and UN Global Compact principles. Participants agree to uphold lawful, ethical commercial conduct throughout the program and in external partner introductions.',
    },
    {
      heading: '6. Completion & Certificate Eligibility',
      body: 'Founders who complete all core weekly deliverables across Weeks 1–8 and submit the Final Program Survey are awarded the signed Eupnea Accelerator Program Certificate of Completion.',
    },
  ]

  let y = height - 146
  for (const clause of clauses) {
    page.drawText(clause.heading, { x: 48, y, size: 11.5, font: sansBold, color: CERULEAN })
    y -= 17
    const lines = wrapText(clause.body, 88)
    for (const line of lines) {
      page.drawText(line, { x: 48, y, size: 9.5, font: sans, color: SLATE })
      y -= 13.5
    }
    y -= 12
  }

  page.drawLine({ start: { x: 48, y: 78 }, end: { x: width - 48, y: 78 }, thickness: 0.75, color: BORDER })
  page.drawText('Issued by Eupnea Ltd (Registered in England & Wales) · +44 203 026 1523 · clientservices@eupnea.co.uk', {
    x: 48,
    y: 56,
    size: 8.5,
    font: sans,
    color: SLATE,
  })

  return await doc.save()
}

export async function generateOrientationPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const serif = await doc.embedFont(StandardFonts.TimesRomanBold)
  const sans = await doc.embedFont(StandardFonts.Helvetica)
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold)

  const page = doc.addPage([595.28, 841.89])
  const { width, height } = page.getSize()

  page.drawRectangle({ x: 0, y: height - 118, width, height: 118, color: NAVY })
  page.drawText('EUPNEA ACCELERATOR · DECEMBER 2026 COHORT ORIENTATION', {
    x: 48,
    y: height - 42,
    size: 10,
    font: sansBold,
    color: rgb(94 / 255, 234 / 255, 212 / 255),
  })
  page.drawText('UK Market Entry Onboarding & Schedule Guide', {
    x: 48,
    y: height - 74,
    size: 20,
    font: serif,
    color: rgb(1, 1, 1),
  })
  page.drawText('Dec 14, 2026 - Feb 12, 2027 (9-Week Extended Holiday Track) · Contact: sreelakshmi.ajithk@eupnea.co.uk', {
    x: 48,
    y: height - 96,
    size: 8.6,
    font: sans,
    color: rgb(203 / 255, 213 / 255, 225 / 255),
  })

  let y = height - 144
  const sections = [
    {
      title: '1. December 2026 Holiday-Adjusted Schedule (Dec 14, 2026 - Feb 12, 2027)',
      text: 'Phase 1 (Weeks 1-4): Discovery & Diagnostics (Dec 14-18), Value Proposition (Holiday week; workshop Wed Dec 30), Market Positioning (Jan 4-8), Go-to-Market Roadmap (Jan 11-15). Phase 2 (Weeks 5-8): Business Strategy Validation (Jan 18-22), Funding & Investor Pitch (Jan 25-29), Peer Reviews (Feb 1-5), Final Presentation & Review (Feb 8-12). No workshops run on Fri Dec 25 or Fri Jan 1.',
    },
    {
      title: '2. Weekly Rhythm & Expected Commitment (8-10 hrs/week)',
      text: 'Monday: Modules unlock automatically. Tue-Thu: Optional 1:1 sessions with your Strategic Advisor. Pre-Work Reminder: Upload all pre-work to https://eupnea-accelerator-delivery.onrender.com/ before each workshop call. Friday: Consultative Workshop (Week 2 moves to Wed Dec 30).',
    },
    {
      title: '3. Top 5 Challenges Solved & Long-Term Post-Program Support',
      text: 'Built to solve Misreading Market Demand (41%), Insufficient Funds (29%), Right Skills & Chemistry (23%), Outpaced by Competitors (19%), and Unsustainable Costs (18%). Post-program support covers Managed UK Entity Setup within 150 days, a Eupnea Strategic Advisor on your board for 3 years (up to 5% equity), Months 4-12 GTM rollout, and ongoing UK funding access.',
    },
    {
      title: '4. Participant Support & Workspace Contact',
      text: 'Need help? Contact Sreelakshmi Ajith K (Sree), Accelerator Program Manager, at sreelakshmi.ajithk@eupnea.co.uk (or clientservices@eupnea.co.uk), or message our Delivery Team directly inside the portal.',
    },
  ]

  for (const sec of sections) {
    page.drawText(sec.title, { x: 48, y, size: 11.5, font: sansBold, color: CERULEAN })
    y -= 16
    for (const line of wrapText(sec.text, 88)) {
      page.drawText(line, { x: 48, y, size: 9.4, font: sans, color: SLATE })
      y -= 13.5
    }
    y -= 10
  }

  page.drawRectangle({ x: 48, y: 74, width: width - 96, height: 64, color: STONE_BG, borderColor: BORDER, borderWidth: 1 })
  page.drawText('Quick Orientation Checklist for Day 1', { x: 64, y: 120, size: 10.5, font: sansBold, color: TEAL })
  page.drawText('1. Download & acknowledge Terms & Conditions   2. Upload pre-work before every workshop call', {
    x: 64,
    y: 102,
    size: 8.8,
    font: sans,
    color: SLATE,
  })
  page.drawText('3. Book workshops & Tue-Thu 1:1 mentoring   4. Contact sreelakshmi.ajithk@eupnea.co.uk for support', {
    x: 64,
    y: 86,
    size: 8.8,
    font: sans,
    color: SLATE,
  })

  return await doc.save()
}

export async function generateWeekMaterialPdf(
  week: ProgramWeek,
  item: WeekDownloadItem
): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const serif = await doc.embedFont(StandardFonts.TimesRomanBold)
  const sans = await doc.embedFont(StandardFonts.Helvetica)
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold)

  const page = doc.addPage([595.28, 841.89])
  const { width, height } = page.getSize()

  page.drawRectangle({ x: 0, y: height - 125, width, height: 125, color: NAVY })
  page.drawText(`EUPNEA ACCELERATOR · WEEK ${week.weekNumber} · ${week.consultingPillar.toUpperCase()}`, {
    x: 48,
    y: height - 40,
    size: 9.5,
    font: sansBold,
    color: rgb(147 / 255, 197 / 255, 253 / 255),
  })
  for (const [idx, titleLine] of wrapText(item.title, 48).slice(0, 2).entries()) {
    page.drawText(titleLine, {
      x: 48,
      y: height - 68 - idx * 24,
      size: 18,
      font: serif,
      color: rgb(1, 1, 1),
    })
  }
  page.drawText(`${item.fileType} · ${week.title}`, {
    x: 48,
    y: height - 108,
    size: 9,
    font: sans,
    color: rgb(203 / 255, 213 / 255, 225 / 255),
  })

  let y = height - 160
  page.drawText('Executive Summary & Weekly Focus', { x: 48, y, size: 12, font: sansBold, color: CERULEAN })
  y -= 18
  for (const line of wrapText(week.briefDescription + ' ' + item.description, 88)) {
    page.drawText(line, { x: 48, y, size: 9.8, font: sans, color: SLATE })
    y -= 14
  }

  y -= 14
  page.drawText('Key Learning Outcomes', { x: 48, y, size: 12, font: sansBold, color: CERULEAN })
  y -= 18
  for (const outcome of week.learningOutcomes) {
    for (const [i, line] of wrapText(`• ${outcome}`, 86).entries()) {
      page.drawText(i === 0 ? line : `  ${line}`, { x: 48, y, size: 9.5, font: sans, color: SLATE })
      y -= 14
    }
    y -= 4
  }

  y -= 12
  page.drawRectangle({
    x: 48,
    y: y - 135,
    width: width - 96,
    height: 145,
    color: STONE_BG,
    borderColor: BORDER,
    borderWidth: 1,
  })
  page.drawText(`Weekly Assignment Brief · Due ${week.assignment.dueDayLabel}`, {
    x: 64,
    y: y - 16,
    size: 11,
    font: sansBold,
    color: TEAL,
  })
  page.drawText(week.assignment.title, { x: 64, y: y - 34, size: 10.5, font: sansBold, color: NAVY })
  let ay = y - 52
  for (const line of wrapText(week.assignment.brief, 80)) {
    page.drawText(line, { x: 64, y: ay, size: 9.2, font: sans, color: SLATE })
    ay -= 13
  }
  ay -= 4
  for (const deliv of week.assignment.deliverables) {
    page.drawText(`- ${deliv}`, { x: 68, y: ay, size: 8.8, font: sans, color: SLATE })
    ay -= 12.5
  }

  y -= 165
  page.drawText('Friday Workshop Preview', { x: 48, y, size: 11.5, font: sansBold, color: CERULEAN })
  y -= 16
  page.drawText(`${week.workshop.title} (${week.workshop.timeLabel})`, {
    x: 48,
    y,
    size: 9.8,
    font: sansBold,
    color: NAVY,
  })
  y -= 14
  for (const line of wrapText(week.workshop.summary, 88)) {
    page.drawText(line, { x: 48, y, size: 9.3, font: sans, color: SLATE })
    y -= 13.5
  }

  page.drawLine({ start: { x: 48, y: 74 }, end: { x: width - 48, y: 74 }, thickness: 0.75, color: BORDER })
  page.drawText('Eupnea Accelerator Delivery Platform · Confidential Cohort Material · clientservices@eupnea.co.uk', {
    x: 48,
    y: 54,
    size: 8.5,
    font: sans,
    color: SLATE,
  })

  return await doc.save()
}

function formatCertificateCohortSpan(startIso: string): string {
  const formatMonthYear = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number)
    return new Date(Date.UTC(y, m - 1, d))
      .toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .toUpperCase()
  }
  const endIso = addDaysIso(startIso, 56)
  const startLabel = formatMonthYear(startIso)
  const endLabel = formatMonthYear(endIso)
  return startLabel === endLabel ? startLabel : `${startLabel} - ${endLabel}`
}

export async function generateCertificatePdf(
  participant: Participant,
  _overallPercent?: number,
  _completedWeeks?: number
): Promise<Uint8Array> {
  void _overallPercent
  void _completedWeeks
  const doc = await PDFDocument.create()
  const serif = await doc.embedFont(StandardFonts.TimesRoman)
  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold)
  const sans = await doc.embedFont(StandardFonts.Helvetica)
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold)

  const page = doc.addPage([841.92, 595.2]) // Exact CERTIFICATE 2.pdf landscape dimensions
  const { width, height } = page.getSize()

  const GOLD_BRONZE = rgb(143 / 255, 108 / 255, 42 / 255) // #8F6C2A from CERTIFICATE 2.pdf
  const BORDER_GREY = rgb(126 / 255, 126 / 255, 126 / 255) // #7E7E7E
  const BAND_CREAM = rgb(249 / 255, 243 / 255, 231 / 255) // #F9F3E7
  const TEXT_SLATE = rgb(88 / 255, 92 / 255, 100 / 255) // #585C64
  const PARCHMENT = rgb(252 / 255, 250 / 255, 246 / 255) // Soft archival tone matching official certificate

  const centerX = (text: string, font: typeof serifBold, size: number) =>
    (width - font.widthOfTextAtSize(text, size)) / 2

  // Archival paper base & outer crisp frame (#7E7E7E matching CERTIFICATE 2.pdf)
  page.drawRectangle({ x: 0, y: 0, width, height, color: PARCHMENT })
  page.drawRectangle({
    x: 14,
    y: 14,
    width: width - 28,
    height: height - 28,
    borderColor: BORDER_GREY,
    borderWidth: 1.5,
  })

  // Official metallic Eupnea sphere logo centered at top
  const logoPath = path.join(process.cwd(), 'public', 'media', 'cert-sphere-logo.png')
  if (fs.existsSync(logoPath)) {
    const logoImg = await doc.embedPng(fs.readFileSync(logoPath))
    const lw = 68
    const lh = (logoImg.height / logoImg.width) * lw
    page.drawImage(logoImg, {
      x: (width - lw) / 2,
      y: height - 80,
      width: lw,
      height: lh,
    })
  }

  // Title: CERTIFICATE OF PARTICIPATION
  const heading = 'CERTIFICATE OF PARTICIPATION'
  page.drawText(heading, {
    x: centerX(heading, serif, 30),
    y: height - 118,
    size: 30,
    font: serif,
    color: GOLD_BRONZE,
  })

  // Subtitle: THIS CERTIFIES THAT
  const sub = 'THIS CERTIFIES THAT'
  page.drawText(sub, {
    x: centerX(sub, sans, 13.5),
    y: height - 144,
    size: 13.5,
    font: sans,
    color: TEXT_SLATE,
  })

  // Participant / Venture Headline (scaled cleanly to stay inside margins)
  const recipientTitle = (participant.company || participant.name).toUpperCase()
  let recipientSize = 52
  while (recipientSize > 24 && serif.widthOfTextAtSize(recipientTitle, recipientSize) > width - 120) {
    recipientSize -= 2
  }
  page.drawText(recipientTitle, {
    x: centerX(recipientTitle, serif, recipientSize),
    y: height - 208,
    size: recipientSize,
    font: serif,
    color: GOLD_BRONZE,
  })

  // Participant name subtitle when company name is primary
  if (participant.company && participant.name && participant.name !== participant.company) {
    const personLine = `${participant.name} · ${participant.title}`
    page.drawText(personLine, {
      x: centerX(personLine, sansBold, 11.5),
      y: height - 232,
      size: 11.5,
      font: sansBold,
      color: TEXT_SLATE,
    })
  }

  // Body line matching official template wording (updated to 8-week program)
  const line1 = 'Successfully completed the 8-week Eupnea Accelerator'
  const line2 = 'Program.'
  page.drawText(line1, {
    x: centerX(line1, sans, 14.5),
    y: height - 262,
    size: 14.5,
    font: sans,
    color: TEXT_SLATE,
  })
  page.drawText(line2, {
    x: centerX(line2, sans, 14.5),
    y: height - 282,
    size: 14.5,
    font: sans,
    color: TEXT_SLATE,
  })

  // Warm cream horizontal band (#F9F3E7) across center of page
  page.drawRectangle({
    x: 15,
    y: height - 365,
    width: width - 30,
    height: 62,
    color: BAND_CREAM,
  })
  const dateBand = formatCertificateCohortSpan(participant.startDate)
  page.drawText(dateBand, {
    x: centerX(dateBand, sansBold, 14),
    y: height - 339,
    size: 14,
    font: sansBold,
    color: TEXT_SLATE,
  })

  // Handwritten Panagiotis Dimitrelis signature graphic from CERTIFICATE 2.pdf
  const sigPath = path.join(process.cwd(), 'public', 'media', 'cert-signature.png')
  if (fs.existsSync(sigPath)) {
    const sigImg = await doc.embedPng(fs.readFileSync(sigPath))
    const sw = 104
    const sh = (sigImg.height / sigImg.width) * sw
    page.drawImage(sigImg, {
      x: (width - sw) / 2,
      y: 108,
      width: sw,
      height: sh,
    })
  }

  const sigName = 'Panagiotis Dimitrelis, Founder'
  const sigOrg = 'Eupnea'
  page.drawText(sigName, {
    x: centerX(sigName, serif, 17.5),
    y: 86,
    size: 17.5,
    font: serif,
    color: TEXT_SLATE,
  })
  page.drawText(sigOrg, {
    x: centerX(sigOrg, serif, 17.5),
    y: 62,
    size: 17.5,
    font: serif,
    color: TEXT_SLATE,
  })

  return await doc.save()
}
