import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

/**
 * /api/on-publish frees the public cache on every genuine delivery.
 *
 * The bug this guards (11 Nov 2026): an article published with no public page
 * open kept serving its old text indefinitely, because the only invalidation
 * was <SanityLive />, which needs a connected browser. These tests hold:
 *   - a correctly authenticated delivery revalidates, whatever else happens;
 *   - an unauthenticated one does nothing at all;
 *   - the route's loop safety still holds with revalidation added.
 */

const h = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
  fetch: vi.fn(),
  commits: [] as Array<{ id: string; set?: Record<string, unknown>; unset?: string[] }>,
  store: new Map<string, Record<string, unknown>>(),
}))

vi.mock('next/cache', () => ({
  revalidateTag: h.revalidateTag,
  revalidatePath: h.revalidatePath,
}))

vi.mock('@sanity/client', () => ({
  createClient: () => ({
    fetch: h.fetch,
    patch: (id: string) => {
      const op: { id: string; set?: Record<string, unknown>; unset?: string[] } = { id }
      const builder = {
        set(values: Record<string, unknown>) {
          op.set = values
          return builder
        },
        unset(keys: string[]) {
          op.unset = keys
          return builder
        },
        async commit() {
          h.commits.push(op)
          // Apply to the fake dataset, so a re-fire reads what was written.
          const doc = { ...(h.store.get(id) ?? {}) }
          Object.assign(doc, op.set ?? {})
          for (const key of op.unset ?? []) delete doc[key]
          h.store.set(id, doc)
          return doc
        },
      }
      return builder
    },
  }),
}))

vi.mock('@/sanity/env', () => ({ projectId: 'test', dataset: 'test', apiVersion: '2026-01-13' }))
vi.mock('@/lib/durable-rate-limit', () => ({
  checkDurableRateLimit: vi.fn(async () => ({ allowed: true })),
}))
vi.mock('@/lib/redis', () => ({ getRedis: () => null }))
vi.mock('@/lib/push/send', () => ({
  pushSendConfigured: () => false,
  sendToTopic: vi.fn(),
}))

const SECRET = 'webhook-test-secret'
const ORIGINAL_ENV = { ...process.env }

function delivery(payload: Record<string, unknown>, secret: string | null = SECRET): NextRequest {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (secret !== null) headers['x-sanity-webhook-secret'] = secret
  return new NextRequest('https://siliconandstone.com/api/on-publish', {
    method: 'POST',
    body: JSON.stringify(payload),
    headers,
  })
}

/** A clean, fully finished article: nothing for the audit or date stamp to write. */
const CLEAN_ID = 'article-clean'

beforeEach(() => {
  process.env.SANITY_WEBHOOK_SECRET = SECRET
  delete process.env.STANDFIRST_HOOK_URL
  delete process.env.STANDFIRST_HOOK_SECRET
  h.revalidateTag.mockReset()
  h.revalidatePath.mockReset()
  h.commits.length = 0
  h.store.clear()
  h.fetch.mockReset()
  h.fetch.mockImplementation(async (_query: string, params: { id: string }) => {
    const doc = h.store.get(params.id)
    return doc ? { _id: params.id, ...doc } : null
  })
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}')))
})

afterEach(() => {
  process.env = { ...ORIGINAL_ENV }
  vi.unstubAllGlobals()
})

async function post(request: NextRequest) {
  const { POST } = await import('./route')
  const response = await POST(request)
  return { status: response.status, body: await response.json() }
}

function revalidatedTags(): string[] {
  return h.revalidateTag.mock.calls.map((call) => call[0] as string)
}
function revalidatedPaths(): string[] {
  return h.revalidatePath.mock.calls.map((call) => call[0] as string)
}

