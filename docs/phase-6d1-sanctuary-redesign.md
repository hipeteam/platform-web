# Phase 6D-1 — Sanctuary & Habitat UX Redesign Specification

**Scope:** Design/audit only for Anima Arena Sanctuary/Habitat (`/anima-arena/sanctuary`, `beastSubTab === 'sanctuary'`).  
**Status:** Specification only. **No production code, gameplay logic, economy/reward formulas, assets, or tests modified.**  
**Baseline:** Phase 6A (`docs/phase-6a-full-uiux-audit.md`, `docs/phase-6a-screen-matrix.json`, `docs/phase-6a-component-matrix.json`) classifies Sanctuary/Habitats as **P1 REDESIGN**.  
**Source of truth:** Existing implementation in `src/pages/AnimaArenaPage.tsx`, `src/features/anima-arena/components/BeastSanctuary.tsx`, `src/features/anima-arena/components/BeastDetailPanel.tsx`, `src/features/anima-arena/components/CampaignOnboarding.tsx`, `src/features/anima-arena/components/DailyCheckInModal.tsx`, `src/features/anima-arena/services/beastInventoryService.ts`, `src/features/anima-arena/types/beast.types.ts`, `src/features/anima-arena/services/beastCatalog.ts`.

## 1. Actual Implementation Summary

| Item | Actual implementation |
|---|---|
| Route / entry | `/anima-arena/sanctuary` (`src/routes/app-router.tsx` lazy-loads `AnimaArenaPage`). `AnimaArenaPage` maps pathname to `beastSubTab='sanctuary'` and renders `<BeastSanctuary view="habitat" ...>` in a full-bleed, non-scrolling pane (`px/py: 0`, `overflow: hidden`). |
| Top-level shell | Anima Arena HUD tabs in `AnimaArenaPage`: Bản đồ, **Chuồng** (`sanctuary`), Thú (`beasts` → same `BeastSanctuary` with `view="roster"`), Triệu hồi, Đấu, PvP. Resources/stamina and utility actions (check-in, handbook, slither, account) live in HUD. |
| Primary screen component | `BeastSanctuary` (`src/features/anima-arena/components/BeastSanctuary.tsx`, ~2519 lines) contains both `view='habitat'` and `view='roster'` experiences, dialogs (codex, habitat confirm, team modal), daily check-in modal, and 3D/roaming logic. |
| Shared dependencies | `beastInventoryService` (beasts, team, resources, biomes/levels/unlock/upgrade, AFK peek/collect, feed/pet/train/star/evolve/rune/forge, onboarding/way quests, daily check-in status), `BEAST_CATALOG`/configs, `MythicBeastVisual`, `BeastThumbnail`, `TacticalFormationBoard`, `BeastDetailPanel`, `HabitatNextStep`, `DailyCheckInModal`, 3D scenery helpers (`threeModelCache`, `organicScenery`). |
| Out of direct sanctuary route scope (but related) | `view='roster'` is rendered at `/anima-arena/beasts` (Thú tab). `AnimaArenaPage` also exposes global gacha/combat/pvp flows. **This spec focuses on habitat/sanctuary UX; roster/beasts-tab redesign is not fully specified here except as dependency/navigation context.** |

## 2. User Jobs & Primary CTA by Context

| Context | Primary user job | Primary CTA (actual) | Secondary/supporting actions | Notes |
|---|---|---|---|---|
| Habitat, biome unlocked, AFK ready (`afkPeek.gold > 0`) | Collect passive habitat rewards and maintain care loop | **Thu Hoạch Tự Động** (`handleCollectAfk` → `collectAfkHabitatRewards`) | Feed active beast (`foodBait >= 1`), Pet active beast, Daily check-in, Formation/team modal, Slither (earn food/gold), select roaming beast | AFK value shown inline (`+gold`, optional `+food`) when ready. |
| Habitat, biome unlocked, AFK not ready | Check habitat state, care for beasts, prepare progression/team | **Cho ăn** when food available, else **Kiếm Thịt (Săn Mồi)** / progression via team/care | Pet, AFK button shows waiting state (disabled behavior not explicit except label; click still calls collect), check-in, formation, biome switch/upgrade | No single dominant CTA when idle; action bar competes. |
| Habitat, locked biome preview | Understand biome value/cost and decide unlock | **Mở Khóa Ngay** overlay button (`handleUnlockCurrentBiome`) | Preview 3D scene behind overlay, switch preview via biome switcher | Disabled when insufficient gold/gems; cost and current resources surfaced in overlay/tooltip. |
| Biome management (unlocked, level < 5) | Increase habitat capacity/AFK output | **Nâng cấp** in header (`handleUpgradeBiome` → confirm dialog) | Switch biome | Cost: `currentBiomeLevel * 800` gold (from code). Confirm dialog shows cost and unlock copy differs by action type. |
| Onboarding/way quest (`HabitatNextStep` visible) | Complete next early-game task | **Nhận {gold} vàng · {label}** when ready, else navigate to task place | None in overlay itself | Absolute-positioned CTA at top-left of habitat field; can overlap with other UI on small screens. |

