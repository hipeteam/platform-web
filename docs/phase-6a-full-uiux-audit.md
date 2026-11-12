# Phase 6A — Full System UI/UX Audit

**Status:** Investigation complete (documentation only)  
**Scope:** Entire existing web game UI/UX in `C:\laragon\www\devnexus-frontend` as observed in repository and provided screenshots  
**Production code changes:** 0 (audit performed read-only; documentation artifacts added separately)

## 1. Executive Summary

- The frontend is a Vite + React 18 + TypeScript + MUI application with React Router lazy routes, TanStack Query, Axios, and a large Anima Arena feature surface (campaign, sanctuary, beasts/codex, gacha, combat, PvP, slither).
- Strongest platform foundations: shared layout shell, theme/token system, lazy routing, error boundaries/fallbacks, and clear separation of immersive game routes from global chrome.
- Highest-risk UX areas are concentrated in **Anima Arena combat, sanctuary/habitat management, and beast collection/detail/formation flows**, where dense stateful UIs, many competing CTAs, and layered visual/gameplay feedback increase cognitive load and likely responsive/performance pressure. **NOT BENCHMARKED** for runtime performance.
- Platform utility/admin pages (releases, extension/table tools, account, hubs) are generally coherent but vary in information density and task hierarchy; several feature areas (Daylight, Love Lab studios/public view, AI Hub subpages, Faction Survival, prototypes, Slither internals) require deeper focused audits.
- Recommended overall direction: **"Mythic Tactical Menagerie"** — a cohesive creature-collector tactical RPG visual system that preserves game fantasy while clarifying hierarchy, reducing noise, and standardizing reusable UI patterns across 2D, 2.5D, and 3D surfaces.

## 2. Current UI Architecture

### Entry and composition
- `src/main.tsx`: mounts React app in `StrictMode`.
- `src/App.tsx`: composes `QueryClientProvider`, `AuthProvider`, `AiHubAuthProvider`, `AiHubWorkspaceProvider`, `ThemeProviderWrapper`, `LanguageProviderWrapper`, global `AccountSaveConflictDialog`, `CssBaseline`, `AppErrorBoundary`, and `RouterProvider` with `LinearProgress` suspense fallback.
- `src/routes/app-router.tsx`: lazy-loaded route tree under shared `Layout` with `RouteErrorPage` error element and `NotFoundPage` catch-all.

### Navigation and shell
- `src/components/Layout.tsx`: glass topbar (active module chip, quote area on large screens, language/theme/account controls), floating desktop sidebar, mobile bottom nav; suppresses global chrome for immersive routes (`/anima-arena*`, `/games/faction-survival`).
- Route redirects/aliases observed: `/birdie-bash` -> `/games/birdie-bash`, `/arena` -> Anima Arena, `/tablesnap` -> Table Schema.

### Styling and theming
- `src/theme.ts`: MUI theme (light/dark), responsive typography scale, component overrides (buttons/cards/papers/chips/tables/text fields/dialogs/tooltips/alerts/progress), reduced global glow emphasis.
- `src/lib/design-tokens.ts`: surface/border/shadow/glow/game palette/motion tokens.
- `src/index.css`: base resets, font stack, scrollbar styling, global overflow-x handling.

### Data/UI state patterns
- TanStack Query used in platform pages (e.g. releases/extensions) and providers in app root.
- Axios client/service layers exist (e.g. `src/services/api.ts`, feature APIs); detailed endpoint-by-screen mapping outside audited scope for some features.
- Anima Arena relies heavily on local feature services/state (`beastInventoryService`, combat/gacha/campaign services) with `localStorage` persistence keys documented in baseline.

### Presentation/rendering surfaces
- MUI/React DOM for platform and game UI.
- Canvas/SVG/Three.js-related feature components present in Anima Arena and effects/daylight areas (e.g. campaign 2D/3D map components, atmospheric canvases). Actual runtime mounting depends on route/state. **NOT BENCHMARKED**.

## 3. Screen Inventory

Inventory derived from routes, page/feature components, and repository structure.

