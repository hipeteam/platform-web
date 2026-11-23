# Bonkimals Full UI/UX Audit, Bugfix & Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all critical and high-impact UI/UX bugs in Bonkimals (including the showstopper bug that skips the room lobby and dumps players onto an empty `Hiệp 1/6 0s` arena, frozen HUD state, broken key remapping, Dark Mode contrast breaks, floating 3D spectators, duplicate/overlapping overlays, copy typos, and 320px mobile collisions) and verify every screen with unit tests, Playwright E2E, and `npm run verify:ci`.

**Architecture:** All changes live in `platform-web` (`src/features/bonkimals/` and `src/routes/app-router.tsx`). We fix the core reactive bridge between the 60Hz simulation loop and React HUD (`useGameRenderState`), unify HUD overlays so there is a single source of truth, repair broken interactive modals (`RemapButtons`, `PauseSettingsModal`, `GhostToyHUD`, `ActiveMashOverlay`), ground the 3D arena backdrop props (`ArenaBackdropAndProps.ts`), and lock every fix behind Vitest + Playwright E2E regression tests.

**Tech Stack:** React 18, TypeScript (`<6.1`), Vite, MUI v5 (`@mui/material`), React Router v7, Three.js, Vitest, Playwright + `@axe-core/playwright`.

**Audit Evidence (Screenshot & Codebase Inspection):**
- **Screenshot (`BOT_PARTY`):** Showed an empty `color_rush` tile grid with 4 transparent cups, no plushie characters, `Hiệp 1/6 0s` stuck in red, floating pastel spectators decapitated at the top edge, and a cryptic `100 L R` pill — with the Room Lobby completely skipped.
- **Root Causes Identified in Codebase:**
  1. `BonkimalsRoomPage.tsx:242`: `inActiveMatch = !!(getRenderState() || ...)` is **always `true`** because `getRenderState()` always returns the truthy `INITIAL_RENDER_STATE` object (`mode: 'color_rush', phase: 'WAITING', remainingSec: 0`).
  2. `useGameRenderState.ts:102-121`: Uses a bare `useRef` with zero subscriber notifications, so `setRenderState(...)` never triggers React re-renders of HUD components.
  3. `BonkimalsMatchOverlays.tsx:20`: Calls `useGameRenderState()` independently (creating a second disconnected ref stuck at `INITIAL_RENDER_STATE`) and duplicates `<GhostToyHUD>`.
  4. `BonkimalsRoomPage.tsx:187`: `const compact = reducedMotion` hides essential gameplay HUD (Live Scoreboard, Kill Feed, PhaseBanner, ChaosCardOverlay) whenever `prefers-reduced-motion` is enabled.
  5. `BonkimalsRoomPage.tsx:240` & `app-router.tsx:171`: Regex `/^(BOT-|LOCAL-)/i` fails on underscore variants like `BOT_PARTY`.
  6. `RemapButtons.tsx:140`: Clicking "Change" sets `focusedAction` without ever setting `listening(true)`, making key remapping 100% broken; also has `disablePortal` and hardcoded `#1e293b` title color.
  7. `PauseSettingsModal.tsx:61-69`: Hardcoded light surface `#fffdfb` and `#1e293b` text breaks Dark Mode contrast; `fullWidth` `ToggleButtonGroup` inside horizontal `Stack` overflows on 320px mobile.
  8. `GhostToyHUD.tsx:71`: Cooldown progress formula `(hauntCooldownSec - Math.ceil(hauntCooldownSec))` is always `<= 0`; hardcoded Vietnamese strings with no `vi` prop.
  9. `ActiveMashOverlay.tsx:95`: Hardcoded nonsense Vietnamese `"NHẠNH THẾ NÀO!"` with no `vi` prop.
  10. `ArenaBackdropAndProps.ts:70-75, 122-127`: Spectators placed at `y = 1.8` floating in mid-air without bleachers and clipped by the top viewport edge; grey backdrop blocks float untethered.
  11. `BonkimalsRoomPage.tsx:1003-1022`: Clipped/hidden `"MẪU LẠI TRẬN ĐẤU"` box outside absolute layout; `LobbySettingsPanel.tsx:48,50` typos (`"Tóng Màu"`, `"Cung Hạ Hội"`); `BonkimalsTutorialModal.tsx:85-86` garbled text (`"cấp béquip"`, `"màn hình thoát circulator"`).

## Global Constraints

