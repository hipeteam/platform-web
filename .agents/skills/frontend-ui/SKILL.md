---
name: frontend-ui
description: "Work on Vite React UI, routing, MUI components, theme, and page layout."
---

# Frontend UI

## Name
frontend-ui

## Description
Work on Vite React UI, routing, MUI components, theme, and page layout.

## When To Use
- Changing `src/App.tsx`, `src/routes/app-router.tsx`, `src/pages/`, `src/features/`, `src/components/`, `src/theme.ts`, or CSS.
- Adding routes, tabs, admin screens, or visual effect components.
- Adjusting light/dark theme behavior or MUI styling.

## Concise Rules
- Use the existing React 18 + Vite + TypeScript + MUI v5 stack.
- Keep route-level screens in `src/pages/` or feature modules in `src/features/`, and shared reusable pieces in `src/components/`.
- Keep app route definitions in `src/routes/app-router.tsx` (using `createBrowserRouter` and lazy-loaded routes) and top-level providers in `src/App.tsx`.
- Use `@/` aliases configured in `vite.config.ts` and `tsconfig.json`.
- Prefer MUI components and theme tokens over one-off CSS.
- Preserve `ThemeProviderWrapper`, `QueryClientProvider`, `AuthProvider`, and `Layout` provider structure.
- Keep sidebar navigation and page routes consistent when adding pages.
- Do not introduce Tailwind directives, shadcn, or unconfigured CSS frameworks.
- Mark demo/admin placeholder UI clearly or wire it to real API data.

## Validation Checklist
- TypeScript types are explicit for props and API-shaped data (`npm run typecheck`).
- UI works in both light and dark modes and supports 320px mobile width without horizontal page overflow.
- Navigation paths match `Layout` menu items and `src/routes/app-router.tsx` entries.
- `npm run build` and `npm test` pass cleanly.
