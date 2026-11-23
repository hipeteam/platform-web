# UI/UX Wave 3 (Bundle Optimization, Remaining Large Panels & Auth/Admin Audit) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduce initial bundle weight (`daylight`/`three` chunks), add automated 320px/Light-Dark/axe-core E2E audit coverage for authenticated & Admin routes, and decompose the 5 remaining oversized non-engine UI panels (`DaylightHero`, `EyeErgoView`, `RealtimePvpPanel`, `BeastDetailPanel`, `BeastGachaModal`) into focused modules with pure-logic unit tests.

**Architecture:** Five independent sequential tasks (P11–P15). P11 optimizes bundle splitting (`vite.config.ts` + lazy `quoteData` loading in `DaylightQuoteCard`), P12 adds mocked-auth Playwright audit coverage for `/account`, `/love-lab`, `/admin/ai-hub/*`, and `/admin/agentflow/*`, P13 decomposes Daylight's two largest panels (`DaylightHero`, `EyeErgoView`) and expands the ESLint hex guardrail, P14 decomposes `RealtimePvpPanel`, and P15 decomposes `BeastDetailPanel` & `BeastGachaModal` followed by full `npm run verify:ci`.

**Tech Stack:** React 18, TypeScript 5.8, Vite 8, MUI v5, TanStack Query v5, Vitest 5, Playwright + `@axe-core/playwright`, ESLint 9 (zero new npm dependencies).

**Spec:** Follow-up Wave 3 from the UI/UX review (`ui_ux_review.md`) and P0–P10 completion baseline (`docs/superpowers/plans/2026-11-23-ui-ux-p0-audit.md`).

## Global Constraints

- Zero new npm dependencies (`package.json` and `package-lock.json` must remain untouched; `npm run check:deps` must pass).
- Preserve 100% of existing public exports, route URLs, API contracts, `data-testid` attributes, and `aria-label` attributes.
- Zero `as any` or `@ts-ignore` in any created or modified file.
- Support 320px mobile width without page-level horizontal overflow (`scrollWidth <= innerWidth + 1`), Light & Dark modes, and `prefers-reduced-motion`.
- Use `@/lib/design-tokens`, `@/components/ui`, and `@/lib/i18n` for chrome UI; isolate game-only colors in `*Palette.ts` files.
- Never commit directly without verification; `git push --no-verify` is forbidden.

## Review Focus

1. **Lazy `quoteData` flash/fallback on first paint:** `DaylightQuoteCard` renders synchronously inside `Layout` on `/`; while the dynamic `import('../services/quoteData')` chunk resolves (or if a chunk load fails), it must render a stable placeholder/fallback without layout shift, uncaught promise rejection, or empty accessible text (pinned in Task 1 test).
2. **Mocked-auth E2E route leaks or unhandled API calls:** Authenticated/Admin routes fire parallel queries (`/api/auth/me`, `/api/ai-hub/*`, `/api/admin/agentflow/*`, `/api/love-lab/*`); any unmocked endpoint must not trigger `pageerror` or redirect loop back to `/admin/login` (pinned in Task 2 test).
3. **Timer/audio/rAF cleanup on unmount in `EyeErgoView` and `RealtimePvpPanel`:** Unmounting mid-countdown or mid-matchmaking must clear intervals, timeouts, and WebSocket/listener subscriptions without state updates on unmounted components (pinned in Tasks 3 & 4 tests).
4. **Pure evolution/form/creature mapping parity in `BeastDetailPanel` & `RealtimePvpPanel`:** Existing exported helpers (`playerBeastToCreature`, `evolutionLine`, `formSlides`) are consumed by sibling modules and tests; moving them into utils and re-exporting must preserve identical return shapes for missing/unknown `speciesId` (pinned in Tasks 4 & 5 tests).
5. **Gacha animation & reduced-motion guard in `BeastGachaModal`:** When `prefers-reduced-motion: reduce` is active or when closing the modal mid-roll, pending reveal timers must be cleared and the result must remain accessible via keyboard (pinned in Task 5 test).

---

### Task 1 (P11): Bundle Splitting (`vite.config.ts`) & Lazy `quoteData` Loading

