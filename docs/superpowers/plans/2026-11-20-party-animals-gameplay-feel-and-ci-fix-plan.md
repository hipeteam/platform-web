# Kế Hoạch Chuyên Sâu: Nâng Cấp Animation & Gameplay Cảm Giác Party Animals & Khắc Phục Triệt Để Lỗi GitHub Actions CI

> **Mã kế hoạch:** `PLAN-20261120-BONKIMALS-PARTY-FEEL-AND-CI-FIX`  
> **Ngày lập:** 2026-11-20  
> **Trạng thái:** Sẵn sàng thực thi (Ready for Execution)  
> **Phạm vi:**  
> - `src/features/bonkimals/pages/BonkimalsRoomPage.tsx`
> - `src/features/bonkimals/components/LobbySettingsPanel.tsx`
> - `src/features/bonkimals/three/rigPoseMath.ts`
> - `src/features/bonkimals/three/StageActorManager.ts`
> - `src/features/bonkimals/three/StageCamera.ts`
> - `src/features/bonkimals/engine/partyPhysicsEngine.ts`
> - `tests/playwright/bonkimals.spec.ts`
> - `tests/playwright/bonkimals-full-e2e.spec.ts`

---

## 1. Tại sao Prerun ở Local không lỗi mà GitHub Actions lại lỗi?

### 1.1. Bản chất cơ chế kiểm tra cục bộ (Local Pre-push Hook)
Trong file cấu hình pre-push của repo (`.git/hooks/pre-push` hoặc script tương ứng), các bước kiểm tra bao gồm:
1. `node scripts/sync-assets-r2.mjs`: Kiểm tra đồng bộ file assets lớn (Cloudflare R2).
2. `npm run typecheck` (`tsc --noEmit`): Kiểm tra tĩnh kiểu dữ liệu TypeScript.
3. `npm run lint` (`eslint`): Kiểm tra cú pháp và quy chuẩn code.
4. `npm run test -- --run` (`vitest`): Chạy **78 test suites với 551 unit/integration tests**.
5. `npm run build` (`vite build`): Kiểm tra quá trình đóng gói production bundle.

👉 **Local Pre-push chỉ chạy Unit Tests (Vitest) — KHÔNG chạy Playwright End-to-End (E2E) Tests!**  
Lý do: Bộ test Playwright khởi chạy trình duyệt thật (Chromium, Firefox, WebKit, Mobile Viewports) với headless WebGL, mất từ 3 đến 5 phút và tiêu tốn nhiều tài nguyên máy phát triển, nên theo chuẩn CI/CD nó được cấu hình để chạy tự động trên **GitHub Actions CI runner**.

### 1.2. Môi trường GitHub Actions CI
Trên GitHub Actions:
- Workflow khởi chạy ma trận kiểm thử E2E đầy đủ:
  - `[chromium]` (Desktop 1280×800)
  - `[mobile-320]` (Mobile nhỏ 320×568)
  - `[mobile-chrome]`
- Tại đây, Playwright load toàn bộ trang web vào trình duyệt ảo không có GPU vật lý (dùng SwiftShader CPU rasterizer), tương tác chuột/chạm thật và assert trực tiếp trên DOM.

---

## 2. Phân Tích Các Root Causes Khiến Code Không Như Ý

### Root Cause 1: Lỗi Timeout Playwright trên GitHub Actions (`button /bắt đầu trận|start match/i`)

Cả 3 trường hợp test fail trên GitHub Actions:
```text
✘ [chromium] bonkimals-full-e2e.spec.ts:148 › waiting for getByRole('button', { name: /bắt đầu trận|start match/i }).first() (Timeout 120s)
✘ [chromium] bonkimals.spec.ts:198 › waiting for getByRole('button', { name: /start match|bắt đầu trận/i }) (Timeout 60s)
✘ [mobile-320] bonkimals.spec.ts:198 › waiting for getByRole('button', { name: /start match|bắt đầu trận/i }) (Timeout 60s)
```

