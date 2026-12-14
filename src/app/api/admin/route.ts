import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { getOrCreateWeekRecord, readDb, updateDb, UPLOADS_DIR } from '@/lib/db'
import { computeOverallProgramPercent, getTodayIso, buildHolidayAwareSchedule, getWeekScheduleDates } from '@/lib/progress'
import { COHORT_OVERVIEW } from '@/lib/onboarding-spec'
import { applyBookingReschedule } from '@/lib/booking-reschedule'
import { buildEngagementAttendanceCsv } from '@/lib/ops-tracker'
import { isValidIsoDate, parseJsonObject, safeCsvCell } from '@/lib/request-safety'
import type { SessionAttendanceStatus, WeekOpsTracking, WeekScheduleOverride } from '@/lib/types'

export async function GET(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant || participant.role !== 'admin') {
    return NextResponse.json({ error: 'Program team privileges required.' }, { status: 403 })
  }

  const url = new URL(request.url)
  const exportKind = url.searchParams.get('export')
  if (exportKind === 'attendance_csv') {
    const db = readDb()
    const founders = db.participants.filter((u) => u.role === 'founder')
    const csv = buildEngagementAttendanceCsv(founders, db.weekRecords, db.bookings)
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition':
          'attachment; filename="eupnea-accelerator-engagement-attendance.csv"',
      },
    })
  }

  if (exportKind === 'csv') {
    const db = readDb()
    const refDate = getTodayIso(db.settings.referenceDateOverride)
    const rows = [
      [
        'Founder Name',
        'Company',
        'Email',
        'Cohort',
        'Start Date',
        'T&Cs Accepted',
        'Overall Core %',
        'Completed Weeks',
        'Final Survey Submitted',
      ].join(','),
    ]

    for (const p of db.participants.filter((u) => u.role === 'founder')) {
      const prog = computeOverallProgramPercent(p, db.weekRecords, refDate)
      const hasSurvey = db.finalSurveys.some((s) => s.participantId === p.id)
      rows.push(
        [
          safeCsvCell(p.name),
          safeCsvCell(p.company),
          safeCsvCell(p.email),
          safeCsvCell(p.cohort),
          safeCsvCell(p.startDate),
          safeCsvCell(p.termsAcceptedAt ? 'Yes' : 'No'),
          safeCsvCell(`${prog.overallPercent}%`),
          safeCsvCell(`${prog.completedWeeksCount}/8`),
          safeCsvCell(hasSurvey ? 'Yes' : 'No'),
        ].join(',')
      )
    }

    return new NextResponse(rows.join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="eupnea-accelerator-cohort-report.csv"',
      },
    })
  }

  return NextResponse.json({ ok: true })
}

