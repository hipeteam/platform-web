# UI implementation baseline

Updated for the full Beast Arena game space (`AnimaArenaPage`), dedicated game shell, multi-region campaign world map (2D topographic default + 3D diorama prototype), and internal game navigation routes.

## Scope and keep/delete list

- **Keep:** existing routes and game features, including `/`, `/daylight`, `/hub`, `/games`, `/games/birdie-bash`, `/games/faction-survival`, `/backlog2redmine`, `/anima-arena*`, `/arena`, and the existing admin and utility routes. Faction Survival Warfare files and behavior are out of scope and remain intact.
- **Delete:** Capital Flow Radar frontend routes (`/overview`, `/flows`, `/themes/:slug`, `/countries/vietnam`, `/graph`, `/evidence/:claimId`, `/research`), its navigation item, API/types/fixture/page code, and Capital Flow-specific documentation and build configuration. No backend endpoint or game code is deleted.
- **Scope isolation:** Global `Layout` (`src/components/Layout.tsx`) preserves its exact header, floating sidebar, and mobile bottom bar on all non-game routes. When the active pathname is inside the Anima Arena game space (`/anima-arena*` or `/arena`), `Layout` suppresses the global floating quote topbar, desktop sidebar, and mobile bottom bar so the dedicated Beast Arena game shell has full viewport space without overlapping floating controls.

## Verified frontend stack

Versions from `package.json` and `package-lock.json`: React/React DOM 18.3.1, Vite 8.3.5, TypeScript 5.8.2, MUI 5.15.15, React Router 7.18.5, TanStack Query 5.56.2, Axios 1.21.0, Three.js 0.187.0, Motion 14.9.1. No new package dependency is added.

## App structure and behavior

- `src/main.tsx` mounts `App` in React Strict Mode.
- `src/App.tsx` composes QueryClient, theme, language, auth, AI Hub providers, the global error boundary, and `RouterProvider`.
- `src/routes/app-router.tsx` uses a lazy-loaded React Router data router inside `Layout`; route errors (`RouteErrorPage`) and not-found handling (`NotFoundPage`) remain intact.
- `src/pages/AnimaArenaPage.tsx` provides the dedicated game shell for **Đấu Trường Nuôi Thú (Beast Arena)** and **Slither Arena**, including:
  - A clear exit link back to the main DevNexus portal (`/`).
  - Live resource header (Gold, Gems, Soul Shards, Food Rations) and active 3v3 squad readiness status using custom geometric SVG icons (no emoji icons).
  - Addressable sub-navigation across all game areas:
    - `/anima-arena` and `/anima-arena/campaign`: **Bản Đồ Hành Trình (Campaign World Map)** — 4 islands/regions, 12 progressive nodes (`battle`, `boss`, `explore`, `reward`, `gate`), route paths, landmarks, region selector, pan/fit controls, and a detailed node inspector panel.
    - `/anima-arena/sanctuary`: **Chuồng Thú Sinh Thái (Sanctuary & Habitats)** — 4 elemental habitats, unlock/upgrade economy, roaming beasts, feeding, petting, and periodic harvest.
    - `/anima-arena/collection`: **Bộ Sưu Tập & Nâng Cấp (Beast Collection, Details, Skills & Runes)** — search/filter by group, role, element, and status; 3D/static preview; level-up, star breakthrough, evolution, skill inspection, and spirit rune engraving.
    - `/anima-arena/team`: **Đội Hình 3v3 (Squad Formation & Matchup Planner)** — frontline/backline slot assignment, group/element synergy preview, elemental counter matrix, and direct launch to the active campaign stage.
    - `/anima-arena/combat` (`?stage=N&node=ID` or `?mode=pvp`): **Chuẩn Bị & Giao Chiến 3v3 (Combat Arena)** — `READY`, `FIGHTING`, and `FINISHED` phases, randomized or boss encounters, first-clear vs repeat reward accounting, and context-preserving return to the campaign map.
    - `/anima-arena/summon`: **Triệu Hồi & Đổi Mảnh (Summon Altar & Shard Shop)** — transparent odds, 40-pull pity counter, 1x/10x summon, and guaranteed shard exchange.
    - `/anima-arena/slither`: **Rắn (Slither Arena)** — separate addressable mode from Beast Arena; toggling Thú ↔ Rắn uses this route, lazy-loads the snake canvas, and restores the last beast subpath on return.
    - `/arena`: retained compatibility alias into the Arena space.
- **State and persistence (`src/features/anima-arena/services/beastInventoryService.ts`):**
  - Preserves all existing `localStorage` keys (`anima_beasts_inventory_v1`, `anima_beasts_resources_v1`, `anima_beasts_pity_count_v1`, `anima_beasts_active_team_v1`, `anima_beasts_last_afk_time_v1`, `anima_beasts_unlocked_biomes_v1`, `anima_beasts_biome_levels_v1`, `anima_beasts_stage_progress_v1`).
  - Adds backward-compatible campaign metadata (`anima_beasts_campaign_meta_v1`) that safely clamps and migrates existing `unlockedStageIdx` progress to track first-clear stages (`clearedStageIds`), claimed exploration/reward/gate nodes (`claimedNodeIds`), and last selected map context (`selectedNodeId`, `selectedRegionId`, `viewMode`).
- **Assets and fallbacks:**
  - Primary campaign map uses authored multi-layer topographic SVG geometry (`CampaignIslandMap.tsx`) with distinct regional palettes, coastal contours, elevation terraces, paths, and architectural landmarks, paired with accessible HTML/MUI node buttons.
  - Optional 3D island diorama preview reuses existing Three.js and `.glb` environment props (`public/assets/models/props/*.glb`) with automatic fallback to the 2D topographic map when WebGL is unavailable, on narrow mobile viewports, or when `prefers-reduced-motion` is enabled.

## Existing verification commands

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run preview`, `npm run dev`, and `npm run test:e2e`.
