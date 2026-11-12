# GAME CURRENT STATE & IMPROVEMENT ROADMAP

## Đấu Trường Thú (Anima Arena)

**Ngày audit:** 2026-11-11  
**Phạm vi:** Audit source frontend, assets, routes, tests và tài liệu hiện có. Không sửa gameplay hay source code.  
**Kết luận tổng quát:** Đây là một game thu thập và phát triển linh thú, chiến đấu chiến thuật theo lượt với đội hình tối đa 4 thú, chiến dịch PvE, AI challenge, PvP qua WebSocket và một mode phụ Slither. Đây không phải game hành động realtime kiểu điều khiển nhân vật trực tiếp.

> **Cách đọc trạng thái:** `Implemented` = có đường đi và logic trong source; `Partial` = có một phần nhưng còn thiếu, không đồng bộ, hoặc chưa xác minh được; `Placeholder` = demo/fallback/không phải dịch vụ hoàn chỉnh; `Missing` = không tìm thấy trong source đã kiểm tra; `UNKNOWN / NEED VERIFICATION` = không đủ bằng chứng để kết luận.

## 1. Executive Summary

Anima Arena đã có một nền tảng frontend game khá rộng: campaign 30 ải, 122 loài thú, combat theo lượt có kỹ năng/trạng thái/passive, đội hình 4 thú trên 8 vị trí, chuồng AFK, gacha, nâng cấp, 3D arena, nhạc/hiệu ứng âm thanh tạo bằng Web Audio, PvP lobby và đồng bộ save tài khoản. Bộ kiểm thử domain đáng kể: **32 file test, 212 tests**, tất cả pass trong lần chạy tập trung cho feature này.

Tuy vậy, chưa thể kết luận đây là một multiplayer game production-ready:

1. Repository hiện tại là **frontend**; không có source backend, schema/database hoặc implementation WebSocket server để xác minh authoritative combat, matchmaking, lưu trữ server hay chống sửa payload.
2. Nhiều màn hình/data còn lệch nhau về khái niệm 4v4: đội người chơi tối đa 4; campaign mỗi stage chỉ khai báo 3 enemy và `stageEncounter` chủ động giảm xuống 1–3 enemy; PvP có cả nhãn “một thú hàng trước” và luồng gửi cả team.
3. Trong 122 loài, 97 loài có mapping đến model 3D và 25 loài chưa có mapping. Có **16 lượt enemy trong campaign** không có model; combat lọc các lượt này nên một số trận thực tế spawn ít enemy hơn data. Một AI challenge cũng có enemy bị lọc.
4. Hệ thống progress/economy chủ yếu chạy trong browser/localStorage; cloud save và realtime server được gọi qua API nhưng backend không có trong repo để xác minh.
5. Có rủi ro dữ liệu khi đổi clean-slate epoch: hàm migration xóa mọi localStorage key bắt đầu bằng `anima_`, `devnexus_`, `slither_` và gọi `sessionStorage.clear()`.
6. Các tài liệu baseline/plan đang có một số route và số đội hình không khớp router/source hiện tại.

**Ưu tiên đề xuất:** chốt contract và bảo vệ save → làm rõ quy tắc đội/trận và sửa encounter thiếu model → xác minh progress/economy/cloud save → kiểm thử PvP thật qua backend → hoàn thiện nội dung và UI/mobile. Chưa có bằng chứng để ưu tiên breeding, battle pass, spectator hay các hệ thống mới tương tự.

## 2. Cấu trúc dự án và nguồn bằng chứng

### Stack được xác minh

Từ [package.json](../package.json): React 18.3.1, Vite 8.3.5, TypeScript 5.8.2, MUI 5.15.15, React Router 7.18.5, TanStack Query 5.56.2, Axios 1.21.0, Three.js 0.187.0, Phaser 3.90.0. Anima Arena sử dụng React/MUI, Three.js/WebGL, Canvas và Web Audio; không thấy Phaser được dùng trong các đường đi Anima Arena đã truy vết.

### Game code và nội dung

- Game shell và state kết nối các màn: [AnimaArenaPage.tsx](../src/pages/AnimaArenaPage.tsx).
- Route: [app-router.tsx](../src/routes/app-router.tsx).
- Domain types: [beast.types.ts](../src/features/anima-arena/types/beast.types.ts), [types.ts](../src/features/anima-arena/types.ts).
- Campaign data: [campaignStages.ts](../src/features/anima-arena/data/campaignStages.ts).
- Combat turn loop/UI: [BeastArenaGame.tsx](../src/features/anima-arena/components/BeastArenaGame.tsx).
- 3D arena: [Arena3v3Stage.tsx](../src/features/anima-arena/components/Arena3v3Stage.tsx).
- Team/roster/economy/save: [beastInventoryService.ts](../src/features/anima-arena/services/beastInventoryService.ts), [beastEconomy.ts](../src/features/anima-arena/services/beastEconomy.ts).
- Realtime client và lobby: [useAnimaRealtime.ts](../src/features/anima-arena/useAnimaRealtime.ts), [RealtimePvpPanel.tsx](../src/features/anima-arena/components/RealtimePvpPanel.tsx), [pvpLobbyService.ts](../src/features/anima-arena/services/pvpLobbyService.ts).
- Creature data: [beastCatalog.ts](../src/features/anima-arena/services/beastCatalog.ts) và các catalog growth/P3/P4.
- Account save sync: [animaCloudSync.ts](../src/features/anima-arena/services/animaCloudSync.ts).
- Static assets: `public/assets/models/beasts/` có 42 `.glb`, 23 `.gltf` và 25 file license `.txt`.
- Các tài liệu trước đây: [beast-arena-master-plan.md](./beast-arena-master-plan.md), [ui-implementation-baseline.md](./ui-implementation-baseline.md). Đây là plan/baseline, không thay thế bằng chứng runtime/source trong audit này.

### Backend và triển khai

- `vite.config.ts` proxy `/api` tới API target cấu hình (mặc định local port 8000), hỗ trợ WebSocket.
- Docker build tạo Vite static bundle; nginx phục vụ SPA và proxy `/api/`, `/v1/` tới backend.
- Không tìm thấy source backend, migration, database schema hoặc WebSocket server trong repository frontend này. Endpoint availability, authz, database persistence, server-side battle validation và server authority vì thế đều **UNKNOWN / NEED VERIFICATION**.

## 3. Game core và player journey

### Core loop quan sát được

```text
Mở /anima-arena
↓
Khách mới nhận đội khởi đầu 4 thú (fighter, tank, support, ranged)
↓
Chọn ải đã mở trên campaign map; xem đội địch và phần thưởng
↓
Tiêu thể lực → READY → FIGHTING (đánh tay hoặc bật Auto)
↓
Thắng/thua/hết giờ
↓
Nếu thắng: nhận vàng/EXP/vật phẩm theo rule, ghi first-clear và mở ải kế
↓
Tăng cấp / tiến hóa / star-up / rune / đội hình / triệu hồi / chuồng AFK
↓
Quay lại campaign, AI challenge hoặc PvP
```

### Core game

| Hạng mục | Hiện trạng xác minh |
|---|---|
| Thể loại | Thu thập linh thú + RPG chiến thuật theo lượt, có 3D battle presentation. |
| Mục tiêu ngắn hạn | Vượt ải, nhận thưởng, tăng sức mạnh đội. |
| Mục tiêu dài hạn | Mở rộng collection, nâng/evolve/star-up thú, mở habitat, hoàn tất 30 ải và cải thiện Elo PvP. Không thấy endgame PvE ngoài ải cuối được mô tả rõ. |
| Session | Một trận PvE/AI hoặc một trận PvP theo lượt; PvE có stamina. |
| Win/lose PvE | Hạ hết đội địch / đội người chơi bị hạ hết. Có giới hạn trận 9 phút và kết quả timeout trong UI game. |
| PvE composition | Team người chơi tối đa 4. Campaign data mỗi ải khai báo 3 enemy; số enemy ra trận theo tiến độ stage: đầu game 1–2, sau đó tối đa 3. Các enemy không có model bị lọc bỏ. |
| AI challenge | 5 thử thách AI, data khai báo 4 enemy mỗi challenge; một species (`leviathan_cannon`) thiếu model và bị lọc. Có normalize level/AI behavior. |
| PvP | Client hỗ trợ queue, lobby presence, thách đấu, custom room, turn submission, result/Elo. Contract thực tế/backend chưa kiểm chứng. |
| Team/PvP distinction | Custom room/challenge serialize team; nút xếp hạng ghi “một thú hàng trước” nhưng queue cũng serialize `team`. Cần chốt mode contract, không suy luận từ UI hoặc payload riêng lẻ. |
| Spectator/surrender/rematch | Không thấy spectator/surrender được nối vào player flow. Reset/trở sảnh có, nhưng rematch PvP riêng chưa xác minh. |
| Matchmaking/reconnect | Queue yêu cầu backend. Có thông báo disconnect và countdown grace; client không thể hiện tự reconnect socket khi `onclose`, dù type có trạng thái `RECONNECTING`. Server behavior chưa biết. |

