# Kế Hoạch Tổng Thể (v8.0): Facelift Toàn Bộ Hệ Thống Game Nội Bộ & Nâng Cấp Bonkimals Chuẩn 3D Live Diorama 60fps

> **Ngày cập nhật:** 2026-11-16 (Bản v8.0 — Học hỏi trực quan từ giao diện 3D của *Birdie Bash*: chuyển sang kiến trúc **Live 3D Diorama Full-Viewport + Floating Side Panels**, nhân vật đứng trực tiếp giữa sân đấu 3D để xoay 360°, nâng cấp chất liệu Smooth Matte Toy Shader, và mở rộng chuẩn Facelift cho toàn bộ các game nội bộ: **Bonkimals**, **Anima Arena**, **Faction Survival**)  
> **Phạm vi:** `src/features/bonkimals/`, `src/features/anima-arena/`, `src/features/faction-survival/`, `src/components/Layout.tsx`, `src/routes/app-router.tsx`  
> **Trạng thái hiện tại:** **CHỈ CẬP NHẬT PLAN (Chưa thực thi code cho các hạng mục v8.0)**

---

## 1. Phân Tích Trực Quan Từ Giao Diện Mẫu (*Birdie Bash*) — Chuẩn Thiết Kế Mới Cho Toàn Bộ Game

Qua đối chiếu trực quan 2 màn hình của *Birdie Bash*, lý do giao diện đó tạo cảm giác "game thực thụ" ngay từ giây đầu tiên nằm ở **4 quy tắc thị giác cốt lõi**:

1. **Màn hình Đầu (`Title Screen`) = Sân Đấu 3D Sống Động Toàn Màn Hình (`Live 3D Diorama`):**
   - Không dùng hộp Card đóng khung đặt giữa màn hình che mất cảnh game.
   - Toàn bộ `100vw × 100dvh` là **cảnh sân đấu 3D đang chạy demo thật** (AI Bot tự chạy/tương tác ở hậu cảnh) với ánh sáng ấm áp, bối cảnh xung quanh (hàng rào, đèn dây, bệ khán giả, nước/khay gỗ).
   - **Cụm Trái:** Logo game nổi bật + 1 dòng tagline ngắn + **3–4 nút Pill bo tròn** gọn nhẹ (`Chơi với Bot`, `Tạo phòng`, `Vào phòng`, `Hướng dẫn`).
   - **Cụm Phải:** Bảng Top / Thông tin nhanh gọn ở góc phải trên, **để trống 60–65% vùng trung tâm** cho thế giới 3D tỏa sáng.

2. **Sảnh Phòng Chờ (`Inner Lobby`) = Nhân Vật Đứng Trực Tiếp Giữa Sân Đấu 3D + 2 Floating Side Panels:**
   - **Không nhốt nhân vật vào một ô hộp vuông `200×200px` nhỏ xíu.** Nhân vật đứng **toàn thân ngay chính giữa sân đấu 3D** (như *Yuzu* đứng giữa sân cầu lông), có bóng đổ mềm dưới chân và không gian sân phía sau.
   - Người chơi **kéo trực tiếp lên nhân vật ở giữa màn hình để xoay 360°** — không cần thanh slider, không badge góc, không dòng chú thích hướng dẫn, không nút `[Vui/Húc/Choáng/Thắng]` thừa thãi.
   - Hai bên trái/phải là **2 Bảng Nổi Bo Góc Mềm (`Floating Side Panels`)**:
     - **Panel Trái:** Lưới chọn Nhân vật/Thú bông (icon chân dung sạch + dấu check nhỏ góc trên) + Màu sắc + Phụ kiện + 1 dòng mô tả ngắn bên dưới.
     - **Panel Phải:** Chọn Chế độ chơi + **Chọn Bản đồ dạng Thumbnail trực quan (`2×3` hoặc `2×1`)** + Tùy chọn Kỹ năng + Nút **`Bắt đầu trận`**.

