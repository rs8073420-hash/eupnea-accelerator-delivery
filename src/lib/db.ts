import fs from 'node:fs'
import path from 'node:path'
import { createInitialDatabase, EUPNEA_PARTNERS } from './seed-data'
import { COHORT_OVERVIEW, PROGRAM_MANAGER_CONTACT } from './onboarding-spec'
import {
  buildHolidayAwareSchedule,
  DEFAULT_COHORT_START_ISO,
  DEFAULT_ROLLOUT_LOCK_ISO,
  HUBSPOT_BOOKING_LINKS,
} from './progress'
import type { AcceleratorDatabase, Participant, ParticipantWeekRecord } from './types'

const DATA_DIR = path.join(process.cwd(), 'data')
const DB_PATH = path.join(DATA_DIR, 'accelerator-db.json')
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads')

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true })
  }
}

export function readDb(): AcceleratorDatabase {
  ensureDirectories()
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDatabase()
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8')
    return initial
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8')
    const parsed = JSON.parse(raw) as AcceleratorDatabase
    let migrated = false
    if (!parsed.settings.rolloutLockDate) {
      parsed.settings.rolloutLockDate = DEFAULT_ROLLOUT_LOCK_ISO
      migrated = true
    }
    if (!parsed.settings.rolloutMode) {
      parsed.settings.rolloutMode = 'lock_schedule'
      migrated = true
    }
    if (!parsed.settings.cohortLaunchAlignedV2) {
      parsed.settings.rolloutLockDate = DEFAULT_ROLLOUT_LOCK_ISO
      parsed.settings.rolloutMode = 'lock_schedule'
      parsed.settings.cohortLaunchAlignedV2 = true
      const alignedPlan = buildHolidayAwareSchedule(DEFAULT_COHORT_START_ISO)
      for (const p of parsed.participants) {
        if (!p.startDate || p.startDate === '2026-12-07') {
          p.startDate = DEFAULT_COHORT_START_ISO
          p.programWeeksCount = alignedPlan.programWeeksCount
          p.customWeekSchedules = alignedPlan.schedules
        }
      }
      migrated = true
    }
    if (!parsed.settings.onboardingDeckAlignedV1) {
      parsed.settings.onboardingDeckAlignedV1 = true
      if (!parsed.settings.cohortName || parsed.settings.cohortName === 'Eupnea Accelerator Program') {
        parsed.settings.cohortName = COHORT_OVERVIEW.cohortDisplayName
      }
      for (const p of parsed.participants) {
        if (p.id === PROGRAM_MANAGER_CONTACT.id) {
          p.name = PROGRAM_MANAGER_CONTACT.name
          p.title = PROGRAM_MANAGER_CONTACT.title
          p.email = PROGRAM_MANAGER_CONTACT.email
        } else if (p.cohort === 'Eupnea Accelerator Program') {
          p.cohort = COHORT_OVERVIEW.cohortDisplayName
        }
      }
      if (parsed.settings.surveyConfig && parsed.settings.surveyConfig.intro.includes('(Sree)')) {
        parsed.settings.surveyConfig.intro =
          `Prepared by ${PROGRAM_MANAGER_CONTACT.name}, ${PROGRAM_MANAGER_CONTACT.title}. Complete in Week 8 to unlock your Final Certificate.`
      }
      migrated = true
    }
    if (!Array.isArray(parsed.partners)) {
      parsed.partners = EUPNEA_PARTNERS.map((p) => ({ ...p }))
      migrated = true
    } else {
      for (const ptr of parsed.partners) {
        const seedPtr = EUPNEA_PARTNERS.find((sp) => sp.id === ptr.id)
        if (seedPtr && ptr.fridayWeekNumber === undefined) {
          ptr.fridayWeekNumber = seedPtr.fridayWeekNumber
          ptr.fridaySessionTitle = seedPtr.fridaySessionTitle
          ptr.fridaySessionTime = seedPtr.fridaySessionTime
          migrated = true
        }
      }
    }
    if (
      !parsed.settings.hubspotBookingLinksAlignedV1 ||
      !parsed.settings.workshopBookingLink ||
      parsed.settings.workshopBookingLink.includes('calendly.com')
    ) {
      parsed.settings.workshopBookingLink = HUBSPOT_BOOKING_LINKS.workshop2026
      migrated = true
    }
    if (
      !parsed.settings.hubspotBookingLinksAlignedV1 ||
      !parsed.settings.workshopBookingLink2027 ||
      parsed.settings.workshopBookingLink2027.includes('calendly.com')
    ) {
      parsed.settings.workshopBookingLink2027 = HUBSPOT_BOOKING_LINKS.workshop2027
      migrated = true
    }
    if (
      !parsed.settings.hubspotBookingLinksAlignedV1 ||
      !parsed.settings.mentoringBookingLink ||
      parsed.settings.mentoringBookingLink.includes('calendly.com')
    ) {
      parsed.settings.mentoringBookingLink = HUBSPOT_BOOKING_LINKS.mentoring
      migrated = true
    }
    if (!parsed.settings.hubspotBookingLinksAlignedV1) {
      parsed.settings.hubspotBookingLinksAlignedV1 = true
      migrated = true
    }
    if (!Array.isArray(parsed.guestSpeakers)) parsed.guestSpeakers = []
    if (!parsed.settings.surveyConfig) {
      parsed.settings.surveyConfig = {
        title: 'Final Program Survey',
        intro:
          'Prepared by Accelerator Program Manager (Sree). Complete in Week 8 to unlock your Final Certificate.',
        customQuestionLabel: 'Key commercial, product, or fundraising milestones achieved during the cohort',
        updatedBy: 'Sree',
        updatedAt: parsed.settings.updatedAt,
      }
    }
    if (!Array.isArray(parsed.partnerSupportRequests)) parsed.partnerSupportRequests = []
    if (!Array.isArray(parsed.partnerInterests)) parsed.partnerInterests = []
    if (!parsed.settings.workshopPptxAlignedV1) {
      parsed.settings.workshopPptxAlignedV1 = true
      for (const wk of parsed.weeks || []) {
        if (!Array.isArray(wk.downloads)) wk.downloads = []
        for (const item of wk.downloads) {
          if (item.sessionType === 'Workshop Material' || item.id === `w${wk.weekNumber}-deck`) {
            item.fileType = 'PowerPoint (.pptx)'
          }
        }
        const workshopId = `w${wk.weekNumber}-workshop`
        if (!wk.downloads.some((d) => d.id === workshopId)) {
          wk.downloads.push({
            id: workshopId,
            title: `Week ${wk.weekNumber} Workshop Slides (PowerPoint)`,
            description: `PowerPoint workshop deck for ${wk.workshop?.title || wk.title}.`,
            fileType: 'PowerPoint (.pptx)',
            sessionType: 'Workshop Material',
            fileSize: '640 KB',
            isCoreMaterial: false,
          })
        }
      }
      migrated = true
    }
    if (migrated) {
      writeDb(parsed)
    }
    return parsed
  } catch {
    const fallback = createInitialDatabase()
    fs.writeFileSync(DB_PATH, JSON.stringify(fallback, null, 2), 'utf-8')
    return fallback
  }
}

