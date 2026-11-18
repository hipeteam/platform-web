import { useEffect, useMemo, useRef, useState } from 'react'
import { buildRealtimeWebSocketUrl, useRealtimeSocket } from '@/lib/realtime'
import { api, getAccessToken } from '@/services/api'
import type { RunEvent } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

export interface ResolveAgentFlowUrlOptions {
  apiBaseUrl?: string
  pageOrigin?: string
  isDevelopment?: boolean
}

export interface UseRunEventsOptions {
  runIds: string[]
  onEvent?: (event: RunEvent) => void
  enabled?: boolean
}

export interface ConnectAgentFlowStreamOptions {
  runIds: string[]
  onEvent?: (event: RunEvent) => void
  onConnectionChange?: (connected: boolean) => void
  urlOptions?: ResolveAgentFlowUrlOptions
  maxReconnectAttempts?: number
  baseReconnectDelayMs?: number
  fetchImpl?: typeof fetch
  eventSourceFactory?: (url: string, init?: EventSourceInit) => EventSource
}

interface TicketResponse {
  ticket?: string
  token?: string
}

export function resolveAgentFlowEndpointUrl(
  path: string,
  queryParams?: Record<string, string | undefined | null>,
  options?: ResolveAgentFlowUrlOptions,
): string {
  const pageOrigin =
    options?.pageOrigin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000')

  const isDev =
    options?.isDevelopment ??
    Boolean(typeof import.meta !== 'undefined' && import.meta.env?.DEV)

  const envApiUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_API_URL as string | undefined)
      : undefined

  const rawBaseUrl =
    options?.apiBaseUrl !== undefined
      ? options.apiBaseUrl
      : isDev
        ? '/api'
        : envApiUrl || String(api.defaults.baseURL || '/api')

  const resolvedBase = new URL(rawBaseUrl || '/api', pageOrigin)
  const cleanBasePath = resolvedBase.pathname.replace(/\/+$/, '')
  const apiRootPath = cleanBasePath.endsWith('/api')
    ? cleanBasePath
    : `${cleanBasePath}/api`
  const relativePath = path.startsWith('/api/')
    ? path.slice(4)
    : path.startsWith('/')
      ? path
      : `/${path}`

  resolvedBase.pathname = `${apiRootPath}${relativePath}`

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined && value !== null && value !== '') {
        resolvedBase.searchParams.set(key, value)
      }
    }
  }

  return resolvedBase.toString()
}

export function resolveAgentFlowSseUrl(
  runIds: string[],
  ticket?: string | null,
  options?: ResolveAgentFlowUrlOptions,
): string {
  return resolveAgentFlowEndpointUrl(
    `${AGENTFLOW_BASE}/runs/events/stream`,
    {
      run_ids: runIds.join(','),
      ticket: ticket || undefined,
    },
    options,
  )
}

export async function fetchAgentFlowEventTicket(
  signal?: AbortSignal,
): Promise<string | null> {
  const ticketPath = `${AGENTFLOW_BASE}/runs/events/ticket`
  try {
    const { data } = await api.post<TicketResponse>(
      ticketPath,
      {},
      { signal, withCredentials: true },
    )
    return data?.ticket || data?.token || null
  } catch (error: unknown) {
    if (signal?.aborted) return null
    const status = (error as { response?: { status?: number } }).response?.status
    if (status === 405) {
      try {
        const { data } = await api.get<TicketResponse>(ticketPath, {
          signal,
          withCredentials: true,
        })
        return data?.ticket || data?.token || null
      } catch {
        return null
      }
    }
    return null
  }
}

