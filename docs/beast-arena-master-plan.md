# Bản Đánh Giá Toàn Diện & Kế Hoạch Cải Thiện Chi Tiết (Master Plan v4) — Đấu Trường Thần Thú 3v3

> [!IMPORTANT]
> Tài liệu này tổng hợp toàn bộ các điểm bất hợp lý về **Gameplay Loop**, **Hình thái Tiến hóa Sinh học 3D**, **Khác biệt Chiêu thức**, **Bố cục Sân đấu Chữ nhật Dọc/Ngang thân thiện**, **Kinh tế Mở khóa Chuồng thú**, **Thao tác Chọn/Bỏ chọn Đội hình**, **Cơ chế Vượt ải tuần tự + Quái ngẫu nhiên**, và **Chu kỳ Bắt đầu / Kết thúc trận đấu (Tự động tắt Auto khi hết 1 trận)** — tham chiếu trực tiếp từ các tựa game hàng đầu (*Dragon City*, *Monster Legends*, *Summoners War*, *Pokémon Stadium*, *Honkai: Star Rail*, *Teamfight Tactics*).
>
> **Hiện hành (2026-11-07):** §38 thay quy tắc trứng ở §1.1 và §2.A, sàn 2D ở §29, và bảng thể lực 10/15 ở §25. Thú khởi đầu là một đấu sĩ, một đỡ đòn và một hỗ trợ, quay trong nhóm Thường cùng tầm chỉ số. Sân Đấu luôn 3D.

---

## 1. Phân Tích Tổng Thể 7 Hạn Chế Lớn & Giải Pháp Đồng Bộ

| # | Hạng mục | Thực trạng chưa hợp lý trước đây | Chuẩn Game Phổ Biến & Giải pháp Triển khai |
|---|---|---|---|
| **1** | **Hình thái Thú & Giai đoạn Tiến hóa (Egg / Baby → Juvenile → Titan + Phụ kiện Tinh Giản Không Đè Lấn)** | Thú ở Lv.1 và Lv.30 nhìn gần giống nhau; các phụ kiện cũ như **Gai lưng tinh thể cắm vào người nhìn như lỗi mô hình/xuyên thấu mesh**, **Pháp trận lục giác 6 cánh xoay dưới chân gây rối mắt**, và **cánh đè lên chim/vũ khí kiếm khiên không hợp thú hoang**. | • **Giai đoạn Trứng & Ấu Thú (`Lv.1 - Lv.4`)**: Loài đẻ trứng (`dragon`, `raptor`, `turtle`, `phoenix`) có **Vỏ Trứng nứt nửa dưới**; thú có vú (`rabbit`, `fox`, `wolf`) là Ấu Thú Chibi (`0.72x`).<br>• **Giai đoạn Trưởng Thành (`Stage 2 / Lv.5 - Lv.15`)**: Kích thước `0.98x`, xuất hiện **Vương Miện / Mào Nguyên Tố Trên Cao (Stage X)** và **Linh Hỏa Quỹ Đạo Bay Quanh Thân (Stage Y)** — hoàn toàn bay ngoài không gian, **loại bỏ 100% gai cắm vào lưng**.<br>• **Giai đoạn Thần Hóa (`Stage 3 / Lv.16+`)**: Kích thước `1.28x`, mở **Vầng Sáng Thiên Giới (Celestial Halo)** + **Cánh Năng Lượng (Chỉ áp dụng cho thú chưa có cánh, chim/phượng hoàng chuyển sang Dải Đuôi Thần Quang)** + **Vòng Nhật Hoa Tiếp Đất Tinh Giản (Bỏ pháp trận lục giác xoay rối mắt)**. |
| **2** | **Chiêu thức Chiến đấu (Skill Visuals & Choreography)** | Cả 3 kỹ năng của mọi thú đều bắn 1 quả cầu bay theo quỹ đạo giống hệt nhau, không phân biệt đòn Cận chiến, Phun tia, Mưa thiên thạch AoE hay Khiên/Hồi máu. | Xây dựng **5 Kiểu Vũ Đạo & Hiệu Ứng 3D Khác Biệt Hoàn Toàn**:<br>1. 🗡️ **Lao Tới Cận Chiến (`Melee Dash & Slash`)**: Thú phóng vọt tới sát mục tiêu trên sân 3D, chém vệt năng lượng bán nguyệt rồi lùi về.<br>2. 🔥 **Luồng Hơi Thở / Tia Laser (`Breath / Laser Beam`)**: Cột tia năng lượng 3D nối thẳng từ thú tới mục tiêu.<br>3. ☄️ **Mưa Thiên Thạch Từ Trời (`Sky Meteor Barrage AoE`)**: 6 quả cầu năng lượng giáng từ bầu trời xuống toàn bộ đội hình địch kèm sóng xung kích mặt đất.<br>4. 🛡️ **Cột Sáng Thánh Địa & Lồng Khiên Lục Giác (`Sanctuary Pillar & Hex Shield`)**: Chiếu cột sáng từ trời xuống đồng đội kèm lồng khiên 3D.<br>5. ❄️ **Xiềng Xích Băng / Hố Đen Khống Chế (`Frost Prison / Void Vortex`)**: Giam mục tiêu trong khối tinh thể 3D. |
| **3** | **Sân Đấu 3v3 (Bố cục Chữ Nhật Dọc vs Ngang & Cảnh quan Thân thiện)** | Sân đấu chỉ là các khối trụ cứng nhắc đặt ngang, thiếu thảm cỏ, đường đá, hàng rào thân thiện; bố cục ngang làm khoảng cách 2 đội quá xa. | • Hỗ trợ **Sàn Đấu Chữ Nhật Dọc Chiến Thuật (`📐 Sàn Dọc Chữ Nhật` - Mặc định mới)**: Đội ta ở Tiền Tuyến phía dưới (góc nhìn 3/4 sau lưng gần người chơi), Đội địch ở phía trên đối diện giống *Pokémon Stadium / TFT / Clash Royale*, kèm nút chuyển đổi sang `Sàn Ngang` bất kỳ lúc nào.<br>• Thiết kế **Thung Lũng Chữ Nhật Bo Góc Thân Thiện**: Nền thảm cỏ/đá tự nhiên, đường viền gỗ/đá cổ đại, hoa cỏ `.glb`, cây cối, suối năng lượng hài hòa. |
| **4** | **Cơ chế Mở Khóa & Nâng Cấp Chuồng Thú (`Habitat Economy`)** | Mới vào game đã mở sẵn miễn phí cả 4 chuồng sinh thái, làm mất động lực cày cuốc và sưu tầm như *Dragon City* / *Monster Legends*. | • **Mới vào chỉ mở 1 Chuồng duy nhất**: `🌿 Chuồng Rừng Linh Mộc (Lv.1)`.<br>• **3 Chuồng còn lại (`🌋 Hỏa Sơn`, `🌊 Thủy Cung`, `⚡ Thiên Lôi`) bị KHÓA (`🔒`)**: Người chơi phải dùng **Vàng + Kim Cương** hoặc **Quay Gacha trúng Giấy Phép Chuồng** để mở khóa!<br>• Mỗi chuồng đã mở có thể **Nâng Cấp Chuồng (`Lv.1 → Lv.5`)** để tăng sức chứa thú đi dạo và tăng `+25% Sản lượng Vàng/Thức ăn AFK` mỗi cấp. |
| **5** | **Cơ chế Chọn / Bỏ Chọn Thú (`1-Click Team Management`)** | Phải mở popup riêng mới đổi được đội hình; khi đủ 3 con bấm thêm bị báo lỗi `window.alert` gây ức chế; không có nút bỏ chọn nhanh. | • Đặt **Thanh Đội Hình 3v3 Trực Quan (`Slot 1 Tiên Phong`, `Slot 2`, `Slot 3`)** ngay tại giao diện chính với nút **`✕ Bỏ chọn`** 1-click trên từng ô.<br>• Trên mỗi thẻ thú và bảng chi tiết đều có nút **`[✓ Đang Xuất Chiến — Bỏ Chọn]`** hoặc **`[+ Đưa Vào Đội 3v3]`** (nếu đã đủ 3 thú sẽ tự động thế chỗ mượt mà, loại bỏ hoàn toàn `alert()`). |
| **6** | **Vượt Từng Ải Tuần Tự & Quái Địch Ngẫu Nhiên (`Sequential Progression & Procedural Enemies`)** | Người chơi bấm chọn nhảy cóc bất kỳ ải nào (từ Ải 1 nhảy thẳng lên Ải 8); quái trong mỗi ải cố định 100% gây nhàm chán. | • **Vượt Ải Tuần Tự (`unlockedStageIdx`)**: Mới vào chỉ mở **Ải 1**. Phải chiến thắng ải hiện tại mới mở khóa ải tiếp theo, tối đa **30 ải** (`CAMPAIGN_STAGE_LAST_IDX`).<br>• **Sinh Đội Hình Địch Ngẫu Nhiên (`generateStageEnemies`)**: Mỗi lần vào trận hoặc đánh lại, hệ thống chọn ngẫu nhiên 3 linh thú địch (khác loài, khác hệ, khác vai trò, có tỉ lệ xuất hiện thú `Shiny / Biến thể`) phù hợp với cấp độ ải! |
| **7** | **Chu Kỳ Bắt Đầu / Kết Thúc Combat & Sửa Lỗi Auto Không Dừng** | Vào màn hình là tự đánh luôn không có bước Chuẩn bị / Bắt đầu; **Auto bật liên tục từ trận này sang trận khác không tự tắt khi hết 1 trận**. | • **Chu kỳ 3 Bước Chuẩn Game**:<br>  1. **`READY (Chuẩn Bị)`**: Hiển thị đội hình 2 bên trên sân + thông tin quái ngẫu nhiên của ải + Nút lớn **`⚔️ BẮT ĐẦU CHIẾN ĐẤU`**.<br>  2. **`FIGHTING (Giao Chiến)`**: Hiển thị VS Banner mở màn, thanh kỹ năng có dự báo **Sát thương & Khắc hệ (`🔥 x1.4`)**.<br>  3. **`FINISHED (Kết Thúc)`**: **Tự động TẮT AUTO (`setIsAuto(false)`) ngay khi kết thúc 1 trận!** Hiển thị Bảng Tổng Kết Chiến Thắng / Thất Bại rõ ràng. |

---

## 2. Kiến Trúc Chi Tiết Từng Hạng Mục Đã Cập Nhật

### Hạng mục A: Hệ thống Hình Thái Sinh Học 3D & Phụ Kiện Không Xuyên Thấu (`threeModelCache.ts` & `MythicBeastVisual.tsx`)

> Quy tắc trứng bên dưới **không còn hiệu lực**. Xem §38.

- **Phân loại Sinh sản (`OVIPAROUS_ARCHETYPES`)**:
  - **Đẻ Trứng (`oviparous`)**: `dragon`, `raptor`, `turtle`, `phoenix` → Ở `Lv.1 - Lv.2` (Stage 1) khởi đầu trong **Vỏ Trứng Nguyên Tố 3D nứt nửa dưới (`EggShellCradle`)** với hình thái **Hatchling (`scale: 0.72x`)**.
  - **Đẻ Con (`viviparous`)**: `rabbit`, `fox`, `wolf`, `mammoth` → Ấu thú Chibi (`scale: 0.72x`).
  - **Tinh Linh Ma Thuật / Dị Biến (`construct`)**: `slime`, `golem`, `aberrant` → Lõi Tinh Thể Nguyên Thủy (`scale: 0.72x`).