| Screen | Route(s) | Category | Evidence |
|---|---|---|---|
| Global Layout / Navigation Shell | `*` via `Layout` (non-immersive) | Global | `src/components/Layout.tsx`, `src/routes/app-router.tsx` |
| Not Found / Route Error | `*` (404), route `errorElement` | Global | `src/pages/RouteErrorPage.tsx` |
| Daylight (Home / Daily Rhythm) | `/`, `/daylight` | Main / Home | `src/features/daylight/pages/DaylightPage.tsx`, `src/routes/app-router.tsx` |
| Game Hub | `/games`, `/games/birdie-bash`, `/birdie-bash` | Other | `src/features/game-hub/GameHubPage.tsx`, router |
| Extension Hub | `/hub` | Other | `src/pages/ExtensionHubPage.tsx` |
| TableSnap / Table Schema Page | `/table-schema`, `/tablesnap` | Other | `src/pages/TableSchemaPage.tsx` |
| Backlog2Redmine Release Page | `/backlog2redmine` | Other | `src/pages/Backlog2RedminePage.tsx` |
| Life Guide | `/life-guide` | Other | `src/pages/LifeGuidePage.tsx` |
| Love Lab Dashboard (Admin-gated) | `/love-lab` | Other | `src/features/love-lab/LoveLabDashboard.tsx`, router guard |
| Love Lab Public Experience View | `/love-lab/view/:slug` | Other | `src/features/love-lab/PublicExperienceView.tsx` |
| User Account / Profile & Security | `/account` | Global | `src/pages/UserAccountPage.tsx` |
| AI Hub Login | `/admin/login` | Other | `src/features/ai-hub/pages/AiHubLoginPage.tsx` |
| AI Hub Admin Dashboard & Subpages | `/admin/ai-hub*` (9 child routes) | Other | `src/features/ai-hub/pages/*`, router |
| Anima Arena — Campaign / World Map | `/anima-arena`, `/arena` | Campaign | `src/pages/AnimaArenaPage.tsx`, `CampaignIslandMap.tsx` |
| Anima Arena — Sanctuary / Habitats | `/anima-arena/sanctuary` | Chapter / Sanctuary | `BeastSanctuary.tsx` |
| Anima Arena — Beast Collection / Codex & Detail | `/anima-arena/beasts` | Creature / Codex | `BeastSanctuary.tsx` (roster view), `BeastDetailPanel.tsx` |
| Anima Arena — Gacha / Summon & Shop | `/anima-arena/gacha` | Gacha | `BeastGachaModal.tsx` |
| Anima Arena — Combat Arena | `/anima-arena/combat`, `/arena` | Combat | `BeastArenaGame.tsx`, arena stage components |
| Anima Arena — PvP Lobby & Duel | `/anima-arena/pvp` | PvP | `RealtimePvpPanel.tsx`, `PvpDuelArena.tsx` |
| Anima Arena — Slither Arena | `/anima-arena/slither` | Other | `SlitherArena.tsx` (lazy route) |
| Faction Survival Warfare | `/games/faction-survival` | Other | router; page/component details INVESTIGATE |
| Dev Prototype — Art | `/__prototypes/faction-survival-art` (DEV) | Other | router (DEV guard) |
| Dev Prototype — Map Blockout | `/__prototypes/faction-survival-map` (DEV) | Other | router (DEV guard) |
| Dev Prototype — HUD | `/__prototypes/faction-survival-hud` (DEV) | Other | router (DEV guard) |

## 4. Navigation Audit

### Global platform navigation
- Desktop: fixed left floating sidebar with icon-only module entries and bottom preferences (language/theme). Top sticky bar shows active module chip, optional quote, account menu.
- Mobile: bottom nav bar with icon+short label; top bar retains brand/account controls.
- Strengths: consistent entry points, immersive suppression for full-screen game routes.
- Issues: three navigation representations (sidebar/top chip/bottom nav) can diverge in labeling emphasis; active detection logic is path-prefix based and may conflate related areas (e.g. games/anima-arena grouping).

### In-product / game navigation
- Anima Arena has internal tabs/routes (`campaign`, `sanctuary`, `beasts`, `gacha`, `combat`, `pvp`, `slither`) inside a dedicated game HUD bar with resources and utility actions.
- Strengths: addressable deep links for key modes; exit to home available.
- Issues: high density in top HUD (tabs + resources + actions + account) risks crowding and unclear priority, especially on small widths.

### Access/guard behavior
- Love Lab route guarded for member role; AI Hub admin area protected by `ProtectedAiHubRoute`.
- Account page provides explicit unauthenticated gate UI.

## 5. Design Language Audit