### Flow màn đầu và vòng dài

```text
FIRST SESSION
Landing /anima-arena
↓
Starter claim/reveal + check-in/onboarding
↓
Campaign Ải 1 → trận đầu
↓
Thưởng → đổi đội/nâng cấp/triệu hồi
↓
Campaign tiếp tục hoặc vào AI/PvP
```

```text
CORE LOOP
Thu thập → xếp đội → chiến đấu → thưởng → nâng cấp/tiến hóa → chiến đấu tiếp
```

```text
LONG-TERM LOOP (một phần đã có, không phải toàn bộ đã xác minh)
Sưu tầm 122 loài → tối ưu đội/rune/formation → clear campaign/AI → chơi PvP/Elo
→ mở habitat/cosmetics → tiếp tục sưu tầm
```

Không thấy tutorial combat nhiều bước được kiểm chứng ngoài starter flow, Game Guideline modal và 3 “way quests” (đội hình/clear/summon).

## 4. Creature / pet system

### Inventory

| Feature | Trạng thái | Evidence / ghi chú |
|---|---|---|
| Species/catalog | Implemented | **122 species**, test release validation kiểm tra unique IDs và catalog. |
| Group | Implemented | 5 group theo type: beast, ancient, mythic, arcane, aberrant. |
| Element | Implemented | 9 element chính trong catalog. |
| Role | Implemented | 6 role dùng trong catalog: tank, fighter, assassin, ranged, support, controller. |
| Rarity | Implemented | 5 rarity; test hiện tại kiểm tra phân bố Common 58, Rare 32, Epic 18, Legendary 9, Mythic 5. |
| Stats | Implemented | HP/ATK/DEF/SPD/crit rate/crit damage; scale theo level/star/bond/variant/rune ở các adapter combat. |
| Skill/passive | Implemented | **366 skill records** (3/species), 122 passive traits; effect, targeting, energy cost và status types trong type/domain. |
| Level/XP | Implemented | Có XP curve, level-up, cap 65 và test level-cap. |
| Evolution | Implemented | Tiến hóa theo species line/level, tốn vàng + soul shard; không phải mọi species bắt buộc có `evolvesTo`. |
| Star-up | Implemented | 1–5 sao, tiêu shards. |
| Bond/training/feeding | Implemented | Bond, train bằng vàng/EXP, feed food bait; pet interaction có cooldown. |
| Variant | Implemented | normal, shiny, ancient, corrupted, celestial. |
| Rune/equipment | Partial | 4 rune (fury/swift/vitality/vampire), forge/equip. Không thấy hệ equipment/gear tổng quát. |
| Ownership/collection | Implemented | Guest/local roster, search/filter/detail UI, gacha/duplicate-to-shards/shard shop. |
| Unlock | Partial | Species có thể xuất hiện từ gacha/shard shop/starter; không thấy một generic achievement/unlock track cho toàn bộ loài. |
| Habitat | Implemented | 6 biome/habitat (forest, volcano, ocean, thunder, aurora, celestial), unlock/upgrade/AFK reward. |
| Breeding | Missing | Không tìm thấy code/schema/route. |
| Death/revive | Partial | Combat death/faint; một số passive có fatal revive. Không có pet permadeath; không thấy revive flow ngoài combat. |
| Traits | Implemented | Passive trait theo species, team synergy/faction traits. |
| Item/consumable inventory | Partial | Food bait, runes, shards, resource items/cosmetics; không thấy generic battle consumable/equipment inventory. |

### Model/art coverage

- Catalog có **122 species**, nhưng chỉ **97 species** có URL mapping tới species model; 25 không có mapping cụ thể.
- 16 enemy entries trong campaign thuộc species không có mapping và bị lọc trước khi vào combat. Ải bị ảnh hưởng: 7, 8, 11, 13, 15, 16, 19, 20, 21, 27, 28. Do đó số enemy thực tế có thể thấp hơn data.
- AI challenge cũng có 1 enemy không mapping: `leviathan_cannon`.
- Một số species dùng chung một model cho nhiều species/evolution; có silhouette/procedural fallback ở một số presentation. “Không có species GLB riêng” không đồng nghĩa chắc chắn UI hoàn toàn trống, nhưng combat filter loại species khỏi match.
- Gacha pool có model eligibility; thiếu mapping giới hạn content có thể summon/đưa vào đội.

## 5. Combat system và strategic depth

### Combat mechanics

| Cơ chế | Hiện trạng |
|---|---|
| Combat timing | Turn-based. PvE mỗi unit hành động theo speed; đội hoàn tất lượt rồi chuyển sang đội còn lại. PvP trao đổi action qua realtime WebSocket nhưng game rules vẫn theo lượt. |
| Team/formation | Tối đa 4 thú trong 8 slot; 4 slot hàng trước + 4 hàng sau. Team/formation có drag/place/reorder/auto-arrange UI. |
| Enemy target | Có target selection và role/taunt-aware targeting. |
| Kỹ năng/resource | Skill energy 0–3; skill cơ bản sinh energy, skill đặc biệt/ultimate tiêu energy. Không thấy mana bar riêng. |
| Damage | Damage engine có elemental multiplier, defense mitigation, crit, heal/barrier/lifesteal, execute/one-shot-save và log. |
| Status | burn, freeze, stun, barrier, defense break, attack up, lifesteal, cleanse, taunt, mark, counter. |
| Passives/team | Passive start/turn/post-attack/kill/revive; synergy theo group/element tăng thuộc tính/năng lượng/barrier. |
| Boss | Boss/elite có rune theo role; boss rage phase và AoE charge. |
| AI | Auto player action chọn skill hữu ích; opponent bot chọn action qua `combatActionAI`. |
| Match phase | `ready` → `fighting` → `finished`; hiển thị stage card, turn order, skill bar, arena, kết quả/reward. |
| Feedback | 3D attack/impact/support VFX, floating text, combat log, audio. |
| Timeout | PvE max 9 phút. PvP 15-second turn countdown hiển thị client-side; cách backend xử lý timeout chưa xác minh. |

### Các lớp chiến thuật đã hiện diện

1. **Chọn skill** theo power/energy.
2. **Targeting** và target restrictions/taunt.
3. **Quản lý energy/cooldown-like resource** (energy là resource chính; cooldown không phải hệ trọng tâm).
4. **Element matchup** và damage multiplier.
5. **Formation/positioning** (front/back, 8 slot).
6. **Team composition/synergy** theo role/group/element.
7. **Status, barrier, heal, counter, revive passive**, boss phase.
8. **Build optimization** qua level/star/evolution/rune/shiny/bond.

**Chưa có bằng chứng đầy đủ:** ban/pick/draft PvP, counter-pick phase, tactical movement trong trận, người chơi điều khiển aim/action realtime hoặc PvP 4v4 production. “Combat depth” khá phong phú về data, nhưng quyết định chiến thuật bị giảm nếu Auto mặc định bật và người chơi chỉ để trận tự chạy.

### Gameplay gaps xác minh được

- Campaign composition được viết tĩnh, không có `generateStageEnemies`; `stageEncounter` chỉ chọn số lượng/slot từ team đã khai báo. Rerun chủ yếu lặp đội, ngoài biến thể shiny ngẫu nhiên.
- Campaign không phải mọi ải đều 4v4; đối thủ có 1–3 modelled units, và unit thiếu model còn bị loại.
- `Arena3v3Stage` và một số comment còn gọi 3v3/6 slot trong khi domain hiện là 4 thú/8 slot. Đây là lệch naming/comment cần dọn sau khi chốt rule, không tự đổi cơ chế theo tên.
- Auto state lưu localStorage và không thấy chuyển về `false` khi kết thúc trận; khi người chơi bật Auto, Auto có thể tiếp tục ở trận kế tiếp.

