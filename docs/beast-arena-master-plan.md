# Bản Đánh Giá Toàn Diện & Kế Hoạch Cải Thiện Chi Tiết (Master Plan v4) — Đấu Trường Thần Thú 3v3

> [!IMPORTANT]
> Tài liệu này tổng hợp toàn bộ các điểm bất hợp lý về **Gameplay Loop**, **Hình thái Tiến hóa Sinh học 3D**, **Khác biệt Chiêu thức**, **Bố cục Sân đấu Chữ nhật Dọc/Ngang thân thiện**, **Kinh tế Mở khóa Chuồng thú**, **Thao tác Chọn/Bỏ chọn Đội hình**, **Cơ chế Vượt ải tuần tự + Quái ngẫu nhiên**, và **Chu kỳ Bắt đầu / Kết thúc trận đấu (Tự động tắt Auto khi hết 1 trận)** — tham chiếu trực tiếp từ các tựa game hàng đầu (*Dragon City*, *Monster Legends*, *Summoners War*, *Pokémon Stadium*, *Honkai: Star Rail*, *Teamfight Tactics*).

---

## 1. Phân Tích Tổng Thể 7 Hạn Chế Lớn & Giải Pháp Đồng Bộ

| # | Hạng mục | Thực trạng chưa hợp lý trước đây | Chuẩn Game Phổ Biến & Giải pháp Triển khai |
|---|---|---|---|
| **1** | **Hình thái Thú & Giai đoạn Tiến hóa (Egg / Baby → Juvenile → Titan + Phụ kiện Tinh Giản Không Đè Lấn)** | Thú ở Lv.1 và Lv.30 nhìn gần giống nhau; các phụ kiện cũ như **Gai lưng tinh thể cắm vào người nhìn như lỗi mô hình/xuyên thấu mesh**, **Pháp trận lục giác 6 cánh xoay dưới chân gây rối mắt**, và **cánh đè lên chim/vũ khí kiếm khiên không hợp thú hoang**. | • **Giai đoạn Trứng & Ấu Thú (`Lv.1 - Lv.4`)**: Loài đẻ trứng (`dragon`, `raptor`, `turtle`, `phoenix`) có **Vỏ Trứng nứt nửa dưới**; thú có vú (`rabbit`, `fox`, `wolf`) là Ấu Thú Chibi (`0.72x`).<br>• **Giai đoạn Trưởng Thành (`Stage 2 / Lv.5 - Lv.15`)**: Kích thước `0.98x`, xuất hiện **Vương Miện / Mào Nguyên Tố Trên Cao (Stage X)** và **Linh Hỏa Quỹ Đạo Bay Quanh Thân (Stage Y)** — hoàn toàn bay ngoài không gian, **loại bỏ 100% gai cắm vào lưng**.<br>• **Giai đoạn Thần Hóa (`Stage 3 / Lv.16+`)**: Kích thước `1.28x`, mở **Vầng Sáng Thiên Giới (Celestial Halo)** + **Cánh Năng Lượng (Chỉ áp dụng cho thú chưa có cánh, chim/phượng hoàng chuyển sang Dải Đuôi Thần Quang)** + **Vòng Nhật Hoa Tiếp Đất Tinh Giản (Bỏ pháp trận lục giác xoay rối mắt)**. |
| **2** | **Chiêu thức Chiến đấu (Skill Visuals & Choreography)** | Cả 3 kỹ năng của mọi thú đều bắn 1 quả cầu bay theo quỹ đạo giống hệt nhau, không phân biệt đòn Cận chiến, Phun tia, Mưa thiên thạch AoE hay Khiên/Hồi máu. | Xây dựng **5 Kiểu Vũ Đạo & Hiệu Ứng 3D Khác Biệt Hoàn Toàn**:<br>1. 🗡️ **Lao Tới Cận Chiến (`Melee Dash & Slash`)**: Thú phóng vọt tới sát mục tiêu trên sân 3D, chém vệt năng lượng bán nguyệt rồi lùi về.<br>2. 🔥 **Luồng Hơi Thở / Tia Laser (`Breath / Laser Beam`)**: Cột tia năng lượng 3D nối thẳng từ thú tới mục tiêu.<br>3. ☄️ **Mưa Thiên Thạch Từ Trời (`Sky Meteor Barrage AoE`)**: 6 quả cầu năng lượng giáng từ bầu trời xuống toàn bộ đội hình địch kèm sóng xung kích mặt đất.<br>4. 🛡️ **Cột Sáng Thánh Địa & Lồng Khiên Lục Giác (`Sanctuary Pillar & Hex Shield`)**: Chiếu cột sáng từ trời xuống đồng đội kèm lồng khiên 3D.<br>5. ❄️ **Xiềng Xích Băng / Hố Đen Khống Chế (`Frost Prison / Void Vortex`)**: Giam mục tiêu trong khối tinh thể 3D. |
| **3** | **Sân Đấu 3v3 (Bố cục Chữ Nhật Dọc vs Ngang & Cảnh quan Thân thiện)** | Sân đấu chỉ là các khối trụ cứng nhắc đặt ngang, thiếu thảm cỏ, đường đá, hàng rào thân thiện; bố cục ngang làm khoảng cách 2 đội quá xa. | • Hỗ trợ **Sàn Đấu Chữ Nhật Dọc Chiến Thuật (`📐 Sàn Dọc Chữ Nhật` - Mặc định mới)**: Đội ta ở Tiền Tuyến phía dưới (góc nhìn 3/4 sau lưng gần người chơi), Đội địch ở phía trên đối diện giống *Pokémon Stadium / TFT / Clash Royale*, kèm nút chuyển đổi sang `Sàn Ngang` bất kỳ lúc nào.<br>• Thiết kế **Thung Lũng Chữ Nhật Bo Góc Thân Thiện**: Nền thảm cỏ/đá tự nhiên, đường viền gỗ/đá cổ đại, hoa cỏ `.glb`, cây cối, suối năng lượng hài hòa. |
| **4** | **Cơ chế Mở Khóa & Nâng Cấp Chuồng Thú (`Habitat Economy`)** | Mới vào game đã mở sẵn miễn phí cả 4 chuồng sinh thái, làm mất động lực cày cuốc và sưu tầm như *Dragon City* / *Monster Legends*. | • **Mới vào chỉ mở 1 Chuồng duy nhất**: `🌿 Chuồng Rừng Linh Mộc (Lv.1)`.<br>• **3 Chuồng còn lại (`🌋 Hỏa Sơn`, `🌊 Thủy Cung`, `⚡ Thiên Lôi`) bị KHÓA (`🔒`)**: Người chơi phải dùng **Vàng + Kim Cương** hoặc **Quay Gacha trúng Giấy Phép Chuồng** để mở khóa!<br>• Mỗi chuồng đã mở có thể **Nâng Cấp Chuồng (`Lv.1 → Lv.5`)** để tăng sức chứa thú đi dạo và tăng `+25% Sản lượng Vàng/Thức ăn AFK` mỗi cấp. |
| **5** | **Cơ chế Chọn / Bỏ Chọn Thú (`1-Click Team Management`)** | Phải mở popup riêng mới đổi được đội hình; khi đủ 3 con bấm thêm bị báo lỗi `window.alert` gây ức chế; không có nút bỏ chọn nhanh. | • Đặt **Thanh Đội Hình 3v3 Trực Quan (`Slot 1 Tiên Phong`, `Slot 2`, `Slot 3`)** ngay tại giao diện chính với nút **`✕ Bỏ chọn`** 1-click trên từng ô.<br>• Trên mỗi thẻ thú và bảng chi tiết đều có nút **`[✓ Đang Xuất Chiến — Bỏ Chọn]`** hoặc **`[+ Đưa Vào Đội 3v3]`** (nếu đã đủ 3 thú sẽ tự động thế chỗ mượt mà, loại bỏ hoàn toàn `alert()`). |
| **6** | **Vượt Từng Ải Tuần Tự & Quái Địch Ngẫu Nhiên (`Sequential Progression & Procedural Enemies`)** | Người chơi bấm chọn nhảy cóc bất kỳ ải nào (từ Ải 1 nhảy thẳng lên Ải 8); quái trong mỗi ải cố định 100% gây nhàm chán. | • **Vượt Ải Tuần Tự (`unlockedStageIdx`)**: Mới vào chỉ mở **Ải 1**. Phải chiến thắng Ải hiện tại mới mở khóa Ải tiếp theo (`🔒 Ải 2..8 Khóa`).<br>• **Sinh Đội Hình Địch Ngẫu Nhiên (`generateStageEnemies`)**: Mỗi lần vào trận hoặc đánh lại, hệ thống chọn ngẫu nhiên 3 linh thú địch (khác loài, khác hệ, khác vai trò, có tỉ lệ xuất hiện thú `Shiny / Biến thể`) phù hợp với cấp độ ải! |
| **7** | **Chu Kỳ Bắt Đầu / Kết Thúc Combat & Sửa Lỗi Auto Không Dừng** | Vào màn hình là tự đánh luôn không có bước Chuẩn bị / Bắt đầu; **Auto bật liên tục từ trận này sang trận khác không tự tắt khi hết 1 trận**. | • **Chu kỳ 3 Bước Chuẩn Game**:<br>  1. **`READY (Chuẩn Bị)`**: Hiển thị đội hình 2 bên trên sân + thông tin quái ngẫu nhiên của ải + Nút lớn **`⚔️ BẮT ĐẦU CHIẾN ĐẤU`**.<br>  2. **`FIGHTING (Giao Chiến)`**: Hiển thị VS Banner mở màn, thanh kỹ năng có dự báo **Sát thương & Khắc hệ (`🔥 x1.4`)**.<br>  3. **`FINISHED (Kết Thúc)`**: **Tự động TẮT AUTO (`setIsAuto(false)`) ngay khi kết thúc 1 trận!** Hiển thị Bảng Tổng Kết Chiến Thắng / Thất Bại rõ ràng. |

