# Bonkimals – Đấu Trường: Master Plan & Checklist

Phạm vi: **chỉ game Bonkimals đấu trường** (knockout arena kiểu Party Animals). Các mini-game khác (Color Rush, Gummy Candy Rush) đưa vào backlog/ẩn.
Code: `platform-web/src/features/bonkimals` (+ `platform-api/games/bonkimals`).

## 0. Hiện trạng (đã khảo sát)
| Vấn đề | Nguyên nhân khả nghi | File |
|---|---|---|
| Màn game đen/xanh navy (ảnh: "Hiệp 1/6", không thấy thú/sân) | Stage 3D không render: lỗi WebGL/context, canvas size 0, wasm `bm_sim` không load, snapshot rỗng (phòng `BOT-PARTY`), hoặc camera không nhìn tới actor | `three/BonkimalsStage.tsx`, `StageActorManager.ts`, `StageCamera.ts`, `useRoomMatchLoop.ts`, `snapshotToLiveFrame.ts` |
| Nút Nhảy/Tát/Tóm L/Tóm R/Đá bay/Chiêu/Đỡ + joystick luôn hiện | HUD touch hiển thị cho mọi thiết bị | `VirtualJoystick.tsx`, `MatchHudOverlay.tsx`, `BonkimalsRoomPage.tsx` |
| Chưa thấy animation | `PlushieAnimationController` / `PlushieRigV2` chưa được nối với state action từ snapshot, hoặc actor không hiển thị | `three/animation/*`, `rigPoseMath.ts`, `PlushieRigV2.ts` |
| Thú xấu, chói | HEAD thêm nhiều đèn (`StagePipeline.ts`: Hemisphere 0.92 + Key 1.18 + Rim 0.52; `Plushie360Preview3D.tsx` 3 đèn), shader fur/rim/subsurface | `StagePipeline.ts`, `shaders/chunks/*`, `PlushieFurMaterial.ts` |

> [!NOTE]
> Commit `9189916` là bản refactor trước khi HEAD thêm ~14k dòng (stage pipeline, rig V2, wasm, shader). Nó chứa `PlushieMaterial.ts`, `plushie3DBuilder.ts`, `corgiSculptBuilder.ts`, `plushieSculptMath.ts`, `PlushieAvatar.tsx` bản đơn giản hơn → dùng làm **nguồn model/silhouette/màu**, còn rig/animation/netcode giữ code hiện tại.

## 1. Quyết định thiết kế (chốt)
- **Điều khiển Web (desktop)**: bàn phím + chuột, KHÔNG nút click trên màn hình, KHÔNG joystick.
- **Mobile (touch only)**: joystick + nút; chỉ bật khi `pointer: coarse` + có touch. Web desktop tuyệt đối ẩn.
- **Bảng phím PC chuẩn Party Animals (Keyboard & Mouse)**:
  | Hành động | Phím/chuột |
  |---|---|
  | Di chuyển (Move) | `W, A, S, D` (kèm phím mũi tên dự phòng) |
  | Nhảy (Jump) | `Spacebar` |
  | Chạy (Run / Sprint) | Giữ `Left Shift` |
  | Đấm (Punch) | `Chuột trái` (Left Click — bấm nhanh) |
  | Đá (Kick) | `Chuột phải` (Right Click) |
  | Húc đầu (Headbutt) | `Click chuột giữa / Cuộn chuột` (Middle Click / Scroll; `C` dự phòng trackpad) |
  | Nắm / Giữ đồ (Grab) | `Giữ Chuột trái` |
  | Thả vũ khí (Drop Weapon) | `F` |
  | Leo trèo (Climb) | `Giữ Chuột trái + Spacebar` |
  | Ném (Throw) | `Giữ Chuột trái + nhấn Chuột phải` |
  | Bay đá (Drop Kick) | `Spacebar + Chuột phải` |
  | Lăn né đòn (Commando Roll) | `Giữ Left Shift + Click chuột giữa` (hoặc `Shift + Cuộn chuột` / `Shift + C`) |
  | Chiêu đặc biệt (Skill Bonkimals) | `R` |
  | Emote wheel | `V` / `Tab` / `T` (`1–6`) |
  | Hướng camera / nhắm | Chuột di (pointer-lock) |
  | Menu / Pause | `Esc` |
- Hiển thị hint phím nhỏ ở góc dưới (key-cap icon), không click được.