### Colors
- Platform: blue/teal accents on dark navy or light slate backgrounds; glass surfaces with semi-transparent borders.
- Anima Arena: saturated game palette (gold/gems/stamina/shards, rarity/element colors, gradients, glows) over dark textured backgrounds.
- Observation (screenshots): Sanctuary and Codex show strong fantasy/game styling with high-contrast accents and dense colored controls; consistency with non-game platform pages is intentionally lower but can feel fragmented.

### Typography
- Inter-based scale from theme with responsive clamp headings; game screens frequently use bold/caption-heavy labels and custom font sizes.
- Risk: small caption text and dense numeric/stat labels in game panels may reduce legibility on mobile.

### Components and surfaces
- Platform pages favor MUI cards, chips, alerts, tables, and accordions.
- Game flows use custom compositions (HUD bars, tabs, map canvases, creature cards, formation boards, modal/reward overlays) with mixed MUI and bespoke styling.
- Effects: backdrop blur, shadows, gradients, glow accents, and animated elements appear across shell and game UI.

### Consistency assessment
- **Within platform utility pages:** generally good.
- **Across platform vs Anima Arena:** mixed by necessity but lacking a unified tokenized game design system for spacing, CTA hierarchy, and icon semantics.

## 6. Component Reuse Audit

See `docs/phase-6a-component-matrix.json` for full inventory.

Highlights:
- **Good/Keep:** theme-token foundation, route/loading patterns, campaign map modules, tactical formation board core.
- **Mixed/Unify:** Layout navigation semantics, buttons/CTAs, chips/badges, tabs, alerts/feedback, combat HUD patterns.
- **Mixed/Specialize:** card surfaces (platform vs game), dialogs/modals (standard vs game flows), creature presentation variants, atmospheric effects.

No component refactors performed.

## 7. Information Hierarchy Audit

### Global Layout / Navigation Shell
- Primary: current module context and navigation target selection.
- Secondary: language/theme/account controls.
- Tertiary: quote/ambient branding.
- Noise: simultaneous multiple navigation affordances for same destinations.
- Primary CTA: navigate to desired module.
- Current Problem: competing chrome elements reduce clarity/content area.
- Recommended Direction: prioritize active destination and one clear control cluster per viewport.

### Daylight (Home / Daily Rhythm)
- Primary: daily hero/context (time/weather/sky) and key daily utilities.
- Secondary: weather/forecast details and goals/wellness cards.
- Tertiary: atmospheric visuals and supporting metadata.
- Noise: animated background layers when information density is high.
- Primary CTA: interact with daily utility cards (goals/water/location/weather refresh as applicable).
- Current Problem: full hierarchy/state audit incomplete.
- Recommended Direction: keep atmosphere subordinate to actionable daily modules. **INVESTIGATE**.

### Anima Arena — Campaign / World Map
- Primary: selected stage/node status and start action.
- Secondary: map progression, region/node context, rewards/team preview.
- Tertiary: decorative terrain/landmarks/resource HUD.
- Noise: simultaneous HUD tabs/resources and dense map visuals.
- Primary CTA: launch selected unlocked stage.
- Current Problem: selection context and launch CTA compete with exploration chrome.
- Recommended Direction: make selected-node panel and start CTA the dominant focal pair.

### Anima Arena — Sanctuary / Habitats (screenshot + source)
- Primary: habitat state and core care/collection decision.
- Secondary: active beast status, biome tabs, rewards/unlock progress.
- Tertiary: roaming creatures, labels, ambient effects.
- Noise: overlapping bubbles, badges, multiple bottom actions, decorative layers.
- Primary CTA: unclear (collect AFK, feed, pet, unlock, upgrade, or navigate).
- Current Problem: too many simultaneous actions and visual signals.
- Recommended Direction: single-context task focus with progressive disclosure.

### Anima Arena — Beast Collection / Codex & Detail (screenshot + source)
- Primary: selected beast identity and next upgrade/equip decision.
- Secondary: stats, skills/passive, stars/level/bond/runes, team/formation context.
- Tertiary: filters/search chips, codex metadata, visual flourishes.
- Noise: dense iconography, repeated badges, and parallel action buttons.
- Primary CTA: context-dependent (select beast, train/evolve/equip, or set team) but not singular.
- Current Problem: master-detail and action hierarchy are compressed.
- Recommended Direction: explicit split views and prioritized progression actions.

