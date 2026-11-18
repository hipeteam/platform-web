import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, clearAccessToken, setAccessToken } from '@/services/api'
import {
  connectAgentFlowRunStream,
  consumeSseBuffer,
  fetchAgentFlowEventTicket,
  resolveAgentFlowEndpointUrl,
  resolveAgentFlowSseUrl,
} from './realtime'

function makeReadableSseStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  let index = 0
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index < chunks.length) {
        controller.enqueue(encoder.encode(chunks[index]))
        index += 1
      } else {
        controller.close()
      }
    },
  })
}

async function flushMicrotasks(ticks = 6): Promise<void> {
  for (let i = 0; i < ticks; i += 1) {
    await Promise.resolve()
  }
}

describe('AgentFlow SSE realtime URL & lifecycle', () => {
  beforeEach(() => {
    clearAccessToken()
  })

  afterEach(() => {
    clearAccessToken()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('resolves SSE URL against pageOrigin in dev and VITE_API_URL in production', () => {
    const devUrl = resolveAgentFlowSseUrl(['run-1', 'run-2'], 'tkt-dev', {
      isDevelopment: true,
      pageOrigin: 'http://localhost:3000',
      apiBaseUrl: '/api',
    })
    expect(devUrl).toBe(
      'http://localhost:3000/api/admin/agentflow/runs/events/stream?run_ids=run-1%2Crun-2&ticket=tkt-dev',
    )

    const prodWithApi = resolveAgentFlowSseUrl(['run-1'], 'tkt-prod', {
      isDevelopment: false,
      pageOrigin: 'https://devnexus.vercel.app',
      apiBaseUrl: 'https://api.devnexus.example.com/api',
    })
    expect(prodWithApi).toBe(
      'https://api.devnexus.example.com/api/admin/agentflow/runs/events/stream?run_ids=run-1&ticket=tkt-prod',
    )

    const prodRootOrigin = resolveAgentFlowEndpointUrl(
      '/api/admin/agentflow/runs/events/stream',
      { run_ids: 'run-9' },
      {
        isDevelopment: false,
        pageOrigin: 'https://devnexus.vercel.app',
        apiBaseUrl: 'https://api.devnexus.example.com/',
      },
    )
    expect(prodRootOrigin).toBe(
      'https://api.devnexus.example.com/api/admin/agentflow/runs/events/stream?run_ids=run-9',
    )
  })

  it('fetches short-lived event ticket, handles 405 GET fallback, and degrades cleanly on 404', async () => {
    const postSpy = vi
      .spyOn(api, 'post')
      .mockResolvedValueOnce({ data: { ticket: 'short-ticket-123' } })
      .mockRejectedValueOnce({ response: { status: 405 } })
      .mockRejectedValueOnce({ response: { status: 404 } })

    const getSpy = vi
      .spyOn(api, 'get')
      .mockResolvedValueOnce({ data: { token: 'get-fallback-ticket' } })

    const ac = new AbortController()
    expect(await fetchAgentFlowEventTicket(ac.signal)).toBe('short-ticket-123')
    expect(postSpy).toHaveBeenCalledWith(
      '/admin/agentflow/runs/events/ticket',
      {},
      { signal: ac.signal, withCredentials: true },
    )

    expect(await fetchAgentFlowEventTicket(ac.signal)).toBe('get-fallback-ticket')
    expect(getSpy).toHaveBeenCalledWith('/admin/agentflow/runs/events/ticket', {
      signal: ac.signal,
      withCredentials: true,
    })

    expect(await fetchAgentFlowEventTicket(ac.signal)).toBeNull()
  })

  it('parses split SSE chunks while ignoring keepalive comments and [DONE]', () => {
    const first = consumeSseBuffer(
      ': keepalive\n\ndata: {"type":"step.started","run_id":"r1"}\n\ndata: {"type":"step',
    )
    expect(first.events).toHaveLength(1)
    expect(first.events[0].run_id).toBe('r1')

    const second = consumeSseBuffer(`${first.remainder}.done","run_id":"r1"}\n\ndata: [DONE]\n\n`)
    expect(second.events).toHaveLength(1)
    expect(second.events[0].type).toBe('step.done')
    expect(second.remainder).toBe('')
  })

  it('connects via ticketed EventSource, emits events, reconnects on error, and cleans up timers cleanly', async () => {
    vi.useFakeTimers()
    vi.spyOn(api, 'post')
      .mockResolvedValueOnce({ data: { ticket: 'ticket-1' } })
      .mockResolvedValueOnce({ data: { ticket: 'ticket-2' } })

    const createdSources: Array<{
      url: string
      init?: EventSourceInit
      close: ReturnType<typeof vi.fn>
      onopen: ((ev: Event) => void) | null
      onmessage: ((ev: MessageEvent<string>) => void) | null
      onerror: ((ev: Event) => void) | null
    }> = []

    const events: string[] = []
    const states: boolean[] = []

    const stop = connectAgentFlowRunStream({
      runIds: ['run-42'],
      urlOptions: {
        isDevelopment: false,
        pageOrigin: 'https://app.vercel.app',
        apiBaseUrl: 'https://backend.onrender.com/api',
      },
      baseReconnectDelayMs: 500,
      onEvent: (ev) => events.push(ev.type),
      onConnectionChange: (c) => states.push(c),
      eventSourceFactory: (url, init) => {
        const mockEs = {
          url,
          init,
          close: vi.fn(),
          onopen: null,
          onmessage: null,
          onerror: null,
        }
        createdSources.push(mockEs)
        return mockEs as unknown as EventSource
      },
    })

    await flushMicrotasks()
    expect(createdSources).toHaveLength(1)
    expect(createdSources[0].url).toBe(
      'https://backend.onrender.com/api/admin/agentflow/runs/events/stream?run_ids=run-42&ticket=ticket-1',
    )
    expect(createdSources[0].init).toEqual({ withCredentials: true })

    createdSources[0].onopen?.({} as Event)
    createdSources[0].onmessage?.({
      data: JSON.stringify({ type: 'run.started', run_id: 'run-42', timestamp: '2026-01-01T00:00:00Z', data: {} }),
    } as MessageEvent<string>)
    expect(events).toEqual(['run.started'])
    expect(states).toContain(true)

    // Trigger error -> closes socket and schedules reconnect
    createdSources[0].onerror?.({} as Event)
    expect(createdSources[0].close).toHaveBeenCalledTimes(1)
    expect(states[states.length - 1]).toBe(false)

    await vi.advanceTimersByTimeAsync(500)
    await flushMicrotasks()
    expect(createdSources).toHaveLength(2)
    expect(createdSources[1].url).toContain('ticket=ticket-2')

    // Cleanup closes active EventSource and prevents any pending reconnect
    createdSources[1].onerror?.({} as Event)
    stop()
    expect(createdSources[1].close).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(5_000)
    await flushMicrotasks()
    expect(createdSources).toHaveLength(2)
  })

  it('falls back to credentialed fetch stream with Authorization header and cancels cleanly on unmount', async () => {
    setAccessToken('bearer-platform-jwt')
    vi.spyOn(api, 'post').mockRejectedValue({ response: { status: 404 } })

    let capturedSignal: AbortSignal | undefined
    const fetchSpy = vi.fn<typeof fetch>(async (_input, init) => {
      capturedSignal = init?.signal ?? undefined
      return new Response(
        makeReadableSseStream([
          ': heartbeat\n\ndata: {"type":"run.status_changed","run_id":"r-99",',
          '"timestamp":"2026-01-01T00:00:00Z","data":{"pct":50}}\n\n',
        ]),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      )
    })

    const receivedTypes: string[] = []
    const stop = connectAgentFlowRunStream({
      runIds: ['r-99'],
      maxReconnectAttempts: 0,
      urlOptions: {
        isDevelopment: false,
        pageOrigin: 'https://app.vercel.app',
        apiBaseUrl: 'https://backend.onrender.com/api',
      },
      fetchImpl: fetchSpy,
      onEvent: (ev) => receivedTypes.push(ev.type),
    })

    await flushMicrotasks(12)

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [requestUrl, requestInit] = fetchSpy.mock.calls[0]
    expect(requestUrl).toBe(
      'https://backend.onrender.com/api/admin/agentflow/runs/events/stream?run_ids=r-99',
    )
    expect(requestInit?.credentials).toBe('include')
    expect(requestInit?.headers).toEqual({
      Accept: 'text/event-stream',
      Authorization: 'Bearer bearer-platform-jwt',
    })
    expect(receivedTypes).toEqual(['run.status_changed'])

    stop()
    expect(capturedSignal?.aborted).toBe(true)
  })
})
