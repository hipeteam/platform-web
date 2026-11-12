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
