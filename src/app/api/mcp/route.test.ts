import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { seenRequest, fetchKnowledge } = vi.hoisted(() => ({
  seenRequest: vi.fn(),
  fetchKnowledge: vi.fn(),
}))

// Keep the real transport: mocking its response would miss a stream left open.
vi.mock('mcp-handler', async (importOriginal) => {
  const actual = await importOriginal<typeof import('mcp-handler')>()
  return {
    ...actual,
    createMcpHandler: (...args: Parameters<typeof actual.createMcpHandler>) => {
      const handler = actual.createMcpHandler(...args)
      return (request: Request) => {
        seenRequest(request)
        return handler(request)
      }
    },
  }
})
vi.mock('@/lib/durable-rate-limit', () => ({
  checkDurableRateLimit: async () => ({ allowed: true, retryAfter: 0 }),
  durableRateLimitConfigured: () => true,
}))
vi.mock('@/lib/knowledge/sanity-client', () => ({
  knowledgeClient: () => ({ fetch: fetchKnowledge }),
}))

const { POST } = await import('./route')
let credential: string

function request(method: string, params: Record<string, unknown> = {}, signal?: AbortSignal) {
  return new Request('https://example.test/api/mcp', {
    method: 'POST',
    signal,
    headers: {
      authorization: `Bearer ${credential}`,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      'mcp-method': method,
      'mcp-protocol-version': '2026-07-28',
      ...(method === 'tools/call' ? { 'mcp-name': String(params.name) } : {}),
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      params: {
        ...params,
        _meta: {
          'io.modelcontextprotocol/protocolVersion': '2026-07-28',
          'io.modelcontextprotocol/clientCapabilities': {},
        },
      },
    }),
  })
}

// A never-ending SSE response must fail quickly, not hang the test runner.
async function finishedBody(response: Response): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const reader = response.body!.getReader()
  const consume = async () => {
    const decoder = new TextDecoder()
    let body = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) return body + decoder.decode()
      body += decoder.decode(value, { stream: true })
    }
  }
  try {
    return await Promise.race([
      consume(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('MCP response did not close')), 500)
      }),
    ])
  } finally {
    clearTimeout(timer)
    await reader.cancel()
  }
}

beforeEach(() => {
  credential = randomUUID()
  vi.stubEnv('KNOWLEDGE_EXTERNAL_WRITES_ENABLED', 'true')
  vi.stubEnv('KNOWLEDGE_INGEST_TOKEN', credential)
  seenRequest.mockClear()
  fetchKnowledge.mockReset().mockResolvedValue([])
  vi.spyOn(console, 'info').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('POST /api/mcp transport', () => {
  it('refuses unused subscriptions with a finite response', async () => {
    const response = await POST(request('subscriptions/listen', { notifications: {} }))
    const body = await finishedBody(response)
    expect(body).toContain('Subscription limit reached')
    expect(response.headers.get('content-type')).not.toContain('text/event-stream')
  })

  it('preserves client cancellation when rebuilding the bounded request', async () => {
    const controller = new AbortController()
    const response = await POST(request('tools/list', {}, controller.signal))
    await finishedBody(response)
    const forwarded = seenRequest.mock.calls[0][0] as Request
    expect(forwarded.signal.aborted).toBe(false)
    controller.abort()
    expect(forwarded.signal.aborted).toBe(true)
  })

  it('still lists all six knowledge tools', async () => {
    const response = await POST(request('tools/list'))
    const body = await finishedBody(response)
    expect(response.status).toBe(200)
    for (const name of [
      'capture_knowledge_item', 'capture_source', 'search_knowledge',
      'list_knowledge_inbox', 'get_knowledge_record', 'link_sources_to_item',
    ]) expect(body).toContain(name)
    expect(fetchKnowledge).not.toHaveBeenCalled()
  })

  it('still supports modern server discovery', async () => {
    const response = await POST(request('server/discover'))
    const body = await finishedBody(response)
    expect(response.status).toBe(200)
    expect(body).toContain('silicon-and-stone-knowledge')
    expect(console.info).toHaveBeenCalledWith('MCP request received', { method: 'server/discover' })
  })

  it('still completes legacy initialization and tool discovery', async () => {
    for (const [method, params] of [
      ['initialize', {
        protocolVersion: '2025-11-25', capabilities: {},
        clientInfo: { name: 'test-client', version: '1' },
      }],
      ['tools/list', {}],
    ] as const) {
      const response = await POST(new Request('https://example.test/api/mcp', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${credential}`,
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      }))
      const body = await finishedBody(response)
      expect(response.status).toBe(200)
      expect(body).not.toContain('"error"')
      expect(body).toContain(method === 'initialize'
        ? 'silicon-and-stone-knowledge' : 'capture_knowledge_item')
    }
  })

  it('still executes a read tool', async () => {
    const response = await POST(request('tools/call', {
      name: 'list_knowledge_inbox', arguments: {},
    }))
    expect(await finishedBody(response)).toContain('The knowledge inbox is empty.')
    expect(fetchKnowledge).toHaveBeenCalled()
  })

  it('logs only allowlisted methods and response-ready timing, never content or credentials', async () => {
    const response = await POST(request('tools/call', {
      name: 'search_knowledge', arguments: { query: 'private-search-text' },
    }))
    await finishedBody(response)
    expect(console.info).toHaveBeenCalledWith('MCP request received', { method: 'tools/call' })
    expect(console.info).toHaveBeenCalledWith('MCP response ready', {
      method: 'tools/call', responseReadyMs: expect.any(Number), status: 'success',
    })
    const logs = JSON.stringify(vi.mocked(console.info).mock.calls)
    expect(logs).not.toContain(credential)
    expect(logs).not.toContain('private-search-text')
    expect(logs).not.toContain('authorization')
  })

  it('does not log arbitrary caller-controlled method strings', async () => {
    await finishedBody(await POST(request('private-method-text')))
    expect(console.info).toHaveBeenCalledWith('MCP request received', { method: 'unknown' })
    expect(JSON.stringify(vi.mocked(console.info).mock.calls)).not.toContain('private-method-text')
  })

  it('continues to refuse unauthenticated requests before the MCP handler', async () => {
    const req = request('tools/list')
    req.headers.delete('authorization')
    const response = await POST(req)
    expect(response.status).toBe(401)
    expect(seenRequest).not.toHaveBeenCalled()
  })

  it('keeps the feature dark when disabled', async () => {
    vi.stubEnv('KNOWLEDGE_EXTERNAL_WRITES_ENABLED', 'false')
    expect((await POST(request('tools/list'))).status).toBe(404)
    expect(seenRequest).not.toHaveBeenCalled()
  })
})