**Actual primary intent of Sanctuary/Habitat:** a persistent "home base" for passive AFK collection, light beast care/interaction, biome unlock/upgrade progression, and quick access to team/formation and related loops (roster, summon, campaign, slither). Progression depth (train/star/evolve/runes/detail stats) is primarily in `BeastDetailPanel`/roster flows, not the habitat field itself.

## 3. Screen, Flow, and State Audit

### 3.1 Routes and entry points (actual)

- `/anima-arena/sanctuary` → `AnimaArenaPage` → `BeastSanctuary view="habitat"` (`src/pages/AnimaArenaPage.tsx:618-639`, route mapping `:111-123,434`).
- Navigation into sanctuary: HUD tab "Chuồng" (`goToGameSection('sanctuary')`), campaign/summon/result fallbacks use various paths (e.g. starter flow/history not all audited here); `CampaignIslandMap` in page passes `onOpenSanctuary={() => navigate('/anima-arena/beasts')}` (beasts/roster), **not** habitat — `INVESTIGATE` for cross-flow consistency.
- Navigation out (habitat action bar/callbacks): Roster/formation (`onOpenRoster` → beasts tab or team modal), Campaign, Summon/gacha (`onOpenSummon`), Slither (`onOpenSlither`), implicit HUD tabs (map/gacha/combat/pvp).

### 3.2 Main habitat layout regions (actual)

1. **Habitat control header (absolute, top):** biome short name/accent, unlocked state chip `Lv.{level} · {visible}/{capacity} thú` or "Đang Xem Trước (Chưa Mở Khóa)", upgrade button (if unlocked and `level < 5`), biome switcher buttons for all 6 biomes.
2. **3D habitat field (canvas + DOM overlays):** `habitatCanvasRef` WebGL scene (sky/island/pen/props per biome), roaming beast agents (up to `maxRoamingCapacity`), dropped food nodes, lock preview overlay for locked biomes, `HabitatNextStep` task button.
3. **Bottom action bar (absolute, bottom):** `actionFeedback` transient text, care/actions (`Cho ăn`, `Vuốt ve`), economy/utility (`Thu Hoạch Tự Động`, `Điểm Danh 7 Ngày`, `Trận hình 4vs4`, optional `Kiếm Thịt (Săn Mồi)`), locked-state helper strip when biome locked.
4. **Dialogs/modals owned by `BeastSanctuary`:** team modal (`openTeamModal`), codex/handbook (`openCodex`), habitat confirm (`habitatConfirm`), daily check-in (`DailyCheckInModal`). Drag ghost overlay for team/formation interactions.

### 3.3 Observed states and transitions (mapped to source)

