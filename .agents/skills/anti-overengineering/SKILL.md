---
name: anti-overengineering
description: "Ponytail 'Ladder of Laziness' & YAGNI guardrails: prevent UI bloat, unnecessary wrapper components, and unapproved npm packages across all coding agents."
---

# Anti-Overengineering (Ponytail Ladder of Laziness)

## Purpose
Enforce the core philosophy of `DietrichGebert/ponytail` (*"The best code is the code you never wrote"*) across all coding agents. Prevent speculative abstractions, wrapper bloat, and unapproved npm package installations while strictly preserving security, validation, error handling, and accessibility.

## The 7-Rung "Ladder of Laziness" (Mandatory Pre-Code Check)

Before writing any new React component, custom hook, context, or utility file, walk down these 7 rungs in order and stop at the earliest rung that solves the problem:

1. **Rung 1 — Does this even need to exist? (YAGNI)**
   - Did the user explicitly ask for this, or are you inventing "nice-to-have" extra UI controls, extra modals, or speculative future props? If unrequested, **do not build it**.
2. **Rung 2 — Is it already in this codebase?**
   - Search existing `src/components/`, `src/features/`, `src/lib/`, `src/theme.ts`, and `src/services/api.ts` first. Reuse existing layouts, MUI theme tokens, and API helpers instead of duplicating them.
3. **Rung 3 — Does the JavaScript / TypeScript standard library do it?**
   - Use built-in `Intl.DateTimeFormat`, `Intl.NumberFormat`, `URLSearchParams`, `AbortController`, `structuredClone`, and native array/map methods instead of writing custom parsers.
4. **Rung 4 — Is there a native browser / HTML / CSS feature?**
   - Prefer semantic HTML (`<button>`, `<dialog>`, `autoComplete`, native form constraints) and standard CSS (`prefers-reduced-motion`, flexbox/grid) over heavy JS state listeners.
5. **Rung 5 — Does an already-installed dependency handle it?**
   - Use existing packages in `package.json`: Material UI (`@mui/material`, `@mui/icons-material`), TanStack Query (`@tanstack/react-query`), React Router (`react-router-dom`), Axios, Motion, Phaser 3, Three.js. **Never install a new npm dependency (no Tailwind, no shadcn, no lodash, no moment/date-fns) without explicit user approval.**
6. **Rung 6 — Can it be done inline in the existing component?**
   - Keep page components focused on composition; extract a new sub-component or custom hook only after repeated use or when the contract is genuinely distinct.
7. **Rung 7 — Write the bare minimum that works cleanly.**
   - Write direct, readable, strictly typed TypeScript/React code that satisfies the requirement and passes verification.

## Non-Negotiable Safety Floor (Never Cut These)
Being "lazy" about code volume **never** means skipping:
- Explicit TypeScript types (no `any`)
- Loading, empty, and user-safe error states
- Keyboard accessibility, `aria-*` labels, focus management, and `prefers-reduced-motion`
- Light/Dark mode and 320px mobile viewport compatibility
- Unit/E2E tests for changed user behavior