**Files:**
- Create: `src/features/daylight/services/quoteLoader.ts`
- Create: `src/features/daylight/services/__tests__/quoteLoader.test.ts`
- Modify: `src/features/daylight/components/DaylightQuoteCard.tsx`
- Modify: `vite.config.ts:115-141`

**Interfaces:**
- Consumes: `QUOTES_DATA`, `getDailyQuoteIndex` from `src/features/daylight/services/quoteData.ts` (unchanged for backward compatibility with `daylight.test.ts` and `features/daylight/index.ts`).
- Produces:
  - `loadDailyQuote(date?: Date): Promise<QuoteItem>` and `loadQuotesCatalog(): Promise<readonly QuoteItem[]>` in `src/features/daylight/services/quoteLoader.ts`.
  - Clean vendor chunk split in `vite.config.ts` separating `three-core`, `three-addons`, and `phaser-vendor` so `vite build` emits no avoidable chunk warnings on app code.

- [ ] **Step 1: Write failing unit tests for `quoteLoader`**

Create `src/features/daylight/services/__tests__/quoteLoader.test.ts` testing:
1. `loadQuotesCatalog()` dynamically loads `QUOTES_DATA` and returns a non-empty array with `vi` and `en` fields.
2. `loadDailyQuote(new Date('2026-11-23T00:00:00Z'))` returns the exact quote matching `QUOTES_DATA[getDailyQuoteIndex(date)]`.
3. Calling `loadQuotesCatalog()` twice caches the in-flight/resolved promise (single dynamic import).
4. `DaylightQuoteCard` handles pending load state gracefully without throwing or rendering empty text.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/features/daylight/services/__tests__/quoteLoader.test.ts`
Expected: FAIL (`quoteLoader` module not found).

- [ ] **Step 3: Implement `quoteLoader.ts` and update `DaylightQuoteCard.tsx`**

- Implement `loadQuotesCatalog()` and `loadDailyQuote(date?: Date)` in `src/features/daylight/services/quoteLoader.ts` using dynamic `import('./quoteData')` with promise memoization and safe fallback if rejected.
- Update `src/features/daylight/components/DaylightQuoteCard.tsx` to use `loadQuotesCatalog()` asynchronously inside `useEffect` with an `active` cancellation flag (removing the static top-level `import { QUOTES_DATA } from '../services/quoteData'` so `quoteData` moves into its own lazy chunk).
- Update `vite.config.ts` `manualChunks(id)` to route:
  - `node_modules/three/examples/` → `'three-addons'`
  - `node_modules/three/` → `'three-core'`
  - `node_modules/phaser/` → `'phaser-vendor'`

- [ ] **Step 4: Run tests and production build to verify chunk split**

Run:
- `npm test -- --run src/features/daylight`
- `npm run typecheck && npm run lint && npm run build`
Expected: All daylight tests pass, `quoteData` appears as a separate lazy chunk in `vite build` output, `daylight` chunk shrinks significantly, 0 errors.

- [ ] **Step 5: Definition of Done (Task 1)**
- `quoteData.ts` exports unchanged; `daylight.test.ts` passes untouched.
- `DaylightQuoteCard` has zero layout jump or unhandled rejection on unmount.
- `npm run typecheck`, `npm run lint`, `npm test -- --run src/features/daylight`, and `npm run build` all pass.

---

### Task 2 (P12): Authenticated & Admin E2E Audit (`320px`, Light/Dark, `axe-core`)

**Files:**
- Create: `tests/playwright/ui-ux-auth-admin-audit.spec.ts`
- Modify (only if critical/serious a11y or 320px overflow violations are discovered): targeted component files in `src/pages/UserAccountPage.tsx`, `src/features/admin/`, `src/features/ai-hub/`, `src/features/agentflow/`, `src/features/love-lab/`

**Interfaces:**
- Consumes: Mock auth/API pattern from `tests/playwright/admin-smoke.spec.ts` (`/api/auth/refresh`, `/api/auth/me`, `/api/accounts/save`, `/api/admin/agentflow/**`) and theme setup from `tests/playwright/ui-ux-baseline-audit.spec.ts` (`localStorage.setItem('theme-mode', mode)`).
- Produces: Automated Playwright audit covering 6 authenticated/admin routes (`/account`, `/love-lab`, `/admin/ai-hub`, `/admin/ai-hub/quota-resets`, `/admin/ai-hub/users`, `/admin/agentflow`) × 2 themes (`light`/`dark`) × 2 projects (`chromium`, `mobile-320`) = 24 test cases.

- [ ] **Step 1: Write `tests/playwright/ui-ux-auth-admin-audit.spec.ts`**

- Reuse the `page.route` mocking pattern from `admin-smoke.spec.ts` plus safe empty/mock JSON handlers for `/api/ai-hub/**`, `/api/love-lab/**`, and `/api/admin/assets/**` so zero unmocked network errors occur.
- Assert on every route × theme × viewport:
  1. `pageErrors` is empty (`expect(pageErrors).toEqual([])`).
  2. `document.documentElement.scrollWidth <= window.innerWidth + 1` (0 horizontal overflow at 320px and desktop).
  3. `new AxeBuilder({ page }).analyze()` returns **0 `critical`** and **0 `serious`** violations.

- [ ] **Step 2: Run the new audit spec to discover baseline violations**

Run: `npx playwright test tests/playwright/ui-ux-auth-admin-audit.spec.ts --workers=2 --reporter=list`
Expected: Identifies any real 320px overflow, contrast, or ARIA issues on `/account`, `/love-lab`, and Admin pages.

- [ ] **Step 3: Apply minimal surgical fixes for any discovered violations**

- Fix any `critical`/`serious` axe violations (missing `aria-label`, contrast via `semantic()`/`text()` tokens, `tabIndex={0}` on scrollable regions) and any 320px horizontal overflow directly in the affected files without refactoring unrelated code.

- [ ] **Step 4: Re-run audit spec + existing admin smoke tests**

Run:
- `npx playwright test tests/playwright/ui-ux-auth-admin-audit.spec.ts tests/playwright/admin-smoke.spec.ts --workers=2 --reporter=list`
- `npm run typecheck && npm run lint`
Expected: **24/24** auth/admin audit cases pass with 0 `critical` and 0 `serious` violations; `admin-smoke.spec.ts` passes.

- [ ] **Step 5: Definition of Done (Task 2)**
- All 6 authenticated/admin routes verified across Light/Dark and Desktop/320px with strict 0 overflow, 0 `pageerror`, 0 axe `critical`/`serious`.

---

### Task 3 (P13): Decompose `DaylightHero.tsx` (731 lines) & `EyeErgoView.tsx` (717 lines)

**Files:**
- Create: `src/features/daylight/components/hero/daylightHeroUtils.ts`
- Create: `src/features/daylight/components/hero/__tests__/daylightHeroUtils.test.ts`
- Create: `src/features/daylight/components/hero/DaylightMascotStage.tsx`
- Create: `src/features/daylight/components/hero/DaylightQuickActions.tsx` (or section matching actual JSX blocks)
- Modify: `src/features/daylight/components/DaylightHero.tsx` (731 → `< 380` lines)
- Create: `src/features/daylight/components/utility/eye-ergo/eyeErgoUtils.ts`
- Create: `src/features/daylight/components/utility/eye-ergo/__tests__/eyeErgoUtils.test.ts`
- Create: `src/features/daylight/components/utility/eye-ergo/EyeErgoTimerCard.tsx`
- Create: `src/features/daylight/components/utility/eye-ergo/EyeErgoExercisesPanel.tsx`
- Modify: `src/features/daylight/components/utility/EyeErgoView.tsx` (717 → `< 350` lines)

**Interfaces:**
- Consumes: `@/lib/design-tokens` (`surface`, `border`, `semantic`, `text`, `accent`), `@/lib/i18n`.
- Produces:
  - Preserves exact exports `VIRAL_STATUS_PHRASES` and `DaylightHero` from `DaylightHero.tsx` (re-exporting `VIRAL_STATUS_PHRASES` from `daylightHeroUtils.ts`).
  - Preserves exact export `EyeErgoView` from `EyeErgoView.tsx`.
  - Pure utilities in `daylightHeroUtils.ts` (greeting/time-slot/viral phrase selection) and `eyeErgoUtils.ts` (20-20-20 timer formatting, phase transition, progress percentage clamping).

- [ ] **Step 1: Write failing unit tests for `daylightHeroUtils` and `eyeErgoUtils`**

- `daylightHeroUtils.test.ts` (4–6 tests): time-of-day slot mapping (morning/afternoon/evening/night), deterministic/bounded phrase picking for `vi`/`en`, `VIRAL_STATUS_PHRASES` non-empty parity.
- `eyeErgoUtils.test.ts` (4–6 tests): `formatCountdown(seconds)`, `computeProgressPercent(remaining, total)` clamped `[0, 100]`, work→break→work phase transition, clean interval cleanup on unmount.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- --run src/features/daylight/components/hero src/features/daylight/components/utility/eye-ergo`
Expected: FAIL (modules not found).

- [ ] **Step 3: Extract utils and UI subcomponents for `DaylightHero` and `EyeErgoView`**

- Move pure data/math into `daylightHeroUtils.ts` and `eyeErgoUtils.ts`.
- Extract cohesive visual sections into `hero/*.tsx` and `utility/eye-ergo/*.tsx`.
- Replace hardcoded hex colors in the extracted chrome UI with `@/lib/design-tokens` / `theme.palette` (preserving WCAG AA contrast verified in P1).
- Ensure `EyeErgoView` cleans up all timers/audio contexts on unmount and respects `prefers-reduced-motion`.

- [ ] **Step 4: Run tests, lint, typecheck, and Daylight E2E**

Run:
- `npm run typecheck && npm run lint`
- `npm test -- --run src/features/daylight`
- `npx playwright test tests/playwright/daylight-tools.spec.ts tests/playwright/ui-ux-baseline-audit.spec.ts -g "daylight|/" --workers=2 --reporter=list`
Expected: All pass with 0 errors.

- [ ] **Step 5: Definition of Done (Task 3)**
- `DaylightHero.tsx` < 380 lines, `EyeErgoView.tsx` < 350 lines, exports & contrast preserved.

---

### Task 4 (P14): Decompose `RealtimePvpPanel.tsx` (1,167 lines)

**Files:**
- Create: `src/features/anima-arena/components/pvp/pvpUtils.ts`
- Create: `src/features/anima-arena/components/pvp/__tests__/pvpUtils.test.ts`
- Create: `src/features/anima-arena/components/pvp/pvpPalette.ts`
- Create: `src/features/anima-arena/components/pvp/PvpLobbyView.tsx`
- Create: `src/features/anima-arena/components/pvp/PvpBattleHud.tsx`
- Create: `src/features/anima-arena/components/pvp/PvpMatchResultDialog.tsx`
- Modify: `src/features/anima-arena/components/RealtimePvpPanel.tsx` (1,167 → `< 480` lines)

**Interfaces:**
- Consumes: `useAnimaRealtime`, `beastCatalog`, `beastInventoryService`, `@/components/ui` (`ResponsiveDialog`, `QueryState`).
- Produces:
  - Preserves exact exports `playerBeastToCreature(beast: PlayerBeast): Creature` and `RealtimePvpPanel` from `RealtimePvpPanel.tsx` (re-exporting `playerBeastToCreature` from `pvpUtils.ts`).
  - Pure PvP helpers in `pvpUtils.ts` (`playerBeastToCreature`, room code formatting/validation, turn timer & HP percentage clamping, fallback handling for unknown `speciesId`).

- [ ] **Step 1: Write failing unit tests in `pvpUtils.test.ts`**

Test:
1. `playerBeastToCreature` maps valid `PlayerBeast` fields (stats, level, skills, element) accurately.
2. `playerBeastToCreature` handles unknown `speciesId` gracefully without throwing.
3. Room code normalization/validation and HP/timer percentage clamping `[0, 100]`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --run src/features/anima-arena/components/pvp`
Expected: FAIL (`pvpUtils` not found).

- [ ] **Step 3: Extract `pvpUtils.ts`, `pvpPalette.ts`, and PvP UI subcomponents**

- Isolate game-specific colors into `pvpPalette.ts`.
- Split lobby/matchmaking view, live battle HUD/action bar, and match result dialog into focused components under `components/pvp/`.
- Keep realtime socket/lifecycle orchestration cleanly inside `RealtimePvpPanel.tsx` (< 480 lines) with verified cleanup on unmount.

- [ ] **Step 4: Run tests, typecheck, and lint**

Run:
- `npm run typecheck && npm run lint`
- `npm test -- --run src/features/anima-arena`
Expected: All Anima Arena unit tests pass (including new `pvpUtils.test.ts`), 0 errors.

- [ ] **Step 5: Definition of Done (Task 4)**
- `RealtimePvpPanel.tsx` < 480 lines, exports & realtime protocol 100% preserved.

---

### Task 5 (P15): Decompose `BeastDetailPanel.tsx` (895 lines) & `BeastGachaModal.tsx` (886 lines) + Full `verify:ci`

**Files:**
- Create: `src/features/anima-arena/components/beast-detail/beastDetailUtils.ts`
- Create: `src/features/anima-arena/components/beast-detail/__tests__/beastDetailUtils.test.ts`
- Create: `src/features/anima-arena/components/beast-detail/BeastEvolutionStrip.tsx`
- Create: `src/features/anima-arena/components/beast-detail/BeastStatsSkillsPanel.tsx`
- Modify: `src/features/anima-arena/components/BeastDetailPanel.tsx` (895 → `< 420` lines)
- Create: `src/features/anima-arena/components/gacha/gachaUtils.ts`
- Create: `src/features/anima-arena/components/gacha/__tests__/gachaUtils.test.ts`
- Create: `src/features/anima-arena/components/gacha/gachaPalette.ts`
- Create: `src/features/anima-arena/components/gacha/GachaRevealStage.tsx`
- Create: `src/features/anima-arena/components/gacha/GachaRatesHistoryPanel.tsx`
- Modify: `src/features/anima-arena/components/BeastGachaModal.tsx` (886 → `< 420` lines)

**Interfaces:**
- Consumes: `beastCatalog`, `gacha-rates`, `@/components/ui` (`ResponsiveDialog`).
- Produces:
  - Preserves exact exports `BeastDetailPanelProps`, `evolutionLine(speciesId: string): string[]`, `formSlides(speciesId: string)`, `BeastDetailPanel` from `BeastDetailPanel.tsx`.
  - Preserves exact exports `BeastGachaModalProps`, `BeastGachaModal` from `BeastGachaModal.tsx`.

- [ ] **Step 1: Write failing unit tests for `beastDetailUtils` and `gachaUtils`**

- `beastDetailUtils.test.ts` (5+ tests): `evolutionLine` for multi-stage species, single-stage species, and unknown `speciesId`; `formSlides` ordering and metadata.
- `gachaUtils.test.ts` (5+ tests): pity counter progress calculation, pull cost affordability check (1x/10x), reduced-motion reveal duration (`0ms` when `prefersReducedMotion` is true).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- --run src/features/anima-arena/components/beast-detail src/features/anima-arena/components/gacha`
Expected: FAIL (modules not found).

- [ ] **Step 3: Extract utils, palette, and subcomponents for both panels**

- Refactor `BeastDetailPanel.tsx` (< 420 lines) keeping all re-exports intact.
- Refactor `BeastGachaModal.tsx` (< 420 lines), isolating 62 hardcoded hex values into `gachaPalette.ts`, ensuring pending reveal timers clear on modal close/unmount, and skipping flashy reveal delays when `prefers-reduced-motion: reduce` is active.

- [ ] **Step 4: Run FULL CI Parity Gate & E2E Audits**

Run:
- `npm run verify:ci` (`check:deps` + `typecheck` + `lint` + `vitest run` + `vite build`)
- `npx playwright test tests/playwright/ui-ux-baseline-audit.spec.ts tests/playwright/ui-ux-auth-admin-audit.spec.ts tests/playwright/anima-arena.spec.ts --workers=2 --reporter=list`
Expected: 100% pass across all unit tests, build, and Playwright suites (56+ audit cases + anima-arena E2E).

- [ ] **Step 5: Definition of Done (Task 5)**
- `BeastDetailPanel.tsx` < 420 lines, `BeastGachaModal.tsx` < 420 lines.
- Full `npm run verify:ci` and all Playwright audit specs pass cleanly.
