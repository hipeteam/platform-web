# Happy Club — Color Rush Production Polish (Design Spec)

- Date: 2026-11-16
- Status: Approved direction (brainstorming); pending build
- Repos: `devnexus-frontend` (primary), `devnexus-backend` (no breaking change)
- Related: `docs/superpowers/plans/2026-11-16-happy-club-color-rush-polish.md`

## 1. Intent & Why

Happy Club is a realtime party mini-game hub. Its first game, **Color Rush**, is a
server-authoritative "stand on the safe color" game (6 rounds, grid 24×14, 2–10
players). The backend is complete and well-tested (~3,500 lines of tests). The frontend
is functional but is a **bare prototype**:

- Admin-only (`ProtectedHappyClubRoute` + `game-catalog` `availability: 'prototype'`).
- Visuals are plain MUI blocks: grid of colored `div`s, players rendered as flat circles,
  a basic scoreboard, a plain text results list.
- No real assets, no animation beyond position lerp, no sound, no branding.

**Goal:** turn the working prototype into a **production-quality, fun, polished game**
that any authenticated user can play, without changing the backend contract or the
deterministic engine. We deliberately do **not** add new mini-games, accounts, or meta
systems in this phase (see Non-Goals).

## 2. Goals / Non-Goals / Anti-Goals

**Goals**
- Open Happy Club to all authenticated users (remove admin gate) and list it as
  `available` in the Game Hub.
- Deliver a cohesive, juicy, responsive UI/UX across Lobby → Room → Match → Results.
- Add lightweight **code-generated 2D assets** (SVG/CSS/Canvas + WebAudio) — no binary
  art dependency, no new npm packages.
- Full vi/en i18n parity for every new string.
- WCAG AA contrast, keyboard + touch + reduced-motion support.

**Non-Goals (this phase)**
- No new games or game modes.
- No backend schema/API changes; no persistence of new fields.
- No accounts, matchmaking, leaderboards, XP/currency, or social graph.
- No Phaser/Three.js migration (deps exist but stay unused here).

**Anti-Goals (would be a failure even if it "works")**
- Any change to the deterministic engine, scoring, ticket, or WS protocol.
- Client-authoritative movement or trusting client state.
- New runtime npm dependencies or large binary assets.
- Regressing existing behavior covered by `happyClubHelpers.test.ts` or backend tests.
- Breaking dark/light theme or ignoring reduced-motion.

## 3. Constraints

- Backend contract is frozen: REST (`/api/happy-club/...`) and WS `happy-club.v1`
  (`join`/`move`/`ping`/`sync` → `connected`/`room_snapshot`/`match_snapshot`/
  `phase_changed`/`round_started`/`round_resolved`/`player_updated`/`pong`/`error`/
  `match_finished`/`match_cancelled`/`runtime_unavailable`).
- Frontend stack: React 18 + Vite + MUI v5 + Emotion + react-router 7 + axios. Theme via
  `src/theme.ts` (`getTheme(mode)`), dark/light from `theme-context`.
- i18n: inline `vi ? … : …` or `t(vi, en)` from `language-context`.
- Verify commands: `npm run typecheck`, `npm run lint`, `npm test -- --run`.
- Preserve exports `phaseLabel`, `tileColor`, `tileLabel` from `ColorRushArena`.

## 4. Approach (chosen)

**Chosen: "Polish in place — component rewrite, no engine/framework change."**
Keep the existing data flow (REST + WS hook + snapshot state) and rewrite the
presentation layer + add small self-contained utility modules.

Alternatives considered and rejected:
- *Phaser 2D engine*: heavier integration, duplicates render loop we already lerp; overkill
  for a 24×14 grid. Rejected (anti-overengineering).
- *Three.js 3D*: fights the deterministic 2D grid, huge asset cost, sync complexity.
  Rejected.

Rationale: the riskiest parts (realtime, engine, tickets) are done and tested; the gap is
purely presentation + access. A focused rewrite is the cheapest path to a big UX jump with
the least regression risk.

## 5. Architecture — New / Changed Modules

New (all under `src/features/happy-club/`):
- `theme.ts` — game palette tokens: 10 distinct player colors + safe-color hex map,
  avatar color assignment (deterministic hash of `player_id`), medal colors.
- `lib/sound.ts` — `SoundEngine` (WebAudio, lazily-created `AudioContext` on first user
  gesture; synthesized SFX; `muted` persisted in `localStorage['hc-muted']`; singleton
  `sound`). SFX: `countdown`, `go`, `safe`, `resolveSafe`, `resolveHit`, `finish`, `join`,
  `click`. All no-ops when muted or when WebAudio unavailable.
- `lib/useReducedMotion.ts` — `matchMedia('(prefers-reduced-motion: reduce)')` hook.
- `lib/useMuted.ts` — subscribe to sound mute state (localStorage + custom event) for the
  toggle button.
- `components/PlayerAvatar.tsx` — circular avatar: initials + deterministic color,
  online ring, size variants, optional host crown.
- `components/CountdownOverlay.tsx` — big 3→2→1→GO overlay driven by `engine.state_ends_at - now_s`.
- `components/ResultsPodium.tsx` — top-3 podium + full placements list (from
  `engine`/`match.result`).
- `components/PhaseBanner.tsx` — safe-color announce + resolve flash banner.