export function consumeSseBuffer(buffer: string): {
  events: RunEvent[]
  remainder: string
} {
  const blocks = buffer.split(/\r?\n\r?\n/)
  const remainder = blocks.pop() ?? ''
  const events: RunEvent[] = []

  for (const block of blocks) {
    if (!block.trim()) continue
    const dataLines: string[] = []
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith(':')) continue
      if (line.startsWith('data:')) {
        const payload = line.slice(5)
        dataLines.push(payload.startsWith(' ') ? payload.slice(1) : payload)
      }
    }
    if (dataLines.length === 0) continue
    const rawJson = dataLines.join('\n').trim()
    if (!rawJson || rawJson === '[DONE]') continue
    try {
      const parsed = JSON.parse(rawJson) as RunEvent
      if (parsed && typeof parsed === 'object') {
        events.push(parsed)
      }
    } catch {
      // Ignore non-JSON keepalive or malformed event payloads
    }
  }

  return { events, remainder }
}

export function connectAgentFlowRunStream({
  runIds,
  onEvent,
  onConnectionChange,
  urlOptions,
  maxReconnectAttempts = 6,
  baseReconnectDelayMs = 1_000,
  fetchImpl = globalThis.fetch,
  eventSourceFactory,
}: ConnectAgentFlowStreamOptions): () => void {
  let closed = false
  let attemptCount = 0
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let activeEs: EventSource | null = null
  let activeController: AbortController | null = null

  const createEventSource =
    eventSourceFactory ??
    (typeof EventSource !== 'undefined'
      ? (url: string, init?: EventSourceInit) => new EventSource(url, init)
      : undefined)

  const clearScheduledReconnect = () => {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
  }

  const scheduleReconnect = () => {
    if (closed || attemptCount >= maxReconnectAttempts) return
    clearScheduledReconnect()
    const delay = Math.min(30_000, baseReconnectDelayMs * 2 ** attemptCount)
    attemptCount += 1
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      void connectAttempt()
    }, delay)
  }

  const streamViaFetch = async (
    streamUrl: string,
    controller: AbortController,
  ) => {
    const token = getAccessToken()
    const headers: Record<string, string> = {
      Accept: 'text/event-stream',
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetchImpl(streamUrl, {
      method: 'GET',
      credentials: 'include',
      headers,
      signal: controller.signal,
    })

    if (!response.ok || !response.body) {
      throw new Error(`SSE stream failed (${response.status})`)
    }

    if (closed || controller.signal.aborted) return
    attemptCount = 0
    onConnectionChange?.(true)

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
      while (!closed && !controller.signal.aborted) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const { events, remainder } = consumeSseBuffer(buffer)
        buffer = remainder
        for (const runEvent of events) {
          onEvent?.(runEvent)
        }
      }
      buffer += decoder.decode()
      if (buffer.trim()) {
        const { events } = consumeSseBuffer(`${buffer}\n\n`)
        for (const runEvent of events) {
          onEvent?.(runEvent)
        }
      }
    } finally {
      try {
        await reader.cancel()
      } catch {
        // Ignore already-closed stream cancellation errors
      }
    }
  }

  const connectAttempt = async () => {
    if (closed) return

    activeController?.abort()
    const controller = new AbortController()
    activeController = controller

    const ticket = await fetchAgentFlowEventTicket(controller.signal)
    if (closed || controller.signal.aborted) return

    const streamUrl = resolveAgentFlowSseUrl(runIds, ticket, urlOptions)

    // Use EventSource only when authenticated by short-lived ticket so custom Authorization is not lost.
    if (ticket && createEventSource) {
      const es = createEventSource(streamUrl, { withCredentials: true })
      activeEs = es

      es.onopen = () => {
        if (closed) {
          es.close()
          return
        }
        attemptCount = 0
        onConnectionChange?.(true)
      }

      es.onmessage = (event) => {
        if (closed) return
        try {
          const runEvent: RunEvent = JSON.parse(event.data)
          onEvent?.(runEvent)
        } catch {
          // Ignore keepalive comments
        }
      }

      es.onerror = () => {
        es.close()
        if (activeEs === es) activeEs = null
        if (!closed) {
          onConnectionChange?.(false)
          scheduleReconnect()
        }
      }
      return
    }

    if (typeof fetchImpl !== 'function') {
      onConnectionChange?.(false)
      return
    }

    try {
      await streamViaFetch(streamUrl, controller)
      if (!closed && !controller.signal.aborted) {
        onConnectionChange?.(false)
        scheduleReconnect()
      }
    } catch {
      if (!closed && !controller.signal.aborted) {
        onConnectionChange?.(false)
        scheduleReconnect()
      }
    }
  }

  void connectAttempt()

  return () => {
    closed = true
    clearScheduledReconnect()
    activeController?.abort()
    activeController = null
    if (activeEs) {
      activeEs.close()
      activeEs = null
    }
    onConnectionChange?.(false)
  }
}

