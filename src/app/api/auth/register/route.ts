import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth'
import { readDb, sanitizeParticipant, updateDb } from '@/lib/db'

function generateAccessCode(prefix = 'EUP'): string {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `${prefix}-${token}`
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string
      email?: string
      company?: string
      sector?: string
      stage?: string
      accessCode?: string
      startDate?: string
    }

    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const company = String(body.company || '').trim()
    const sector = String(body.sector || 'Technology').trim()
    const stage = String(body.stage || 'Growth').trim()
    const customCode = String(body.accessCode || '').trim()
    const startDate =
      typeof body.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate.trim())
        ? body.startDate.trim()
        : '2026-11-30'

    if (!name || !email || !company) {
      return NextResponse.json(
        { error: 'Please enter your name, startup name, and email address.' },
        { status: 400 }
      )
    }

    if (!email.includes('@') || !email.includes('.')) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
    }

    const db = readDb()
    const exists = db.participants.some((p) => p.email.toLowerCase() === email)
    if (exists) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in with your access code.' },
        { status: 409 }
      )
    }

    const accessCode = customCode.length >= 4 ? customCode : generateAccessCode('EUP')
    const id = `founder-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`
    const now = new Date().toISOString()

    const newParticipant = {
      id,
      role: 'founder' as const,
      name,
      title: 'Founder',
      email,
      accessCode,
      company,
      sector,
      stage,
      cohort: 'Eupnea Accelerator Program',
      startDate,
      bio: '',
      leadAdvisor: 'Founder of Eupnea',
      termsAcceptedAt: null,
      termsDownloadedAt: null,
      orientationCompletedAt: null,
      createdAt: now,
    }

    updateDb((draft) => {
      draft.participants.push(newParticipant)
    })

    const token = createSessionToken(newParticipant.id)
    const response = NextResponse.json({
      ok: true,
      userId: newParticipant.id,
      email: newParticipant.email,
      accessCode: newParticipant.accessCode,
      participant: sanitizeParticipant(newParticipant),
    })

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    })

    return response
  } catch {
    return NextResponse.json({ error: 'Unable to create your participant access right now.' }, { status: 500 })
  }
}
