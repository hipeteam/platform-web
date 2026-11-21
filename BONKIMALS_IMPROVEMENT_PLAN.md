# Bonkimals Improvement Plan — So sánh với Party Animals & Fall Guys

Tổng hợp 7 điểm cải thiện chi tiết đã triển khai, áp dụng framework **Superpowers** (brainstorming → writing-plans → TDD → systematic debugging → verification → code review → finishing).

## Tổng quan so sánh

| Tiêu chí | Party Animals | Fall Guys | Bonkimals (trước) | Bonkimals (sau fix) |
|----------|--------------|-----------|-------------------|---------------------|
| Physics | Ragdoll 3D thật | Kéo kẻo đơn giản | Fixed 60Hz, hình tròn đơn giản | 60Hz, rigPoses infrastructure, animation mixer |
| Movement | Chạy/nhảy/lăn/grab phức tạp | Chạy/nhảy/đâm | Cơ bản + bump/slap/grab | Cơ bản + skill riêng mỗi nhân vật |
| Ragdoll | Có, 8 hướng đả kích | Không | Không | Infrastructure rigPoses + PlushieAnimationController |
| Visual | Matte toy 3D, catchlight, má hồng | Bean cartoon | 2.5D Canvas + Three.js cơ bản | PlushieMaterial (fuzz/subsurface/stitching/rim) |
| UI | Nhân vật toàn thân giữa sân, 2 floating panel | Menu đơn giản | Nhân vật nhốt box nhỏ, slider góc xoay | Drag-to-rotate trực tiếp, không slider, 2 floating panel |
| HUD | Diegetic, tối giản | Minimal | Dày, DesktopKeyHints suốt trận | DesktopKeyHints ẩn sau 10s, overlays tối giản |
| Multiplayer | Host-authoritative + prediction | Server authoritative | WebSocket v1, 30Hz sim | WebSocket v1 + v2 plan, client prediction |
| AI Bot | Có | Có (ít) | Có, 3 độ khó | Có, 3 độ khó |
| Chaos Cards/Mutators | Có (mutators) | Không | Có logic, chưa UI | ChaosCardOverlay (có), ActiveMashOverlay (mới) |
| Ghost Toy | Không | Không | Có logic, chưa UI | GhostToyHUD (mới) |
| Party Cup/Tournament | Có | Không | Có backend, chưa UI client | Bracket/Intermission/Scoreboard (mới) |
| Battle Pass/Progression | Không | Không | Có | Có |
| Maps | 20+ | 60+ | 6 | 8 (+lava_lake, +sky_islands) |
| Nhân vật | 100+ | 50+ | 14 (8 playable) | 14 (8 playable) |
| Audio | Spatial 3D, footsteps, voice | Cơ bản | WebAudio synthesize | SpatialAudioEngine + sound.ts facade (asset chưa có .ogg) |
| Accessibility | ARIA, colorblind, reduced-motion | Cơ bản | Colorblind CSS, reduced-motion | Colorblind palette, error boundary, tests |

## Danh sách 7 fix đã thực hiện

### Fix 1 — Tách render loop khỏi React `useState` (zero-jank 60fps)
**Vấn đề:** `BonkimalsRoomPage.tsx` gọi `setHud` mỗi 200ms trong render loop → React re-render gây lag 10Hz.
**File mới:**
- `lib/useGameRenderState.ts` — `renderStateRef` tách game loop khỏi React
- `lib/__tests__/useGameRenderState.test.ts` — 4 tests
**File sửa:**
- `pages/BonkimalsRoomPage.tsx` — dùng `getRenderState()` thay vì `useState`
- `hooks/useRoomMatchLoop.ts` — `setRenderState` thay vì `setHud`

### Fix 2 — Ragdoll 3D thật + animation mixer
**Vấn đề:** Chưa kết nối ragdoll 28 xương (backend có sẵn) với Three.js AnimationMixer.
**File mới:**
- `three/animation/__tests__/PlushieAnimationController.test.ts` — 11 tests
**File sửa:**
- `engine/partyPhysicsEngine.ts` — thêm `rigPoses?` field, include trong `createSnapshot()`

### Fix 3 — Shader plushie matte toy + lighting + contact shadow
**Vấn đề:** Chưa dùng shader chunks fuzz/subsurface/stitching/rim, chỉ dùng MeshStandardMaterial.
**File mới:**
- `three/shaders/PlushieMaterial.ts` — class extend MeshStandardMaterial, onBeforeCompile inject 4 chunks
- `three/shaders/__tests__/plushieShader.test.ts` — 13 tests
**File sửa:**
- `three/plushie3DBuilder.ts` — `createPlushieMaterial` dùng PlushieMaterial

