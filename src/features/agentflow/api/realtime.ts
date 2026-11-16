import { useEffect, useMemo, useRef, useState } from 'react'
import { buildRealtimeWebSocketUrl, useRealtimeSocket } from '@/lib/realtime'
import type { RunEvent } from '../types'
import { AGENTFLOW_BASE, afKeys } from './keys'

interface UseRunEventsOptions {
  runIds: string[]
  onEvent?: (event: RunEvent) => void
  enabled?: boolean
}

export function useRunWebSocket({ runIds, onEvent, enabled = true }: UseRunEventsOptions) {
  const runIdsKey = runIds.join(',')
  const wsUrl = useMemo(() => {
    if (!runIdsKey) return ''
    return buildRealtimeWebSocketUrl(`/api${AGENTFLOW_BASE}/runs/events`, {
      run_ids: runIdsKey,
    })
  }, [runIdsKey])

  const { connected, lastMessage } = useRealtimeSocket<RunEvent>({
    url: wsUrl,
    connectionKey: wsUrl,
    enabled: enabled && runIdsKey.length > 0,
    heartbeat: false,
    invalidateQueryKeys: [afKeys.runs.all],
    onMessage: onEvent,
  })

  return { connected, lastEvent: lastMessage }
}

export function useRunSSE({ runIds, onEvent, enabled = true }: UseRunEventsOptions) {
  const [connected, setConnected] = useState(false)
  const [lastEvent, setLastEvent] = useState<RunEvent | null>(null)
  const esRef = useRef<EventSource | null>(null)
  const onEventRef = useRef(onEvent)
  onEventRef.current = onEvent

  const runIdsKey = runIds.join(',')

  useEffect(() => {
    if (!enabled || !runIdsKey) return

    const params = runIdsKey
      .split(',')
      .map((id) => `run_ids=${encodeURIComponent(id)}`)
      .join('&')
    const es = new EventSource(`/api${AGENTFLOW_BASE}/runs/events/stream?${params}`)

    es.onopen = () => {
      setConnected(true)
    }

    es.onmessage = (event) => {
      try {
        const runEvent: RunEvent = JSON.parse(event.data)
        setLastEvent(runEvent)
        onEventRef.current?.(runEvent)
      } catch {
        // Ignore keepalive comments
      }
    }

    es.onerror = () => {
      setConnected(false)
    }

    esRef.current = es

    return () => {
      es.close()
      esRef.current = null
    }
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