- Preserve React 18, Vite, TypeScript (`^5.8.2`), MUI v5 (`@mui/material`), React Router v7, Three.js — **zero new npm dependencies**.
- Follow `src/theme.ts` token system; every modal/HUD must have legible contrast in **both Light and Dark modes**.
- Support **320px mobile width** with zero page-level horizontal scroll (`scrollWidth <= innerWidth`).
- Respect `prefers-reduced-motion` for animations ONLY — never hide essential gameplay HUD when reduced motion is active.
- Keep all existing `data-testid` attributes intact so existing unit & E2E tests remain green.
- Mandatory verification before completion: `npm run verify:ci` (`check:deps`, `typecheck`, `lint`, `test`, `build`) + Playwright E2E.

## Review Focus

1. **Direct room URL with underscore or hyphen (`BOT_PARTY`, `BOT-PARTY`, `LOCAL-1234`):** Must open the Room Lobby (`LobbySettingsPanel`) first, not dump the user onto an empty `0s` arena, and must not prompt for login on bot/local rooms. (Pinned in **Task 1** & **Task 7**.)
2. **Live HUD reactivity during 60Hz match loop:** `remainingSec`, `phase`, `stamina`, `killFeed`, `mash`, `eliminated`, and `FINISHED` podium must update visibly in React without causing 60fps full-tree jank. (Pinned in **Task 1** & **Task 2**.)
3. **Key remapping cancellation & persistence:** Clicking "Change", pressing `Escape` must cancel listening without binding `Escape` or closing the Pause modal; pressing a valid key must persist and immediately update the displayed binding. (Pinned in **Task 3**.)
4. **Dark Mode & 320px mobile legibility:** `PauseSettingsModal`, `RemapButtons`, `MatchHudOverlay`, and `StaminaRingHud` must have no light-on-light/dark-on-dark text and no horizontal overflow at 320px width. (Pinned in **Task 4**, **Task 5**, & **Task 7**.)
5. **`prefers-reduced-motion` enabled:** Animations disable cleanly, while Live Scoreboard, Kill Feed, Phase Banner, and Chaos Cards remain visible. (Pinned in **Task 1**.)

---

### Task 1: Fix `useGameRenderState` Reactivity & `BonkimalsRoomPage` Lobby/Match State Gate (P0)

**Files:**
- Modify: `platform-web/src/features/bonkimals/lib/useGameRenderState.ts:1-121`
- Modify: `platform-web/src/features/bonkimals/pages/BonkimalsRoomPage.tsx:186-265, 640-650, 910-955, 1000-1025`
- Modify: `platform-web/src/routes/app-router.tsx:171`
- Test: `platform-web/src/features/bonkimals/__tests__/useGameRenderStateAndRoomGate.test.tsx` (Create)

**Interfaces:**
- Produces:
  - `useGameRenderState()` returning `{ renderStateRef, renderState, getRenderState, setRenderState, resetRenderState }` where `renderState: GameRenderState` updates React subscribers (throttled to ~15Hz for continuous fields like `stamina`/`dizzy`, immediate for discrete fields: `phase`, `roundNumber`, `remainingSec`, `eliminated`, `mash`, `heldItem`, `grabLeft`, `grabRight`, `killFeed`, `placements`).
  - `isLocalOrBotRoomCode(code: string): boolean` exported from `BonkimalsRoomPage.tsx` (matches `/^(BOT|LOCAL)[-_]/i`).
  - `computeInActiveMatch(roomStatus: string | undefined, hudPhase: string): boolean` exported from `BonkimalsRoomPage.tsx` (returns `true` iff `roomStatus === 'in_match' || roomStatus === 'results' || hudPhase !== 'WAITING'`).

- [ ] **Step 1: Write the failing test**

