import { NextRequest, NextResponse } from 'next/server'
import { COMPLIANCE_CHECKER_V2 } from '@/lib/flags'
import { getClientIp } from '@/lib/rate-limit'
import { checkDurableRateLimit } from '@/lib/durable-rate-limit'
import { CHECKER_SESSION_COOKIE, CHECKER_SESSION_TTL_SECONDS } from '@/lib/checker-session-schema'
import { sanitiseSessionV2 } from '@/lib/compliance-v2/session-schema'
import {
  clearCheckerSessionV2,
  readCheckerSessionV2,
  writeCheckerSessionV2,
} from '@/lib/checker-session'

/**
 * Autosave for Compliance Checker v2: the 24-hour resume decided on
 * 4 October 2026 (spec §22.3). Same cookie, store and expiry as v1's
 * `/api/tools/compliance-checker/session`, under a separate key prefix.
 *
 * 404 unless the v2 flag is on, as the v2 report route is: a live endpoint
 * behind an unreleased feature is a way to reach it.
 */

const MAX_BODY_BYTES = 40_000

const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 })

function withSessionCookie(response: NextResponse, sessionId: string): NextResponse {
  response.cookies.set(CHECKER_SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: CHECKER_SESSION_TTL_SECONDS,
  })
  return response
}

export async function GET(request: NextRequest) {
  if (!COMPLIANCE_CHECKER_V2) return notFound()
  const existing = request.cookies.get(CHECKER_SESSION_COOKIE)?.value
  if (!existing) {
    return withSessionCookie(NextResponse.json({ session: null }), globalThis.crypto.randomUUID())
  }
  const session = await readCheckerSessionV2(existing)
  return withSessionCookie(NextResponse.json({ session }), existing)
}

export async function PUT(request: NextRequest) {
  if (!COMPLIANCE_CHECKER_V2) return notFound()
  const rateLimit = await checkDurableRateLimit('checkerSession', getClientIp(request))
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfter) } },
    )
  }

  const raw = await request.text()
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 })
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const sessionId = request.cookies.get(CHECKER_SESSION_COOKIE)?.value || globalThis.crypto.randomUUID()
  const saved = await writeCheckerSessionV2(sessionId, sanitiseSessionV2(parsed))
  return withSessionCookie(NextResponse.json({ saved }), sessionId)
}

export async function DELETE(request: NextRequest) {
  if (!COMPLIANCE_CHECKER_V2) return notFound()
  const sessionId = request.cookies.get(CHECKER_SESSION_COOKIE)?.value
  if (sessionId) await clearCheckerSessionV2(sessionId)
  return NextResponse.json({ cleared: true })
}