## 6. Game modes

| Mode | Purpose/entry | Rules/reward | Status |
|---|---|---|---|
| PvE Campaign | Tab Bản đồ → chọn ải → `/anima-arena/combat?stage=N` | 30 stage tĩnh, 4 theme (forest/ocean/volcano/void), 8 region; sequential unlock, stamina, first-clear/replay rewards. | Implemented; encounter models/composition partial. |
| AI Challenge | Tab PvP → “Đấu theo đội” → mở AI challenge | 5 scripted teams, normalize level, challenge reward; dùng cùng turn combat engine. | Implemented; một enemy thiếu model. |
| PvP ranked queue | Tab PvP → “Xếp hạng · một thú hàng trước” | Gửi `QUEUE_JOIN` qua WebSocket; có Elo tier. Team payload cũng được gửi, nên mode contract chưa rõ. | Partial / backend unknown. |
| PvP direct challenge | Player ID/online peer → invitation | Challenge payload hỗ trợ lead pet và team. | Partial; cần xác minh live backend. |
| PvP custom room | Tạo/nhập room code/invite | 2 người; team arrays trong room data. | Partial; offline local fallback có lệch 4v4. |
| Practice | PvpDuelArena standalone practice fallback | Moss Golem dummy với damage/turn state hardcoded; không phải full combat rules. UI hiện tại chuyển “Đấu theo đội” sang AI challenges nếu callback được nối. | Placeholder/demo. |
| Slither Arena | `/anima-arena/slither` | Canvas game riêng có lobby/career/multiplayer và tests. | Implemented như mode phụ, không phải creature team combat. |
| World Boss Raid | Component `WorldBossRaid.tsx` tồn tại | Không tìm thấy import/use trong game flow. | Component candidate; chưa xác nhận là mode playable. |
| Ranked seasons/tournament/spectator/co-op PvE | Không tìm thấy flow đầy đủ. |  | Missing / UNKNOWN theo backend. |

## 7. Progression và economy

### Progression

- Creature: level (cap 65), XP, evolution, stars 1–5, bond, shiny/variant và rune.
- Campaign: 30 stages sequential; 14 normal, 10 elite, 5 boss, 1 final.
- Daily: 7-day check-in; daily replay gem cap 60; 3 way-quests onboarding-style.
- Habitat: 6 biome, unlock và upgrade Lv.1–5, AFK max 8 giờ.
- Collection/gacha: summon 1x/10x, pity, duplicate shard, shard shop (30 species trong catalog).
- PvP: Elo profile/rank tiers có local cache, đồng bộ server profile khi có event.
- Không thấy player level, achievements, weekly quests, battle pass hoặc ranked season implementation đầy đủ.

### Economy table

| Currency/resource | Nguồn | Sink / mục đích | Đánh giá |
|---|---|---|---|
| Gold | Campaign, replay gold, AFK habitat, daily reward | Train, evolve, rune forge, habitat unlock/upgrade | Logic có, cân bằng thực tế `NEEDS DATA`. |
| Gems | First-clear, daily replay (capped), daily check-in | Beast/cosmetic gacha, habitat, stamina pack | Không có revenue/purchase backend trong frontend game flow đã xác minh. |
| Soul shards | Higher-tier first-clear, gacha duplicates, daily check-in | Evolve, star-up, forge rune, shard shop | Có cost logic; balancing chưa đo. |
| Food bait | AFK, battle/check-in | Feed bond | Có. |
| Stamina | Regen 1 điểm/3 phút, cap 10, check-in | PvE/AI match; 80 gems đổi 3 stamina | Clock/progress nằm phía client; cần server validation nếu cạnh tranh/economy thật. |
| Rune stock | Starter stock/forge | Equip theo chỉ số | 4 rune types. |
| Arena/pedestal/habitat cosmetics | Cosmetic gacha/duplicate conversion | Cosmetic collection/equip | 6 arena skins, 8 pedestals, 6 habitat entries. |

Thông số tham chiếu đã thấy: campaign cost normal/elite/boss/final = 1/2/3/3 stamina; first-clear gems theo kind = 5/15/30/60; replay gold = 25% listed gold, capped 250; replay gems daily capped 60; 1x/10x beast gacha = 100/900 gems; pity target 90 với 10% Mythic/90% Legendary ở roll pity; rune forge = 480 gold + 6 shards.

**Kết luận balance:** Không có analytics server, playtime/cohort, nguồn-sink thực tế hoặc economy simulation trong source audit. Không kết luận grind/inflation là đã xảy ra; trạng thái là **NEEDS DATA**.

## 8. UI/UX audit

### Routes thực tế

Router hiện đăng ký: `/anima-arena`, `/anima-arena/combat`, `/anima-arena/sanctuary`, `/anima-arena/beasts`, `/anima-arena/pvp`, `/anima-arena/gacha`, `/anima-arena/slither`, `/arena` alias. Các tab chính đi qua route. Không thấy route `/anima-arena/campaign`, `/collection`, `/team` hoặc `/summon` dù baseline cũ mô tả các path đó; route chưa đăng ký sẽ vào not-found.

### Screen inventory

| Screen | Purpose / entry / actions | Async/data state | UX finding |
|---|---|---|---|
| Campaign map (`/anima-arena`) | Chọn node/ải, xem objective/enemy/reward, vào combat, sửa đội | Local campaign progress/resources | Map 2D nhiều node và scroll/pan; browser snapshot cho thấy 30 node. Desktop có map/detail panel, mobile 320px chưa kiểm chứng. |
| Combat (`/anima-arena/combat`) | Chọn skill/target, Auto/speed, bắt đầu, replay/next/map | Local combat + resources | READY/FIGHTING/FINISHED có; team size và missing model có thể làm thực tế lệch preview. Auto được nhớ qua localStorage. |
| Sanctuary (`/sanctuary`) | Habitats, unlock/upgrade, AFK collect, feed/pet, mở roster/campaign/summon | LocalStorage | Có economy feedback; chi tiết loading/error phụ thuộc local, API error không áp dụng cho phần local. |
| Beast roster/detail (`/beasts`) | Tìm/lọc thú, xem detail, đội hình/nâng cấp/evolve/rune | Catalog/local state | Catalog lớn; thiếu species model coverage. Không thấy collection test E2E. |
| Summon/gacha (`/gacha`) | Quay 1x/10x, pity/odds, shard shop/cosmetic | Local resources + random roll client-side | Odds/pity code và domain tests có; kết quả không server-authoritative trong source. |
| PvP lobby (`/pvp`) | Elo/profile/name, queue, rooms, invites, formation, AI challenge | WebSocket + localStorage/BroadcastChannel | UI có connection status/empty list/retry; “Đấu theo đội” thực tế mở AI challenge, nhãn ranked ghi single pet nhưng payload team; dễ gây hiểu nhầm. |
| Slither (`/slither`) | Lobby/canvas/career mode riêng | Local state/API multiplayer | Có 2 E2E tests cho route/canvas, không đại diện cho Beast Arena combat. |
| Starter/check-in dialogs | Claim/reveal starters, daily check-in, guide, migration compensation | Local state/account signal | Có feedback; lần đầu có flow nhiều dialog. |
| Account controls | Login/registration, save sync/conflict resolution | Account API | Cloud save revisions/conflict dialog có frontend; API server chưa có trong repo. |

### Runtime spot check

Trong browser local trên desktop, `/anima-arena` render map và các 30 node; PvP lobby render formation 4/4 và hiển thị trạng thái “PvP đã kết nối”, 0 player online. Browser console ghi nhận các resource response `401`; snapshot không cung cấp URL cụ thể nên không quy kết endpoint/nguyên nhân. Đây là quan sát spot-check, không phải kết quả kiểm thử end-to-end PvP.

### UX/a11y

- Có tên accessible cho nhiều button/tab/formation slots và các trạng thái role/status trong UI.
- Có loading fallback lazy component; PvP có error/empty/retry messaging; combat có result/reward.
- Có `prefers-reduced-motion` handling trong shell và WebGL loss handling.
- Không tìm thấy axe/a11y test dành riêng cho Anima Arena; chưa kiểm tra keyboard flow, screen reader và 320px viewport.
- Product wording cần chuẩn hóa 3v3/4v4, “Đấu theo đội”/AI, ranked single-pet/team, số địch map-preview vs số spawn.