Create `platform-web/src/features/bonkimals/__tests__/useGameRenderStateAndRoomGate.test.tsx`:
```tsx
import { describe, expect, it } from 'vitest';
import { INITIAL_RENDER_STATE } from '../lib/useGameRenderState';
import { computeInActiveMatch, isLocalOrBotRoomCode } from '../pages/BonkimalsRoomPage';

describe('Bonkimals Room Gate & Render State', () => {
  it('keeps room in lobby when room status is lobby and render phase is WAITING', () => {
    expect(computeInActiveMatch('lobby', INITIAL_RENDER_STATE.phase)).toBe(false);
    expect(computeInActiveMatch(undefined, 'WAITING')).toBe(false);
  });

  it('enters active match when room status is in_match/results or phase leaves WAITING', () => {
    expect(computeInActiveMatch('in_match', 'WAITING')).toBe(true);
    expect(computeInActiveMatch('results', 'FINISHED')).toBe(true);
    expect(computeInActiveMatch('lobby', 'COUNTDOWN')).toBe(true);
    expect(computeInActiveMatch('lobby', 'SCRAMBLE')).toBe(true);
  });

  it('recognizes both hyphen and underscore BOT/LOCAL room codes', () => {
    expect(isLocalOrBotRoomCode('BOT-PARTY')).toBe(true);
    expect(isLocalOrBotRoomCode('BOT_PARTY')).toBe(true);
    expect(isLocalOrBotRoomCode('LOCAL-ABCD')).toBe(true);
    expect(isLocalOrBotRoomCode('LOCAL_ABCD')).toBe(true);
    expect(isLocalOrBotRoomCode('ROOM12')).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run (in `platform-web/`): `npx vitest run src/features/bonkimals/__tests__/useGameRenderStateAndRoomGate.test.tsx`
Expected: FAIL because `computeInActiveMatch` and `isLocalOrBotRoomCode` are not exported.

- [ ] **Step 3: Implement reactive `useGameRenderState` and fix `BonkimalsRoomPage` + `app-router`**

1. In `useGameRenderState.ts`:
   - Add a `renderState` React state paired with `renderStateRef` (updated synchronously on every `setRenderState` / `resetRenderState`).
   - Flush React state immediately when discrete HUD fields change (`phase`, `roundNumber`, `remainingSec`, `countdownSec`, `eliminated`, `heldItem`, `grabLeft`, `grabRight`, `safeColor`, `chaosCard`, `activeChaosCard`, `mash`, `killFeed`, `placements`, `partyCupStandings`, `aliveCount`, `roundWinnerId`) and throttle continuous numeric updates (`stamina`, `dizzy`, `koRemaining`, `hauntCooldownSec`, `zoneShrinkPercent`) to `66ms` (~15Hz) using a `lastFlushRef` + `setTimeout` cleanup on unmount.
   - Return `{ renderStateRef, renderState, getRenderState, setRenderState, resetRenderState }`.
2. In `BonkimalsRoomPage.tsx`:
   - Export `isLocalOrBotRoomCode(code: string): boolean` using `/^(BOT|LOCAL)[-_]/i`.
   - Export `computeInActiveMatch(roomStatus: string | undefined, hudPhase: string): boolean`.
   - Replace line 242 `const inActiveMatch = !!(getRenderState() || ...)` with `const inActiveMatch = computeInActiveMatch(room?.status, renderState.phase);`.
   - Replace line 187 `const compact = reducedMotion;` with `const compact = false;` so `prefers-reduced-motion` never hides Live Scoreboard, Kill Feed, PhaseBanner, or ChaosCardOverlay.
   - Fix `stageMode` (line 643): when `!inActiveMatch`, derive directly from `selectedLobbyMode` (`selectedLobbyMode === 'party_cup' ? 'plushie_knockout' : selectedLobbyMode`), NOT `INITIAL_RENDER_STATE.mode` (`color_rush`).
   - Fix `loadRoom` local bot count mismatch (lines 254–257): set both `setBotCount(3)` and `bot_count: 3` consistently.
   - Remove the clipped, broken post-match block at lines 1003–1022 (`"MẪU LẠI TRẬN ĐẤU"`) that rendered outside the `100dvh; overflow: hidden` stage.
   - Pass `hud={renderState as MatchHudSnapshot}` to `<MatchHudOverlay>` and `renderState={renderState}` to `<BonkimalsMatchOverlays>` (wired in Task 2).
3. In `src/routes/app-router.tsx:171`:
   - Update regex to `/^\/bonkimals\/rooms\/(BOT|LOCAL)[-_]/i`.

- [ ] **Step 4: Add reactivity test & run tests to verify pass**

Add a test in `useGameRenderStateAndRoomGate.test.tsx` verifying that calling `setRenderState({ phase: 'SCRAMBLE', remainingSec: 45 })` updates `renderState` and triggers re-render, and that `resetRenderState()` returns `phase: 'WAITING'`.
Run: `npx vitest run src/features/bonkimals/__tests__/useGameRenderStateAndRoomGate.test.tsx src/features/bonkimals/__tests__/bonkimalsFlowPhaseE.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/bonkimals/lib/useGameRenderState.ts src/features/bonkimals/pages/BonkimalsRoomPage.tsx src/routes/app-router.tsx src/features/bonkimals/__tests__/useGameRenderStateAndRoomGate.test.tsx
git commit -m "fix(bonkimals): fix inActiveMatch room gate and reactive HUD render state"
```

---

### Task 2: Unify `BonkimalsMatchOverlays`, Fix `ActiveMashOverlay` & `GhostToyHUD` (P0/P1)

**Files:**
- Modify: `platform-web/src/features/bonkimals/components/BonkimalsMatchOverlays.tsx:1-81`
- Modify: `platform-web/src/features/bonkimals/components/ActiveMashOverlay.tsx:1-111`
- Modify: `platform-web/src/features/bonkimals/components/GhostToyHUD.tsx:1-182`
- Modify: `platform-web/src/features/bonkimals/components/MatchHudOverlay.tsx:535-552`
- Modify: `platform-web/src/features/bonkimals/pages/BonkimalsRoomPage.tsx:947-949`
- Test: `platform-web/src/features/bonkimals/components/__tests__/GhostToyHUD.test.ts`
- Test: `platform-web/src/features/bonkimals/components/__tests__/ActiveMashOverlay.test.ts`

**Interfaces:**
- Consumes: `renderState: GameRenderState` from Task 1 (`useGameRenderState`).
- Produces:
  - `BonkimalsMatchOverlaysProps`: `{ vi: boolean; renderState: GameRenderState }`.
  - `ActiveMashOverlayProps`: adds `vi?: boolean` (defaults to `true`).
  - `GhostToyHUDProps`: adds `vi?: boolean` (defaults to `true`) and `maxCooldownSec?: number` (defaults to `5`), plus exported pure helper `computeCooldownProgress(hauntCooldownSec: number, maxCooldownSec?: number): number`.

- [ ] **Step 1: Write failing tests**

Update `GhostToyHUD.test.ts` and `ActiveMashOverlay.test.ts` to assert:
1. `computeCooldownProgress(2.5, 5)` returns `50`, `computeCooldownProgress(5, 5)` returns `0`, `computeCooldownProgress(0, 5)` returns `100`, and values are always clamped within `[0, 100]` (never negative).
2. `GhostToyHUD` renders English labels (`"READY TO HAUNT"`, `"Haunt [Space]"`, `"Boo [E]"`, `"Spectating: Free"`) when `vi={false}` and Vietnamese when `vi={true}`.
3. `ActiveMashOverlay` renders `"NHẤN NHANH LÊN!"` when `vi={true}` (never `"NHẠNH THẾ NÀO!"`) and `"MASH FAST!"` when `vi={false}`.
4. `BonkimalsMatchOverlays` accepts `renderState` and does NOT render a second duplicate `bonkimals-ghost-toy-hud`.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run src/features/bonkimals/components/__tests__/GhostToyHUD.test.ts src/features/bonkimals/components/__tests__/ActiveMashOverlay.test.ts`
Expected: FAIL on missing `computeCooldownProgress`, English labels, and `"NHẠNH THẾ NÀO!"`.