### Anima Arena — Gacha / Summon & Shop
- Primary: summon action (1x/10x) or shop purchase decision.
- Secondary: pity/rates/resources/results.
- Tertiary: celebratory animations and flavor.
- Noise: dense result visuals and informational overlays.
- Primary CTA: perform summon or confirm purchase.
- Current Problem: action, rates, and results can compete for focus.
- Recommended Direction: stage-based flow (inform -> act -> reveal -> next).

### Anima Arena — Combat Arena
- Primary: current turn actor, available actions, and target outcome.
- Secondary: unit HP/status/energy, turn order, combat log/VFX cues.
- Tertiary: environment art and decorative effects.
- Noise: simultaneous overlays, floating text, and multiple panels.
- Primary CTA: choose/confirm skill and target (or proceed after result).
- Current Problem: decision-critical information can be obscured in a dense real-time/tactical presentation.
- Recommended Direction: stabilize HUD zones and reduce non-essential motion during decision windows.

### Anima Arena — PvP Lobby & Duel
- Primary: matchmaking/room readiness or in-duel action.
- Secondary: connection/ELO/opponent info, formation/team setup.
- Tertiary: history/invite metadata.
- Noise: multiple async status messages and controls in one surface.
- Primary CTA: connect/queue/join/start or submit duel action.
- Current Problem: state transitions and primary actions are not always visually dominant.
- Recommended Direction: stepwise state screens with persistent status strip.

### Platform Utility Pages (Game Hub, Extension Hub, TableSnap, Backlog2Redmine, Account, Life Guide)
- Primary: page-specific task (launch, manage release, install/compare, update profile/security).
- Secondary: metadata, history, supporting docs.
- Tertiary: marketing copy/chips/badges.
- Noise: dense multi-section pages (especially TableSnap).
- Primary CTA: varies by page; generally clear but can be diluted by secondary actions.
- Current Problem: information density and long-scroll sections on some pages.
- Recommended Direction: task-first headers and progressive disclosure.

## 8. User Flow Audit

### Creature flow
`Home (/) -> /games -> /anima-arena (campaign) -> /anima-arena/beasts (roster/detail) -> /anima-arena/combat -> result modal/return`
- Findings (source): routes and in-game navigation/actions exist; transitions depend on in-page state and buttons.
- Risks: context loss between sanctuary/roster/combat, multiple entry points to team management, modal-heavy progression.
- Clarity: next action often available but not always singular.

### Gacha flow
`Home/Games -> /anima-arena/gacha -> summon action -> reveal/results -> beast management (beasts/sanctuary)`
- Findings: dedicated gacha route and modal/service logic present.
- Risks: post-pull next-step CTA (view in collection, equip, continue summoning) needs verification for consistency.
- Errors/rates/pity: represented in component logic; UI clarity should be validated in focused pass.

### Evolution flow
`/anima-arena/beasts or sanctuary detail -> evolve action -> confirmation/result -> updated detail`
- Findings: evolution actions/cost checks present in `BeastDetailPanel`/services.
- Risks: action clustered with other upgrades; confirmation/result feedback prominence requires runtime verification.

### PvP flow
`/anima-arena/pvp -> connect/lobby/room or queue -> match -> result/rating update`
- Findings: realtime panel, matchmaking/room/invite states, duel component integration present.
- Risks: complex async states, reconnect/offline handling, and formation readiness may confuse sequencing.

### Additional observed flows
- Campaign progression: map node select -> dispatch/start combat -> reward/continue.
- Slither mode toggle: beast mode <-> `/anima-arena/slither` with last-path restoration.

## 9. Responsive Audit

- **Global shell:** responsive sidebar/bottom nav behavior implemented; sticky header and max-width containers can reduce viewport on small devices.
- **Daylight:** responsive grids/cards in `DaylightPage`; full behavior across 320px/landscape **INVESTIGATE**.
- **Utility pages:** mostly responsive MUI grids/stacks; TableSnap/Backlog2Redmine include tables/accordions with potential horizontal overflow on narrow screens.
- **Anima Arena immersive screens:** full-height layouts (`100dvh`), dense HUDs, absolute-positioned habitat elements, canvases/maps, and modal dialogs present **high clipping/overflow/tap-target risks** on mobile.
- **Screenshots evidence:** Codex modal and Sanctuary show dense desktop-oriented compositions; mobile adaptation cannot be confirmed from screenshots/source alone. **INVESTIGATE** for runtime.

## 10. Performance / Visual Complexity Audit