**Nguyên nhân gốc rễ (Root Cause Chain):**
1. **Lệch trạng thái `isHost`:**
   - Trong `BonkimalsRoomPage.tsx:428`:
     ```ts
     const isHost = !!(room && meId && room.host_player_id === meId);
     ```
   - Trong `BOT-PARTY` (Local Bot Room): Người chơi đấu với máy trên trình duyệt của chính họ. Khi trang vừa mount, `localId` ban đầu được gán từ `user?.id ?? 'guest_player'`. Khi auth-context load xong phiên đăng nhập (hoặc hydrate lại từ storage), `user` được cập nhật, làm `meId` đổi giá trị, dẫn tới `room.host_player_id !== meId`.
   - Kết quả: `isHost` bị tính thành **`false`**!
   - Khi `isHost === false`, `LobbySettingsPanel.tsx:758` hiển thị nút **`Sẵn sàng / Ready`** thay vì **`Bắt đầu trận / Start match`**.
   - Playwright chờ nút `Bắt đầu trận` xuất hiện -> Không bao giờ có -> Hết timeout 60s/120s.

2. **Lỗi kiểm tra trạng thái Ready (`canStartLobbyMatch`):**
   - Trong `LobbySettingsPanel.tsx:106`:
     ```ts
     return totalParticipants >= HC_MIN_PLAYERS && players.every((p) => p.is_host || p.ready);
     ```
   - Payload mock từ server Rust hoặc WebSocket gửi trường `is_ready: true` thay vì `ready: true`.
   - Khi đó `p.ready` là `undefined`, khiến `players.every` trả về `false`, làm thuộc tính `disabled={!canStart}` kích hoạt.
   - Khi một nút trong Playwright có thuộc tính `disabled`, lệnh `locator.click()` sẽ **chờ vô thời hạn** cho đến khi nút được bật (enabled).

3. **Vấn đề viewport trên Mobile 320 (`mobile-320`):**
   - Ở kích thước màn hình hẹp, `LobbySettingsPanel` chia thành 2 Tabs: `Nhân vật` (mặc định) và `Trận đấu`.
   - Bảng bên phải (chứa nút Bắt đầu) có thuộc tính:
     `display: { xs: mobileTab === 'match' ? 'flex' : 'none', md: 'flex' }`
   - Nếu điều kiện chuyển tab trong test chưa kịp hoàn tất trước khi click, nút vẫn ở trạng thái `display: none`.

---

### Root Cause 2: Vì sao chuyển động & gameplay trước đó chưa toát lên cảm giác Party Animals?

1. **Procedural Layer bị bóp nghẹt 72% bởi `amp = 0.28` (`rigPoseMath.ts`):**
   - Trong `rigPoseMath.ts`:
     ```ts
     const amp = input.hasActiveGlbClip ? 0.28 : 1.0;
     ```
   - Vì tất cả các nhân vật 3D tải từ file GLB đều kích hoạt AnimationMixer (`hasActiveGlbClip = true`), toàn bộ các góc tính toán vật lý (nghiêng thân, đầu lắc lư, văng tay, vấp đà) bị nhân với `0.28`. Góc nghiêng 20° lên hình chỉ còn ~5°, làm triệt tiêu gần như toàn bộ cảm giác lắc lư nhồi bông.

2. **Khung gầm tổng thể (Root Group Chassis) bị khóa chết trục quay (`StageActorManager.ts`):**
   - Trước đó code chỉ gán: `actor.rig.group.rotation.y = actor.yaw;`
   - Trục Z (nghiêng khi ôm cua) và trục X (chúi người khi tăng tốc / ngửa người khi phanh) luôn bị cố định ở `0`. Cả khối nhân vật chỉ xoay cứng nhắc quanh trục đứng như một quân cờ gỗ, không có độ nhún bập bênh theo nhịp bước chân.

