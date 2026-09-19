# Frontend Agent Guide

## Purpose

- Frontend guidance for the Vite React application in this folder only.
- Inherit the repository-root `AGENTS.md` and apply this file to frontend changes.
- Load only the skill relevant to the current task.

## Repo Map

Verify these paths before editing and update this section if the repository differs.

- `src/App.tsx`: application composition and providers.
- `src/main.tsx`: React entry point.
- `src/routes/app-router.tsx`: React Router route definitions and route-level error handling.
- `src/components/`: reusable UI components, including `Layout`.
- `src/components/admin/`: removed legacy admin page components; version APIs remain for retained backend compatibility.
- `src/components/effects/`: visual effect components.
- `src/pages/`: route-level pages.
- `src/services/api.ts`: Axios API client for backend `/api` routes.
- `src/types/`: shared TypeScript API and domain types.
- `src/lib/`: TanStack Query client and theme-mode context.
- `src/theme.ts` and `src/styles/`: MUI theme and global styling.
- `vite.config.ts`: Vite React configuration, aliases, and development proxy.

## Skill Routing

- UI, layout, pages, and MUI theme: `.agents/skills/frontend-ui/SKILL.md`
- Axios client, TanStack Query contracts, and frontend-backend integration: `.agents/skills/api-client/SKILL.md`
- Reviews: `.agents/skills/code-review/SKILL.md`
- Large or unclear tasks: `.agents/skills/token-optimization/SKILL.md`

Load only the required skill. If a listed skill is missing, report it and follow existing repository patterns when safe.

## Frontend Discovery

Before production UI changes:

- inspect `package.json`, the lockfile, `vite.config.ts`, `src/routes/app-router.tsx`, `src/App.tsx`, `src/main.tsx`, the layout, theme, query client, API client, and representative pages;
- record exact versions rather than relying on this guide's stack summary;
- inventory every route, redirect, navigation item, lazy import, page test, story, fixture, and page-specific asset;
- identify the exact `Backlog2Redmine` route, page, critical interactions, API calls, permissions, and direct and transitive dependencies;
- inspect existing error boundaries, loading states, not-found behavior, localization, formatting, test setup, and CI commands;
- update the repository-root `docs/ui-implementation-baseline.md` before deleting or adding pages.

## Stack Guardrails

- Preserve React 18, Vite, TypeScript, MUI, React Router, TanStack Query, and Axios.
- Reuse the existing `Layout`, providers, MUI theme, spacing, typography, components, API client, and query client.
- Do not introduce Tailwind directives, shadcn, another component library, another router, another query library, or another HTTP client.
- Do not add a chart, graph, form, state-management, testing, or accessibility dependency without checking existing dependencies and obtaining approval when it is new.
- Keep the API base URL environment-driven through `VITE_API_URL` or the configured Vite `/api` proxy.
- Do not hardcode secrets, tokens, credentials, account IDs, production URLs, or API keys.

## Legacy Page Cleanup

The required legacy end state is to keep `Backlog2Redmine` and remove every other existing route-level page before adding the Capital Flow Radar screens.

Before deletion:

- create explicit keep and delete lists in the repository-root `docs/ui-implementation-baseline.md`;
- trace routes from `src/routes/app-router.tsx`, navigation from `Layout` or its equivalent, lazy imports, redirects, tests, stories, fixtures, effects, assets, and API calls;
- keep providers, layouts, theme code, query configuration, API infrastructure, shared components, auth code, error handling, and utilities needed by `Backlog2Redmine` or the new screens;
- distinguish route-level pages from reusable components before deleting `src/pages/` contents;
- use explicit paths and avoid broad directory deletion until retained dependencies are isolated.

After deletion:

- remove stale routes, navigation entries, redirects, imports, tests, stories, fixtures, and page-only assets;
- preserve the existing `Backlog2Redmine` route unless a route change is explicitly approved;
- verify its direct URL, navigation, permissions, critical interactions, API requests, and error feedback;
- run the verified frontend checks and production build;
- inspect browser console output and required network requests.

Do not delete a backend endpoint as part of this cleanup. Record apparently unused endpoints for separate review.

## Routing Rules

- Use the existing React Router pattern in `src/routes/app-router.tsx`.
- Use React Router parameter syntax such as `/themes/:slug` and `/evidence/:claimId`.
- Reuse the existing not-found, unauthorized, redirect, and layout behavior.
- Serialize shareable filters through the existing URL-search-parameter convention.
- Browser Back and Forward must restore prior filter state.
- Do not create a second router or a parallel application shell.

## Data and Query Rules

- Keep HTTP behavior in `src/services/api.ts` or its established modules, not inside page components.
- Keep shared API and domain types in `src/types/` or the established generated-client location.
- Use TanStack Query for server state and follow existing query-key, retry, cancellation, cache, and invalidation conventions.
- Validate or safely narrow untrusted API payloads at the client boundary when the project provides a validation pattern.
- Keep authoritative financial calculations out of presentation components.
- Use deterministic fixtures behind the same adapter and types when an endpoint is unavailable.
- Never leave unmarked demo or static admin data in production UI.
- Preserve request IDs and map backend errors to user-safe UI messages.

## UI and MUI Rules

- Extend the existing MUI theme instead of adding a separate token system.
- Prefer existing shared components before creating new ones.
- Keep page components focused on composition; extract reusable behavior only after repeated use or when the component contract is clear.
- Use semantic elements and MUI components with correct accessible names, labels, descriptions, and focus behavior.
- Do not encode evidence state, quality, trend, or source health by color alone.
- Use stable-size skeletons and avoid layout shift.
- Provide explicit loading, background refresh, empty, filtered-empty, partial, stale, error, unauthorized, and not-found states where applicable.
- Charts and graphs require an accessible name, text summary, and equivalent table or list.
- Support 320 CSS pixels without page-level horizontal scrolling, except inside a labeled graph or two-dimensional table region.
- Respect reduced-motion preferences, including components under `src/components/effects/`.

## Capital Flow Radar Routes

Map these defaults to the existing route structure during discovery:

- Overview: `/overview` or the approved home route.
- Capital Flow: `/flows`.
- Theme Explorer: `/themes/:slug`.
- Vietnam: `/countries/vietnam`.
- Flow Graph: `/graph`.
- Evidence: `/evidence/:claimId`.
- AI Research: `/research`.

Do not register a route until its loading, error, not-found, and authorization behavior are decided.

## Testing and Commands

- Verified scripts are `npm run dev`, `npm run build`, `npm run preview`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run test:e2e`.
- Record any existing format, lint, type-check, unit, component, E2E, and accessibility scripts in the baseline.
- If a required quality command or test framework is missing, report the gap and propose the smallest compatible addition. Do not silently install it.
- Test user-visible behavior rather than component internals.
- Cover route loading, filter URL state, evidence drill-down, empty and failure states, unauthorized and not-found access, and retained `Backlog2Redmine` workflows.
- Use stable fixtures for screenshots and E2E tests.
- Run E2E tests against the production build or established preview server when the project supports it.

## Frontend Completion Criteria

- The page is integrated with the existing layout, router, theme, query client, API client, auth behavior, and error handling.
- Relevant UI states are implemented.
- Desktop and 320-pixel mobile views pass visual review.
- Keyboard, focus, reflow, and automated accessibility checks pass when tooling exists.
- The production build succeeds with no new console error or failed required request.
- Relevant tests pass, or missing test infrastructure is explicitly reported and approved.
- Documentation and the baseline reflect actual routes, components, commands, and limitations.