| State area | States (actual/derived) | Evidence | UX issues |
|---|---|---|---|
| Biome lock | Unlocked active; Locked preview (selecting locked biome sets `biome` for preview, `isCurrentBiomeUnlocked=false` shows full overlay over field) | `handleSelectOrUnlockBiome` sets biome only; switcher label/tooltip differs for locked; overlay render at `:1348-1436` | Primary unlock action hidden behind centered overlay while header still shows biome controls; affordance split between switcher preview and overlay purchase. |
| Biome progression | Level 1–4 upgradable; Level 5 max (no upgrade button) | `currentBiomeLevel < 5` shows upgrade; `upgradeBiome` caps at 5 in service | Upgrade benefit text is tooltip-only; success/failure communicated via transient `actionFeedback`. |
| Capacity/roaming | `maxRoamingCapacity = 3 + currentBiomeLevel` (Lv1=4..Lv5=8); roaming agents synced from first `maxRoamingCapacity` beasts | `:588`, `:757-798`; display `Math.min(beasts.length, maxRoamingCapacity)}/{maxRoamingCapacity}` | Users cannot choose which beasts roam; selection is implicit slice order. `NOT FOUND IN CURRENT IMPLEMENTATION`: explicit habitat assignment UX. |
| AFK rewards | No rewards pending vs pending (`afkPeek.gold > 0`) ; first visit initializes clock; collect grants gold/food scaled by unlocked biomes/levels and elapsed up to `AFK_MAX_HOURS` | `peekAfkHabitatRewards`/`collectAfkHabitatRewards` in service; polling every 15s in component `:943-948` | Collect button clickable even when "Đang chờ" (handler returns "Chưa có gì để thu."); no explicit progress/timer to next meaningful reward. |
| Care actions | Feed requires `resources.foodBait >= 1` and targets `activeBeast`; pet targets clicked roaming beast or active beast via bottom button and applies cooldown/success feedback from service | `handleDropFoodInHabitat`/`handleFeed`, `handleClickHabitatBeast` -> `petBeast`, `handlePet` paths | Bottom bar "Cho ăn/Vuốt ve" operate on `activeBeast` while roaming click also pets/selects clicked beast — dual target model is not explained. |
| Roaming/interaction | Agents move in pen (RAF), avoid overlap, chase dropped food, eat first food, idle/wander, mood bubbles (`Đói`/`Vui`/`Đã ăn`/`Đang nghỉ`); clicking beast selects + attempts pet | motion/RAF and handlers `:800-893`, `:894-906`, `:1467-1592` | Mood labels are illustrative/local UI cues, not authoritative persistent needs state. `prefers-reduced-motion` disables RAF movement but static placement/interaction still present. |
| Dropped food | Visual food items appended on feed; first roaming agent reaching food consumes queue item and sets mood | `droppedFoods` state/ref, `:907-931`, render `:1446-1465` | Food drop position random in pen, not clearly tied to selected beast location; no inventory/count feedback beyond resource change. |
| Onboarding overlay | `HabitatNextStep` shows next incomplete way quest (`team`/`clear`/`summon`) with ready vs navigate behavior | `CampaignOnboarding.tsx`, `wayQuestState`/`claimWayQuest` in service, rendered at `:1594-1605` | Absolute placement (`left:12, top:72`) risks overlap with header/locked overlay and small viewports. |
| Feedback | `actionFeedback` string shown above bottom bar; many actions also mutate resources/beasts and refresh | multiple handlers set feedback `:547`, render `:1622-1636` | Feedback is transient, non-structured, not queued/announced as live region; easy to miss. |
| Dialogs | Habitat upgrade/unlock confirm dialog state exists (`habitatConfirm`) but unlock overlay currently calls unlock directly; upgrade opens confirm. Team modal, codex, daily check-in modals are component-owned | `:997-1020`, dialogs `:2328-2479`, `:2502-2509` | Confirm pattern inconsistent (upgrade confirm vs direct unlock). Dialog stacking/return-focus behavior `INVESTIGATE` at runtime. |

### 3.4 Data dependencies (actual)

- **Beasts/team:** `beasts`, `activeBeast`, `team` slots from `AnimaArenaPage`/`beastInventoryService`; roaming limited to first `maxRoamingCapacity` beasts.
- **Resources/economy:** `resources.gold/gems/shards/foodBait` (+ stamina/runes elsewhere) from `getResources`.
- **Habitat/AFK:** `getUnlockedBiomes`, `getBiomeLevels`, `unlockBiome`, `upgradeBiome`, `peekAfkHabitatRewards`, `collectAfkHabitatRewards`, `HABITAT_UNLOCK_COST`, `AFK_MAX_HOURS`.
- **Care/progression services used by sanctuary paths:** `feedBeast`, `petBeast` (cooldown/bond/gold rules in service), team update callbacks; roster/detail panel (shared component, beasts tab) also uses train/star/evolve/rune/forge.
- **Catalog/presentation:** `BEAST_CATALOG`, `ELEMENT_CONFIG`, `GROUP_CONFIG`, `ROLE_CONFIG`, `RARITY_CONFIG`, biome visual config in component, 3D model/prop loaders.
- **Onboarding/check-in:** `HabitatNextStep` + `wayQuestState/claimWayQuest`; `DailyCheckInModal` + `getDailyCheckInStatus`.

### 3.5 Missing / not found / blocked in current implementation