3. **Camera quá xa và thiếu động lực học (Dynamic Dutch Tilt — `StageCamera.ts`):**
   - `BASE_ORBIT_RADIUS = 10.4` đặt máy quay ở cự ly quá xa, khiến các nhân vật thú bông lọt thỏm giữa sàn đấu, không nhìn rõ khối phúng phính và biểu cảm.
   - Khi nhân vật chạy ngoặt sang trái/phải, camera không hề nghiêng góc nhìn (Dutch angle), thiếu đi tính điện ảnh sôi động của thể loại party brawler.

---

## 3. Kiến Trúc Giải Pháp & Kế Hoạch Triển Khai Chi Tiết

```
+---------------------------------------------------------------------------------+
|                         GIẢI PHÁP NÂNG CẤP TOÀN DIỆN                            |
+---------------------------------------------------------------------------------+
|                                                                                 |
|  [1. FIX CI PLAYWRIGHT BLOCKERS]             [2. PARTY ANIMALS GAMEPLAY FEEL]   |
|  - Quyền Host tuyệt đối cho BOT-PARTY        - Tách Layered Procedural Weights  |
|  - Hợp nhất socket.playerId với meId         - Chassis Dynamics trên Root Group |
|  - Chuẩn hóa p.ready || p.is_ready           - Dáng đi Drunken Waddle           |
|  - data-testid rõ ràng cho nút Start/Ready   - Closer Camera + Dynamic Bank Roll|
|                                                                                 |
+---------------------------------------------------------------------------------+
```

### Giai đoạn 1: Sửa triệt để các lỗi CI GitHub Actions

#### Nhiệm vụ 1.1: Khẳng định quyền Host tuyệt đối trong `BonkimalsRoomPage.tsx`
- **File:** `src/features/bonkimals/pages/BonkimalsRoomPage.tsx`
- **Mục tiêu:** Không để bất kỳ sự trễ nợ nào của auth context làm mất quyền host trong phòng BOT-PARTY, và hợp nhất ID người chơi giữa Socket và Auth.
- **Giải pháp code:**
  ```ts
  const effectiveMeId = socket.playerId ?? user?.id ?? (isLocalBotRoom ? 'guest_player' : null);
  // Phòng BOT-PARTY hoặc LOCAL thì người chơi luôn là Host duy nhất
  const isHost = isLocalBotRoom || Boolean(room && effectiveMeId && room.host_player_id === effectiveMeId);
  ```

#### Nhiệm vụ 1.2: Chuẩn hóa kiểm tra Ready trong `LobbySettingsPanel.tsx`
- **File:** `src/features/bonkimals/components/LobbySettingsPanel.tsx`
- **Mục tiêu:** Khắc phục trường hợp mock API trả về `is_ready` thay vì `ready`.
- **Giải pháp code:**
  ```ts
  export function canStartLobbyMatch(
    players: ReadonlyArray<HCRoomPlayer>,
    botCount: number,
    isLocalBotRoom: boolean,
  ): boolean {
    if (isLocalBotRoom) return true;
    const totalParticipants = players.length + Math.max(0, botCount);
    return (
      totalParticipants >= HC_MIN_PLAYERS &&
      players.every((p) => p.is_host || p.ready || (p as unknown as { is_ready?: boolean }).is_ready)
    );
  }
  ```

#### Nhiệm vụ 1.3: Thêm data-testid chuẩn và hỗ trợ Click an toàn
- **File:** `src/features/bonkimals/components/LobbySettingsPanel.tsx`
- Gắn `data-testid="bonkimals-start-match-btn"` trên nút Bắt đầu trận và `data-testid="bonkimals-ready-btn"` trên nút Sẵn sàng.
- Đảm bảo trong `isLocalBotRoom`, thuộc tính `disabled` chỉ phụ thuộc vào `busy !== null`.

---

### Giai đoạn 2: Nâng cấp chuyển động & Animation đạt chuẩn Party Animals

#### Nhiệm vụ 2.1: Phân tầng trọng số vật lý độc lập trong `rigPoseMath.ts`
- **File:** `src/features/bonkimals/three/rigPoseMath.ts`
- **Giải pháp:**
  - `ampHead: 0.90` (giữ 90% hiệu ứng lắc đầu Bobblehead lò xo khi quay cua/phanh).
  - `ampTorsoLean: 0.85` (giữ 85% độ nghiêng thân ly tâm).
  - `ampSquash: 0.85` (độ chùng chân tiếp đất và phanh).
  - `ampLimbs: 0.55` (độ văng tay chân).