3. **Chất Liệu Nhân Vật 3D "Smooth Matte Toy / Vinyl" (Học Hỏi Tỉ Lệ Từ *Yuzu* & *Party Animals*):**
   - Tỉ lệ đầu tròn to (~1:1.2 với thân), mắt đen bóng có đốm sáng trắng (`catchlight`), má hồng elip nhẹ, tay chân ngắn bo tròn, trang phục/phụ kiện liền khối rõ nét (băng đô, vương miện, kính râm, quả quýt), đổ bóng mềm xuống mặt sân (`PCFSoftShadowMap` + `Contact Shadow`).
   - **Tuyệt đối không dùng model low-poly góc cạnh kiểu Quaternius.**

4. **Chuyển Động `60fps` Không Giựt Lag (`Zero-React-Jank`):**
   - Tách hoàn toàn vòng lặp game khỏi React `useState` (lỗi gây giựt lag `10Hz` ở `BonkimalsRoomPage.tsx` hiện tại).
   - Engine chạy `60Hz` ghi vào `renderStateRef`; **Three.js (3D mặc định)** và **2.5D Oblique Canvas (song song)** chạy trong `requestAnimationFrame` với nội suy hàm mũ (`1 - Math.exp(-18 * dt)`) + Client Input Prediction.

---

## 2. Wireframe Chuẩn Cho Toàn Bộ Hệ Thống Game (Áp Dụng Mô Hình *Birdie Bash*)

### 2.1. Màn Hình Đầu (`Title Screen` — `100vw × 100dvh`)
```
+-----------------------------------------------------------------------------------+
| [Trang chủ]                                    [Hồ sơ/Tên] [🔊] [Tài khoản/Top]   |
|                                                                                   |
|  +--------------------+                                    +-------------------+  |
|  |   Bonkimals       |                                    | TOP NGƯỜI CHƠI    |  |
|  |   (Logo nổi 3D)    |      ( NỀN TOÀN MÀN HÌNH 100%      | 1. Mochi    1,240 |  |
|  |   Party thú bông   |        LÀ SÂN ĐẤU 3D ĐANG CHẠY     | 2. Bơ       1,120 |  |
|  |                    |        AI BOT TƯƠNG TÁC DEMO       | 3. Xù         980 |  |
|  | [ Chơi với Bot   ] |        Ở PHÍA SAU 60FPS )          +-------------------+  |
|  | [ Tạo phòng mới  ] |                                                           |
|  | [ Mã phòng ] [Vào] |                                                           |
|  +--------------------+                                                           |
+-----------------------------------------------------------------------------------+
```

### 2.2. Sảnh Phòng Chờ Bên Trong (`Inner Lobby Studio`)
```
+-----------------------------------------------------------------------------------+
| [Trang chủ]   Phòng BOT-PARTY [Sao chép]            [3D | 2.5D] [🔊] [Rời phòng]  |
|                                                                                   |
| +--------------------+                                     +-------------------+  |
| | Chọn nhân vật      |                                     | CHẾ ĐỘ CHƠI       |  |
| | [Bơ] [Miu] [Mochi] |                                     | [Party Cup]       |  |
| | [Bếp][Cốm] [Xù]    |       NHÂN VẬT 3D TOÀN THÂN         | [Sàn Màu] [Đấu]   |  |
| | [Hạt Dẻ]   [Bự]    |       ĐỨNG TRỰC TIẾP GIỮA           |                   |  |
| |                    |       SÂN ĐẤU 3D THỰC TẾ            | BẢN ĐỒ (Thumb)    |  |
| | Màu: (•)(•)(•)(•)  |    (Kéo trực tiếp để xoay 360°)     | [Map 1]  [Map 2]  |  |
| | Phụ kiện:          |                                     | [x] Kỹ năng thú   |  |
| | [Không][👑][🕶][🎧]|                                     |                   |  |
| |                    |                                     | Thành viên (4/10) |  |
| | Bơ • Lướt mông 180°|                                     | [ Bắt đầu trận ]  |  |
| +--------------------+                                     +-------------------+  |
+-----------------------------------------------------------------------------------+
```
*(Trên màn hình Mobile `320px`: Cảnh 3D ở trên chiếm 45% chiều cao, 2 panel tự xếp gọn dạng tab `Nhân vật | Trận đấu` ở nửa dưới để không che nhân vật và không gây tràn ngang `scrollWidth <= innerWidth`.)*