| Item | Status |
|---|---|
| Explicit beast-to-habitat assignment or per-biome inhabitant management UI | **NOT FOUND IN CURRENT IMPLEMENTATION** |
| Persistent hunger/happiness/cleanliness meters or decay simulation surfaced in habitat UI | **NOT FOUND IN CURRENT IMPLEMENTATION** (mood bubbles/food-eat are local presentation interactions) |
| Habitat-specific quests/events/rewards beyond AFK collection and global way-quest CTA | **NOT FOUND IN CURRENT IMPLEMENTATION** |
| Cooldown timer/progress display for `petBeast` in sanctuary UI | **NOT FOUND IN CURRENT IMPLEMENTATION** (service returns wait message; UI shows feedback only on action) |
| Dedicated loading/empty/error states for sanctuary data (beasts/resources/3D assets) | **PARTIAL / NOT FOUND** as explicit sanctuary states; component assumes provided props; 3D prop load failures silently ignored in effect (`catch` no-op). |
| Backend-authoritative habitat state / PvP-sync implications | **NOT FOUND IN CURRENT IMPLEMENTATION** (local storage/service-driven). |

## 4. P0–P3 Issues (Sanctuary/Habitat)

| ID | Priority | Area | Issue (actual) | Impact | Redesign direction (spec) |
|---|---|---|---|---|---|
| S-P0-01 | P0 | Primary CTA clarity | Habitat presents multiple competing actions (collect, feed, pet, team, check-in, slither, upgrade) without a single dominant, context-aware primary CTA | Users miss AFK collection/care progression; weak "what to do now" | Introduce one primary CTA slot driven by context (AFK ready > care need > unlock/upgrade opportunity > next way quest), demote others to secondary actions with stable placement |
| S-P0-02 | P0 | Locked biome unlock flow | Locked biome is a preview state but unlock affordance is split (switcher preview, centered overlay purchase, direct unlock path) and can obscure scene/controls | Confusing purchase mental model; risk of accidental/misunderstood actions; poor readability | Unify preview vs locked vs unlock-confirm states with clear cost/benefit, explicit confirm, and non-blocking preview controls; keep scene context visible |
| S-P1-01 | P1 | Information hierarchy & HUD layering | Absolute header + absolute bottom bar + onboarding CTA + overlays + roaming DOM stack in one field; feedback is a floating caption | Crowded, collision-prone layout (especially small height/width), low scannability | Define stable safe zones (status/header, habitat viewport, action tray) and z-order rules; move transient feedback to a consistent status region |
| S-P1-02 | P1 | Care/interaction model | Feed/pet bottom actions target `activeBeast` while roaming click targets clicked beast (select+pet); mood bubbles imply needs without real state | Target ambiguity, low trust in feedback, unclear cause/effect | Make target explicit (selected/active beast context), separate "select" from "care", and label mood as ambient/cosmetic unless backed by data |
| S-P1-03 | P1 | AFK feedback & timing | AFK shows amount only when ready; waiting state gives no ETA/progress; collect when empty gives transient message | Passive reward loop feels opaque; unnecessary taps | Show progress toward cap/next reward, last collected/accumulated state, and disabled or no-op-safe collect affordance with explanation (using existing peek/cap data only) |
| S-P1-04 | P1 | Biome progression comprehension | Upgrade/unlock benefits (capacity/AFK multiplier, Lv.5 cap) are mostly tooltip/implicit; capacity counts first-N roaming beasts | Progression value unclear; users cannot predict outcome | Surface current vs next-level benefits, capacity rules, and roaming/visibility implications in structured copy/cards |
| S-P1-05 | P1 | Accessibility & semantics | Icon-heavy/emoji labels, tooltips-as-primary-explanation, no explicit live region for feedback, canvas scene has no textual equivalent, absolute overlays may trap focus/reading order | Screen reader and keyboard comprehension gaps; critical info hidden in hover | Provide text labels/accessible names, announce action feedback, ensure dialog focus management, and add concise non-visual habitat summary for key state/CTA |
| S-P2-01 | P2 | Responsive/small-screen behavior | Dense absolute controls, fixed/large visual elements, and onboarding CTA placement in 100dvh no-scroll pane | Overlap/clipping/tap-target issues on narrow or short viewports | Responsive stack/collapse rules for header and action tray; protect minimum tap targets and viewport-safe placements |
| S-P2-02 | P2 | Feedback consistency & recoverability | Success/error/blocked states reported as single transient string; no persistent error recovery for failed loads/actions | Users can miss outcomes and have no retry path | Standardize inline/toast/status patterns by action type with persistent error + retry where applicable |
| S-P2-03 | P2 | Navigation coherence | Habitat mixes local actions with cross-feature jumps (beasts/gacha/campaign/slither/check-in/team modal) and page-level campaign->sanctuary callback routes to beasts roster | Mental model drift between Sanctuary (habitat) and Beasts (roster) | Clarify IA labels/routes and keep cross-links secondary/contextual; do not change routes in this spec except as recommendations |
| S-P3-01 | P3 | Visual/system polish | Rich 3D/biome presentation exists but 2D HUD styling/spacing and state treatments vary across overlays/dialogs | Perceived inconsistency despite strong scene art | Align HUD surfaces, spacing, typography, and state tokens with existing MUI/theme patterns after hierarchy fixes |

