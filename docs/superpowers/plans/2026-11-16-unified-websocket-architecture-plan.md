# Kế Hoạch Chi Tiết: Kiến Trúc Unified WebSocket & Realtime Engine (`src/lib/realtime/`)

> **Ngày lập:** 2026-11-16  
> **Phạm vi:** Frontend Realtime Infrastructure (`devnexus-frontend`)  
> **Mục tiêu:** Thiết kế lại tầng WebSocket & Realtime đồng nhất, có độ tin cậy cao dựa trên các mẫu kiến trúc công nghiệp (Phoenix Channels, Colyseus, LiveKit/Ably, PartyKit, AWS Exponential Backoff, Supabase Realtime, TanStack Query Event Stream), thay thế các triển khai `new WebSocket(...)` rời rạc hiện có mà **không cài thêm bất kỳ thư viện npm mới nào**.

---

## 1. Phân Tích Hiện Trạng & Các Vấn Đề Cần Giải Quyết

Qua rà soát codebase hiện tại, hệ thống đang có **5 điểm khởi tạo `new WebSocket(...)` độc lập** với nhiều hạn chế về độ ổn định, bảo trì và trải nghiệm mạng kém:

1. **`src/features/agentflow/api.ts` (`useRunWebSocket` & `useRunRealtime`)**
   - Tự ghép URL bằng `${window.location.host}/api...`, không đi qua resolver hỗ trợ `VITE_API_URL`, dẫn đến lỗi khi deploy tách domain frontend/backend.
   - Rò rỉ timer khi component unmount: `ws.close()` trong `useEffect` cleanup kích hoạt `ws.onclose` bất đồng bộ và đặt `setTimeout(connect, 3000)` cho component đã bị hủy.
   - Reconnect cố định `3000ms` (không có Exponential Backoff + Jitter), dễ gây hiện tượng **Thundering Herd** khi backend restart.
   - Chưa đồng bộ cache TanStack Query tự động khi nhận sự kiện.

2. **`src/features/anima-arena/useAnimaRealtime.ts` & `src/features/anima-arena/components/SlitherArena.tsx`**
   - Logic quản lý socket, `BroadcastChannel`, heartbeat (`15s`/`25s`), reconnect và state nghiệp vụ bị trộn lẫn trong file dài `1,300–2,900` dòng.
   - Khi socket đang ở trạng thái `CONNECTING`, caller phải gắn thủ công `addEventListener("open", ..., { once: true })` thay vì có hàng đợi gửi tin nhắn đáng tin cậy (**Outbound Reliable Buffer**).
   - `SlitherArena.tsx` tự cài đặt lại logic chuyển đổi `VITE_API_URL` sang `ws:`/`wss:` thay vì dùng chung URL resolver chuẩn hóa.

3. **`src/features/faction-survival/services/faction-survival-client.ts`**
   - Đã có hai cơ chế tốt là kiểm tra `sequenceNumber` (phát hiện mất gói để xin lại snapshot) và throttle input `30Hz`, nhưng đang bị đóng cứng bên trong class riêng, chưa tách thành primitive tái sử dụng.

4. **`src/features/happy-club/services/happyClubRealtimeClient.ts`**
   - Phải import chéo `resolveRealtimeWebSocketUrl` từ `@/features/anima-arena/services/realtimeWebSocketUrl`, làm tăng coupling giữa các feature độc lập.

5. **Thiếu các cơ chế chống lỗi mạng thực tế trên toàn hệ thống**
   - Thiếu phát hiện kết nối "Zombie" (Half-Open TCP Drop khi mất mạng đột ngột nhưng trình duyệt chưa bắn `onclose`).
   - Thiếu đo lường độ trễ RTT (Round-Trip Time) hai chiều qua `PING`/`PONG`.
   - Thiếu kích hoạt reconnect tức thì khi trình duyệt chuyển sang `online` hoặc người dùng mở lại tab (`visibilitychange`).
   - Thiếu kiểm soát backpressure (`ws.bufferedAmount`) khi gửi dữ liệu tần suất cao (game loop).

---

## 2. Tham Chiếu Kiến Trúc Từ Các Hệ Thống Realtime Tương Tự