---

## 3. Kế Hoạch Facelift Toàn Bộ Các Game Nội Bộ Trong Hệ Thống

*(Lưu ý: Game cầu lông [BirdieBashPage.tsx](file:///c:/laragon/www/platform-web/src/features/game-hub/pages/BirdieBashPage.tsx) giữ nguyên là chuyển link ngoài tới `https://birdiebash.pro.vn/` theo chỉ đạo trước đó.)*

| Game trong hệ thống | Đường dẫn | Thực trạng cần Facelift | Nâng cấp theo Chuẩn Mới (Live Diorama + Floating Panels) |
|---|---|---|---|
| **1. Bonkimals** *(Ưu tiên số 1)* | `/bonkimals*` | Đang dùng `CSS Grid` 2D phẳng, `10Hz` giật lag, Start screen là hộp Card giữa màn hình, Preview bị nhốt trong ô nhỏ. | - **Title Screen:** Nền 3D Live Diorama (Bot tự đẩy nhau trên sân 60fps) + Nút Pill góc trái.<br/>- **Lobby:** Nhân vật 3D đứng trực tiếp giữa sân để kéo xoay 360° + 2 Floating Panels.<br/>- **Arena:** Mặc định **3D Three.js (`44°`)** + Song song **2.5D Oblique Canvas 60fps**, 8 Tuyệt chiêu, 6 Map độc bản, Chaos Cards. |
| **2. Anima Arena** *(Facelift Wave 2)* | `/anima-arena*`, `/arena` | Giao diện lobby/start còn mang nhiều thẻ bảng quản trị, chưa tận dụng hết nền 3D đấu trường ngay từ màn hình đầu. | - **Title Screen:** Chiếu trực tiếp đấu trường 3D Anima Arena ở hậu cảnh (`100vw × 100dvh`), thu gọn menu Start thành cụm nút Pill góc trái.<br/>- **Lobby:** Đặt mô hình quái thú 3D trực tiếp giữa sàn đấu trường (kéo xoay 360°), gom bộ chọn quái thú & chế độ vào 2 Floating Panels mờ đồng bộ `src/theme.ts`. |
| **3. Faction Survival** *(Facelift Wave 3)* | `/games/faction-survival` | Giao diện chọn phe & vào trận còn mang dáng dấp dashboard/card truyền thống. | - **Title Screen:** Chiến trường 2.5D/3D thu nhỏ chạy giao tranh demo trực tiếp ở nền (`60fps`), cụm nút Start gọn bên trái.<br/>- **Lobby & HUD:** Dùng Floating Side Panels chọn Phe/Tướng + Thumbnail bản đồ, đồng bộ nút `Trang chủ` góc trái và ẩn thông số kỹ thuật thừa. |

---

## 4. Ngôn Ngữ Thiết Kế Hệ Thống & Nguyên Tắc Chống AI Cliché (`src/theme.ts`)

Kế thừa nhất quán từ **`src/theme.ts`** kết hợp `.agents/skills/frontend-design/SKILL.md`, `emil-design-eng/SKILL.md`, `impeccable/SKILL.md`:
- **Floating Panel Surfaces:** Dark `rgba(15, 23, 42, 0.84)` + `backdrop-filter: blur(12px)` + viền `1px solid rgba(255,255,255,0.12)`; Light `rgba(255, 255, 255, 0.90)` + `backdrop-filter: blur(12px)` + viền `1px solid rgba(203, 213, 225, 0.85)`.
- **Màu nhấn & Typography:** Primary `#38bdf8`/`#0369a1`, Secondary `#2dd4bf`/`#0f766e`, font `"Inter"`, `borderRadius: 16–20` cho Floating Panels và `999px` (pill) cho nút Start chính; `transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1)`, không lạm dụng global glow.
- **Anti-AI-Cliché:** Không thanh kéo `0°–359°`, không badge góc `015°`, không nút `[Vui/Húc/Choáng/Thắng]`, không tag tính cách tiếng Anh (`BOUNCY/SLY...`), không chú thích xoay thừa, hạn chế emoji rải rác.

---

## 5. Chi Tiết Gameplay Độc Bản & 6 Bản Đồ Của Bonkimals (Giữ Nguyên Từ v7.0)

- **8 Linh vật = 8 Tuyệt chiêu riêng (`Skill E`):** `bo` (Bơ — Lướt Mông 180°), `miu` (Miu — Vồ Nhanh), `mochi` (Mochi — Nhảy Lò Xo), `bep` (Bếp — Quạc Sóng Âm 360°), `com` (Cốm — Phồng Má Phản Đòn), `bong` (**Xù** — Cuộn Tròn Bông Xù), `hatde` (Hạt Dẻ — Quýt Vỏ Trơn), `bu` (Bự — Dậm Chân Rung Sàn). Có công tắc bật/tắt `Kỹ năng Thú` ở phòng chờ.
- **Khắc phục nhược điểm *Party Animals*:** Thoát choáng chủ động (`Active Mash`), Thẻ biến số phút chót (`Chaos Cards` ở 25s cuối), `Ghost Toy` cho người bị loại, và 6 phụ kiện đầu (`none`, `crown`, `sunglasses`, `headphones`, `sprout`, `ribbon`) + tiếng kêu Synth riêng.
- **6 Bản đồ độc bản (có Thumbnail chọn trong Panel Phải):**
  - *Color Rush:* `gummy_spring_box` (Băng chuyền kẹo) & `tet_candy_tray` (Khay Mứt Tết Đài Sen).
  - *Plushie Knockout:* `steaming_dimsum_table` (Xửng Hấp Bánh Bao) & `floating_ducky_tub` (Đảo Phao Vịt Vàng).
  - *Gummy Candy Rush:* `boba_milk_tea_factory` (Tiệm Trà Sữa Trân Châu) & `toy_train_station` (Sân Ga Tàu Hỏa Đồ Chơi).

---

## 6. Lộ Trình Thực Thi & Ma Trận Kiểm Tra Trạng Thái Hoàn Thành (`State Verification`)

### WAVE 1 — Bonkimals (Ưu tiên triển khai trước)
- **PHASE 1 (Live Diorama Title Screen & Floating Lobby):**
  - *Task 1.1 (`BonkimalsLobbyPage.tsx`):* Thay Card giữa màn hình bằng **Live 3D Arena Diorama** nền `100vw × 100dvh` (Bot demo chạy phía sau) + Cụm nút Pill góc trái + Bảng Top góc phải.
  - *Task 1.2 (`BonkimalsRoomPage.tsx`, `Plushie360Preview3D.tsx`):* Nhân vật đứng **trực tiếp giữa sân đấu 3D** (không nhốt trong box nhỏ), kéo trực tiếp để xoay 360° theo quán tính; 2 Floating Side Panels hai bên (có Thumbnail map, không slider/chú thích thừa/nút `[Vui/Húc/Choáng/Thắng]`/tag `BOUNCY`).
- **PHASE 2 (Engine 60fps & Dual Renderer `3D Mặc Định ⇄ 2.5D Oblique Canvas`):**
  - *Task 2.1 (`plushie3DBuilder.ts`, `useRenderMode.ts`):* Dựng 8 thú 3D Smooth Matte Toy (`MeshPhysicalMaterial` + `sheen`, mắt có catchlight, má hồng, phụ kiện, bước chân lạch bạch `Waddle`, `Contact Shadow`, `disposePlushie3DRig`). Mặc định `'3d'` (fallback `'2.5d'` nếu tắt WebGL).
  - *Task 2.2 (`BonkimalsArena3D.tsx` + nâng cấp Arena `2.5D Oblique Canvas 60fps`):* Tách hoàn toàn khỏi React `useState`; chạy `requestAnimationFrame` đọc `renderStateRef` với nội suy hàm mũ (`1 - Math.exp(-18 * dt)`) + Client Input Prediction (**0% giật lag**). Camera phối cảnh `44°` cho 3D và `scaleY = 0.72` + cạnh gạch `14px` cho 2.5D Canvas.
- **PHASE 3 (`partyPhysicsEngine.ts` 60Hz, 8 Skills, 6 Maps, Chaos Cards & AI Bot):**
  - Hoàn thiện mô phỏng `60Hz` cho đủ 3 mode + `Party Cup` 3 hiệp + thoát choáng chủ động + `Ghost Toy` + AI Bot.
- **PHASE 4 (Đồng bộ Cá nhân hóa & HUD trận đấu):**
  - Truyền `selectedPlushieId`, `selectedColor`, `selectedAccessory` vào 3D, 2.5D Canvas và `ResultsPodium`.

### WAVE 2 — Facelift Anima Arena *(Faction Survival đã nghỉ hưu theo `AGENTS.md`)*
- **PHASE 5 (`Anima Arena` Facelift):** Đưa đấu trường 3D làm nền Live Diorama cho màn hình Start/Lobby, đặt quái thú 3D đứng trực tiếp trên sàn trung tâm để xoay 360°, gom chọn tướng/chế độ vào 2 Floating Side Panels theo `src/theme.ts`.

### Bổ Sung Bắt Buộc Từ `UX_IMPROVEMENT_PLAN.md` (v2.0 — Chuẩn Party Animals)
- **PHASE 6 (Animation Click Chuột, Kích Thước Thú & Hitstop):**
  - Áp dụng **Client-Side Action Latch** (`260–420ms`) cho `punch_l`/`punch_r` (LMB tap), `grab` (LMB hold), `kick` (RMB), `dropkick` (Space+RMB), `headbutt` (Wheel) trong `StageActorManager.ts` + `PlushieAnimationController.ts` + `rigPoseMath.ts` để tay/chân vung rõ biên độ `< 16ms` không bị ghi đè bởi `idle`/`walk`.
  - Thay `rig.group.scale.setScalar(0.75)` cố định bằng `SPECIES_VISUAL_SCALE` (`0.86–1.04`, trung bình `0.92`) kèm Hitstop `45ms` và đồng bộ cử động tay/chân sang `ObliqueArena25D.tsx`.
- **PHASE 7 (Thanh Progress Bar "Người & Chó" — `BonkimalsProgressBar.tsx`):**
  - Xây dựng thanh tiến độ có **Người & Chú Chó Bơ (Corgi)** chạy/đuổi nhau trên track bo tròn, có dấu chân, bụi khói, mốc milestone, trạng thái `stalled` khi lag mạng, ăn mừng `100%`, tương tác click "Gâu!", hỗ trợ Dark/Light & `prefers-reduced-motion`.
  - Tích hợp vào màn hình vào trận (`BonkimalsRoomPage.tsx`), chuyển hiệp (`PartyCupManager.tsx`) và `BonkimalsTutorialModal.tsx`.

### Cổng Kiểm Tra Nghiệm Thu Cuối Cùng (`GATE-1` → `GATE-11`)
1. **GATE-1:** Title Screen hiển thị Live 3D Diorama toàn màn hình + nút Pill góc trái, `0` hộp Card che giữa sân.
2. **GATE-2:** Lobby đặt nhân vật toàn thân trực tiếp trên sân 3D; kéo trực tiếp xoay 360° mượt + click-to-boop phản hồi; không có slider/chú thích thừa/nút `[Vui/Húc/Choáng/Thắng]`; Panel phải có Thumbnail map.
3. **GATE-3 (60fps Zero-Jank & Click-to-Animate):** Di chuyển chạy trong `requestAnimationFrame` đọc `renderStateRef`, không gọi React `setState` mỗi frame; click LMB/RMB/Space+RMB thấy rõ tay/chân vung có lực ở cả 3D và 2.5D; kích thước thú đạt chuẩn `0.86–1.04`.
4. **GATE-4 (`3D ⇄ 2.5D` & WebGL Recovery):** Chuyển đổi tức thì giữa 3D phối cảnh `44°` và 2.5D Oblique Canvas không lỗi WebGL/Console, không rò rỉ VRAM, không reset điểm/timer.
5. **GATE-5 (Gameplay Độc Bản):** 8 tuyệt chiêu `Skill E`, thoát choáng chủ động, `Chaos Cards`, 3 mode, 6 map, `Party Cup` hoạt động đầy đủ với Bot.
6. **GATE-6 (Progress Bar Người & Chó):** `BonkimalsProgressBar` hoạt động mượt ở `0%–100%`, trạng thái `stalled`, ăn mừng đích đến và tôn trọng `prefers-reduced-motion`.
7. **GATE-7 (Responsive, Edge Cases & Theme):** `320×568` & `1280×800` không cuộn ngang (`scrollWidth <= innerWidth`), đẹp ở cả Light và Dark mode; reset sạch input khi `window.blur`/`visibilitychange`.
8. **GATE-8:** `npm run check:deps` & `npm run typecheck` (`0` lỗi).
9. **GATE-9:** `npm run lint` sạch `0` errors, `0` warnings.
10. **GATE-10:** `npm test -- --run` & `npm run build` pass 100%.
11. **GATE-11:** Backend Rust CI (`cargo fmt --check`, `cargo clippy -D warnings`, `cargo test --workspace`, `wasm32` check) pass 100%.

---

## 7. Nguồn Tham Khảo Kỹ Thuật & Asset 3D Chuẩn (Đã Xác Minh)

| Hạng mục | Nguồn & Đường dẫn | License | Mục đích áp dụng |
|---|---|---|---|
| **Multiplayer 3D + Interpolation 60fps** | [iErcann/Notblox](https://github.com/iErcann/Notblox) & [MavonEngine/Core](https://github.com/MavonEngine/Core) | Open Source | Mẫu `LERP`/`SLERP` + Playback Buffer nội suy từ `10Hz–20Hz` lên `60fps`. |
| **Three.js + TypeScript Physics** | [Sean-Bradley/Three.js-TypeScript-Boilerplate](https://github.com/Sean-Bradley/Three.js-TypeScript-Boilerplate) | MIT | Mẫu kết nối Three.js scene với WebSocket state. |
| **Props Mini-Game 3D (`.glb`)** | [KayKit Mini-Game Variety Pack](https://kaylousberg.itch.io/kay-kit-mini-game-variety-pack) & [KayKit GitHub](https://github.com/KayKit-Game-Assets) | **CC0 1.0** | Đạo cụ đồ chơi, bục thưởng, vũ khí 3D bo tròn. |
| **Đạo cụ Đồ Ăn & Khối Sân 3D (`.glb`)** | [Kenney.nl](https://kenney.nl) (*Food Kit*, *Platformer Kit*) | **CC0 1.0** | Đạo cụ đồ ăn cho *Xửng Bánh Bao*, *Trà Sữa*, *Khay Mứt Tết*. |
| **Model Nhẹ Cho Three.js** | [Poly.pizza](https://poly.pizza/) *(Lọc `CC0`)* | **CC0** / CC-BY | Model `.glb` nhẹ (tránh Quaternius góc cạnh; nhân vật chính dùng `plushie3DBuilder.ts` bề mặt mịn). |