- [ ] **Step 3: Implement overlay fixes**

1. `BonkimalsMatchOverlays.tsx`:
   - Remove internal `useGameRenderState()` call; accept `renderState: GameRenderState` prop from `BonkimalsRoomPage`.
   - Remove duplicate `<GhostToyHUD />` (keep `MatchHudOverlay` as the single owner of `GhostToyHUD` with interactive callbacks `onHaunt`, `onBoo`, `onSpectate`).
   - Pass `vi={vi}` to `<ActiveMashOverlay>`.
2. `ActiveMashOverlay.tsx`:
   - Add `vi = true` prop; replace `"NHẠNH THẾ NÀO!"` with `vi ? 'NHẤN NHANH LÊN!' : 'MASH FAST!'`.
3. `GhostToyHUD.tsx`:
   - Export `computeCooldownProgress(hauntCooldownSec: number, maxCooldownSec = 5): number`: returns `Math.round(Math.max(0, Math.min(1, 1 - hauntCooldownSec / Math.max(0.1, maxCooldownSec))) * 100)`.
   - Use `computeCooldownProgress(hauntCooldownSec, maxCooldownSec)` for `<CircularProgress value={...} />`.
   - Add `vi = true` prop and localize all text (`SẴN SÀNG PHÁ RỐI` / `READY TO HAUNT`, `Hồi chiêu phá rối` / `Haunt cooldown`, `Phá rối` / `Haunt`, `Hù dọa` / `Boo`, `Đang xem` / `Spectating`, `Tự do` / `Free`, `Đổi [C]` / `Switch [C]`).
