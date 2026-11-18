# Master Execution Index (`platform-web` — Full-Stack Refactor, 100% Web Stability & Bonkimals 100% Party Animals Parity)

> **Tài liệu Master đầy đủ (BE + FE + 3D + 8 Waves):**
> Xem bản kế hoạch tổng thể chi tiết tại [`../../platform-api/docs/PLATFORM_FULLSTACK_REFACTOR_AND_BONKIMALS_MASTER_PLAN.md`](../../platform-api/docs/PLATFORM_FULLSTACK_REFACTOR_AND_BONKIMALS_MASTER_PLAN.md).

---

## 1. Kiến Trúc Đích Frontend (`C:\laragon\www\platform-web`)

- **Tách Core Độc Lập (`src/core/`):**
  - `src/core/api/`: Axios client (`VITE_API_URL`, `withCredentials: true`), cold-start wake-up ping (`/api/health`), chuẩn hóa `getApiErrorMessage` (không mojibake).
  - `src/core/auth/`: `AuthProvider` độc lập hoàn toàn khỏi `src/features/anima-arena/services/animaCloudSync.ts` (dùng event bus `auth:ready` / `auth:logout`; lỗi cloud save không làm đăng xuất toàn sàn), thống nhất session với `AiHubAuthProvider`.
  - `src/core/realtime/`: `RealtimeSocketClient` chuẩn (hỗ trợ `VITE_WS_HOST`, HMAC ticket, auto-reconnect, binary/JSON frames) dùng chung cho **Bonkimals**, **Anima Arena**, **Slither Arena**, và **AgentFlow** (thay `EventSource('/api/...')` hỏng trên Vercel).
- **Contract-First Types (`src/types/generated/`):**
  - Sinh tự động từ `platform-api/crates/api-contracts` (`utoipa` / `ts-rs`) và `games/bonkimals/bm-protocol`.
  - WASM prediction build chính thức tại `src/features/bonkimals/wasm/` qua `npm run build:wasm` (xóa sạch thư mục thừa `src/features/happy-club/`).
- **Cấu Trúc Module Hóa Bonkimals (`src/features/bonkimals/`):**
  - Chia nhỏ `BonkimalsRoomPage.tsx` (1,718 dòng) và `BonkimalsDiorama3D.tsx` (1,613 dòng) thành các module dưới 350 dòng: `BonkimalsStage.tsx`, `PlushieRigV2.ts`, `PlushieFurMaterial.ts`, `ArenaRenderer.ts`, `VfxSystem.ts`, `AudioContextManager.ts`, `WasmPredictor.ts` (input seq/ack + replay đầy đủ velocity/state).

---

## 2. Phân Chia Ranh Giới File Cho Subagent Frontend Chạy Song Song (Zero File Overlap)

| Wave | Subagent FE / 3D | Ranh giới thư mục sở hữu tuyệt đối | Mục tiêu cốt lõi |
| :---: | :--- | :--- | :--- |
| **Wave 0** | `fe-cleanup` | `package.json`, `eslint.config.js`, `scripts/sync-contracts.mjs`, `src/routes/app-router.tsx`, `src/pages/{Backlog2Redmine,TableSchema}Page.tsx`, `src/features/{pet-world,faction-survival*}/`, `src/features/game-hub/`, `tests/playwright/` | Sửa `build:wasm`, build `bonkimals/wasm/`, xóa `happy-club/`, `facing-audit.ts`, xóa sạch 2 game `Pet World` & `Faction Survival` (code, routes, `GameHub`, 5 specs Playwright), sửa sạch mojibake, xóa route `/bonkimals` trùng. |
| **Wave 1** | `fe-core-auth` | `src/core/{api,auth}/`, `src/lib/auth-context.tsx`, `src/components/auth/`, `src/features/ai-hub/auth-context.tsx`, `src/pages/UserAccountPage.tsx` | Tách `animaCloudSync`, hỗ trợ cookie `HttpOnly` F5 refresh, Profile/Password/OTP UI, warm-up `/api/health`, guest/auth flow khi vào link phòng Bonkimals. |
| **Wave 2** | `fe-services` | `src/features/agentflow/`, `src/features/love-lab/`, `src/services/loveLabApi.ts`, `src/features/ai-hub/` | *(Song song Wave 3)* Sửa `useRunSSE` dùng `VITE_API_URL` + ticket, tách cookie `loveLabApi` khỏi global `/auth/logout`, verify toàn bộ Admin/Tools UI. |
| **Wave 3** | `fe-bm-net-wasm` | `src/features/bonkimals/{net,transport,hooks,lib}/` | *(Ưu tiên Bonkimals — Song song Wave 2)* Nối ring-buffer `seq`/`ack` vào `WasmPredictor` (hết nhảy lùi 50ms), binary codec, interpolation + `slerpQuat` chuẩn trục Y-up, map đủ 15 `BMPlayerState`. |
| **Wave 4** | `fe-bm-gameplay` | `src/features/bonkimals/{pages,components,ui}/` | *(Ưu tiên Bonkimals — Song song Wave 5)* Nối Lobby WS, `ColorRush`, `GummyCandyRush` (2v2/4v4), `PartyCupManager`, `Ghost` bay tự do, 12 vũ khí, chọn Team & AI Bots. |
| **Wave 5** | `fe-bm-3d-ux` & `art-3d` | `scripts/blender/`, `public/assets/bonkimals/`, `src/features/bonkimals/{three,audio}/` | *(Ưu tiên Bonkimals)* 8 GLB `SkinnedMesh` (12+16 xương) + 28+ clips + `anim/*.bin`, Shell Fur + Sheen + Fake SSS, Post-processing (`AgX`), Spatial WebAudio + BGM, Gamepad/Mobile HUD, Stamina Ring, Emote Wheel, Tutorial. |
| **Wave 6** | `fe-other-games` | `src/core/realtime/`, `src/features/anima-arena/`, `src/features/game-hub/` | *(Ưu tiên cuối trong nhóm game)* Chuyển Slither WS qua `VITE_WS_HOST`, đồng bộ Anima 3v3/4v4 server-auth, hoàn thiện `Game Hub` (`Bonkimals`, `Anima Arena`, `Birdie Bash`) & Playwright `PW_PREVIEW=1`. |
| **Wave 7** | `fe-verifier` | `tests/playwright/`, `FULL_SYSTEM_VERIFICATION.md` | Full E2E không mock hướng vào `platform-api` thật trên Desktop & `mobile-320` + Axe + FPS trace. |

