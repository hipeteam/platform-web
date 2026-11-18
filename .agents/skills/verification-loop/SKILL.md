---
name: verification-loop
description: "ECC 6-phase automated quality gate: TypeScript check -> ESLint check -> Vitest unit tests -> Vite production build -> Playwright E2E/a11y check -> Security/Diff report."
---

# Verification Loop (ECC Quality Gate — Frontend)

## Purpose
Enforce a strict, repeatable 6-phase verification loop (inspired by `affaan-m/ecc` `verification-loop` and `superpowers:verification-before-completion`) before any UI task, bug fix, or feature is declared complete. Works identically across all coding agents (Antigravity/Gemini, Claude Code, Codex, Kilo Code, Cursor, OpenCode).

## When To Use
- Automatically at the end of every frontend code change, bug fix, or UI refactor.
- Before creating a commit, opening a PR, or reporting task completion to the user.

## The Verification Pipeline (Local CI Parity)

### Phase 0: Dependency & Lockfile Parity (`npm ci` dry-run)
- Run before typecheck/build whenever `package.json` or `package-lock.json` changes, or via `npm run verify:ci`:
  ```bash
  npm run check:deps
  ```
- Fails fast on `ERESOLVE` peer conflicts (e.g., `typescript >=6.1.0` conflicting with `@typescript-eslint/*@8.x`) or lockfile drift before pushing to CI. Never bypass with `--legacy-peer-deps` or `--force`.

### Phase 1: TypeScript Type Verification
- Run static type checking across the project:
  ```bash
  npm run typecheck
  ```
- Fix all type mismatches and avoid introducing `any` casts on API payloads.

### Phase 2: Lint Verification
- Run ESLint on changed files or the full source tree:
  ```bash
  npm run lint
  ```

### Phase 3: Unit & Component Tests (Vitest)
- Run Vitest unit tests:
  ```bash
  npm test -- --run
  ```

### Phase 4: Production Build Verification
- Verify Vite bundles cleanly with no broken imports, missing assets, or chunk errors:
  ```bash
  npm run build
  ```

### Phase 5: E2E & Accessibility Verification (When UI Flows Change)
- When routes, auth, dialogs, or interactive user flows change, run relevant Playwright specs:
  ```bash
  npx playwright test <spec-file>
  ```
- Verify Light/Dark mode compatibility, 320px mobile responsiveness, and `prefers-reduced-motion` compliance.

### Phase 6: Security & Diff Audit (AgentShield Checklist)
- Inspect `git diff`:
  - [ ] No hardcoded API URLs, tokens, or credentials (must use `import.meta.env.VITE_API_URL || '/api'`).
  - [ ] No Tailwind/shadcn or unapproved third-party packages added.
  - [ ] If `package.json` or `package-lock.json` changed, `npm run check:deps` (`npm ci --dry-run`) passed and `typescript` remains `<6.1.0`.
  - [ ] No unmarked mock/demo data left in production components.
  - [ ] Output a concise `PASS` / `FAIL` verification summary with actual command results (`npm run verify:ci`).