#### Nhiệm vụ 2.2: Dáng đi say rượu (Drunken Waddle) & Cánh tay máy bay (Airplane Arms)
- **Đi bộ (Walk):** Lắc hông `bry = swing * 0.12`, nghiêng thân ngang `bdx = -swing * 0.045`, 2 tay hơi dang rộng `larz: 0.22`, `rarz: -0.22`.
- **Chạy nhanh (Run):** Tư thế dang tay chữ V `larz = 0.36 + |swing| * 0.12`, người chúi về phía trước `speedLean = Math.min(0.35, speed * 0.085)`.

#### Nhiệm vụ 2.3: Động lực học khung gầm 3D trên Root Group trong `StageActorManager.ts`
- **File:** `src/features/bonkimals/three/StageActorManager.ts`
- Khởi tạo góc: `actor.rig.group.rotation.set(0, actor.yaw, 0);`
- Áp dụng các vector động lực học lên `actor.rig.group`:
  - `rotation.z += cornerRoll + waddleRoll` (nghiêng khi bo cua + lắc lư theo bước chạy).
  - `rotation.x += fwdPitch - brakePitch` (chúi khi phóng nhanh + ngửa khi phanh ghì).
  - `position.y += waddleBounce` (nhún nảy bập bênh theo bước chân).
  - Khi `ko_fly`: Lộn nhào đa trục `rotation.x += timeSec * 14.0`, `rotation.z += timeSec * 7.0`.

#### Nhiệm vụ 2.4: Camera cận cảnh & Dutch Angle trong `StageCamera.ts`
- **File:** `src/features/bonkimals/three/StageCamera.ts`
- Giảm bán kính: `BASE_ORBIT_RADIUS = 9.8` (thay vì 10.4) giúp nhân vật to rõ, đầy đặn hơn ~10%.
- Dynamic Dutch Angle: `camera.rotation.z = bankRoll + shakeOffset.x * 0.08` giúp khung hình nghiêng nhẹ 1.5°–2.5° theo hướng di chuyển ngang của máy quay.

---

## 4. Ma Trận Kiểm Thử Xác Nhận (Verification Matrix)

| Hạng mục kiểm thử | Công cụ | Tiêu chí đạt |
| :--- | :--- | :--- |
| **Kiểm tra kiểu dữ liệu** | `tsc --noEmit` | **0 lỗi (Zero errors)** |
| **Kiểm tra quy chuẩn code** | `eslint` | **0 lỗi** |
| **Kiểm tra Unit & Integration** | `vitest run --run` | **78 suites / 551 tests PASS (100%)** |
| **Kiểm tra Production Build** | `vite build` | **Build thành công dưới 4s** |
| **Kiểm tra Playwright E2E Desktop** | `playwright test bonkimals-full-e2e` | Click nút bắt đầu trận thành công, vào sàn đấu 3D |
| **Kiểm tra Playwright E2E Online** | `playwright test bonkimals.spec.ts` | Host start trận đấu thành công qua ws/v2 mock |
| **Kiểm tra Playwright Mobile 320** | `playwright test --project=mobile-320` | Chuyển tab trận đấu và bấm Start không bị timeout |

---

## 5. Kết Luận & Hướng Dẫn Kế Tiếp
Bản kế hoạch này giải quyết triệt để 2 vấn đề lớn:
1. **Loại bỏ vĩnh viễn lỗi Timeout trên CI**: Đảm bảo quyền Host và trạng thái Ready không bị de-sync giữa React Auth, Socket State và Mock Data.
2. **Kích hoạt trọn vẹn cảm giác Party Animals**: Chuyển giao từ mô hình chuyển động phẳng sang mô hình vật lý phân lớp đa tầng kết hợp Chassis Group Dynamics và Cinematic Camera.