---

## 3. Lệnh Gate Kiểm Chứng Bắt Buộc Trên `platform-web`

```bash
# 1. Sync & build WASM trước khi chạy TypeScript / Vitest
npm run build:wasm

# 2. Full CI parity check (bắt buộc sau mỗi Wave)
npm run verify:ci
# (gồm: check:deps && typecheck && lint && test -- --run && build)

# 3. Validate mọi GLB 3D khi đụng tới asset Bonkimals
npx gltf-validator public/assets/bonkimals/models/*.glb
npx gltf-transform inspect public/assets/bonkimals/models/bo.glb

# 4. E2E Playwright (Preview production build giống Vercel)
PW_PREVIEW=1 npm run test:e2e
```

---

## 4. Skills Bắt Buộc Kích Hoạt Cho Subagent Frontend

- Workflow & Quality: `.agents/skills/superpowers/SKILL.md`, `.agents/skills/verification-loop/SKILL.md`, `.agents/skills/anti-overengineering/SKILL.md`
- UI & API: `.agents/skills/frontend-ui/SKILL.md`, `.agents/skills/api-client/SKILL.md`, `.agents/skills/emil-design-eng/SKILL.md`, `.agents/skills/impeccable/SKILL.md`, `.agents/skills/web-design-guidelines/SKILL.md`
- 3D & Bonkimals: `.agents/skills/bonkimals-3d-pipeline/SKILL.md`, `.agents/skills/3d-asset-qa/SKILL.md`, `.agents/skills/asset-pipeline/SKILL.md`, `.agents/skills/browser-testing/SKILL.md`

---

## 5. Ràng Buộc Chống Giật Lag Máy Dev Local (Anti-Lag Lock — CẤM SỬA NGƯỢC)

- Xem phân tích đầy đủ tại [`../../platform-api/docs/PLATFORM_FULLSTACK_REFACTOR_AND_BONKIMALS_MASTER_PLAN.md`](../../platform-api/docs/PLATFORM_FULLSTACK_REFACTOR_AND_BONKIMALS_MASTER_PLAN.md) mục **§4.4**.
- **NGHIÊM CẤM mọi agent/subagent gỡ bỏ hoặc sửa ngược các cấu hình sau:**
  - `vitest.config.ts`: Giữ `maxWorkers: 4` để tránh `pool: 'forks'` spawn 11+ tiến trình `node.exe` làm tràn RAM trên máy Windows 12 luồng / 16 GB RAM.
  - `.githooks/pre-push`: Giữ tách 2 pha (`[typecheck + eslint]` chạy song song → `vitest` → `vite build`), **không** gộp lại 3 lệnh nặng chạy cùng lúc.
  - **Vòng lặp code song song (Phase B):** Khi nhiều subagent chạy đồng thời, dùng `npm run verify:changed` (hoặc `--scope=<feature>`) cho từng phần thay đổi; chỉ chạy `npm run verify:ci` đầy đủ **tuần tự tại Phase C**.
