import fs from 'node:fs'
import path from 'node:path'
import { createInitialDatabase, EUPNEA_PARTNERS } from './seed-data'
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
    if (!parsed.settings.rolloutLockDate) {
      parsed.settings.rolloutLockDate = '2026-12-07'
    }
    if (!parsed.settings.rolloutMode) {
      parsed.settings.rolloutMode = 'open_all'
      parsed.settings.preRolloutUnlockedAt = new Date().toISOString()
    } else if (parsed.settings.rolloutMode === 'auto' && !parsed.settings.preRolloutUnlockedAt) {
      // Pre-rollout open access requested until cohort rollout begins
      parsed.settings.rolloutMode = 'open_all'
      parsed.settings.preRolloutUnlockedAt = new Date().toISOString()
    }
    if (!parsed.settings.workshopBookingLink) {
      parsed.settings.workshopBookingLink = 'https://calendly.com/sree-eupnea/friday-workshops'
    }
    if (!parsed.settings.mentoringBookingLink) {
      parsed.settings.mentoringBookingLink = 'https://calendly.com/sree-eupnea/mentoring-wed-thu'
    }
    if (!Array.isArray(parsed.guestSpeakers)) parsed.guestSpeakers = []
    if (!Array.isArray(parsed.partners)) {
      parsed.partners = EUPNEA_PARTNERS.map((p) => ({ ...p }))
    }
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
