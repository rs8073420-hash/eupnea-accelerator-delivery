import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { readDb } from './db'
import type { Participant } from './types'

export const SESSION_COOKIE_NAME = 'eupnea_accel_session'
const SESSION_SECRET =
  process.env.EUPNEA_SESSION_SECRET || 'eupnea-accelerator-london-2026-sovereign-key'

interface SessionPayload {
  participantId: string
  exp: number
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url')
}

export function createSessionToken(participantId: string): string {
  const payload: SessionPayload = {
    participantId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  }
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url')
  const sig = signPayload(payloadB64)
  return `${payloadB64}.${sig}`
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes('.')) return null
  const [payloadB64, sig] = token.split('.')
  if (!payloadB64 || !sig) return null
  const expected = signPayload(payloadB64)
  const sigBuf = Buffer.from(sig)
  const expBuf = Buffer.from(expected)
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as SessionPayload
    if (!parsed.participantId || parsed.exp < Date.now()) return null
    return parsed
  } catch {
    return null
  }
}

export async function getCurrentParticipant(): Promise<Participant | null> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE_NAME)?.value
  const payload = verifySessionToken(token)
  if (!payload) return null
  const db = readDb()
  return db.participants.find((p) => p.id === payload.participantId) ?? null
}