No runtime profiling performed. **NOT BENCHMARKED**.

Potential hotspots (source-observed):
- **Three.js/3D/model surfaces:** Anima Arena campaign 3D prototype, beast visuals/models, possible combat/presentation 3D usage in feature components.
- **Canvas/effects:** atmospheric backgrounds, weather/daylight canvases, game animations/VFX/floating text.
- **Large stateful components:** `AnimaArenaPage.tsx`, `BeastSanctuary.tsx`, `BeastArenaGame.tsx`, `RealtimePvpPanel.tsx` contain extensive state/timers/event handling.
- **DOM density:** TableSnap test/playground and changelog sections; Anima Arena lists/grids/modals.
- **Animation load:** motion keyframes, continuous roaming/feedback effects, reveal/result animations.

Risk classification: combat/sanctuary/codex and realtime PvP = high risk; campaign/gacha/daylight = medium; static platform pages = low-medium.

## 11. Screen Classification

| Screen | Classification | Priority |
|---|---|---|
| Global Layout / Navigation Shell | POLISH | P2 |
| Not Found / Route Error | KEEP | P3 |
| Daylight (Home / Daily Rhythm) | INVESTIGATE | P2 |
| Game Hub | KEEP | P3 |
| Extension Hub | POLISH | P3 |
| TableSnap / Table Schema Page | POLISH | P2 |
| Backlog2Redmine Release Page | POLISH | P2 |
| Life Guide | KEEP | P3 |
| Love Lab Dashboard | INVESTIGATE | P2 |
| Love Lab Public Experience View | INVESTIGATE | P2 |
| User Account / Profile & Security | KEEP | P2 |
| AI Hub Login | INVESTIGATE | P2 |
| AI Hub Admin Dashboard & Subpages | INVESTIGATE | P2 |
| Anima Arena — Campaign / World Map | POLISH | P1 |
| Anima Arena — Sanctuary / Habitats | REDESIGN | P1 |
| Anima Arena — Beast Collection / Codex & Detail | REDESIGN | P1 |
| Anima Arena — Gacha / Summon & Shop | POLISH | P1 |
| Anima Arena — Combat Arena | REDESIGN | P0 |
| Anima Arena — PvP Lobby & Duel | POLISH | P1 |
| Anima Arena — Slither Arena | INVESTIGATE | P2 |
| Faction Survival Warfare | INVESTIGATE | P2 |
| Dev Prototypes (Art/Map/HUD) | INVESTIGATE | P3 |

## 12. Priority Matrix

### P0
- **Combat Arena:** decision-critical HUD/action clarity and viewport resilience are core gameplay risks.

### P1
- **Sanctuary / Habitats:** overloaded management surface and ambiguous primary actions.
- **Beast Collection / Codex & Detail:** dense master-detail/upgrade workflows.
- **Campaign / World Map:** progression and launch hierarchy polish.
- **Gacha / Summon & Shop:** action/reward flow clarity.
- **PvP Lobby & Duel:** async state and readiness flow clarity.

### P2
- **Global Layout / Navigation Shell:** cross-viewport consistency and chrome density.
- **Daylight, Account, TableSnap, Backlog2Redmine:** hierarchy/scanability and responsive verification.
- **Love Lab, AI Hub, Slither, Faction Survival:** focused implementation audits required.

### P3
- **Not Found / Route Error, Game Hub, Extension Hub, Life Guide, dev prototypes:** stable/low-impact or non-production surfaces.

## 13. Recommended Design Direction

**Direction name:** *Mythic Tactical Menagerie* — a premium creature-collector tactical RPG interface that feels alive and collectible without sacrificing combat readability.

### Design principles
- **Clarity before spectacle:** gameplay decisions (collect, prepare, fight, progress) always outrank decorative effects.
- **One primary action per state:** each screen/state exposes a dominant CTA with secondary actions progressively disclosed.
- **Shared system, distinct intensity:** platform pages stay restrained; Anima Arena uses richer fantasy materials while sharing tokens/components.