## 2. Flow màn hình (học Party Animals)
```mermaid
flowchart LR
 A[Splash/Home] --> B[Lobby chính]
 B --> C[Tạo/Join phòng]
 B --> D[Chơi nhanh/Bot]
 B --> E[Tủ đồ/Chọn thú]
 C --> F[Phòng chờ]
 D --> F
 F --> G[Chọn map/luật]
 F --> H[Countdown]
 H --> I[Trong trận]
 I --> J[Kết thúc hiệp]
 J --> I
 J --> K[Kết quả/Podium]
 K --> F
 K --> B
```
Tổng **10 màn hình/overlay**:

| # | Màn hình | Chức năng | Hiển thị |
|---|---|---|---|
| 1 | Home (`/bonkimals`) | Vào game, nút Chơi nhanh / Tạo phòng / Nhập mã / Tủ đồ / Hướng dẫn | Diorama 3D thú idle nền, logo, 5 nút lớn |
| 2 | Lobby/Rooms list | Danh sách phòng, lọc, mã phòng | Card phòng: tên, số người, map, trạng thái |
| 3 | Chọn thú (Roster) | Xem 360°, màu, phụ kiện, chỉ số | Thú xoay, turntable, thanh stat, chọn màu |
| 4 | Phòng chờ | Host đổi map/số hiệp/bot, ready, chat/emote | 2–8 slot thú đứng bục, tên, ready, mã phòng copy |
| 5 | Cài đặt phòng | Map, số hiệp (bo3/5), thời gian, bot, chaos cards | Panel (`LobbySettingsPanel`) |
| 6 | Tutorial (45s) | Hướng dẫn phím WASD/chuột, thử trên sân tập | Overlay + khu tập có target dummy |
| 7 | Countdown | 3-2-1-BONK! | Camera pan quanh sân, thú xuất hiện từ spawn |
| 8 | Trong trận (HUD) | Chơi | Sân 3D ở giữa; trên: Hiệp x/y + timer; trái: danh sách người + điểm/KO; dưới: thanh stamina/grab, key hints; tên + vòng HP/độ "bonk" trên đầu thú; kill-feed phải |
| 9 | Giữa hiệp | Điểm hiệp, chaos card chọn | Banner + 3 lá bài buff/debuff |
| 10 | Kết quả | Podium, huy hiệu, Chơi lại/Về phòng | 3 thú trên bục, confetti, bảng điểm |

Pause menu (Esc): Tiếp tục / Cài đặt (âm thanh, độ nhạy, đồ hoạ) / Rời.

## 3. Thú & gameplay
- Roster 6–8 thú (corgi, mèo, gấu, thỏ, …): thân tròn chibi, tay chân ngắn, plush matte.
- Mỗi thú khác nhau **nhẹ**: tốc độ, trọng lượng, tầm đấm, chiêu đặc biệt (không phá cân bằng).
- Cơ chế (giống Party Animals): ragdoll vật lý, tát/đấm tay L/R, tóm & ném, đá bay, đỡ, nhảy, lăn, bị bonk → văng/choáng; thắng = đẩy đối thủ ra khỏi sân/hết HP; thắng hiệp theo KO.
- Vũ khí/prop rơi tuỳ map (đã có `WeaponAttachmentLoader`).
- Map: bouncy_arena, cotton_peaks, gummy_plains, marshmallow_maze, sweet_canyon, velvet_valley – mỗi map có hazard riêng.
- Bot AI cho `BOT-PARTY`: di chuyển tới địch, tát, tóm, né mép sân.

## 4. Checklist thực hiện (theo thứ tự ưu tiên)

### Phase A – Sửa màn hình đen (chặn mọi thứ, làm đầu tiên)
- [x] A1. Mở `/bonkimals/rooms/BOT-PARTY`, log console: lỗi WebGL, wasm, socket, shader compile.
- [x] A2. Xác nhận `<canvas>` có kích thước > 0 và renderer.render được gọi mỗi frame.
- [x] A3. Xác nhận snapshot có players; nếu rỗng → sửa spawn/bot/phòng `BOT-PARTY` (API `games/bonkimals`).
- [x] A4. Xác nhận `StageActorManager` tạo actor, vị trí nằm trong frustum `StageCamera`.
- [x] A5. Thêm fallback: nếu WebGL lỗi → báo lỗi rõ ràng + chuyển `ObliqueArena25D` (2.5D) thay vì màn đen.
- [x] A6. Nền sân/skybox/sàn có màu sáng, không để clear color navy đặc.
- [x] A7. Thêm overlay "Đang tải…" + error boundary cho stage.
- [x] A8. Test Playwright: vào phòng bot → canvas có pixel khác nền (screenshot diff) + ≥2 thú hiện.

