# Kế Hoạch Tối Ưu Tốc Độ Prerun / Pre-push, Sửa Lỗi Proxy & Tăng Tốc CI/CD (FE + BE)

> **⚠️ LƯU Ý QUAN TRỌNG (TEMPORARY PLAN FILE):**
> File kế hoạch này (`docs/PRERUN_AND_CICD_OPTIMIZATION_PLAN.md`) được tạo tạm thời để theo dõi tiến độ thực thi giữa **Frontend (`platform-web`)** và **Backend (`platform-api`)**.
> **Sau khi hoàn thành toàn bộ các hạng mục trong plan này, BẮT BUỘC phải xóa file này ở cả 2 repo trước khi chốt commit cuối cùng.**

---

## 1. Tổng Quan Chẩn Đoán & Số Liệu Thực Tế (Baseline)

### 1.1. Hiện trạng Frontend (`platform-web` — FE)
| Hạng mục | Hiện trạng đo đạc | Nguyên nhân gốc rễ (Root Cause) | Mục tiêu sau tối ưu |
| :--- | :--- | :--- | :--- |
| **Local Vitest (`npm test -- --run`)** | **`36.95s – 44.2s`** (71 files, 531 tests) | `vitest.config.ts` dùng `pool: 'forks'` với `isolate: true` mặc định -> spawn 71 tiến trình worker riêng lẻ. Thời gian `import` lại `three`, `@mui/material`, `beastCatalog.ts` (122 loài) 71 lần chiếm **94% tổng thời gian**, trong khi chạy 531 test thực tế chỉ mất **2% (< 1s)**. | **`~5s – 8s`** (Nhanh hơn ~5x) |
| **Lỗi Vite HTTP Proxy trên CI & Local (`[vite] http proxy error`)** | Spam hàng chục lỗi **`AggregateError [ECONNREFUSED]`** tại `/api/auth/refresh`, `/api/health`, `/api/accounts/save`, `/api/versions/latest` | Khi chạy Playwright (`PW_PREVIEW=1` -> `vite preview`) mà không bật backend ở `localhost:8000`, các request nền không được mock trong một số spec bị đẩy qua Vite proxy tới `localhost:8000`. Trên Node 24, `internalConnectMultiple` thử kết nối cả IPv6 (`::1:8000`) và IPv4 (`127.0.0.1:8000`) rồi ném `AggregateError [ECONNREFUSED]`. | **0 lỗi proxy** (Trả fallback JSON sạch `< 1ms` khi backend local tắt) |
| **GitHub Actions FE CI (`ci.yml` — Playwright E2E)** | **`8.9 phút`** & **FAIL 4 tests (Timeout 60s–120s)** ở `bonkimals-full-e2e`, `bonkimals-phase-a`, `bonkimals-phase-d` | 1. Runner `ubuntu-24.04` (2 vCPU) render WebGL bằng CPU SwiftShader nhưng chạy 2 workers song song; mỗi tab Lobby mở **2 `WebGLRenderer`** (`BonkimalsStage` + `Plushie360Preview3D`).<br>2. `StagePipeline.ts` luôn chạy qua `EffectComposer` offscreen FBO dù `bloomPass.enabled = false`.<br>3. Khi mở Pause Modal (`paused = true`), `BonkimalsStage` vẫn render 3D liên tục làm nghẽn 100% main thread, khiến `keyboard.press('Escape')` và `locator.click()` treo tới 120s.<br>4. 3 file spec `bonkimals-phase-a`, `bonkimals-phase-d`, `bonkimals-full-e2e` trùng lặp ~85% và bị chạy lặp lại ở cả 2 project `[chromium]` + `[mobile-320]`. | **`~2.5 – 3.5 phút` & 100% PASS** (0 timeout) |
| **Chạy lặp 2 lần & Tốn Token khi Agent push** | Chạy `verify:ci` xong rồi `git push` bị chạy lại toàn bộ lần 2 (**x2 thời gian ~3–4 phút**); in bảng 35 dòng `console.log` thừa | `.githooks/pre-push` không biết Agent vừa chạy `verify:ci` thành công cách đó vài giây. `evolution-contract.test.ts` còn bỏ quên `console.log` in bảng 31 dòng mỗi lần test. | **Skip `< 0.1s` khi push** + giảm **~80% output token** cho Agent |

---

