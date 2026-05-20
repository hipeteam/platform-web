# Frontend Agent Guide

## Purpose
- Frontend guidance for the Vite React app in this folder only.
- Use this file for routing. Load only the skill relevant to the current frontend task.

## Repo Map
- `src/App.tsx`: React Router setup, providers, app routes.
- `src/main.tsx`: React entrypoint.
- `src/components/`: reusable UI components, including `Layout`.
- `src/components/admin/`: admin version-management UI.
- `src/components/effects/`: visual effect components.
- `src/pages/`: route-level pages.
- `src/services/api.ts`: Axios API client for backend `/api` routes.
- `src/types/`: shared TypeScript API/domain types.
- `src/lib/`: TanStack Query client and theme mode context.
- `src/theme.ts`, `src/styles/`: MUI theme and global styling.
- `vite.config.ts`: Vite React config, aliases, dev proxy.

## Skill Routing
- UI, layout, pages, MUI theme: `.agents/skills/frontend-ui/SKILL.md`
- Axios API client, query data contracts, frontend/backend integration: `.agents/skills/api-client/SKILL.md`
- Reviews: `.agents/skills/code-review/SKILL.md`
- Large or unclear tasks: `.agents/skills/token-optimization/SKILL.md`

## Core Guardrails
- Do not load all skills by default; load only skills relevant to the task.
- Inspect changed files first before broad review or refactor.
- Avoid unnecessary full repo scans; search specific symbols, components, routes, or API names first.
- Do not hardcode secrets, tokens, credentials, account IDs, production URLs, or API keys.
- Keep API base URL environment-driven through `VITE_API_URL` or the Vite `/api` proxy.
- Preserve existing stack choices: React 18, Vite, TypeScript, MUI, React Router, TanStack Query, Axios.
- Do not leave demo/static admin data in production UI unless clearly marked as mock.
- Do not keep framework directives such as Tailwind unless the repo configures that framework.
- Avoid reading or editing generated/heavy paths: `node_modules/`, `dist/`, coverage output.
- Existing npm scripts are `npm run dev`, `npm run build`, and `npm run preview`.