### Phase B – Input web/mobile
- [x] B1. Hook `useDeviceInputMode()`: `desktop | touch` (matchMedia `(pointer: coarse)` + `ontouchstart`).
- [x] B2. Ẩn `VirtualJoystick` + nút góc phải dưới trên desktop; chỉ render ở `touch`.
- [x] B3. Map phím/chuột theo bảng §1 trong `useBonkimalsInput.ts` (mousedown/up L/R, contextmenu preventDefault, giữ = grab).
- [x] B4. Hint key-cap component, hiển thị theo thiết bị.
- [x] B5. Cập nhật `BonkimalsTutorialModal` theo phím mới; bỏ chữ "click nút".
- [ ] B6. Cho phép rebind phím trong Cài đặt (tuỳ chọn, giai đoạn sau).
- [x] B7. Unit test input: key → InputFrame đúng bit; không phát action khi focus ở input text.

### Phase C – Animation theo hành động
- [x] C1. Bảng state→clip: idle, run, jump-up/fall/land, punch-L, punch-R, grab-L/R (giữ), throw, kick, block, special, hit-react, stun, KO-fly, win, lose, emote.
- [x] C2. Nối `action flags` trong snapshot → `PlushieAnimationController` (blend/crossfade 0.08–0.15s).
- [x] C3. Procedural: squash & stretch khi nhảy/đáp, nghiêng thân theo vận tốc, đuôi/tai spring (VerletSpringSolver), tay vung theo hướng đấm.
- [x] C4. VFX: bonk star, bụi chạy, shockwave khi trúng, trail đá; hit-stop 60ms + camera shake nhẹ.
- [x] C5. Âm thanh khớp từng action (đã có audio engine).
- [x] C6. Tool debug: panel dev chọn clip để xem từng animation.
- [x] C7. Test: mỗi action phát đúng clip (unit test controller).

### Phase D – Thú đẹp (base `9189916`)
- [x] D1. `git show 9189916:<file>` trích `plushie3DBuilder.ts`, `corgiSculptBuilder.ts`, `plushieSculptMath.ts`, `PlushieMaterial.ts` làm nguồn hình dáng/màu; so sánh screenshot 9189916 vs HEAD.
- [x] D2. Port geometry/silhouette 9189916 vào pipeline hiện tại, giữ `PlushieRigV2` (bone/rig).
- [x] D3. Rig: xác định bone chuẩn (root, hip, spine, head, ear L/R, arm L/R, leg L/R, tail), weight sạch, không xuyên mesh.
- [x] D4. **Tắt đèn gây chói**: bỏ rim light + key mạnh; chỉ giữ 1 ambient/hemisphere ~0.6 + 1 directional dịu ~0.7; tắt specular, rim.glsl, subsurface glow, bloom; material `MeshStandard` roughness 0.9, metalness 0.
- [x] D5. Fur shells: tắt hoặc giảm (hiệu năng + nhìn đỡ rối); dùng texture vải/ stitch nhẹ.
- [x] D6. Mặt: mắt to bóng nhỏ, miệng cười cong, má hồng; blink + biểu cảm theo state (hit → mắt X).
- [x] D7. Tai/đuôi mượt: spring damping, giới hạn góc.
- [x] D8. Mỗi thú: palette 3–4 màu, outline nhẹ (inverted hull) để dễ đọc trên sân.
- [x] D9. LOD: thú xa dùng mesh thấp, 60fps với 8 thú trên laptop.
- [x] D10. Visual regression screenshot cho 6–8 thú (idle, run, punch).