export function useRunWebSocket({ runIds, onEvent, enabled = true }: UseRunEventsOptions) {
  const runIdsKey = runIds.join(',')
  const [ticketState, setTicketState] = useState<{
    key: string
    ticket: string | null
    ready: boolean
  }>({ key: '', ticket: null, ready: false })

  useEffect(() => {
    if (!enabled || !runIdsKey) {
      setTicketState({ key: runIdsKey, ticket: null, ready: false })
      return
    }

    const controller = new AbortController()
    setTicketState({ key: runIdsKey, ticket: null, ready: false })

    void fetchAgentFlowEventTicket(controller.signal).then((ticket) => {
      if (controller.signal.aborted) return
      setTicketState({ key: runIdsKey, ticket, ready: true })
    })

    return () => {
      controller.abort()
    }
  }, [enabled, runIdsKey])

  const ticketReady = enabled && Boolean(runIdsKey) && ticketState.ready && ticketState.key === runIdsKey
  const ticket = ticketReady ? ticketState.ticket : null

  const wsUrl = useMemo(() => {
    if (!runIdsKey || !ticketReady) return ''
    return buildRealtimeWebSocketUrl(`/api${AGENTFLOW_BASE}/runs/events`, {
      run_ids: runIdsKey,
      ...(ticket ? { ticket } : {}),
    }, {
      apiBaseUrl: import.meta.env.VITE_API_URL,
      pageOrigin: typeof window !== 'undefined' ? window.location.origin : undefined,
      isDevelopment: import.meta.env.DEV,
    })
  }, [runIdsKey, ticket, ticketReady])

  const { connected, lastMessage } = useRealtimeSocket<RunEvent>({
    url: wsUrl,
    connectionKey: wsUrl,
    enabled: enabled && ticketReady && Boolean(wsUrl),
    heartbeat: false,
    invalidateQueryKeys: [afKeys.runs.all],
    onMessage: onEvent,
  })

  return { connected, lastEvent: lastMessage }
}

export function useRunSSE({ runIds, onEvent, enabled = true }: UseRunEventsOptions) {
  const [connected, setConnected] = useState(false)
  const [lastEvent, setLastEvent] = useState<RunEvent | null>(null)
  const onEventRef = useRef(onEvent)
  onEventRef.current = onEvent

  const runIdsKey = runIds.join(',')

  useEffect(() => {
    if (!enabled || !runIdsKey) {
      setConnected(false)
      return
    }

    const ids = runIdsKey.split(',').filter(Boolean)
    const cleanup = connectAgentFlowRunStream({
      runIds: ids,
      onConnectionChange: setConnected,
      onEvent: (runEvent) => {
        setLastEvent(runEvent)
        onEventRef.current?.(runEvent)
      },
      urlOptions: {
        apiBaseUrl: import.meta.env.VITE_API_URL,
        pageOrigin: typeof window !== 'undefined' ? window.location.origin : undefined,
        isDevelopment: import.meta.env.DEV,
      },
    })

    return cleanup
  }, [enabled, runIdsKey])

  return { connected, lastEvent }
}

export function useRunRealtime({
  runIds,
  onEvent,
  enabled = true,
  preferWebSocket = true,
}: UseRunEventsOptions & { preferWebSocket?: boolean }) {
  const ws = useRunWebSocket({ runIds, onEvent, enabled: enabled && preferWebSocket })
  const sse = useRunSSE({ runIds, onEvent, enabled: enabled && !preferWebSocket })

  return {
    connected: ws.connected || sse.connected,
    lastEvent: ws.lastEvent || sse.lastEvent,
  }
}