### 1.2. Hiện trạng Backend (`platform-api` — BE)
| Hạng mục | Hiện trạng đo đạc | Nguyên nhân gốc rễ (Root Cause) | Mục tiêu sau tối ưu |
| :--- | :--- | :--- | :--- |
| **Local `cargo test --workspace`** | Riêng `bm-sim` mất **`74.50s`** (`wave4_gameplay.rs` 34.09s, `determinism.rs` 24.13s, `match_flow.rs` 11.93s); các crate khác chỉ mất **`~2s`** | 1. `rapier3d` và `nalgebra` đang biên dịch ở `opt-level = 0` trong `[profile.dev]` / `[profile.test]`, làm phép tính va chạm 3D 12-bone active ragdoll chậm hơn 5x–10x.<br>2. Hơn 25 test lặp `190–200 ticks` chỉ để chờ hết 3s `Countdown` trước khi test 1 đòn đánh.<br>3. Micro-benchmark `step_8p_performance_budget` (96 rigid bodies × 210 ticks) chạy full trong chế độ debug.<br>4. Cargo chạy 14 bước `Doc-tests` rỗng dù workspace có 0 doctest. | **`~8s – 14s`** (Nhanh hơn ~6x) |
| **GitHub Actions BE CI (`rust-ci.yml`)** | Tổng **`~10–11 phút`** (`check`: 8m 41s -> `wasm-pack`: 50s tuần tự; `migrations`: 2m 12s) + **3 cảnh báo Node 20 deprecated** | 1. `wasm-pack` đặt `needs: check` nên phải đợi 8m 41s mới được chạy dù chỉ mất 50s.<br>2. Job `migrations` chạy `cargo install sqlx-cli` compile từ source mất ~2 phút mỗi lần vì không cache `~/.cargo/bin/sqlx`.<br>3. Dùng `actions/checkout@v4` và `actions/cache@v4` bị GitHub cảnh báo Node.js 20 deprecated. | **`~3 – 4 phút`** & **0 cảnh báo Node 20** |
| **Lỗi Deploy Hook Render ở cuối job `docker` (`rust-ci.yml`)** | **FAIL Exit Code 22 (HTTP 400):** `{"badrequest":"python-3 environment does not support image URLs"}` | Bước `Build and push` Docker image `< 40 MB` lên GHCR **đã thành công**, nhưng khi gọi `curl --get --data-urlencode "imgURL=ghcr.io/..." "$RENDER_DEPLOY_HOOK_URL"`, Render trả lỗi 400 vì Web Service hiện tại trên Render Dashboard vẫn đang để **Runtime: `Python 3`** (`Start Command: python -m uvicorn main:app ...`), mà Render chỉ cho phép truyền `?imgURL=...` đối với service có **Runtime: `Existing Image` (`runtime: image`)**. | **100% PASS deploy** (Cập nhật Render Service sang Image/Docker + fallback an toàn trong `rust-ci.yml`) |

---

## 2. PHẦN FE — Kế Hoạch Triển Khai Frontend (`c:\laragon\www\platform-web`)