| Hệ thống tham chiếu | Mẫu thiết kế học hỏi (Design Pattern) | Áp dụng vào `src/lib/realtime/` |
|---|---|---|
| **Phoenix Channels / PartyKit** | Finite State Machine + Outbound Push Buffer | `RealtimeSocketEngine` quản lý vòng đời qua các trạng thái tường minh (`IDLE`, `CONNECTING`, `AUTHENTICATING`, `CONNECTED`, `RECONNECTING`, `DISCONNECTED`, `ERROR`) kết hợp `OutboundMessageBuffer` tự động giữ gói tin quan trọng khi chưa sẵn sàng và xả (drain) ngay khi xác thực xong. |
| **AWS Architecture / Socket.IO** | Exponential Backoff + Jitter + Network/Visibility Awareness | `computeReconnectDelay` tính độ trễ tăng theo hàm mũ kèm nhiễu ngẫu nhiên (`jitter`) tránh dồn tải vào server; đồng thời tự hủy timer chờ và kết nối lại ngay khi nhận sự kiện `window.online` hoặc `document.visibilityState === 'visible'`. |
| **Colyseus / Valve Source Netcode** | Monotonic Sequence Tracking + Gap Recovery + Tick Coalescing | `SequenceTracker` kiểm soát thứ tự gói tin đơn điệu, bỏ qua gói trùng/cũ, phát hiện nhảy cóc (`sequence gap`) để kích hoạt resync snapshot; `ThrottleCoalescer` giới hạn tần suất gửi 30Hz/60Hz và kiểm tra `bufferedAmount` chống nghẽn. |
| **LiveKit / Ably** | Bidirectional Heartbeat + Zombie Detection + EWMA RTT | Theo dõi dấu thời gian nhận gói tin cuối (`lastInboundAt`), tính `rttMs` mượt theo trung bình trượt hàm mũ (EWMA) từ `PONG`, và chủ động đóng socket "treo" nếu vượt quá `intervalMs + timeoutMs`. |
| **Supabase Realtime** | Multi-Tab `BroadcastChannel` Bus | `CrossTabChannel` chuẩn hóa kênh giao tiếp đa tab trên cùng trình duyệt, tự động gắn `senderSessionId` để lọc vòng lặp chính mình và an toàn trên môi trường không hỗ trợ `BroadcastChannel`. |
| **TanStack Query v5 Realtime** | Event-Driven Cache Invalidation | `useRealtimeSocket` tích hợp `queryClient.invalidateQueries` khi nhận sự kiện từ server, giảm polling dư thừa. |

---

## 3. Sơ Đồ Kiến Trúc & Vòng Đời Kết Nối

### 3.1. Kiến trúc phân tầng (`src/lib/realtime/`)

```mermaid
flowchart TB
    UI["React Hooks / Components<br/>(useRealtimeSocket, AgentFlow, Game Arenas)"]
    TQ["TanStack Query Cache<br/>(invalidateQueries on event)"]
    Engine["RealtimeSocketEngine<br/>(State Machine, Heartbeat/RTT, Reconnect, Backpressure)"]
    URL["url-resolver.ts<br/>(resolveRealtimeWebSocketUrl, buildRealtimeWebSocketUrl)"]
    Backoff["backoff.ts<br/>(Exponential Backoff + Jitter)"]
    Buffer["message-buffer.ts<br/>(OutboundMessageBuffer + ThrottleCoalescer)"]
    Seq["sequence-tracker.ts<br/>(SequenceTracker: Snapshot & Gap Detection)"]
    Tab["cross-tab-channel.ts<br/>(CrossTabChannel: BroadcastChannel Bus)"]
    WS["Browser Native WebSocket API"]

    UI --> Engine
    UI --> TQ
    UI --> Tab
    Engine --> URL
    Engine --> Backoff
    Engine --> Buffer
    Engine --> WS
    UI -.-> Seq
```

### 3.2. Máy trạng thái kết nối (`RealtimeConnectionState`)

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> CONNECTING: connect()
    CONNECTING --> CONNECTED: onopen (requireAuthAck=false)
    CONNECTING --> AUTHENTICATING: onopen (requireAuthAck=true)
    AUTHENTICATING --> CONNECTED: markAuthenticated()
    CONNECTING --> RECONNECTING: onclose / onerror (recoverable)
    AUTHENTICATING --> RECONNECTING: onclose (recoverable)
    CONNECTED --> RECONNECTING: onclose / zombie timeout
    RECONNECTING --> CONNECTING: backoff timer / online / visibilitychange
    RECONNECTING --> ERROR: maxAttempts exceeded
    CONNECTING --> DISCONNECTED: disconnect()
    AUTHENTICATING --> DISCONNECTED: disconnect()
    CONNECTED --> DISCONNECTED: disconnect()
    RECONNECTING --> DISCONNECTED: disconnect()
    DISCONNECTED --> CONNECTING: connect()
    ERROR --> CONNECTING: connect()