## 9. Art, visual, audio

### Art/visual

- Game dùng dark fantasy/elemental UI, React/MUI và nhiều custom layout; campaign map hiện hành là 2D. `CampaignMap3DCanvas.tsx` có implementation nhưng không được import vào route flow đã truy vết.
- Combat là 3D Three.js/WebGL arena, với per-theme arena, creature model rigs, VFX/target effects, floating combat feedback và resource disposal/context-loss helpers.
- 65 file 3D creature model (`42 GLB + 23 glTF`) trong assets; nhiều species reuse cùng model. 25/122 catalog species chưa được model URL map.
- `WorldBossRaid.tsx` và `BeastCombatStage.tsx` tồn tại nhưng không thấy được nối vào active route flow; xử lý như candidate cần trace, không tự xóa.
- Visual consistency/readability có data test về color distinction, catalog silhouettes và rig; chất lượng thẩm mỹ từng asset cần human review riêng.
- Không phải game pixel-art trong implementation hiện tại; pixel-art rules không áp dụng cho phần này.

### Audio

- [combatAudio.ts](../src/features/anima-arena/services/combatAudio.ts) tạo SFX theo element, battle BGM procedural (124 BPM), victory/defeat/impact/shield/revive bằng Web Audio; settings volume/mute lưu localStorage.
- Không cần tải audio asset ngoài cho combat BGM/SFX theo module.
- Có `combat-audio.test.ts`; không có bằng chứng về ambient/world music hoặc đánh giá mix/thiết bị thật.

## 10. Technical architecture và multiplayer stability

### Data/API/persistence

- Gameplay state/economy/team/catalog mostly nằm trong services TypeScript + localStorage; có in-memory fallback khi storage không dùng được.
- Account cloud sync dùng API `/accounts/save` (fallback legacy `/anima/accounts/save` chỉ khi 404), revision/base_revision và conflict flow; có login/register profile flows trong `animaCloudSync`.
- API client base URL dùng `/api` hoặc `VITE_API_URL`; development proxy và nginx deployment wiring có.
- `api.ts` trong feature còn legacy `/battle-pets/*` APIs/fallback creatures; active game shell hiện khởi tạo roster từ `beastInventoryService` local và gọi starter claim API best-effort.
- Không có database migration/schema/API server để xác minh contract, trust boundary, rate limits hoặc authoritative progression.

### Multiplayer/PvP

- Client xin realtime ticket `/battle-pets/realtime/ticket`, mở WebSocket, gửi `PRESENCE_UPDATE`, `QUEUE_JOIN`, `ROOM_*`, `CHALLENGE_*`, `ACTION_SUBMIT`; match/turn/result được nhận từ protocol event.
- Source comment nói backend matchmaker/server authoritative; action gửi lên server, server resolves turn. Đây là client contract/comment, **không chứng minh server implementation**.
- Client vẫn có local lobby stores + BroadcastChannel multi-tab fallback. Room fallback tạo `MATCH_FOUND` với lead pet; code chưa mang đủ team hai phía vào event đó, trong khi local player team vẫn có thể chứa nhiều thú. Đây là đường local fallback không tương đương full 4v4.
- WebSocket `onclose` đặt DISCONNECTED; không thấy client auto reconnect/restore active match. `ConnectionStatus` có `RECONNECTING` nhưng không thấy set trong hook. Disconnect grace có giá trị state ban đầu 60 giây và event handler đặt 30 giây — cần đồng bộ contract.
- Queue UI/mode name và queue payload chưa nói cùng một điều; cần backend contract + product decision trước khi chấm production PvP.
- Presence TTL 45 giây, room TTL 15 phút; lobby local storage không phải directory cross-device.

### Performance/build/quality risks

- 3D scene có WebGL cleanup/cache/context-loss helpers, nhưng chưa có runtime profiling/device matrix hoặc load benchmark trong audit này.
- Component size lớn: `AnimaArenaPage.tsx` ~1,146 dòng, `BeastArenaGame.tsx` ~2,384, `BeastSanctuary.tsx` ~2,534, `SlitherArena.tsx` ~2,910, `RealtimePvpPanel.tsx` ~977. Đây là risk maintainability/testability, chưa phải bằng chứng runtime chậm.
- `rg` không tìm thấy TODO/FIXME/HACK/XXX trong `src/features/anima-arena`; vẫn có code fallback/placeholder cụ thể được liệt kê ở trên.
- `clearEloStore()` hiện gọi `localStorage.clear()` qua storage adapter thay vì chỉ xóa Elo key; không tìm thấy caller production hiện hành. Xem như low-priority hazardous helper, kiểm thử và sửa trước khi tái sử dụng.

## 11. Test coverage

### Có test

- Domain combat/damage/turn/passive/AI.
- Catalog validity, evolution, model mapping, rarity, gacha rates.
- Economy/stamina, level cap/reset, team slots, silhouettes/visual progression.
- Guest auth, cloud sync/save slots.
- PvP Elo/lobby/WebSocket URL.
- Audio, 3D cleanup/rig/static movement.
- Slither collision/nickname/multiplayer.
- Playwright `anima-arena.spec.ts`: 2 tests cho Slither entry/lobby/canvas; Game Hub có route-launch test.

### Chưa có bằng chứng test

- UI/component test cho campaign, sanctuary, roster, gacha, battle, PvP lobby.
- E2E PvE battle từ start → victory → payout → unlock/replay.
- End-to-end ranked/team PvP với backend thật, queue/action/result/reconnect/timeout.
- Cross-device save merge/conflict thực với backend.
- Mobile 320px/accessibility/axe coverage.
- Stress/performance và WebGL context loss thực trên thiết bị mục tiêu.

**Validation đã chạy cho audit:** `npm test -- src/features/anima-arena` → **32 test files passed, 212 tests passed**. Không chạy full test suite/build vì không có code change và không cần cho deliverable audit này.

## 12. Content inventory

| Nội dung | Số lượng / trạng thái |
|---|---|
| Species | 122 |
| Skills | 366 (3 mỗi species trong catalog hiện tại) |
| Passive traits | 122 |
| Groups / elements / roles / rarities / variants | 5 / 9 / 6 / 5 / 5 |
| Campaign stage | 30 |
| Campaign kind | 14 normal, 10 elite, 5 boss, 1 final |
| Campaign theme / region | 4 themes, 8 regions |
| Enemy composition | Mỗi stage data có 3 units; `stageEncounter` chọn 1–3 tùy tiến trình, filter model làm mất thêm 16 entries tại 11 stage. |
| AI challenge | 5 challenge, 20 enemy unit khai báo; một enemy species không có model mapping. |
| Habitat | 6 |
| Rune | 4 |
| Arena skin / pedestal / habitat cosmetic entries | 6 / 8 / 6 |
| Shard shop | 30 species |
| Creature 3D file | 65 (`42 .glb`, `23 .gltf`); không đồng nghĩa 65 model độc lập/không trùng. |
| PvP screens/modes | UI queue, lobby, custom room, direct challenge; server operation chưa xác minh. |
| Generic quest/achievement/weekly/battle pass | Không tìm thấy implementation đầy đủ. |
| Audio assets | 0 external files theo combat audio module; âm thanh tạo procedural. |

## 13. Feature matrix

