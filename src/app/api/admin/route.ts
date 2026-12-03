import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { getOrCreateWeekRecord, readDb, updateDb, UPLOADS_DIR } from '@/lib/db'
import { computeOverallProgramPercent, getTodayIso } from '@/lib/progress'

export async function GET(request: Request) {
  const participant = await getCurrentParticipant()
  if (!participant || participant.role !== 'admin') {
    return NextResponse.json({ error: 'Program team privileges required.' }, { status: 403 })
  }

  const url = new URL(request.url)
  if (url.searchParams.get('export') === 'csv') {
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
          `"${p.name}"`,
          `"${p.company}"`,
          `"${p.email}"`,
          `"${p.cohort}"`,
          p.startDate,
          p.termsAcceptedAt ? 'Yes' : 'No',
          `${prog.overallPercent}%`,
          `${prog.completedWeeksCount}/8`,
          hasSurvey ? 'Yes' : 'No',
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
    const title = String(formData.get('title') || '').trim()
    const description = String(formData.get('description') || '').trim()
    const fileType = String(formData.get('fileType') || 'PDF Guide') as
      | 'PDF Guide'
      | 'Workbook'
      | 'Deck Template'
      | 'Checklist'
    const isCoreMaterial = formData.get('isCoreMaterial') === 'true'
    const file = formData.get('file')

    if (!weekNumber || !title) {
      return NextResponse.json({ error: 'Week and material title required.' }, { status: 400 })
    }

    const materialId = `w${weekNumber}-custom-${Date.now()}`
    let sizeLabel = '420 KB'

    if (file && file instanceof File && file.size > 0) {
      if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true })
      const cleanName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_')
      const stored = `material-${materialId}-${cleanName}`
      fs.writeFileSync(path.join(UPLOADS_DIR, stored), Buffer.from(await file.arrayBuffer()))
      sizeLabel = `${Math.max(1, Math.round(file.size / 1024))} KB`
    }

    updateDb((db) => {
      const week = db.weeks.find((w) => w.weekNumber === weekNumber)
      if (!week) return
      week.downloads.push({
        id: materialId,
        title,
        description: description || 'Uploaded by Eupnea Program Team',
        fileType,
        fileSize: sizeLabel,
        isCoreMaterial,
      })
    })
    return NextResponse.json({ ok: true })
  }

  const body = (await request.json()) as Record<string, unknown>
  const action = String(body.action || '')

  if (action === 'create_participant') {
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const company = String(body.company || '').trim()
    const startDate = String(body.startDate || '2026-12-07').trim()
    const accessCode = String(body.accessCode || '').trim() || `EUPNEA-${Math.floor(1000 + Math.random() * 9000)}`

    if (!name || !email || !company) {
      return NextResponse.json({ error: 'Name, email, and startup name are required.' }, { status: 400 })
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
        title: String(body.title || 'Founder & CEO').trim(),
        email,
        accessCode,
        company,
        sector: String(body.sector || 'Technology & B2B').trim(),
        stage: String(body.stage || 'Pre-Seed').trim(),
        cohort: String(body.cohort || 'December 2026 Intake').trim(),
        startDate,
        bio: String(body.bio || `${company} participating in the Eupnea 8-Week Accelerator Program.`).trim(),
        leadAdvisor: 'Panagiotis Dimitrelis',
        termsAcceptedAt: null,
        termsDownloadedAt: null,
        orientationCompletedAt: null,
        createdAt: now,
      })
    })

    return NextResponse.json({ ok: true, id, accessCode })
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
    })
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
      }
      if (typeof body.wAttended === 'boolean') {
        rec.wAttended = body.wAttended
        rec.wAttendedAt = body.wAttended ? rec.wAttendedAt ?? now : null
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