```

---

## 4. Cấu Trúc Thư Mục & Đặc Tả Module

```
src/lib/realtime/
├── types.ts                     # Toàn bộ contracts, state types, options, telemetry
├── url-resolver.ts              # Chuẩn hóa URL WS(S), hỗ trợ Dev Proxy, Prod VITE_API_URL & query params
├── backoff.ts                   # computeReconnectDelay() với Exponential Backoff + Jitter
├── sequence-tracker.ts          # SequenceTracker chống trùng gói và phát hiện sequence gap
├── message-buffer.ts            # OutboundMessageBuffer (FIFO + TTL) & ThrottleCoalescer
├── cross-tab-channel.ts         # CrossTabChannel (BroadcastChannel an toàn, chống self-echo)
├── socket-engine.ts             # RealtimeSocketEngine (Engine cốt lõi, độc lập UI framework)
├── useRealtimeSocket.ts         # React 18 Strict-Mode hook + TanStack Query invalidation
├── index.ts                     # Barrel exports
└── __tests__/
    └── realtime-engine.test.ts  # Bộ unit tests Vitest toàn diện
```

### 4.1. Đặc tả chi tiết từng module

1. **`src/lib/realtime/types.ts`**
   - `RealtimeConnectionState`: `'IDLE' | 'CONNECTING' | 'AUTHENTICATING' | 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED' | 'ERROR'`.
   - `BackoffOptions`: `initialDelayMs`, `maxDelayMs`, `factor`, `jitterRatio`, `maxAttempts`.
   - `HeartbeatOptions`: `intervalMs`, `timeoutMs`, `buildPingMessage`, `isPongMessage`, `extractPingTimestamp`.
   - `RealtimeTelemetry`: `reconnectAttempts`, `rttMs`, `lastInboundAt`, `lastOutboundAt`, `queuedMessages`.
   - `RealtimeSocketEngineOptions<TInbound>`: URL/resolver động, `protocols`, `requireAuthAck`, `authenticate`, `parseMessage`, `heartbeat`, `backoff`, `maxBufferedAmount`, `unrecoverableCloseCodes`, callbacks (`onStateChange`, `onMessage`, `onRawMessage`, `onOpen`, `onClose`, `onError`, `onTelemetry`).

2. **`src/lib/realtime/url-resolver.ts`**
   - `resolveRealtimeWebSocketUrl(rawUrl, pageOrigin, apiBaseUrl, isDevelopment)`: chuyển `http:` -> `ws:`, `https:` -> `wss:`, bắt buộc `wss:` khi trang đang chạy `https:`, tôn trọng Vite Dev Proxy trong chế độ development và `VITE_API_URL` khi build production.
   - `buildRealtimeWebSocketUrl(pathOrUrl, queryParams?, options?)`: helper dựng URL hoàn chỉnh có đính kèm `URLSearchParams` (tự động bỏ qua `undefined`, `null`, chuỗi rỗng).

3. **`src/lib/realtime/backoff.ts`**
   - `computeReconnectDelay(attempt, options?, randomFn?)`: mặc định `initialDelayMs = 1000`, `maxDelayMs = 15000`, `factor = 1.8`, `jitterRatio = 0.25`.

4. **`src/lib/realtime/sequence-tracker.ts`**
   - `SequenceTracker`:
     - `acceptSnapshot(sequenceNumber)`: kiểm tra số nguyên an toàn `>= lastSeenSequenceNumber`, xóa trạng thái chờ đồng bộ (`awaitingResync = false`).
     - `evaluateEvent(sequenceNumber)`: trả về `'ACCEPT' | 'DUPLICATE_OR_STALE' | 'AWAITING_RESYNC' | 'GAP_DETECTED'`.
     - `reset(initialSequence = 0)`.

5. **`src/lib/realtime/message-buffer.ts`**
   - `OutboundMessageBuffer(maxSize = 64, ttlMs = 15000)`: `enqueue()`, `drain()`, `clear()`, `size`.
   - `ThrottleCoalescer`: `shouldSend(intervalMs, now?)`, `reset()`.

6. **`src/lib/realtime/cross-tab-channel.ts`**
   - `CrossTabChannel<TPayload>`: tự động gán `senderSessionId` vào envelope gửi đi và lọc bỏ thông điệp cùng `sessionId` khi nhận; an toàn trên SSR/Node không có `BroadcastChannel`.