| System | Exists | Completeness / quality | Priority | Evidence-based status |
|---|---:|---:|---:|---|
| Creature catalog | Yes | Partial / 7 | P2 | 122 species + skills/passives; 25 thiếu model map. |
| Combat PvE | Yes | Partial / 7 | P0 | Turn engine/reward/state có; nhiều enemy bị filter, rule cần thống nhất. |
| Team building | Yes | Mostly implemented / 8 | P1 | 4/8 slot board, 4 team max, auto-arrange; naming comments cũ. |
| PvP | Partial | Partial / 4 | P0 | WebSocket client/queue/rooms/Elo; backend absent, modes unclear, no E2E. |
| PvE campaign | Yes | Partial / 7 | P1 | 30 stages static, sequential unlock, missing models. |
| AI challenges | Yes | Partial / 6 | P1 | 5 challenge, fixed teams, one model gap. |
| Progression | Yes | Partial / 7 | P2 | Level/evolution/star/bond/runes/habitat/check-in. |
| Economy | Yes | Partial / 5 | P0 | Costs/rewards local code; balance & server authority chưa chứng minh. |
| UI/UX | Yes | Partial / 7 | P2 | Các tab chính có; route docs/labels/mobile/a11y còn gap. |
| Art | Yes | Partial / 6 | P2 | 3D arena + 65 model files, mapping incomplete/reused. |
| Audio | Yes | Implemented / 7 | P3 | Procedural BGM/SFX và settings/tests; chưa có device mix review. |
| Multiplayer stability | Partial | Unknown / 3 | P0 | Client protocol only; reconnect/server-side behavior thiếu bằng chứng. |
| Slither side mode | Yes | Partial / 6 | P3 | Canvas/lobby/career/tests; tách khỏi creature core. |
| Backend/database | Not in repo | UNKNOWN | P0 | Không có source/schema để verify. |
| Tests | Yes | Partial / 6 | P0 | 212 domain tests pass; thiếu PvE/PvP critical-path E2E. |

## 14. Problems & severity

`CRITICAL` không được gán cho issue đã xác minh trong lần audit này. Severity dưới đây tính theo tác động với core gameplay/release; `UNKNOWN` không được trình bày thành bug đã chứng minh.

| ID | Type | Severity | Evidence | Impact |
|---|---|---|---|---|
| P001 | Gameplay/content bug | HIGH | 25 species thiếu model mapping; 16 campaign enemy entries (11 stage) và 1 AI enemy bị lọc trước combat. | Trận không khớp authored preview/roster; boss/team composition và difficulty thay đổi ngoài ý muốn. |
| P002 | Release/architecture unknown | HIGH | Backend/WebSocket server/database không có trong repository; client chỉ cho thấy protocol/API call. | Không thể xác nhận account persistence, server authority, PvP result settlement, anti-tamper, timeout/reconnect. |
| P003 | Data-loss risk | HIGH | Clean-slate epoch mismatch xóa tất cả localStorage keys có prefix `anima_`, `devnexus_`, `slither_` và `sessionStorage`. | Đổi epoch có thể xóa local save/session; cần backup/migration/consent/rollback strategy. Hiện tại có vẻ là migration chủ ý, không tự coi là bug khi epoch không đổi. |
| P004 | Product/gameplay mismatch | HIGH | Team người chơi max 4; campaign mỗi stage khai báo 3 và stageEncounter spawn 1–3; không phải 4v4 đều đặn. | Kỳ vọng “4v4” không khớp toàn campaign; cần chốt liệu đây là difficulty ramp hay data thiếu. |
| P005 | Multiplayer fallback bug | MEDIUM | Local room `MATCH_FOUND` dùng lead pet; active player team có thể nhiều thú, opponent fallback thành một pet. | Local/BroadcastChannel room không phản ánh cùng rules với 4v4 team match. |
| P006 | Realtime reliability | MEDIUM | Client `onclose` không auto reconnect; disconnect grace có 60/30 giây khác nhau. | Người chơi có thể mất match/session khi mạng chập chờn; deadline/result handling còn phụ thuộc backend. |
| P007 | Data/economy integrity risk | MEDIUM | Gacha, stamina, upgrade/reward và một phần Elo xử lý/cached client-side; backend code không có để chứng minh validation. | Nếu server không authoritative, client save manipulation có thể ảnh hưởng economy/competition. Điều kiện server chưa xác minh. |
| P008 | UX/contract mismatch | MEDIUM | “Đấu theo đội” mở AI challenges; ranked label nói một thú hàng trước nhưng queue request chứa team. | Người chơi/agent không biết mode thật sự là 1v1 hay team; test/back-end contract dễ lệch. |
| P009 | UX/documentation defect | MEDIUM | Baseline mô tả `/campaign`, `/team`, `/collection`, `/summon` nhưng router thực có `/anima-arena`, `/beasts`, `/gacha`, không có các path kia. | Agent hoặc QA đi theo docs sẽ kiểm tra nhầm direct URLs; direct path có thể 404. |
| P010 | Gameplay UX | MEDIUM | Auto mặc định true và lưu qua localStorage; không thấy auto-off khi match kết thúc. | Có thể làm trận kế tiếp tiếp tục tự đánh ngoài ý muốn; cần product decision nếu đây là hành vi mong muốn. |
| P011 | Maintainability | MEDIUM | Combat/collection/sanctuary/PvP components rất lớn; `Arena3v3Stage`/comment 3v3 và 6-slot còn lại với domain 4v4/8-slot. | Tăng rủi ro regressions, khó test/định vị logic và làm roadmap chậm. |
| P012 | Test coverage gap | MEDIUM | Không thấy E2E cho campaign victory/reward hoặc backend PvP/save; 2 Anima Playwright tests tập trung Slither. | Domain tests chưa đủ chứng minh game flow/multiplayer thực chạy. |
| P013 | Runtime investigation | LOW / NEED VERIFICATION | Local browser audit có resource `401` console errors; endpoint URL không có trong snapshot. | Có thể là API/auth environment issue; cần lấy request URL/status trước khi kết luận. |
| P014 | Hazardous helper | LOW | `clearEloStore()` gọi `localStorage.clear()`; không tìm thấy caller production. | Nếu được gọi, có thể xóa save/auth keys ngoài Elo. |

## 15. Current state score

**Rubric:** 0 = không có; 1–3 = skeleton/demo; 4–6 = một phần chạy được nhưng thiếu release evidence; 7–8 = hệ thống rộng, còn gap có giới hạn; 9–10 = ổn định/production-backed với coverage và runtime evidence đầy đủ.

| Category | Score | Evidence |
|---|---:|---|
| Core gameplay | 7/10 | Campaign loop, turn engine, reward, upgrade loop có; product rules/enemy parity chưa chốt. |
| Combat | 7/10 | Damage/status/passive/AI/3D feedback; 4v4 experience lệch ở campaign và model filtering. |
| Creature system | 7/10 | 122 species, 366 skills, progression/evolution/runes; 25 missing species model map. |
| Team building | 8/10 | 4 thú, 8 formation slots, role/element synergy và tactical board. |
| PvP | 4/10 | Client UI/protocol/Elo/rooms; no backend source or production PvP tests. |
| PvE | 7/10 | 30 authored stages + 5 AI challenge; static repeat, incomplete models. |
| Progression | 7/10 | Level/star/evolve/bond/habitats/daily; mostly client persisted. |
| Economy | 5/10 | Comprehensive rules, nhưng không có balance data/server authority verified. |
| UI/UX | 7/10 | Shell/screens/feedback responsive breakpoints; mode copy/routes/mobile/a11y gaps. |
| Art | 6/10 | 3D stage, VFX, map, many models; reuse/coverage gap, not visually benchmarked. |
| Audio | 7/10 | Procedural music/SFX, persisted controls, tests; no device/audio QA. |
| Multiplayer | 3/10 | WebSocket client only and local fallback; reconnect/backend/latency unverified. |
| Performance | 6/10 | WebGL disposal/cache/context-loss helpers; no profiling/load evidence. |
| Architecture | 5/10 | Domain services + lazy routes, but large components, local-first logic, no backend source. |
| Testing | 6/10 | 212 domain tests pass; critical path/E2E integration coverage thin. |
| Overall polish | 6/10 | Playable-looking rich feature set; release readiness limited by content parity, data authority, PvP proof. |

## 16. Core game identity

**One sentence:** Đấu Trường Thú (Anima Arena) là game sưu tầm và phát triển linh thú, xây đội hình tối đa 4 thú để chiến đấu chiến thuật theo lượt trong campaign/AI và các trận PvP.

**Core fantasy:** Nuôi và tiến hóa một bộ sưu tập linh thú 3D theo nguyên tố/role, tạo formation có synergy và đưa đội đi qua các vùng chiến dịch.

**Core loop:** Collect → build team → turn-based battle → earn resources/XP → evolve/upgrade → battle again.

**Main player motivation shown in source:** Hoàn thành 30 ải, tăng collection và đội hình, unlock habitat/summons, cải thiện Elo.

**Main differentiator actually present:** Kết hợp 4-unit tactical formation + elemental/passive/status combat với campaign map, habitat economy và 3D arena.

