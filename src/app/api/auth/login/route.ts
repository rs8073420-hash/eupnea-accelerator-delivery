import { NextResponse } from 'next/server'
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth'
import { readDb, sanitizeParticipant } from '@/lib/db'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; accessCode?: string }
    const email = (body.email ?? '').trim().toLowerCase()
    const accessCode = (body.accessCode ?? '').trim()

    if (!email || !accessCode) {
      return NextResponse.json(
        { error: 'Please enter both your participant email and access code.' },
        { status: 400 }
      )
    }

    const db = readDb()
    const participant = db.participants.find(
      (p) => p.email.toLowerCase() === email && p.accessCode === accessCode
    )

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