4. `MatchHudOverlay.tsx`:
   - Pass `vi={vi}` to `<GhostToyHUD>`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/features/bonkimals/components/__tests__/GhostToyHUD.test.ts src/features/bonkimals/components/__tests__/ActiveMashOverlay.test.ts src/features/bonkimals/components/__tests__/hudAndPodiumParity.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/bonkimals/components/BonkimalsMatchOverlays.tsx src/features/bonkimals/components/ActiveMashOverlay.tsx src/features/bonkimals/components/GhostToyHUD.tsx src/features/bonkimals/components/MatchHudOverlay.tsx src/features/bonkimals/pages/BonkimalsRoomPage.tsx src/features/bonkimals/components/__tests__/GhostToyHUD.test.ts src/features/bonkimals/components/__tests__/ActiveMashOverlay.test.ts
git commit -m "fix(bonkimals): unify match overlays, fix GhostToyHUD cooldown and ActiveMash i18n"
```

---

### Task 3: Fix `RemapButtons.tsx` Broken Key Listener, Escape Handling & Dark Mode (P1)

**Files:**
- Modify: `platform-web/src/features/bonkimals/components/RemapButtons.tsx:1-189`
- Modify: `platform-web/src/features/bonkimals/pages/BonkimalsRoomPage.tsx:987-995`
- Test: `platform-web/src/features/bonkimals/__tests__/remapButtons.test.tsx` (Create)

**Interfaces:**
- Produces:
  - `RemapButtonsProps`: adds `keymap: KeyMap` (live state from `BonkimalsRoomPage` instead of stale `loadKeymap()`).
  - Pure helper `resolveRemapKeyEvent(key: string): { kind: 'cancel' } | { kind: 'bind'; normalizedKey: string } | { kind: 'ignore' }` exported from `RemapButtons.tsx`.

- [ ] **Step 1: Write failing test**

Create `platform-web/src/features/bonkimals/__tests__/remapButtons.test.tsx`:
```tsx
import { describe, expect, it } from 'vitest';
import { resolveRemapKeyEvent } from '../components/RemapButtons';