---

## 2. Kiến Trúc Chi Tiết Từng Hạng Mục Đã Cập Nhật

### Hạng mục A: Hệ thống Hình Thái Sinh Học 3D & Phụ Kiện Không Xuyên Thấu (`threeModelCache.ts` & `MythicBeastVisual.tsx`)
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
- **2 Chế độ Bố cục Sân Đấu (`layoutMode: 'vertical' | 'horizontal'`)**:
  - **`📐 Sàn Dọc Chữ Nhật (Mặc định)`**: Mặt sân hình chữ nhật bo viền tự nhiên (`Rectangular Valley Platform`), Đội người chơi đứng ở nửa dưới (`Z > 0`, quay mặt về phía trên), Đội địch đứng ở nửa trên (`Z < 0`, quay mặt về phía dưới).
  - **`↔️ Sàn Ngang Cổ Điển`**: Đội ta bên trái, Đội địch bên phải.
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

- **Cấu trúc thế giới:** chia campaign thành các vùng/đảo có câu chuyện thị giác và palette riêng (ví dụ: bờ rừng khởi nguyên, cao nguyên đá, vịnh triều, miệng núi lửa). Đây là tên chủ đề tạm; gameplay, lore và thứ tự cần được chốt trước khi sản xuất asset. Mỗi vùng có điểm vào, chuỗi node, ải chủ đề, landmark và một nút/boss kết vùng.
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

