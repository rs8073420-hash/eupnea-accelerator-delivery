import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { Participant, ProgramWeek, WeekDownloadItem } from './types'
import { formatFullDate } from './progress'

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
      body: 'Participating founders agree to engage earnestly across the 8-week Eupnea Accelerator Program, completing core weekly actions: downloading Monday program materials (DD), submitting Wednesday assignments (SA), reserving seats by Thursday (BW), attending Friday Workshops (W), and reviewing Tuesday consulting recommendations (R). Mentoring sessions (BM* and M*) are opt-in advisory sessions designed to support your venture without penalising core completion metrics.',
    },
    {
      heading: '2. Confidentiality & Intellectual Property Ownership',
      body: 'Every startup retains 100% ownership of all pre-existing and newly developed intellectual property, pitch decks, financial models, and software submitted inside the Accelerator Delivery Platform. Eupnea advisors, guest speakers, and staff treat all participant submissions as strictly confidential.',
    },
    {
      heading: '3. Peer Respect & Constructive Cohort Conduct',
      body: 'Founders commit to maintaining a respectful, non-solicitation environment inside cohort workshops, community threads, and partner office hours. Peer feedback shared during Friday clinics is offered in good faith for founder growth and must not be redistributed outside the cohort without consent.',
    },
    {
      heading: '4. Bookings, Cancellations & Communications',
      body: 'Bookings for 1-to-1 mentoring sessions and ecosystem partner clinics (Microsoft, Adobe, HubSpot, Celonis, Informatica) should be confirmed via the platform Calendar and cancelled at least 12 hours in advance if rescheduling is required. Operational enquiries are coordinated by Sree (Program Operations) and clientservices@eupnea.co.uk.',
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
  page.drawText('EUPNEA ACCELERATOR · ORIENTATION PACK', {
    x: 48,
    y: height - 42,
    size: 10,
    font: sansBold,
    color: rgb(94 / 255, 234 / 255, 212 / 255),
  })
  page.drawText('Program Orientation & Weekly Rhythm Guide', {
    x: 48,
    y: height - 74,
    size: 21,
    font: serif,
    color: rgb(1, 1, 1),
  })
  page.drawText('Prepared by Panagiotis Dimitrelis & Sree · London, United Kingdom', {
    x: 48,
    y: height - 96,
    size: 9,
    font: sans,
    color: rgb(203 / 255, 213 / 255, 225 / 255),
  })

  let y = height - 150
  const sections = [
    {
      title: 'Welcome to the Eupnea Accelerator',
      text: 'Our 8-week program translates over 20 years of management consulting, analytics, and venture building into a disciplined weekly execution engine. Every founder progresses at a shared weekly rhythm backed by personalised consulting recommendations.',
    },
    {
      title: 'The Weekly Core Cadence (Your 13 Progress Tiles)',
      text: 'Monday (DD): Download the week’s core program material pack. Tuesday (BM*): Optionally book 1-to-1 mentoring (excluded from progress %). Wednesday (M* & SA): Attend opt-in mentoring if booked, and submit your weekly assignment / presentation. Thursday (BW): Reserve your Friday workshop seat. Friday (W): Attend the live cohort workshop. Following Tuesday (R): Receive tailored Eupnea consulting recommendations following advisor review.',
    },
    {
      title: 'Inside Each Program Week',
      text: 'Every week page includes four dedicated workspaces: (1) Questionnaire to gauge your familiarity with the week’s material, (2) Weekly Assignment for brief & deck submission, (3) Downloads for core readings & templates, and (4) Feedback so Sree and Panagiotis can refine support continuously.',
    },
    {
      title: 'Ecosystem Partners & Support Contacts',
      text: 'Book office hours with Microsoft, Adobe, HubSpot, Celonis, and Informatica directly via the Calendar or Ecosystem Hub. Reach Sree anytime via Direct Messages inside the platform or at clientservices@eupnea.co.uk.',
    },
  ]

  for (const sec of sections) {
    page.drawText(sec.title, { x: 48, y, size: 12, font: sansBold, color: CERULEAN })
    y -= 18
    for (const line of wrapText(sec.text, 88)) {
      page.drawText(line, { x: 48, y, size: 9.8, font: sans, color: SLATE })
      y -= 14.5
    }
    y -= 14
  }

  page.drawRectangle({ x: 48, y: 92, width: width - 96, height: 68, color: STONE_BG, borderColor: BORDER, borderWidth: 1 })
  page.drawText('Quick Orientation Checklist for Day 1', { x: 64, y: 140, size: 10.5, font: sansBold, color: TEAL })
  page.drawText('1. Download & acknowledge Terms & Conditions   2. Confirm your Week 1 Monday Material (1DD)', {
    x: 64,
    y: 122,
    size: 9,
    font: sans,
    color: SLATE,
  })
  page.drawText('3. Check Calendar deadlines & book optional mentoring   4. Introduce your startup in the Cohort Lounge', {
    x: 64,
    y: 106,
    size: 9,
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

export async function generateCertificatePdf(
  participant: Participant,
  overallPercent: number,
  completedWeeks: number
): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold)
  const serifItalic = await doc.embedFont(StandardFonts.TimesRomanItalic)
  const sans = await doc.embedFont(StandardFonts.Helvetica)
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold)

  const page = doc.addPage([841.89, 595.28]) // A4 Landscape
  const { width, height } = page.getSize()

  // Warm parchment background + architectural double border
  page.drawRectangle({ x: 0, y: 0, width, height, color: STONE_BG })
  page.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    borderColor: NAVY,
    borderWidth: 2.5,
  })
  page.drawRectangle({
    x: 34,
    y: 34,
    width: width - 68,
    height: height - 68,
    borderColor: CERULEAN,
    borderWidth: 0.9,
  })

  // Top header ribbon
  page.drawRectangle({ x: 34, y: height - 108, width: width - 68, height: 74, color: NAVY })
  page.drawText('EUPNEA  ·  LONDON MANAGEMENT CONSULTING & ACCELERATOR', {
    x: 64,
    y: height - 68,
    size: 10.5,
    font: sansBold,
    color: rgb(147 / 255, 197 / 255, 253 / 255),
  })
  page.drawText('Creating a brighter future for businesses', {
    x: 64,
    y: height - 88,
    size: 10,
    font: serifItalic,
    color: rgb(226 / 255, 232 / 255, 240 / 255),
  })

  // Center certificate typography
  const centerX = (text: string, font: typeof serifBold, size: number) =>
    (width - font.widthOfTextAtSize(text, size)) / 2

  const title = 'Certificate of Program Completion'
  page.drawText(title, { x: centerX(title, serifBold, 30), y: height - 165, size: 30, font: serifBold, color: NAVY })

  const sub = 'This certifies that'
  page.drawText(sub, { x: centerX(sub, sans, 12), y: height - 205, size: 12, font: sans, color: SLATE })

  page.drawText(participant.name, {
    x: centerX(participant.name, serifBold, 34),
    y: height - 252,
    size: 34,
    font: serifBold,
    color: CERULEAN,
  })

  const companyLine = `${participant.title} · ${participant.company}`
  page.drawText(companyLine, {
    x: centerX(companyLine, sansBold, 13),
    y: height - 280,
    size: 13,
    font: sansBold,
    color: TEAL,
  })

  const desc1 = `has successfully completed the 8-Week Eupnea Accelerator Program (${participant.cohort}),`
  const desc2 = `achieving ${overallPercent}% core deliverable completion across ${completedWeeks} of 8 weeks spanning Strategy,`
  const desc3 = `Customer, Product, Marketing, Channels, Customer Service, Operations, and Investor Readiness.`
  page.drawText(desc1, { x: centerX(desc1, sans, 11.5), y: height - 322, size: 11.5, font: sans, color: SLATE })
  page.drawText(desc2, { x: centerX(desc2, sans, 11.5), y: height - 340, size: 11.5, font: sans, color: SLATE })
  page.drawText(desc3, { x: centerX(desc3, sans, 11.5), y: height - 358, size: 11.5, font: sans, color: SLATE })

  // Signature blocks
  page.drawLine({ start: { x: 96, y: 126 }, end: { x: 310, y: 126 }, thickness: 1, color: NAVY })
  page.drawText('Panagiotis Dimitrelis', { x: 96, y: 138, size: 16, font: serifItalic, color: NAVY })
  page.drawText('Panagiotis Dimitrelis', { x: 96, y: 108, size: 10.5, font: sansBold, color: NAVY })
  page.drawText('Founder & Program Director, Eupnea Ltd', { x: 96, y: 94, size: 9, font: sans, color: SLATE })

  page.drawLine({ start: { x: width - 310, y: 126 }, end: { x: width - 96, y: 126 }, thickness: 1, color: NAVY })
  const issuedDate = formatFullDate(new Date().toISOString().slice(0, 10))
  page.drawText(issuedDate, { x: width - 310, y: 138, size: 12, font: sansBold, color: NAVY })
  page.drawText(`Cohort Start: ${formatFullDate(participant.startDate)}`, {
    x: width - 310,
    y: 108,
    size: 10,
    font: sansBold,
    color: NAVY,
  })
  page.drawText(`Certificate ID: EUP-${participant.id.toUpperCase()}`, {
    x: width - 310,
    y: 94,
    size: 9,
    font: sans,
    color: SLATE,
  })

  return await doc.save()
}