7. **`src/lib/realtime/socket-engine.ts`**
   - `RealtimeSocketEngine<TInbound>`:
     - Chống race condition bằng kiểm tra danh tính socket (`if (this.ws !== socket) return`) và `connectionGeneration` trước các hàm async như `url()` hay `authenticate()`.
     - Heartbeat + Zombie detection (tính EWMA RTT, tự động `close` nếu quá hạn `intervalMs + timeoutMs`).
     - `send()` hỗ trợ hàng đợi tạm khi đang kết nối/reconnecting; `sendNow()` gửi trực tiếp khi cần ưu tiên; `sendThrottled()` kết hợp `ThrottleCoalescer`.
     - Lắng nghe `window.online` và `document.visibilitychange` để kết nối lại tức thì khi đang ở trạng thái `RECONNECTING`, tự động gỡ listener khi `disconnect()`.

8. **`src/lib/realtime/useRealtimeSocket.ts`**
   - Quản lý `RealtimeSocketEngine` trong vòng đời `useEffect` (an toàn với React 18 Strict Mode).
   - Tự động gọi `queryClient.invalidateQueries({ queryKey })` khi nhận message nếu truyền `invalidateQueryKeys`.
   - Trả về `{ status, telemetry, lastMessage, error, send, sendNow, connect, disconnect, engine }`.

---

## 5. Chiến Lược Tích Hợp & Nâng Cấp Hệ Thống Hiện Có

1. **`src/features/anima-arena/services/realtimeWebSocketUrl.ts`**: Re-export từ `@/lib/realtime/url-resolver` để bảo toàn 100% tương thích ngược cho `useAnimaRealtime.ts` và `realtimeWebSocketUrl.test.ts`.
2. **`src/features/happy-club/services/happyClubRealtimeClient.ts`**: Chuyển sang import `resolveRealtimeWebSocketUrl` từ `@/lib/realtime`, loại bỏ cross-feature dependency sang `anima-arena`.
3. **`src/features/faction-survival/services/faction-survival-client.ts`**: Thay thế logic sequence tracking và 30Hz input throttle nội bộ bằng `SequenceTracker` và `ThrottleCoalescer` từ `@/lib/realtime`, giữ nguyên 100% public API và pass toàn bộ `faction-survival-client.test.ts`.
4. **`src/features/agentflow/api.ts`**: Refactor `useRunWebSocket` sử dụng `useRealtimeSocket` + `buildRealtimeWebSocketUrl` từ `@/lib/realtime`, sửa triệt để lỗi URL production, lỗi leak timer khi unmount, bổ sung Exponential Backoff + Jitter và tự động invalidate TanStack Query `['agentflow', 'runs']`.
5. **Lộ trình mở rộng về sau (Phase tiếp theo)**:
   - Tách dần phần transport khỏi `useAnimaRealtime.ts` và `SlitherArena.tsx` sang dùng `RealtimeSocketEngine` + `CrossTabChannel` khi thực hiện refactor sâu hai màn hình game này.

---

## 6. Kế Hoạch Kiểm Thử & Tiêu Chuẩn Hoàn Thành

### 6.1. Unit Tests (`src/lib/realtime/__tests__/realtime-engine.test.ts`)
- Kiểm thử `resolveRealtimeWebSocketUrl` & `buildRealtimeWebSocketUrl` (proxy dev, prod `VITE_API_URL`, query params, HTTPS enforcement).
- Kiểm thử `computeReconnectDelay` (lũy thừa, max cap, phạm vi jitter).
- Kiểm thử `SequenceTracker` (snapshot, sự kiện tuần tự, duplicate/stale, phát hiện gap, phục hồi sau resync).
- Kiểm thử `OutboundMessageBuffer` & `ThrottleCoalescer` (FIFO, overflow, TTL expiry, 30Hz rate limit).
- Kiểm thử `RealtimeSocketEngine` với `MockWebSocket` & fake timers:
  - Lifecycle kết nối, gửi handshake, drain buffer.
  - Chế độ `requireAuthAck: true` giữ queue cho đến khi `markAuthenticated()`.
  - Heartbeat PING/PONG, tính EWMA RTT, phát hiện zombie timeout.
  - Exponential backoff reconnect khi đóng bất ngờ và dừng hoàn toàn khi `disconnect()` chủ động.
  - Sự kiện `window.online` kích hoạt reconnect ngay khi đang chờ backoff.
- Kiểm thử `CrossTabChannel` (gửi/nhận giữa 2 session khác nhau và bỏ qua self-echo).

### 6.2. Lệnh xác minh bắt buộc
1. `npx vitest run src/lib/realtime/__tests__/realtime-engine.test.ts src/features/faction-survival/services/faction-survival-client.test.ts src/features/anima-arena/services/realtimeWebSocketUrl.test.ts`
2. `npm run typecheck`
3. `npm run lint`
4. `npm test -- --run`
5. `npm run build`