**Identity caveat:** “PvP là 4v4 hay xếp hạng một thú”, campaign “4v4” là format cứng hay difficulty ramp, và Slither có nằm trong cùng brand/sản phẩm không — cần quyết định product owner. Không suy diễn thêm breeding, MMO hay action combat.

## 17. Competitor/category gap analysis

Đối chiếu ở mức product pattern, không đề xuất copy nội dung/IP:

| Reference | Thông tin kiểm chứng từ trang chính thức | So sánh có giới hạn |
|---|---|---|
| [Dragon City – The Game](https://www.dragoncitygame.com/en/the-game) | Trang chính thức mô tả build city/islands, feed/grow/evolve, collection, league/daily quests/arenas. | Overlap ở collection/growth/habitat. Anima có tactical 4-unit formation/turn combat; hiện chưa có city/habitat production depth tương đương được chứng minh. |
| [Monster Legends](https://www.monsterlegendsgame.com/) | Trang chính thức tại thời điểm audit trình bày monster collection và các rotating passes/limited offers trong webstore. | Tham khảo LiveOps/cadence ở mức economy/ops; Anima chưa có battle pass/monetization source. Không khuyến nghị thêm monetization trước khi economy/backend authority rõ. |
| [Summoners War: Sky Arena](https://summonerswar.com/en/skyarena) | Trang chính thức nhấn mạnh monster compositions/strategy và World Arena Championship. | Gần hơn về roster/composition PvP strategic depth. Anima đã có role/element/passive/formation nhưng chưa chứng minh PvP production/competitive integrity. |

**Anima hiện làm tốt:** Một câu identity gắn collection và team tactics; code đã có đường đi từ collect tới campaign; có catalog/domain tests đáng kể; 3D arena, procedural audio và feature-rich lobby.

**Khoảng cách lớn nhất so với sản phẩm đã vận hành lâu năm:** live-service/backend evidence, ổn định queue/reconnect, nội dung combat nhất quán, model coverage, event analytics và PvP validation. Những đối chiếu này không phải market share/rating claim; website chính thức được xem ngày 2026-11-11.

## 18. Improvement priorities / roadmap

### PHASE 0 — Product/API contract và bảo vệ save

**Goal:** Chốt định nghĩa game/mode và xác minh backend contract trước các thay đổi lớn.

**Why:** PvP/team rules và server persistence không thể xác minh từ frontend; clean-slate migration có rủi ro xóa save.

**Problems addressed:** P002, P003, P007, P008, P009, P013.

**Systems affected:** API/auth/save, router/docs, matchmaking contract, migrations.

**Features/work:**
1. Lấy/đối chiếu backend route/schema/WebSocket event contract; ghi rõ backend repo/env/build nào đang phục vụ.
2. Quyết định: PvP ranked 1 thú hay 4v4; custom room 4v4? Campaign enemy count là 1–4 difficulty ramp hay luôn 4v4?
3. Đưa clean-slate behavior qua backup/migration/consent strategy; không xóa dữ liệu người chơi âm thầm.
4. Chụp lại direct routes thực và đồng bộ UI baseline sau khi xác nhận sản phẩm.

**Expected player experience:** Không mất save bất ngờ; UI, docs, backend đều dùng cùng một định nghĩa mode.

**Technical work:** Contract inventory, save migration safeguards, error/request ID observability; không tự phát minh endpoint.

**UI/UX work:** Wording mode/route được làm rõ sau product decision.

**Dependencies:** Product owner và backend source/API test environment.

**Risks:** Không có quyền backend/source hoặc contract thì phase bị blocked; không thể khẳng định production-ready.

**Acceptance criteria:** Được phê duyệt bằng tài liệu mode matrix; xác định owner/endpoint/schema của cloud save và WebSocket; migration dry-run bảo toàn save; route list test khớp router.

**Validation:** API contract tests/integration tests với backend; migration fixtures guest/account; direct-route smoke.

**Estimated complexity:** Medium.

### PHASE 1 — Combat rules và encounter/content parity

**Goal:** Bảo đảm mọi encounter hiển thị khớp combat thực tế và rules 4-unit được thực thi nhất quán.

**Why:** 16 campaign enemy entries và một AI enemy đang bị model filter; campaign spawns 1–3 đối thủ, chưa rõ có đúng design.

**Problems addressed:** P001, P004, P010, P011.

**Systems affected:** Campaign data, combat init, model catalog, formation, combat UI.

**Features/work:**
1. Sau product decision, định nghĩa enemy count/spawn rules bằng data/test, không để comment/naming tự quyết định.
2. Với từng species không model: thêm asset/model theo pipeline có license, hoặc thay species trong encounter bằng species modelled được phê duyệt; không để filter âm thầm giảm đội.
3. Đồng bộ stage preview với `stageEncounter` và actual spawn.
4. Chốt Auto lifecycle (giữ qua trận hay tắt khi kết thúc) và kiểm thử hành vi.
5. Đổi tên/đồng bộ `Arena3v3Stage` và stale slot comments sau khi rule ổn định.

**Expected player experience:** Người chơi thấy đúng số/thú đã chọn trước khi vào trận; không có encounter “mất quái”.

**Technical work:** Declarative encounter validation, combat-init assertions, deterministic tests.

**UI/UX work:** Formation/enemy counts and mode labels consistent.

**Gameplay work:** Core turn order, targeting, status, win/lose, reward transitions preserved.

**Content work:** Model coverage for campaign/AI species.

**Dependencies:** Phase 0 decision; assets only if licensed/approved.

**Risks:** Thay team size ảnh hưởng difficulty/rewards và save-era balance.

**Acceptance criteria:** Không còn campaign/AI data unit bị drop silently; stage preview count = spawned count; test xác nhận được chosen 1vN/4v4 rule; 4-member cap, formation positions, Auto behavior có regression tests.

**Validation:** `npm test -- src/features/anima-arena`; deterministic combat/campaign tests; browser combat smoke từng loại stage.

**Estimated complexity:** High.

### PHASE 2 — Progression, economy và account save reliability

**Goal:** Chặn progress/economy/save inconsistency trước khi mở rộng nội dung.

**Why:** Rewards, gacha, stamina và nâng cấp nằm client-side; backend implementation chưa được audit.

**Problems addressed:** P002, P003, P007, P014.

**Systems affected:** `beastInventoryService`, `beastEconomy`, gacha/shard shop, `animaCloudSync`, auth/API.

**Features/work:**
1. Trace owner của mỗi nguồn/sink và quyết định state nào server-authoritative.
2. Kiểm tra cloud conflict/slot migration/season reset trên backend thật; giữ backward compatibility với local saves.
3. Thêm test cho economy invariants, duplicate claims, timezone/day boundary, invalid/stale snapshot.
4. Thu hẹp storage-clear helper để chỉ xóa key được chỉ định; loại bỏ silent success-shaped fallback hoặc hiển thị trạng thái offline rõ ràng.
5. Instrument nguồn/sink đủ để balance bằng dữ liệu, không chỉnh cost tùy cảm tính.

**Expected player experience:** Save không mất/nhân đôi; offline fallback không bị hiểu nhầm là đã sync; reward nhất quán giữa thiết bị.

**Technical work:** API adapters/contracts, optimistic revision conflict handling, migration and telemetry.

**UI/UX work:** Sync/conflict/offline/error states rõ ràng.

**Gameplay work:** Không đổi reward/cost nếu chưa có evidence balance.

**Dependencies:** Phase 0 backend/API contract; song song với Phase 1 chỉ được làm test/analysis không đổi combat rules.

**Risks:** Legacy saves, guest-to-account merge, season reset.

**Acceptance criteria:** Không có mất/nhân đôi save qua login/conflict/migration fixtures; backend reject invalid economic mutations; mọi fallback được đánh dấu trạng thái offline.

**Validation:** Focused service tests + backend integration tests; guest/account cross-device test; migration dry-run và retry/failure tests.

**Estimated complexity:** Very High nếu cần thay đổi backend; nếu frontend-only thì Medium và phải nêu giới hạn.

### PHASE 3 — PvP production readiness

**Goal:** Làm PvP team/ranked có contract rõ, reconnect/timeout/result tin cậy và kiểm thử với server.

**Why:** Client có WebSocket flow nhưng không có server implementation trong repo; queue label, team payload và fallback đang khác semantics.

**Problems addressed:** P002, P005, P006, P008, P012.

**Systems affected:** `useAnimaRealtime`, `RealtimePvpPanel`, `PvpDuelArena`, `pvpLobbyService`, server WebSocket.

**Features/work:**
1. Tách rõ ranked single-pet và team queue nếu cả hai được duyệt; dùng protocol/event riêng, không dùng label gây nhầm.
2. Bảo đảm action/result/team settlement được server validate; không tin client Elo, stats hoặc reward.
3. Implement/test reconnect resume, duplicate action/idempotency, turn timeout, disconnect grace và room cleanup theo backend contract.
4. Sửa BroadcastChannel fallback hoặc giới hạn rõ chỉ làm lobby/practice; không giả làm 4v4 live match nếu thiếu team state.
5. Thêm PvP E2E với 2 players/server test harness, bao gồm failure/reconnect.

**Expected player experience:** Match đúng team/mode; network drop có recovery/result có thể giải thích.

**Technical work:** WebSocket protocol/schema/error handling; server-authoritative resolution; metrics and logs.

**UI/UX work:** Queue cancel, waiting, rejection, disconnect/reconnect, timeout, annulment, result/retry.

**Dependencies:** Phase 0 backend contract + backend runtime; Phase 2 save/Elo contract.

**Risks:** Server unavailable or contract divergence; multi-client race conditions.

**Acceptance criteria:** Hai client thật join được đúng mode; server từ chối action invalid/duplicate; reconnect vào đúng match; result/Elo settlement một lần; disconnect/timeout có deterministic outcome.

**Validation:** Backend integration test, two-browser Playwright E2E, network throttling/close/reopen, server logs/metrics.

**Estimated complexity:** Very High.

### PHASE 4 — Content/visual parity và UI quality gates

**Goal:** Đưa map, creature roster, combat preview, accessibility và UI regression về cùng mức hoàn thiện.

**Why:** 25 species thiếu model map, routes/baseline lệch nhau, chưa có E2E Beast Arena combat/mobile/a11y.

**Problems addressed:** P001, P009, P011, P012, P013.

**Systems affected:** Catalog/models, campaign map, roster, modal/layout, tests/docs.

**Features/work:**
1. Hoàn tất hoặc explicitly defer 25 unmodelled species; ưu tiên 16 campaign entries + AI challenge.
2. Trace candidate components (`WorldBossRaid`, `BeastCombatStage`, `CampaignMap3DCanvas`) trước khi integrate/deprecate.
3. Đồng bộ route baseline, labels, inventory counts và game documentation.
4. E2E core PvE, gacha/roster/save, route deep links, empty/error states; 320px, keyboard, reduced motion, automated accessibility.
5. Human visual review 3D assets, VFX legibility, audio mix/device matrix.

**Expected player experience:** Species/enemy preview luôn thấy đúng; route deep link hoạt động; UI có thể dùng bằng mobile/keyboard.

**Technical work:** Component tests/E2E fixtures, asset load verification, model coverage validation.

**UI/UX work:** Mode wording, stable loading/error/empty states, responsive/focus/a11y.

**Gameplay work:** Không thêm mode/mechanic mới khi chưa có spec.

**Dependencies:** Phase 1 combat rules; Phase 3 PvP tests cho multiplayer screens.

**Risks:** Thêm model/assets tốn license/art review; UI refactor có thể regress.

**Acceptance criteria:** Catalog-to-model policy rõ; không có missing campaign enemy hidden; direct routes/tested; PvE E2E pass; mobile/a11y checklist có kết quả.

**Validation:** Focused Vitest, Playwright production preview, axe (nếu test setup hiện có), asset loading and WebGL smoke.

**Estimated complexity:** High.

## 19. Phase dependency graph

```text
PHASE 0 — Product/API contract + save safety
   ├──────────────→ PHASE 1 — Combat/encounter parity
   │                      └────→ PHASE 4 — Content/UI quality gates
   ├──────────────→ PHASE 2 — Progression/economy/save reliability
   │                      └────→ PHASE 3 — PvP production readiness
   └──────────────→ PHASE 3 — PvP production readiness

PHASE 1 + PHASE 2 + PHASE 3
   └───────────────────────────→ PHASE 4 — Content/visual/UI quality gates
```

Phase 1 content/model inventory và Phase 2 test-only save review có thể chạy song song sau Phase 0. Không nên triển khai team-size/reward changes song song trước khi product/backend contract được chốt. Phase 3 bị block nếu không có server code hoặc integration environment.

## 20. Independent prompts for coding agents

### PHASE 0 — Product/API Contract and Save Safety

**ROLE**  
You are a senior frontend/game systems engineer auditing Anima Arena in this repository. Do not assume backend behavior.

**CONTEXT**  
Anima Arena frontend is under `src/features/anima-arena/` with shell in `src/pages/AnimaArenaPage.tsx`. Local persistence is in `services/beastInventoryService.ts`; account sync is in `services/animaCloudSync.ts`; WebSocket calls are in `useAnimaRealtime.ts`; routes are in `src/routes/app-router.tsx`. The repository does not currently contain backend source or database schema. Clean-slate migration can clear keys with `anima_`, `devnexus_`, and `slither_` prefixes.

**GOAL**  
Produce a verified implementation contract and protect player save data before feature changes.

**TASKS**
1. Trace every active account/save/PvP API call from UI to `src/services/api.ts`; list request/response fields and fallback behavior.
2. Identify which state is local-only, cloud-synced, or server-sourced. Do not infer server guarantees from comments.
3. Inspect and test the clean-slate/migration path using disposable fixtures; propose the smallest safe migration/backup guard.
4. Reconcile direct routes with `app-router.tsx`; do not invent routes.
5. Record unresolved product decisions: ranked single pet vs team, campaign opponent counts, Auto lifecycle, custom-room fallback scope.

**CONSTRAINTS**
- Do not add endpoints or invent backend schemas.
- Do not delete/reset live user data.
- Do not change combat balance or feature behavior without an approved contract.
- Keep unrelated Faction Survival changes intact.

**IMPLEMENTATION STRATEGY**
1. Build an endpoint/state map from existing code.
2. If backend source/environment is unavailable, stop at a clear blocker rather than claiming server authority.
3. Add focused migration/contract tests only where supported by current code.
4. Update the existing audit/baseline documentation with verified routes and unresolved items.

**VALIDATION**  
Run focused Anima Arena tests and save migration fixtures. Confirm no production path invokes a broad storage clear.

**DONE WHEN**  
Every state/API path is classified; clean-slate behavior has a reversible/tested safety policy; decisions requiring product/backend input are explicitly blocked.

**OUTPUT**  
Files changed, contract map, tests run, unresolved backend/product dependencies and known limitations.

### PHASE 1 — Combat Rules and Encounter Parity

**ROLE**  
You are a senior turn-based game engineer working on the existing Anima Arena combat engine, not a rewrite.

**CONTEXT**  
The current roster permits 4 beasts in 8 slots (`beastInventoryService.ts`); `campaignStages.ts` has 30 static stages with 3 declared enemies per stage; `stageEncounter()` reduces early encounters to 1–2 and later to 3; `BeastArenaGame.tsx` filters enemies without a mapped model. This currently removes 16 campaign enemy entries and one AI enemy. The active 3D stage component is named `Arena3v3Stage.tsx` although it renders 4-column/two-row slots. Auto is persisted between matches.

**GOAL**  
Make the agreed team-size and encounter rules explicit and ensure preview, spawned units, combat and rewards use the same data.

**TASKS**
1. Read the approved Phase 0 mode decision first. If team rules are not approved, do not change enemy counts.
2. Resolve every dropped campaign/AI enemy by adding an approved licensed model or replacing the encounter data with an approved modelled species.
3. Add validation that each stage's previewed roster equals the roster sent to combat.
4. Add deterministic tests for formation slots, team cap, encounter counts, turn order, victory/defeat/timeout and payout/unlock.
5. Apply the approved Auto lifecycle; remove stale 3v3/6-slot names/comments only after verifying all imports.

**CONSTRAINTS**
- Preserve current combat engine and save compatibility.
- Do not invent species, art assets, role rules or battle APIs.
- Do not change elemental/damage/economy balance outside approved scope.
- Missing assets must never silently reduce enemy count.

**IMPLEMENTATION STRATEGY**
1. Audit `campaignStages.ts`, `beastModelCatalog.ts`, `BeastArenaGame.tsx`, `Arena3v3Stage.tsx`.
2. Add data-level validation before changing rendering.
3. Make the smallest data/logic fix and cover the exact expected counts.
4. Run existing combat/campaign tests and browser smoke.

**VALIDATION**  
`npm test -- src/features/anima-arena`; exercise first, elite, boss and final stages; assert displayed vs spawned unit IDs/counts.

**DONE WHEN**  
No approved encounter silently loses a unit; team/formation limits are consistent; all combat outcomes and Auto behavior have regression coverage.

**OUTPUT**  
Files changed, rule decisions used, tests/screenshots, remaining missing species assets.

### PHASE 2 — Progression, Economy, and Account Save Reliability

**ROLE**  
You are a senior game economy/frontend persistence engineer maintaining existing Anima Arena state.

**CONTEXT**  
`beastInventoryService.ts` implements localStorage progress/resources/gacha/habitats/stamina/rewards and season migrations. `animaCloudSync.ts` uses account save revisions and conflict handling. The backend is not present in this repository, so server behavior is not known.

**GOAL**  
Make save and resource flows reliable without duplicating or losing progress, using only verified API contracts.

**TASKS**
1. Establish which operations the backend validates; block any server-authority change until API contract/source is available.
2. Add tests for guest-to-account save merge, revision conflict, stale season snapshots, daily boundary/timezone, duplicate reward claims and storage failures.
3. Ensure UI distinguishes local/offline progress from confirmed cloud sync.
4. Restrict destructive clear helpers to explicit game keys; preserve auth and other game data.
5. Add economy source/sink instrumentation only through an approved analytics contract; do not rebalance from guesses.

**CONSTRAINTS**
- Preserve existing local save keys and backward compatibility.
- No invented API endpoints, database fields, premium-currency purchase flows or pricing.
- No silent “success” when a save failed.

**IMPLEMENTATION STRATEGY**
1. Trace `exportSnapshot`, `importSnapshot`, save slot switching, `readCloud`/`writeCloud`.
2. Add isolated fixtures for old/invalid snapshots.
3. Implement only frontend behavior supported by the actual backend contract.
4. If backend is missing, report precise blockers and do not claim cross-device correctness.

**VALIDATION**  
Focused cloud sync/save slot/full reset/economy tests; real backend integration only when available; verify no storage key outside Anima Arena is deleted.

**DONE WHEN**  
Save is recoverable across reload/login/conflict; failures are visible; economy changes are validated at the authoritative boundary.

**OUTPUT**  
Files changed, migration compatibility matrix, tests, backend assumptions and limitations.

### PHASE 3 — PvP Production Readiness

**ROLE**  
You are a senior multiplayer engineer hardening the existing Anima Arena WebSocket client and server integration.

**CONTEXT**  
`useAnimaRealtime.ts` fetches a ticket and sends queue/challenge/room/action events. It handles server turn/result events. `RealtimePvpPanel.tsx` has team formation and rooms; `PvpDuelArena.tsx` labels ranked as one front-line beast. Local room/BroadcastChannel fallback is separate from the server and starts a match from lead-pet data. No backend implementation or live PvP E2E is in this repo.

**GOAL**  
Deliver a clearly defined PvP mode with authoritative server outcomes and deterministic recovery.

**TASKS**
1. Obtain and implement the approved server event/schema contract; do not infer from frontend comments.
2. Separate ranked single-pet/team queue semantics if both exist, and make UI labels match.
3. Implement supported reconnect/resume, duplicate-action protection, turn deadline, disconnect grace and result settlement.
4. Either make local fallback a real equivalent team simulation or label/limit it as local practice/lobby only.
5. Add two-client Playwright/backend integration tests for queue, room, challenge, action, result and disconnect/reconnect.

**CONSTRAINTS**
- Never trust client-sent stats, Elo, damage, resource or reward as authoritative.
- Do not invent server messages/endpoints.
- Preserve PvE behavior and existing account sessions.
- Do not claim production stability from BroadcastChannel tests.

**IMPLEMENTATION STRATEGY**
1. Map server contract and establish a reproducible test environment.
2. Add protocol validation and state transition tests.
3. Implement client changes with explicit error/retry states.
4. Run two-player integration tests under disconnect/latency.

**VALIDATION**  
Backend protocol tests, two-browser E2E, invalid/duplicate action tests, disconnect/reconnect, timeout and annulment result tests.

**DONE WHEN**  
Real clients can play the approved mode; server produces one authoritative settlement; reconnect and timeout outcomes match a documented contract.

**OUTPUT**  
Files changed, protocol version, server/client tests, run logs, unresolved network limitations.

### PHASE 4 — Content, Visual, and UI Quality Gates

**ROLE**  
You are a senior game UI/content engineer finishing the existing Anima Arena screens without expanding game scope.

**CONTEXT**  
Catalog has 122 species, 97 model URL mappings, 25 unmapped species; campaign map has 30 nodes/8 regions and 4 themes. Active map uses `CampaignMap2D`; `CampaignMap3DCanvas`, `WorldBossRaid` and `BeastCombatStage` are not shown in the active route graph. Current feature tests pass but Playwright coverage only checks Slither route/canvas.

**GOAL**  
Make visible content honest, routes consistent and core game screens accessible/tested.

**TASKS**
1. Resolve or explicitly mark missing creature models, prioritizing campaign/AI enemy references.
2. Trace unused component candidates before integrating or deprecating them; do not delete based only on filename/search.
3. Reconcile route baseline and UI wording with the approved Phase 0 contract.
4. Add PvE route/battle/reward E2E and relevant collection/summon/save UI tests.
5. Validate keyboard/focus, 320px layout, reduced motion, WebGL failure and contrast/accessible labels.

**CONSTRAINTS**
- Reuse current MUI/theme/assets; do not add dependencies without approval.
- Do not generate unapproved creature models, story, maps or modes.
- Keep Slither and existing portal routes working.

**IMPLEMENTATION STRATEGY**
1. Build a catalog→model→campaign coverage report.
2. Fix one screen/path at a time with user-visible tests.
3. Review screenshots at desktop/mobile and check browser console/network.
4. Update the existing baseline and this audit's implementation evidence.

**VALIDATION**  
Focused Vitest, Playwright against production preview, WebGL/asset-load smoke, accessibility checks where configured.

**DONE WHEN**  
No enemy is silently omitted; deep links match the router; core screens pass responsive/keyboard checks; console has no unexplained errors.

**OUTPUT**  
Files changed, coverage summary, screenshots, tests and deferred content.

## 21. Recommended execution order

1. **Phase 0** — Get product decisions and backend/API contract; protect saves.
2. **Phase 1** — Fix combat/encounter contract and missing models/content parity.
3. **Phase 2** — Verify save/economy authority and account sync.
4. **Phase 3** — Prove PvP using backend integration, reconnect, timeout and result tests.
5. **Phase 4** — Close route, model, UI/mobile, accessibility and E2E gaps.

Do not begin monetization, breeding, spectator, campaign rewrite or major visual polish until a product brief defines the intended feature and core match/save loop passes validation.

## 22. Audit limitations and open decisions

- Backend source, database schema, deployment runtime and actual WebSocket server behavior are outside this repository audit.
- Browser verification was a desktop spot-check only; no full match was run, no 320px/a11y/device GPU profiling was done.
- A `401` resource error was observed locally, but the request URL was not available; identify it before assigning root cause.
- Competitor comparison uses public official product pages at a high level, not market share, retention metrics or independent gameplay study.
- Product owner must confirm: (1) ranked is single-pet or team; (2) PvP custom room size; (3) campaign enemy-count ramp vs strict 4v4; (4) whether Auto persists to next stage; (5) whether Slither is a permanent sibling mode.
- Missing/speculative systems not included as planned features: breeding, equipment gear, player-level tree, achievements, weekly quests, battle pass, tournament, spectator, multiplayer PvE. Add only after explicit design approval.

---

**Audit result:** The document is a source-grounded current-state reference and implementation sequence, not a claim that external backend systems have been audited. `UNKNOWN / NEED VERIFICATION` items remain explicit blockers rather than assumed features.
