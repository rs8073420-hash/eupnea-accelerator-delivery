import path from 'node:path'
import { NextResponse } from 'next/server'

/**
 * Safely parses a JSON request body, guaranteeing a plain non-array object or a 400 error response.
 */
export async function parseJsonObject(
  request: Request
): Promise<
  { ok: true; data: Record<string, unknown> } | { ok: false; response: NextResponse }
> {
  let rawText = ''
  try {
    rawText = await request.text()
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unable to read request body.' }, { status: 400 }),
    }
  }
  if (!rawText.trim()) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'JSON request body is required.' }, { status: 400 }),
    }
  }
  try {
    const parsed: unknown = JSON.parse(rawText)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Request body must be a JSON object.' },
          { status: 400 }
        ),
      }
    }
    return { ok: true, data: parsed as Record<string, unknown> }
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Malformed JSON request body.' }, { status: 400 }),
    }
  }
}

/**
 * Validates strict ISO YYYY-MM-DD calendar date strings (rejects non-strings and impossible dates like Feb 31).
 */
export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false
  const dt = new Date(`${trimmed}T00:00:00Z`)
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === trimmed
}

export function isMondayIsoDate(value: unknown): boolean {
  if (!isValidIsoDate(value)) return false
  const dt = new Date(`${value.trim()}T12:00:00Z`)
  return dt.getUTCDay() === 1
}

/**
 * Parses an integer bounded within [min, max], rejecting strings, booleans, floats, and NaN.
 */
export function parseBoundedInt(
  value: unknown,
  min: number,
  max: number,
  fallback?: number
): number | null {
  if (value === undefined || value === null) {
    return fallback !== undefined ? fallback : null
  }
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return null
  }
  if (value < min || value > max) return null
  return value
}

/**
 * Neutralizes spreadsheet formula triggers (=, +, @, -, tab, CR) and applies RFC 4180 CSV quoting.
 */
export function safeCsvCell(value: unknown): string {
  let text = value === undefined || value === null ? '' : String(value)
  if (text.length > 0) {
    const first = text[0]
    const isNumericNeg = first === '-' && /^-\d+(\.\d+)?$/.test(text.trim())
    if (
      first === '=' ||
      first === '+' ||
      first === '@' ||
      first === '\t' ||
      first === '\r' ||
      (first === '-' && !isNumericNeg)
    ) {
      text = `'${text}`
    }
  }
  return `"${text.replace(/"/g, '""')}"`
}

/**
 * Sanitizes filenames used in Content-Disposition headers to prevent quote breakout or CRLF injection.
 */
export function safeHeaderFilename(rawName: string, fallback = 'download.bin'): string {
  const base = path.basename(String(rawName || '')).replace(/[\r\n"\\;]/g, '_')
  const cleaned = base.trim()
  return cleaned || fallback
}