- Không cần thư viện bản đồ mới cho campaign tuyến đầu. Bản đồ là SVG hình học có kiểm soát (đất liền, bờ đảo, địa danh và đường hành trình); marker là button HTML/MUI có focus, nhãn và trạng thái tương tác. Không dùng SVG vẽ kiểu phác thảo giả tranh, CSS nhiều gradient/particle để thay asset, hoặc bản đồ 3D trước khi prototype 2D đạt tiêu chí.
- Desktop trình bày các đảo theo chiều ngang; mobile đổi sang hành trình dọc với camera/frame riêng để node không chồng nhau. Nhấn node mở thông tin ở panel ngoài map; node khóa chỉ cho xem điều kiện, không đổi trận.
- Tách ba đích cùng dùng shell hiện có: `/anima-arena` là bản đồ hành trình, `/anima-arena/combat?stage=N` là combat của chặng đã chọn, `/anima-arena/sanctuary` là chuồng thú. Dùng router/navigation hiện hữu để direct link, Back/Forward và tab đang chọn đồng bộ; stage được kiểm tra với tiến trình đã mở, dữ liệu thú/đội/tài nguyên tiếp tục qua `beastInventoryService`. Giữ `/arena` như alias tương thích đến trang combat.
- Đây là prototype map đầu tiên để kiểm tra topology và thứ bậc thông tin, chưa phải bộ mỹ thuật cuối. Cần playtest, chốt landmass/landmark và đánh giá xem có cần asset raster/3D hay không trước khi mở rộng; không thêm dependency nếu SVG và MUI giải quyết được.
- **Đã triển khai lát cắt đầu:** map vector có 4 vùng đất, đường đi nối 8 chặng, nhãn vùng và marker phân biệt chặng hoàn thành/đang mở/khóa; marker khóa xem được điều kiện nhưng không vào trận. /anima-arena là map, /anima-arena/combat?stage=N là trận và /anima-arena/sanctuary là chuồng. Đây mới là graybox có tương tác; onboarding chọn thú/hướng dẫn trận, asset môi trường hoàn chỉnh, nhánh đường và reward node riêng vẫn còn trong P1–P3.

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