### Phase E – Màn hình & flow
- [x] E1. Home mới (diorama + 5 nút).
- [x] E2. Rooms list + tạo/join bằng mã, copy mã.
- [x] E3. Roster chọn thú (`Plushie360Preview`) + lưu lựa chọn.
- [x] E4. Phòng chờ: slot thú đứng bục, ready, host settings, thêm/xoá bot.
- [x] E5. Countdown + camera intro.
- [x] E6. HUD trận: scoreboard, timer, health/bonk ring trên đầu thú, kill-feed, stamina; ẩn HUD thừa.
- [x] E7. Giữa hiệp + chaos card.
- [x] E8. Kết quả podium + replay vào phòng.
- [x] E9. Pause menu + cài đặt âm thanh/đồ hoạ/độ nhạy.
- [x] E10. Loại bỏ/ẩn Color Rush, Gummy Candy khỏi flow chính.

### Phase F – Gameplay & cân bằng
- [x] F1. Bot AI (di chuyển, tát, tóm, né rìa, hồi phục).
- [x] F2. Tinh chỉnh vật lý (`partyPhysicsEngine`, `bm_sim` wasm): lực tát, knockback, trọng lượng, ma sát.
- [x] F3. Chỉ số 6–8 thú + chiêu đặc biệt.
- [x] F4. Hazard/prop theo map; spawn vũ khí.
- [x] F5. Luật thắng hiệp/trận, điểm, respawn.
- [x] F6. Multiplayer: prediction/interpolation ổn định, ping thấp, reconnect.

### Phase G – Hoàn thiện & phát hành
- [x] G0. Đồng bộ bảng phím + combo PC chuẩn Party Animals (Chuột trái đấm/giữ nắm, Chuột phải đá, Chuột giữa/cuộn húc đầu, F thả vũ khí, Left Shift chạy, combo Giữ LMB+Space leo, Giữ LMB+RMB ném, Space+RMB bay đá, Shift+MMB lăn né) vào `useBonkimalsInput.ts`, `DesktopKeyHints.tsx`, `BonkimalsTutorialModal.tsx`, và `PartyPhysicsEngine`.
- [x] G1. Camera: bám sau lưng thú kiểu Party Animals (orbit follow), zoom động, không che.
- [x] G2. Nhạc nền + SFX hoàn chỉnh.
- [x] G3. Hiệu năng: 60fps, tối đa draw call, preset Low/Med/High.
- [x] G4. E2E Playwright: home→phòng→vào trận→kết quả.
- [x] G5. Test trình duyệt Chromium desktop + mobile touch emulation (Playwright); Edge/Firefox/Safari chạy thủ công khi phát hành.
- [ ] G6. Deploy Vercel (`hipppo.vercel.app`) + kiểm tra trên production.

## 5. Mốc & thứ tự
1. **A** (hết màn đen) → 2. **B** (input) → 3. **D** (thú đẹp, tắt đèn) → 4. **C** (animation) → 5. **E** (màn hình) → 6. **F** → 7. **G** (+ đồng bộ combo PC Party Animals).
Mỗi phase kết thúc bằng screenshot + test để xác nhận.

## 6. Quyết định đã chốt
- **Mapping chuột & combo PC (chuẩn Party Animals)**:
  - Cơ bản: `W, A, S, D` di chuyển; `Spacebar` nhảy; `Giữ Left Shift` chạy; `Chuột trái` đấm (bấm) / giữ để nắm-giữ đồ (Grab); `Chuột phải` đá (Kick); `Click chuột giữa / Cuộn chuột` húc đầu (`C` dự phòng trackpad); `F` thả vũ khí (Drop Weapon).
  - Combo: `Giữ Chuột trái + Spacebar` leo trèo (Climb); `Giữ Chuột trái + nhấn Chuột phải` ném (Throw); `Spacebar + Chuột phải` bay đá (Drop Kick); `Giữ Left Shift + Click chuột giữa` lăn né đòn (Commando Roll).
  - Đồng bộ vào `useBonkimalsInput.ts`, `DesktopKeyHints.tsx`, `BonkimalsTutorialModal.tsx`, `PartyPhysicsEngine` ngay ở Wave 4 (sau Wave 3).
- **Số thú**: 8 thú, chỉ chế độ đấu trường. Color Rush và Gummy Candy Rush ẩn khỏi flow.
- **Camera (theo Party Animals)**: góc nhìn thứ ba sau lưng thú, chuột xoay camera tự do (pointer-lock), thú quay mặt theo hướng camera khi di chuyển, WASD tính theo hướng camera. Có zoom nhẹ, tránh va chạm tường, và khi hiệp bắt đầu có intro camera quét sân. Thêm task: `StageCamera.ts` chuyển từ góc nghiêng cố định sang orbit follow camera (Phase G1).
