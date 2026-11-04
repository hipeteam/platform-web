# Battle Pet World — Feature Audit, Quality Scores & Improvement Roadmap

**Document Status:** Comprehensive Product & Engineering Audit + Implementation Roadmap (Read-Only Phase)  
**Target Feature:** `/pet-world` (`src/features/pet-world/`, `src/services/battlePetsApi.ts`, `src/services/petWorldApi.ts`)  
**Scope:** End-to-end feature review (Part A1), 1–10 quality scorecard (Part A2), concrete UX/gameplay problem diagnosis (Part A3), and prioritized engineering & creative roadmap (Part N).

---

## 1. Complete Existing Feature Review (Part A1)

Every feature below was verified directly against the source code in `src/features/pet-world/` and `src/services/`:

| # | Feature Area | Current Implementation in Codebase | Real vs. Mock/Unmounted Status | Missing Functionality & Improvement Opportunities |
|---:|---|---|---|---|
| 1 | **First-Time Player Experience** | `VirtualPetDashboard.tsx` generates a client `guestId` (`localStorage.getItem('devnexus_pet_guest_id')`), fetches `/battle-pets/my-creatures`, and if empty, renders `InstantStarterSelection.tsx`. | **Real UI + API Call** (`GET /battle-pets/starters`, `POST /battle-pets/adopt-starter`). | No world intro story, no egg hatch/summon animation, no error UI if the backend is unreachable (shows an empty screen if `loadData()` rejects). |
| 2 | **Starter Creature Selection** | `InstantStarterSelection.tsx` displays 5 starter cards (`ember_wolf`, `moss_golem`, `storm_hawk`, `frost_serpent`, `bloom_guardian`), element/role chips, description preview, and a Nickname input (`default: "Blaze"`). | **Real UI + Bespoke SVGs** for the 5 starter IDs. | Cards do not preview base stats (`HP`, `ATK`, `DEF`, `SPD`), starter skills, or evolution silhouettes before adoption. Cards use clickable `<Paper>` without keyboard `tabIndex`/`role="button"`. |
| 3 | **Main World / Home Screen** | `VirtualPetDashboard.tsx` renders a top status banner (`nickname`, `Lv`, `element`, `role`, `Tier`, `coins`, `bond`), a 3-tab bar (`Sân Chơi Tương Tác`, `Đấu Trường PvE`, `Huấn Luyện Viên Khác`), and tab content. | **Real UI**, partially hardcoded state (`coins` defaults to `250` on every page refresh). | Language is mixed (English in `InstantStarterSelection` and `SocialTamerHub`, Vietnamese in `VirtualPetDashboard`, `InteractivePlaygroundStage`, and `BattleArenaStage`, ignoring `useLanguage()` from `Layout.tsx`). |
| 4 | **Creature Interaction Screen** | `InteractivePlaygroundStage.tsx` renders a 420px stage with autonomous roaming (`4.5s` interval), tap-to-walk, click-to-pet, mouse drag-and-drop, food drop (`🍗`), ball drop (`⚽`), and day/night sleep toggle. | **Client-Side Visual Simulation Only**. | `onBondGain` only triggers a Snackbar toast—`bond` and `happiness` changes are **never saved** to the backend or even updated in `activeCreature.bond`! Drag-and-drop only binds `mousemove`/`mouseup` (broken on touchscreens). |
| 5 | **Creature Collection (Codex)** | `fetchFullCatalog()` exists in `battlePetsApi.ts` (line 77), and `SpeciesRosterGrid.tsx` exists in `components/`. | **0% Mounted in Active UI** (Dead code in `VirtualPetDashboard.tsx`). | Players cannot browse the creature catalog, see undiscovered silhouettes, or view more than `creatures[0]`. |
| 6 | **Creature Detail Screen** | Right-hand column (`Grid item md={5}`) in Tab 0 of `VirtualPetDashboard.tsx` shows `HP`, `ATK`, `DEF`, `SPD`, an XP progress bar (`xp / (level * 60)`), and `skills` cards. | **Real Read-Only Display** from `PlayerCreature` payload. | Missing creature lore/description, rarity badge, personality trait, visual evolution tree (`evolution_line` is in the payload but never rendered!), and equipment/relic slots. |
| 7 | **Creature Team Management** | `PlayerCreature` type includes `is_in_team: boolean`, and `fetchMyCreatures` returns an array `PlayerCreature[]`. | **Not Implemented in UI**. | `VirtualPetDashboard.tsx` line 78 hardcodes `const activeCreature = creatures[0] || null;`, and `handleTrain`/`handleEvolve` overwrite the entire array with `setCreatures([updated])`! |
| 8 | **Battle Experience** | `BattleArenaStage.tsx` renders player creature vs. hardcoded `Bạch Hổ Hắc Ám` (`shadow_abyss_tiger`), a single **"Giao đấu ngay!"** button, floating client-estimated damage text, screen shake, WebAudio synth, and a text combat log card. | **Semi-Mock Presentation around 1 API Endpoint** (`POST /battle-pets/battle/pve`). | Player cannot choose skills, targets, or stages. Player HP is hardcoded to `100%`; opponent HP is hardcoded to `480`; opponent sprite is a broken grey fallback blob (`default:` case in `CreatureVisual.tsx`). |
| 9 | **Exploration** | None in codebase. | **Missing (0%)**. | No world map, biome exploration nodes, wild creature encounters, oregg discovery. |
| 10 | **Training** | Button **"Rèn luyện Chiến đấu (+35 XP)"** in Tab 0 calls `POST /battle-pets/train/{creatureId}` and shows a toast. `MiniGameHub.tsx` exists in `components/` but is unmounted. | **Real API Call**, zero visual animation, unmounted mini-games. | Clicking Train does not animate the creature on the playground right above the button, nor does it show floating `+XP` / `+ATK` indicators. |
| 11 | **Evolution** | Button **"Đột phá Tiến hóa (Y/c Lv.5)"** in Tab 0 calls `POST /battle-pets/evolve/{creatureId}` and shows a toast or error detail. | **Real API Call**, **0% Visual Transformation**. | No evolution animation modal, no evolution preview, and `CreatureVisual.tsx` has **no evolved SVG forms** (either looks identical after evolving or turns into the grey fallback blob if `species_id` changes!). |
| 12 | **Inventory & Economy** | `coins` state initialized to `useState(250)` in `VirtualPetDashboard.tsx` (line 54). | **Mock / Ephemeral Client State**. | Refreshing the browser resets coins to `250`! No inventory items, food stock, evolution stones, or shop UI exist. |
| 13 | **Habitat & Decoration** | `InteractivePlaygroundStage.tsx` has 1 hardcoded grass/sky gradient (plus night gradient when sleeping). `LivingHabitatStage.tsx` has 4 themes (`living_room`, `garden`, `aquarium`, `mystic_forest`) but is unmounted. | **Static Background Gradient Only**. | No selectable Battle Habitats (`Volcanic Den`, `Ice Cave`, `Sky Island`, etc.), no interactive environment props, and no placeable decorations. |
| 14 | **Social Interactions** | `SocialTamerHub.tsx` (Tab 2) lists `tamers` from `GET /battle-pets/social/tamers` and provides `Cheer`, `Prank`, and `Raid` buttons calling `POST /battle-pets/social/interact`. | **Real UI + API Call**, hardcoded visual element (`element="fire"` on line 87). | Every tamer's avatar is forced to `element="fire"` in `SocialTamerHub.tsx`! Cannot visit a tamer's habitat, view their team, or see a social activity log. |
| 15 | **Quests & Rewards** | None in codebase. | **Missing (0%)**. | No daily quests, milestone achievements, or starter onboarding checklist. |
| 16 | **Notifications & Feedback** | Single MUI `<Snackbar>` in `VirtualPetDashboard.tsx` showing plain text for 3.5 seconds; WebAudio synth in `petSoundFx.ts`. | **Basic Toast Only**. | API errors in `loadData()`, `handleSelectStarter()`, `handleTrain()`, `handleFight()`, and `handleAction()` are silently swallowed or unhandled! |
| 17 | **Returning-Player Experience** | `getOrCreateGuestId()` reads `devnexus_pet_guest_id` from `localStorage` and reloads `my-creatures`. | **Partial**. | Coins reset to `250`, playground happiness resets to `85%`, no welcome-back greeting or offline care summary. |