Changed:
- `components/ColorRushArena.tsx` — compose the above; keep `phaseLabel`/`tileColor`/
  `tileLabel` exports intact; add avatar tokens, safe-tile reveal glow, resolve flash,
  richer scoreboard with avatars + medals.
- `pages/HappyClubRoomPage.tsx` — add copy-code button, connection-status chip, offline/
  reconnect banner, leave-confirmation dialog, sound triggers on phase transitions, mute
  toggle, polished HUD (round X/6, phase chip, timer, safe-color chip).
- `pages/HappyClubLobbyPage.tsx` — hero + create/join cards matching Game Hub card style.
- `routes/app-router.tsx` — `ProtectedHappyClubRoute` now requires *authentication* (any
  role), not admin.
- `features/game-hub/game-catalog.ts` — happy-club `availability: 'available'`.
- `features/game-hub/GameHubPage.tsx` — show happy-club to everyone (drop admin filter).

## 6. UI/UX Design

### 6.1 Design language
- Follow platform tokens: sky-blue `#38bdf8` / teal `#2dd4bf`, dark+light aware, cards
  `borderRadius 16–24`, subtle borders/shadows (no heavy glow).
- Game accent gradient for hero: sky-blue → teal.
- Motion: 120–240ms ease; all non-essential animation disabled under reduced-motion.

### 6.2 Color Rush palette (color-blind-aware)
Tiles keep single-letter labels (R/B/G/Y/P/O/K/C) — already implemented — and we keep
them. Player colors (10) are chosen for high mutual contrast on both themes; each player
token shows initials + a white ring, so color is never the sole identifier.

### 6.3 Screens

**Lobby (`/happy-club`)**
- Hero: title "Happy Club", "Color Rush" chip, one-line pitch, small animated color dots.
- Two cards: Create room / Join by code (code input uppercased, monospace, letter-spaced).
- Sign-in alert when anonymous; disabled actions otherwise.

**Room / Lobby (`/happy-club/rooms/:code`)**
- Header: room code (monospace) + **Copy** button (with "Copied!" feedback), status chip,
  WS status chip (color-coded), Reconnect + Leave (Leave opens confirm dialog).
- Share hint ("share this code, 2–10 players").
- Player list: avatar + name + Host/You chips + Ready/Online chips; empty slots hint.
- Host: Start match (enabled when ≥2 & all ready).

**Match (arena)**
- HUD row: phase chip (color by phase) + Round X/6 + timer + safe-color chip.
- Grid: tiles with letters; safe tiles get a bright outline/glow when revealed.
- Countdown overlay on COUNTDOWN; safe-color banner on ANNOUNCE; green/red flash on RESOLVE.
- Player tokens as avatars (interpolated); mine highlighted with ring + "You".
- Scoreboard: rank medal, avatar, name, score, safe-rounds.
- Mobile: on-screen D-pad (already present) — restyled.

**Results**
- Podium (2nd, 1st, 3rd) with avatars + scores; full placements list; "Play again" →
  back to lobby / "Back to Lobby". Cancelled → friendly message.

### 6.4 Sound design
Subtle, optional, default **on** but respect a persisted mute. No autoplay before a user
gesture (browsers block it); we unlock on first click/keydown.

### 6.5 Accessibility
- WCAG AA text contrast in both themes; avatars always show initials (not color-only).
- `aria-label`s on icon/touch buttons; D-pad usable by keyboard.
- `prefers-reduced-motion` disables lerp animation (snap positions), countdown pulse,
  flashes.

## 7. Assets (code-generated)

| Asset | Technique |
|---|---|
| Player avatar | CSS circle + initials, deterministic color from `theme.ts` |
| Tile safe glow | CSS box-shadow/outline + transition |
| Countdown / phase / resolve | Absolutely-positioned MUI `Box` + CSS keyframes |
| Podium | Flexbox bars with avatar chips |
| Sound FX | WebAudio oscillators + gain envelopes (`lib/sound.ts`) |
| Hero decoration | CSS gradient + a few animated dots |

No binary assets added. No new dependencies.

## 8. i18n

Every new user-facing string goes through `t(vi, en)` (or inline `vi ? …`). Copy includes:
lobby hero/pitch, copy/copied, share hint, ready/online/not-ready, start/leave/reconnect,
confirm-leave dialog, phase labels (reuse `phaseLabel`), results/podium labels, sound
on/off tooltip, interrupted/offline banners.

## 9. Testing & Verification

- Keep `happyClubHelpers.test.ts` green (exports unchanged).
- Add small unit tests where cheap: `theme.ts` (avatar color determinism/uniqueness),
  `sound.ts` (mute toggle persistence + no throw without AudioContext), `useReducedMotion`
  not easily unit-tested (skip).
- Type: `npm run typecheck`. Lint: `npm run lint`. Unit: `npm test -- --run`.
- Manual smoke (documented in completion report): create room, join from 2 sessions,
  ready, start, play a round, finish → podium, reload → reconnect path.

## 10. Risks & Mitigations

- **Regression in arena render** → preserve exports, keep snapshot→state logic, verify tests.
- **Sound autoplay warnings** → create context only on gesture; fail silently.
- **Per-frame re-render cost** → keep existing rAF lerp; memoize static grid cells; avatar
  list is small (≤10).
- **Auth gate change exposes incomplete UX for anonymous** → redirect anonymous to `/games`
  from the route guard; pages still degrade gracefully.