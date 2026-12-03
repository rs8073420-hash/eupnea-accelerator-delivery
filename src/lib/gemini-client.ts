import fs from 'fs'
import path from 'path'

export const LOCKED_GEMINI_MODEL = 'gemini-4-hydrogen'

function resolveGeminiApiKey(): string {
  const fromEnv = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  if (fromEnv && fromEnv.trim().length > 10 && !fromEnv.toLowerCase().includes('your_')) {
    return fromEnv.trim()
  }

  const candidatePaths = [
    path.resolve(process.cwd(), '.env.local'),
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '..', '.env'),
  ]

  for (const filePath of candidatePaths) {
    try {
      if (!fs.existsSync(filePath)) continue
      const content = fs.readFileSync(filePath, 'utf-8')
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim()
        if (!line || line.startsWith('#') || !line.includes('=')) continue
        const eqIdx = line.indexOf('=')
        const key = line.slice(0, eqIdx).trim()
        const val = line
          .slice(eqIdx + 1)
          .trim()
          .replace(/^["']|["']$/g, '')
        if (
          (key === 'GEMINI_API_KEY' || key === 'GOOGLE_API_KEY') &&
          val.length > 10 &&
          !val.toLowerCase().includes('your_')
        ) {
          return val
        }
      }
    } catch {
      // Ignore unreadable env files cleanly
    }
  }
  return ''
}

export function isGeminiConfigured(): boolean {
  return Boolean(resolveGeminiApiKey())
}

interface InteractionsResponse {
  id?: string
  output_text?: string
  outputs?: Array<{
    type?: string
    text?: string
    content?: Array<{ text?: string }>
  }>
}

function extractInteractionText(data: InteractionsResponse): string {
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim()
  }
  if (Array.isArray(data.outputs)) {
    const parts: string[] = []
    for (const item of data.outputs) {
      if (typeof item.text === 'string' && item.text.trim()) {
        parts.push(item.text.trim())
      } else if (Array.isArray(item.content)) {
        for (const c of item.content) {
          if (typeof c.text === 'string' && c.text.trim()) {
            parts.push(c.text.trim())
          }
        }
      }
    }
    return parts.join('\n').trim()
  }
  return ''
}

export interface HydrogenCallResult<T> {
  data: T
  source: 'gemini-4-hydrogen' | 'eupnea-fallback'
  model: string
  interactionId?: string
  notice?: string
}

export async function callHydrogenStructured<T>(params: {
  systemInstruction: string
  prompt: string
  parseAndValidate: (rawText: string) => T | null
  fallback: () => T
  timeoutMs?: number
}): Promise<HydrogenCallResult<T>> {
  const apiKey = resolveGeminiApiKey()
  if (!apiKey) {
    return {
      data: params.fallback(),
      source: 'eupnea-fallback',
      model: LOCKED_GEMINI_MODEL,
      notice: 'GEMINI_API_KEY not found in environment; used deterministic Eupnea template.',
    }
  }

  const maxAttempts = 2
  let lastNotice = ''

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 12000)

    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          model: LOCKED_GEMINI_MODEL,
          system_instruction: params.systemInstruction,
          input: params.prompt,
          generation_config: {
            thinking_level: 'low',
          },
        }),
        signal: controller.signal,
      })

      clearTimeout(timer)

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '')
        lastNotice = `gemini-4-hydrogen HTTP ${res.status}${errTxt.includes('high demand') ? ' (transient high demand)' : ''}`
        if (res.status >= 500 && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 600))
          continue
        }
        break
      }

      const json = (await res.json()) as InteractionsResponse
      const text = extractInteractionText(json)
      const parsed = params.parseAndValidate(text)
      if (parsed) {
        return {
          data: parsed,
          source: 'gemini-4-hydrogen',
          model: LOCKED_GEMINI_MODEL,
          interactionId: json.id,
        }
      }
      lastNotice = 'Model returned unstructured response; applied structured Eupnea fallback.'
      break
    } catch (err) {
      clearTimeout(timer)
      lastNotice = err instanceof Error ? err.message : 'Request timed out'
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 400))
        continue
      }
    }
  }

  return {
    data: params.fallback(),
    source: 'eupnea-fallback',
    model: LOCKED_GEMINI_MODEL,
    notice: lastNotice || 'Used structured Eupnea consulting fallback.',
  }
}

export function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
  const firstBrace = cleaned.indexOf('{')
  const lastBrace = cleaned.lastIndexOf('}')
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) return null
  try {
    return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>
  } catch {
    return null
  }
}