export function writeDb(db: AcceleratorDatabase): void {
  ensureDirectories()
  const tmpPath = `${DB_PATH}.tmp`
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8')
  fs.renameSync(tmpPath, DB_PATH)
}

export function updateDb<T>(mutator: (db: AcceleratorDatabase) => T): T {
  const db = readDb()
  const result = mutator(db)
  writeDb(db)
  return result
}

export function getOrCreateWeekRecord(
  db: AcceleratorDatabase,
  participantId: string,
  weekNumber: number
): ParticipantWeekRecord {
  let rec = db.weekRecords.find(
    (r) => r.participantId === participantId && r.weekNumber === weekNumber
  )
  if (!rec) {
    rec = {
      participantId,
      weekNumber,
      downloadedMaterialIds: [],
      ddCompletedAt: null,
      bmBookedAt: null,
      bmSlotId: null,
      mAttended: false,
      mAttendedAt: null,
      saSubmittedAt: null,
      bwBookedAt: null,
      wAttended: false,
      wAttendedAt: null,
      rPublishedAt: null,
      recommendation: null,
      questionnaireResponse: null,
      submissions: [],
      feedback: null,
    }
    db.weekRecords.push(rec)
  }
  return rec
}

export function sanitizeParticipant(p: Participant): Omit<Participant, 'accessCode'> {
  const { accessCode: _omit, ...rest } = p
  return rest
}
