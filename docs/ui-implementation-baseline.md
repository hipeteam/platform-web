# UI implementation baseline

Updated for the full Beast Arena game space (`AnimaArenaPage`), dedicated game shell, multi-region campaign world map (2D topographic default + 3D diorama prototype), and internal game navigation routes.

## Scope and keep/delete list

- **Keep:** existing routes and game features, including `/`, `/daylight`, `/hub`, `/games`, `/games/birdie-bash`, `/games/faction-survival`, `/backlog2redmine`, `/anima-arena*`, `/arena`, and the existing admin and utility routes. Faction Survival Warfare files and behavior are out of scope and remain intact.
- **Delete (completed scope):** unified Money Capital / Capital Flow Radar frontend routes, navigation, API/types/fixture/page code, and domain-specific documentation/build configuration were removed from scope per authorized domain-removal task. No backend endpoint or unrelated game code is deleted by this frontend doc update.
- **Scope isolation:** Global `Layout` (`src/components/Layout.tsx`) preserves its exact header, floating sidebar, and mobile bottom bar on all non-game routes. When the active pathname is inside the Anima Arena game space (`/anima-arena*` or `/arena`), `Layout` suppresses the global floating quote topbar, desktop sidebar, and mobile bottom bar so the dedicated Beast Arena game shell has full viewport space without overlapping floating controls.

## Verified frontend stack

Versions from `package.json` and `package-lock.json`: React/React DOM 18.3.1, Vite 8.3.5, TypeScript 5.8.2, MUI 5.15.15, React Router 7.18.5, TanStack Query 5.56.2, Axios 1.21.0, Three.js 0.187.0, Motion 14.9.1. No new package dependency is added.

## App structure and behavior

- `src/main.tsx` mounts `App` in React Strict Mode.
- `src/App.tsx` composes QueryClient, theme, language, auth, AI Hub providers, the global error boundary, and `RouterProvider`.
- `src/routes/app-router.tsx` uses a lazy-loaded React Router data router inside `Layout`; route errors (`RouteErrorPage`) and not-found handling (`NotFoundPage`) remain intact.
- `src/pages/AnimaArenaPage.tsx` provides the dedicated game shell for Beast Arena and Slither Arena, including exit link, live resource header, squad readiness, and addressable sub-navigation for campaign/sanctuary/collection/team/combat/summon/slither (and `/arena` alias).

## Existing verification commands

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run preview`, `npm run dev`, and `npm run test:e2e`.

## Auth unification (2026-11-13)

Backend (`devnexus-backend`):
- `app/services/auth_service.py` (new): unified `login_user()` / `logout_user()` supporting both `pbkdf2` and `pbkdf2_sha256` hash formats, rate-limited via `AdminSessionVerifier`, single `devnexus_session` cookie.
- `app/schemas/auth.py` (new): `UnifiedLoginRequest`, `UnifiedLoginResponse`, `UnifiedLogoutResponse` schemas.
- `app/routes/auth.py` (new): `/auth/login`, `/auth/logout`, `/auth/me` routes (router registered via `anima_accounts.auth_router` alias).
- `app/routes/anima_accounts.py`: `login_account` delegates to `login_user()`; `LoginBody.username` max_length 32→120; `/forgot-password` returns generic 200; `_secret()` fail-fast outside dev/test.
- `app/services/ai_hub/security.py`: removed dead duplicate `raise`.
- `app/utils/datetime.py` (new): `utc_now_naive()` replaces all 19 `datetime.utcnow()` calls.
- Tests: 218 passed, 6 pre-existing migration failures (unchanged).

Frontend (`devnexus-frontend`):
- `src/components/auth/AuthModal.tsx`: `autoComplete="username"`/`current-password`; `aria-invalid`/`aria-describedby` on login fields; `aria-pressed` on show-password toggle; `aria-labelledby` on dialog; dialog heading `id="auth-modal-title"`; `prefers-reduced-motion` disables shake + mascot; `syncCaret` debounced via `requestAnimationFrame`; `AbortController` for login; OTP field `autoFocus` on verify step.
- `src/lib/auth-context.tsx`: `login()` accepts optional `AbortSignal`.
- `src/features/anima-arena/services/animaCloudSync.ts`: `connectCloudAccount()` accepts optional `signal` and passes to `api.post()`.
- `src/lib/account-policy.test.ts` (new): vitest for `validateRegistration`/`validateProfile`.
- `tests/playwright/auth-login.spec.ts` (new): 7 tests covering login, generic error (no enumeration), forgot-password generic 200, mobile overflow, accessible name, reduced motion.
- Verified: `npm run typecheck` clean, `npm run lint` no new issues, `npm test` 432 passed, `npm run build` success, `npm run test:e2e` 7 passed.