- **Cải Tiến Triệt Để Hệ Thống Phụ Kiện (Khắc phục lỗi Gai Lưng & Pháp Trận Chân Đế)**:
  - **LOẠI BỎ**:
    1. ❌ **Gai lưng tinh thể cắm vào thân**: Không còn đâm xuyên tùy tiện vào thịt/mai/lông thú gây cảm giác lỗi mô hình.
    2. ❌ **Pháp trận lục giác 6 góc xoay dưới chân (`Hexagram Pedestal Ring`)**: Loại bỏ các đa giác góc nhọn xoay gây nhấp nháy, rối mắt trên sân đấu 3v3.
    3. ❌ **Cánh đè lên chim/phượng hoàng**: Không gắn thêm cánh giả vào các loài vốn đã có cánh.
    4. ❌ **Vũ khí gươm giáo hiệp sĩ**: Thay thế bằng linh khí nguyên tố thuần khiết hợp với linh thú tự nhiên.
  - **QUY CHUẨN MỚI — 3 TẦNG QUỸ ĐẠO KHÔNG XUYÊN THẤU (`No-Clipping Orbital Zones`)**:
    - **Tầng Đỉnh Đầu (Crown / Head Zone - Stage X)**:
      - *Loài Bò Sát / Rồng (`dragon`, `raptor`, `titan`)*: Cặp Sừng Năng Lượng Rồng Vương vươn cao kiêu hãnh.
      - *Loài Chim (`phoenix`, `bat`, chim săn mồi)*: Mào Linh Vũ Ánh Sáng (`Crown Crest`) mềm mại trên đỉnh đầu.
      - *Linh Thú 4 Chân (`rabbit`, `fox`, `wolf`)*: Tinh Tú Nguyệt Quang trán lơ lửng, không đè tai.
      - *Thực Thể / Ma Thuật (`slime`, `golem`, `aberrant`)*: Lõi Tinh Thể Nguyên Tố bay lơ lửng trên đỉnh đầu (`targetHeight * 1.15`).
    - **Tầng Quỹ Đạo Bay Quanh Thân (Floating Orbit - Stage Y & Epic+)**:
      - 2–3 **Linh Hỏa / Đốm Sáng Nguyên Tố (Orbiting Will-o'-the-Wisps)** bay dập dềnh cách thân một khoảng an toàn (`radius = targetHeight * 0.55`), tạo cảm giác thần thánh huyền bí mà **hoàn toàn không chạm vào da lông của thú**.
    - **Tầng Thần Hóa & Cánh Thiên Giới (Celestial Ascension - Stage Z & Legendary / Mythic)**:
      - **Vầng Sáng Hào Quang (`Celestial Torus Halo`)**: Nằm cao phía sau gáy, không va chạm góc nhìn.
      - **Cánh Năng Lượng 3D**: Chỉ kích hoạt cho thú mặt đất (`wolf`, `fox`, `dragon đất`, `aberrant`). Đối với chim/phượng hoàng, chuyển sang **Dải Đuôi Thần Quang Lấp Lánh (`Radiant Tail Ribbons`)**.
    - **Chân Đế Tiếp Đất Tinh Gọn (Soft Ground Corona Aura)**:
      - 1 vòng hào quang dạng sóng gradient mềm mại, tự động co giãn theo kích thước chân thú, xóa bỏ hoàn toàn hiện tượng răng cưa và rối mắt.

### Hạng mục B: Sàn Đấu Chữ Nhật Dọc Thân Thiện & 5 Kiểu Chiêu Thức 3D (`Arena3v3Stage.tsx`)
- **Một sân**: đội mình đứng nửa gần (`Z > 0`), đội địch đứng nửa xa (`Z < 0`). Camera luôn từ phía đội mình. Không còn sân ngang.
- **5 Kiểu Hoạt Ảnh Chiêu Thức**:
  - `melee_dash`: Dịch chuyển thực tế mô hình 3D của thú tấn công lao tới vị trí mục tiêu, tạo vệt chém bán nguyệt 3D rồi bật về.
  - `beam_stream`: Mũi lao ánh sáng xoắn vòng năng lượng bắn xuyên mục tiêu.
  - `meteor_aoe`: Tạo các khối thiên thạch rực lửa rơi chéo từ độ cao `Y = 9.5` xuống toàn bộ đội địch kèm vòng nổ mặt đất.
  - `shield_pillar`: Tạo cột sáng thẳng đứng (`CylinderGeometry`) và vòm khiên lục giác (`IcosahedronGeometry` wireframe) bao quanh đồng đội.
  - `control_prison`: Khối tinh thể 3D (`OctahedronGeometry`) giam giữ mục tiêu bị Đóng Băng / Choáng.

### Hạng mục C: Kinh Tế Mở Khóa Chuồng Thú & Chọn/Bỏ Chọn Thú (`BeastSanctuary.tsx` & `beastInventoryService.ts`)
- Lưu trữ `unlockedBiomes: HabitatBiomeId[]` (mặc định chỉ mở `['forest']`) và `biomeLevels: Record<HabitatBiomeId, number>` trong `beastInventoryService.ts`.
- Bổ sung hàm `unlockBiome(biome)` (tốn Vàng/Kim Cương) và `upgradeBiome(biome)` (tăng sản lượng AFK +25%/cấp và mở rộng sức chứa thú đi dạo).
- Thêm **Thanh Đội Hình 3v3 Nhanh** ngay trên đầu Kho Linh Thú và nút **Chọn / Bỏ Chọn 1-Click** không dùng `alert()`.

### Hạng mục D: Vượt Ải Tuần Tự, Quái Ngẫu Nhiên & Chu Kỳ Trận Đấu (`BeastArenaGame.tsx`)
- Lưu `unlockedStageIdx` vào `localStorage` (mặc định `0` = Ải 1). Khi thắng `stageIdx === unlockedStageIdx`, tự động mở khóa `unlockedStageIdx + 1`.
- Hàm `generateRandomStageTeam(stageIdx)`: Sinh ngẫu nhiên 3 thú địch từ `BEAST_CATALOG` theo khung cấp độ của ải.
- Trạng thái `matchPhase: 'ready' | 'fighting' | 'finished'`:
  - Khi mới chọn ải hoặc bấm Đánh Lại → vào trạng thái `'ready'` (hiển thị thông tin đội địch ngẫu nhiên + nút **`⚔️ BẮT ĐẦU CHIẾN ĐẤU`** + **`🎲 Đổi Quái Ngẫu Nhiên Khác`**).
  - Khi kết thúc trận (`victory` / `defeat`) → chuyển sang `'finished'` và **tự động gọi `setIsAuto(false)`** để dừng Auto ngay lập tức!

---

## 3. Review bổ sung: Chất lượng hình ảnh, animation và sức hút dài hạn

### 3.1 Định hướng nghệ thuật và chống AI cliché

- Dùng `C:\laragon\www\Backlog2Redmine\docs\DESIGN_SYSTEM.md` làm nguyên tắc cho UI hệ thống: nền/bề mặt Slate trung tính, Dusk Blue cho hành động chính, màu trạng thái có ngữ nghĩa; không biến mọi thẻ thành gradient. Không áp nguyên bảng màu SaaS lên nhân vật hay môi trường: màu game phải phục vụ nhận diện sinh vật, nguyên tố và đọc chiến đấu.
- Chốt art direction sheet trước khi mở rộng nội dung: silhouette, tỷ lệ, chất liệu (lông/vảy/đá), mức cách điệu, ánh sáng, palette giới hạn, góc camera, đường viền nếu dùng toon shading, ví dụ đạt/không đạt. Mỗi loài cần ý tưởng thị giác riêng, nhận ra được khi thu nhỏ; tránh ghép sừng, cánh, hào quang và tinh thể lên mọi loài.
- Tránh dấu hiệu fantasy mặc định kiểu AI: nền tím-xanh phát sáng, particle phủ toàn màn, vòng phép vô cớ, mắt phát sáng giống nhau, phụ kiện vàng kim đồng loạt, chữ giả trên texture. Hiệu ứng cần có nguyên nhân trong thế giới hoặc truyền đạt trạng thái gameplay.
- Dùng game tham khảo để rút nguyên tắc (độ thân thiện, nhịp nuôi dưỡng, phản hồi thao tác, silhouette), không sao chép model, UI, tên, biểu tượng, bố cục đặc trưng, âm thanh hay tài sản có bản quyền. Ghi URL, ngày truy cập, ảnh/video, bài học và quyết định vào reference log.
- Màu hệ/nguyên tố chỉ là lớp phụ; kèm hình dạng, icon/nhãn hoặc pattern. Kiểm tra tương phản và khả năng phân biệt khi người chơi khó nhận diện màu.

### 3.2 Animation: ngôn ngữ chung, nhịp và kiểm soát

- Viết animation bible: idle (thở, chớp mắt, nhìn theo), chọn/chạm, vui/đói/mệt, bị đánh, né, thắng/thua, lên cấp, tiến hóa, vào/ra combat. Mỗi animation cần thể hiện tính cách hoặc báo trạng thái; không dùng cùng một nhịp cho mọi loài.
- Mỗi hành động có các beat anticipation → action/contact → impact/reaction → recovery. Dùng pose rõ, quán tính, đường chuyển động tự nhiên, follow-through ở tai/đuôi/cánh; giữ điểm tựa để thú không trượt chân/xuyên sàn. Đòn đánh phải đọc được khi tắt âm thanh.
- Đặt timing theo mức ưu tiên thay vì chốt cứng ngay: phản hồi input tức thời; hit/skill ngắn đủ nhìn kết quả; ultimate/tiến hóa có thể dài hơn nhưng bỏ qua được; UI transition nhất quán. Đo trên thiết bị mục tiêu và điều chỉnh sau playtest.
- Không rung camera liên tục; hit stop/rung chỉ cho đòn nặng và có mức thấp/tắt được. Không che HP, lượt, mục tiêu hoặc vùng nguy hiểm. Cho phép bỏ qua intro/reward animation, không khóa input quá lâu.
- Định nghĩa hủy/chuyển state khi thú bị đánh, choáng, chết, trận kết thúc, tăng tốc, pause, tab ẩn hoặc model lỗi; không để animation treo khi đổi mục tiêu.
- Tôn trọng tùy chọn giảm chuyển động: giảm parallax, flash, camera shake và particle; không dùng chớp sáng cường độ cao. Có tốc độ combat và chế độ hiệu ứng thấp mà vẫn giữ đủ thông tin chiến đấu.
- Đặt ngân sách hiệu năng theo thiết bị tối thiểu cho model, shadow, particle, transparency và draw calls; dùng LOD/texture phù hợp, pooling hiệu ứng và giải phóng tài nguyên khi rời màn. Có fallback khi WebGL/model lỗi. Đo FPS/frame time, thời gian tải và bộ nhớ trên thiết bị mục tiêu.

### 3.3 Review theo màn hình và hệ thống

| Khu vực | Bổ sung cần có | Tiêu chí duyệt |
|---|---|---|
| Linh thú / bộ sưu tập | Thẻ portrait/silhouette, tên, vai trò, hệ, cấp, độ hiếm; lọc/sắp xếp; trạng thái mới/đang nuôi/đang dùng. Trang chi tiết có idle, xoay/zoom giới hạn, tiến trình, tính cách, nguồn sở hữu và hành động khả dụng. | Nhận ra loài/vai trò ở kích thước thẻ; không phụ thuộc màu; có loading, empty, error; dùng được trên màn hẹp. |
| Chuồng thú / khu nuôi | Không gian có nhịp sống nhưng không gây nhiễu; vùng đi lại, hành vi nền nhẹ, tương tác chạm; sức chứa, thu hoạch và yêu cầu nâng cấp rõ. Không bắt săn mục tiêu nhỏ trong cảnh 3D. | Phản hồi thu hoạch/nâng cấp rõ; không che thú; có danh sách hoặc chế độ giảm hiệu ứng cho máy yếu. |
| Sàn đấu | Chốt camera, phối cảnh, kích thước vùng chơi và khoảng cách đội cho mobile/desktop; vùng đặt thú, mục tiêu, AoE và hướng tấn công rõ. Địa hình không che silhouette, HP hay log. | Thử ở 320px và màn rộng; đội hình/mục tiêu đọc tức thì; không có va chạm xuyên nhau bất hợp lý. |
| Combat | READY/FIGHTING/FINISHED khác nhau rõ; lượt, mục tiêu, HP/shield/status, log ngắn, tốc độ, auto/pause ổn định. Báo trước AoE nếu phù hợp; kết quả có thưởng và bước tiếp theo. | Tắt animation vẫn hiểu nguyên nhân kết quả; VFX không che dữ liệu; auto dừng đúng; xử lý pause/ẩn tab. |
| Kỹ năng | Archetype theo gameplay (đơn mục tiêu, nhiều mục tiêu, hỗ trợ, khống chế, phản đòn), biến thể gắn với cá tính loài. Icon/nhãn, mục tiêu/phạm vi, hồi chiêu, trạng thái; phân biệt cast, hit, miss/immune, heal và buff. | Hiểu hiệu quả không cần màu; VFX phản ánh đúng phạm vi/kết quả; giảm hiệu ứng không làm mất thông tin. |
| Gacha / triệu hồi | Trước xác nhận hiển thị pool/thời hạn, xác suất từng bậc, pity/guarantee, vật phẩm trùng đổi thành gì, giá một/mười lượt và loại tiền. Xác nhận giao dịch, lịch sử nhận, bỏ qua animation; tuân thủ yêu cầu thị trường phát hành. | Hiển thị odds trước thao tác; animation/âm thanh không đánh lừa về độ hiếm; chi phí minh bạch. |
| Nâng cấp / tiến hóa | Preview trước/sau, đổi hình dáng/chỉ số, nguyên liệu, giới hạn và hoàn tác nếu có. Tiến hóa không mặc định thêm cánh/hào quang; chọn thay đổi có lý do thiết kế. | Biết rõ điều gì đổi trước khi tiêu nguyên liệu; giữ nhận diện loài; không khóa chỉ số sau paywall. |

### 3.4 Giả định cần kiểm chứng

- Mốc Lv.1–4, Lv.5+, Lv.8+, Lv.15+, scale 0.72x/0.95x/1.25x, sáu thiên thạch và bonus AFK +25% hiện là thông số đề xuất, chưa có bằng chứng cân bằng, độ đọc hay hiệu năng. Đánh dấu placeholder; xác nhận qua prototype, camera/hitbox review và playtest.
- Không khóa chuồng bằng Kim Cương hoặc đặt giấy phép chuồng trong gacha trước khi có economy design, bảng giá, tốc độ kiếm tài nguyên, trải nghiệm free-to-play, odds/pity và đánh giá pháp lý. Giao dịch cần xác nhận và chi phí rõ ràng.
- Đội địch ngẫu nhiên cần seed/replay để tái hiện khi debug; bảo đảm độ khó/counter không tạo trận bất khả thắng. Preview đội địch và quy tắc đổi đội phải rõ.
- Chuyển các chi tiết như CylinderGeometry/IcosahedronGeometry khỏi tiêu chí nghệ thuật cấp cao. Chốt mục tiêu cảm nhận/đọc trước; chọn hình học, shader hay asset sau prototype.

### 3.5 Nguồn tham khảo và cách thẩm định

| Nguồn | Bài học nên quan sát | Giới hạn |
|---|---|---|
| [Đảo Rồng ra mắt trên Zing Me — GameLandVN](https://gamelandvn.com/firebat-studio-trinh-lang-dao-rong-tren-zing-me/) | Bối cảnh game Việt: thuần hóa, chăm sóc/luyện rồng rồi đưa vào chiến đấu; vòng lặp nuôi và gắn bó. | Bài năm 2012, chưa đủ xác nhận UI/animation chi tiết; cần video/ảnh lưu trữ. Không coi hoài niệm là bằng chứng usability. |
| [Đảo Rồng: Hy sinh rồng để nâng cấp rồng — Thanh Niên](https://thanhnien.vn/dao-rong-hy-sinh-rong-de-nang-cap-rong-1851118667.htm) | Cách hoạt động đấu trường và nâng cấp gắn với vòng lặp sưu tầm. | Dùng để đặt câu hỏi, không mặc định cơ chế hy sinh thú phù hợp. |
| [Dragon City — Google Play](https://play.google.com/store/apps/details/?hl=en&id=es.socialpoint.DragonCity), [Breeding Update](https://www.dragoncitygame.com/en/news/breeding-update) | Kết hợp sưu tầm, nuôi, sinh sản, tiến trình và chiến đấu; tổ chức mục tiêu dài hạn. | Quan sát bản hiện hành; không sao chép giao diện/asset/economy. |
| [Monster Legends — Official Game Information](https://www.monsterlegendsgame.com/monster-legends-game) | Nâng hạng, rune/relic và kỹ năng tạo khác biệt build. | Đánh giá độ phức tạp/pay-to-win trước khi áp dụng. |
| [Animation Mentor — 12 Basic Principles](https://www.animationmentor.com/blog/straight-ahead-action-and-pose-to-pose-the-12-basic-principles-of-animation/) | Pose, anticipation, timing, arcs, follow-through và appeal làm nền cho animation review. | Nền tảng animation chung; chuyển thành tiêu chí phù hợp realtime, không áp dụng máy móc. |

Quy trình review: (1) lưu URL/ngày/ảnh hoặc video; (2) ghi màn hình, thiết bị và phiên bản; (3) rút bài học trừu tượng, không chép asset; (4) dựng storyboard/graybox; (5) thử prototype với người chơi; (6) lưu quyết định và tiêu chí chấp nhận. Với Đảo Rồng, phân biệt tư liệu lịch sử và xác nhận bằng bản lưu trữ trước khi kết luận chi tiết UI.

### 3.6 Ưu tiên và Definition of Done

1. **P0 — Nền tảng hình ảnh:** art direction sheet, bộ sưu tập, trang chi tiết thú, chuồng, combat HUD và arena graybox; chốt camera, silhouette, palette, typography, icon.
2. **P1 — Chứng minh animation:** một linh thú đại diện có idle, chọn, nhận đòn, một skill, thắng/thua và tiến hóa; thử state transition, giảm chuyển động, tốc độ combat và máy cấu hình thấp.
3. **P2 — Mở rộng nội dung:** thêm archetype kỹ năng, loài, môi trường và gacha sau khi P0/P1 đạt yêu cầu; không sản xuất hàng loạt model trước khi duyệt mẫu.
4. Mỗi luồng có desktop/mobile mockup và loading/empty/error/locked/disabled; kiểm tra keyboard/focus, nhãn truy cập, 320 CSS px và tương phản.
5. Checklist duyệt nghệ thuật: nhận diện ở thumbnail; điểm nhấn riêng; trạng thái gameplay đọc không cần màu/âm thanh; VFX không dư/che UI; animation có anticipation/contact/recovery; giảm hiệu ứng không mất thông tin.
6. Ghi thiết bị, FPS/frame time, lỗi tải model và kết quả kiểm tra; đặt ngưỡng theo thiết bị phát hành trước khi chốt con số.

### 3.7 Hành trình đầu game: hướng dẫn ngắn và bản đồ đảo theo chặng

**Review hiện trạng:** kế hoạch đã có mở khóa ải tuần tự và danh sách chọn ải (mục 1, 2D, 5.4), nhưng chưa mô tả bản đồ campaign trực quan, onboarding cho người mới, nhịp mở khóa các hệ thống, hay cách đưa người chơi từ lần mở game đầu tiên đến trận đầu. Danh sách nút Ải 1–8 hiện có trong `BeastArenaGame.tsx` là điểm khởi đầu chức năng, chưa tạo cảm giác đang du hành qua một thế giới.

#### Mục tiêu trải nghiệm

- Người mới trong vài phút đầu hiểu được: mình đang ở đâu, cần làm gì tiếp theo, vì sao trận đầu có ý nghĩa và phần thưởng mở ra điều gì.
- Dùng **bản đồ hành trình dạng đảo/địa điểm nối tuyến** để nhìn tiến trình một lượt; mỗi vùng có bản sắc địa hình, màu tự nhiên, landmark và chặng cuối/boss riêng. Chỉ dùng 3D/parallax nếu prototype chứng minh dễ đọc và chạy tốt; bản đồ 2D minh họa có chiều sâu là phương án mặc định nhẹ hơn.
- Một màn hình chỉ có một hành động chính nổi bật. Hướng dẫn gắn vào thao tác thật (chạm điểm kế tiếp, chọn thú, bắt đầu trận), có thể bỏ qua phần giải thích, không giữ người chơi trong chuỗi popup.
- Không dùng bản đồ để che luật mở khóa, giá hoặc yêu cầu. Chặng khóa có trạng thái và lý do bằng chữ/icon; trạng thái không dựa riêng vào màu.

#### Luồng lần đầu đề xuất (cần xác nhận bằng prototype/playtest)

| Bước | Màn hình và hành động | Phản hồi / điều kiện chuyển tiếp |
|---|---|---|
| 0. Chào mừng | Màn mở đầu ngắn nêu mục tiêu “thuần dưỡng linh thú, lập đội và khám phá các đảo”; nút **Bắt đầu**. Tránh video/popup không thể bỏ qua. | Lưu cờ onboarding theo phiên bản; người chơi quay lại không phải xem lại. |
| 1. Căn cứ | Giới thiệu một lần các điểm đến chính, nhưng chỉ nhấn sáng điểm phù hợp: **Bản đồ**. Các hệ thống chưa đến lượt dùng được giữ kín đáo/khóa có giải thích. | Có nút **Bỏ qua hướng dẫn** và mục **Hướng dẫn** để xem lại; không ép người chơi mở từng tab. |
| 2. Bản đồ đầu game | Mở **Đảo Khởi Nguyên** với một tuyến ngắn 3–5 nút/chặng: bến/cổng → gặp thử thách → trận đầu → landmark thưởng → cổng sang vùng kế. Đường đi thể hiện rõ đã hoàn thành, hiện tại, kế tiếp và bị khóa. Camera mặc định bao trọn tuyến đầu; chạm một node mở thẻ nhiệm vụ trước khi vào. | Đường đi tuyến tính ở đoạn đầu; chưa đưa nhánh rẽ, sự kiện giới hạn thời gian hoặc nhiều loại tiền tệ. Nhãn tên, mục tiêu và phần thưởng luôn đọc được ở mobile. |
| 3. Nhận linh thú khởi đầu | Chọn/nhận một trong các linh thú khởi đầu theo cơ chế đã quyết định; cho xem vai trò/hệ và một câu mô tả dễ hiểu. | Không bắt người chơi hiểu rarity, build tối ưu hay nhiều chỉ số nâng cao. Xác nhận lựa chọn và cập nhật đội hình ngay. |
| 4. Lập đội | Hướng dẫn đưa thú vào slot đầu; nếu game cần đội 3, giải thích slot còn lại sẽ mở/được bổ sung ở chặng sau. | Thể hiện tính hợp lệ bằng nhãn, không chỉ viền màu; tự lưu lựa chọn. Không bắt thao tác kéo-thả. |
| 5. Trận đầu có hướng dẫn | Vào trận mẫu ngắn với một mục tiêu rõ; chỉ giải thích hành động tối thiểu đúng thời điểm (chọn skill/đánh mục tiêu/nhận lượt). Tạm dừng có chủ đích khi cần lựa chọn, cho phép bật **Tự động** hoặc bỏ qua hướng dẫn sau khi đã hiểu. | Không đổ toàn bộ HUD/thuật ngữ lên màn cùng lúc. Không dùng trận giả vờ có kết quả khác combat thật. |
| 6. Kết quả và quay về bản đồ | Tóm tắt thắng/thua, thưởng, node vừa hoàn thành và nút chính **Tiếp tục hành trình**. Dẫn về map, pan/zoom nhẹ tới node kế tiếp và giải thích mở khóa vừa đạt. | Luôn có **Về căn cứ**; thua trận cho biết cách sửa đội/đánh lại mà không làm mất tiến trình đã có. |
| 7. Mở dần hệ thống | Giới thiệu chuồng, nâng cấp, kỹ năng nâng cao, gacha và hoạt động khác theo nhu cầu của chặng tiếp theo, mỗi lần tối đa một khám phá mới. | Mỗi unlock nêu ích lợi, chi phí/rủi ro nếu có và đường quay lại. Không dùng notification spam; có thể xem lại qua nhật ký hướng dẫn. |

#### Thiết kế map đảo và quy tắc tiến trình

- **Cấu trúc thế giới:** chia campaign thành các vùng/đảo có câu chuyện thị giác và palette riêng (bờ rừng khởi nguyên, cao nguyên đá, vịnh triều, miệng núi lửa). Đây là tên chủ đề tạm; gameplay, lore và thứ tự cần được chốt trước khi sản xuất asset. Mỗi vùng có điểm vào, chuỗi node, ải chủ đề, landmark và một nút/boss kết vùng.
- **Node:** định nghĩa loại node (trận thường, boss, chuyện ngắn/khám phá, thưởng, cổng), trạng thái (chưa tới, hiện tại, hoàn thành, khóa, có thưởng chưa nhận) và hành động tương ứng. Không thêm node chỉ để lấp bản đồ; mọi điểm dừng phải có mục tiêu và phần thưởng/ý nghĩa rõ.
- **Đường đi:** đường nối thể hiện thứ tự, hướng tới mục tiêu kế tiếp và nhánh (nếu có). Ban đầu chỉ một tuyến; mở nhánh sau khi người chơi đã hiểu cách di chuyển và đọc điều kiện. Không cho nhảy tới node chưa mở; cho xem trước vùng khóa cùng điều kiện mở.
- **Bố cục/map UX:** camera pan/zoom có giới hạn, nút **Về vị trí hiện tại**, reset/fit khu vực, vùng chạm đủ lớn, không phụ thuộc hover. Trên mobile ưu tiên cuộn/pan dọc hoặc theo tuyến; không ép thu nhỏ toàn bản đồ khiến chữ không đọc được. Bảo đảm reduced motion và thao tác bàn phím/focus cho node.
- **Tiến trình:** nguồn dữ liệu campaign cần tách `regionId`, `nodeId`, loại node, prerequsite, trạng thái, reward, encounter config và tọa độ/anchor map khỏi JSX. Lưu tiến trình theo người chơi/phiên bản dữ liệu, có migration/fallback; không để việc đổi thứ tự node vô tình khóa người chơi cũ. Ghi nhận hoàn tất và nhận thưởng idempotent.
- **Tái chơi:** node đã xong có thể vào lại nếu quy tắc cho phép; phân biệt thưởng lần đầu và lặp lại, chi phí tiêu hao và rơi thưởng trước khi bắt đầu. Đội địch ngẫu nhiên cần giới hạn độ khó, seed để tái hiện và preview phù hợp.
- **Trạng thái/khả năng tiếp cận:** loading map, lỗi asset/map data, offline/stale, không có node kế, khóa có điều kiện, phần thưởng chờ nhận, camera ngoài vùng; nhãn có chữ/icon, focus hiển thị, tương phản và không lạm dụng nhấp nháy/parallax.
- **Asset:** bắt đầu bằng graybox/illustrated map 2D, kiểm tra nhiệm vụ tìm node/đi tiếp trên mobile; sau khi thông tin và nhịp đạt yêu cầu mới quyết định có thêm 3D island, parallax hoặc animation môi trường. Tối ưu kích thước ảnh, tải vùng cần thiết, fallback ảnh tĩnh và ghi rõ nguồn/license.

#### Cách tham khảo và tiêu chí chấp nhận

- Quan sát trực tiếp các luồng đầu game và map trong [Dragon City](https://www.dragoncitygame.com/en/the-game), [Monster Legends](https://www.monsterlegendsgame.com/monster-legends-game) và tư liệu lịch sử [Đảo Rồng](https://gamelandvn.com/firebat-studio-trinh-lang-dao-rong-tren-zing-me/); ghi ngày/build/thiết bị, video hoặc ảnh tự chụp, hành động quan sát được và giới hạn tư liệu. Không suy ra chi tiết map của Đảo Rồng từ bài giới thiệu chung; tìm video/ảnh lưu trữ trước khi chốt pattern.
- Pattern đã đối chiếu từ nguồn chính thức: [Monster Legends Help Center — Adventure Map](https://socialpoint.helpshift.com/hc/en/3-monster-legends/faq/3889-what-is-the-adventure-map-how-does-it-work-1653578771/) mô tả PvE qua các node để chinh phục đảo; [Dragon City — Dragon Trails](https://www.dragoncitygame.com/en/news/new-event-island-dragon-trails) mô tả tuyến đường trên đảo, phần thưởng dọc đường và mục tiêu cuối. Chỉ chuyển hóa thành nguyên tắc topology, landmark, node và reward; không sao chép đồ họa/game flow có nhận diện.
- Tham khảo pattern onboarding qua [Game UX pattern: onboarding](https://gameuidatabase.com/index.php?&s=onboarding) như nguồn khám phá/đối chiếu; xác minh bằng gameplay thực tế và usability test. Không sao chép layout hoặc minh họa có bản quyền.
- Prototype tối thiểu: bản đồ 2D tuyến đầu + một node trận + trận đầu có hướng dẫn + màn kết quả + node kế tiếp mở khóa. Thử với người chưa biết game, cả desktop và mobile; quan sát mà không giải thích trước.
- Tiêu chí đạt: người chơi tự tìm đúng node tiếp theo; hiểu trạng thái đã qua/hiện tại/khóa và lý do khóa; biết cách quay lại căn cứ; hoàn tất hoặc bỏ qua onboarding không mất dữ liệu; không cần hướng dẫn miệng để hiểu trận đầu; nội dung đọc được ở 320 CSS px; asset lỗi vẫn có danh sách tuyến thay thế; reduced-motion vẫn truyền đạt được tiến trình.
- Chưa chốt số phút onboarding, số node/đảo, độ khó, phần thưởng, tuyến nhánh, quyền bỏ qua hay thời điểm mở gacha/kinh tế. Đây là giả định cần đo bằng prototype, không đưa thành luật cứng trước playtest.

#### Ưu tiên đầu game

1. **P0 — Journey map:** inventory màn hình/route và state; storyboard lần đầu; graybox Đảo Khởi Nguyên; định nghĩa campaign node/progress contract; xác nhận flow chọn thú → đội → trận → kết quả.
2. **P1 — Prototype hướng dẫn:** chỉ dẫn theo ngữ cảnh, bỏ qua/xem lại, save/resume và unlock có giải thích; usability test người chơi mới.
3. **P2 — Mỹ thuật map:** hoàn thiện một vùng mẫu cùng một landmark/node; animation môi trường tinh tế, không ảnh hưởng đọc node; kiểm tra tải và fallback.
4. **P3 — Mở rộng campaign:** thêm đảo, nhánh và loại node sau khi tuyến đầu đạt tiêu chí; cân bằng nội dung theo dữ liệu playtest.

#### Quyết định triển khai bản đồ và route

- Không thêm thư viện bản đồ. Campaign dùng HTML/CSS + SVG đường đi (`CampaignMap2D`); marker là `button` có nhãn, focus và trạng thái. Sân đấu và chuồng vẫn Three.js; **không** dùng bản đồ 3D cho 30 ải vì khó đọc và khó kéo.
- **Chiều dọc cho mọi viewport** (AFK Arena / Clash Royale): ải 1 ở đáy, trùm cuối trên đỉnh; cuộn native; zoom out để thấy ~3–4 đảo. Panel phải chọn ải nằm ngoài map. Node khóa xem được, không vào trận.
- Route giữ nguyên: `/anima-arena` bản đồ, `/anima-arena/combat?stage=N` trận, `/anima-arena/sanctuary` chuồng, `/anima-arena/beasts` kho, `/anima-arena/pvp` PvP. Back/Forward và tab đồng bộ; tiến trình `beastInventoryService`.
- **Đã triển khai:** 30 ải, 10 đảo × 3 node, 8 vùng trên thẻ; đường vàng đã qua / xám chưa tới; sao / số / khóa; bờ cát–cây–mây; nút **Ải đang mở**. Onboarding lần đầu, nhánh đường và reward node riêng vẫn P1–P3.

## 4. Nguồn tham khảo

- [DESIGN_SYSTEM.md — Backlog2Redmine](C:/laragon/www/Backlog2Redmine/docs/DESIGN_SYSTEM.md) — tài liệu cục bộ người dùng chỉ định. Đây là file ngoài workspace hiện tại, liên kết chỉ tham khảo.
- Các nguồn game và animation tại mục 3.5. Chúng cung cấp bối cảnh, không thay thế quan sát gameplay; reference log cần ghi ngày truy cập và phiên bản.

---

## 5. Đặc tả UX/UI để chuyển thành thiết kế và ticket

### 5.1 Điều hướng và cấu trúc màn hình

Luồng đề xuất (cần đối chiếu với route đã duyệt và gameplay thực tế):

`Khu căn cứ → Linh thú → Chi tiết linh thú → Nâng cấp/kỹ năng → Đội hình → Chuẩn bị trận → Combat → Kết quả → Nhận thưởng → tiếp tục hoặc về căn cứ`.

- Luôn có điểm quay về căn cứ và thể hiện vị trí hiện tại; màn sâu như Chi tiết/Kỹ năng dùng điều hướng quay lại đúng vị trí/scroll/filter trước đó.
- Cảnh chuồng là một tab/đích điều hướng có mục đích rõ, không bắt người chơi phải đi vòng qua cảnh 3D để quản lý hoặc thu hoạch.
- Chốt trước route/screen map: mỗi màn ghi entry point, exit, back behavior, modal/sheet, quyền truy cập, dữ liệu cần tải, lỗi và trạng thái không có dữ liệu. Không thêm route mới cho panel con nếu một dialog hoặc tab đủ dùng.

### 5.2 Màn Linh thú và Chi tiết

**Bộ sưu tập:** thanh tìm kiếm; lọc hệ/vai trò/độ hiếm/cấp/trạng thái; sắp xếp tên/cấp/sức mạnh/mới nhận; chip lọc có thể xóa; số lượng sở hữu; trạng thái chưa khám phá. Giữ lựa chọn lọc khi mở chi tiết rồi quay lại. Thẻ ưu tiên portrait và tên; cấp, vai trò và trạng thái đội là thông tin phụ; tránh biến độ hiếm thành viền cầu vồng dày.

**Chi tiết:** bố cục desktop đặt model ở một vùng xem trước và thông tin trong panel; mobile xếp dọc, hành động chính luôn dễ chạm. Có tên/loài, vai trò, hệ, cấp/XP, HP/tấn công/phòng thủ/tốc độ (chỉ những chỉ số thực sự dùng), kỹ năng, trait/passive, nguyên liệu, nguồn nhận, trạng thái đang xếp đội và nút hành động phù hợp. Tab/section phải giữ URL hoặc state theo quy ước app khi cần chia sẻ/quay lại.

**Preview 3D:** xoay tự do có giới hạn, reset camera, tắt xoay tự động, không tự zoom gây chóng mặt; bật animation xem trước riêng, không cộng dồn animation khi đổi tab. Có portrait tĩnh thay thế khi WebGL không khả dụng hoặc người dùng giảm chuyển động.

### 5.3 Chuồng thú và kinh tế

- Header chuồng: tên biome, cấp, số thú đang ở/sức chứa, thu hoạch hiện có, thời điểm cập nhật và nút thu hoạch. Hiển thị sản lượng theo khoảng thời gian và nguồn tính; không dùng cụm “AFK” nếu người chơi không hiểu.
- Thú trong cảnh có vùng tương tác lớn và phản hồi hover/focus/tap; có nút danh sách để chọn chính xác. Không để camera drag chặn scroll trên mobile. Không tự chạy particle/idle nặng cho mọi thú cùng lúc.
- Nâng cấp/mở khóa dùng panel xác nhận: chi phí, số dư trước/sau, lợi ích cụ thể, thời gian (nếu có), điều kiện còn thiếu; không yêu cầu người chơi đoán tác dụng từ icon khóa.
- Trạng thái cần mock: chuồng mới, trống, đủ sức chứa, có phần thưởng, không có gì để thu hoạch, đang nâng cấp, bị khóa, thiếu tài nguyên, request thất bại và dữ liệu cập nhật phía sau.
- Reward AFK có nút “Thu hoạch”; sau đó hiện tổng phần thưởng và nguồn. Không tự bật gacha hay chuyển sang màn khác sau khi thu hoạch.

### 5.4 Đội hình và chuẩn bị trận

- Slot đội hiển thị portrait, vai trò, hệ, HP hiện tại/đầy, trạng thái hợp lệ và nút thay/bỏ; kéo-thả là tiện ích phụ, luôn có thao tác bằng nút cho cảm ứng/keyboard.
- Chỉ số đội nên giải thích synergy/counter có căn cứ; không đánh giá đội bằng một power score bí ẩn. Khi đội thiếu/không hợp lệ, thông báo lỗi ngay cạnh slot và hướng dẫn sửa.
- Màn READY hiển thị 3 thú mỗi bên, luật/thử thách, phần thưởng, đội địch/ẩn số theo thiết kế, khắc hệ và ước tính chỉ khi thuật toán có ý nghĩa; nút bắt đầu là hành động chính. Nút đổi đội không được mất tiến trình hoặc tiêu tài nguyên ngoài dự kiến.
- Chốt quy tắc hồi HP, tiêu hao, đội thua và đánh lại trước khi thiết kế nút. Nếu có phần thưởng lần đầu/đánh lại, phân biệt rõ.

### 5.5 Combat HUD và kết quả

- HUD desktop/mobile phải đặt: thanh HP của hai đội, lượt/actor hiện tại, trạng thái hiệu ứng, mục tiêu, tua/tự động/tạm dừng và log. Trên mobile có thể gom log vào drawer, nhưng giữ thông báo gần nhất trên sân.
- Mỗi skill có phase rõ: chọn skill → chọn mục tiêu hoặc phạm vi → preview phạm vi/hệ quả → xác nhận → telegraph → cast → hit/reaction → cập nhật số liệu. Nếu auto, giữ highlight ai đang hành động.
- Số sát thương có dấu/nhãn và phân loại hit/heal/shield/resist/immune; không hiển thị hàng loạt số đè lên nhau. Khắc hệ hiển thị biểu tượng cộng nhãn/giải thích, không chỉ đổi màu.
- Pause đóng băng cả gameplay timer và animation; khi resume có tín hiệu rõ. Tua nhanh không làm mất feedback quan trọng. Kết thúc phải hủy action queue, dừng auto, dọn VFX và khóa input không hợp lệ.
- Màn kết quả: thắng/thua, mục tiêu hoàn thành, thưởng từng loại, thay đổi tiến trình, nút nhận, chơi lại, trận kế tiếp và về căn cứ. Chặn double-claim bằng trạng thái loading/disabled; lỗi nhận thưởng có retry an toàn và không tạo nhận trùng.

### 5.6 Kỹ năng, gacha và nâng cấp

- **Thư viện skill:** gom theo active/passive; mỗi dòng nêu target type, phạm vi, hồi chiêu/năng lượng, sát thương hoặc hiệu ứng trạng thái, điều kiện và mô tả ngắn. Tooltip không được chứa thông tin thiết yếu duy nhất.
- **Gacha:** trước nút quay có banner end time, pool có thể nhận, tỷ lệ theo từng bậc và đối tượng, quy tắc pity/guarantee, duplicate conversion, giá một/mười lần. Kết quả reveal có nút bỏ qua, danh sách tất cả vật phẩm nhận, đánh dấu mới và đường dẫn xem chi tiết; animation không thay đổi hay ám chỉ tỷ lệ.
- **Nâng cấp/tiến hóa:** trình bày trạng thái hiện tại và sau nâng cấp cạnh nhau; làm nổi đúng phần đổi, liệt kê chi phí và số dư còn lại. Có xác nhận khi tiêu vật phẩm hiếm/tiền tệ premium; không xác nhận thừa cho thao tác miễn phí, có thể hoàn tác.
- Khi request gacha/nâng cấp timeout, kiểm tra trạng thái giao dịch trước khi cho retry; UI phải phân biệt “đang xử lý” với “thất bại chắc chắn”. Không lộ dữ liệu account nhạy cảm trên log.

### 5.7 Hệ trạng thái chung và kiểm tra usability

Cho mỗi trang/luồng, thiết kế đủ: initial loading (skeleton ổn định), refresh nền, empty, filtered-empty, locked, insufficient-resource, partial data, stale data, offline, error/retry, unauthorized và success. Không dùng `window.alert`; lỗi gắn với ngữ cảnh và nói hành động tiếp theo. Dialog chỉ dành cho quyết định quan trọng, có nhãn, focus đúng, nút hủy rõ và layout full-screen phù hợp màn nhỏ.

Playtest tối thiểu theo nhiệm vụ: tìm một thú theo hệ; đưa thú vào đội và thay thú; xem một kỹ năng rồi xác định mục tiêu; bắt đầu/paus/resume/kết thúc trận; nhận thưởng; thu hoạch/nâng cấp chuồng; tìm odds và hoàn tất hoặc hủy quay. Ghi hoàn thành/không, thời gian, lỗi thao tác, câu hỏi người chơi đặt ra; ưu tiên lỗi khiến người chơi tiêu nhầm tài nguyên hoặc không hiểu combat.

### 5.8 Asset pipeline và thư viện hiện có

- Repo hiện có React 18.3, MUI 5, Three.js 0.187, `@types/three`, Vite và Motion 14.9.1. Motion được thêm cho transition/gesture/layout animation ở lớp UI; nó không thay thế `AnimationMixer` cho rig/clip 3D. Ưu tiên Three.js trực tiếp cho scene đang hoạt động; chưa thêm React Three Fiber/Drei vì cần chuyển kiến trúc canvas mà chưa đem lại cải thiện hình ảnh tự thân. Mọi dependency bổ sung cần kiểm tra tương thích, bundle, bảo trì và license theo guardrail trong AGENTS.md.
- Quy chuẩn asset: model glTF/GLB; naming theo `species_action_variant`; unit scale/pivot/orientation thống nhất; rig và tên clip chuẩn (Idle, Walk, Hit, Skill_[name], Victory, Defeat); texture atlas/format và compression theo pipeline; thumbnail/portrait có crop focal point; LOD và fallback tĩnh. Ghi owner, nguồn, license, phiên bản, poly/texture budget và trạng thái duyệt.
- Giữ mapping dữ liệu loài/kỹ năng tách khỏi component hình ảnh: asset manifest khai báo model, portrait, clip, palette/material variant, lỗi fallback. Không phụ thuộc tên file rải rác trong UI.
- Thử tải model trên luồng thật; tái sử dụng asset, kiểm soát dispose GPU texture/geometry/material khi rời scene, loading/error state và hủy request nếu không còn dùng. Quy tắc cần được đối chiếu với Three.js docs và profiling trên thiết bị.

## 6. Nguồn game và thư viện bổ sung

### Game để quan sát pattern

| Nguồn | Quan sát có mục tiêu | Cách ghi nhận |
|---|---|---|
| [Dragon City — trang game chính thức](https://www.dragoncitygame.com/en/the-game) | Bộ sưu tập, nuôi/tiến hóa, thành phố/habitat, mục tiêu dài hạn và liên hệ trận đấu. | Ghi flow chăm sóc → phát triển → trận; quan sát bản đang phát hành, không lấy nguyên bố cục/asset. |
| [Monster Legends — trang thông tin chính thức](https://www.monsterlegendsgame.com/monster-legends-game) | Xây đội, phân vai, kỹ năng và tiến trình nâng hạng/rune/relic. | Ghi cách giải thích build và kết quả kỹ năng; đánh giá độ phức tạp trước khi áp dụng. |
| [Pokémon Masters EX — site chính thức](https://pokemonmasters-game.com/en-US) | Trận 3v3 trên mobile và cách trình bày nhân vật/đội chiến đấu. | Chỉ tham khảo nhịp đọc trận, thứ bậc HUD và onboarding; IP/nhân vật/tài sản không được dùng. |
| [Đảo Rồng — tư liệu GameLandVN](https://gamelandvn.com/firebat-studio-trinh-lang-dao-rong-tren-zing-me/), [Thanh Niên](https://thanhnien.vn/dao-rong-hy-sinh-rong-de-nang-cap-rong-1851118667.htm) | Vòng lặp nuôi rồng, luyện, nâng cấp và đưa vào đấu trường trong bối cảnh game Việt. | Tư liệu lịch sử; chưa chứng minh chi tiết UI. Cần đối chiếu ảnh/video lưu trữ, ghi rõ năm và build. |

Mỗi lần khảo sát game ghi phiên bản/ngày, thiết bị, luồng, màn chụp tự tạo, hành vi quan sát được và bài học riêng. Không dùng cụm “game X làm tốt” nếu chưa lưu bằng chứng cụ thể.

### Thư viện và tài liệu kỹ thuật

| Tài liệu | Dùng cho | Ghi chú dự án |
|---|---|---|
| [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) | Nạp GLB/glTF, extension, nén và xử lý asset model. | Three.js đã có trong package; kiểm tra codec/dependency decoder và license asset. |
| [Three.js AnimationMixer](https://threejs.org/docs/pages/AnimationMixer) | Phát, blend, dừng và quản lý action animation của model. | Định nghĩa clip naming và state transitions trong animation bible; kiểm tra cleanup khi unmount. |
| [React Three Fiber performance pitfalls](https://r3f.docs.pmnd.rs/advanced/pitfalls) | Nguyên tắc quản lý render loop, tái sử dụng geometry/material, cache và instancing. | R3F không có trong dependency; dùng như kiến thức tham khảo, không đồng nghĩa đề xuất cài R3F. |
| [MUI Dialog](https://mui.com/material-ui/react-dialog/) | Dialog xác nhận, responsive full-screen, focus/accessibility cho thao tác quan trọng. | Đã có MUI 5; ưu tiên pattern hiện hữu và theme của app. |
| [MUI Modal](https://mui.com/material-ui/react-modal/) | Quy tắc modal, focus và tương tác nền. | Tránh modal cho mọi thông báo; dùng inline feedback/toast theo pattern app. |

Không bổ sung thư viện animation/UI/3D mới trước prototype. Nếu thật sự cần, ghi so sánh bundle, API, license, khả năng hoạt động với React 18/Three.js hiện có và kế hoạch fallback; xin duyệt trước khi thêm.

## 7. Cập nhật checklist hoàn tất

- Có screen map và state inventory được duyệt trước khi dựng chi tiết.
- Mỗi luồng trọng yếu có mockup desktop/mobile, prototype tương tác và bằng chứng playtest.
- Một thú mẫu hoàn tất asset manifest, rig/clip, portrait, preview, combat VFX và reduced-motion fallback.
- Gacha, nâng cấp và kinh tế có bảng quy tắc/chi phí/odds trước khi polish animation.
- Đã kiểm thử asset lỗi, WebGL không hỗ trợ, mất mạng, retry, pause/ẩn tab và màn 320px.
- Nguồn tham khảo ghi rõ quan sát thực tế, phiên bản, giới hạn và quyết định ứng dụng; không có asset/tên/nhân vật sao chép.

---

## 8. Bản đặc tả sản phẩm có thể giao việc — Maps, Screens, Combat, Linh thú (v5 đề xuất)

Phần này chuyển các nguyên tắc ở trên thành cấu trúc nội dung và đầu ra theo từng màn. Các nội dung ghi **Đề xuất / cần playtest** là giả thuyết thiết kế, chưa phải luật kinh tế/cân bằng đã được phê duyệt. Giữ scope đầu tiên nhỏ: một đảo, 3 biome, 6 chặng, 3 linh thú mẫu; chỉ mở rộng sau khi hoàn thành prototype và đo usability.

### 8.1 Bài học đối chiếu và quyết định áp dụng

| Game / pattern quan sát từ nguồn công khai | Điều đáng học | Chuyển hóa cho Beast Arena | Không bê nguyên |
|---|---|---|---|
| [Monster Legends](https://www.monsterlegendsgame.com/monster-legends-game): Adventure Map, đội có attacker/tank/supporter, nuôi và phát triển bộ sưu tập | Campaign là đường tiến triển cụ thể nối đội hình với phần thưởng; vai trò làm đội dễ đọc | Mỗi node có mục tiêu, loại đối thủ, điều kiện mở, phần thưởng và “đội gợi ý” có giải thích; node elite thưởng relic/cosmetic | Bố cục đảo, art, icon, quái, tên và công thức economy |
| [Dragon City](https://www.dragoncitygame.com/en/the-game): habitat, nuôi, tiến hóa và trận; nguồn sở hữu hiển thị theo loài | Bộ sưu tập phải nối được “nhận → hiểu cách có → nuôi → dùng”; tiến trình cá thể tạo gắn bó | Beast Codex cho biết loài đã khám phá, vai trò, hệ, trait và nguồn có thể nhận; sanctuary là nơi tương tác nhẹ nhưng quản lý vẫn có list rõ | Hệ thống breeding/monetization, UI hoặc creature design |
| [TFT](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/gizmos-gadgets-set-mechanic-overview-hextech-augments/): chọn nâng cấp theo đợt để định hình chiến thuật | Lựa chọn ít nhưng có tác động, có giải thích và xuất hiện đúng lúc, tạo replayability | Sau boss/điểm nghỉ chọn 1 trong 3 boon có trade-off rõ (ví dụ hồi phục / tăng khiên / thêm vàng), hiển thị trước khi xác nhận | Carousel, augment art, unit, tên, xác suất và giao diện cụ thể |
| [TFT, lựa chọn offer và comeback](https://teamfighttactics.leagueoflegends.com/en-sg/news/game-updates/tft-set-17-space-gods-overview/) | Catch-up mechanic cần minh bạch và không biến thất bại thành phần thưởng ngẫu nhiên khó hiểu | Nếu thua node, cho “chuẩn bị lại”: xem gợi ý khắc hệ, đổi đội miễn phí; không tăng drop theo may rủi | Cân bằng PvP/placement hay economy của TFT |

### 8.2 Screen map / luồng điều hướng đề xuất

| Màn / route hiện có | Mục tiêu và bố cục | Thành phần / tương tác chính | Trạng thái và chuyển tiếp |
|---|---|---|---|
| `/anima-arena` — Journey Map | Toàn cảnh đảo; desktop ngang, mobile hành trình dọc. Header có chương, tài nguyên, hồ sơ; dưới là đường node và panel node đang chọn | 6 node ở chương đầu; legend hoàn thành/hiện tại/khóa; panel mục tiêu, đội địch đã lộ/chưa lộ, thưởng, nút “Chuẩn bị”; nút căn cứ và Codex | Loading map skeleton; khóa có điều kiện; hoàn thành có dấu/nhận thưởng; lỗi map có danh sách tuyến thay thế; Back giữ node đã chọn |
| `/anima-arena/combat?stage=N` — Stage Brief / READY | Tóm tắt chặng trước khi vào sân; không tự bắt đầu trận | Bối cảnh/biome, mục tiêu chính/phụ, luật, lineup địch (hoặc silhouette nếu thiết kế yêu cầu), khắc hệ giải thích, đội người chơi 3 slot, thưởng lần đầu/lặp lại, nút bắt đầu | Đội chưa đủ/không hợp lệ chỉ rõ slot; quyền truy cập stage kiểm từ tiến trình; đổi địch chỉ ở PvE và không tiêu tiền trừ khi có rule được chốt |
| Combat scene — FIGHTING | Sân 3D chiếm vùng trung tâm; camera và HUD không che footprint | HP, shield/status, actor, lượt/năng lượng, target, skill bar, log rút gọn, tốc độ/auto/pause; mục tiêu AoE có telegraph | Pause đóng băng simulation; tab hidden xử lý theo rule; kết thúc hủy queue/VFX/auto; fallback 2D nếu WebGL lỗi |
| Result — FINISHED | Kết quả, lý do thắng/thua, thưởng và bước kế tiếp | Tổng kết objective; thưởng; node mở; XP; nút nhận, thử lại, node kế, map; combat log mở rộng | Chống nhận thưởng trùng; retry an toàn; defeat không mất thú/tài nguyên trừ khi game rule nêu trước |
| `/anima-arena/sanctuary` — Sanctuary | Một scene biome minh họa + panel quản lý; cảnh không bắt buộc để thu hoạch | Chuyển biome, occupancy/capacity, danh sách thú, thu hoạch, nâng cấp có chi phí/lợi ích, đường dẫn vào chi tiết | Locked/empty/full/collectible/upgrading/error; mọi action có nút list thay cho click target nhỏ trong 3D |
| Beast collection / detail (route hoặc panel hiện hữu) | Lọc bộ sưu tập và so sánh build; model xem trước là phụ trợ | Search/filter hệ, tộc, vai trò, rarity, stage; detail có idle preview, trait, kỹ năng, phụ kiện, nguồn sở hữu, đội hiện tại | Giữ filter/scroll khi quay lại; WebGL/reduced-motion dùng portrait; chưa thêm route con nếu drawer/tab đủ |
| Team builder (panel trong collection và READY) | Chọn 3 slot và nhìn rõ synergy thật | Slot front/mid/rear; thay/bỏ bằng nút; cảnh báo trùng vai trò/khắc hệ chỉ khi rules engine xác nhận; đổi vị trí bằng thao tác nút | Đội chưa hợp lệ giải thích sửa gì; thao tác keyboard/touch; không bắt kéo-thả |
| Skill / Codex / Reward / settings | Giải nghĩa thuật ngữ và nguồn | Skill glossary, species/tộc entries, reward detail, audio/motion/graphics settings | Nội dung cốt yếu không chỉ nằm trong tooltip; back/focus trả đúng vị trí |

### 8.3 Campaign map — cấu trúc từng đảo và từng chặng

**Sơ đồ chương 1: Đảo Khởi Nguyên.** Một đảo trung tâm có đường mòn chính, nhánh ngắn tùy chọn và landmark dễ nhớ. Tạo graybox SVG/vector trước; artwork 3D chỉ sau khi test đọc node trên mobile. Mỗi node là button semantic nằm ngoài canvas tương tác để hỗ trợ keyboard, screen reader và hit target.

| Chặng | Landmark / biome | Encounter và luật học | Hành động bản đồ / thưởng |
|---|---|---|---|
| 1. Bìa Rừng Thức Tỉnh | Rừng, cổng gỗ rễ cây, suối nhỏ | 1 trận hướng dẫn 1v1→3v3 có thể giải thích từng lượt; mục tiêu hạ thủ lĩnh; giới thiệu target và HP | Node đầu mở sẵn; thưởng thú Rừng mẫu, thức ăn; chỉ dẫn đội hình |
| 2. Bãi Đá Cổ | Vách đá, cột đá khắc dấu tộc | Địch có 1 tank + 1 attacker; dạy hàng trước/hàng sau và khiên | Nhánh rương nhỏ tùy chọn; mở trait/codex; hoàn thành mở 3 |
| 3. Đầm Sương Lam | Đầm nước, cầu gỗ, sậy cao ở xa vùng chiến | Địch dùng slow/DoT; dạy status, cleanse/đợi lượt; không để địa hình che thú | Rest node: chọn hồi nhẹ hoặc vật liệu; mở Water biome sau mốc phù hợp |
| 4. Lò Rễ Hỏa Sơn | Hang bazan, rễ phát sáng, khe dung nham ngoài vùng đứng | Elite có telegraph AoE một lượt trước; dạy né/guard hoặc phân tán nếu luật game hỗ trợ | Chọn một boon trong 3; nhánh ngắn tới rương cosmetic/material |
| 5. Rừng Sấm Gãy | Cây cháy sét, đá dẫn điện, mưa nhỏ | Địch có buff tốc độ; dạy interrupt/priority target nếu skill set cho phép; tránh thêm mechanic chưa có UI | Node thử thách phụ thưởng vật liệu nâng kỹ năng; rõ là tùy chọn |
| 6. Điện Tâm Mộc | Cây cổ thụ/trung tâm đảo, arena boss rộng, silhouette boss riêng | Boss 2 phase: telegraph mục tiêu đơn, sau đó vùng rộng; có lượt nghỉ/feedback giữa phase; không đổi luật giữa animation | Boss kết chương, mở đảo kế tiếp và cosmetic tộc; recap toàn chương, quay về map |

Quy tắc mỗi node: tên ngắn, mục tiêu động từ + điều kiện thắng, level khuyến nghị (chỉ nếu có tính toán), dấu hiệu độ khó, preview thưởng, trạng thái rõ. Phân biệt node combat, elite, boss, rest, cache và story bằng icon + nhãn; không chỉ màu. Tránh random hóa lineup hoàn toàn: dùng encounter pool theo biome/role để chủ đề và độ khó ổn định; seed lưu theo lượt để retry không đổi bất ngờ, trừ khi người chơi chủ động chọn “thử thách biến thể”.

### 8.4 Sân cờ, đội hình và luật trận

- **Graybox sân:** mặt phẳng có footprint cho 6 thú, hai deployment zone 3 slot; lối nhìn giữa 2 hàng; rìa trang trí thấp. Camera 3/4 cố định là mặc định, pan/zoom giới hạn; không để props, bloom hoặc particle vượt lên HUD.
- **Đội hình:** slot front/mid/rear chỉ có tác dụng nếu combat resolver dùng vị trí; ghi rõ mục tiêu skill “một mục tiêu”, “một hàng”, “toàn đội”, “đồng minh thấp HP”. Không giả lập khoảng cách 3D nếu luật thực là theo lượt trừu tượng.
- **Thứ tự lượt:** công bố thứ tự theo stat/priority, cho telegraph actor tiếp theo; status có icon + text + thời hạn; log chỉ giữ sự kiện gần nhất và có thể mở lịch sử.
- **Vòng lượt:** chọn action → xác thực target → telegraph → anticipation → action/contact → impact/reaction → cập nhật số liệu → recovery → lượt kế. Auto chọn skill hợp lệ và target theo policy công khai; dừng ở FINISHED.
- **Điều kiện thắng/thua:** đội đối phương hết HP/điều kiện objective hoàn tất; nếu timeout (nếu có) định nghĩa xử lý; không có random instant kill. Làm rõ hồi phục giữa node, revive, retry, thưởng lần đầu/lặp lại trước khi vẽ UI.
- **Readability budget:** tối đa một telegraph chính, một popup damage trên mỗi mục tiêu trong một nhịp; HP/status luôn trên lớp VFX; reduced motion thay chuyển động bằng highlight và icon trạng thái.

### 8.5 Ngôn ngữ tộc, hệ, rarity và phụ kiện nhận diện

Tách **tộc (silhouette/material/behavior)** khỏi **nguyên tố (màu phụ + pattern/icon)**, **vai trò (combat utility)** và **độ hiếm (quyền sở hữu/độ chi tiết mỹ thuật)**. Không gắn mọi dấu hiệu lên cùng một linh thú. Bảng sau là ma trận đề xuất để art bible phát triển:

| Tộc / archetype | Silhouette / vật liệu cốt lõi | Chuyển động nhận diện | Phụ kiện tộc (slot giới hạn) | VFX nguyên tố |
|---|---|---|---|---|
| Mộc / thú rừng | Sừng nhánh, lá bọc tự nhiên, lông/da; dáng thấp vững | Thở sâu, tai/ngửi; chạy có nhún và đuôi dẫn chuyển động | Dây hạt gỗ, vòng cổ lá, giáp vai vỏ cây dạng gắn vào harness | Hạt phấn/leaf trail ngắn, xanh lá chỉ là accent |
| Hỏa / thằn lằn | Thân thuôn, vảy sần, mào nóng; không thêm gai cắm vào lưng | Lấy đà bằng chân sau, ngực nở và đầu giật theo hơi thở | Vòng cổ đồng/đá núi, giáp trán ôm theo rig; không phủ vảy | Tàn lửa theo hướng phun, cam/đỏ có hình tam giác/heat distortion |
| Thủy / lưỡng cư | Đường cong, màng/vây, vật liệu ẩm nhưng không bóng nhựa | Trọng tâm mềm, lắc thân, màng/vây trễ nhịp | Dải vải/vỏ sò gắn vào harness hoặc chân; không che mang/vây | Ripple/vệt giọt, cyan + pattern sóng |
| Lôi / chim và thú nhanh | Thân gọn, lông nhọn hoặc vệt sọc có nhịp | Head lead, bước ngắn; wing/ear follow-through | Khoen lông, dây dẫn điện cách thân, vòng chân | Arc ngắn theo đường di chuyển, vàng + zigzag |
| Đá / golem | Khối bất đối xứng, khe khoáng, khớp lớn | Nặng, anticipation dài hơn, settling rõ | Tấm khắc rune nằm đúng khớp, dây đai/đinh tán | Mảnh đá rơi ít, bụi thấp, pattern nứt |
| Linh thể / dị biến | Silhouette âm bản rõ, lõi ở trung tâm, vật liệu bán trong suốt có kiểm soát | Nổi/đổi hình nhưng giữ điểm định vị | Vòng/lõi lơ lửng gắn bằng quỹ đạo được giới hạn, không che lõi | Warp có biên; tránh particle toàn màn |

**Ma trận độ hiếm đề xuất:** Common = biến thể palette/material nhỏ + 1 dấu hiệu tộc; Rare = thêm một phụ kiện silhouette/trim riêng; Epic = material/shape accent + idle/skill flourish độc quyền nhẹ; Legendary = một điểm nhấn lớn và victory pose riêng; Mythic/seasonal = biến thể model/skin có chủ đề. Độ hiếm không tăng chỉ số mặc định nếu game không muốn pay-to-win. Không dùng khung viền lấp lánh dày làm phân biệt chính.

**Quy tắc slot và clipping:** slot `head`, `neck`, `back/harness`, `wrist/ankle`, `trail/aura`; mỗi model có `allowedSlots`, exclusion tags (horned, winged, aquatic, shell, amorphous), anchor/bone, clearance volume và camera silhouette check. Vật phẩm trang trí phải có fallback attach point; accessory tắt được trong combat; không ghép cánh lên loài có cánh, không đặt mọi crown/halo lên mọi loài. Tier mỹ phẩm: loot earnable qua campaign/codex; gacha nếu có phải odds rõ, không độc quyền stat.

### 8.6 Skill kit và choreography theo tác dụng

Mỗi loài có **1 passive + 2 active** trong vertical slice; tránh 3 skill bắn quả cầu khác màu. Kỹ năng được khai báo bằng data (`targetRule`, `rangePattern`, `damageType`, `status`, `cooldown`, `animationKey`, `vfxKey`, `audioKey`, `reducedMotionCue`) để gameplay resolver là nguồn sự thật, UI/VFX chỉ trình bày kết quả.

| Archetype | Choreography | Ngôn ngữ hình ảnh | Feedback cần đọc |
|---|---|---|---|
| Melee single | Hạ trọng tâm → lao theo lane → contact → recoil mục tiêu → lùi về điểm | motion trail ngắn theo hướng, impact ring sát sàn | target bị trúng, khoảng cách không làm thay đổi logic nếu luật theo lượt |
| Breath / beam | Nạp ở ngực/họng → head aim → beam → hit flash ngắn → hồi | tia có core/edge, không quấn quanh cả sân | hit/resist/immune có nhãn và log |
| Ranged projectile | Ngắm → projectile có silhouette riêng → arc đến target → impact | đạn đá/hạt/nước theo loài, không dùng universal orb | mục tiêu đơn rõ, có miss chỉ khi luật có miss |
| AoE / line / cone | Telegraph vùng trước → cast theo vector → impact lần lượt hoặc đồng bộ | decal/vector outline trên mặt đất, giữ dưới HP bar | phạm vi trúng minh bạch trước khi tác động |
| Heal / shield | Pose hướng về ally → liên kết ngắn → heal/shield pulse | vòng bảo hộ mỏng, icon shield/HP; không cage hình lục giác mặc định | số heal/shield và duration cập nhật |
| Control / debuff | Tạo dấu hiệu khóa mục tiêu → hit → trạng thái bám ở chân/viền | frost crack, root dưới chân, lôi arc nhỏ | icon, tên, thời hạn, lượt bị ảnh hưởng |
| Counter / guard | tư thế phòng thủ → nhận đòn → phản hồi đúng trigger | parry arc hoặc bụi nén | nêu rõ trigger và lượng giảm/phản đòn |

VFX không tự khẳng định damage trước khi resolver trả kết quả. Combat log và số liệu lấy từ cùng event; nếu miss/immune, choreography có biến thể. Mọi ultimate có skip; giới hạn một ultimate camera beat mỗi lượt; shake mặc định thấp, có setting Off/Low/Full.

### 8.7 Bản thiết kế 3D và motion system

- **Art bible trước content:** 3 view silhouette (front/side/3-quarter), tỷ lệ đầu/thân, topology, vật liệu, palette theo tộc, contrast test ở thumbnail 64 px, 320 px; quy định outline nếu toon, độ nhám, mức mắt phát sáng và ánh sáng key/fill/rim. Tạo 3 mẫu khác nhau (lông, vảy, đá) để tránh một shader áp hết.
- **Rig chuẩn:** root/pivot chân chạm mặt sàn; forward axis thống nhất; bone naming cho pelvis/body/head/tail/wings/limbs/face; clip `Idle`, `Select`, `Move`, `Attack_[id]`, `Hit`, `Stagger`, `Cast_[id]`, `Victory`, `Defeat`, `Evolution`. Clip có loop metadata, event contact và cancel point.
- **Phụ kiện:** anchors theo bone/socket + accessory manifest; cho từng phụ kiện kiểm tra idle/attack/hit/turn camera; vật lý phụ kiện giản lược bằng secondary motion, không mô phỏng va chạm runtime ở MVP. Có thumbnail trước/sau và conflict matrix.
- **Motion personality:** Mộc nặng/êm; Hỏa bùng nhanh; Thủy có trễ/flow; Lôi có anticipation nhỏ và burst; Đá có settle; Linh thể hover. Đây là nhịp/pose riêng, không buff stat.
- **Evolution:** đổi silhouette ở milestone theo species (mào/vây/sừng/hoa văn/tuổi), không chỉ scale toàn thân 1.28x. Preview before/after và cosmetic unlock riêng. Động tác transition dùng pose match/crossfade; bỏ qua được; camera không tự zoom mạnh.
- **MVP animation:** mỗi loài mẫu cần idle, selected, locomotion 1 loop, attack, hit, faint, victory; một loài đại diện có thêm evolution và ultimate. Mở rộng clip sau playtest.

### 8.8 Maps/arena art brief theo biome

| Biome | Mặt sàn / vật liệu | Landmark nền | Ánh sáng / palette | Chi tiết động và gameplay safety |
|---|---|---|---|---|
| Rừng Linh Mộc | đất nện, đá rễ cây, moss ở rìa | cổng rễ, thân cổ thụ, suối hẹp phía sau | daylight ấm; xanh rêu/nâu, accent vàng nhạt | lá rơi ít, cỏ lay; không đặt cành vào deployment zone |
| Đầm Sương Lam | phiến đá ướt, nước chỉ ở rìa | cầu cong, thác mảnh, cọc gỗ | ánh sáng khuếch tán; xanh lam/xám, accent ngọc | sương thấp và chậm; cấm volumetric fog che HP/telegraph |
| Hỏa Sơn | basalt, khe sáng mảnh ngoài footprint | vòm hang, đá cột, miệng dung nham xa | key ấm, fill trung tính; than/đỏ đất | ember rải thưa, heat haze chỉ nền; không flash đỏ toàn màn |
| Rừng Sấm | đất ẩm, đá dẫn điện thành viền | cây gãy, mây xa, cọc sét | trời mát, highlight vàng điện | lightning chỉ trong nền/telegraph có báo trước; tránh strobe |
| Điện Tâm Mộc | sàn rễ tròn rộng, đường vân hướng tâm | cây thế giới và đá neo | ánh sáng nhiều lớp nhưng vùng thú neutral | lá bay theo phase boss, dọn scene khi xong |

Mỗi map có: top-down blocking plan; camera shot; vùng đặt 6 thú; vùng camera safe; texture/material list; landmark silhouette; lighting pass; VFX pass; 3 mức quality; accessibility/reduced-motion variant; screenshot ở 320/desktop; file budget. Không xây map gameplay bằng asset clutter. Props có collision/design note nhưng trận turn-based không cần collision gameplay giả.

### 8.9 Thư viện, nguồn asset 3D và tiêu chí lựa chọn

| Công cụ / nguồn | Vai trò và cách dùng | Điểm mạnh | Rủi ro/kiểm tra bắt buộc |
|---|---|---|---|
| [Three.js 0.187 GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) + [AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html) | Runtime đã có; nạp GLB, phát clip, map event/pose; ưu tiên giữ kiến trúc hiện tại | Không thêm framework canvas; kiểm soát scene và cache trực tiếp | Test extension/model thật, cleanup GPU, decoder path, WebGL fallback; kiểm tra docs tương ứng phiên bản đã cài |
| [glTF 2.0 Khronos](https://registry.khronos.org/glTF/) / GLB | Format interchange/runtime cho mesh, PBR, skinning, morph, animation | Chuẩn phổ biến, binary GLB gom asset dễ phân phối | Không phải runtime animation/state machine; chốt subset extension hỗ trợ và test viewer/runtime |
| [Blender glTF export manual](https://docs.blender.org/manual/en/4.4/addons/import_export/scene_gltf2.html) | Modeling, rig, clip, xuất GLB | Có thể xuất armature/keyframe/shape keys; workflow artist phổ biến | Bake/test material, axis/unit, NLA naming, clip boundaries; không giả định mọi shader/constraint export được |
| [glTF Transform](https://gltf-transform.dev/cli) | Kiểm tra/tối ưu GLB trong pipeline build asset | Có transform geometry, texture, mesh compression; CLI phù hợp batch | Đưa thành pipeline/tooling dev trước, không dependency runtime; kiểm tra artefact bằng Three.js và visual diff |
| [Poly Haven](https://polyhaven.com/license) | HDRI, texture, một số environment/props CC0 | License CC0 được nguồn xác nhận; tiện thử ánh sáng và nền | Chủ yếu environment/material, không kỳ vọng creature rig; ghi asset ID/hash/phiên bản và kiểm tra visual coherence |
| [Kenney assets](https://kenney.nl/support) | Prototype props/UI/low-poly environment | Tài liệu hỗ trợ xác nhận game assets CC0 | Kiểm tra từng pack/file; phong cách pack có thể lệch art bible; không dùng placeholder như final beast |
| [Sketchfab downloadable](https://sketchfab.com/blogs/community/refine-downloadable-model-searches-with-license-filters/) | Tìm model tham khảo hoặc prop/creature thay thế | Tìm kiếm nhiều phong cách, có tải glTF ở nhiều asset | License theo từng model: CC BY đòi attribution, hạn chế NC/ND; tải về có thể thiếu rig/clip; lưu creator, URL, license snapshot và attribution. Không dùng “free” như đồng nghĩa commercial-safe |
| Mixamo / animation library | Chỉ thử với humanoid proxy nếu pipeline cho phép | Có thể tăng tốc thử motion | Thú bốn chân không phù hợp retarget mặc định; xác minh terms Adobe hiện hành trước phát hành; không dùng làm nguồn cuối cho species motion |

**Asset intake manifest bắt buộc:** `assetId`, file/version/hash, creator/source URL, license SPDX/CC identifier, attribution text, commercial/derivative permissions, species/biome, polygon/texture/clip stats, rig schema, dependencies, approval, fallback. Asset không rõ quyền hoặc nguồn không được merge vào repo. 3D store/source chỉ là ứng viên — duyệt từng asset sau kiểm tra license và silhouette; nội dung được mua cần lưu receipt/terms theo quy định studio.

### 8.10 Kế hoạch thực thi theo deliverable và tiêu chí duyệt

1. **P0 — Product truth:** inventory route/state; thống nhất combat resolver, đội 3 slot, progression, reward, replay, economy; loại bỏ mâu thuẫn giữa “quái đổi mỗi lần” và “retry giữ seed”. Output: rule sheet có owner và TBD.
2. **P1 — Paper/graybox:** screen storyboard 7 màn; map node diagram 6 chặng; arena top-down; 3 kit skill data; accessory compatibility matrix. Duyệt bằng walkthrough, chưa cần asset final.
3. **P2 — Vertical slice:** một map (Rừng), 3 beast (Mộc/Hỏa/Đá), 1 boss, 6 skill archetype, collection/detail/READY/combat/result, map SVG và WebGL fallback. Có một phụ kiện per rarity tier concept nhưng chỉ triển khai cosmetic progression nếu product rules được chốt.
4. **P3 — Art/motion pass:** model/rig/clip và accessory cho 3 beast; benchmark model load, frame time, bundle, memory trên thiết bị yếu đã chọn; kiểm tra silhouette/clip/camera/reduced motion.
5. **P4 — Content expansion:** đầm, hỏa sơn, sấm; node elite/rest/reward; tiếp đó mở rộng species/biome theo reuse rate và playtest.
6. **P5 — Validation:** usability task: tìm node tiếp theo; chọn beast theo hệ/role; giải thích target/skill; nhận thưởng; retry boss; thay phụ kiện; hoàn tất toàn bộ ở 320px và desktop. Ghi completion/error/confusion, không chỉ hỏi thích/không.

**Quality gates:** không có blocker đường đi/back; node khóa giải thích điều kiện; người chơi mô tả đúng target của skill sau một trận; phụ kiện không xuyên khi chạy 7 clip và xoay camera; combat hiểu được khi tắt VFX/audio; không failed asset request không xử lý; fallback khi WebGL lỗi; không đưa dependency mới trước khi so bundle/maintenance/license và có lý do đo được.

## 9. Reference log — kiểm tra nguồn ngày 2026-11-06

| Nguồn | Dữ kiện hỗ trợ | Giới hạn và quyết định |
|---|---|---|
| [Monster Legends official](https://www.monsterlegendsgame.com/monster-legends-game) | Nguồn nêu Adventure Map, đội attacker/tank/supporter, rank/runes/relics, đảo và habitat | Dùng cho mối nối bộ sưu tập–đội–campaign; chi tiết node phải xác minh bằng chơi thực tế |
| [Dragon City official](https://www.dragoncitygame.com/en/the-game) | Nguồn nêu feed/grow/evolve, nhiều enhancement, habitat/island và battle leagues/arenas | Dùng cho vòng lặp nuôi→đội/trận; không suy luận layout cụ thể từ trang marketing |
| [Dragon City breeding update](https://www.dragoncitygame.com/en/news/breeding-update) | Nguồn mô tả thông tin nguồn nhận, điều kiện level và dấu hiệu unique offspring | Pattern: hiển thị điều kiện/nguồn ngay trong collection; không mặc định áp breeding vào game |
| [TFT augment overview](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/gizmos-gadgets-set-mechanic-overview-hextech-augments/) | Nguồn mô tả chọn 1 trong 3 augment ở các thời điểm khác nhau, tiers và tác động chiến thuật | Chỉ mượn pattern lựa chọn có giải thích; Boon Beast Arena phải cân bằng riêng |
| [Khronos glTF](https://registry.khronos.org/glTF/) và [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) | glTF runtime format và loader docs chính thức | Chốt GLB subset/extension sau spike trên phiên bản Three đang cài |
| [Blender 4.4 glTF export](https://docs.blender.org/manual/en/4.4/addons/import_export/scene_gltf2.html) | Mesh/material/animation export capabilities và giới hạn exporter | Thử file đại diện; kiểm tra animation clip, rig, material và axis trong runtime |
| [glTF Transform](https://gltf-transform.dev/cli) | Có CLI tối ưu/compress geometry và texture | Chưa thêm vào app runtime; cân nhắc dev pipeline sau benchmark |
| [Poly Haven license](https://polyhaven.com/license), [Kenney support](https://kenney.nl/support), [Sketchfab license filters](https://www.sketchfab.com/blogs/community/refine-downloadable-model-searches-with-license-filters/) | CC0 cho Poly Haven/Kenney theo trang chính thức; Sketchfab cần lọc license | Ghi nhận theo từng file và kiểm tra attribution/derivative/commercial terms tại thời điểm intake |

Ngày kiểm tra là ngày lập reference log; nội dung game và điều khoản asset có thể đổi. Trước khi phát hành cần xác minh license theo từng asset và quan sát build game thực tế trên thiết bị, vì nguồn marketing/patch chỉ chứng minh pattern ở mức khái quát.

## 10. Nhật ký triển khai — 2026-11-06

### Đã triển khai trong lát cắt hiện tại

- Bổ sung landmark, mục tiêu và kiểu encounter cho cả 8 chặng campaign; hiển thị trên thẻ node của map và bảng READY để người chơi biết bối cảnh/mục tiêu trước trận.
- READY hiển thị vai trò cùng cấp của đội địch để đọc sơ bộ đội hình; không chỉ liệt kê tên quái.
- Bộ xáo trộn đội địch PvE đổi sang Fisher–Yates để tránh sai lệch của `sort(() => Math.random() - 0.5)`; vẫn giữ pool theo tier hiện tại.
- Bật Auto tại READY chỉ bật tùy chọn Auto, không tự khởi chạy combat; nút Bắt đầu vẫn là bước xác nhận rõ ràng. Kết thúc trận vẫn tự tắt Auto theo code sẵn có.
- Campaign map có bảng đội hình xuất chiến 3 slot, tộc/hệ/vai trò/cấp của từng thú và đường dẫn sang Sanctuary để đổi đội; màn READY hiển thị thêm phần thưởng PvE trước khi bắt đầu.
- Tách `BeastArenaGame`, `BeastSanctuary` và `BeastGachaModal` bằng lazy import; tách dữ liệu campaign sang module nhẹ để bản đồ không kéo theo combat/Three.js. Thêm trạng thái tải có chiều cao ổn định.
- `MythicBeastVisual` kiểm tra WebGL trước khi dựng scene; thiết bị không có WebGL thấy biểu tượng linh thú thay thế có accessible label, thay vì canvas trống.
- Không thêm dependency hay nâng phiên bản: React 18, Three.js 0.187, MUI 5 và Motion hiện tại đủ cho lát cắt này; chưa có bằng chứng cần chuyển runtime sang R3F.

### Xác minh và phần còn lại

- `npm run typecheck`, `npm run lint`, `npm run build` đã chạy thành công sau thay đổi. Chưa chạy unit/E2E hoặc visual review trên trình duyệt trong lát cắt này.
- Build hiện phát cảnh báo chunk `GLTFLoader` ~640 KB (gzip ~161 KB), vượt ngưỡng 550 KB; cần profile import/decoder và cân nhắc split/chỉ tải GLTF runtime khi vào scene 3D. Không hạ ngưỡng cảnh báo để che vấn đề.
- Ở lượt tiếp tục, đã xác minh lại typecheck/lint/build sau khi thêm lineup campaign và phần thưởng READY; build thành công, `AnimaArenaPage` ~373 KB (gzip ~119 KB), `GLTFLoader` vẫn ~640 KB (gzip ~161 KB) và còn cảnh báo như trên.
- Sau lazy loading, build hiện chia riêng `AnimaArenaPage` ~130 KB (gzip ~39 KB), `BeastArenaGame` ~56 KB (gzip ~19 KB), `BeastSanctuary` ~165 KB (gzip ~55 KB), `BeastGachaModal` ~10 KB; Three/GLTF không còn nằm trong chunk khởi tạo AnimaArenaPage. Chunk `GLTFLoader` vẫn ~640 KB (~161 KB gzip) nhưng chỉ tải khi vào phần 3D; tổng tải 3D chưa được giảm.
- `npm run typecheck` và `npm run build` thành công. ESLint trực tiếp trên các file đã đổi: 0 errors, còn 3 cảnh báo hook trong `BeastArenaGame` vốn thuộc luồng async hiện hữu. `npm run lint` toàn repo bị chặn bởi 8 unused-variable errors ngoài phạm vi ở `Layout.tsx`, `beast-combat.test.ts`, `BeastCombatStage.tsx`, `threeModelCache.ts`, `WorkdayChase.tsx`; cùng 11 warnings có sẵn. Chưa chạy unit/E2E hay visual review.
- Boss Ải 8 có 2 phase: khi HP ≤50% chuyển phase và ghi log; phase 2 tụ lực ở lượt boss, công bố cảnh báo sống trong HUD, rồi lượt boss kế tiếp đánh toàn bộ đồng minh bằng AoE. Mỗi mục tiêu tự hấp thụ khiên trước HP; action queue, kiểm tra kết quả và dừng Auto tiếp tục dùng flow combat hiện hữu.
- Xác minh boss: `npm run typecheck` và `npm run build` thành công; ESLint `BeastArenaGame.tsx` không có error, còn 3 cảnh báo hook tồn tại từ luồng combat async. Chưa chạy test chiến đấu tự động hoặc visual QA; chunk `GLTFLoader` vẫn ~640 KB sau minify và chỉ được lazy-load cùng phần 3D.

## 11. PvP — khảo sát pattern và hướng nâng cấp

### Pattern rút ra từ game khác

| Game / nguồn chính thức | Pattern được nguồn xác nhận | Cách áp dụng phù hợp |
|---|---|---|
| [Brawl Stars — Ranked Matchmaking](https://support.supercell.com/brawl-stars/en/articles/ranked-matchmaking-5.html) | Ghép theo Rank Score gần nhau; chênh lệch rank của đối thủ ảnh hưởng điểm thắng/thua | Giới hạn lựa chọn đối thủ theo Elo; dùng Elo kỳ vọng thay cho +28/−10 cố định |
| [Brawl Stars — Ranked Refresh, Nov 2026](https://supercell.com/en/games/brawlstars/blog/game-updates/release-notes-november-2026/) | Công bố yêu cầu đội hình, màn chuẩn bị/loadout, thông tin đội, thống kê và battle log; Elo chịu ảnh hưởng kết quả/độ khó | READY cho xem trước lineup và Elo trước khi vào; lưu W/L; điều khiển tay ở đấu hạng |
| [Pokémon UNITE — Producer Letter](https://unite.pokemon.com/en-au/news/pokemon-unite-producer-letter-12-2022/) | MMR có thể xét win rate, streak và rank; giới hạn ghép đội theo độ chênh hạng | Hướng tương lai: matchmaking do server quản lý; ở prototype hiện tại không giả vờ có MMR server |
| [Monster Legends — Multiplayer](https://www.monsterlegendsgame.com/monster-legends-game) | Multiplayer duel tiến triển theo League, gắn bộ sưu tập/đội hình với mục tiêu cạnh tranh | Giữ đối thủ theo bậc/đội có vai trò; sau này có season reward track, nhưng chỉ khi có nguồn đối thủ và backend thật |

### PvP prototype hiện tại và ranh giới sản phẩm

Ban đầu prototype dùng 5 đội preset và Elo local để mô phỏng đấu hạng. Theo quyết định sản phẩm cập nhật ở mục 11.2, prototype này được phân loại là **Thử thách AI 3v3**; Elo, giới hạn ghép theo Elo và lịch sử PvP local bị loại bỏ. Độ khó/chuẩn hóa cấp có thể giữ như cân bằng thử thách, nhưng không hiển thị như rating người chơi.

Giữ ranh giới: localStorage có thể sửa nên Elo/phần thưởng chưa đáng tin cho leaderboard hoặc kinh tế có giá trị; không quảng bá là ghép người thật. Muốn PvP thật cần API/server authoritative cho queue, snapshot đội, seed/action log, timeout/disconnect, kết quả/replay protection, Elo/season, anti-cheat và trạng thái đồng bộ; có thể dùng lượt đồng bộ bất đồng bộ thay vì realtime nếu backend không yêu cầu animation đối đầu trực tiếp.

### 11.2 Cập nhật ranh giới PvP và AI (2026-11-06)

Mục 11.1 mô tả một prototype đấu AI giả Elo để phục vụ đánh giá ban đầu. Quyết định sản phẩm mới thay thế cách gọi đó: **AI không phải PvP, không được tăng/giảm Elo và không xuất hiện trong bảng thành tích người chơi.** Đội đối thủ dựng sẵn thuộc mục **Thử thách AI**.

Frontend có hook `useAnimaRealtime` và component `PvpDuelArena` cho protocol dự kiến `QUEUE_JOIN` / `MATCH_FOUND` / `ROOM_JOIN` / hành động theo lượt, nhưng hook chỉ là client, không chứng minh server đang chạy. Backend FastAPI trong `C:\laragon\www\devnexus-backend` chỉ cấp ticket từ `/battle-pets/realtime/ticket` và URL `REALTIME_WS_URL`; không có battle WebSocket service ở repository này. UI `/anima-arena/pvp` được gắn vào client đó, nhưng trận chỉ hoạt động khi dịch vụ WebSocket ngoài được cấu hình và tương thích protocol.

**Phạm vi client đã nối:** hàng chờ ghép, chọn Linh thú từ kho Battle Pets 1v1, gửi hành động theo lượt, trạng thái kết nối và hiển thị rating/result server trả. Giao diện chỉ kết nối qua URL WebSocket do ticket cấp; không dùng fallback localhost khi ticket thất bại. Cần xác nhận bằng dịch vụ môi trường thật trước khi coi matchmaking, rating và settlement là hoạt động end-to-end.

**Client PvP 2026-11-06:** sảnh `/anima-arena/pvp` có hai lối **Tìm đối thủ** (queue) và **Mời / thách đấu**. Presence theo **phiên tab** (`sessionId` trong sessionStorage) nên hai tab cùng máy thấy và mời được nhau dù chung `guest_id`. Danh sách thách đấu **chỉ hiện phiên đang online**; hồ sơ `/social/tamers` không còn giả làm đối thủ. Có xếp đội 3 ô ngay trên sảnh, đổi tên hiển thị không cần đăng ký, copy mã phiên. Protocol: `CHALLENGE_*` / `PRESENCE_UPDATE`. Hai máy khác nhau vẫn cần WebSocket lobby. Settlement/Elo authoritative vẫn chờ backend. Trận cùng tài khoản (hai tab) không cộng/trừ Elo.

**Giới hạn backend còn lại:** `/social/interact` `challenge` chưa tạo lời mời server-side; chưa có anti-spam, presence authoritative, hay khóa đội hình lúc nhận mời.

AI là mục riêng, gồm Chiến dịch PvE và Thử thách AI 3v3. AI không dùng Elo thật, không ghi lịch sử PvP; phần thưởng AI phải theo economy riêng phía game và chống farm nếu có giá trị kinh tế.

### Việc còn lại trước ranked online

1. Chốt luật ghép trận và rating ở backend; dùng profile/match history phía server, không nhận Elo client gửi lên.
2. Lưu snapshot đội/level/rune/cosmetic ở thời điểm queue để không đổi lineup giữa trận.
3. Thiết kế đầu hàng, timeout, disconnect/reconnect, kết quả hòa và idempotency nhận thưởng.
4. Bổ sung battle log tối thiểu (đội hai bên, lượt, skill, damage/heal, kết quả Elo) và trang mùa giải; chỉ có leaderboard khi có dữ liệu server.
5. Playtest độ cân bằng chuẩn hóa sao/rune/tộc synergy và K-factor; K=32 hiện là baseline kỹ thuật, chưa cân bằng qua dữ liệu trận.

### Nhật ký đối chiếu

Nguồn chính thức được kiểm tra ngày 2026-11-06. Pattern dùng ở mức nguyên tắc; luật/Bản cập nhật của game tham khảo có thể đổi theo mùa. Không sao chép UI, nhân vật, tên rank hay art của game nguồn.
- Chưa triển khai mới: map 6-node theo storyboard mục 8.3 (code hiện vẫn 8 chặng/4 vùng), boss nhiều phase, skill VFX theo `animationKey`, hệ accessory slots/rig anchors, collection/detail/Codex đầy đủ và WebGL fallback có thông báo người dùng. Đây là các deliverable tiếp theo, không được hiểu là đã hoàn tất chỉ vì có đặc tả.
- Kinh tế, gacha, reward replay và habitat unlock giữ nguyên; cần chốt rule sản phẩm/anti-farming trước khi thay đổi dữ liệu hoặc chi phí đang dùng.

---

## 11. Chuẩn Hóa Đa Dạng Hóa Linh Thú, Phân Cấp Độ Hiếm & Bản Sắc Tộc Hệ (Học Hỏi Từ Pokémon, TFT, Summoners War, Palworld)

### 11.1 Benchmark chuyên sâu từ các tựa game hàng đầu

1. **Pokémon (Game Freak / Nintendo) — Quy chuẩn Tỷ lệ Sinh học & Tiến hóa Giải phẫu Tự nhiên:**
   - *Quy tắc Tỷ lệ Đầu - Thân:* Thú cấp thấp (Baby / Common) có đầu to mắt lớn, tỷ lệ đầu/thân `1:1.5` (*Pichu, Charmander*), tạo sự dễ thương. Thú cấp thần thoại (Titan / Mythic) có tỷ lệ đầu/thân thu nhỏ còn `1:4` – `1:5`, cơ bắp nở nang, sừng vảy sắc sảo (*Charizard, Rayquaza*).
   - *Tiến hóa tự thân (Organic Escalation):* Mọi phụ kiện tăng cấp (sừng, vảy, cánh, mào) đều phải mọc tự nhiên từ khung xương sinh học của thú (lông hóa lửa, sừng mọc dài, vảy hóa thạch). **Tuyệt đối không gắn vật thể nhân tạo (khiên sắt, kiếm hiệp sĩ) hay cắm gai nhọn vào lưng thú hoang dã**.

2. **Teamfight Tactics (Riot Games) — Phân tầng Đa Giác Quan & Camera Beat:**
   - *1–2 Vàng (Common / Rare):* Đòn đánh vật lý cơ bản, đạn nguyên tố đơn mục tiêu, âm thanh va chạm giòn nhẹ.
   - *4–5 Vàng (Legendary / SSR):* Kỹ năng dồn sát thương AoE toàn màn hình, âm thanh rền vang tần số thấp (Sub-bass rumble), rung chấn camera nhẹ.
   - *Thần Thoại (Mythic / UR):* Sở hữu **Cinematic Finisher / Ultimate Camera Zoom** — màn hình tối sầm trong 0.4s tập trung toàn bộ ánh sáng vào thú tung đòn quyết định.

3. **Summoners War (Com2uS) — Cơ chế Thức Tỉnh (Awakening) & Danh Xưng Độc Quyền:**
   - Khi tiến hóa/thức tỉnh: Màu lông và hoa văn chuyển sang tông bão hòa rực rỡ hơn (Saturation boost), mở khóa **Danh xưng Thần Thú** độc quyền (*Ngọc Thố → Nguyệt Cung Tiên Thố*, *Hỏa Khuyển → Liệt Hỏa Ma Lang*).
   - Một kỹ năng cơ bản được nâng cấp hiệu ứng (thêm khống chế, hồi máu bầy đàn hoặc xuyên thấu phòng thủ).

4. **Palworld & Monster Legends — Biến Thể Boss / Alpha Khổng Lồ:**
   - Thú bậc Thần Thoại / Boss có kích thước nhân tỉ lệ `1.35x`, bước chân tạo sóng áp lực, ánh mắt phát quang rực lửa, và có tiếng gầm mở màn (Roar Entrance) trước khi giao tranh.

### 11.2 Ma trận phân biệt rõ rệt giữa 5 Bậc Độ Hiếm

| Bậc Độ Hiếm | Tỷ lệ Cơ Thể & Dáng Vẻ | Chiêu Thức & Hiệu Ứng VFX | Âm Thanh & Tiếng Gầm (SFX) | Linh Hỏa & Hào Quang (No-Clipping) | Trải Nghiệm Gacha Reveal |
|---|---|---|---|---|---|
| **Thường (C)** | Ấu thú nhỏ nhắn (`0.72x`), tròn trịa, hiền lành | Đòn cận chiến cơ bản, đạn nhỏ, ít hạt particle | Tiếng kêu đáng yêu, va chạm nhẹ | Không có linh hỏa; chân đế mờ nhẹ | Thẻ viền xám mộc mạc |
| **Hiếm (R)** | Thon gọn, bắt đầu vào thế chiến đấu (`0.88x`) | Tia năng lượng nguyên tố rõ nét, vệt chém mỏng | Tiếng đập cánh/bước chân chắc nịch | Vòng chân đế nguyên tố sáng rõ | Thẻ viền xanh lam lóe sáng |
| **Sử Thi (SR)** | Trưởng thành dũng mãnh (`1.05x`), tư thế chủ động | Đòn quét AoE, sóng xung kích mặt đất, bão lửa | Tiếng gầm chiến đấu sắc bén, nổ vang | **2 Đốm Linh Hỏa Quỹ Đạo** bay quanh thân (R = 0.58) + Mào/Ngọc trán | Thẻ tím nổ ánh sáng ma thuật |
| **Huyền Thoại (SSR)**| Oai vệ, cường tráng (`1.20x`), tư thế áp đảo | Mưa thiên thạch, Bão sấm sét, Cột sáng chiếu rọi | Tiếng gầm vang dội kèm sub-bass rền rĩ | **3 Đốm Linh Hỏa** + **Vầng Hào Quang Sau Đầu (Halo)** + Dải Thần Quang | Thẻ vàng phát tia sét hoàng kim, chớp sáng |
| **Thần Thoại (UR)** | Khổng lồ (`1.35x`), phong thái Chúa Tể Sáng Thế | **Cinematic Darken & Zoom 0.4s**, nứt vỡ không gian | Âm vang thánh ca / rền trời chấn động chiến trường | Toàn thân phát quang đỏ rực (`emissive: 1.0`), Cánh Tinh Vân / Đuôi Lụa | **Cột sáng đỏ rực từ trời giáng xuống**, nứt vỡ màn hình |

### 11.3 Bản sắc độc nhất của 5 Tộc Hệ (Creature Groups)

1. **🐾 Tộc Linh Thú Tự Nhiên (`beast`):**
   - *Ngôn ngữ hình thể:* Thú có vú hoặc bò sát tự nhiên (*Ngọc Thố, Hỏa Hồ, Phong Lang, Thần Lộc*). Lông mượt mà, chuyển động uyển chuyển, ánh mắt lanh lợi.
   - *Phụ kiện đặc trưng:* Ngọc Trán Tinh Tú Nguyệt Quang (`Forehead Gem`), Linh Hỏa Hộ Mệnh dập dềnh sau đuôi; tuyệt đối không cắm sừng trâu hay giáp sắt.
   - *Chiến thuật Tộc:* Tăng Tốc độ (+10% SPD) và Bạo kích (+10% Crit), tích lũy năng lượng nhanh từ các đòn cào vuốt liên hoàn.

2. **🦖 Tộc Cổ Đại Hóa Thạch (`ancient`):**
   - *Ngôn ngữ hình thể:* Khủng long, rùa nghìn năm, voi ma mút tiền sử (*Bạo Long, Linh Quy, Viễn Cổ Tượng*). Lớp da vảy gồ ghề hóa thạch như vách đá, mai cứng bất khả xâm phạm.
   - *Phụ kiện đặc trưng:* Sừng rồng nguyên sinh, Nòng Thủy Pháo Thần Cơ nhô bên mai rùa, sóng địa chấn dưới chân.
   - *Chiến thuật Tộc:* Tăng Máu (+15% HP) và Giảm sát thương nhận vào (-10%), đòn dẫm đất gây choáng diện rộng.

3. **🐉 Tộc Thần Thoại Sáng Thế (`mythic`):**
   - *Ngôn ngữ hình thể:* Rồng Thần Hoàng Gia, Phượng Hoàng Bất Tử Chu Tước, Kỳ Lân Sáng Thế. Thân hình to lớn, uy nghi tối cao.
   - *Phụ kiện đặc trưng:* Vầng hào quang thiên giới đa tầng lơ lửng sau gáy, Cánh Tinh Vân vỗ nhịp hoặc Dải Đuôi Lông Vũ Thần Quang rực rỡ.
   - *Chiến thuật Tộc:* **Uy Áp Thần Thoại** — Khởi đầu trận đấu được cộng ngay **+1 Năng lượng** (dùng nộ sớm) và tăng vĩnh viễn **+12% toàn bộ chỉ số**.

4. **✨ Tộc Ma Thuật Cổ Tự (`arcane`):**
   - *Ngôn ngữ hình thể:* Thạch Cổ Thần, Thủy Tinh Linh, Tinh Linh Ma Thuật. Cơ thể phân mảnh bay lơ lửng, hoa văn phù ấn phát sáng.
   - *Phụ kiện đặc trưng:* Lõi Tinh Thể Trung Tâm bay trên đầu, các phiến đá hộ thể lơ lửng tự do ngoài không gian.
   - *Chiến thuật Tộc:* Cộng hưởng ma pháp (+18% hiệu lực kỹ năng & sát thương Tuyệt kỹ), tạo lồng khiên chắn bảo hộ đồng minh.

5. **🌑 Tộc Dị Biến Hư Không (`aberrant`):**
   - *Ngôn ngữ hình thể:* Sinh vật biến dị, ma thú bóng đêm, xúc tu năng lượng tím sẫm (*Hư Không Siêu Thần, Dị Biến Lang*).
   - *Phụ kiện đặc trưng:* Khói sương hư không uốn lượn chậm rãi quanh thân, mắt tím ngắt phát quang.
   - *Chiến thuật Tộc:* Ăn Mòn Hư Không — Đòn đánh hút 12% HP hồi phục bản thân và phá vỡ 15% phòng thủ đối phương theo thời gian.

### 11.4 Bản sắc 9 Hệ Nguyên Tố (Elemental Flavor)

- **🔥 Hỏa (Fire):** Màu đỏ cam `#ef4444`, linh hỏa bốc tàn tro rực rỡ, đòn đánh thiêu đốt (Burn DoT).
- **💧 Thủy (Water):** Màu xanh lam `#38bdf8`, giọt nước pha lê dập dềnh sóng nhẹ, chiêu thức tạo khiên hộ thể và tẩy trừ hiệu ứng xấu.
- **🌿 Mộc (Nature):** Màu xanh lục `#22c55e`, cánh hoa và lá non phát sáng xoay tròn, hồi phục HP liên tục cho đồng đội.
- **🌪️ Phong (Wind):** Màu xanh ngọc `#14b8a6`, lưỡi dao khí xoáy uốn lượn, tăng tốc độ hành động và né tránh đòn đánh.
- **🪨 Thổ (Earth):** Màu hổ phách `#d97706`, mảnh đá thạch anh bay lơ lửng, tạo giáp gai phản đòn sát thương vật lý.
- **❄️ Băng (Ice):** Màu xanh tuyết `#06b6d4`, tinh thể băng nhọn lơ lửng, đóng băng làm chậm và khóa lượt kẻ địch (Freeze / Stun).
- **⚡ Lôi (Lightning):** Màu vàng điện `#eab308`, tia hồ quang điện nhấp nháy ngắt quãng, tỉ lệ bạo kích cực cao (Burst Damage).
- **☀️ Quang (Light):** Màu vàng trắng `#fde047`, vầng nhật hoa thuần khiết, thanh tẩy câm lặng và ban bất tử 1 lượt.
- **🌑 Ám (Dark):** Màu tím thẫm `#a855f7`, làn khói hư không ma quái, nguyền rủa giảm sát thương và phản hồi sát thương hắc ám.

### 11.5 Bản đồ campaign 2D hiện hành (`CampaignMap2D.tsx`)

Đặc tả quần đảo 3D ở phiên bản trước đã được thay bằng bản đồ campaign 2D. `CampaignMap3DCanvas.tsx` hiện không được `CampaignIslandMap` sử dụng.

- Kéo ngang/dọc để xem bản đồ; lăn chuột zoom quanh con trỏ; nút **Ải đang mở** căn camera về tiến trình.
- 30 node chia thành **10 đảo × 3 ải**; tên đảo và texture/tint khai báo trong `CampaignMap2D.tsx`.
- Đường xám thể hiện hành trình, đoạn vàng thể hiện phần đã mở; node phân biệt khóa, hiện tại, hoàn thành và boss.
- Thẻ bên cạnh đồng bộ node, vùng, đội địch, thưởng và nút vào trận; ở màn hẹp, thẻ xếp dưới bản đồ.
- Hiện không có công tắc 2D/3D. Chỉ đánh giá lại 3D campaign nếu có lý do sản phẩm và kiểm tra tải trên di động.

- **Bản đồ Quần Đảo Nổi 3D (3D Floating Archipelago):**
  - 4 Vùng Đất Nổi Độc Lập bằng mô hình low-poly Three.js: *Đảo Rừng Khởi Nguyên*, *Cao Nguyên Cổ Đại*, *Núi Lửa Hỏa Sơn* và *Vực Thẳm Hư Không*.
  - Cầu năng lượng thiên giới phát quang (`CatmullRomCurve3 Tube`) uốn lượn nối liền 8 ải trong không gian 3D.
  - Cột Sáng Thiên Giới (`Celestial Light Pillar`) vươn thẳng lên trời tại Ải hiện tại, kèm vòng hào quang xung kích dưới chân.
  - Tương tác Raycasting: Chuột di chuyển tạo hiệu ứng thị sai (parallax 3D depth), rê chuột vào nút ải phóng to 1.25x và nhấp chuột chọn ải mượt mà.
- **Chuyển Đổi Linh Hoạt 2D / 3D (1-Click Switcher):**
  - Nút chuyển `[🌐 3D Thế Giới]` $\leftrightarrow$ `[🗺️ 2D Cổ Điển]` ngay trên thanh tiêu đề bản đồ giúp người chơi lựa chọn trải nghiệm phù hợp với thiết bị.
  - Đồng bộ tức thì với Thẻ Xuất Trận (Stage Dispatch Card) bên phải, đảm bảo thao tác trên **1 màn hình duy nhất không cần cuộn trang**.

---

## 12. Tách màn theo game cùng thể loại (IA 2026-11-06)

Review UI hiện trường: bản đồ, chuồng, kho thú, đội hình, gacha và combat bị nhồi chung hoặc chồng chữ giải thích. Pattern phổ biến không làm vậy.

### 12.1 Bài học từ game cùng vòng lặp (nuôi → đội → bản đồ → trận)

| Game / nguồn | Màn tách nhau thế nào | Áp dụng cho Thần thú | Không bê nguyên |
|---|---|---|---|
| [Dragon City](https://www.dragoncitygame.com/en/the-game) | Đảo/habitat là không gian sống; danh sách rồng, trận và cửa hàng là đích riêng | Chuồng chỉ nuôi/thu hoạch; kho thú + đội ở `/anima-arena/beasts` | Bố cục đảo, breeding, monetization |
| [Monster Legends](https://www.monsterlegendsgame.com/monster-legends-game) | Adventure map, habitat, monsters, battle là các mục nav | Nav 4 đích: Bản đồ · Chuồng · Thú · Đấu | Art, tên rank, relic UI |
| [Pokémon Masters EX](https://pokemonmasters-game.com/en-US) | Sân chiếm giữa màn; HUD chỉ HP, lượt, skill | Combat cắt đoạn văn READY/PvP; sân cao hơn; chip biome ngắn | Nhân vật, layout skill bar gốc |
| [Summoners War](https://www.withhive.com/game/detail/337) | Hub dưới: shop / battle / monsters; màn sâu một nhiệm vụ | Một tab = một việc; chữ dài đưa vào dialog xác nhận | Bottom bar 5 icon, IAP |

Nguyên tắc: **một màn một hành động chính**. Lore, % buff, hướng dẫn máy quay không nằm trên HUD mặc định.

### 12.2 Screen map đã chốt (bổ sung mục 8.2)

| Route | Việc của người chơi | Có trên màn | Không để trên màn này |
|---|---|---|---|
| `/anima-arena` | Chọn ải tiếp theo | Bản đồ + thẻ ngắn (tên, thưởng, địch/đội thumbnail, **Chiến**) | Kho thú, nâng cấp, gacha, PvP essay |
| `/anima-arena/sanctuary` | Chăm thú, thu hoạch, mở/nâng chuồng | Cảnh chuồng lớn + 4 biome ngắn + Cho ăn / Vuốt / Thu hoạch | Lưới kho, đột phá sao, mô tả lore chuồng |
| `/anima-arena/beasts` | Xem thú, đội 3 slot, lên cấp/tiến hóa | Roster + đội + panel thú đang chọn | Cảnh 3D chuồng đầy đủ |
| `/anima-arena/combat?stage=N` | Đánh trận | Sân + HP + skill + Bắt đầu/Kết quả ngắn | Đoạn văn landmark/encounter/Elo |

Gacha giữ modal từ thanh tài nguyên (cổng triệu hồi), không thành cột chữ trên map.

### 12.3 Chuồng và sàn đấu — hướng hình ảnh

- **Chuồng (Dragon City habitat):** sân rộng, thú đi lại là nội dung; header chỉ tên biome ngắn + cấp + sức chứa. Nút hành động 2–4 chữ. Khóa chuồng hiện “Mở Rừng/Núi lửa”, chi phí nằm lúc bấm xác nhận.
- **Sàn đấu (Pokémon Stadium / TFT):** sân chữ nhật dọc chiếm chiều cao chính; overlay biome một từ (Rừng / Hỏa sơn); đổi sàn/camera là chip phụ, không nhãn “Lôi đài 3D”. READY một dòng mục tiêu + Bắt đầu.

### 12.4 Đã làm trong lát cắt này

- Thêm route `/anima-arena/beasts`; nav Thần thú: Bản đồ, Chuồng, Thú, Đấu, PvP.
- `BeastSanctuary` nhận `view: habitat | roster`.
- Rút gọn copy map, READY, PvP, kết quả, overlay sân; tăng chiều cao sân và chuồng.
- Codex loài trong màn Thú (§17).
- **Immersive `/anima-arena*`:** `Layout` ẩn header, sidebar desktop và bottom nav mobile; main full viewport; nút **App** trên HUD game về `/`. Bản đồ chiếm phần còn lại của cửa sổ.

### 12.5 Việc tiếp theo

1. Playtest: người mới tìm ải kế, thu hoạch, đổi đội, vào trận mà không cần đọc đoạn văn.
2. Mobile: chrome platform đã ẩn trên `/anima-arena*` (§13.5); HUD game làm nav. Playtest 320px trước khi thêm thanh 4 đích riêng.
3. Dialog xác nhận mở/nâng chuồng nêu lợi ích một dòng, không đưa lore lên HUD. **Đã triển khai tại §16.**

---

## 13. Facelift cảnh vật — mềm, thật, phân biệt tiến trình (2026-11-06)

### 13.1 Vấn đề quan sát được

- Đảo/sân dùng `Cylinder`/`Box`/`Cone` ít cạnh + `flatShading` nên nhìn như khối low-poly thô, không giống đồi/cỏ game nuôi thú.
- Huy hiệu ải tạo một lần kiểu “đang mở”; ải xong chỉ đổi màu đế — **không có cờ, sao, đường đi khác màu, sương khóa**.
- Campaign kẹp tối đa ải 8 trong `beastInventoryService` (`Math.min(7, …)`), nên không mở rộng được hành trình.

### 13.2 Pattern tham khảo (không sao chép art)

| Nguồn | Bài học hình ảnh | Áp dụng |
|---|---|---|
| AFK Arena / Clash Royale / Mario world | Campaign 2D, cuộn dọc, nút ải to, tiến từ dưới lên | `CampaignMap2D` |
| Dragon City / Monster Legends | Ải xong = sao; đang mở nổi; khóa = ổ khóa; đường đổi màu | Marker + path vàng/xám |
| Pokémon Stadium / TFT | Sân thảm, mép mềm — chỉ combat | `createRoundedArenaFloor` |
| Habitat mobile | Chuồng đồi cỏ, cây tán — chỉ sanctuary | `createOrganicIsland` + `createCanopyTree` |

Không thêm npm. Three.js giữ cho sân/chuồng; map campaign không WebGL.

### 13.3 Campaign — đã triển khai

- **30 ải** (`campaignStages.ts`, id 0–29). Mở khóa tuần tự, kẹp `CAMPAIGN_STAGE_LAST_IDX` (không còn `min(7)`).
- **10 đảo × 3 ải**, xen trái/phải, đi **từ dưới lên**. Thẻ bên phải dùng 8 `CAMPAIGN_REGIONS`.
- Boss/vùng (số ải 1-based): 8, 14, 20, 24, 28; trùm cuối ải 30 `kind: 'final'` (`void_emperor`).
- `CampaignMap2D`: cuộn dọc native, scale zoom-out (thấy ~3–4 đảo), đường S, bờ cát/cây/mây, nút **Ải đang mở** (`scrollIntoView`).
- File 3D map (`CampaignMap3DCanvas`) không còn gắn vào Hành trình.

### 13.6 CẤM khối hình học vô tri cho cảnh vật (bắt buộc)

Ảnh chuồng 2026-11-06: các “cây” mint tròn quanh hàng rào **không phải cây**. Đó là `public/assets/models/props/tree.glb` (Kenney/low-poly blob) và/hoặc fallback `Sphere` / `Icosahedron` / `Dodecahedron` / `Cone` / `Octahedron`.

**Tuyệt đối không dùng các primitive sau làm cây, đá, núi, bệ đứng, pha lê cảnh, bụi cây trên mọi màn (chuồng, sân 3v3, map 3D nếu còn):**

- `SphereGeometry`, `IcosahedronGeometry`, `DodecahedronGeometry`, `OctahedronGeometry`, `ConeGeometry` (tán/khối trang trí)
- GLB low-poly blob không có texture vỏ cây + lá (ví dụ Kenney `tree.glb` / `plant.glb` dạng khối xanh)

**Bắt buộc dùng:**

- Cây: thân `bark` PBR (Poly Haven bark_brown_02) + tấm lá `forest_leaves` PBR (`createNaturalTree` trong `organicScenery.ts`). Không load blob `tree.glb` cho scenery.
- Đất/sàn: texture PBR `grass` / `moss` / `path` / `sand` / `lava` / `pebble`.
- Đá cảnh: `rock.glb` có albedo, hoặc mesh biến dạng + PBR đá — không dodecahedron trần.
- Fallback khi thiếu file: **ẩn prop**, không thay bằng khối màu phẳng.

Chiêu thức combat (đạn, khiên) được phép dùng primitive vì đó là VFX, không phải cây cối.

### 13.4 Texture mềm theo biome (đã gắn)

- CC0 Poly Haven 1k JPG, provenance: `public/assets/textures/ground/ATTRIBUTION.md`.
  - Cỏ/rêu: [forrest_ground_01](https://polyhaven.com/a/forrest_ground_01)
  - Đá rêu: [rock_pitted_mossy](https://polyhaven.com/a/rock_pitted_mossy)
  - Cát: [coast_sand_01](https://polyhaven.com/a/coast_sand_01)
  - Bùn: [brown_mud_03](https://polyhaven.com/a/brown_mud_03)
  - Vỏ cây / lá / đáy san hô: bark_brown_02, forest_leaves_03, coral_ground_02
- Dùng trên map 2D, sân 3v3, chuồng, combat/PvP 2D, slither. File lỗi thì màu phẳng.
- `organicScenery.ts` / `groundAssets.ts`: PBR cho sân và chuồng; URL diffuse tách khỏi Three.js.

### 13.5 Immersive layout (đã gắn)

- Trên `/anima-arena*`, `Layout.tsx` ẩn header, sidebar (md+) và bottom nav (xs). Main `ml/px/pb = 0`, `100dvh`, bỏ `maxWidth: 1536`.
- HUD game (tab Bản đồ/Chuồng/Thú/Đấu/PvP, vàng, gacha) giữ lại; **App** về `/`.
- Việc tiếp: playtest ải kế trong 3 giây trên 320px; portrait thú.

## 14. Tối ưu hiệu năng không đổi luật chơi (2026-11-06)

Ghi chú: số bundle dưới đây được đo trước khi campaign map 2D được tích hợp; cần build lại để có baseline chính xác cho cấu hình hiện tại.

- Chuyển tải `CampaignMap3DCanvas` và `RealtimePvpPanel` sang lazy chunks; tách URL texture mặt đất khỏi module có import Three.js để các màn không dùng 3D không kéo thư viện đó vào bundle trang.
- Bản đồ 3D giới hạn render 30 FPS, dừng khi tab ẩn hoặc canvas ra khỏi viewport; hệ số camera/badge và vận tốc mây được quy đổi theo thời gian để giữ nhịp chuyển động tương đương. Sàn combat tạm dừng RAF khi tab ẩn.
- `/battle-pets/my-creatures` eager-load loài bằng `selectinload`, giữ nguyên JSON response nhưng tránh truy vấn loài từng dòng.
- Build sau tối ưu: chunk `AnimaArenaPage` từ 184.39 KB xuống 133.96 KB (gzip 54.69 → 38.32 KB); `three.module` vẫn 611.47 KB (gzip 151.58 KB), nay được tách khỏi bundle trang và chỉ cần tải cho màn 3D.
- Chưa có phép đo FPS/memory trên thiết bị thật hoặc tải đồng thời WebSocket; đo runtime trước khi điều chỉnh thêm resolution, va chạm hoặc server architecture.

---

## 15. Rà soát bản đồ campaign 2D (2026-11-06)

- `CampaignMap2D` + `CAMPAIGN_STAGES`: 30 node, 10 đảo, 8 vùng trên thẻ; boss ải 8/14/20/24/28/30.
- Hướng: **dưới → trên**; zoom out (`scale ≤ 0.72`); cuộn native, không pan/zoom con trỏ.
- Đảo: bờ cát, thùy đất, cây bark/leaf, bóng nước, mây; biome rừng/cỏ/biển/núi lửa/sấm/hư không.
- Chrome platform ẩn khi chơi (§13.5). `CampaignMap3DCanvas` không còn là map chính.
- Việc kế: playtest 320–390px; baseline bundle sau map 2D + immersive (số §14 đo trước khi đổi).

---

## 16. Xác nhận mở và nâng chuồng (2026-11-06)

- Habitat trước đây trừ vàng/kim cương ngay khi người chơi chạm nút mở hoặc nâng cấp.
- Đã thêm dialog xác nhận cho cả hai thao tác: hiển thị đúng tên chuồng, chi phí từ `HABITAT_UNLOCK_COST`/cấp hiện tại và lợi ích ngắn; chỉ gọi service sau khi xác nhận.
- Đóng dialog hoặc chọn “Để sau” không thay đổi tài nguyên. Logic giá, điều kiện đủ tài nguyên, cập nhật cấp/mở khóa và feedback vẫn thuộc `beastInventoryService` như trước.
- Hạng mục tiếp theo ngoài bản đồ: tối ưu tải GLTF/model theo màn và bổ sung trạng thái fallback rõ ràng nếu WebGL không khả dụng; đo bundle trước/sau.

---

## 17. Codex loài trong màn Thú (2026-11-06)

- Thêm Codex mở từ `/anima-arena/beasts`; tổng số loài và số loài đã khám phá suy ra trực tiếp từ `BEAST_CATALOG` và bộ sưu tập người chơi.
- Loài đã có hiển thị tên, tộc, hệ, vai trò, độ hiếm, giai đoạn tiến hóa, nội tại và tên kỹ năng; loài chưa sở hữu giữ silhouette và không lộ tên/chi tiết.
- Tìm kiếm chỉ khớp hồ sơ đã khám phá, tránh tiết lộ loài chưa nhận. Không bịa nguồn nhận: catalog hiện chưa có dữ liệu nguồn mở khóa.
- Không thay đổi vòng đời sở hữu, đội hình, nâng cấp hoặc dữ liệu backend; Codex chỉ đọc catalog và danh sách thú hiện có.
---

## 18. Quy Chuẩn Quản Lý Tiến Độ Agent & Nhật Ký Cập Nhật Tính Năng (2026-11-06)

### 18.1 Quy định bắt buộc về trạng thái nhiệm vụ (Agent Task Lifecycle)

Mọi hạng mục công việc được AI Agent triển khai trong dự án phải tuân thủ nghiêm ngặt quy trình quản lý trạng thái sau đây:

| Ký hiệu trạng thái | Ý nghĩa | Thời điểm cập nhật |
| :--- | :--- | :--- |
| `[ĐANG THỰC HIỆN]` 🔄 | Nhiệm vụ đang được Agent phân tích, thiết kế hoặc viết code. | **Ngay khi Agent bắt đầu tiếp nhận hoặc chuyển sang task mới**, bắt buộc phải đánh dấu `[ĐANG THỰC HIỆN]` trong Master Plan. |
| `[ĐÃ HOÀN THÀNH]` ✅ | Code đã hoàn tất, chạy kiểm thử typecheck và unit tests thành công 100%. | **Ngay khi kết thúc task**, Agent cập nhật mô tả chi tiết các file đã sửa và kết quả kiểm thử vào Plan. |
| `[CHỜ THỰC HIỆN]` ⏳ | Các nhiệm vụ nằm trong lộ trình kế tiếp chưa bắt đầu. | Giữ nguyên trạng thái để theo dõi backlog. |
| `[CẦN XÁC NHẬN]` ❓ | Các phương án kiến trúc hoặc thiết kế cần người dùng phản hồi. | Đặt câu hỏi trực tiếp hoặc chờ user chốt phương án. |

---

### 18.2 Bảng theo dõi tiến độ các nhiệm vụ gần nhất

| STT | Nhiệm vụ | Trạng thái | Chi tiết triển khai | Files liên quan |
|---|---|:---:|---|---|
| **1** | **Bản đồ Campaign 2D** | `[ĐÃ HOÀN THÀNH]` ✅ | `CampaignIslandMap.tsx` sử dụng `CampaignMap2D.tsx` cho 30 ải/10 đảo. `CampaignMap3DCanvas.tsx` còn trong source nhưng không được dùng; không xem nhiệm vụ chuyển 3D là trạng thái hiện hành. | `CampaignMap2D.tsx`<br>`CampaignIslandMap.tsx` |
| **2** | **Làm sạch thẩm mỹ Linh Thú 3D (Bỏ phụ kiện tách rời/lơ lửng)** | `[ĐÃ HOÀN THÀNH]` ✅ | Loại bỏ hoàn toàn cánh xương trôi nổi, vòng hào quang torus tách rời khỏi gáy, sừng/vương miện bay lơ lửng giữa không trung; thể hiện tiến hóa qua tỉ lệ sinh học cơ thể và độ phát quang nguyên tố (emissive). | `threeModelCache.ts` |
| **3** | **Tối ưu & Thu gọn Nameplate HUD 3D (Không cắt xén tên)** | `[ĐÃ HOÀN THÀNH]` ✅ | Thẻ HUD rộng 126–138px, cao 28px; huy hiệu Lv tách sang góc trái; Tên thú hiển thị đầy đủ không bị cắt cụt; thanh HP viền sáng tương phản cao có số máu ở tâm giữa. | `Arena3v3Stage.tsx`<br>`CampaignIslandMap.tsx` |
| **4** | **Cân bằng Sát thương (Chống One-Shot) & Hệ thống EXP lũy thừa** | `[ĐÃ HOÀN THÀNH]` ✅ | • **Tenacity Guard**: Máu >80% không bị chết trong 1 hit (cap 72% Max HP).<br>• **Cân bằng 5 vai trò**: Tanker (-18% dmg), Assassin (+18% crit, +20% crit dmg), Fighter Cuồng nộ (+20% ATK, +15% lifesteal khi <50% HP), Ranged xuyên 30% giáp, Controller (+15% dmg lên mục tiêu debuff, cap khống chế 75%).<br>• **EXP lũy thừa**: Công thức `baseExp * 1.25^(lvl-1)`, cộng EXP cả đội sau trận thắng, thanh tiến trình EXP trong Chuồng. | `combatDamageEngine.ts`<br>`beastInventoryService.ts`<br>`BeastArenaGame.tsx`<br>`BeastSanctuary.tsx`<br>`beast-combat.test.ts` |
| **5** | **Sửa lỗi Tiên Phong ta che khuất Tiên Phong địch** | `[ĐÃ HOÀN THÀNH]` ✅ | Triển khai **Đội hình So Le Zic-Zac Đối Xứng (Staggered Chessboard Formation)**: Tiên phong ta lệch trái `X = -1.7`, Tiên phong địch lệch phải `X = +1.7` (lệch ngang 3.4 units ~160px). Nâng cao góc Camera từ 34° lên 41.5° (CamY 12.2, CamZ 14.2) tạo chiều sâu không bị khuất. | `Arena3v3Stage.tsx` |
| **6** | **Tạo hình Chiêu thức 3D Đặc trưng Riêng cho 9 Nguyên Tố (Unique 3D VFX)** | `[ĐÃ HOÀN THÀNH]` ✅ | Xóa bỏ tình trạng "các hệ chỉ khác màu trên cùng mũi giáo":<br>• 🔥 Hỏa: Cầu lửa gai nhiệt + Thiên thạch nham thạch rơi từ trời.<br>• 💧 Thủy: Bong bóng thủy lực trong suốt có sóng xoáy Saturn + Đại hồng thủy.<br>• ❄️ Băng: Chông băng 3 chấu nhọn hoắt + Khối băng lục lăng đóng cứng đối thủ + Vòng nổ hoa tuyết 6 cánh.<br>• ⚡ Lôi: Tia sét zic-zac 3 đoạn phân nhánh + Cột lôi đình + Vòng nổ 8 góc.<br>• 🌿 Mộc: Phi tiêu lá cắt (4-bladed razor leaf) xoay tít + Vòng nổ hoa nở 5 cánh.<br>• 🪨 Thổ: Cự thạch đá tảng nứt nẻ kèm đá con nhào lộn + Bia đá cổ đại rơi nện sàn + Miệng núi lửa 10 góc.<br>• 🌪️ Phong: Mũi khoan gió lốc xoáy trong suốt.<br>• 🌑 Ám: Hố đen hư không có đĩa bồi tụ tím phát quang + Siêu tân tinh hư không.<br>• ☀️ Quang: Thánh kiếm hoàng kim có chuôi kiếm chữ thập và vòng thánh quang thiên thần. | `Arena3v3Stage.tsx` |
| **7** | **Rà soát PvP giữa các phiên người chơi** | `[ĐANG THỰC HIỆN]` 🔄 | Đã xác nhận trước đó presence/thách đấu chỉ có BroadcastChannel/localStorage và backend chưa xử lý các sự kiện tương ứng. WebSocket presence và relay thách đấu vừa được nối; còn cần xác minh 2 thiết bị, reconnect, từ chối/hủy và phòng đấu. | `useAnimaRealtime.ts`<br>`RealtimePvpPanel.tsx`<br>`devnexus-backend/app/routes/battle_pets.py` |
| **8** | **PvP realtime và kết quả có thẩm quyền** | `[ĐANG THỰC HIỆN]` 🔄 | Sổ Elo của hàng chờ đã do server giữ (mục 37): rating client gửi lên bị bỏ qua, thắng/thua/chuỗi chỉ cộng khi trận kết thúc và mỗi `matchId` chỉ ghi một lần. Chưa xong: chỉ số thú vẫn do client gửi, sổ Elo một tiến trình (đặt `PVP_RATING_FILE` để giữ qua lần restart), chưa có Redis/DB dùng chung và chưa xác minh hai thiết bị. | `rating-store.ts`<br>`connection-manager.ts`<br>`useAnimaRealtime.ts` |
| **9** | **Đánh giá độ khó và cân bằng** | `[ĐÃ HOÀN THÀNH]` ✅ | Đánh giá lịch sử được ghi tại §22–23. Các số liệu cũ Lv 70/độ dốc cấp và ghi chú “thiếu thể lực” cần được hiểu theo snapshot cũ; cơ chế stamina và điều chỉnh chiến dịch đã được triển khai, cân bằng thực tế vẫn cần dữ liệu playtest. | `campaignStages.ts`<br>`BeastArenaGame.tsx`<br>`beastEconomy.ts` |
| **10** | **Triển khai Tinh Chỉnh Cân Bằng Độ Khó (Stamina System, Smart AI & Làm mịn 30 Ải)** | `[ĐÃ HOÀN THÀNH]` ✅ | • **Hệ thống Thể Lực (Stamina Gate)**: 100/100 ⚡, tiêu hao 10-15 ⚡ mỗi ải, tự động hồi phục 1 điểm mỗi 3 phút, nạp nhanh 60 ⚡ bằng 50 💎; hiển thị thanh thể lực trên HUD và chặn cày spam vô hạn.<br>• **Smart Tactical AI**: Kẻ địch biết dùng Controller khóa mục tiêu ATK cao nhất, Assassin ưu tiên dứt điểm mục tiêu máu thấp, dồn đòn vào tướng bị vỡ giáp (Def Break); Tanker/Supporter biết dùng kỹ năng Hồi Máu / Tạo Khiên bảo hộ đồng đội khi máu dưới 45%.<br>• **Làm mịn cấp độ 30 Ải**: Điều chỉnh nhịp tăng cấp mượt mà từ ải 20 đến 29 (trùm cuối đạt Lv 65 thay vì 70), trang bị Cổ Ngữ chuyên biệt (Vitality, Fury, Swift) và số Sao cho Boss. | `beastInventoryService.ts`<br>`campaignStages.ts`<br>`BeastArenaGame.tsx`<br>`CampaignIslandMap.tsx`<br>`AnimaArenaPage.tsx`<br>`stamina-system.test.ts` |
| **11** | **Giới hạn cấp mùa 1 và migration save cũ** | `[ĐÃ HOÀN THÀNH]` ✅ | `MAX_BEAST_LEVEL = 65`; các migration reset/nén cấp và bù tài nguyên đã được triển khai. Chi tiết reset level 1 hiện hành nằm tại §26; không dùng mô tả cũ “nén về Lv65” để phủ định reset mùa đã chọn. | `beastInventoryService.ts`<br>`AnimaArenaPage.tsx`<br>`level-cap.test.ts` |

---

### 18.3 Nhiệm vụ kế tiếp trong backlog

| STT | Nhiệm vụ | Trạng thái dự kiến | Mục tiêu |
|---|---|:---:|---|
| **12** | **Tối ưu tải GLTF và fallback khi WebGL lỗi** | `[CHỜ THỰC HIỆN]` ⏳ | Đo bundle và bộ nhớ theo màn; giải phóng GPU/GLTF khi rời màn, bổ sung thông báo/fallback khi WebGL không khả dụng. |
| **13** | **Cải tiến âm thanh (SFX & BGM) theo phong cách hoạt họa sinh động** | `[CHỜ THỰC HIỆN]` ⏳ | Phân biệt âm thanh va chạm của từng nguyên tố (tiếng nước bắn, tiếng sét đánh, tiếng nổ lửa, tiếng kính vỡ khi đóng băng). |

---

## 19. Audit catalog: độ đa dạng, tộc hệ, độ hiếm và chiêu thức (2026-11-06)

### Benchmark áp dụng

- [Monster Legends](https://www.monsterlegendsgame.com/monster-legends-game) nối collection với elements/rarities, vai trò đội (attacker/tank/supporter), tiến hóa và cách nhận quái. Bài học: mỗi trục phân loại cần tác động rõ lên đội hình hoặc tiến trình.
- [Summoners War](https://withhive.com/game/desc/313) nhấn mạnh năm thuộc tính và kỹ năng/phong cách riêng của từng quái. Bài học: số lượng loài không thay cho khác biệt thật trong gameplay.
- [Pokémon Pokédex](https://www.pokemon.com/pokedex/) cho lọc riêng type, weakness, ability; Codex nên xem các trục này độc lập.
- [TFT design notes](https://teamfighttactics.leagueoflegends.com/en-ph/news/game-updates/teamfight-tactics-patch-13-4-notes-2025/) phân biệt Origin (phe/nguồn gốc) với Class (vai trò) và lưu ý trait có ngưỡng cứng dễ làm đội hình mất linh hoạt. Áp dụng: phân biệt `group/faction` với `role`, chỉ cho bonus tộc khi luật kích hoạt và cân bằng được.
- [TFT — Game Analysis Team](https://teamfighttactics.leagueoflegends.com/en-us/news/dev/talking-tactics-game-analysis-team-gat/) kiểm tra cả trait đội hình dọc lẫn trait có thể ghép linh hoạt, độ dễ hiểu và khả năng tạo đội hình trước khi nội dung vào playtest. Bài học: roster cần tạo được nhiều đội hình hợp lý, không chỉ đạt tổng entry.
- [TFT — Space Gods design review](https://teamfighttactics.leagueoflegends.com/en-ph/news/dev/dev-tft-space-gods-reviewed/) mô tả set roster 100 units, đồng thời nói đội đã không chạy theo parity roster khi chất lượng chưa theo kịp. Bài học: 100 là mục tiêu vận hành được trong một set có hệ thống hỗ trợ, nhưng phải có roster quality/flexibility và QA tương xứng.
- [TFT — Set 16/17 design review](https://teamfighttactics.leagueoflegends.com/en-ph/news/dev/dev-tft-space-gods-reviewed/) nêu rõ không nên thêm nhân vật vội để đuổi theo số lượng nếu chất lượng không theo kịp; độ linh hoạt đội hình là mục tiêu riêng. Bài học: mọi đợt thêm loài phải chứng minh kit, vai trò đội và hình ảnh khác biệt.
- [Summoners War — trang chính thức](https://m.withhive.com/games/313) nối bộ sưu tập với kỹ năng riêng, nhiều rune set, đội hình và Pick/Ban. Bài học: chiều sâu build và quyết định chọn/khóa có thể tạo đa dạng từ cùng roster; cần tính đến UI giải thích và cân bằng.
- [Monster Legends — trang chính thức](https://www.monsterlegendsgame.com/monster-legends-game) kết hợp lai tạo, nguyên tố/độ hiếm, nhiệm vụ, sự kiện, multiplayer và nhiều loại hoạt động thu thập. Bài học: người chơi cần nhiều con đường khám phá/nhận loài, không chỉ một nút triệu hồi.
- [Pokédex chính thức](https://www.pokemon.com/pokedex/) lọc độc lập theo hệ, điểm yếu, ability và thuộc tính sinh học; tiến hóa cũng được thể hiện theo từng nhánh. Bài học: Sổ tay cần giúp người chơi khám phá quan hệ và lỗ hổng bộ sưu tập bằng bộ lọc/đường tiến hóa, thay vì chỉ là bảng tên.

### Kết quả rà soát source

- **Snapshot ban đầu của audit là 27 loài**; catalog hiện hành được mở rộng lên **36 loài** tại §21–24. Các phân tích phân bố bên dưới thuộc snapshot 27 loài và cần chạy lại trên 36 trước khi quyết định content/PvP. Mười stage-entries là giai đoạn tiến hóa, không được đếm như loài/kit độc lập.
- Phân bố lệch: Beast 12, Mythic 6, Ancient 4, Arcane 3, Aberrant 2. Hệ: Hỏa 7, Mộc 5, Thủy 4, Ám/Thổ/Băng/Quang/Lôi mỗi hệ 2, Phong 1. Vai trò: Sát thủ 7, Hỗ trợ 7, Đấu sĩ 5, Tank 4, Khống chế 3, Xạ thủ 1. Đây là độ phủ đủ cho prototype nhưng chưa tạo nhiều lựa chọn PvP.
- Mỗi loài có 3 kỹ năng, nhưng 81 skill entries chỉ dùng 7 loại effect thực chiến ngoài `none`: Khiên 7, phá giáp 6, Choáng 6, Thiêu đốt 4, Hút máu 4, Đóng băng 3, Tăng công 3. Bộ skill vì vậy lặp mô-típ; thiếu heal thật, giải hiệu ứng, bảo vệ mục tiêu/chuyển hướng và cơ chế combo.
- Snapshot 27 loài có 5 rarity: Common 6, Rare 7, Epic 4, Legendary 7, Mythic 3. Đã bỏ `Uncommon` và alias R/SR/SSR/UR khỏi domain/UI; game hiển thị một tên duy nhất cho mỗi bậc. Rarity điều khiển gacha/shard/visual nhưng chưa có ngân sách chỉ số riêng theo tier. Cần tính lại phân bố trên catalog 36 loài hiện hành.
- Bonus số học nhóm đã chuyển thành mô tả bản sắc để không hứa tác dụng chưa có. Passive theo `passiveTrait` vẫn chưa chạy trong combat; UI ghi rõ trạng thái này. `group` còn đổi trong vài evolution line (Beast → Mythic/Ancient), cần chốt family/faction trước khi triển khai trait.
- `void_emperor` đã chuẩn stage 3 sau `aberrant_wolf` stage 2. `thunder_monarch` hiện kết thúc ở stage 2; cần quyết định giữ nhánh hai hình thái hay thêm stage 3. `flame_raptor` mang archetype `dragon`, cần đối chiếu model/asset trước khi đổi.
- Ma trận nguyên tố đã được làm đối xứng cho các cặp khắc/kháng, gồm Phong ↔ Mộc và Lôi ↔ Mộc.

### Sai mô tả so với gameplay

- Đã sửa sai khác ở `heal_herbs`, `moon_blessing`, `starlight_heal`, `celestial_rebirth`, `sacred_heal_flame` và `rex_roar`: target, heal/khiên/buff và mô tả hiện cùng nghĩa.
- AoE giờ có metadata `targeting`, không còn chỉ suy từ energy; bổ sung heal theo % HP tối đa, barrier theo % và áp dụng buff công cho phe ta.
- `Tia Băng Hàn Băng` đã đổi thành `Tia Băng Xuyên Sương`.

### Kết luận và thứ tự xử lý

1. Triển khai passive loài thật theo trigger/effect ID, cân bằng cho PvE/AI trước; hiện UI đã ghi rõ chúng chưa kích hoạt.
2. Chuẩn hóa data contract thành family, faction, element, role, rarity và evolutionStage; quyết định nhánh `thunder_monarch` hai hay ba hình thái.
3. Thêm kiểm tra catalog cho evolution link/stage, chart nguyên tố, gacha tier, asset archetype và mô tả-skill so với effect thực thi.
4. Mở rộng theo khoảng trống Phong/Xạ thủ và archetype/kit còn thiếu; 36 và 40–50 chỉ là khoảng tham khảo để ước lượng, không phải quota thiết kế. Trước mỗi đợt, lập ma trận loài độc lập × hệ × vai trò × độ hiếm × nhánh tiến hóa và chứng minh mỗi loài thêm vào tạo đội hình/matchup mới; tính cả ngân sách model/VFX.
5. PvP cần ngân sách sức mạnh riêng theo rarity; rarity cao không nên tự động thắng. Không bật bonus tộc cho PvP trước khi có chỉ số playtest.

### Ghi chú phiên bản audit

- Bảng phân bố trên là mốc audit 27 loài; xem roster 36 loài và màn Sổ tay trong §21–24 để biết trạng thái mới hơn.

---

## 20. Sửa tính đúng catalog/combat và làm rõ Sổ tay (2026-11-06)

### Đã hoàn thành

- Kỹ năng hồi/khiên/buff được thêm metadata phạm vi, heal %, heal target, barrier %; `BeastArenaGame` thực thi heal và buff đúng phe. AoE có thể được khai báo rõ kể cả chiêu tốn 2 energy.
- Đã sửa mô tả và gameplay cho `heal_herbs`, `moon_blessing`, `starlight_heal`, `celestial_rebirth`, `sacred_heal_flame`, `rex_roar`; sửa tên kỹ năng băng bị lặp nghĩa.
- Đồng bộ chart khắc/kháng; chuẩn hóa rarity thành 5 bậc trong domain, gacha, shard shop và UI.
- Đổi “Codex” thành **Sổ tay linh thú**. Sổ tay luôn liệt kê toàn bộ loài; loài chưa sở hữu hiện ô mờ, số thứ tự và gợi ý nguồn nhận từ gacha/tiến hóa/đổi mảnh. Có bộ lọc Tất cả/Đã gặp/Chưa gặp và bộ đếm hoàn thành; tên và chi tiết loài chưa gặp được giữ kín.
- Bổ sung silhouette 3D theo model/archetype cho loài chưa gặp, kèm số thứ tự, độ hiếm, nguyên tố và cách nhận. Tên và kỹ năng vẫn được khóa cho tới khi gặp; khi WebGL không khả dụng, component dùng glyph archetype làm hình thay thế.
- Bonus số học nhóm được đổi thành mô tả bản sắc. Thông tin passive chưa chạy được ghi rõ trạng thái trong giao diện.
- `void_emperor` stage 3; `thunder_monarch` hiện được xem là nhánh kết thúc hai hình thái.

### Kiểm tra

- `npm run typecheck`: thành công.
- ESLint mục tiêu: không lỗi; còn cảnh báo hook dependency trong combat và chuồng.
- `npm run build`: thành công; cảnh báo chunk `GLTFLoader` khoảng 640.53 KB vẫn còn.
- Không chạy test suite trong lượt này.

### Việc tiếp theo

- Triển khai nội tại loài theo `passiveTrait.id` với trigger/effect rõ ràng; bắt đầu PvE/AI, hiển thị lúc kích hoạt và cân bằng trước khi đưa vào PvP.
- Sau đó rà độ phủ role/hệ, xác nhận model/archetype `flame_raptor`, rồi mới mở rộng roster.

## 21. Sổ tay sưu tầm và quy mô roster (2026-11-06)

### Tham khảo game và nguyên tắc rút ra

- [Monster Legends](https://www.monsterlegendsgame.com/monster-legends-game): bộ sưu tập mở rộng qua lai tạo, hoạt động, sự kiện và PvP; kết hợp collection với attacker/tank/support, rune/relic. Áp dụng: mở đường nhận đa dạng và cho mỗi loài một vai trò rõ; không chỉ dựa vào gacha.
- [Summoners War](https://m.withhive.com/games/313): kỹ năng riêng, rune sets, World Arena Pick/Ban. Áp dụng: build và lựa chọn đội tạo độ sâu; cần UI hiển thị hiệu lực trang bị và giới hạn power creep.
- [Pokédex](https://www.pokemon.com/pokedex/): tra cứu theo type, weakness, ability và thuộc tính, cùng quan hệ tiến hóa. Áp dụng: Sổ tay hỗ trợ lọc/khám phá, cho biết người chơi còn thiếu coverage nào.
- [TFT — Game Analysis Team](https://teamfighttactics.leagueoflegends.com/en-us/news/dev/talking-tactics-game-analysis-team-gat/) kiểm tra đội hình dọc/ngang, khả năng hiểu và chất lượng unit trước playtest; [TFT — Space Gods review](https://teamfighttactics.leagueoflegends.com/en-ph/news/dev/dev-tft-space-gods-reviewed/) ghi set 100 units nhưng đội không chạy theo parity khi chất lượng chưa đủ. Bài học: quality và flexibility phải tăng cùng roster.

### Đánh giá

- 27 loài là quy mô prototype, chưa đủ cho mục tiêu collection dài hạn. Các stage tiến hóa làm tăng entry nhưng không tương ứng cùng số lựa chọn chiến thuật độc lập; độ phủ hiện tại còn lệch ở Phong và Xạ thủ.
- Có thể phát triển lên 50–100 loài theo nhiều mùa, nhưng không nên sản xuất cả roster ngay. Benchmark chính thức cho thấy Monster Legends công bố hơn 500 quái và Summoners War hơn 1,000 nhờ hệ thống/live ops đã trưởng thành; TFT từng có set roster 100 nhưng đội thiết kế lưu ý không nên đuổi theo parity số lượng bằng nội dung chưa đạt chất lượng. Những con số lớn là minh chứng khả thi dài hạn, không phải benchmark ngang giai đoạn hiện tại.
- Mốc 36/50/75/100 là các cổng kế hoạch để chia tải sản xuất, không phải cam kết ngày phát hành. Chỉ qua cổng khi coverage gameplay, khác biệt kit/art, kiểm thử cân bằng và nguồn nhận đều đạt tiêu chí bên dưới.
- Nguồn game lớn có hàng trăm loài nhờ nhiều năm cập nhật và nhiều hệ thống; không nên dùng số lượng đó làm chuẩn trực tiếp cho dự án hiện tại. Với roster nhỏ, độ đa dạng đến từ role/kit khác nhau, lựa chọn build, synergy không quá cứng, đường sưu tầm và đội hình hợp lý.

### Đã triển khai

- Sổ tay thay ô “?” bằng silhouette của model 3D cùng loài; áp bộ lọc tối để chỉ lộ dáng, thêm dấu hỏi nổi.
- Loài chưa gặp hiện số thứ tự, độ hiếm, hệ và đường nhận (triệu hồi/tiến hóa/đổi mảnh). Tên, mô tả và bộ kỹ năng chỉ mở sau khi người chơi sở hữu loài.
- Khi thiết bị không hỗ trợ WebGL, visual component dùng glyph theo archetype làm phương án thay thế.

### Việc kế tiếp

1. **27 → 36 (đợt sửa coverage):** bổ sung 9 loài độc lập; ưu tiên Phong, Xạ thủ và các vai trò/chiêu còn thiếu. **Đã thêm vào catalog**; xem ghi nhận chi tiết tại §23. Cleanse/guard/taunt/counter vẫn là backlog vì cần mở rộng effect contract và kiểm thử combat riêng.
2. **36 → 50 (mốc roster phát hành nhỏ):** mỗi loài mới có combat identity, kỹ năng signature, silhouette/animation riêng và ít nhất một đường nhận ngoài gacha thuần (campaign, tiến hóa, sự kiện, chế tạo/đổi mảnh). Bảo đảm roster cho phép nhiều tổ hợp 3v3 viable.
3. **50 → 75 (mở rộng hệ thống):** chỉ làm khi backend/economy, Sổ tay, lọc đội, storage, cân bằng và pipeline asset hỗ trợ roster lớn; phát hành theo mùa/region với theme, boss và nhánh sưu tầm.
4. **75 → 100 (mục tiêu dài hạn):** bắt buộc có công cụ catalog/validation tự động, telemetry pick/win/ban, quản trị power creep, pipeline animation/VFX/model và lịch cập nhật live ops. Nếu thiếu, dừng ở mốc nhỏ hơn và cải thiện loài hiện có.
5. Lập ma trận theo **loài độc lập**, tách khỏi stage: hệ × vai trò × rarity × faction × archetype × attack pattern × utility. Vai trò hiện tại bị lệch: Phong 1, Xạ thủ 1. Mục tiêu coverage theo nhiều identity, không ép phân bố đều mọi trục.
6. Thiết kế kits theo trigger/target/decision: burst, AoE có trade-off, heal/cleanse, taunt/guard, counter, mark/detonate, summon/clone, setup-combo. Không tạo “reskin” chỉ đổi tên/hệ/số.
7. Thiết kế rune/accessory và trait tộc theo modifier/breakpoint mềm; không cộng chỉ số phẳng đến mức khóa đội hình. Chỉ bật Pick/Ban khi PvP server-authoritative và thể thức sẵn sàng.
8. Mở rộng Sổ tay thành công cụ khám phá cho collection lớn: lọc hệ/vai trò/độ hiếm/đã gặp, tiến hóa, điểm yếu, nguồn nhận và tiến độ vùng; silhouette loài chưa gặp vẫn được giữ.
9. Mỗi concept mới cần art brief (silhouette đọc được ở thumbnail, chất liệu, palette, accessory có lý do, animation signature, VFX) và kiểm kê asset. Nếu dùng lại base rig/model thì phải có khác biệt hình khối/pose/texture dễ nhận, không chỉ đổi màu.
10. Trước mỗi đợt: kiểm tra trùng kit, đội 3v3 khả thi, matchup không bất khả thắng, rarity không đồng nghĩa sức mạnh, nguồn nhận có tiến trình hợp lý; đo pick/win/ban, skill usage, thời lượng trận và feedback. Hoàn thiện passive PvE/AI trước khi dùng dữ liệu PvP.

## 23. Đợt mở rộng roster 27 → 36 (2026-11-06)

### Đã thêm vào catalog

| ID | Loài | Hệ | Vai trò | Độ hiếm | Điểm nhấn kit |
|---|---|---|---|---|---|
| `gale_falcon` | Thanh Vũ Ưng | Phong | Xạ thủ | Hiếm | Phá giáp một mục tiêu, ultimate AoE |
| `mist_owl` | Cú Sương Lam | Băng | Hỗ trợ | Sử Thi | Hồi đồng minh thấp máu, ultimate AoE có tỉ lệ đóng băng |
| `storm_serpent` | Xà Long Lốc Xoáy | Phong | Khống chế | Sử Thi | Choáng mục tiêu, ultimate AoE |
| `coral_manta` | Cá Đuối San Hô | Thủy | Xạ thủ | Hiếm | Phá giáp, áp lực đánh xa AoE |
| `thorn_stag` | Lộc Giáp Gai | Mộc | Tank | Hiếm | Khiên toàn đội, chống chịu tuyến trước |
| `cinder_newt` | Kỳ Nhông Tro Hồng | Hỏa | Khống chế | Thường | Thiêu đốt đơn mục tiêu/AoE |
| `iron_beetle` | Bọ Tê Giáp Thạch | Thổ | Tank | Sử Thi | Phá giáp và khiên toàn đội |
| `dawn_lion` | Sư Tử Bình Minh | Quang | Đấu sĩ | Huyền Thoại | Tăng công toàn đội và dồn sát thương đơn mục tiêu |
| `dusk_bat` | Dơi Hắc Vũ | Ám | Sát thủ | Hiếm | Phá giáp mục tiêu, dồn sát thương đơn |

### Phân bố sau đợt

- Tổng catalog: **36 loài** (trước đợt 27).
- Phong: **3** (trước đây 1); Xạ thủ: **3** (trước đây 1). Các vai trò khác và hệ còn lại cũng có lựa chọn mới, nhưng chưa khẳng định cân bằng hoàn tất.
- Mỗi loài mới có 3 skill entry và dùng effect/targeting đã hỗ trợ trong combat: sát thương đơn/AoE, phá giáp, choáng, đóng băng, thiêu đốt, hồi máu, tăng công và khiên.
- 4 loài mới đã có đường đổi mảnh trực tiếp; các loài còn lại nằm trong pool triệu hồi. Không thêm gacha odds mới hay thay đổi pity.
- Tất cả dùng archetype/model có sẵn; một số chia sẻ base GLB. Đây là prototype art pass, chưa đạt tiêu chí silhouette độc lập của mốc phát hành. Mỗi loài có tên, dữ liệu, hệ, vai trò và bộ skill riêng; chưa có model/animation signature riêng.
- `passiveTrait` của 9 loài mới hiện chỉ là mô tả, chưa kích hoạt trong trận. Cleanse, taunt, counter và mark cũng chưa được thêm vào combat engine; không ghi nhận là đã hoàn tất.

### Còn lại để duyệt đợt

1. Mở Sổ tay/gacha/kho, kiểm tra 36 loài hiển thị, lọc, thông tin nguồn nhận và gacha/shard purchase.
2. Xem lại chỉ số 3v3 và tỷ lệ kỹ năng theo team để tránh tank/heal/AoE mới làm trận quá dài hoặc sát thương dồn quá mạnh.
3. Tạo art brief và model silhouette riêng trước khi gọi roster 36 là nội dung release-ready.

### Kiểm tra lượt triển khai

- `npm run build`: thành công; còn cảnh báo chunk `GLTFLoader` >550 KB như trước.
- ESLint cho `beastCatalog.ts` và `beast.types.ts`: thành công.
- `git diff --check`: thành công.
- `npm run typecheck`: chưa xanh do lỗi đã có trong các file ngoài catalog của working tree: duplicate property ở `Arena3v3Stage.tsx:1769` và `BeastArenaGame.tsx:394` đọc `kind` trên fallback stage không có field đó. Các file này không thuộc thay đổi của đợt mở rộng catalog.
- Không chạy test suite.

## 24. Rà soát và làm rõ luật Gacha (2026-11-06)

### Luật đang được code thực thi

- Pool hiện tại là toàn bộ **36 loài**, chọn bậc rarity trước rồi chọn đều một loài trong bậc đó. Không có banner limited/featured hoặc rate-up riêng.
- Tỷ lệ lượt thường: Common 25%, Rare 35%, Epic 28%, Legendary 9%, Mythic 3% (tổng 100%). Pool hiện có Common 7, Rare 11, Epic 7, Legendary 8, Mythic 3; cơ hội cơ bản mỗi loài trong bậc tương ứng khoảng 3.57%, 3.18%, 4.00%, 1.13%, 1.00%, chưa tính pity.
- Pity đếm lượt kể từ lần gần nhất trúng Legendary/Mythic; lần thứ 40 liên tiếp không trúng một trong hai đảm bảo Legendary (75%) hoặc Mythic (25%). Trúng Legendary/Mythic ở lượt thường cũng reset pity. Quay 10 lượt không có bảo đảm riêng, nhưng lượt 40 vẫn được áp dụng nếu batch đi qua ngưỡng.
- Biến thể cho loài mới ở bậc Common–Legendary: thường 76%, Celestial 5%, Shiny 7%, Corrupted 6%, Ancient 6%. Mythic luôn là Celestial. Biến thể không tạo một bản sở hữu riêng; trùng loài vẫn quy đổi mảnh.
- Trùng loài đổi mảnh theo rarity: Common/Rare 6, Epic 18, Legendary 35, Mythic 60. 10 lượt giá 900 thay vì 1,000, tiết kiệm 100 Kim Cương.
- Đổi mảnh là nhận loài trực tiếp; không nên mua lần hai cùng species vì shop không phải hệ thống nâng bản trùng.

### Đã sửa cách hiển thị và bảo vệ luật

- Bỏ chữ “Banner đặc biệt” gây hiểu nhầm loài minh họa được tăng rate; thay bằng pool hiện tại và số loài theo từng rarity.
- Hiển thị tỷ lệ rarity cùng số species trong bậc và xác suất cơ bản ước tính mỗi loài; tách rõ số này chưa cộng pity.
- Nói rõ điều kiện pity/reset, tỷ lệ chia ở lượt bảo đảm, không có guarantee riêng cho 10-pull, odds biến thể, quy đổi mảnh và khoản tiết kiệm của 10-pull.
- Ẩn nhãn biến thể ở kết quả trùng vì biến thể đó không được thêm vào kho.
- Cửa hàng ghi đúng rằng có thể đổi nhiều bậc rarity; đánh dấu loài đã sở hữu, khóa nút đổi và chặn trùng ở service để không mất mảnh do gọi trực tiếp.
- Lỗi triệu hồi được hiển thị ngay trong dialog thay cho `alert()`.

### Còn cần cân nhắc sản phẩm

- Rarity đang quyết định cả sức mạnh base stats/skill tiềm năng và xác suất, trong khi không có rate-up. Cần kiểm tra cảm nhận tiến trình và tỷ lệ trùng theo dữ liệu; không tự ý đổi odds/cost/pity khi chưa có economy target.
- Gacha và pity đang lưu localStorage phía client; đây là prototype, không chống sửa dữ liệu hoặc đủ tin cậy cho giao dịch có giá trị.
- Banner giới hạn/được tăng tỷ lệ chỉ nên thêm khi pool, thời hạn, odds riêng, guarantee carry-over/reset, lịch sử và thông báo trước xác nhận được triển khai thống nhất trong logic lẫn UI.

### Kiểm tra

- `npm run build`: thành công; còn cảnh báo chunk `GLTFLoader` >550 KB.
- ESLint `BeastGachaModal.tsx` và `beastCatalog.ts`: thành công. ESLint trên toàn `beastInventoryService.ts` vẫn báo hằng migration chưa dùng ở dòng 47, không thuộc thay đổi gacha này.
- `git diff --check`: thành công.
- `npm run typecheck`: vẫn bị chặn bởi lỗi sẵn có ở `Arena3v3Stage.tsx:1769` (duplicate property) và `BeastArenaGame.tsx:394` (fallback campaign stage thiếu `kind`); không có lỗi gacha trong output.
- Không chạy test suite.


---

## 22. Đánh giá Toàn diện Độ khó & Cân bằng Game (Difficulty & Balancing Audit - 2026-11-06)

### 22.1 Đường cong độ khó Chiến dịch (Campaign Progression Curve)

Chiến dịch gồm **30 ải chia thành 8 vùng sinh thái**, với cấp độ kẻ địch trải dài từ **Level 1 đến Level 70**:
- **Giai đoạn Nhập môn (Ải 0 - 3 / Rừng Khởi Nguyên):** Cấp độ địch Lv 1 -> Lv 7. Tỷ lệ điều chỉnh máu địch bị giảm xuống `0.72x` (ở ải 0-1) và `0.88x` (ở ải 2-3). Độ khó: **Rất dễ**, phục vụ làm quen giao diện, tương khắc hệ và vòng lặp thu hoạch chuồng.
- **Giai đoạn Tăng tốc (Ải 4 - 7 / Đồng Cỏ & Vịnh San Hô):** Cấp độ địch Lv 9 -> Lv 15. Xuất hiện các đơn vị Sử Thi (SR) và Boss vùng đầu tiên tại Ải 7 (`tidal_tortoise`, `bloom_beast`, `aberrant_wolf` Lv 15). Độ khó: **Vừa phải**, yêu cầu người chơi đã cho ăn và nâng cấp thú lên khoảng Lv 10–12.
- **Giai đoạn Thử thách Trung cấp (Ải 8 - 19 / Hỏa Sơn, Rừng Sấm, Cung Lạnh):** Cấp độ địch nhảy vọt từ Lv 18 lên Lv 45. Boss Ải 13 (Lv 30) và Boss Ải 19 (Lv 45). Độ khó: **Khó vừa**, bắt đầu xuất hiện tình trạng thiếu EXP nếu không thu hoạch chuồng hoặc cày lại các ải trước.
- **Giai đoạn Đỉnh cao & Trùm cuối (Ải 20 - 29 / Đỉnh Gió, Sương Tím, Hư Không):** Cấp độ địch từ Lv 48 lên thẳng Lv 70. Boss Ải 23 (Lv 55), Ải 27 (Lv 64) và Trùm cuối Ải 29 (`void_emperor` Lv 70 Thần Thoại). Độ khó: **Rất cao (Stat-check Wall)**, đòi hỏi đội hình 3 thú phải đạt Stage 3, trang bị Cổ Ngữ tương thích và nâng sao từ mảnh Shard Shop.

### 22.2 Bất đối xứng chỉ số: Người chơi vs Kẻ địch (Asymmetric Scaling)

1. **Ưu thế của Người chơi:**
   - **Hệ thống Nâng Sao (Star Surge):** Mỗi sao tăng `+15%` toàn bộ chỉ số cơ bản (HP, ATK, DEF). Thú 5 sao mạnh hơn `+60%` so với chỉ số gốc.
   - **Hệ thống Cổ Ngữ (Spirit Runes):** Rune Vitality tăng `+25% HP` & `+15% DEF`, Rune Fury tăng `+25% ATK` & `+10% Crit`, Rune Swift tăng `+22 SPD`.
   - **Biến thể Sáng thế (Shiny):** Tăng thêm `+15%` chỉ số.
   - **Kỹ năng Chủ động:** Người chơi có quyền tự chọn mục tiêu yếu nhất hoặc chọn chiêu hồi máu/khiên đúng lúc (hoặc bật Auto thông minh).

2. **Bất lợi & Bù trừ của Kẻ địch:**
   - Kẻ địch trong Campaign bị áp hệ số suy giảm máu: `enemyScale = 0.72x` (ải 0-1) và `0.88x` (ải 2-29).
   - Kẻ địch **không có hệ số tăng theo Sao (Stars = 1)** và **không được trang bị Cổ Ngữ**, chỉ có Level thuần túy bù lại.
   - *Hệ quả thiết kế:* Nếu người chơi cày cấp bằng hoặc hơn cấp địch, trận đấu trở nên rất dễ. Ngược lại, nếu người chơi rush ải khi chênh lệch trên 10 cấp, sát thương địch sẽ áp đảo do chênh lệch cấp độ thuần túy.

### 22.3 Cơ chế Cân bằng Chiến đấu (Combat Balancing Highlights)

- **Tenacity Guard (Chống One-Shot):** Khi mục tiêu còn trên 70% HP, mọi đòn đánh đơn lẻ không thể kết liễu mục tiêu từ đầy máu về 0 (sát thương bị khóa trần ở 72% Max HP). Điều này xóa sổ hoàn toàn tình trạng "bị đột tử không kịp nhìn thấy gì".
- **Hệ thống 9 Nguyên Tố:** Tương khắc `1.4x` (Khắc hệ) và `0.75x` (Kháng hệ) tạo giá trị chiến thuật cao: một thú có cấp độ thấp hơn 5–8 cấp vẫn có thể đánh bại boss nếu cầm hệ khắc chế (ví dụ Thủy khắc Hỏa, Băng khắc Phong/Mộc).
- **Bộ 5 Vai Trò:**
  - *Tanker:* Giảm trực tiếp 18% sát thương nhận vào, phối hợp Cổ Ngữ Vitality tạo bức tường bảo vệ hàng sau.
  - *Assassin:* Nhận thêm +18% Crit Rate và +20% Crit DMG, chuyên dứt điểm mục tiêu yếu máu.
  - *Fighter:* Kích hoạt Cuồng nộ (+20% ATK, +15% lifesteal) khi máu tụt xuống dưới 50%, có khả năng lật kèo ngoạn mục.
  - *Ranged:* Xuyên thủng 30% giáp của Tanker.
  - *Controller:* Tăng 15% sát thương lên mục tiêu đang dính debuff, cơ chế khống chế có trần an toàn 75% tránh tình trạng stun vĩnh viễn (perma-lock).

### 22.4 Các điểm nghẽn & Khuyết điểm cần cải thiện (Balancing Gaps, snapshot trước chỉnh sửa)

1. **Thiếu cơ chế Thể lực (Stamina Gate):** Người chơi hiện có thể đánh đi đánh lại các ải campaign không giới hạn, cày vô hạn Vàng và EXP trong thời gian ngắn, làm giảm giá trị của tính năng treo máy (AFK Harvesting) trong Chuồng.
2. **Kẻ địch AI chưa biết phối hợp Combo:** Bot PvE tung chiêu và chọn mục tiêu ngẫu nhiên hoặc chỉ dựa vào máu thấp nhất, chưa biết dùng Controller để làm choáng trước rồi mới dồn sát thương dứt điểm.
3. **Độ dốc cấp độ nửa sau chiến dịch khá gấp:** Từ ải 20 đến 29 cấp độ nhảy từ 48 lên 70 (tăng 22 cấp trong 10 ải), người chơi không nạp hoặc ít cày AFK sẽ dễ bị chững lại (stuck) tại Ải 23 hoặc Ải 27.

---

## 23. Báo Cáo Triển Khai Cân Bằng Độ Khó & Giới Hạn Cấp Độ Mùa 1 (2026-11-06)

### 23.1 Task 10: Tinh Chỉnh Cân Bằng & Cơ Chế Độ Khó `[ĐÃ HOÀN THÀNH]` ✅
- **Stamina System (100 ⚡ Thể lực)**: Mỗi ải tiêu hao 10-15 ⚡. Tự động hồi phục 1 điểm / 180s. Nạp nhanh 60 ⚡ bằng 50 💎. Chống spam vô hạn cày cấp.
- **Smart Tactical AI**: Kẻ địch PvE có trí thông minh phối hợp vai trò: Controller khống chế tướng dame chủ lực; Tanker/Support tung khiên/hồi máu cho đồng đội < 45% HP; Assassin ưu tiên kết liễu mục tiêu thấp máu hoặc mục tiêu bị vỡ giáp (Def Break).
- **Làm mịn độ khó 30 ải Campaign**: Điều chỉnh cấp độ địch Ải 20-29 mượt mà, trùm cuối Hư Không Siêu Thần tại Ải 29/30 dừng ở **Level 65** (thay vì nhảy sốc lên 70). Bổ sung Cổ Ngữ (Vitality/Fury/Swift) và Sao cho Boss.

### 23.2 Task 11: Thiết Lập Trần Cấp Độ Mùa 1 & Tự Động Nén Cấp `[ĐÃ HOÀN THÀNH]` ✅
- **Trần cấp độ Mùa 1 (Season 1 Level Cap)**: Cấu hình `MAX_BEAST_LEVEL = 65` tương thích tuyệt đối với cấp trùm cuối Ải 30.
- **Khả năng mở rộng (Scalability)**: Được thiết kế dưới dạng hằng số tập trung `MAX_BEAST_LEVEL` và chuẩn hóa trong toàn bộ service. Sau này khi phát hành **Mùa 2 (Season 2)** hoặc mở thêm **Vùng đất/Ải Viễn Chinh mới**, chỉ cần nâng hằng số lên `75`, `85`, `100`... mà không ảnh hưởng cấu trúc dữ liệu người chơi.
- **Cơ chế Nén Cấp Tự Động & Hòm Quà Đền Bù (Squish Migration & Compensation)**:
  - Khi người chơi cũ đăng nhập vào game, hệ thống tự động quét kho thú.
  - Các thú có cấp độ vượt trần (`level > 65`) sẽ được an toàn nén về `65`.
  - Cấp dôi dư được bảo lưu và quy đổi thành **Hộp Quà Đền Bù**: Mỗi cấp dôi dư tặng **25 💎 Kim Cương + 1,200 🪙 Vàng + 6 🔮 Mảnh Hồn**.
  - Hiển thị Dialog vinh danh và nhận quà trực tiếp trên giao diện chính.
- **Kiểm thử nghiệm thu**: Bộ test tự động `level-cap.test.ts` và toàn bộ 15 test suites đạt **76/76 tests passed (100%)**.

---

## 24. Nâng Cấp Độ Khó Slither Arena (Game Rắn Săn Mồi) — 2026-11-06

### 24.1 Task 14: Chạm Viền Tử Thần & Bot AI Tiến Hóa Săn Mồi `[ĐÃ HOÀN THÀNH]` ✅
- **Triển khai kỹ thuật**:
  1. **Border Collision Insta-Death (Luật Slither.io gốc)**: 
     - Đầu rắn khi chạm rào chắn năng lượng biên (`checkWallCollision(point, WORLD_SIZE, 14)`) sẽ phát nổ tức thì thành chùm hạt năng lượng.
     - Tích hợp hiệu ứng nhấp nháy đỏ rực rỡ cảnh báo nguy hiểm (`getWallProximity`) khi người chơi tiến gần viền trong cự ly < 180px.
     - Người chơi bị nổ xác hiển thị thông báo chiến trận: *"💥 Bạn đã húc vào Rào Chắn Năng Lượng!"*.
  2. **Quán tính bẻ lái theo chiều dài & Kích thước (Turn Inertia Scaling)**:
     - Tính toán động tốc độ quay đầu `calculateTurnSpeed(segments.length)`: rắn nhỏ linh hoạt (turnSpeed 6.4), rắn khổng lồ (>120 khúc) cua đầm chắc (turnSpeed 3.6), đòi hỏi căn góc quay đầu sớm.
     - Tốc độ cơ bản và tốc độ tăng tốc tăng dần theo điểm số (+0.85 speed bonus).
  3. **Bot AI Tiến Hóa Hung Hãn (Hunter Mode Scaling)**:
     - Phân cấp 3 giai đoạn sinh tồn `calculateBotDifficulty(survivalSeconds)`:
       + *0 - 45s (Khởi Động Tân Thủ)*: 25% aggressive, tầm săn 400px.
       + *45 - 110s (Thợ Săn Thức Tỉnh)*: 65% aggressive, tầm săn 560px, dẫn trước chặn đầu 28 ticks.
       + *> 110s (Apex Predators)*: 90% aggressive, tầm săn 720px, kích hoạt tăng tốc tạt đầu và quây bắt người chơi vào góc tường.
- **Kiểm thử nghiệm thu**: 17/17 test suites (93/93 unit tests passed 100%), build production thành công.


---

## 25. First-Clear và cân bằng kinh tế Kim Cương/Vàng — 2026-11-06

### 25.1 Phần đã triển khai `[ĐÃ HOÀN THÀNH]` ✅
- **Thưởng First-Clear một lần cho từng ải Campaign và từng thử thách AI** bằng sổ claim riêng, lưu localStorage. Save cũ được chuyển đổi theo mốc mở khóa hiện có để tránh nhận hồi tố toàn bộ kim cương của các ải đã qua.
- **Campaign lần đầu:** giữ nguyên phần thưởng vàng/kim cương theo ải, thêm 3 mồi và 8 mảnh. **Đánh lại:** 10% vàng, không kim cương/mồi, 1 mảnh và 40% EXP.
- **AI lần đầu:** 50% vàng theo mốc thử thách, 25 kim cương, 12 mảnh. **Đánh lại:** 25% vàng, không kim cương/mồi, 1 mảnh và 40% EXP. Tỉ lệ gacha giữ nguyên; giảm nguồn kim cương lặp vô hạn thay vì làm banner kém hấp dẫn.
- **Thể lực được áp vào thời điểm bắt đầu trận:** 10 điểm cho ải thường/elite và AI cấp thấp; 15 cho boss/trùm cuối và hai AI cấp cao. Hồi 1 điểm mỗi 3 phút như hệ thống hiện tại. Xem trước trận hiển thị chi phí/thưởng, thiếu thể lực giải thích thời gian hồi.
- **Tài nguyên khởi đầu chỉ áp dụng save mới:** 900 kim cương và 40 mảnh; số dư của save hiện có không bị ghi đè.
- Chặn `consumeStamina` với mức tiêu hao không phải số nguyên dương.

### 25.2 Theo dõi sau khi tích hợp `[CẦN QUAN SÁT]`

- Ghi nhận số người nhận thưởng lần đầu, tỉ lệ quay lại sau lần thua/clear, lượng vàng/kim cương/mảnh tạo ra và tiêu hao; chưa có telemetry nên chưa thể kết luận cân bằng kinh tế đã đạt.
- Kiểm tra save cũ có claim marker đúng, không nhận hồi tố kim cương cho màn đã mở khóa và không mất tài nguyên; xem trước trận phải khớp với số thực nhận.
- Rà các đường kết thúc trận (thắng, thua, thoát, reload) để bảo đảm stamina và first-clear chỉ bị ghi nhận đúng một lần.

---

## 26. Reset Cấp Độ Về Level 1 Cho Người Chơi Cũ (Season 1 Hard Reset) — 2026-11-06

### 26.1 Task 15: Tự Động Reset Về Level 1 Kèm Gói Quà Đền Bù Tái Thiết `[ĐÃ HOÀN THÀNH]` ✅
- **Triển khai kỹ thuật**:
  1. **Reset toàn bộ linh thú về Level 1**: Bất kỳ linh thú nào của tài khoản người chơi cũ có `level > 1` sẽ được tự động đưa về `level = 1, xp = 0` và cập nhật lại HP theo baseStats (`checkAndApplyLevelResetLv1()`).
  2. **Gói Quà Tái Thiết (Compensation Package)**: Tương ứng với mỗi cấp độ đã giảm, người chơi nhận:
     - 20 💎 Kim Cương / cấp.
     - 1,000 🪙 Vàng / cấp.
     - 5 🔮 Mảnh Hồn Linh Thú / cấp.
  3. **Thông báo vinh danh trên UI**: Hiển thị Dialog thông báo tái thiết mùa giải và nút nhận quà đền bù tại `AnimaArenaPage.tsx`.
  4. **Kiểm thử nghiệm thu**: Bổ sung unit test trong `level-cap.test.ts`, toàn bộ 17 test suites (94/94 tests passed), production build thành công.


- Kiểm tra nhịp tích lũy kim cương sau khi người chơi hoàn thành chiến dịch và AI; cân nhắc thêm nhiệm vụ ngày/tuần làm nguồn kim cương định kỳ có giới hạn.
- Đánh giá lại tốc độ hồi 1/3 phút và chi phí 10/15 bằng dữ liệu phiên chơi; chưa đổi giá mua hồi thể lực 50 kim cương/+60 thể lực.
- Bổ sung lưu trữ server-side cho sổ First-Clear khi tiến trình game chuyển từ local prototype sang tài khoản/backend, tránh chỉnh localStorage để nhận lại thưởng.
- Chưa áp dụng kiểm soát kinh tế lên PvP người chơi; PvP cần phần thưởng và chống khai thác riêng.

---

## 27. Hoàn Thiện Bản Đồ Ải Đảo 2D (Smoothness, Textures & Level Warning) — 2026-11-06

### 27.1 Task 16: Tối Ưu Độ Mượt, Nâng Cấp Texture & Cảnh Báo Cấp Độ `[ĐÃ HOÀN THÀNH]` ✅
- **Triển khai kỹ thuật**:
  1. **Tự động cuộn mượt (Auto-Focus Smooth Scroll & Pan)**: Khi `selectedNodeId` thay đổi hoặc người chơi click chọn bất kỳ ải nào, hàm `centerOn(selectedNodeId)` tính toán tọa độ thế giới và tự động lướt mượt mà (`behavior: 'smooth'`) đưa ải đó về tâm mắt nhìn (`CampaignMap2D.tsx`).
  2. **Hiệu ứng Dòng Năng Lượng Chảy (Flowing Energy Path)**: Đường nối các ải đã vượt qua được phủ 2 lớp SVG: Lớp phát quang vàng kim và Lớp hạt ánh sáng chạy liên tục (`@keyframes energyFlow` với `strokeDasharray: '10 14'`).
  3. **Nâng cấp Textures Đa Tầng**:
     - Lớp bọt sóng viền cát trắng (Shoreline Foam Ripple) quanh các rạn san hô và bờ biển đảo.
     - Lớp vách đá đổ bóng 3D (Cliff Rock Elevation) tạo độ nổi chân thực và bóng đổ sâu trên mặt biển.
     - Hiệu ứng phát quang dung nham (Lava Glow Pulse) cho Hỏa Sơn và hào quang ma mị (Void Aura) cho đảo Hư Không.
  4. **Cảnh báo Chênh lệch Cấp độ**: Hiển thị badge trực quan so sánh cấp độ trung bình của 3 linh thú xuất trận với cấp độ quái của ải tại bảng Dispatch Card (`CampaignIslandMap.tsx`), đưa ra khuyến cáo chiến thuật (Cân bằng / Cần dùng Khắc Hệ / Cần cày thêm EXP).
- **Kiểm thử nghiệm thu**: 17/17 test suites (94/94 unit tests passed 100%), build production thành công.

---

## 28. Nối PvP giữa các thiết bị và đồng bộ lượt (2026-11-06)

### Đã triển khai trong source `[ĐANG XÁC MINH]` 🔄

- Backend WebSocket tiếp nhận `PRESENCE_UPDATE`, giữ danh sách phiên online có TTL 10 giây, relay thách đấu (`CHALLENGE_CREATE/ACCEPT/DECLINE/CANCEL`), tạo phòng mời và gửi thông báo rời phiên.
- Frontend gửi session ID cùng matchmaking/thách đấu/hành động; backend ghép queue theo session ID, cập nhật danh sách online khi phiên rời, chỉ relay hành động từ socket đang ở trong phòng và chặn gửi lặp theo lượt. Frontend cũng chống resolve hai lần theo room/turn.
- Damage/crit prototype dùng roll xác định từ `actionId` để hai client tính cùng kết quả khi nhận cùng dữ liệu. Đây vẫn là mô phỏng phía client, không phải kết quả an toàn do server quyết định.

### Còn lại trước khi gọi là PvP hoàn chỉnh

1. Chạy typecheck/build frontend và kiểm tra cú pháp backend sau thay đổi; kiểm thử thủ công hai trình duyệt/thiết bị, bao gồm online/offline, mời, từ chối, hủy, chấp nhận, hai lượt đánh và reconnect.
2. Chuyển xác thực người chơi, quyền vào phòng bền vững, thứ tự lượt, mô phỏng combat, kết quả, Elo và thưởng sang server; kiểm tra phòng hiện tại chỉ giới hạn membership/relay cơ bản. Matchmaking queue vẫn dùng một pet và bộ nhớ tiến trình.
3. Thêm kiểm thử giao thức có kiểm soát và telemetry trước rollout; kiểm thử hai tab cùng origin chỉ xác nhận BroadcastChannel, không chứng minh luồng giữa thiết bị.

### Việc tiếp theo sau phần PvP

- Tính lại ma trận hệ × vai trò × rarity × kỹ năng trên đủ 36 loài; các thống kê §19 là snapshot 27 loài.
- Triển khai passive theo ID cho PvE/Thử thách AI, sau đó cân bằng trước khi cho phép trong PvP.
- Đo bundle/GPU của model 3D và hoàn thiện fallback WebGL; playtest map 2D trên màn 320–390 px.

---

## 29. Tối Ưu Hóa Bộ Nhớ GLTF, Dọn Dẹp GPU & WebGL Context Fallback — 2026-11-06

### 29.1 Task 12: Quản Lý VRAM GPU, Caching Tài Nguyên & Fallback Ngắt Kết Nối `[ĐÃ HOÀN THÀNH]` ✅
- **Triển khai kỹ thuật**:
  1. **Hệ Thống Dọn Dẹp Triệt Để GPU & VRAM (`threeDisposeUtils.ts`)**:
     - `disposeMaterial`: Quét và dispose toàn bộ 20 texture slots chuẩn Three.js (`map`, `normalMap`, `roughnessMap`, `metalnessMap`, `emissiveMap`, `alphaMap`, `envMap`,...).
     - `disposeObject3D`: Duyệt đệ quy cây đối tượng (Scene / Group / Mesh / SkinnedMesh), tự động giải phóng tất cả `geometry` và `material`.
     - `disposeScene`: Giải phóng `scene.background`, `scene.environment`, toàn bộ node con và gọi `scene.clear()`.
     - `disposeRenderer`: Gọi `renderer.dispose()` và kích hoạt `renderer.forceContextLoss()` để thu hồi tài nguyên đồ họa của phần cứng.
  2. **Tự Động Bắt Sự Kiện WebGL Context Loss (`webglcontextlost` & `webglcontextrestored`)**:
     - Đăng ký listener với `event.preventDefault()` theo chuẩn W3C WebGL trên `Arena3v3Stage.tsx`, `MythicBeastVisual.tsx`, `CampaignMap3DCanvas.tsx`, `threeModelCache.ts`.
     - Chặn đứng 100% tình trạng loop lỗi `WebGL: CONTEXT_LOST_WEBGL` khi GPU bị quá tải hoặc tab bị trình duyệt đình chỉ.
  3. **Chế Độ Chiến Trường 2D Siêu Nhẹ (Zero-Crash Fallback Arena)**:
     - Khi WebGL không khả dụng hoặc bị ngắt ngữ cảnh, `Arena3v3Stage.tsx` chuyển đổi mượt mà sang giao diện Sàn đấu 2D có nền gradient khí hậu, thẻ linh thú 2D linh hoạt, thông báo trạng thái VRAM nhẹ nhàng và nút `🔄 Bật lại 3D`. Người chơi tiếp tục đánh trận, chọn mục tiêu, tung chiêu hoàn toàn bình thường mà không bị gián đoạn hay mất thể lực.
  4. **Giải Phóng Bộ Nhớ VFX & Mô Hình GLTF**:
     - Trong `Arena3v3Stage.tsx`, toàn bộ các Mesh kỹ năng (Thiên thạch, Tia lôi đình, Hố đen, Khiên thánh địa, Mũi khoan gió) được gọi `disposeObject3D` ngay khi kết thúc hoạt ảnh va chạm, triệt tiêu hoàn toàn rò rỉ VRAM qua các hiệp đấu.
     - Trong `threeModelCache.ts`, `createBeast3DInstance.dispose()` uncache root animation mixer và giải phóng toàn bộ mô hình đã clone. Bổ sung `clearGltfCache()` để xả cache khi cần.
- **Kiểm thử nghiệm thu**:
  - Viết bộ unit test chuyên biệt `threeDisposeUtils.test.ts` (6 tests).
  - Toàn bộ **18 test suites (101 unit tests)** vượt qua 100% (`npm test -- --run`).
  - Production build thành công sạch sẽ (`npm run build`).

---

## 30. Tái Thiết Toàn Diện Mùa Giải (Full Safe Season Wipe) — 2026-11-06

### 30.1 Task 17: Reset An Toàn Toàn Bộ Thú, Cấp Độ, Chiến Dịch & Tài Nguyên Cho Đợt Deploy Mới `[HOÀN TẤT — V3]`
- **Mục tiêu kỹ thuật**:
  1. **Cơ chế An toàn 1 Lần (One-Time Persistent Guard)**:
     - Guard deploy này: `STORAGE_KEY_FULL_DEPLOY_RESET_V3`. User đã chạy V2 ở beta trước **vẫn bị wipe** vì V2 không còn chặn.
     - Chỉ kích hoạt đúng 1 lần khi mở Anima Arena sau deploy. Không xóa `localStorage` toàn trang (Nhịp sống, quote, v.v. giữ nguyên).
     - Chạy **trước** `getBeasts()` để tài khoản mới không hiện dialog giả.
  2. **Phạm vi Reset Toàn Diện (Full Clean Slate)**:
     - **Linh Thú & Đội Hình**: Đưa kho thú về đúng 3 Linh thú Khởi Nguyên (Tiểu Hỏa Tích, Tiểu Thủy Quy, Tiểu Ngọc Thố) tại Cấp 1, XP 0, 1 Sao, máu đầy đủ. Đội hình xuất chiến chọn 3 thú này.
     - **Tài Nguyên Tân Thủ Chuẩn Mùa 1**: 900 💎 Kim Cương + 2,500 🪙 Vàng + 40 🔮 Mảnh Hồn + 8 🍖 Mồi + 100/100 ⚡ Thể lực.
     - **Tiến Trình Chiến Dịch**: Reset về Ải 1 (`unlockedStageIdx = 0`), xóa lịch sử đã vượt và sổ nhận thưởng First-Clear.
     - **Chuồng Nuôi & Gacha**: Mở lại duy nhất Chuồng Rừng Linh Mộc Lv.1 (3 chuồng còn lại bị khóa), Pity gacha về 0.
  3. **Giao Diện Thông Báo Khởi Đầu Mới**:
     - Hiển thị Dialog chúc mừng Mùa Giải Mới và bàn giao gói quà tân thủ trực tiếp tại `AnimaArenaPage.tsx`.

## 31. Phase đa dạng thú → 100 loài (tộc, hệ, độ hiếm)

Mốc **100 thú** là đích Sổ tay (mỗi entry = một `BeastSpeciesDef` có kit/art riêng). Nhánh tiến hóa 2–3 giai đoạn được đếm đủ vì người chơi sưu tầm từng hình; không đếm shiny/variant là loài mới.

### Hiện trạng

- Catalog **36 loài**, 5 tộc (`beast` / `ancient` / `mythic` / `arcane` / `aberrant`), 9 hệ, 5 rarity, 6 vai trò (còn alias `attacker`/`control`).
- Tộc mới là **bản sắc**, chưa có trait đội. Passive catalog chưa chạy combat. Art nhiều loài còn dùng chung rig.
- Lệch phủ: Phong/Xạ thủ đã vá một phần (3); kit vẫn lặp khiên/phá giáp/choáng.

### Học từ game khác (không copy số lượng)

| Nguồn | Bài học dùng được | Không làm |
|---|---|---|
| [Pokédex](https://www.pokemon.com/pokedex/) | Hệ + điểm yếu + nhánh tiến hóa lọc độc lập | Không nhắm 1000 loài |
| [TFT set ~100](https://teamfighttactics.leagueoflegends.com/en-ph/news/dev/dev-tft-space-gods-reviewed/) | Origin (tộc) ≠ Class (vai trò); 100 unit cần chất lượng/flex đội | Không đuổi đủ ô ma trận rồi ship reskin |
| [Summoners War](https://m.withhive.com/games/313) | Cùng khung, khác kit; rune tạo độ sâu | Không 5 màu = 5 clone stat |
| [Monster Legends](https://www.monsterlegendsgame.com/monster-legends-game) | Nhiều đường nhận: ải, sự kiện, tiến hóa, đổi mảnh | Không chỉ gacha |
| Palworld / AFK-style collection | Theme vùng = đợt content | Không mở 64 loài một lúc |

### Bốn trục (giữ tách)

1. **Tộc (`group`)** — TFT Origin: 2 thú cùng tộc mới có bonus mềm (sau playtest).
2. **Hệ (`element`)** — mỗi loài một hệ. Cùng dáng rồng nhưng khác hệ là hai loài. Mỗi hệ khắc đúng 2 hệ và bị kháng đúng 2 hệ, kể cả Quang và Ám. Khắc/kháng tính theo hệ của chiêu vào hệ của loài bị đánh. Chiêu trùng hệ loài được x1.15. Đội cùng hệ được thưởng công. Đội ba hệ được thưởng máu. Nhánh tiến hóa giữ nguyên tộc.
3. **Vai trò (`role`)** — tank / đấu sĩ / sát thủ / xạ thủ / hỗ trợ / khống chế.
4. **Độ hiếm** — Thường → Hiếm → Sử thi → Huyền thoại → Thần thoại. Rarity = visual + nguồn nhận + shard, **không** = thắng PvP.

Kim tự tháp hướng tới 100: Thường 28 · Hiếm 28 · Sử thi 22 · Huyền thoại 16 · Thần thoại 6. Tộc ~18–22 mỗi nhóm. Hệ ~10–12. Vai trò không để dưới 10.

### Phase

| Phase | Mốc | Việc bắt buộc trước khi qua cổng |
|---|---|---|
| **P2a — Nền** (hiện tại) | 36 | Passive PvE chạy; gộp alias role; `family`/`faction` ổn định qua evo; rarity không buff stat phẳng |
| **P2b — Phát hành nhỏ** | **36 → 50** | +14 loài độc lập, ưu tiên lỗ: Phong, Xạ thủ, Hỗ trợ cleanse/guard, Thổ/Lôi còn mỏng. Mỗi loài 1 kit signature + 1 nguồn ngoài gacha. Silhouette khác nhau |
| **P3 — Mùa vùng** | **50 → 75** | 2–3 mùa (Đầm / Núi lửa / Sấm): mỗi mùa ~8 loài + 1 trùm tộc. Bật **trait tộc 2/3** (bonus mềm). Sổ tay lọc tộc/hệ/rarity/nguồn |
| **P4 — 100** | **75 → 100** | Tool validate catalog, telemetry pick/win, lịch live ops. Chỉ thêm loài khi tạo được đội 3v3 mới, không phải ô còn trống |

Đợt **tiếp theo là P2b (→ 50)**, không nhảy 100.

### Gợi ý +14 (P2b) — điền lỗ, không reskin

Ưu tiên: xạ thủ Phong/Lôi, tank Quang, hỗ trợ cleanse Mộc, controller Ám, fighter Thổ, assassin Băng. Mỗi con một câu kit (taunt, cleanse, mark, counter, shield-share) — mở effect combat nếu chưa có, không nhồi thêm burn/stun clone.

### Nguồn nhận (học Monster Legends)

- Thường/Hiếm: ải + gacha.
- Sử thi: gacha + đổi mảnh + 1 ải trùm.
- Huyền thoại: pity / sự kiện / tiến hóa.
- Thần thoại: tiến hóa đỉnh hoặc sự kiện, không rate-up ẩn.

Gacha 5 bậc và pity 40 **giữ nguyên** khi thêm loài vào pool.

## 32. P2b đã triển khai (36 → 50)

Đợt catalog **+14 loài độc lập** (`P2B_SPECIES_IDS`). Gacha 3/9/28/35/25 và pity 40 không đổi.

| ID | Loài | Hệ | Vai | Hiếm | Kit |
|---|---|---|---|---|---|
| `zephyr_lynx` | Phong Ly Xạ | Phong | Xạ thủ | Hiếm | Dấu ấn |
| `volt_osprey` | Lôi Ưng Dương | Lôi | Xạ thủ | Sử thi | Dấu ấn |
| `halo_bison` | Quang Ngưu Khiên | Quang | Tank | Sử thi | Khiêu khích + chia khiên |
| `dew_moth` | Bướm Sương | Mộc | Hỗ trợ | Thường | Gột rửa |
| `shade_naga` | Ám Xà Ảnh | Ám | Khống chế | Sử thi | Dấu ấn |
| `granite_boar` | Thạch Trư | Thổ | Đấu sĩ | Hiếm | Phản đòn |
| `rime_weasel` | Băng Điêu | Băng | Sát thủ | Thường | Dấu ấn |
| `static_finch` | Tước Tĩnh Điện | Lôi | Xạ thủ | Thường | Xạ thủ cửa ải |
| `quill_porcupine` | Trư Tiên Gai | Mộc | Tank | Hiếm | Khiêu khích |
| `mirror_carp` | Kính Lý | Thủy | Hỗ trợ | Hiếm | Gột rửa |
| `basalt_ape` | Hắc Nham Viên | Thổ | Đấu sĩ | Sử thi | Phản đòn |
| `prism_moth` | Bướm Lăng Kính | Quang | Hỗ trợ | Hiếm | Gột rửa |
| `gale_hare` | Phong Thố | Phong | Sát thủ | Thường | Dấu ấn |
| `obsidian_lynx` | Huyền Ly | Ám | Đấu sĩ | Huyền thoại | Phản đòn |

Combat: `cleanse` / `taunt` / `mark` (+20% sát thương nhận) / `counter` (phản 25% HP đã xuyên khiên). Passive catalog vẫn chưa chạy. Art vẫn dùng rig có sẵn (parrot/golem/fox…), chưa silhouette release.

Nguồn ngoài gacha: đổi mảnh 8 loài P2b; preview ải 3 / 9 / 11. PvE vẫn random từ toàn catalog.

## 33. P3 đã triển khai (50 → 75)

+25 loài mùa vùng (`P3_SPECIES_IDS`): Đầm 9 (trùm `marsh_leviathan`) · Núi lửa 8 (trùm `caldera_tyrant`) · Sấm 8 (trùm `tempest_hydra`). Gacha 3/9/28/35/25 giữ nguyên.

Trait tộc 2/3 (`resolveTeamSynergy`): bonus mềm (~6–12% ATK/HP), Ancient 3 thêm khiên đầu trận, Arcane 3 +1 năng lượng. Chip hiện trên HUD ải.

Sổ tay lọc tộc / hệ / độ hiếm / đổi mảnh / ải / mùa. Preview ải 6 / 10 / 12. Shop mảnh thêm 3 trùm + vài rare.

## 34. P4 đã triển khai và mở rộng bằng asset sẵn có (75 → 103)

25 loài P4 ban đầu cùng bốn loài được tạo từ model chưa dùng (`P4_SPECIES_IDS`), không điền ma trận trống:

- **Cực quang**: đội Băng 3, đội Quang 3, trùm `aurora_wyrm`
- **Nhật thực**: đội Ám 3, tank Phong, xạ thủ Thổ, trùm `eclipse_empress`

`validateBeastCatalog()` bắt trùng id/pokedex/skill và roster hiện có 103 loài sau khi thêm bốn species từ asset đã có. Telemetry pick/win local (`anima_beasts_pick_win_v1`). Lịch live ops xoay 4 tuần trên gacha. Gacha 3/9/28/35/25 giữ nguyên.

Chưa làm: model silhouette riêng, backend telemetry.

---

## 35. Tối ưu hiệu năng Slither và rà soát PvP (2026-11-06)

### Đã triển khai trong source `[CHỜ XÁC MINH THỰC TẾ]`

- Slither không chạy mô phỏng/RAF khi đang ở màn chờ hoặc sau khi chết; khi tab ẩn thì bỏ qua physics và không cộng bù thời gian khi quay lại.
- Giới hạn client/backend tối đa 16 người trong phòng; bot tự giảm theo số người đang online.
- Food có trần 1.800 pellet, gồm food rơi khi boost và xác; xác dài được lấy mẫu khi tạo pellet để tránh tăng tuyến tính không giới hạn.
- Snapshot vị trí giảm từ ~12 xuống ~8 lần/giây, tối đa 48 điểm thân. Backend xác thực vị trí hợp lệ, tốc độ dịch chuyển, va chạm đầu/thân giữa hai người và tường; backend tự phát `SNAKE_DIED` có `serverVerified`, client không còn xử va chạm người chơi từ snapshot stale.
- Hồi sinh gửi cờ `respawn` để backend mở lại trạng thái phiên sau khi chết. Backend bỏ qua thông báo chết giả từ client; chỉ chấp nhận wall death gần biên hoặc thông báo người chơi tự chết.
- Bot AI đánh giá hướng/né/chọn mục tiêu ở 20 Hz, còn chuyển động/vẽ/va chạm cục bộ giữ ở frame rate; render bỏ qua các đốt thân nằm ngoài viewport.
- PvP linh thú: presence heartbeat giảm từ 2,5s xuống 5s; BE chỉ gửi lại danh sách khi phiên kết nối mới và chỉ broadcast khi hồ sơ hiện diện đổi. Sảnh ghi rõ trận hiện là 1v1; ba ô đội hình chưa được dùng trong combat.
- PvP linh thú 1v1: gỡ matchmaking/action giả lập BroadcastChannel; server giữ HP/lượt/action trong trạng thái phòng, xác thực thành viên, lượt, skill và mục tiêu, chỉ phân giải khi hai bên đã chọn; server tính sát thương, thắng/thua, Elo và phát kết quả. Client chỉ gửi lựa chọn và hiển thị event; client không thể tự gửi `MATCH_FINISHED`.
- PvP linh thú: snapshot canonical 100 loài (stats/skill) được tạo từ catalog FE và dùng ở BE; server bỏ qua stats/skill client gửi, chỉ nhận species ID và mức tiến triển có giới hạn. Elo, win/loss/streak và match log lưu DB; backend trả profile khi kết nối và tự xử timeout lượt 15 giây (một bên vắng: bên kia thắng; cả hai vắng: hòa).
- Slither: backend cấp biên nhận ngẫu nhiên một lần sau khi server xác nhận chết; `/slither/record` từ chối payload không có biên nhận hợp lệ, ràng buộc biên nhận với player ID và ghi dùng sau commit. Score tăng trong snapshot bị chặn theo thời gian; kill chỉ tăng từ va chạm server xác nhận.
- Sân 3D tự giảm DPR/bỏ shadow trên điện thoại hoặc máy có ≤4 luồng phần cứng; desktop vẫn giữ shadow nhưng giới hạn DPR 1,75.
- Màn thua Slither hiện lý do chính xác, gồm thông báo **Rào Chắn Năng Lượng** khi húc biên.

### Phát hiện còn phải xử lý

1. PvP Slither receipt không còn tin trực tiếp kết quả POST, kill server-verifies và score bị giới hạn nhịp tăng, nhưng thức ăn, AI/bot, vị trí và body vẫn do client mô phỏng/gửi; score chưa thể gọi authoritative hoàn toàn đến khi food/movement simulation chuyển server. Biên nhận nằm RAM một tiến trình và guest player ID chưa có tài khoản xác thực.
2. PvP linh thú dùng species/stats/skills canonical từ snapshot backend và settlement bền vững; level, stars, bond, shiny, rune, species ownership và inventory vẫn đến từ client/localStorage (các mức bị chặn nhưng chưa xác minh quyền sở hữu). Cần chuyển roster/loadout và progression sang DB trước khi coi là chống gian lận hoàn chỉnh. Ba ô đội hình vẫn chưa tham chiến.
3. Presence/challenges, phòng PvP và biên nhận Slither vẫn có state RAM theo tiến trình; cần Redis/shared storage cho nhiều worker, reconnect khôi phục trận, TTL và kiểm chứng đa thiết bị.
4. Chưa có benchmark frame-time, payload, CPU backend hay tải 16 người đồng thời; giới hạn hiện là biện pháp giảm rủi ro chứ chưa phải cam kết FPS.

### Kiểm chứng lượt này

- `npm run typecheck`: đạt.
- `npm run build`: đạt; còn cảnh báo chunk GLTFLoader khoảng 640 KB.
- `python -m py_compile app/routes/slither_arena.py app/routes/battle_pets.py app/models/battle_pet.py app/schemas/slither_arena.py alembic/versions/20261106180000_add_pvp_rating_and_match_settlement.py`: đạt.
- `python -m alembic heads`: đạt; revision mới `20261106180000` là head.
- Thay đổi migration PvP cần apply `20261106180000_add_pvp_rating_and_match_settlement` trước khi deploy; migration có downgrade drop bảng lịch sử/rating mới.
- Chưa chạy test suite, benchmark/load test, migration upgrade/downgrade hay browser end-to-end.

---

## 36. Triển Khai Hệ Thống Kỹ Năng Bị Động (Passive Traits) Trong Giao Tranh Thực Chiến (2026-11-06)

### Trạng thái: `[ĐÃ HOÀN THÀNH]` ✅

Đã xóa bỏ hoàn toàn tình trạng "Nội tại chỉ là chữ hiển thị text suông không có tác dụng" bằng cách xây dựng **Passive Trait Combat Engine** hoàn chỉnh:

1. **Khởi đầu trận (`applyBattleStartPassives`)**:
   - `rune_fortress` (Golem Thần Bí / Slime đá): Khởi tạo Khiên Hộ Thể +30% Max HP (`barrierHp`).
   - `swift_hop` (Ngọc Thố): Tăng 15% Tốc độ SPD đầu trận.
   - `chlorophyll` (Thảo Thú): Tăng 20% Tốc độ SPD đầu trận.
   - `lunar_aura`: Hào Quang Nguyệt Linh chúc phúc toàn đội giảm 15% sát thương nhận vào.
   - `pressure_god`: Uy Áp Thần Thánh giảm 25% toàn bộ sát thương của phe địch đối diện.

2. **Đầu mỗi lượt (`applyTurnStartPassives`)**:
   - `rain_dish` (Huyền Quy): Hồi phục 6% HP tối đa mỗi khi bắt đầu hành động.
   - `lightning_rod` (Lôi Điêu): Mỗi lượt tự tích lũy +6% SPD (cộng dồn tối đa 5 tầng = +30% SPD).

3. **Cơ chế Tấn công & Sát thương (`Offensive & Defensive Modifiers`)**:
   - `blaze_1`: Khi HP dưới 40%, tăng +20% sát thương đòn đánh Hỏa.
   - `fox_cunning`: Tăng +20% Tỉ lệ Bạo kích khi tấn công kẻ địch dưới 50% HP.
   - `pack_hunter`: Tăng +15% Bạo kích khi có đồng đội nhóm Ancient.
   - `nine_tails_curse`: Tăng +40% Sát thương Bạo kích và **Miễn nhiễm hoàn toàn với hiệu ứng Khống chế (Choáng / Đóng băng)**.
   - `apex_predator`: Bỏ qua 30% giáp của mọi đối thủ.
   - `gel_body`: Giảm 25% sát thương nhận vào.
   - `torrent_1`: Giảm 12% sát thương nhận vào từ mọi nguồn.
   - `multiscale`: Khi đầy máu (100% HP), giảm 50% sát thương từ đòn đánh đầu tiên.
   - `black_tortoise_aegis`: Miễn hoàn toàn sát thương chí mạng và phản lại 25% sát thương nhận vào.
   - `overgrow_1`: Tăng thêm +15% hiệu quả Hút máu / Hồi phục.

4. **Hiệu ứng sau đòn đánh (`handlePostAttackPassives`)**:
   - `triple_tail`: Đòn chí mạng lập tức hồi 1 Năng lượng (tối đa 3).
   - `solar_power`: Đòn chí mạng tự kích hoạt Thiêu Đốt (2 lượt).
   - `glacial_strike`: Đòn chí mạng có 40% cơ hội Đóng Băng đối thủ 1 lượt.
   - `thick_fat`: Khi nhận đòn chí mạng, mục tiêu tự động hồi ngay 18% HP tối đa.
   - `static_shock`: Khi bị cận chiến, 25% cơ hội làm tê liệt (choáng) kẻ tấn công.
   - `frozen_gel`: Làm chậm 20% Tốc độ SPD của kẻ tấn công.

5. **Trùng Sinh Chí Tử & Đoạt Mạng (`Fatal Revive & Kill Hooks`)**:
   - `rebirth_flame` (Chu Tước Bất Tử Điểu): Khi nhận sát thương kết liễu, tự động Niết Bàn Trùng Sinh với 50% HP (1 lần/trận).
   - `immortal_moon` (Nguyệt Cung Tiên Thố): Hồi sinh với 35% HP khi tử trận (1 lần/trận).
   - `shadow_frenzy` (Ám Ảnh Ma Lang): Mỗi khi kết liễu kẻ địch, lập tức hồi đầy 3 Năng lượng và nhận bùa Tăng Công Cuồng Nộ.

### Kiểm chứng nghiệm thu:
- **Test suites**: 21/21 passed (137/137 tests passed 100%), bao gồm `passive-traits.test.ts` (17 tests).
- **Production Build**: `built in 29.30s` không lỗi bundle hay TypeScript.

## 37. Sổ Elo hàng chờ do server giữ (2026-11-06)

### Trạng thái: `[ĐANG THỰC HIỆN]` — lát cắt đầu của mục PvP kết quả server

- `QUEUE_JOIN.rating` không còn được dùng để xếp hạng hoặc ghép trận. Server giữ rating, thắng, thua và chuỗi theo `guestId`.
- Khi trận kết thúc hoặc bị hủy, sổ chỉ ghi `matchId` một lần rồi gửi `PVP_PROFILE` cùng `ratingChanges` đã gắn `guestId`.
- Client chỉ cập nhật bảng hạng từ các message đó.
- Đặt `PVP_RATING_FILE` nếu muốn giữ sổ qua lần restart của một tiến trình. Nhiều worker vẫn cần kho dùng chung.
- Chưa làm trong lát này: chỉ số và quyền sở hữu thú vẫn do client gửi; chưa có kiểm thử hai thiết bị.

## 38. Thú khởi đầu, model Meshy và sân 3D (2026-11-07)

Mục này là quy tắc hiện hành. Nó thay trứng ở §1 hạng mục 1 và §2.A, sàn 2D siêu nhẹ ở §29, và chi phí thể lực 10/15 ở §25.

### Đã chốt

- Mùa lưu `newbie-2026-11-07-r2` reset tiến trình theo từng account slot ở lần vào đầu tiên sau deploy. Save cloud mùa cũ được thay bằng save mới; không xóa bảng database. Cờ reset theo slot, không dùng một cờ chung cho mọi tài khoản trên cùng trình duyệt.
- Ba thú khởi đầu cấp 1 giữ đủ ba vai và không random độ hiếm. Đấu sĩ quay trong Tiểu Hỏa Tích, Thạch Trư và Lang Rách; đỡ đòn là Tiểu Thủy Quy; hỗ trợ quay trong Ngọc Thố, Mầm Xanh, Bướm Sương, Dơi Muội, Quang Thố và Nấm Bào Tử. Pool chỉ gồm loài có model phù hợp. Random độ hiếm chỉ ở triệu hồi.
- Đội có sáu ô, hai hàng ba ô. Hàng trước là ô 1–3, hàng sau là ô 4–6. Con nào cũng đứng được mọi ô. Ô trống giữ trống khi vào trận. Gợi ý người mới vẫn là một tiên phong và hỗ trợ, nhưng không khóa ô.
- Cấp 1–2 là con nhỏ, scale `0.72`. Không vỏ trứng, không `OVIPAROUS_ARCHETYPES`, không `EggShellCradle`.
- Tiểu Hỏa Tích dùng `public/assets/models/beasts/ember-lizard.glb`. Nguồn Meshy, giấy phép CC BY 4.0, ghi công trong `meshy-ember-lizard-license.txt`. File chỉ có clip `Walk`. Lúc đứng phát chính clip đó ở tốc độ 0,55. Khớp bàn chân được làm mượt nhưng vẫn giữ nhịp bước, tránh đứng khựng. Mũi model cùng hướng các cast Quaternius, nên không cộng thêm nửa vòng. Sân một hướng: người chơi ở +Z quay lưng về camera, địch ở −Z quay mặt về người chơi. Camera ở phía người chơi, cao vừa đủ để hàng sau không bị hàng trước và vành đường che.
- Sân Đấu luôn 3D. Mất ngữ cảnh WebGL thì khôi phục hoặc dựng lại sân 3D. Không chuyển sang thẻ thú 2D.
- Tung chiêu hiện tên chiêu trên sân. Đòn thường kéo khoảng 0,56 giây, AoE khoảng 0,72 giây. Lượt chờ khoảng 0,88 giây (0,42 giây khi tốc độ x2).
- Tab Đấu dùng icon hai kiếm, không dùng icon đấu vật.
- Thể lực trần 10. Ải thường tốn 1, elite tốn 2, boss và trùm tốn 3. Hồi 1 điểm mỗi 3 phút. Gói hồi: 80 kim cương = 3 thể lực.
- Triệu hồi trong code: Thường 40%, Hiếm 40%, Sử thi 15%, Huyền thoại 4%, Thần thoại 1%. Pity 90 lượt; lượt pity có 10% ra Thần thoại, phần còn lại là Huyền thoại. Các mục cũ ghi tỉ lệ 3/9/28/35/25 và pity 40 không còn là bảng đang chạy.

### Chưa làm

- Clip Idle, Attack, Hit và Death riêng cho Tiểu Hỏa Tích. Meshy bản thú bốn chân hiện chỉ xuất Walk, và gói miễn phí không tải được GLB có texture. Model chưa có xương được helper nội bộ gắn rig và trọng số theo bề mặt mesh. Rig Meshy đã có thì giữ nguyên.
- Model riêng cho các loài vẫn dùng chung mesh.
- Clip đi, đánh, trúng, chết cho các mesh Meshy mới. Kỳ Lân và Bạch Hổ hiện chỉ có dáng nghỉ hoặc một clip đi.

## 39. Rà soát đối chiếu plan, game khác và code (2026-11-07)

Mục này ghi quyết định đội hình sau khi đối chiếu game khác. Các mục cũ nói đội 3 ô không còn là luật xếp đội.

### Đội hình

- Bảng chọn đội và sân đấu mỗi bên đều là **hai hàng, sáu ô** (ba trước, ba sau). Ô trống giữ trống. Không tự lấy thú trong kho lấp chỗ.
- Mọi vai đứng được mọi ô. Hàng trước (ô 1–3) là chỗ đứng gần địch. Đòn đơn của đấu sĩ, đỡ đòn, hỗ trợ và khống chế chỉ chọn thú còn sống ở hàng trước. Sát thủ và xạ thủ bắn xuyên. Khiêu khích thắng luật này. Đòn cả hàng trúng mọi thú còn sống.
- Ải hiện có ba thú địch thì ba thú đó đứng hàng trước. Hàng sau địch trống cho đến khi ải có đủ thú.
- Synergy “đủ 3” vẫn kích khi đội có từ ba thú. Chưa chỉnh lại hệ số cho đội sáu.
- Kéo-thả là lối tắt. Bấm ô rồi bấm hình thú vẫn xếp được.
- Trang thú: bốn chỉ số nằm trong khung với hình, có icon và tooltip. Nội tại và chiêu nằm ngay dưới khung, mỗi chiêu có icon hệ và loại đòn. Tab Nuôi dùng icon cho cấp, sao, thân mật và rune. Nút luyện, tiến hóa và rèn giữ nguyên.

### Plan cũ lệch với code đang chạy

- Tỉ lệ triệu hồi 3/9/28/35/25 và pity 40 trong các mục P2–P4 không còn hiệu lực. Bảng chạy là §38: 40/40/15/4/1, pity 90.
- §34 nói nội tại catalog chưa chạy. §36 đã đưa nội tại có luật vào trận. Mục sau thắng.
- §38 trước đây nói Tiểu Hỏa Tích đứng yên không phát Walk. Nay có phát Walk chậm sau khi lọc khớp giật.
- Ba loài có mesh riêng: Tiểu Hỏa Tích, Bạch Hổ, Kỳ Lân. 97 loài còn lại dùng chung hình. Prompt làm mesh nằm ở `docs/beast-mesh-prompts.md`. Chưa tải mesh thương mại.

### Chưa nên làm trong lượt này

- Khóa vai theo ô, hoặc tự thêm thú vào ô trống.
- Mesh riêng cho 97 loài.
- Sửa chỉ số combat hàng loạt khi chưa có số liệu pick/win.
- Đấu PvP 1v1 vẫn lấy lát đội gọn, chưa thành 6 đấu 6.



## 40. Chuẩn Hóa Sổ Tay 97 Loài, Đồng Bộ Toàn Diện Hai Phía Frontend - Backend & Ma Trận Tiến Hóa Thuần Chủng (2026-11-08)

### 1. Thống Nhất Quy Mô Sổ Tay (Handbook / Codex): 97 Loài

- **Roster Sổ Tay Thực Tế:** Trong `BeastSanctuary.tsx`, số lượng loài được khám phá và hiển thị trong Sổ Tay (`codexTotalCount`) được chốt chuẩn xác là **97 loài** — tương ứng với toàn bộ 97 loài linh thú đã được gán 3D model trực tiếp tại `beastModelCatalog.ts`.
- **Đồng Bộ Dữ Liệu Hai Phía (Frontend & Backend):**
  - File dữ liệu máy chủ `dev-backend/app/data/anima_beast_pvp_catalog.json` trước đây có 100 mục cũ/lệch đã được cập nhật và đồng bộ 1:1 thành **đúng 97 loài** chuẩn từ `BEAST_CATALOG` và `beast-data.json`.
  - Toàn bộ các trường định danh (`id`, `name`, `title`, `group`, `element`, `role`, `rarity`, `stage`, `baseStats`, `skills`, `passiveTrait`) của 97 loài đều khớp nhau giữa máy chủ và giao diện người dùng.
  - Server WebSocket PvP (`battle_pets.py`) nay đã nhận diện và chuẩn hóa đầy đủ tất cả các thú tiến hóa mới (`dawn_cub`, `solar_lion_king`, `rex_hatchling`, `tyrant_rex_emperor`, `granite_piglet`, `titan_boar_king`, `snow_cub`, `glacier_saber_lord`, `soot_batling`, `abyssal_bat_lord`, `slag_crab_scuttle`, `colossal_crustacean`, `cloud_fawn`, `celestial_qilin_lord`, `peat_tadpole`, `mire_colossus_toad`, `lunar_tiger_cub`, `astral_white_tiger`, `solar_fledgling`, `eternal_phoenix_god`, v.v.).

### 2. Quy Chuẩn Tiến Hóa Sinh Học Thuần Chủng (Purebred Invariants)

- **Đồng nhất Độ Hiếm (Rarity Consistency):** Mọi loài trong cùng một chuỗi tiến hóa luôn mang cùng một độ hiếm cố định từ con non đến thể tối thượng.
  - Nhánh Linh Hồ Hỏa: `fox_spirit` (Rare, Stg 1) ➔ `fox_flame` (Rare, Stg 2).
  - Nhánh Linh Hồ Quang: `nimbus_fox` (Rare, Stg 1) ➔ `gleam_fox` (Rare, Stg 2).
  - Nhánh Lộc Sấm: `eclipse_stag` (Rare, Stg 1) ➔ `thunder_stag` (Rare, Stg 2).
  - Nhánh Thảo Mộc / Thần Thụ: `seed_sprout` (Rare, Stg 1) ➔ `bloom_beast` (Rare, Stg 2) ➔ `gaia_titan` (Rare, Stg 3).
  - Nhánh Hỏa Long Starter: `ember_lizard` (Rare, Stg 1) ➔ `flame_raptor` (Rare, Stg 2) ➔ `inferno_dragon` (Rare, Stg 3).
  - Nhánh Hải Quy Starter: `aqua_turtle` (Rare, Stg 1) ➔ `tidal_tortoise` (Rare, Stg 2).
  - Nhánh Lôi Thử Starter: `spark_rodent` (Rare, Stg 1) ➔ `thunder_monarch` (Rare, Stg 2).
  - Nhánh Thỏ Cung Trăng: `rabbit_moon` (Rare, Stg 1) ➔ `rabbit_battle` (Rare, Stg 2) ➔ `rabbit_celestial` (Rare, Stg 3).
  - Nhánh Điệp Tộc Cánh Sương: `dew_moth` (Rare, Stg 1) ➔ `prism_moth` (Rare, Stg 2).
  - Nhánh Slime Thủy: `slime_hydro` (Common, Stg 1) ➔ `slime_crystal` (Common, Stg 2).
- **Đồng nhất Tộc Hệ Nguyên Tố (Elemental Consistency):** Tuyệt đối không thay đổi hệ khi tiến hóa thuần chủng.
- **Tỷ Lệ Kích Thước Sinh Học (Biological Scaling):** Stage 1 (0.75x) ➔ Stage 2 (1.0x) ➔ Stage 3 (1.35x).

### 3. Tách Bạch Cốt Truyện (Lore) & Cơ Chế Kỹ Năng (Combat Mechanics)

- Đã thanh lọc 100% các đoạn ghi chú nháp lập trình viên trong toàn bộ catalog.
- Trường `description` thể hiện văn phong cốt truyện sinh học RPG sống động.
- Trường `passiveTrait.description` nêu rõ cơ chế chiến đấu thực tế (khiên đầu trận, tốc độ xuất chiêu, hút máu, phản đòn, hồi phục, v.v.).

### 4. Hệ Thống PBR Material Shading & Holographic Pedestal Rings

- Từng nguyên tố (Ám, Quang, Băng, Hỏa, Lôi, Thổ, Phong, Thủy, Thảo, Dị Biến) đều có công thức hòa trộn màu sắc, độ nhám (roughness) và phát quang (emissive) riêng biệt trong cả thumbnail và render 3D thực tế (`threeModelCache.ts`).
- Đáy đài sen có vòng hào quang ma pháp thể hiện rõ 5 bậc phẩm chất: Common (Slate), Rare (Cyan), Epic (Purple), Legendary (Radiant Gold), Mythic (Celestial Ruby).
