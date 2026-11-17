# Kế hoạch nâng cấp AI Hub → "NexusGateway" (so với OmniRoute)

## 1. Đổi tên
AI Hub hiện là **gateway/router LLM + quản lý tài khoản, quota, key** (không phải "hub" chung chung; trùng với `ai-hub` của AgentFlow). Đề xuất tên:

| Ứng viên | Ghi chú |
|---|---|
| **NexusGateway** (khuyến nghị) | Khớp thương hiệu DevNexus, nói rõ vai trò gateway |
| NexusRouter | Nhấn mạnh routing/fallback |
| LLM Gateway | Trung tính, dễ hiểu |

**Phạm vi đổi tên (làm theo 2 bước, tránh vỡ route):**
1. Đổi *hiển thị* trước: label menu, tiêu đề trang, i18n, `AiHubLoginPage` text.
2. Đổi *mã*: thư mục `src/features/ai-hub` → `llm-gateway`, component `AiHub*` → `Gateway*`, route `/admin/ai-hub/*` → `/admin/gateway/*` (giữ redirect từ route cũ), `ProtectedAiHubRoute`, provider trong `App.tsx`. Backend `/api` giữ nguyên, đổi sau nếu cần.

## 2. Hiện trạng (đã có)
Dashboard, Users, Providers, Accounts, Usage, Routing, Activity, Gateway Keys, Quota Resets.

## 3. Gap so với OmniRoute

### Giai đoạn A – Cơ bản (ưu tiên cao)
- **Provider & model catalog**: danh sách model theo provider, bật/tắt, alias model, giá/1M token.
- **Test kết nối provider/account** + health status (latency, lỗi gần nhất).
- **Fallback chain** nhiều tầng (Subscription → API key → Rẻ → Free) kéo-thả trong Routing; combo/alias model.
- **Gateway key nâng cao**: scope model, hạn mức/ngày, hết hạn, IP allowlist, revoke, last used.
- **Usage & cost**: biểu đồ token/chi phí theo user/key/provider/model, lọc khoảng thời gian, export CSV.
- **Request log**: chi tiết request (status, latency, provider được chọn, số lần fallback), lọc/tìm.
- **Hướng dẫn kết nối**: trang copy endpoint `/v1` + cấu hình mẫu cho Claude Code, Cursor, Cline, Codex.

### Giai đoạn B – Nâng cao
- **Cân bằng tải đa tài khoản** (round-robin, quota-aware, P2C) – cấu hình chiến lược theo provider.
- **Circuit breaker/cooldown**: hiển thị trạng thái, ngưỡng, reset thủ công.
- **Rate limit** theo key/user/model; quota cảnh báo (80/100%).
- **Bảo mật**: IP allow/blocklist, audit log thao tác admin, phân quyền vai trò.
- **Prompt compression & thinking budget**: bật/tắt theo key/combo, hiển thị token tiết kiệm.
- **Playground**: thử chat/stream với model/combo bất kỳ, so sánh.

### Giai đoạn C – Mở rộng
- API phụ: embeddings, ảnh, audio, rerank, search (tab theo loại endpoint).
- **MCP server & A2A**: đăng ký, scope quyền, audit.
- Cảnh báo/webhook, backup/export cấu hình, sync đa thiết bị.

## 4. Phụ thuộc backend
Hầu hết mục cần endpoint mới (catalog, health test, fallback chain, key scope, request log, cost aggregation). Cần chốt contract trước khi làm UI; frontend dùng `src/features/ai-hub/api.ts` + TanStack Query hiện có, **không thêm dependency** (biểu đồ dùng thư viện đã có trong `package.json`, cần kiểm tra).

## 5. Lộ trình & kiểm chứng
1. Đổi tên hiển thị → 2. Giai đoạn A theo thứ tự: Catalog → Health test → Fallback chain → Key scope → Usage/Cost → Request log → Guide → 3. B → 4. C → 5. Đổi tên mã + redirect.
Mỗi bước: test Vitest + Playwright, `typecheck`, `lint`, `test`, `build`, Light/Dark, 320px.

## Câu hỏi cần chốt
1. Chọn tên (NexusGateway?).
2. Backend đã có endpoint nào trong danh sách trên, hay cần làm song song?
3. Bắt đầu từ Giai đoạn A hay ưu tiên mục cụ thể?
