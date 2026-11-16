# Implementation Plan — Happy Club Color Rush Production Polish

- Date: 2026-11-16
- Spec: `docs/superpowers/specs/2026-11-16-happy-club-color-rush-polish-design.md`
- Primary repo: `devnexus-frontend` (all paths below are relative to it unless noted)
- Backend: `devnexus-backend` — no code change required; contract frozen.

## End-to-end verification (run before declaring done)

```
# frontend
npm run typecheck
npm run lint
npm test -- --run
# backend (sanity, unchanged)
python -m pytest -q -p no:cacheprovider tests\happy_club
```

## Task breakdown

### T1 — Open access (remove admin gate)
Files:
- `src/routes/app-router.tsx`
- `src/features/game-hub/game-catalog.ts`
- `src/features/game-hub/GameHubPage.tsx`

Steps:
1. `ProtectedHappyClubRoute`: change condition from `!user?.isAdmin` →
   require authentication (redirect to `/games` when `status !== 'authenticated'`).
   Keep loading fallback.
2. `game-catalog.ts`: happy-club `availability: 'prototype'` → `'available'`.
3. `GameHubPage.tsx`: drop the `game.id !== 'happy-club' || isAdmin` filter so happy-club
   always shows; remove now-unused admin-only conditional (keep catalog map intact).

Tests: typecheck. Manual: anonymous → `/games`; user → lobby loads.

### T2 — Utility modules (assets + sound + hooks)
New files under `src/features/happy-club/`:
- `theme.ts`
  - `PLAYER_COLORS: string[]` (10 high-contrast hex, theme-agnostic).
  - `SAFE_COLOR_HEX: Record<string,string>` (red/blue/green/yellow/purple/orange/pink/cyan).
  - `colorForPlayer(playerId: string): string` (stable hash → index).
  - `initials(name: string): string` (1–2 chars).
  - `MEDAL_COLORS` for rank 1/2/3.
- `lib/sound.ts`
  - `class SoundEngine { muted; toggle(); setMuted(); play(name) }` + singleton `sound`.
  - Lazy `AudioContext`; `play` builds oscillator+gain; no-op if muted/unsupported.
  - Persist mute in `localStorage['hc-muted']`; dispatch `hc-sound-muted` event.
- `lib/useReducedMotion.ts` — boolean from matchMedia, subscribes to change.
- `lib/useMuted.ts` — reads `sound.muted`, subscribes to `hc-sound-muted`.
- `components/PlayerAvatar.tsx` — props `{ name, playerId, size?, isHost?, online?, isYou? }`.

Tests: `theme.ts` determinism/uniqueness; `sound.ts` mute persistence + no-throw.

### T3 — Arena rewrite (visuals + FX)
File: `src/components/ColorRushArena.tsx` (rewrite, keep `phaseLabel`/`tileColor`/`tileLabel`).
- Keep snapshot→state derivation and rAF lerp; extract to a small hook or keep inline.
- Add `CountdownOverlay`, `PhaseBanner`, `ResultsPodium`, `PlayerAvatar` tokens.
- Safe-tile glow when `state==='ANNOUNCE'|'RESOLVE'` and `name===safeColor`.
- Resolve flash overlay (green if you survived else red) — driven by round resolve + your
  `safe_rounds` delta (compute previous safe_rounds with a ref).
- Scoreboard rows with avatar + medal for top 3.
- `React.memo` the grid cells component to avoid re-rendering 336 cells each snapshot.

New files: `components/CountdownOverlay.tsx`, `components/PhaseBanner.tsx`,
`components/ResultsPodium.tsx`.

Tests: typecheck/lint; existing helper test still green.

### T4 — Room page rewrite (HUD + UX + sound wiring)
File: `src/pages/HappyClubRoomPage.tsx` (rewrite).
- Copy-code button + `navigator.clipboard.writeText` with "Copied" 2s feedback.
- WS/connection status chip with color; offline banner when `inActiveMatch && status!=='connected'`.
- Leave confirmation `Dialog` (don't leave on stray click).
- Sound triggers: on phase change to COUNTDOWN/ANNOUNCE/RESOLVE/FINISHED (use refs to
  detect transitions), on join.
- Mute toggle `IconButton` in header (Volume2/VolumeOff).
- Keep keyboard + touch D-pad (restyle), keep ready/start/leave/reconnect handlers.

Tests: typecheck/lint.

### T5 — Lobby polish
File: `src/pages/HappyClubLobbyPage.tsx` (rewrite visuals, keep handlers).
- Hero gradient + animated color dots (CSS keyframes, reduced-motion safe).
- Create/Join cards matching Game Hub card styling.
- Keep sign-in alert + disabled logic.

Tests: typecheck/lint.

### T6 — Verify + docs
- Run all verify commands.
- Update this plan's checkboxes + write a short completion report
  (`docs/superpowers/reports/` or append to spec).
- Confirm backend untouched (`git -C ..\devnexus-backend status`).

## Task-to-file map

| Task | Files |
|---|---|
| T1 | app-router.tsx, game-catalog.ts, GameHubPage.tsx |
| T2 | happy-club/theme.ts, lib/sound.ts, lib/useReducedMotion.ts, lib/useMuted.ts, components/PlayerAvatar.tsx |
| T3 | components/ColorRushArena.tsx, CountdownOverlay.tsx, PhaseBanner.tsx, ResultsPodium.tsx |
| T4 | pages/HappyClubRoomPage.tsx |
| T5 | pages/HappyClubLobbyPage.tsx |
| T6 | docs, verify |

## Done criteria
- [x] Anonymous users cannot stay on happy-club rooms (redirect to the public lobby);
      any authenticated user can open lobby/room.
- [x] Game Hub shows Happy Club as Available for everyone.
- [x] Arena shows countdown, safe-color banner, resolve flash, avatar tokens, medal
      scoreboard, podium results.
- [x] Sound FX + mute toggle; reduced-motion respected.
- [x] All new strings vi/en.
- [x] typecheck + vitest green; backend tests unaffected.
- [x] No new npm deps; no binary assets; backend contract unchanged.

## Verification results (2026-11-16)

- `npm run typecheck` — PASS (no errors).
- `eslint` on changed files (happy-club, game-hub, app-router) — PASS (no findings).
- `npm test -- --run` — PASS (61 files / 455 tests).
- Backend `python -m pytest -q -p no:cacheprovider tests/happy_club` — PASS (85 tests).
- Backend code untouched this session (contract frozen).

Note: `npm run lint` across the whole `src` tree reports 6 **pre-existing** errors in
unrelated files (`src/pages/Backlog2RedminePage.tsx`, `src/pages/TableSchemaPage.tsx`
— `no-irregular-whitespace`) plus warnings in `anima-arena`. None are in files this
work touched.