---

## 2. Feature Quality Assessment Scorecard (Part A2)

Scored strictly on a **1–10 scale** based on actual inspected code in `src/features/pet-world/`:

| Feature / System | Visual Quality | Interaction Quality | Gameplay Depth | Animation Quality | User Friendliness | Replayability | Technical Completeness | Weighted Avg | Explanation of Score & Evidence |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|---|
| **1. Starter Selection (`InstantStarterSelection`)** | 6/10 | 5/10 | 4/10 | 4/10 | 7/10 | 3/10 | 6/10 | **5.0** | Clean layout and 5 bespoke starter SVGs, but missing base stat bars, skill previews, evolution previews, and keyboard accessibility. |
| **2. Playground & Care (`InteractivePlaygroundStage`)** | 6/10 | 6/10 | 3/10 | 4/10 | 6/10 | 4/10 | 4/10 | **4.7** | Tap-to-walk, drag-and-drop, and floating particles feel cozy at first glance, but `onBondGain` is fake (toast-only), `eating`/`playing` states have no animation keyframes, sleeping creatures keep their eyes wide open, and touch dragging is missing. |
| **3. Creature Roster & Art (`CreatureVisual` + `PetAvatar`)** | 5/10 | 3/10 | 4/10 | 3/10 | 5/10 | 3/10 | 3/10 | **3.7** | Only 5 battle creatures have SVGs (`PetAvatar`'s 8 cute pets are unmounted). All 5 use similar oval+circle anatomy. Every other species ID (including the PvE boss `shadow_abyss_tiger` and evolved forms) renders as a generic grey oval/circle placeholder! |
| **4. Stats, Training & Progression (`VirtualPetDashboard`)** | 6/10 | 4/10 | 4/10 | 1/10 | 6/10 | 4/10 | 5/10 | **4.3** | Stat sidebar is readable, and Train hits the API, but clicking Train produces zero stage animation, skills are non-interactive text cards, and `setCreatures([updated])` wipes out any second/third owned creature in state. |
| **5. Evolution System (`handleEvolve`)** | 2/10 | 2/10 | 3/10 | 1/10 | 4/10 | 2/10 | 3/10 | **2.4** | Only a button and a Snackbar toast exist. There is no evolution ceremony, `evolution_line` is never rendered, and evolving does not upgrade the creature's visual artwork. |
| **6. Battle System (`BattleArenaStage`)** | 4/10 | 2/10 | 2/10 | 3/10 | 5/10 | 2/10 | 3/10 | **3.0** | One-click auto-resolve with a `1.1s` delay. Player cannot pick skills; opponent is always hardcoded to `Bạch Hổ Hắc Ám` with a fallback grey blob sprite; HP bars are hardcoded (`100%` and `480 HP`); client crit/damage popup is random and disconnected from the server log. |
| **7. Collection, Codex & Team (`SpeciesRosterGrid`)** | 2/10 | 1/10 | 1/10 | 1/10 | 2/10 | 1/10 | 2/10 | **1.4** | `fetchFullCatalog()` and `SpeciesRosterGrid.tsx` exist in files but are completely disconnected from `VirtualPetDashboard.tsx`. Players cannot view a codex or switch active creatures. |
| **8. Habitat & World (`LivingHabitatStage`)** | 4/10 | 3/10 | 2/10 | 3/10 | 5/10 | 2/10 | 2/10 | **3.0** | Only 1 grass gradient in active playground; `LivingHabitatStage.tsx` is unmounted; zero interactive biome props or habitat selection. |
| **9. Social Sanctuary (`SocialTamerHub`)** | 5/10 | 4/10 | 3/10 | 2/10 | 5/10 | 3/10 | 4/10 | **3.7** | Renders tamer cards with Cheer/Prank/Raid buttons, but hardcodes `element="fire"` on all tamer avatars, swallows errors silently, and offers no habitat visit or friendly battle view. |

---

## 3. Concrete Diagnosis of Gameplay & UX Problems (Part A3)

1. **The "Grey Blob Boss & Evolution" Bug (`CreatureVisual.tsx` line 140)**:
   - *Problem*: `BattleArenaStage.tsx` passes `speciesId="shadow_abyss_tiger"` (line 270), which does not exist in `CreatureVisual.tsx`'s `switch (speciesId)`. Consequently, **every single battle in the game is fought against a featureless grey circle-and-oval placeholder**. The exact same fallback happens when a tamer in `SocialTamerHub` or an evolved creature has a `species_id` outside the 5 starter IDs.
   - *Concrete Fix*: Implement bespoke modular SVG rigs for `shadow_abyss_tiger`, all evolved starter forms (`Tier 2` & `Tier 3`), and the expanded roster, plus an intelligent elemental-spirit generator fallback so no creature ever renders as a grey blob.

2. **One-Button "Fake Turn-Based" Combat (`BattleArenaStage.tsx` lines 67–110)**:
   - *Problem*: Despite the header claiming *"⚔️ Đấu Trường Nguyên Tố (Turn-Based PvE)"*, the player never takes a turn or clicks any of their creature's awakened skills (`activeCreature.skills`). Worse, line 74 rolls `const isCrit = Math.random() > 0.6;` on the client before calling the server, displaying a fake damage number while the player's HP bar stays frozen at `100%`.
   - *Concrete Fix*: Add an interactive **Skill Command Bar** (Basic Attack, Elemental Skill, Ultimate Skill, Defend/Switch) and a **Turn Playback Sequencer** that parses each turn from `combat_log` / structured turn events, animating both the player's lunge/skill VFX and the opponent's counter-attack with real HP bar interpolation.

3. **Disconnected Care & Ephemeral Economy (`VirtualPetDashboard.tsx` lines 54, 217)**:
   - *Problem*: Feeding, playing ball, and petting in `InteractivePlaygroundStage` trigger `onBondGain(amt)`, which only calls `setToastMessage(...)` without updating `activeCreature.bond` or calling an API. Similarly, `coins` starts at `250` on every reload. Players quickly realize their care actions and coin rewards disappear on F5 refresh.
   - *Concrete Fix*: Persist care/bond actions to the backend (or sync with a deterministic local+server state reconciler) and immediately increment `activeCreature.bond` and XP in UI state with floating `+Bond` badge animations.

4. **Sleeping With Wide-Open Eyes & Missing Eating/Playing Animations (`InteractivePlaygroundStage.tsx` lines 480–496)**:
   - *Problem*: `CreatureVisual.tsx` has no `mood` or `state` prop! When the player puts `ember_wolf` or `storm_hawk` to sleep, `"Zzz..."` floats above its head, but its eyes stay wide open and its body keeps doing the aggressive `battlePulse` bob. Furthermore, `state === 'eating'` and `state === 'playing'` fall through to `animation: 'none'` on line 485.
   - *Concrete Fix*: Pass `state` (`'idle' | 'walking' | 'running' | 'sleeping' | 'happy' | 'eating' | 'playing' | 'attacking' | 'hurt' | 'victory'`) into `CreatureVisual.tsx` so eyes close during sleep, happy arcs (`^ ^`) appear when petted, and head-chomp/play-flip keyframes run during eating and playing.

5. **Single-Creature Lockout & Unmounted Sibling Components**:
   - *Problem*: `VirtualPetDashboard.tsx` only shows `creatures[0]`, and `SpeciesRosterGrid.tsx`, `LivingHabitatStage.tsx`, and `MiniGameHub.tsx` sit unused in the folder.
   - *Concrete Fix*: Expand the dashboard tabs to 5 cohesive views (`🏡 Khu Bảo Tồn (Habitat)`, `⚔️ Đấu Trường (Arena)`, `📖 Bộ Sưu Tập & Đội Hình (Codex & Team)`, `🎮 Thử Thách Mini-Game (Trials)`, `🌍 Giao Lưu (Social)`), mounting and upgrading the existing components instead of duplicating them.

6. **Bilingual UI Inconsistency**:
   - *Problem*: `InstantStarterSelection.tsx` and `SocialTamerHub.tsx` are hardcoded in English, while `VirtualPetDashboard.tsx`, `InteractivePlaygroundStage.tsx`, and `BattleArenaStage.tsx` are hardcoded in Vietnamese—even though the global `Layout.tsx` has a `VI / EN` language switcher (`useLanguage()`).
   - *Concrete Fix*: Connect all Pet World components to `useLanguage()` (`lang === 'vi' | 'en'`) so switching `VI / EN` in the topbar translates all creature names, titles, skills, and UI labels seamlessly.

---

## 4. Prioritized Improvement Roadmap (Part N)

All tasks below distinguish **Code Changes** vs. **Art/SVG Asset Additions**, respect the existing React 18 + MUI + Vite + FastAPI/REST architecture, and preserve guest progress and Love Lab isolation.

### Priority 1 — Core Experience & Broken Loop Fixes (Immediate Impact)

| Task ID | Task Name | Current Problem | Proposed Solution | Affected Files | Frontend / Backend / DB / Asset Impact | Dependencies | Complexity | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| **P1-1** | **Fix `CreatureVisual` State Rigging & Boss SVG** | `shadow_abyss_tiger` renders as a grey blob; creatures sleep with open eyes; only `fire`/`lightning` have elemental auras; `eating`/`playing` have no animation. | Upgrade `CreatureVisual.tsx` to accept `state`, `mood`, and `evolutionTier` props; add eye-state switching (normal, blink, happy, sleep, hurt); add elemental auras for all 8+ elements; add bespoke SVG for `shadow_abyss_tiger`. | `CreatureVisual.tsx`, `InteractivePlaygroundStage.tsx`, `BattleArenaStage.tsx` | **FE:** Code + SVG props<br>**BE/DB:** None<br>**Assets:** 6 upgraded multi-group SVG rigs | None | **M** | `shadow_abyss_tiger` renders a distinct white-and-void tiger; sleeping creatures close their eyes; all elements show subtle GPU-friendly auras; eating/playing animate visibly. |
| **P1-2** | **Interactive Turn-by-Turn Battle Playback & Skill Bar** | PvE Arena resolves in 1 click with hardcoded HP (`100%` / `480`), random client crit text, and static opponent. | Add Skill Selection bar (`creature.skills`), parse `combat_log` into turn steps, animate both player and opponent attacks/hits/damage numbers sequentially, and drive HP bars from actual combat math. | `BattleArenaStage.tsx`, `CreatureVisual.tsx`, `petSoundFx.ts` | **FE:** State machine & VFX layer<br>**BE:** Optional structured `turns[]` in `/battle/pve` (fallback parser for `combat_log: string[]`)<br>**DB:** None | P1-1 | **L** | Player can trigger skills; player and opponent both lunge, cast elemental VFX, flinch on hit, and animate accurate HP bar reductions before Victory/Defeat banner. |
| **P1-3** | **Real Bond/Care Persistence, Touch Drag & Error Feedback** | Playground care only shows a toast (`activeCreature.bond` never changes); drag-and-drop fails on mobile touchscreens; API errors fail silently. | Update `activeCreature.bond` in state and sync with backend; convert mouse drag handlers to unified **Pointer Events** (`onPointerDown`/`Move`/`Up`); add visible error alerts/retry banners. | `VirtualPetDashboard.tsx`, `InteractivePlaygroundStage.tsx`, `battlePetsApi.ts` | **FE:** Pointer events & state sync<br>**BE:** Care/bond endpoint or training sync<br>**DB:** Persist `bond` & `coins` | None | **M** | Petting/feeding increments `Thân thiết (Bond)` counter in top banner and persists across refresh; dragging works on mobile viewports (`320px+`); failed requests show user-safe feedback. |
| **P1-4** | **Mount Upgraded Codex, Team Switcher & Mini-Game Hub** | `fetchFullCatalog()`, `SpeciesRosterGrid.tsx`, and `MiniGameHub.tsx` are dead code; players are locked to `creatures[0]`. | Add **Codex & Team** tab (calling `fetchFullCatalog()`, showing owned vs. locked silhouettes, allowing active creature switching & new adoption) and **Mini-Game Trials** tab (mounting upgraded `MiniGameHub.tsx` with moving targets). | `VirtualPetDashboard.tsx`, `SpeciesRosterGrid.tsx`, `MiniGameHub.tsx` | **FE:** UI composition & state preservation (`setCreatures` updates by ID instead of overwriting array)<br>**BE/DB:** Existing `/catalog` & `/my-creatures` | P1-1 | **M** | Player can view full creature catalog, adopt/switch between multiple owned creatures without losing others, and play moving-target mini-games for XP/Coins. |

---

### Priority 2 — Creature Roster Diversity & Visual Unification (Categories C1–C8)

| Task ID | Task Name | Current Problem | Proposed Solution | Affected Files | Frontend / Backend / DB / Asset Impact | Dependencies | Complexity | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| **P2-1** | **Unify & Upgrade the 8 Legacy Cozy Pets into Battle Roster** | 8 charming SVGs in `PetAvatar.tsx` (`cat_tuxedo`, `dog_shiba`, `rabbit_cloud`, `capybara_cozy`, `owl_night`, `axolotl_pink`, `frog_tree`, `dragon_ember`) are orphaned. | Port and upgrade all 8 species into `CreatureVisual.tsx` with full elemental affinities, combat roles, signature skills, and tier evolutions as part of **C1 (Cute)**, **C3 (Fantasy)**, **C6 (Aquatic)**, and **C8 (Mechanical)**. | `CreatureVisual.tsx`, `battlePetsApi.ts`, backend catalog seed | **FE:** Asset port & rig upgrade<br>**BE/DB:** Add 8 species definitions to `/battle-pets/catalog`<br>**Assets:** 8 combat-ready SVG rigs | P1-1, P1-4 | **M** | All 8 legacy pets appear in the Battle Pet Codex with elements, roles, skills, and battle animations, expanding the playable roster from 5 to 14 immediately. |
| **P2-2** | **Wave 1 Roster Expansion (+18 Creatures across C1–C8)** | Missing Insects (C5), Dark/Mysterious (C7), Mechanical (C8), Aquatic (C6), and Rarity tiers (`Common` to `Mythical`). | Add `category`, `rarity`, `personality`, and `locomotion` fields to `BattleSpecies`; implement 18 flagship creatures from `BATTLE_PET_CREATURE_ROSTER_AUDIT.md` (covering all 8 categories and 7 rarity tiers). | `battlePetsApi.ts`, `CreatureVisual.tsx`, `SpeciesRosterGrid.tsx` | **FE:** Type expansion + modular SVG chunks<br>**BE/DB:** Seed catalog with rarity/category metadata<br>**Assets:** 18 multi-group SVG rigs | P2-1 | **L** | Catalog displays 32+ distinct creatures filterable by Category (`Cute`, `Beast`, `Mythic`, `Elemental`, `Insect`, `Aquatic`, `Dark`, `Mecha`), Element, Role, and Rarity. |
| **P2-3** | **Bilingual Localization (`VI / EN`) Integration** | Half the UI is English and half is Vietnamese, ignoring the global `useLanguage()` context. | Create `src/features/pet-world/i18n/petWorldTranslations.ts` and connect all Pet World screens and creature descriptions to `useLanguage()`. | All `src/features/pet-world/**/*.tsx` files | **FE:** Localization dictionary<br>**BE/DB/Assets:** None | None | **S** | Toggling `VI / EN` in the DevNexus topbar switches all Pet World tabs, buttons, habitats, and creature speech bubbles between Vietnamese and English. |

---

### Priority 3 — Advanced Animations, Locomotion & Evolution Ceremony

| Task ID | Task Name | Current Problem | Proposed Solution | Affected Files | Frontend / Backend / DB / Asset Impact | Dependencies | Complexity | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| **P3-1** | **7 Locomotion Archetypes & Species Idle Behaviors** | Every creature waddles with the same `±4deg` `petWobble` and has zero species-specific idle variations. | Implement the 7 Locomotion CSS/SVG profiles (`prowl`, `stomp`, `glide`, `slither`, `bounce`, `levitate`, `thruster`), automatic eye-blinking (`4.2s`), and cursor look-at tracking. | `InteractivePlaygroundStage.tsx`, `CreatureVisual.tsx` | **FE:** Animation state machine & CSS keyframes<br>**BE/DB:** None<br>**Assets:** Sub-group `<g>` IDs on SVGs | P1-1 | **M** | Birds/dragons flap wings while gliding; serpents slither; slimes/bunnies hop in parabolic arcs; golems stomp heavily; creatures blink and track cursor. |
| **P3-2** | **Evolution Ceremony Modal & Tier 2/3 Visual Awakening** | Evolution only shows a text Snackbar and never changes the creature's appearance. | Build `EvolutionCeremonyModal.tsx` (5-stage transformation sequence with silhouette reveal & stat comparison card) and add Tier 2 (`Awakened`) & Tier 3 (`Ascended`) visual crests/armor/wings to `CreatureVisual.tsx`. | `VirtualPetDashboard.tsx`, `CreatureVisual.tsx`, `EvolutionCeremonyModal.tsx` (new) | **FE:** Modal component + Tier visual layers<br>**BE/DB:** Existing `/evolve/{id}` endpoint<br>**Assets:** Tier 2 & Tier 3 visual upgrades | P1-1 | **L** | Evolving a Lv.5+ creature triggers a dramatic 4.5s skippable transformation ceremony and permanently upgrades the creature's visual silhouette and aura. |

---

### Priority 4 — Living Habitats, Multi-Creature Companions & Social Visits

| Task ID | Task Name | Current Problem | Proposed Solution | Affected Files | Frontend / Backend / DB / Asset Impact | Dependencies | Complexity | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| **P4-1** | **8 Interactive Elemental Sanctuaries (Biomes)** | Playground only has 1 static grass gradient with zero interactive props. | Upgrade and merge `LivingHabitatStage.tsx` into `InteractivePlaygroundStage.tsx` to support 8 selectable habitats (`Forest Base`, `Volcanic Den`, `Ice Cave`, `Sky Island`, `Crystal Cave`, `Abyssal Reef`, `Ancient Ruins`, `Shadow Realm`), each with ambient weather and 2 clickable stage props. | `InteractivePlaygroundStage.tsx`, `LivingHabitatStage.tsx` | **FE:** Biome renderer & interactive props<br>**BE/DB:** Optional `habitat_theme` preference persistence<br>**Assets:** 8 SVG/CSS layered biome backdrops | P1-3 | **M** | Player can switch between 8 habitats; creatures react to biome affinity (e.g., swimming in Reef, playing near Magma vents); clicking biome props triggers animations and daily discoveries. |
| **P4-2** | **Multi-Creature Habitat Companionship** | Only 1 creature is visible in the habitat even when the player owns several. | Render up to 2 additional owned team creatures roaming the background/midground of the habitat, triggering periodic greeting, chase, and nap-together vignettes. | `InteractivePlaygroundStage.tsx`, `VirtualPetDashboard.tsx` | **FE:** Multi-agent position loop<br>**BE/DB:** None (uses `creatures` array from `/my-creatures`) | P1-4, P3-1 | **M** | Owning 2–3 creatures displays them together in the habitat; creatures periodically greet, play tag, or rest near each other without hurting 60 FPS performance. |
| **P4-3** | **Sanctuary Visits & Safe Shadow Duels (`SocialTamerHub`)** | Social tab forces `element="fire"` on all avatars, cannot visit habitats, and "Raid" lacks griefing safeguards. | Fix tamer avatar element mapping, add **"Visit Sanctuary"** modal (showing the tamer's habitat theme + creature), and convert **"Raid"** into a **Friendly Shadow Duel** in the Arena with system-banked rewards. | `SocialTamerHub.tsx`, `BattleArenaStage.tsx` | **FE:** Visit modal & duel trigger<br>**BE/DB:** Safe reward cap & target balance protection | P1-2, P4-1 | **M** | Players can visit another tamer's sanctuary, take a duo snapshot, and fight a friendly shadow duel against their defense creature. |

---

### Priority 5 — Long-Term Expansion (Wave 2 Roster, Boss Raids & Seasonal Events)

| Task ID | Task Name | Current Problem | Proposed Solution | Affected Files | Frontend / Backend / DB / Asset Impact | Dependencies | Complexity | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| **P5-1** | **Wave 2 Full 56-Creature Roster Completion & Branching Evolutions** | Remaining candidate creatures from the 56-creature design plan and alternate mystic evolution branches. | Complete the remaining 24 creature rigs (`#33–#56`), add branching evolution choices at Tier 3 (e.g., `Solar Kitsune` vs. `Nine-Tail Mystic Kitsune`), and add Prismatic/Starlight rare variants. | `CreatureVisual.tsx`, catalog data | **FE/BE/Assets:** 24 SVG rigs + branch selector UI | P2-2, P3-2 | **XL** | All 56 creatures and branching evolution paths are playable and discoverable in the Codex. |
| **P5-2** | **World Map Exploration & Regional Boss Stages** | PvE has only 1 generic wild fight. | Add an Exploration Map with 8 Biome Stages (Normal Wild, Elite Guardian, Regional Boss) with first-clear rewards and creature egg drops. | `BattleArenaStage.tsx`, `ExplorationMapStage.tsx` (new) | **FE:** Stage selector & boss mechanics<br>**BE/DB:** Stage progress & egg hatching | P1-2, P4-1 | **XL** | Players progress across 8 biome stages, unlocking new wild creatures and boss trophies. |
| **P5-3** | **Automated Vitest & Playwright Verification Suite** | Zero unit or E2E tests exist for `/pet-world`. | Add Vitest component tests for starter adoption, playground interactions, codex filtering, and battle playback, plus Playwright E2E and `320px` mobile reflow & `@axe-core/playwright` accessibility checks. | `src/features/pet-world/__tests__/`, `tests/pet-world.spec.ts` | **FE:** Test suite only | P1-1..P1-4 | **M** | `npm test` and `npm run test:e2e` verify all Pet World flows, keyboard navigation, and 320px responsiveness with zero console errors. |

---

## 5. Implementation Dependency Graph

```mermaid
flowchart TD
    P1_1["P1-1: CreatureVisual State Rigging, Eye States & Boss SVG"] --> P1_2["P1-2: Interactive Turn-Based Battle & Skill VFX"]
    P1_1 --> P1_4["P1-4: Mount Codex, Team Switcher & Mini-Game Hub"]
    P1_1 --> P2_1["P2-1: Port & Upgrade 8 Legacy Cozy Pets to Battle Roster"]
    P1_1 --> P3_1["P3-1: 7 Locomotion Archetypes & Species Idle Behaviors"]
    P1_1 --> P3_2["P3-2: Evolution Ceremony Modal & Tier 2/3 Visuals"]

    P1_3["P1-3: Bond/Coin Persistence, Mobile Touch Drag & Error UI"] --> P4_1["P4-1: 8 Interactive Elemental Sanctuary Biomes"]
    
    P1_4 --> P2_2["P2-2: Wave 1 Roster Expansion (+18 Creatures across C1-C8)"]
    P2_1 --> P2_2
    P2_3["P2-3: VI / EN Bilingual Localization"] --> P2_2

    P1_4 --> P4_2["P4-2: Multi-Creature Habitat Companionship"]
    P3_1 --> P4_2

    P1_2 --> P4_3["P4-3: Sanctuary Visits & Friendly Shadow Duels"]
    P4_1 --> P4_3

    P2_2 --> P5_1["P5-1: Wave 2 Full 56-Creature Roster & Branching Evolutions"]
    P3_2 --> P5_1
    P1_2 --> P5_2["P5-2: 8-Biome Exploration Map & Boss Stages"]
    P4_1 --> P5_2
    P1_4 --> P5_3["P5-3: Vitest & Playwright E2E + Accessibility Suite"]
```
