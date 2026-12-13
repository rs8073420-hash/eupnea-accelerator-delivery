import { NextResponse } from 'next/server'
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth'
import { readDb, sanitizeParticipant } from '@/lib/db'
import { PROGRAM_MANAGER_CONTACT } from '@/lib/onboarding-spec'
import { parseJsonObject } from '@/lib/request-safety'

export async function POST(request: Request) {
  try {
    const parsed = await parseJsonObject(request)
    if (!parsed.ok) return parsed.response
    const body = parsed.data

    if (typeof body.email !== 'string' || typeof body.accessCode !== 'string') {
      return NextResponse.json(
        { error: 'Please enter both your participant email and access code.' },
        { status: 400 }
      )
    }

    const email = body.email.trim().toLowerCase()
    const accessCode = body.accessCode.trim()

    if (!email || !accessCode) {
      return NextResponse.json(
        { error: 'Please enter both your participant email and access code.' },
        { status: 400 }
      )
    }

    const db = readDb()
    const canonicalManagerEmail = PROGRAM_MANAGER_CONTACT.email.toLowerCase()
    const legacyManagerEmail = PROGRAM_MANAGER_CONTACT.legacyEmailAlias.toLowerCase()
    const participant = db.participants.find((p) => {
      if (p.accessCode !== accessCode) return false
      const pEmail = p.email.toLowerCase()
      if (pEmail === email) return true
      // Keep legacy admin alias working seamlessly after contact email update
      if (
        p.id === PROGRAM_MANAGER_CONTACT.id &&
        (email === legacyManagerEmail || email === canonicalManagerEmail)
      ) {
        return true
      }
      return false
    })

    if (!participant) {
      return NextResponse.json(
        {
          error:
            'Invalid email or participant access code. Please check your welcome pack or message our Delivery Team.',
        },
        { status: 401 }
      )
    }

    const token = createSessionToken(participant.id)
    const response = NextResponse.json({
      participant: sanitizeParticipant(participant),
    })

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    })

    return response
  } catch {
    return NextResponse.json({ error: 'Unable to sign in right now.' }, { status: 500 })
  }
}