export async function POST(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant || participant.role !== 'admin') {
    return NextResponse.json({ error: 'Program team privileges required.' }, { status: 403 })
  }

  const contentType = request.headers.get('content-type') || ''
  const now = new Date().toISOString()

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData()
    const weekNumber = Number(formData.get('weekNumber'))
    const replaceMaterialId = String(formData.get('replaceMaterialId') || '').trim()
    const title = String(formData.get('title') || '').trim()
    const description = String(formData.get('description') || '').trim()
    const rawSessionType = String(formData.get('sessionType') || 'General Week Pack').trim()
    const sessionType = (
      rawSessionType === 'Workshop Material' || rawSessionType === 'Mentoring Material'
        ? rawSessionType
        : 'General Week Pack'
    ) as 'General Week Pack' | 'Workshop Material' | 'Mentoring Material'
    const rawFileType = String(formData.get('fileType') || (sessionType === 'Workshop Material' ? 'PowerPoint (.pptx)' : 'PDF Guide'))
    const fileType = (
      sessionType === 'Workshop Material' ? 'PowerPoint (.pptx)' : rawFileType
    ) as
      | 'PDF Guide'
      | 'Workbook'
      | 'Deck Template'
      | 'Checklist'
      | 'Slides / Deck'
      | 'PowerPoint (.pptx)'
    const isCoreMaterial = formData.get('isCoreMaterial') === 'true'
    const file = formData.get('file')

    if (!weekNumber || (!title && !replaceMaterialId)) {
      return NextResponse.json({ error: 'Week and material title required.' }, { status: 400 })
    }

    if (sessionType === 'Workshop Material' && file && file instanceof File && file.size > 0) {
      const ext = path.extname(file.name).toLowerCase()
      if (ext !== '.ppt' && ext !== '.pptx') {
        return NextResponse.json(
          { error: 'Materials for workshops must always be in PowerPoint (.ppt / .pptx) format.' },
          { status: 400 }
        )
      }
    }

    const materialId = replaceMaterialId || `w${weekNumber}-custom-${Date.now()}`
    let sizeLabel: string | null = replaceMaterialId ? null : '420 KB'

    if (file && file instanceof File && file.size > 0) {
      if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true })
      const prefix = `material-${materialId}-`
      for (const existingFile of fs.readdirSync(UPLOADS_DIR)) {
        if (existingFile.startsWith(prefix)) {
          fs.unlinkSync(path.join(UPLOADS_DIR, existingFile))
        }
      }
      const cleanName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_')
      const stored = `${prefix}${cleanName}`
      fs.writeFileSync(path.join(UPLOADS_DIR, stored), Buffer.from(await file.arrayBuffer()))
      sizeLabel = `${Math.max(1, Math.round(file.size / 1024))} KB`
    }

    updateDb((db) => {
      const week = db.weeks.find((w) => w.weekNumber === weekNumber)
      if (!week) return
      const existing = replaceMaterialId
        ? week.downloads.find((d) => d.id === replaceMaterialId)
        : undefined
      if (existing) {
        if (title) existing.title = title
        if (description) existing.description = description
        if (formData.get('sessionType')) existing.sessionType = sessionType
        if (sessionType === 'Workshop Material') {
          existing.fileType = 'PowerPoint (.pptx)'
        } else if (formData.get('fileType')) {
          existing.fileType = fileType
        }
        if (formData.has('isCoreMaterial')) existing.isCoreMaterial = isCoreMaterial
        if (sizeLabel) existing.fileSize = sizeLabel
      } else {
        week.downloads.push({
          id: materialId,
          title: title || `Week ${weekNumber} ${sessionType}`,
          description: description || `Uploaded by Eupnea Program Team (${sessionType})`,
          fileType,
          sessionType,
          fileSize: sizeLabel || '420 KB',
          isCoreMaterial,
        })
      }
    })
    return NextResponse.json({ ok: true, materialId })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data
  const action = typeof body.action === 'string' ? body.action : ''

  if (action === 'create_participant') {
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const company = typeof body.company === 'string' ? body.company.trim() : ''
    const rawStartDate = body.startDate === undefined ? '2026-12-14' : body.startDate
    if (!isValidIsoDate(rawStartDate)) {
      return NextResponse.json({ error: 'Valid ISO startDate (YYYY-MM-DD) is required.' }, { status: 400 })
    }
    const startDate = rawStartDate.trim()
    const accessCode =
      typeof body.accessCode === 'string' && body.accessCode.trim()
        ? body.accessCode.trim()
        : `EUP-${Math.floor(1000 + Math.random() * 9000)}`
    const holidayPlan = buildHolidayAwareSchedule(startDate)
    const programWeeksCount =
      typeof body.programWeeksCount === 'number' && Number.isInteger(body.programWeeksCount)
        ? Math.min(10, Math.max(8, body.programWeeksCount))
        : holidayPlan.programWeeksCount

    if (!name || !email || !email.includes('@') || !company) {
      return NextResponse.json(
        { error: 'Name, valid email address, and startup name are required.' },
        { status: 400 }
      )
    }

    const exists = readDb().participants.some((p) => p.email.toLowerCase() === email)
    if (exists) {
      return NextResponse.json({ error: 'A participant with this email already exists.' }, { status: 409 })
    }

    const id = `founder-${Date.now()}`
    updateDb((db) => {
      db.participants.push({
        id,
        role: 'founder',
        name,
        title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Founder',
        email,
        accessCode,
        company,
        sector: typeof body.sector === 'string' && body.sector.trim() ? body.sector.trim() : 'Technology',
        stage: typeof body.stage === 'string' && body.stage.trim() ? body.stage.trim() : 'Growth',
        cohort:
          typeof body.cohort === 'string' && body.cohort.trim()
            ? body.cohort.trim()
            : COHORT_OVERVIEW.cohortDisplayName,
        startDate,
        programWeeksCount,
        customWeekSchedules: holidayPlan.schedules,
        bio: typeof body.bio === 'string' ? body.bio.trim() : '',
        leadAdvisor: 'Founder of Eupnea',
        termsAcceptedAt: null,
        termsDownloadedAt: null,
        orientationCompletedAt: null,
        createdAt: now,
      })
    })

    return NextResponse.json({ ok: true, id, email, accessCode })
  }

  if (action === 'update_participant_schedule') {
    const targetId = typeof body.participantId === 'string' ? body.participantId.trim() : ''
    const customWeekSchedules = body.customWeekSchedules as Record<number, WeekScheduleOverride> | undefined
    if (!targetId || !isValidIsoDate(body.startDate)) {
      return NextResponse.json({ error: 'Participant and valid YYYY-MM-DD start date are required.' }, { status: 400 })
    }
    const startDate = body.startDate.trim()
    const programWeeksCount = Number(body.programWeeksCount || 8)
    const basePlan = buildHolidayAwareSchedule(startDate)
    updateDb((db) => {
      const target = db.participants.find((p) => p.id === targetId && p.role === 'founder')
      if (!target) return
      target.startDate = startDate
      target.programWeeksCount = Math.min(10, Math.max(8, programWeeksCount || basePlan.programWeeksCount))
      target.customWeekSchedules = customWeekSchedules || basePlan.schedules
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'add_partner') {
    const name = String(body.name || '').trim()
    const category = String(body.category || '').trim()
    const perks = String(body.perks || '').trim()
    const contactLead = String(body.contactLead || '').trim()
    const officeHours = String(body.officeHours || '').trim()
    const isScheduled = Boolean(body.isScheduled)
    const targetParticipantId = String(body.participantId || 'all').trim()
    const description = String(body.description || '').trim()

    if (!name || !contactLead) {
      return NextResponse.json({ error: 'Partner name and desk label are required.' }, { status: 400 })
    }

    const fridayWeekNumber = body.fridayWeekNumber ? Number(body.fridayWeekNumber) : undefined
    const fridaySessionTitle = String(body.fridaySessionTitle || '').trim() || undefined
    const fridaySessionTime = String(body.fridaySessionTime || '').trim() || undefined

    const id = `partner-${Date.now()}`
    updateDb((db) => {
      if (!Array.isArray(db.partners)) db.partners = []
      db.partners.push({
        id,
        name,
        logoUrl: typeof body.logoUrl === 'string' && body.logoUrl.trim() ? body.logoUrl.trim() : undefined,
        category: category || 'GTM Partner Support',
        perks: perks || 'Curated founder introductions coordinated via Eupnea Program Team',
        contactLead,
        officeHours: isScheduled ? officeHours : '',
        isScheduled,
        ...(fridayWeekNumber ? { fridayWeekNumber } : {}),
        ...(fridaySessionTitle ? { fridaySessionTitle } : {}),
        ...(fridaySessionTime ? { fridaySessionTime } : {}),
        participantId: targetParticipantId || 'all',
        description: description || `${name} founder support desk.`,
      })
    })
    return NextResponse.json({ ok: true, id })
  }

  if (action === 'toggle_partner_schedule') {
    const partnerId = String(body.partnerId || '').trim()
    const isScheduled = Boolean(body.isScheduled)
    const officeHours = String(body.officeHours || '').trim()
    updateDb((db) => {
      const partner = (db.partners ?? []).find((p) => p.id === partnerId)
      if (!partner) return
      partner.isScheduled = isScheduled
      partner.officeHours = isScheduled ? officeHours : ''
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'delete_partner') {
    const partnerId = String(body.partnerId || '').trim()
    updateDb((db) => {
      db.partners = (db.partners ?? []).filter((p) => p.id !== partnerId)
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'update_survey_config') {
    const title = String(body.title || 'Final Program Survey').trim()
    const intro = String(body.intro || '').trim()
    const customQuestionLabel = String(body.customQuestionLabel || '').trim()
    updateDb((db) => {
      db.settings.surveyConfig = {
        title,
        intro:
          intro ||
          'Prepared by Accelerator Program Manager (Sree). Complete in Week 8 ahead of graduation.',
        customQuestionLabel:
          customQuestionLabel ||
          'Key commercial, product, or fundraising milestones achieved during the cohort',
        updatedBy: participant.name,
        updatedAt: now,
      }
      db.settings.updatedAt = now
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'regenerate_access_code') {
    const targetId = String(body.participantId || '').trim()
    const customCode = String(body.accessCode || '').trim()
    if (!targetId) {
      return NextResponse.json({ error: 'Participant ID required.' }, { status: 400 })
    }
    const newCode = customCode || `EUP-${Math.floor(1000 + Math.random() * 9000)}`
    let found = false
    updateDb((db) => {
      const target = db.participants.find((p) => p.id === targetId && p.role === 'founder')
      if (!target) return
      target.accessCode = newCode
      found = true
    })
    if (!found) {
      return NextResponse.json({ error: 'Participant not found.' }, { status: 404 })
    }
    return NextResponse.json({ ok: true, accessCode: newCode })
  }

  if (action === 'delete_participant') {
    const targetId = String(body.participantId || '').trim()
    if (!targetId) {
      return NextResponse.json({ error: 'Participant ID required.' }, { status: 400 })
    }
    let deleted = false
    updateDb((db) => {
      const idx = db.participants.findIndex((p) => p.id === targetId && p.role === 'founder')
      if (idx === -1) return
      deleted = true
      db.participants.splice(idx, 1)
      db.weekRecords = db.weekRecords.filter((r) => r.participantId !== targetId)
      db.bookings = db.bookings.filter((b) => b.participantId !== targetId)
      db.directMessages = db.directMessages.filter((m) => m.participantId !== targetId)
      db.finalSurveys = db.finalSurveys.filter((s) => s.participantId !== targetId)
      db.partnerSupportRequests = db.partnerSupportRequests.filter((r) => r.participantId !== targetId)
      db.partnerInterests = db.partnerInterests.filter((i) => i.participantId !== targetId)
      db.communityPosts = db.communityPosts.filter((c) => c.authorId !== targetId)
    })
    if (!deleted) {
      return NextResponse.json({ error: 'Participant not found.' }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  }

  if (action === 'update_week_content') {
    const weekNumber = Number(body.weekNumber)
    updateDb((db) => {
      const week = db.weeks.find((w) => w.weekNumber === weekNumber)
      if (!week) return
      if (typeof body.title === 'string' && body.title.trim()) week.title = body.title.trim()
      if (typeof body.briefDescription === 'string' && body.briefDescription.trim()) {
        week.briefDescription = body.briefDescription.trim()
      }
      if (typeof body.consultingPillar === 'string' && body.consultingPillar.trim()) {
        week.consultingPillar = body.consultingPillar.trim()
      }
      if (typeof body.assignmentTitle === 'string' && body.assignmentTitle.trim()) {
        week.assignment.title = body.assignmentTitle.trim()
      }
      if (typeof body.assignmentBrief === 'string' && body.assignmentBrief.trim()) {
        week.assignment.brief = body.assignmentBrief.trim()
      }
      if (typeof body.workshopTitle === 'string' && body.workshopTitle.trim()) {
        week.workshop.title = body.workshopTitle.trim()
      }
      if (typeof body.workshopSummary === 'string' && body.workshopSummary.trim()) {
        week.workshop.summary = body.workshopSummary.trim()
      }
      if (typeof body.workshopJoinLink === 'string') {
        week.workshop.joinLink = body.workshopJoinLink.trim()
      }
      if (typeof body.workshopFacilitator === 'string' && body.workshopFacilitator.trim()) {
        week.workshop.facilitator = body.workshopFacilitator.trim()
      }
      if (typeof body.learningOutcomes === 'string' && body.learningOutcomes.trim()) {
        const items = body.learningOutcomes
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
        if (items.length > 0) week.learningOutcomes = items
      }
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'delete_week_material') {
    const weekNumber = Number(body.weekNumber)
    const materialId = String(body.materialId || '').trim()
    if (!weekNumber || !materialId) {
      return NextResponse.json({ error: 'Week number and materialId required.' }, { status: 400 })
    }
    updateDb((db) => {
      const week = db.weeks.find((w) => w.weekNumber === weekNumber)
      if (!week) return
      week.downloads = week.downloads.filter((d) => d.id !== materialId)
    })
    if (fs.existsSync(UPLOADS_DIR)) {
      const prefix = `material-${materialId}-`
      for (const existingFile of fs.readdirSync(UPLOADS_DIR)) {
        if (existingFile.startsWith(prefix)) {
          fs.unlinkSync(path.join(UPLOADS_DIR, existingFile))
        }
      }
    }
    return NextResponse.json({ ok: true })
  }

  if (action === 'update_participant_progress') {
    const targetId = String(body.participantId || '')
    const weekNumber = Number(body.weekNumber)
    if (!targetId || !weekNumber) {
      return NextResponse.json({ error: 'Participant and week are required.' }, { status: 400 })
    }

    updateDb((db) => {
      const rec = getOrCreateWeekRecord(db, targetId, weekNumber)
      if (typeof body.mAttended === 'boolean') {
        rec.mAttended = body.mAttended
        rec.mAttendedAt = body.mAttended ? rec.mAttendedAt ?? now : null
        rec.mAttendanceStatus = body.mAttended ? 'Attended' : 'Pending'
      }
      if (typeof body.wAttended === 'boolean') {
        rec.wAttended = body.wAttended
        rec.wAttendedAt = body.wAttended ? rec.wAttendedAt ?? now : null
        rec.wAttendanceStatus = body.wAttended ? 'Attended' : 'Pending'
      }
      if (typeof body.recommendationSummary === 'string' && body.recommendationSummary.trim()) {
        const strengths = String(body.strengths || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
        const priorityActions = String(body.priorityActions || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)

        rec.rPublishedAt = now
        rec.recommendation = {
          summary: body.recommendationSummary.trim(),
          strengths: strengths.length ? strengths : ['Strong execution cadence across weekly deliverables'],
          priorityActions: priorityActions.length ? priorityActions : ['Apply Tuesday focus notes ahead of next sprint'],
          advisorName: participant.name,
          publishedAt: now,
        }
        rec.submissions.forEach((sub) => {
          sub.status = 'Reviewed'
        })
      }
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'set_reference_date') {
    const referenceDateOverride =
      typeof body.referenceDateOverride === 'string' && body.referenceDateOverride.trim()
        ? body.referenceDateOverride.trim()
        : null
    updateDb((db) => {
      db.settings.referenceDateOverride = referenceDateOverride
      db.settings.updatedAt = now
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'set_rollout_mode') {
    const rawMode = String(body.rolloutMode || 'lock_schedule').trim()
    const rolloutMode =
      rawMode === 'open_all' || rawMode === 'lock_schedule' || rawMode === 'auto'
        ? rawMode
        : 'auto'
    const rolloutLockDate =
      typeof body.rolloutLockDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.rolloutLockDate.trim())
        ? body.rolloutLockDate.trim()
        : undefined
    updateDb((db) => {
      db.settings.rolloutMode = rolloutMode
      if (rolloutLockDate) {
        db.settings.rolloutLockDate = rolloutLockDate
      }
      db.settings.updatedAt = now
    })
    return NextResponse.json({ ok: true, rolloutMode })
  }

  if (action === 'admin_confirm_booking') {
    const targetId = typeof body.participantId === 'string' ? body.participantId.trim() : ''
    const weekNumber = Number(body.weekNumber)
    const bookingType = body.bookingType === 'mentoring' ? 'mentoring' : 'workshop'
    const booked = body.booked !== false
    if (!targetId || weekNumber < 1 || weekNumber > 8) {
      return NextResponse.json({ error: 'Valid participantId and weekNumber (1-8) are required.' }, { status: 400 })
    }
    updateDb((db) => {
      const target = db.participants.find((p) => p.id === targetId && p.role === 'founder')
      if (!target) return
      const wk = db.weeks.find((w) => w.weekNumber === weekNumber)
      const rec = getOrCreateWeekRecord(db, targetId, weekNumber)
      const sched = getWeekScheduleDates(target, weekNumber)

      if (bookingType === 'mentoring') {
        rec.bmBookedAt = booked ? rec.bmBookedAt ?? now : null
      } else {
        rec.bwBookedAt = booked ? rec.bwBookedAt ?? now : null
      }

      if (booked) {
        const exists = db.bookings.find(
          (b) =>
            b.participantId === targetId &&
            b.weekNumber === weekNumber &&
            b.bookingType === bookingType &&
            b.status !== 'Cancelled'
        )
        if (!exists) {
          db.bookings.push({
            id: `bk-adm-${Date.now()}`,
            participantId: targetId,
            eventId: bookingType === 'workshop' ? `evt-w${weekNumber}-bw-deadline` : `evt-w${weekNumber}-bm-deadline`,
            weekNumber,
            bookingType,
            title:
              bookingType === 'workshop'
                ? wk?.workshop.title || `Week ${weekNumber} Workshop`
                : `Week ${weekNumber} 1-to-1 Mentoring`,
            date: bookingType === 'workshop' ? sched.workshopDate : sched.tuesdayDate,
            timeLabel: 'Confirmed by Program Team (HubSpot / Portal)',
            hostName: 'Eupnea Advisory Team',
            topicNotes: 'Marked booked in Operations Console',
            status: 'Confirmed',
            createdAt: now,
          })
        }
      } else {
        db.bookings.forEach((b) => {
          if (b.participantId === targetId && b.weekNumber === weekNumber && b.bookingType === bookingType) {
            b.status = 'Cancelled'
          }
        })
      }
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'update_attendance_sheet') {
    const targetId = typeof body.participantId === 'string' ? body.participantId.trim() : ''
    const weekNumber = Number(body.weekNumber)
    if (!targetId) {
      return NextResponse.json({ error: 'participantId is required.' }, { status: 400 })
    }

    const validStatuses: SessionAttendanceStatus[] = [
      'Pending',
      'Attended',
      'No-Show',
      'Rescheduled by Mentor',
      'Rescheduled by Participant',
      'Rescheduled (Mutual)',
    ]
    const parseStatus = (val: unknown): SessionAttendanceStatus | null =>
      typeof val === 'string' && validStatuses.includes(val as SessionAttendanceStatus)
        ? (val as SessionAttendanceStatus)
        : null

    let updated = false
    updateDb((db) => {
      const target = db.participants.find((p) => p.id === targetId && p.role === 'founder')
      if (!target) return
      updated = true

      if (typeof body.mentorOptedIn === 'boolean') {
        target.mentorOptedIn = body.mentorOptedIn
      }

      if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 8) return
      const rec = getOrCreateWeekRecord(db, targetId, weekNumber)

      const nextMStatus = parseStatus(body.mAttendanceStatus)
      if (nextMStatus) {
        rec.mAttendanceStatus = nextMStatus
        rec.mAttended = nextMStatus === 'Attended'
        rec.mAttendedAt = nextMStatus === 'Attended' ? rec.mAttendedAt ?? now : null
      }
      if (typeof body.mAttendanceNote === 'string') {
        rec.mAttendanceNote = body.mAttendanceNote.trim()
      }

      const nextWStatus = parseStatus(body.wAttendanceStatus)
      if (nextWStatus) {
        rec.wAttendanceStatus = nextWStatus
        rec.wAttended = nextWStatus === 'Attended'
        rec.wAttendedAt = nextWStatus === 'Attended' ? rec.wAttendedAt ?? now : null
      }
      if (typeof body.wAttendanceNote === 'string') {
        rec.wAttendanceNote = body.wAttendanceNote.trim()
      }

      if (typeof body.iBooked === 'boolean') {
        rec.iBookedAt = body.iBooked ? rec.iBookedAt ?? now : null
      }
      const nextIStatus = parseStatus(body.iAttendanceStatus)
      if (nextIStatus) {
        rec.iAttendanceStatus = nextIStatus
        rec.iAttended = nextIStatus === 'Attended'
        rec.iAttendedAt = nextIStatus === 'Attended' ? rec.iAttendedAt ?? now : null
      } else if (typeof body.iAttended === 'boolean') {
        rec.iAttended = body.iAttended
        rec.iAttendedAt = body.iAttended ? rec.iAttendedAt ?? now : null
        rec.iAttendanceStatus = body.iAttended ? 'Attended' : 'Pending'
      }

      if (typeof body.ddCompleted === 'boolean') {
        rec.ddCompletedAt = body.ddCompleted ? rec.ddCompletedAt ?? now : null
      }

      if (body.opsSheet && typeof body.opsSheet === 'object' && !Array.isArray(body.opsSheet)) {
        const patch = body.opsSheet as Partial<WeekOpsTracking>
        rec.opsSheet = {
          ...(rec.opsSheet ?? {}),
          ...patch,
        }
      }
    })

    if (!updated) {
      return NextResponse.json({ error: 'Participant not found.' }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  }

  if (action === 'admin_reschedule_booking') {
    const targetId = typeof body.participantId === 'string' ? body.participantId.trim() : ''
    const bookingId = typeof body.bookingId === 'string' ? body.bookingId.trim() : ''
    const weekNumber =
      body.weekNumber !== undefined && body.weekNumber !== null && Number(body.weekNumber) >= 1
        ? Number(body.weekNumber)
        : null
    const rawType = String(body.bookingType || 'mentoring')
    const bookingType: 'mentoring' | 'workshop' | 'guest_speaker' | 'partner_clinic' =
      rawType === 'workshop' || rawType === 'guest_speaker' || rawType === 'partner_clinic'
        ? rawType
        : 'mentoring'
    const newDate = typeof body.newDate === 'string' ? body.newDate.trim() : ''
    const newTimeLabel = typeof body.newTimeLabel === 'string' ? body.newTimeLabel.trim() : ''
    const rescheduledBy: 'participant' | 'mentor_ops' | 'mutual' =
      body.rescheduledBy === 'participant' || body.rescheduledBy === 'mentor_ops'
        ? body.rescheduledBy
        : 'mutual'
    const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
    const markPriorAttemptStatus = Boolean(body.markPriorAttemptStatus)
    const notifyParticipant = body.notifyParticipant !== false

    if (!targetId || !isValidIsoDate(newDate) || !newTimeLabel) {
      return NextResponse.json(
        { error: 'Participant, valid YYYY-MM-DD newDate, and newTimeLabel are required.' },
        { status: 400 }
      )
    }

    let ok = false
    updateDb((db) => {
      const target = db.participants.find((p) => p.id === targetId && p.role === 'founder')
      if (!target) return
      ok = true
      const explicitBooking = bookingId
        ? db.bookings.find((b) => b.id === bookingId && b.participantId === targetId)
        : undefined
      applyBookingReschedule(db, {
        participant: target,
        booking: explicitBooking,
        bookingType: explicitBooking?.bookingType ?? bookingType,
        weekNumber: explicitBooking?.weekNumber ?? weekNumber,
        newDate,
        newTimeLabel,
        rescheduledBy,
        reason: reason || 'Mutually agreed alternative session schedule.',
        now,
        markPriorAttemptStatus,
        notifyInMessages: notifyParticipant,
        senderId: participant.id,
        senderName: participant.name,
        senderRole: 'admin',
      })
    })

    if (!ok) {
      return NextResponse.json({ error: 'Participant not found.' }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  }

  if (action === 'update_booking_links') {
    const workshopBookingLink = String(body.workshopBookingLink || '').trim()
    const workshopBookingLink2027 = String(body.workshopBookingLink2027 || '').trim()
    const mentoringBookingLink = String(body.mentoringBookingLink || '').trim()
    if (!workshopBookingLink || !mentoringBookingLink) {
      return NextResponse.json(
        { error: 'Workshop and mentoring booking links are required.' },
        { status: 400 }
      )
    }
    updateDb((db) => {
      db.settings.workshopBookingLink = workshopBookingLink
      if (workshopBookingLink2027) {
        db.settings.workshopBookingLink2027 = workshopBookingLink2027
      }
      db.settings.mentoringBookingLink = mentoringBookingLink
      db.settings.updatedAt = now
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'release_guest_speaker_qa') {
    const name = String(body.name || '').trim()
    const role = String(body.role || 'Guest Speaker').trim()
    const topic = String(body.topic || '').trim()
    const bio = String(body.bio || '').trim()
    const date = String(body.date || '').trim()
    const startTime = String(body.startTime || '16:00').trim()
    const endTime = String(body.endTime || '17:00').trim()
    const weekFocus = body.weekNumber ? Number(body.weekNumber) : null
    const meetingLink = String(body.meetingLink || 'https://meet.eupnea.co.uk/guest-qa').trim()
    const targetId = typeof body.targetParticipantId === 'string' ? body.targetParticipantId.trim() : 'all'

    if (!name || !topic || !date) {
      return NextResponse.json(
        { error: 'Speaker name, session topic, and date are required.' },
        { status: 400 }
      )
    }

    const speakerId = `speaker-${Date.now()}`
    const eventId = `evt-${speakerId}`

    updateDb((db) => {
      db.guestSpeakers.unshift({
        id: speakerId,
        name,
        role,
        topic,
        weekFocus,
        sessionDate: date,
        timeLabel: `${startTime}–${endTime} GMT`,
        bio: bio || `${topic} — Released for participating founders ahead of live Q&A.`,
        sessionFormat: 'qa',
        meetingLink,
        releasedAt: now,
      })

      db.calendarEvents.push({
        id: eventId,
        ...(targetId !== 'all' && targetId ? { participantId: targetId } : {}),
        title: `Guest Speaker Q&A: ${name} (${role})`,
        category: 'guest_speaker',
        weekNumber: weekFocus,
        dayOffsetFromStart: 0,
        date,
        startTime,
        endTime,
        host: `${name} · ${role}`,
        description: topic,
        locationOrLink: meetingLink,
        bookable: true,
        sessionFormat: 'qa',
      })

      const targets = db.participants.filter(
        (p) => p.role === 'founder' && (targetId === 'all' || !targetId || p.id === targetId)
      )
      for (const f of targets) {
        db.bookings.push({
          id: `bk-qa-${Date.now()}-${f.id}`,
          participantId: f.id,
          eventId,
          weekNumber: weekFocus,
          bookingType: 'guest_speaker',
          title: `Guest Speaker Q&A: ${name} — ${topic}`,
          date,
          timeLabel: `${startTime}–${endTime} GMT`,
          hostName: `${name} (${role})`,
          topicNotes: 'Q&A invitation released — please click Confirm Attendance on your calendar.',
          status: 'PendingConfirmation',
          createdAt: now,
        })
      }
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'send_speaker_time_request') {
    const targetId = String(body.targetParticipantId || '').trim()
    const speakerName = String(body.name || '').trim()
    const topic = String(body.topic || '').trim()
    const proposedTimes = String(body.proposedTimes || '').trim()
    if (!targetId || !speakerName || !proposedTimes) {
      return NextResponse.json(
        { error: 'Participant, speaker name, and proposed meeting windows are required.' },
        { status: 400 }
      )
    }

    updateDb((db) => {
      db.directMessages.push({
        id: `dm-spk-${Date.now()}`,
        participantId: targetId,
        senderId: participant.id,
        senderName: participant.name,
        senderRole: 'admin',
        body: `Guest Speaker 1-to-1 Request (${speakerName}${topic ? ` — ${topic}` : ''}): Please reply here to let us know a convenient time to meet from: ${proposedTimes}. Once agreed, we will add the confirmed booking directly to your calendar.`,
        createdAt: now,
      })
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'schedule_agreed_speaker_meeting') {
    const targetId = String(body.targetParticipantId || '').trim()
    const speakerName = String(body.name || '').trim()
    const role = String(body.role || 'Guest Speaker').trim()
    const topic = String(body.topic || '').trim()
    const date = String(body.date || '').trim()
    const startTime = String(body.startTime || '16:00').trim()
    const endTime = String(body.endTime || '16:45').trim()
    const meetingLink = String(body.meetingLink || 'https://meet.eupnea.co.uk/speaker-1on1').trim()
    if (!targetId || !speakerName || !date) {
      return NextResponse.json(
        { error: 'Participant, speaker name, and agreed date are required.' },
        { status: 400 }
      )
    }

    const eventId = `evt-spk-1on1-${Date.now()}`
    updateDb((db) => {
      db.guestSpeakers.unshift({
        id: `spk-1on1-${Date.now()}`,
        name: speakerName,
        role,
        topic: topic || 'Private Guest Speaker Session',
        weekFocus: body.weekNumber ? Number(body.weekNumber) : null,
        sessionDate: date,
        timeLabel: `${startTime}–${endTime} GMT`,
        bio: `Coordinated 1-to-1 Guest Speaker meeting scheduled via program team messaging.`,
        sessionFormat: 'one_on_one',
        meetingLink,
        releasedAt: now,
      })

      db.bookings.push({
        id: `bk-spk-${Date.now()}`,
        participantId: targetId,
        eventId,
        weekNumber: body.weekNumber ? Number(body.weekNumber) : null,
        bookingType: 'guest_speaker',
        title: `Guest Speaker Meeting: ${speakerName}${topic ? ` — ${topic}` : ''}`,
        date,
        timeLabel: `${startTime}–${endTime} GMT`,
        hostName: `${speakerName} (${role})`,
        topicNotes: `Agreed via team messaging (${meetingLink})`,
        status: 'Confirmed',
        createdAt: now,
      })
    })
    return NextResponse.json({ ok: true })
  }

  if (action === 'add_calendar_event') {
    const title = String(body.title || '').trim()
    const date = String(body.date || '').trim()
    if (!title || !date) {
      return NextResponse.json({ error: 'Event title and date required.' }, { status: 400 })
    }
    updateDb((db) => {
      db.calendarEvents.push({
        id: `evt-custom-${Date.now()}`,
        title,
        category: (body.category as 'guest_speaker' | 'workshop' | 'partner_clinic' | 'program_milestone') || 'guest_speaker',
        weekNumber: body.weekNumber ? Number(body.weekNumber) : null,
        dayOffsetFromStart: 0,
        date,
        startTime: String(body.startTime || '16:00'),
        endTime: String(body.endTime || '17:00'),
        host: String(body.host || participant.name),
        description: String(body.description || '').trim(),
        locationOrLink: String(body.locationOrLink || 'https://meet.eupnea.co.uk/cohort'),
        bookable: true,
      })
    })
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unsupported admin action' }, { status: 400 })
}