## 5. Proposed Habitat IA / Hierarchy (Redesign Direction)

1. **Habitat status header (compact, responsive):** current biome identity, lock/level/capacity, AFK summary, and biome switch/preview control.
2. **Primary habitat viewport:** 3D scene + roaming beasts + minimal in-scene affordances (selection highlight, food drop feedback). Treat scene as decorative/ambient unless selected-beast info is surfaced accessibly.
3. **Selected beast/context strip (when applicable):** clear active/selected target, quick care actions and state cues derived from existing data only.
4. **Contextual action tray (primary + secondary):** one primary CTA by state, secondary actions grouped (Care, Progression/Biome, Team, Utilities).
5. **Progression panels/dialogs:** biome unlock/upgrade and other confirmations as explicit, accessible dialogs/sheets with cost, current resources, and outcome.
6. **Non-blocking task prompt:** relocate `HabitatNextStep` into hierarchy (e.g. status/tray slot) to avoid viewport collisions.

## 6. Responsive & Accessibility Requirements (Spec)

- **Layout:** sanctuary pane must remain usable at 320px width and short heights without critical control overlap; absolute positioning replaced/constrained by responsive layout regions in implementation phase.
- **Keyboard/focus:** all biome controls, primary/secondary actions, roaming-beast selection alternative (if canvas interaction not keyboard-reachable), and dialogs must be focusable with visible focus and logical order; dialogs trap/restore focus.
- **Semantics:** icon-only/emoji actions require accessible names; feedback/status changes announced via polite live region where appropriate; locked/disabled reasons available as text, not tooltip-only.
- **Motion:** respect `prefers-reduced-motion` (already partially applied to roaming RAF); avoid essential information conveyed only by animation/mood bubbles.
- **Color/contrast:** maintain readable contrast on scene-backed overlays; do not rely on color alone for lock/ready/insufficient-resource states.
- **Pointer/touch:** maintain comfortable tap targets for action bar and biome switcher; avoid hover-only critical information.

## 7. Redesign Constraints & Non-Goals

- No new routes, APIs, backend contracts, gameplay mechanics, combat/balance changes, or reward/economy formula changes.
- No invented beast needs systems, timers, cooldown values, AFK rates, or biome benefits beyond values/logic present in source.
- Reuse existing components/services (`BeastSanctuary`, `beastInventoryService`, MUI/theme, existing modals/panels) where possible; extend rather than replace architecture.
- `REQUIRES GAMEPLAY SUPPORT` / `BLOCKED`: persistent needs/decay simulation, per-beast habitat assignment, richer AFK scheduling data, and server-authoritative state are out of scope without product/gameplay/backend support.
- Roster/beasts-tab (`view='roster'`) deep redesign, gacha, combat, PvP, and slither internals are out of scope except for sanctuary entry/exit links and shared dependencies.

## 8. Implementation Readiness (for Phase 6D-2+)

- **Ready to specify/implement as UI-only:** CTA hierarchy/context slot, biome unlock/upgrade flow consolidation and confirmations, action tray/header re-layout, feedback/status region, accessibility semantics/labels/live announcements, responsive regioning, target/context clarity using existing selected/active beast and service responses.
- **Needs product/data decision before implementation:** roaming selection policy (currently first N beasts), whether to expose pet cooldown timer/progress in UI (service-defined cooldown exists but no UI timer), and habitat-vs-beasts IA/route naming consistency.
- **Blocked by gameplay/backend/support:** any real needs meters, habitat assignments, new progression rewards, or authoritative multiplayer/cloud state.

## 9. Validation

- Companion artifacts: `docs/phase-6d1-sanctuary-state-matrix.json`, `docs/phase-6d1-sanctuary-component-spec.json` (JSON parse validated, no duplicate IDs; states/components traceable to source or explicitly marked).
- Required checks executed (verification only): `npm test -- --run`, `npm run typecheck`, `npm run build`.
- **Production code, gameplay logic, assets, and tests changed by this phase:** 0.