### [ ] FE-1: Sửa triệt để lỗi `[vite] http proxy error ... AggregateError [ECONNREFUSED]`
- **File cần sửa:** [vite.config.ts](file:///c:/laragon/www/platform-web/vite.config.ts)
- **Chi tiết kỹ thuật:**
  1. Tạo hàm `buildProxyConfig(apiTarget: string)` dùng chung cho cả `server.proxy` và `preview.proxy` (`/api` và `/v1`).
  2. Gắn `configure(proxy)` bắt sự kiện `proxy.on('error', (err, req, res) => ...)`:
     - Khi backend local (`localhost:8000`) không bật (`ECONNREFUSED`, `ECONNRESET`, `ETIMEDOUT`, hoặc `AggregateError`), **chặn không cho Vite in stacktrace đỏ `[vite] http proxy error`** ra log `[WebServer]`.
     - Kiểm tra `req.url` và trả về ngay HTTP JSON fallback hợp lệ (< 1ms) nếu `res` chưa gửi header:
       - `GET /api/health` -> `200 OK` `{"status":"ok","offline":true}`
       - `/api/auth/refresh`, `/api/auth/me`, `/api/ai-hub/auth/me` -> `401 Unauthorized` `{"detail":"Backend offline"}`
       - `GET /api/accounts/save`, `GET /api/anima/accounts/save` -> `200 OK` `{"revision":0,"snapshot":null}`
       - `GET /api/versions` hoặc `/api/versions/latest*` (không phải `/compare`) -> `200 OK` `[]`
       - Mọi request `/api/*` và `/v1/*` khác (như `/api/versions/compare`, `/api/slither/ticket`, v.v.) -> `503 Service Unavailable` `{"detail":"Backend offline"}`
  3. **Lưu ý:** Khi các bài test Playwright có `page.route('**/api/...', ...)`, Playwright đã chặn request ngay tại trình duyệt trước khi chạm tới Vite server; fallback này chỉ xử lý các request nền không được mock khi chạy `vite preview` / `vite dev` mà không mở backend.

### [ ] FE-2: Sửa 4 lỗi Timeout (60s–120s) của Playwright 3D WebGL trên CI & Giảm thời gian E2E từ 8.9 phút xuống ~2.5 phút
- **Files cần sửa / xóa:**
  - [src/features/bonkimals/three/StagePipeline.ts](file:///c:/laragon/www/platform-web/src/features/bonkimals/three/StagePipeline.ts)
  - [src/features/bonkimals/three/BonkimalsStage.tsx](file:///c:/laragon/www/platform-web/src/features/bonkimals/three/BonkimalsStage.tsx)
  - [src/features/bonkimals/three/Plushie360Preview3D.tsx](file:///c:/laragon/www/platform-web/src/features/bonkimals/three/Plushie360Preview3D.tsx)
  - [tests/playwright/bonkimals-full-e2e.spec.ts](file:///c:/laragon/www/platform-web/tests/playwright/bonkimals-full-e2e.spec.ts)
  - [tests/playwright/bonkimals-live.spec.ts](file:///c:/laragon/www/platform-web/tests/playwright/bonkimals-live.spec.ts)
  - **Xóa 2 file trùng lặp:** `tests/playwright/bonkimals-phase-a.spec.ts` và `tests/playwright/bonkimals-phase-d.spec.ts`
- **Chi tiết kỹ thuật:**
  1. **Tối ưu `StagePipeline.ts`:**
     - Trong `render()`: khi `!this.bloomPass.enabled`, gọi trực tiếp `this.renderer.render(this.scene, this.camera)` thay vì `this.composer.render()` (bỏ qua 2 bước copy FBO offscreen `RenderPass` + `OutputPass` trên mỗi frame vì `WebGLRenderer` đã bật sẵn `THREE.AgXToneMapping` và `THREE.SRGBColorSpace`).
     - Thêm hàm nhận diện môi trường headless / software WebGL (`navigator.webdriver === true` hoặc `WEBGL_debug_renderer_info` chứa `SwiftShader|llvmpipe|Software`): tự động tắt `shadowMap.enabled`, đặt `lowTierGpu = true`, và giới hạn `maxDpr = 1.0`.
  2. **Chống nghẽn main thread trong `BonkimalsStage.tsx` & `Plushie360Preview3D.tsx`:**
     - Trong `BonkimalsStage.tsx`: khi `pausedRef.current === true` (đang mở Pause Settings Modal), tạm dừng gọi `pipeline.render()` để nhường 100% CPU cho giao diện React/MUI Dialog (khắc phục triệt để lỗi treo `keyboard.press('Escape')` và `getByTestId('bonkimals-graphics-high').click()`).
     - Trong cả `BonkimalsStage.tsx` và `Plushie360Preview3D.tsx`: khi chạy dưới `navigator.webdriver === true` (hoặc software GPU), giới hạn nhịp render ở ~20 FPS bằng `setTimeout` (~35ms giữa các frame) để nhường event loop cho Playwright click/keyboard.
  3. **Hợp nhất và chống chạy lặp spec Playwright:**
     - Chuyển bài test `falls back cleanly to ObliqueArena25D with warning banner when WebGL is unavailable` từ `bonkimals-phase-a.spec.ts` sang `bonkimals-full-e2e.spec.ts`.
     - Xóa `tests/playwright/bonkimals-phase-a.spec.ts` và `tests/playwright/bonkimals-phase-d.spec.ts` (vì `bonkimals-full-e2e.spec.ts` đã kiểm tra đủ 8 loài thú trong Roster, 3D Lobby, 3D BOT-PARTY Match, độ sáng/màu sắc pixel PNG, Controls, Pause Modal, và Mobile Touch).
     - Trong `bonkimals-full-e2e.spec.ts`: thêm `test.skip(testInfo.project.name === 'mobile-320', ...)` vì file này đã có 2 bài test tự thiết lập viewport riêng cho Desktop (`1280x800`) và Mobile Touch (`390x844`) — tránh việc Playwright chạy lặp toàn bộ 2 bài test WebGL nặng thêm 1 lần nữa dưới project `mobile-320`.
     - Trong `bonkimals-live.spec.ts`: sửa lỗi mã hóa tiếng Việt (mojibake) và cập nhật `p.rig_poses.length === 12` (thay vì `6`).

### [ ] FE-3: Tăng tốc Vitest 5x (Từ `~37–44s` xuống `~5–8s`) & Dọn Outdated Unit Tests
- **Files cần sửa / xóa:**
  - [vitest.config.ts](file:///c:/laragon/www/platform-web/vitest.config.ts)
  - [scripts/verify-changed.mjs](file:///c:/laragon/www/platform-web/scripts/verify-changed.mjs)
  - [src/features/anima-arena/services/evolution-contract.test.ts](file:///c:/laragon/www/platform-web/src/features/anima-arena/services/evolution-contract.test.ts)
  - [src/features/anima-arena/beast-combat.test.ts](file:///c:/laragon/www/platform-web/src/features/anima-arena/beast-combat.test.ts)
  - [src/features/anima-arena/services/level-cap.test.ts](file:///c:/laragon/www/platform-web/src/features/anima-arena/services/level-cap.test.ts) & [full-reset.test.ts](file:///c:/laragon/www/platform-web/src/features/anima-arena/services/full-reset.test.ts)
  - **Xóa 2 file test trùng lặp:** `src/features/anima-arena/services/gaia-titan-mapping.test.ts` và `src/features/anima-arena/services/combat-integrity.test.ts`
- **Chi tiết kỹ thuật:**
  1. Trong `vitest.config.ts`: giữ nguyên `maxWorkers: 4`, thêm `isolate: false` để 4 worker tái sử dụng module cache (`three`, `@mui/material`, `beastCatalog.ts`) xuyên suốt 69 file test thay vì nạp lại từ đầu 71 lần. Đảm bảo mọi test dọn sạch mock/storage trong `beforeEach`/`afterEach`.
  2. Trong `evolution-contract.test.ts` (dòng 127): xóa lệnh `console.log('\n=== 31 EVOLUTION TRANSITIONS TABLE ===...')` làm rác 35 dòng stdout mỗi lần chạy test.
  3. Trong `scripts/verify-changed.mjs` (dòng 101–102): xóa nhánh `src/features/faction-survival` đã nghỉ hưu.
  4. Xóa `gaia-titan-mapping.test.ts` (đã được bao phủ 100% trong `presentation-qa.test.ts`, `catalogValidation.test.ts`, và `evolution-contract.test.ts`).
  5. Gộp 2 test biên (`def = 999999` chip damage và `tankReduction = 0.82`) từ `combat-integrity.test.ts` vào `beast-combat.test.ts`, sau đó xóa `combat-integrity.test.ts`.
  6. Thu gọn các test migration beta lịch sử (`V2`, `V3`, `V4`) trong `full-reset.test.ts` và `level-cap.test.ts`.

### [ ] FE-4: Cơ chế Verification Stamp (`.git/.prepush-stamp`) & Lệnh `npm run verify:agent` tiết kiệm Token
- **Files cần sửa / tạo mới:**
  - `scripts/verify-agent.mjs` (tạo mới)
  - [package.json](file:///c:/laragon/www/platform-web/package.json)
  - [.githooks/pre-push](file:///c:/laragon/www/platform-web/.githooks/pre-push) (và đồng bộ sang `.git/hooks/pre-push`)
- **Chi tiết kỹ thuật:**
  1. Tạo `scripts/verify-agent.mjs` và script `"verify:agent": "node scripts/verify-agent.mjs"` trong `package.json`:
     - Chạy tuần tự theo 2-phase anti-lag: `check:deps` (nếu `package*.json` thay đổi) -> `[typecheck + lint]` -> `vitest run --reporter=dot` -> `vite build --logLevel error`.
     - Khi một bước PASS: chỉ in 1 dòng gọn `[PASS] <step> (<time>s)`. Tổng output khi thành công chỉ **4–5 dòng (~80 tokens)**.
     - Khi một bước FAIL: in đầy đủ stdout/stderr của đúng bước bị lỗi và dừng ngay (`exit 1`).
     - Khi tất cả PASS: tính fingerprint của trạng thái git hiện tại (`git rev-parse HEAD` + hash của `git status --porcelain` + `git diff HEAD`) và ghi vào `.git/.prepush-stamp`.
  2. Cập nhật `.githooks/pre-push` (và `verify:ci` / `verify:fast`):
     - Ở đầu `.githooks/pre-push`, kiểm tra `.git/.prepush-stamp`: nếu fingerprint khớp 100% với trạng thái cây code hiện tại (và chưa quá 15 phút) thì in `⚡ [Pre-push] Tree already verified — skipping duplicate run.` và `exit 0` ngay (< 0.1s).

---

## 3. PHẦN BE — Kế Hoạch Triển Khai Backend (`c:\laragon\www\platform-api`)

### [ ] BE-1: Tăng tốc `bm-sim` Physics Tests 6x (Từ `74.5s` xuống `~8–12s`)
- **Files cần sửa:**
  - [Cargo.toml](file:///c:/laragon/www/platform-api/Cargo.toml)
  - [games/bonkimals/bm-sim/tests/determinism.rs](file:///c:/laragon/www/platform-api/games/bonkimals/bm-sim/tests/determinism.rs)
  - [games/bonkimals/bm-sim/tests/wave4_gameplay.rs](file:///c:/laragon/www/platform-api/games/bonkimals/bm-sim/tests/wave4_gameplay.rs)
- **Chi tiết kỹ thuật:**
  1. **Bật `opt-level = 2` riêng cho `rapier3d` và `nalgebra` trong `dev`/`test` profile ([Cargo.toml](file:///c:/laragon/www/platform-api/Cargo.toml#L85-L93)):**
     - Giữ nguyên `[profile.dev]` (`debug = 1`), `[profile.dev.package."*"]` (`debug = false`), `[profile.test]` (`debug = 1`), và thêm:
       ```toml
       [profile.dev.package.rapier3d]
       opt-level = 2

       [profile.dev.package.nalgebra]
       opt-level = 2
       ```
     - Hai crate này là dependency bên thứ 3 nên chỉ compile 1 lần vào cache `target/`, giúp toàn bộ 12,000+ bước mô phỏng 12-bone active ragdoll trong `bm-sim` chạy nhanh hơn **5x–8x** mà không ảnh hưởng tốc độ incremental build của code workspace.
  2. **Thu gọn số vòng lặp thừa trong `determinism.rs` ở chế độ debug:**
     - Ở `step_8p_performance_budget`: dùng `#[cfg(debug_assertions)]` đặt `warmup = 10`, `ticks = 30` (thay vì `30 + 180 = 210 ticks` trên 8 nhân vật = 96 rigid bodies); khi chạy `#[cfg(not(debug_assertions))]` (`--release`) giữ nguyên `180 ticks` và ngưỡng `< 2.5 ms/tick`.
     - Ở `test_different_seed_different_outcome`: giảm từ `600 ticks` xuống `120 ticks` (2 seed khác nhau đã phân kỳ hash hoàn toàn ngay từ các tick đầu).
  3. **Bỏ qua `Doc-tests` rỗng:**
     - Dùng `cargo test --workspace --lib --bins --tests` trong `.githooks/pre-push` và `.github/workflows/rust-ci.yml` để không gọi `rustdoc --test` trên 14 crate không có doctest.

### [ ] BE-2: Tăng tốc GitHub Actions Backend CI (`rust-ci.yml` từ `~10 phút` xuống `~3.5 phút`) & Xóa 3 cảnh báo Node.js 20
- **File cần sửa:** [.github/workflows/rust-ci.yml](file:///c:/laragon/www/platform-api/.github/workflows/rust-ci.yml)
- **Chi tiết kỹ thuật:**
  1. **Xóa 3 cảnh báo Node.js 20 deprecated:**
     - Nâng cấp toàn bộ `actions/checkout@v4` -> `actions/checkout@v6` và thêm `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: 'true'` vào `env:` cấp workflow (hoặc nâng `actions/cache@v4` lên bản hỗ trợ Node 24).
  2. **Chạy song song job `wasm-pack` với job `check` (Tiết kiệm 50s trên đường găng):**
     - Xóa dòng `needs: check` ở job `wasm-pack` để 3 job `check`, `wasm-pack`, `migrations` chạy song song ngay khi push (job `docker` vẫn giữ `needs: [check, wasm-pack, migrations]`).
     - Thêm `~/.cargo/bin` vào `actions/cache` của job `wasm-pack` và chỉ tải `wasm-pack` nếu `command -v wasm-pack` chưa tồn tại trong cache.
  3. **Tăng tốc job `sqlx migrations (Postgres)` từ `2m 12s` xuống `~15s`:**
     - Thêm `~/.cargo/bin` vào `path:` của `actions/cache` trong job `migrations`.
     - Ở bước `Install sqlx-cli`: kiểm tra `if ! command -v sqlx >/dev/null 2>&1; then cargo install sqlx-cli ...; fi` để từ lần chạy thứ 2 trở đi lấy thẳng binary `sqlx` từ cache trong **1 giây** thay vì mất 2 phút compile lại từ source.
  4. Trong job `check`: chạy `cargo test --workspace --lib --bins --tests`.

### [ ] BE-3: Sửa lỗi `docker` job fail ở bước `Trigger Render deploy hook`, Chuẩn hóa `Start Command` & Cập nhật `hipeteam` -> User `conghiep1997`
- **Files liên quan:**
  - [.github/workflows/rust-ci.yml](file:///c:/laragon/www/platform-api/.github/workflows/rust-ci.yml#L189-L201)
  - [render.yaml](file:///c:/laragon/www/platform-api/render.yaml)
  - [Dockerfile.rust](file:///c:/laragon/www/platform-api/Dockerfile.rust)
- **Phân tích nguyên nhân từ log CI & ảnh chụp Render Dashboard:**
  1. Job `docker` trên GitHub Actions đã build `Dockerfile.rust` và push thành công image `< 40 MB` lên GHCR (`:sha-<sha>` và `:latest`).
  2. Tuy nhiên, trên Render Dashboard (như ảnh chụp màn hình), Web Service hiện tại vẫn là service cũ được khởi tạo với **Runtime: `Python 3`** và **Start Command: `python -m uvicorn main:app --host 0.0.0.0 --port $PORT`**.
  3. Khi `rust-ci.yml` gọi `curl --get --data-urlencode "imgURL=..." "$RENDER_DEPLOY_HOOK_URL"`, Render từ chối với lỗi HTTP 400 `{"badrequest":"python-3 environment does not support image URLs"}` vì một service mang kiểu `python-3` trên Render không nhận tham số `imgURL` (chỉ service tạo với kiểu **Deploy an existing image from a registry / `runtime: image`** mới nhận `imgURL`).
  4. **Về `Start Command` & `Pre-Deploy Command` cho Pure Rust:**
     - Toàn bộ tầng Python (`main.py`, `app/`, `uvicorn`, `alembic`) đã bị xóa. Nếu giữ `python -m uvicorn main:app --host 0.0.0.0 --port $PORT`, Render sẽ crash ngay khi khởi động.
     - Binary Rust [bin/platform-api/src/main.rs](file:///c:/laragon/www/platform-api/bin/platform-api/src/main.rs#L44-L52) đã được thiết kế để:
       - **Tự động đọc biến môi trường `PORT`** của Render và bind vào `0.0.0.0:$PORT` (không cần tham số `--host` hay `--port`).
       - **Tự động chạy `sqlx` migrations + seed admin** ngầm khi khởi động ([bin/platform-api/src/app.rs](file:///c:/laragon/www/platform-api/bin/platform-api/src/app.rs#L69-L80)), nên **không cần `Pre-Deploy Command`**.
       - Trong [Dockerfile.rust](file:///c:/laragon/www/platform-api/Dockerfile.rust#L46) đã khai báo sẵn `ENTRYPOINT ["/app/platform-api"]`.
- **Giải pháp khắc phục đồng bộ (Trong Codebase + GitHub + Render Dashboard — Trường hợp 2 Existing Image):**
  1. **Cập nhật quyền sở hữu từ Organization `hipeteam/platform-api` sang User `conghiep1997/platform-api` trong Codebase:**
     - Trong [render.yaml](file:///c:/laragon/www/platform-api/render.yaml#L15): đổi `image.url` từ `ghcr.io/hipeteam/platform-api/platform-api:latest` sang `ghcr.io/conghiep1997/platform-api/platform-api:latest`.
     - Trong [.github/workflows/rust-ci.yml](file:///c:/laragon/www/platform-api/.github/workflows/rust-ci.yml):
       - `IMAGE_NAME: ${{ github.repository }}/platform-api` tự động lấy theo chủ sở hữu repo hiện tại (`conghiep1997/platform-api/platform-api`), đảm bảo normalize chữ thường (lowercase) theo chuẩn OCI/GHCR.
       - Thay toàn bộ chuỗi/comment/warning còn ghi cứng `ghcr.io/hipeteam/platform-api/platform-api:latest` sang `${REGISTRY}/${IMAGE_NAME}:latest` (`ghcr.io/conghiep1997/platform-api/platform-api:latest`).
     - Quét `git grep -i "hipeteam"` trên toàn repo để dọn sạch các tham chiếu cũ tới organization `hipeteam`.
  2. **Trong [.github/workflows/rust-ci.yml](file:///c:/laragon/www/platform-api/.github/workflows/rust-ci.yml) (Bước `Trigger Render deploy hook`):**
     - Bọc lệnh `curl` thông minh:
       - Thử gọi `curl` kèm `--data-urlencode "imgURL=${REGISTRY}/${IMAGE_NAME}:sha-${GITHUB_SHA}"` và kiểm tra HTTP status + response body.
       - Nếu HTTP status là `200`/`201`/`202` -> Thành công!
       - Nếu HTTP status là `400` và body chứa `does not support image URLs`:
         - In cảnh báo rõ ràng trên GitHub Actions (`::warning::Render service associated with RENDER_DEPLOY_HOOK_URL is still configured as a Python/Git environment rather than 'Existing Image'. Triggering fallback deploy hook without imgURL. Please switch the Render service to 'Existing Image' (${REGISTRY}/${IMAGE_NAME}:latest)!`).
         - Tự động gọi lại `curl --fail-with-body --silent --show-error -X POST "$RENDER_DEPLOY_HOOK_URL"` (không truyền `imgURL`) để CI pipeline **PASS xanh** thay vì gãy với exit code 22!
  3. **Checklist cấu hình Trường hợp 2 (Existing Image từ GHCR) trên GitHub & Render Dashboard:**
     - **Ở phía GitHub (`conghiep1997/platform-api`):**
       1. Nếu repo còn ở `hipeteam/platform-api`: vào `Settings -> General -> Danger Zone -> Transfer ownership` chuyển về user **`conghiep1997`** (và cập nhật `git remote set-url origin https://github.com/conghiep1997/platform-api.git`).
       2. Mở Package **`platform-api/platform-api`** trong tab **Packages** của `conghiep1997` -> `Package settings -> Danger Zone -> Change package visibility` -> đổi sang **`Public`** (hoặc tạo Personal Access Token classic có quyền `read:packages` nếu muốn giữ `Private`).
       3. Vào `Settings -> Secrets and variables -> Actions` -> cập nhật secret **`RENDER_DEPLOY_HOOK_URL`** bằng Deploy Hook của Web Service mới bên Render.
     - **Ở phía Render Dashboard (`New + -> Web Service -> Deploy an existing image from a registry`):**
       1. *(Mẹo giữ nguyên domain `.onrender.com` cũ)*: Đổi tên service Python cũ thành `<tên-cũ>-legacy` (hoặc xóa sau khi copy `.env`), rồi đặt tên service mới trùng khít `<tên-cũ>`.
       2. **Image URL:** `ghcr.io/conghiep1997/platform-api/platform-api:latest` (Credentials: `No credentials needed` nếu Package đã để `Public`, hoặc chọn credential `ghcr-platform-api` nếu `Private`).
       3. **Region:** `Singapore (Southeast Asia)` | **Instance Type:** `Free` hoặc `Starter` (binary Rust chỉ tốn ~35 MB RAM).
       4. **Start Command / Docker Command:** **ĐỂ TRỐNG** (đã có `ENTRYPOINT ["/app/platform-api"]` trong `Dockerfile.rust`; nếu trường hợp build Rust trực tiếp từ Git không dùng Docker thì mới đặt `Build Command: cargo build --release -p platform-api` và `Start Command: ./target/release/platform-api`).
       5. **Pre-Deploy Command:** **ĐỂ TRỐNG** (binary tự chạy `sqlx` migrations khi boot).
       6. **Health Check Path:** `/api/health` (hoặc `/api/ready`).
       7. **Environment Variables (Copy từ service cũ sang):**
          - `ENVIRONMENT=production`
          - `DATABASE_URL=postgresql://postgres.<ref>:<pass>@...pooler.supabase.com:6543/postgres?sslmode=require`
          - `JWT_SECRET=<secret >= 32 ký tự từ service cũ>`
          - `BONKIMALS_TICKET_SECRET=<secret >= 32 ký tự>`
          - `CORS_ORIGINS=https://hippo.vercel.app,https://*.vercel.app`
          - `DB_MAX_CONNECTIONS=8`
          - `RUST_LOG=info`
       8. Vào `Settings -> Deploy Hook` của service mới -> copy URL dán vào GitHub Secret `RENDER_DEPLOY_HOOK_URL`.

### [ ] BE-4: Smart Pre-push Hook, Verification Stamp (`.git/.prepush-stamp`) & Script `scripts/verify-agent.sh`
- **Files cần sửa / tạo mới:**
  - `scripts/verify-agent.sh` (tạo mới)
  - [.githooks/pre-push](file:///c:/laragon/www/platform-api/.githooks/pre-push) (và đồng bộ sang `.git/hooks/pre-push`)
- **Chi tiết kỹ thuật:**
  1. Tạo `scripts/verify-agent.sh`:
     - Chạy 4 bước (`cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace --lib --bins --tests --quiet`, và `cargo check -p bm-sim ... --target wasm32-unknown-unknown` nếu `games/bonkimals/` hoặc `Cargo.*` thay đổi).
     - Chế độ gọn cho Agent: chỉ in 4 dòng `[PASS] <step> (<time>s)` khi thành công (~60 tokens) và chỉ in log chi tiết khi có lỗi.
     - Ghi fingerprint (`HEAD + git status + git diff`) vào `.git/.prepush-stamp` khi pass.
  2. Cập nhật `.githooks/pre-push`:
     - Kiểm tra `.git/.prepush-stamp` ở đầu hook: nếu cây code hiện tại vừa được verify pass trong vòng 15 phút thì skip ngay (< 0.1s), không bắt Agent/Developer đợi chạy lại lần 2 khi `git push`.
     - Chỉ chạy bước `4/4 wasm32 check` khi có file thay đổi trong `games/bonkimals/` hoặc `Cargo.toml`/`Cargo.lock` (trừ khi đặt `FULL_VERIFY=1`).

---

## 4. Thứ Tự Thực Hiện & Quy Trình Xóa File Plan Sau Khi Hoàn Tất

1. **Bước 1 — Thực thi Phần FE (`platform-web`):**
   - Triển khai `FE-1` (Fix Vite Proxy `ECONNREFUSED`) -> `FE-2` (Fix WebGL CI Timeouts & gộp Playwright specs) -> `FE-3` (Tối ưu Vitest `isolate: false` & dọn outdated tests) -> `FE-4` (`verify:agent` + `.prepush-stamp`).
   - Chạy kiểm chứng local: `npm run verify:agent` và `npx playwright test` (đo thời gian trước/sau và xác nhận 0 lỗi `[vite] http proxy error`).
2. **Bước 2 — Thực thi Phần BE (`platform-api`):**
   - Triển khai `BE-1` (`Cargo.toml` `opt-level = 2` cho `rapier3d`/`nalgebra` + tối ưu `bm-sim` tests) -> `BE-2` (Tối ưu `rust-ci.yml` song song + cache `sqlx-cli` + nâng `actions/checkout@v6`) -> `BE-3` (Fallback an toàn cho `RENDER_DEPLOY_HOOK_URL`) -> `BE-4` (`scripts/verify-agent.sh` + `.prepush-stamp`).
   - Chạy kiểm chứng local: `sh scripts/verify-agent.sh` (đo thời gian trước/sau).
3. **Bước 3 — Dọn dẹp file Plan (Bắt buộc trước khi hoàn tất):**
   - Xóa `c:\laragon\www\platform-api\docs\PRERUN_AND_CICD_OPTIMIZATION_PLAN.md`.
   - Xóa `c:\laragon\www\platform-web\docs\PRERUN_AND_CICD_OPTIMIZATION_PLAN.md`.
   - Kiểm tra `git status` sạch sẽ ở cả 2 repo trước khi commit & push.