### System definition
- **Background language:** layered dark-to-deep color fields with subtle terrain/texture gradients; avoid busy full-screen noise behind dense controls.
- **Panels:** matte-glass or solid-elevated panels with clear edge contrast (`borderTokens`), 12–16px radii, consistent padding scale (8/12/16/24).
- **Cards:** two families — *content cards* (platform/info) and *entity cards* (creatures/stages/items) with standardized header/body/action slots.
- **Buttons:** primary filled CTA, secondary outlined, tertiary text; reserve glow/gradient for high-value game actions only.
- **Typography:** Inter/system scale with stronger size/weight contrast between title, key value, label, and helper text; minimum readable caption targets on mobile.
- **Spacing:** 4/8px base rhythm; increase separation between interactive clusters in combat/management screens.
- **Borders:** subtle neutral borders by default; semantic accent borders for selection, rarity, and active states (not color-only).
- **Glow:** sparse and meaningful (selection, rarity highlight, active turn, critical CTA); avoid stacking multiple glows.
- **Rarity:** consistent badge/frame treatment using `gamePalette.rarity` with icon/label text always present.
- **Element:** standardized element chips/icons (`gamePalette`/element config) with text labels and tooltip explanations.
- **Role:** consistent role badges/icons and placement in creature lists, detail, and formation slots.
- **Modal:** task-focused dialogs with clear title, summary, primary/secondary actions, and scroll-safe content; avoid stacked modals where possible.
- **Animation:** purposeful transitions (state change, reveal, feedback) with reduced-motion compliance; pause non-essential ambient motion during tactical decisions.
- **3D/2D/2.5D relationship:** 3D for hero presentation/showcase (sanctuary, previews, select map moments), 2D/2.5D for tactical readability (combat board/HUD, lists, codex, menus). Provide performant 2D/static fallbacks and stable layout when 3D is unavailable.

## 14. Recommended Phase 6 Roadmap

### Phase 6B — Combat HUD & Battle Flow Redesign (P0)
- Define combat screen states (ready, active turn, targeting, resolving, result) and stable HUD zones.
- Clarify skill/target affordances, turn/HP/status readability, and post-battle CTAs.
- Validate responsive behavior and reduced-motion paths. **No production change in 6A.**

### Phase 6C — Sanctuary & Creature Management Restructure (P1)
- Split habitat experience, creature roster/detail, and formation/team workflows into clearer task-focused layouts.
- Reduce simultaneous CTAs/overlays; standardize progression action patterns.

### Phase 6D — Campaign, Gacha, and PvP Flow Polish (P1)
- Improve campaign selection-to-launch hierarchy, gacha inform/act/reveal sequencing, and PvP lobby/state transitions.
- Unify game-shell HUD/resource/action patterns.

### Phase 6E — Platform Consistency & Responsive Hardening (P2/P3)
- Normalize navigation/chip/tab/button usage across platform pages.
- Address dense pages (TableSnap/admin) with progressive disclosure and responsive table strategies.
- Complete focused audits for Daylight, Love Lab, AI Hub, Slither, and Faction Survival.

## 15. Known Unknowns

- **Runtime behavior not verified:** many interaction states, modal stacks, animations, realtime flows, and error/empty/loading states require live execution.
- **Full implementation not audited in detail:** Daylight internal subviews beyond page composition, Love Lab studio builders and public view internals, AI Hub admin subpage internals, SlitherArena, Faction Survival gameplay UI, dev prototypes.
- **Responsive runtime:** 320px/mobile/tablet behavior for immersive canvases, maps, combat HUD, and dense modals is **INVESTIGATE**.
- **Performance:** render cost, FPS, memory, bundle/runtime impact of Three.js/canvas/animations/large lists are **NOT BENCHMARKED**.
- **Accessibility runtime:** keyboard/focus order, screen reader announcements, contrast in custom game surfaces, and reduced-motion compliance across all components not fully verified.
- **API/data states:** live backend payload variability, failure states, and latency handling not exhaustively traced per screen.
- **Screenshots:** visual observations only; do not confirm interactive/runtime behavior.

Where evidence was unavailable, this audit records `NOT FOUND IN CURRENT IMPLEMENTATION` or `INVESTIGATE` in matrices/details.

## 16. Conclusion

Phase 6A establishes a repository-backed UI/UX baseline showing a capable platform shell with a feature-rich but uneven Anima Arena experience. The primary product-quality risk is not missing features but **interaction clarity and hierarchy under complexity** in core creature-collection and combat loops. Subsequent phases should prioritize combat readability and creature-management restructuring while converging on a shared, token-driven "Mythic Tactical Menagerie" design system that preserves fantasy and improves usability, responsiveness, and maintainability.

**Stop condition:** Phase 6A documentation complete. No Phase 6B implementation performed.
