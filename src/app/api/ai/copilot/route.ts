import { NextRequest, NextResponse } from 'next/server'
import { getCurrentParticipant } from '@/lib/auth'
import { readDb } from '@/lib/db'
import {
  callHydrogenStructured,
  extractJsonObject,
  isGeminiConfigured,
  LOCKED_GEMINI_MODEL,
} from '@/lib/gemini-client'
import { parseJsonObject } from '@/lib/request-safety'

export async function GET() {
  const user = await getCurrentParticipant()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({
    configured: isGeminiConfigured(),
    model: LOCKED_GEMINI_MODEL,
    api: 'interactions-v1beta',
  })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentParticipant()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(req)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const db = readDb()
    const weekNumber = Number(body.weekNumber)
    const week = db.weeks.find((w) => w.weekNumber === weekNumber)
    if (!Number.isInteger(weekNumber) || !week) {
      return NextResponse.json({ error: 'Valid weekNumber (1-8) is required.' }, { status: 400 })
    }

    if (body.focusQuestion !== undefined && typeof body.focusQuestion !== 'string') {
      return NextResponse.json({ error: 'focusQuestion must be a string.' }, { status: 400 })
    }

    if (body.mode === 'admin_draft_recommendation') {
      if (user.role !== 'admin') {
        return NextResponse.json(
          { error: 'Admin access required to draft R recommendations.' },
          { status: 403 }
        )
      }

      const targetFounder = db.participants.find(
        (p) => p.id === body.participantId && p.role === 'founder'
      )
      if (!targetFounder) {
        return NextResponse.json({ error: 'Target founder not found.' }, { status: 404 })
      }

      const rec = db.weekRecords.find(
        (r) => r.participantId === targetFounder.id && r.weekNumber === weekNumber
      )
      const latestSub = rec?.submissions[rec.submissions.length - 1]
      const avgFam = rec?.questionnaireResponse?.averageFamiliarity ?? null
      const qAnswers = rec?.questionnaireResponse?.answers ?? {}

      const result = await callHydrogenStructured({
        systemInstruction:
          'You are Panagiotis Dimitrelis & the Eupnea Accelerator Consulting Team. Output ONLY strict valid JSON with keys: "summary" (string, 2-3 crisp sentences), "strengths" (array of 2-3 short strings), "priorityActions" (array of 3 actionable step strings tailored to the startup).',
        prompt: [
          `Founder: ${targetFounder.name} (${targetFounder.title}) at ${targetFounder.company}`,
          `Sector: ${targetFounder.sector} | Stage: ${targetFounder.stage}`,
          `Week ${week.weekNumber}: ${week.title} (${week.consultingPillar})`,
          `Workshop Attended: ${rec?.wAttended ? 'Yes' : 'Not yet'} | Mentoring Attended: ${rec?.mAttended ? 'Yes' : 'No'}`,
          `Questionnaire Avg Familiarity: ${avgFam ?? 'Not submitted'}/5`,
          `Questionnaire Notes: ${JSON.stringify(qAnswers).slice(0, 500)}`,
          `Assignment Submission: ${latestSub ? `${latestSub.title} — ${latestSub.notes}` : 'No submission notes yet'}`,
          `Assignment Brief: ${week.assignment.brief}`,
          'Generate calibrated 1R Consulting Recommendations matching Eupnea executive standards.',
        ].join('\n'),
        parseAndValidate: (raw) => {
          const obj = extractJsonObject(raw)
          if (!obj || typeof obj.summary !== 'string') return null
          const strengths = Array.isArray(obj.strengths)
            ? obj.strengths.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
            : []
          const priorityActions = Array.isArray(obj.priorityActions)
            ? obj.priorityActions.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
            : []
          if (!obj.summary.trim() || strengths.length === 0 || priorityActions.length === 0) {
            return null
          }
          return {
            summary: obj.summary.trim(),
            strengths,
            priorityActions,
          }
        },
        fallback: () => ({
          summary: `${targetFounder.company} demonstrates clear momentum across Week ${week.weekNumber} (${week.consultingPillar}). ${
            latestSub
              ? `The "${latestSub.title}" submission establishes concrete operating hypotheses for ${targetFounder.sector}.`
              : `Next priority is completing the ${week.assignment.title} deliverables before Friday's workshop synthesis.`
          }${
            avgFam !== null && avgFam < 3.5
              ? ` Familiarity calibration (${avgFam}/5) suggests deepening commercial proof points ahead of next week.`
              : ''
          }`,
          strengths: [
            `Strong problem-domain framing for ${targetFounder.sector} buyers at ${targetFounder.stage} stage`,
            latestSub?.notes
              ? `Actionable draft artefacts captured in ${latestSub.title}`
              : `Active engagement with Week ${week.weekNumber} ${week.consultingPillar} framework`,
          ],
          priorityActions: [
            `Quantify 2–3 measurable KPI proof points within "${week.assignment.title}" for Week ${Math.min(8, week.weekNumber + 1)}`,
            `Validate buyer assumptions directly with 3 target ${targetFounder.sector} decision-makers before Tuesday review`,
            `Book or review follow-up clinic notes with Eupnea advisor (${targetFounder.leadAdvisor}) to lock commercial next steps`,
          ],
        }),
      })

      return NextResponse.json({
        mode: 'admin_draft_recommendation',
        ...result,
      })
    }

    // Default: founder_week_brief
    const targetId =
      user.role === 'admin' && typeof body.participantId === 'string' && body.participantId.trim()
        ? body.participantId.trim()
        : user.id
    const founder = db.participants.find((p) => p.id === targetId) ?? user
    const rec = db.weekRecords.find(
      (r) => r.participantId === founder.id && r.weekNumber === weekNumber
    )
    const avgFam = rec?.questionnaireResponse?.averageFamiliarity ?? null
    const extraQuestion = typeof body.focusQuestion === 'string' ? body.focusQuestion.trim() : ''

    const result = await callHydrogenStructured({
      systemInstruction:
        'You are the Eupnea Accelerator AI Strategy Coach helping a founder prepare for their weekly assignment, mentoring session, and Friday workshop. Output ONLY strict valid JSON with keys: "focusAngle" (string), "whyItMatters" (string), "prepChecklist" (array of 3 crisp action items), "mentorQuestion" (string — one high-leverage question to ask in mentoring/workshop).',
      prompt: [
        `Startup: ${founder.company} | Founder: ${founder.name} | Sector: ${founder.sector} | Stage: ${founder.stage}`,
        `Bio: ${founder.bio}`,
        `Week ${week.weekNumber}: ${week.title} (${week.consultingPillar})`,
        `Outcomes: ${week.learningOutcomes.join(' | ')}`,
        `Assignment: ${week.assignment.title} — ${week.assignment.brief}`,
        `Current Familiarity Score: ${avgFam !== null ? `${avgFam}/5` : 'Not assessed yet'}`,
        extraQuestion ? `Founder Specific Question: ${extraQuestion}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      parseAndValidate: (raw) => {
        const obj = extractJsonObject(raw)
        if (!obj || typeof obj.focusAngle !== 'string' || typeof obj.whyItMatters !== 'string') {
          return null
        }
        const prepChecklist = Array.isArray(obj.prepChecklist)
          ? obj.prepChecklist.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
          : []
        if (!prepChecklist.length || typeof obj.mentorQuestion !== 'string') return null
        return {
          focusAngle: obj.focusAngle.trim(),
          whyItMatters: obj.whyItMatters.trim(),
          prepChecklist,
          mentorQuestion: obj.mentorQuestion.trim(),
        }
      },
      fallback: () => ({
        focusAngle: `${week.consultingPillar} Blueprint tailored for ${founder.company} (${founder.stage} · ${founder.sector})`,
        whyItMatters: extraQuestion
          ? `Applying Week ${week.weekNumber} (${week.title}) directly to "${extraQuestion}" ensures your Wednesday assignment (${week.assignment.title}) generates workshop-ready buyer proof instead of generic theory.`
          : `For a ${founder.stage} ${founder.sector} venture, translating "${week.title}" into testable milestones on "${week.assignment.title}" prepares you for sharper feedback in Friday's ${week.workshop.title} workshop.`,
        prepChecklist: [
          `Review the core ${week.downloads[0]?.title ?? 'Program Guide'} (${week.weekNumber}DD) focusing on ${founder.sector} applicability`,
          `Complete the familiarity questionnaire${avgFam !== null ? ` (current score ${avgFam}/5)` : ''} to spot blind spots before Wednesday ${week.weekNumber}SA`,
          `Prepare a 3-bullet hypothesis for "${week.assignment.deliverables[0] ?? week.assignment.title}" to stress-test with ${week.workshop.facilitator}`,
        ],
        mentorQuestion: extraQuestion
          ? `Given ${founder.company}'s traction at ${founder.stage}, what is the fastest experiment to resolve: "${extraQuestion}" during Week ${week.weekNumber}?`
          : `Where do ${founder.sector} buyers push back hardest on our current "${week.consultingPillar}" assumptions, and what proof converts them fastest?`,
      }),
    })

    return NextResponse.json({
      mode: 'founder_week_brief',
      ...result,
    })
  } catch (err) {
    console.error('AI copilot error:', err)
    return NextResponse.json({ error: 'Unable to run AI Copilot right now.' }, { status: 500 })
  }
}