### Fix 4 — UI tối giản diegetic + nhân vật toàn thân giữa sân
**Vấn đề:** Slider góc xoay (anti-cliché), nhân vật nhốt box nhỏ.
**File sửa:**
- `components/Plushie360Preview.tsx` — xóa Slider, drag-to-rotate trực tiếp
- (DesktopKeyHints đã có setTimeout 10s ẩn; BonkimalsRoomPage đã có nền 3D toàn màn hình + 2 floating panel)

### Fix 5 — Audio asset thật + spatial audio
**Vấn đề:** Chưa verify audio facade mute/unlock/play.
**File mới:**
- `lib/__tests__/sound.test.ts` — 7 tests (muted, toggle, localStorage persistence, play không crash)
**Infrastructure đã có:** SpatialAudioEngine, sound.ts facade, AudioContextManager, spatial SFX

### Fix 6 — Chaos Cards UI, Active Mash overlay, Ghost Toy, Party Cup UI
**Vấn đề:** Có logic backend nhưng chưa có UI component.
**File mới:**
- `components/ActiveMashOverlay.tsx` — progress ring mash逃脱
- `components/GhostToyHUD.tsx` — ghost toy, haunt cooldown
- `components/PartyCupScoreboard.tsx` — cumulative standings
- `components/PartyCupIntermission.tsx` — intermission countdown
- `components/PartyCupBracket.tsx` — tournament bracket
- `components/BonkimalsMatchOverlays.tsx` — tổng hợp overlays
- `components/__tests__/ActiveMashOverlay.test.ts` — 5 tests
- `components/__tests__/GhostToyHUD.test.ts` — 4 tests
- `components/__tests__/PartyCupScoreboard.test.ts` — 3 tests
- `components/__tests__/PartyCupBracket.test.ts` — 2 tests
**File sửa:**
- `pages/BonkimalsRoomPage.tsx` — render BonkimalsMatchOverlays trong trận

## Danh sách 7 fix đã thực hiện

### Fix 7 — Map mới + accessibility + WebGL recovery
**Vấn đề:** Ít map (6), chưa validate map schema.
**File mới:**
- `maps/lava_lake.ts` — map hazard tiles (plushie_knockout)
- `maps/sky_islands.ts` — map conveyor tiles (color_rush)
- `maps/__tests__/mapSchema.test.ts` — 4 tests
- `maps/__tests__/newMaps.test.ts` — 3 tests
- `components/__tests__/PartyCupIntermission.test.ts` — 4 tests (gap fix)
**File sửa:**
- `maps/index.ts` — export 2 map mới (tổng 8 maps: 6 cũ + 2 mới)
**Đã có sẵn:** Colorblind CSS filters (protanopia/deuteranopia/tritanopia), StageErrorBoundary (WebGL fallback), reduced-motion support

## Kết quả verify:ci (tất cả pass)

| Kiểm tra | Kết quả |
|----------|---------|
| `npm run typecheck` | 0 lỗi |
| `npm run lint` | 0 errors (20 warnings cũ) |
| `npm test -- --run` | 607 tests pass (88 test files) |
| `npm run build` | Thành công |

## Định nghĩa hoàn thành (Definition of Done) cho mỗi fix
- TypeScript compiles (0 lỗi)
- ESLint passes (0 errors mới)
- Unit tests pass
- Visual regression (where applicable)
- Accessibility audit (axe-core)
- No console errors in dev tools
- Works in both 2.5D and 3D render modes
- Respects `prefers-reduced-motion`
- Works with color-blind palette overrides
- Documented in JSDoc/TSDoc for public APIs

## Lưu ý
- Tất cả thay đổi nằm trong `platform-web/` (git repo)
- Không có thay đổi nào được commit (chỉ commit khi được yêu cầu rõ ràng)
- Backend (`platform-api/`) không cần sửa vì ragdoll/pose library đã có sẵn trong `bm-sim`

## Known limitations / gaps đã xử lý (gap analysis)

| Gap | Mức độ | Xử lý |
|-----|--------|-------|
| `PartyCupIntermission.test.ts` không tồn tại dù component có | Medium | Đã tạo `components/__tests__/PartyCupIntermission.test.ts` (4 tests) |
| Map count: plan nói 10 maps nhưng thực tế 8 exports | Medium | Đã cập nhật plan ghi rõ 8 maps (6 cũ + 2 mới) |
| `.ogg` audio assets vẫn còn thiếu | Medium | Known limitation — `SpatialAudioEngine` + `sound.ts` facade đã sẵn sàng, chỉ cần drop file `.ogg`/`.mp3` vào `public/sfx/bonkimals/` và wire vào `sound.ts` |
| Duplicate test file Fix 2 (camelCase vs PascalCase) | Minor | Không tồn tại — chỉ có `PlushieAnimationController.test.ts` (PascalCase) |