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
- Changing `src/App.tsx`, `src/pages/`, `src/components/`, `src/theme.ts`, or CSS.
- Adding routes, tabs, admin screens, or visual effect components.
- Adjusting light/dark theme behavior or MUI styling.

## Concise Rules
- Use the existing React 18 + Vite + TypeScript + MUI stack.
- Keep route-level screens in `src/pages/` and reusable pieces in `src/components/`.
- Keep app routing in `src/App.tsx` with `createBrowserRouter`.
- Use `@/` aliases configured in `vite.config.ts` and `tsconfig.json`.
- Prefer MUI components and theme tokens over one-off CSS.
- Preserve `ThemeProviderWrapper`, `QueryClientProvider`, and `Layout` provider structure.
- Keep sidebar navigation and page routes consistent when adding pages.
- Do not keep Tailwind directives or framework CSS hooks unless the framework is configured.
- Mark demo/admin placeholder UI clearly or wire it to real API data.

## Validation Checklist
- TypeScript types are explicit for props and API-shaped data.
- UI works in both light and dark modes.
- Navigation paths match `Layout` menu items and router entries.
- Text and controls fit typical desktop and narrow layouts.
- `npm run build` is the available frontend validation command.
- Build output has no avoidable CSS framework warnings.