describe('on-publish: cache revalidation on a genuine delivery', () => {
  it('revalidates the sanity tag and the article page for a valid publish', async () => {
    h.store.set('a1', { title: 'T', slug: { current: 'my-article' }, publishedAt: '2026-12-01T00:00:00Z' })
    const { status, body } = await post(
      delivery({ _id: 'a1', _type: 'article', slug: { current: 'my-article' } }),
    )

    expect(status).toBe(200)
    expect(revalidatedTags()).toContain('sanity')
    expect(revalidatedTags()).toContain('sector-reports')
    expect(revalidatedPaths()).toEqual(expect.arrayContaining(['/', '/intelligence', '/analysis/my-article']))
    expect(body.revalidated).toMatch(/sanity/)
  })

  it('revalidates the sanity tag even when the payload carries no slug', async () => {
    h.store.set('a1', { title: 'T', publishedAt: '2026-12-01T00:00:00Z' })
    await post(delivery({ _id: 'a1', _type: 'article' }))
    expect(revalidatedTags()).toContain('sanity')
  })

  it('revalidates on an unpublish/delete delivery (no _type), which skips every other job', async () => {
    const { status, body } = await post(delivery({ _id: 'a1' }))
    expect(status).toBe(200)
    expect(body.reason).toBe('deleted')
    expect(revalidatedTags()).toContain('sanity')
    expect(h.fetch).not.toHaveBeenCalled()
  })

  it('revalidates for a non-article type, should the webhook filter ever widen', async () => {
    const { body } = await post(delivery({ _id: 's1', _type: 'series', slug: { current: 'chips' } }))
    expect(body.reason).toBe('not an article')
    expect(revalidatedTags()).toContain('sanity')
    expect(revalidatedPaths()).toEqual(
      expect.arrayContaining(['/intelligence/series', '/intelligence/series/chips']),
    )
    expect(revalidatedPaths()).not.toContain('/analysis/chips')
  })

  it('revalidates even when the Sanity read fails (503 for redelivery)', async () => {
    h.fetch.mockRejectedValue(new Error('upstream down'))
    const { status } = await post(delivery({ _id: 'a1', _type: 'article' }))
    expect(status).toBe(503)
    expect(revalidatedTags()).toContain('sanity')
  })

  it('revalidates even when the article is not found', async () => {
    const { body } = await post(delivery({ _id: 'missing', _type: 'article' }))
    expect(body.reason).toBe('not found or not published')
    expect(revalidatedTags()).toContain('sanity')
  })

  it('a failing revalidation does not stop the other jobs', async () => {
    h.revalidateTag.mockImplementation(() => {
      throw new Error('cache unavailable')
    })
    h.store.set('a1', { title: 'T' }) // no publishedAt: job 1 must still stamp it
    const { status, body } = await post(delivery({ _id: 'a1', _type: 'article' }))
    expect(status).toBe(200)
    expect(body.revalidated).toBe('failed')
    expect(h.commits.some((c) => c.set && 'publishedAt' in c.set)).toBe(true)
  })

  it('does not revalidate for a draft', async () => {
    const { body } = await post(delivery({ _id: 'drafts.a1', _type: 'article' }))
    expect(body.reason).toBe('draft')
    expect(h.revalidateTag).not.toHaveBeenCalled()
    expect(h.revalidatePath).not.toHaveBeenCalled()
  })
})

describe('on-publish: authentication comes first', () => {
  it('does not revalidate, read or write for a wrong secret', async () => {
    const { status } = await post(delivery({ _id: 'a1', _type: 'article' }, 'wrong-secret-of-same-len'))
    expect(status).toBe(401)
    expect(h.revalidateTag).not.toHaveBeenCalled()
    expect(h.revalidatePath).not.toHaveBeenCalled()
    expect(h.fetch).not.toHaveBeenCalled()
    expect(h.commits).toHaveLength(0)
  })

  it('does not revalidate for a missing secret header', async () => {
    const { status } = await post(delivery({ _id: 'a1', _type: 'article' }, null))
    expect(status).toBe(401)
    expect(h.revalidateTag).not.toHaveBeenCalled()
  })

  it('does not revalidate when the server has no secret configured', async () => {
    delete process.env.SANITY_WEBHOOK_SECRET
    const { status } = await post(delivery({ _id: 'a1', _type: 'article' }))
    expect(status).toBe(401)
    expect(h.revalidateTag).not.toHaveBeenCalled()
  })
})

describe('on-publish: loop safety still holds', () => {
  it('revalidation itself writes nothing to Sanity', async () => {
    // Delete shape: the only job that runs is revalidation.
    await post(delivery({ _id: CLEAN_ID }))
    expect(h.revalidateTag).toHaveBeenCalled()
    expect(h.commits).toHaveLength(0)
  })

  it('the re-fire caused by the route’s own write-back writes nothing further', async () => {
    // An article published outside Studio: no date and (whatever the checks
    // say about it) possibly an audit to record. The first delivery may write.
    h.store.set('a2', { title: 'Unfinished', slug: { current: 'unfinished' } })
    await post(delivery({ _id: 'a2', _type: 'article' }))
    const writesAfterFirst = h.commits.length
    expect(writesAfterFirst).toBeGreaterThan(0)

    // Sanity re-fires the webhook for that write. The re-fire revalidates
    // again (harmless) but must not write again — otherwise it is a loop.
    h.revalidateTag.mockClear()
    await post(delivery({ _id: 'a2', _type: 'article' }))
    expect(h.commits).toHaveLength(writesAfterFirst)
    expect(h.revalidateTag).toHaveBeenCalledWith('sanity')

    // And a third, for good measure: still settled.
    await post(delivery({ _id: 'a2', _type: 'article' }))
    expect(h.commits).toHaveLength(writesAfterFirst)
  })
})