describe('RemapButtons key capture', () => {
  it('cancels listening on Escape without binding Escape', () => {
    expect(resolveRemapKeyEvent('Escape')).toEqual({ kind: 'cancel' });
  });

  it('normalizes Spacebar to Space and binds standard keys', () => {
    expect(resolveRemapKeyEvent(' ')).toEqual({ kind: 'bind', normalizedKey: 'Space' });
    expect(resolveRemapKeyEvent('k')).toEqual({ kind: 'bind', normalizedKey: 'K' });
  });

  it('ignores bare modifier keys like Dead/Unidentified', () => {
    expect(resolveRemapKeyEvent('Unidentified')).toEqual({ kind: 'ignore' });
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run src/features/bonkimals/__tests__/remapButtons.test.tsx`
Expected: FAIL because `resolveRemapKeyEvent` is not exported.

- [ ] **Step 3: Implement `RemapButtons` fixes**

1. In `RemapButtons.tsx`:
   - Export `resolveRemapKeyEvent(key: string)`.
   - Accept `keymap: KeyMap` prop (fallback to `loadKeymap()` if omitted for backwards compatibility).
   - Fix "Change" button `onClick`:
     - When selecting an action: `setFocusedAction(action); setListening(true);`.
     - When clicking the already-listening action: `setFocusedAction(null); setListening(false);`.
     - Show `"Đang chờ phím..."` / `"Press a key..."` on the active button when listening.
   - In `keydown` listener: call `e.stopPropagation()` + `e.preventDefault()`; if `res.kind === 'cancel'`, clear `listening` & `focusedAction`; if `res.kind === 'bind'`, call `onKeymapChange(focusedAction, res.normalizedKey)` and clear `listening` & `focusedAction`.
   - Remove `disablePortal` (use `disablePortal={typeof document === 'undefined'}` for SSR test safety only).
   - Replace hardcoded `color: '#1e293b'` on `DialogTitle` with `color: 'text.primary'`, and update Vietnamese title to `'Cài đặt gán phím'`.
2. In `BonkimalsRoomPage.tsx:987-995`:
   - Pass `keymap={keymap}` into `<RemapButtons>`.
   - Guard the global `Escape` listener (line 488) with `keymapOpen` so pressing `Escape` inside `RemapButtons` does not toggle `pauseOpen`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/features/bonkimals/__tests__/remapButtons.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/bonkimals/components/RemapButtons.tsx src/features/bonkimals/pages/BonkimalsRoomPage.tsx src/features/bonkimals/__tests__/remapButtons.test.tsx
git commit -m "fix(bonkimals): repair RemapButtons key listening, Escape cancel, and dark mode contrast"
```

---

### Task 4: Fix `PauseSettingsModal.tsx` Dark Mode Contrast, Mobile 320px Layout & Copy (P1)

**Files:**
- Modify: `platform-web/src/features/bonkimals/components/PauseSettingsModal.tsx:38-312`
- Test: `platform-web/src/features/bonkimals/__tests__/pauseSettingsModal.test.tsx` (Create)

**Interfaces:**
- Consumes: MUI `useTheme()` (`theme.palette.mode`, `theme.palette.background.paper`, `theme.palette.text.primary`).
- Produces: Theme-aware `PauseSettingsModal` preserving all existing `data-testid` attributes (`bonkimals-pause-modal`, `bonkimals-pause-resume`, `bonkimals-pause-mute`, `bonkimals-graphics-*`, `bonkimals-fps-*`, `bonkimals-pause-high-contrast`, `bonkimals-arena-*`, `bonkimals-pause-leave`).

- [ ] **Step 1: Write failing test**

Create `platform-web/src/features/bonkimals/__tests__/pauseSettingsModal.test.tsx`:
```tsx
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { PauseSettingsModal } from '../components/PauseSettingsModal';
import { DEFAULT_BONKIMALS_SETTINGS } from '../lib/bonkimalsSettings';

describe('PauseSettingsModal Dark Mode & Copy', () => {
  it('does not hardcode light #fffdfb surface in dark mode and uses proper Vietnamese remap copy', () => {
    const darkTheme = createTheme({ palette: { mode: 'dark' } });
    const html = renderToStaticMarkup(
      <ThemeProvider theme={darkTheme}>
        <PauseSettingsModal
          open
          vi
          muted={false}
          settings={DEFAULT_BONKIMALS_SETTINGS}
          onResume={() => undefined}
          onToggleMute={() => undefined}
          onSettingsChange={() => undefined}
          onOpenTutorial={() => undefined}
          onLeaveRoom={() => undefined}
          onOpenRemap={() => undefined}
        />
      </ThemeProvider>,
    );
    expect(html).not.toContain('#fffdfb');
    expect(html).toContain('Gán phím điều khiển');
    expect(html).not.toContain('Nhóm phím');
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run src/features/bonkimals/__tests__/pauseSettingsModal.test.tsx`
Expected: FAIL because `#fffdfb` and `'Nhóm phím'` are present.

- [ ] **Step 3: Implement `PauseSettingsModal` fixes**

1. Use `const theme = useTheme(); const isDark = theme.palette.mode === 'dark';`.
2. Replace `PaperProps.sx` hardcoded `#fffdfb` / `#1e293b` with `bgcolor: isDark ? 'rgba(15, 23, 42, 0.96)' : '#fffdfb'`, `color: 'text.primary'`, `border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(203,213,225,0.7)'`.
3. Update `DialogTitle` to `color: 'text.primary'`.
4. Fix `Graphics` and `FPS Limit` sections: stack label above `<ToggleButtonGroup fullWidth size="small">` (`mb: 0.75`) so 320px viewports never squeeze or clip text.
5. Align `High Contrast Mode` (`Stack direction="row" alignItems="center" justifyContent="space-between"`) and `Keymap` row consistently with `Sound`.
6. Update Vietnamese copy: `'Gán phím điều khiển'` (label) and `'Đổi phím'` (button).

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/features/bonkimals/__tests__/pauseSettingsModal.test.tsx src/features/bonkimals/__tests__/bonkimalsFlowPhaseE.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/bonkimals/components/PauseSettingsModal.tsx src/features/bonkimals/__tests__/pauseSettingsModal.test.tsx
git commit -m "fix(bonkimals): fix PauseSettingsModal dark mode contrast, 320px layout, and copy"
```

---

### Task 5: Polish In-Match HUD (`MatchHudOverlay`, `StaminaRingHud`, `EmoteWheelHud`) for Clarity & 320px Mobile (P1)

**Files:**
- Modify: `platform-web/src/features/bonkimals/components/MatchHudOverlay.tsx:180-405`
- Modify: `platform-web/src/features/bonkimals/components/StaminaRingHud.tsx:45-163`
- Modify: `platform-web/src/features/bonkimals/components/EmoteWheelHud.tsx:93-116`
- Test: `platform-web/src/features/bonkimals/components/__tests__/hudAndPodiumParity.test.tsx`

**Interfaces:**
- Produces:
  - `formatHudTimerLabel(phase: string, remainingSec: number): string` exported from `MatchHudOverlay.tsx` (returns `'--'` when `phase === 'WAITING'` or `remainingSec <= 0 && phase === 'COUNTDOWN'`, otherwise `${Math.max(0, Math.ceil(remainingSec))}s`).

- [ ] **Step 1: Write failing tests**

Add assertions in `hudAndPodiumParity.test.tsx`:
1. `formatHudTimerLabel('WAITING', 0)` returns `'--'`; `formatHudTimerLabel('SCRAMBLE', 45)` returns `'45s'`.
2. `MatchHudOverlay` renders a compact alive counter (`aliveCount/totalCount`) inside the top banner for mobile viewports, and `StaminaRingHud` includes accessible `aria-label` attributes for Left/Right grab indicators.

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run src/features/bonkimals/components/__tests__/hudAndPodiumParity.test.tsx`
Expected: FAIL because `formatHudTimerLabel` is not exported.

- [ ] **Step 3: Implement HUD polish**

1. `MatchHudOverlay.tsx`:
   - Export `formatHudTimerLabel(phase: string, remainingSec: number): string` and use it in the Top-Center Match Banner instead of raw `{hud.remainingSec}s`, and only apply `error.main` color when `hud.phase === 'SCRAMBLE' && hud.remainingSec <= 30 && hud.remainingSec > 0`.
   - Show a compact `aliveCount/totalCount` pill inside the Top-Center Match Banner on `xs` (`display: { xs: 'inline-flex', sm: 'none' }`) and hide the wide Top-Left Live Scoreboard on `xs` (`display: { xs: 'none', sm: 'block' }`) so 320px screens never have overlapping top banners.
2. `StaminaRingHud.tsx`:
   - Add concise micro-label (`vi ? 'Thể lực' : 'Stamina'` or `aria-label` on L/R chips: `vi ? 'Túm tay trái' : 'Left hand grab'`, `vi ? 'Túm tay phải' : 'Right hand grab'`).
   - Adjust bottom positioning so it clears `VirtualJoystick` on touch (`xs: 112`) and sits cleanly at `sm: 24` on desktop instead of floating high at `sm: 136` over the arena floor.
3. `EmoteWheelHud.tsx`:
   - Position `bonkimals-emote-toast` at `top: { xs: 106, sm: 56 }, left: '50%', transform: 'translateX(-50%)'` (below top-center banner) so it never collides with the Top-Right Kill Feed.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/features/bonkimals/components/__tests__/hudAndPodiumParity.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/bonkimals/components/MatchHudOverlay.tsx src/features/bonkimals/components/StaminaRingHud.tsx src/features/bonkimals/components/EmoteWheelHud.tsx src/features/bonkimals/components/__tests__/hudAndPodiumParity.test.tsx
git commit -m "fix(bonkimals): polish match HUD timer, stamina placement, and 320px non-overlapping layout"
```

---

### Task 6: Ground 3D Backdrop Spectators & Clean Up Lobby/Tutorial Copy Typos (P2)

**Files:**
- Modify: `platform-web/src/features/bonkimals/three/ArenaBackdropAndProps.ts:61-158`
- Modify: `platform-web/src/features/bonkimals/components/LobbySettingsPanel.tsx:46-52`
- Modify: `platform-web/src/features/bonkimals/components/BonkimalsTutorialModal.tsx:82-104`
- Test: `platform-web/src/features/bonkimals/components/__tests__/lobbyAndLockerParity.test.tsx`
- Test: `platform-web/src/features/bonkimals/__tests__/bonkimalsTutorial.test.tsx`

**Interfaces:**
- Produces:
  - `SPECTATOR_BENCH_Y` constant (`0.12`) in `ArenaBackdropAndProps.ts` so spectators sit on visible stepped bleacher benches instead of floating at `y = 1.8`.

- [ ] **Step 1: Write failing tests**

Add assertions in `lobbyAndLockerParity.test.tsx` and `bonkimalsTutorial.test.tsx`:
1. `ROOM_MODE_OPTIONS` contains `'Sàn Đổi Màu'` and `'Cúp Tiệc Tùng'` (never `'Tóng Màu'` or `'Cung Hạ Hội'`).
2. `TUTORIAL_STEPS` contains zero garbled strings (`'béquip'`, `'circulator'`, `'Nhóm Phím'`).

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run src/features/bonkimals/components/__tests__/lobbyAndLockerParity.test.tsx src/features/bonkimals/__tests__/bonkimalsTutorial.test.tsx`
Expected: FAIL on existing typos.

- [ ] **Step 3: Implement 3D backdrop grounding & copy fixes**

1. `ArenaBackdropAndProps.ts`:
   - Add stepped pastel bleacher benches along the back (`z = -7.35`, `y = -0.18`, width `13.6`, height `0.6`, depth `1.4`) and left/right sides (`x = ±8.55`, `y = -0.18`, width `1.2`, height `0.6`, depth `8.2`).
   - Place cheering spectators seated ON the bleachers (`y = 0.12` instead of `y = 1.8`) so they are visibly grounded and never decapitated by the top viewport edge.
   - Ground background backdrop blocks (`y = 0.85` with a soft pastel base trim) so they don't float awkwardly behind the string lights.
2. `LobbySettingsPanel.tsx:48, 50`:
   - `viLabel: 'Sàn Đổi Màu'` (was `'Tóng Màu'`) and `viLabel: 'Cúp Tiệc Tùng'` (was `'Cung Hạ Hội'`).
3. `BonkimalsTutorialModal.tsx:85-98`:
   - Fix `'cấp béquip'` → `'vật phẩm tăng sức mạnh'`, `'màn hình thoát circulator'` → `'bảng chỉ số và thông báo trạng thái'`, `'Nhóm Phím'` → `'Gán Phím'`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run src/features/bonkimals/components/__tests__/lobbyAndLockerParity.test.tsx src/features/bonkimals/__tests__/bonkimalsTutorial.test.tsx src/features/bonkimals/three/__tests__/wave5ThreePipeline.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/bonkimals/three/ArenaBackdropAndProps.ts src/features/bonkimals/components/LobbySettingsPanel.tsx src/features/bonkimals/components/BonkimalsTutorialModal.tsx src/features/bonkimals/components/__tests__/lobbyAndLockerParity.test.tsx src/features/bonkimals/__tests__/bonkimalsTutorial.test.tsx
git commit -m "fix(bonkimals): ground 3D backdrop spectators on bleachers and fix Vietnamese copy typos"
```

---

### Task 7: End-to-End Verification (Playwright E2E + Axe-Core + 320px Mobile + `npm run verify:ci`)

**Files:**
- Create: `platform-web/tests/playwright/bonkimals-ui-ux-audit.spec.ts`

**Interfaces:**
- Consumes: All fixes from Tasks 1–6.

- [ ] **Step 1: Write Playwright E2E regression spec**

Create `platform-web/tests/playwright/bonkimals-ui-ux-audit.spec.ts` covering:
1. Navigating to `/bonkimals/rooms/BOT-PARTY` and `/bonkimals/rooms/BOT_PARTY` renders the Room Lobby (`[data-testid="bonkimals-start-match-btn"]`) — NOT an empty `0s` match screen.
2. Clicking "Bắt đầu trận" starts the match, hides the lobby, and ticks the HUD timer / phase cleanly.
3. Opening Pause (`[data-testid="bonkimals-pause-btn"]`) and Remap (`[data-testid="bonkimals-keymap-modal"]`): clicking Change + pressing `Escape` cancels cleanly; clicking Change + pressing `K` updates the displayed key.
4. Viewport `320x568` (mobile) on `/bonkimals` and `/bonkimals/rooms/BOT-PARTY` has `document.documentElement.scrollWidth <= window.innerWidth`.
5. `@axe-core/playwright` check on lobby & pause modal reports zero `critical`/`serious` violations.

- [ ] **Step 2: Run full frontend CI parity gate**

Run (in `platform-web/`):
```bash
npm run verify:ci
```
Expected: `check:deps`, `typecheck`, `lint`, `vitest run`, and `vite build` all exit 0 with zero errors.

- [ ] **Step 3: Run Playwright E2E suite**

Run (in `platform-web/`):
```bash
npx playwright test tests/playwright/bonkimals-ui-ux-audit.spec.ts
```
Expected: All test cases PASS.

- [ ] **Step 4: Commit**

```bash
git add tests/playwright/bonkimals-ui-ux-audit.spec.ts
git commit -m "test(bonkimals): add Playwright UI/UX audit E2E and accessibility regression tests"
```
