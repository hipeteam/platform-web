---
name: build-error-resolver
description: "ECC diagnostic workflow to systematically isolate and fix TypeScript (tsc), Vite build, ESLint, Vitest, and Playwright errors with minimal surgical diffs."
---

# Build & Error Resolver (ECC — Frontend)

## Purpose
Diagnose and resolve TypeScript (`tsc --noEmit`), Vite bundling (`npm run build`), ESLint, Vitest, and Playwright errors quickly with the smallest possible diff.

## When To Use
- `npm run check:deps` (`npm ci --dry-run`) fails with `ERESOLVE` peer-dependency conflicts or lockfile drift.
- `npm run typecheck` or `npm run build` fails.
- Vite reports unresolved imports, alias errors, or chunk issues.
- Vitest or Playwright tests fail due to broken selectors, provider context missing, or async timing.

## Core Rules (Minimal-Diff Discipline)
1. **Resolve Dependency (`ERESOLVE`) & Lockfile Conflicts Cleanly:**
   - Never use `--legacy-peer-deps` or `--force`.
   - Check conflicting `peer` ranges in `package-lock.json` / npm output (e.g., `@typescript-eslint/*@8.x` requires `typescript@">=4.8.4 <6.1.0"`, so keep `typescript` pinned `<6.1.0` such as `^5.8.2`).
   - Update the offending version constraint in `package.json`, regenerate `package-lock.json` via `npm install`, and confirm `npm run check:deps` (`npm ci --dry-run`) exits 0.
2. **Group Errors by Root Cause:** When `tsc` outputs multiple errors, fix the shared type/interface definition in `src/types/` or service signature in `src/services/api.ts` first rather than patching every consumer blindly.
3. **Preserve Type Safety:**
   - Do **NOT** silence TypeScript errors with `@ts-ignore`, `@ts-expect-error`, or `as any`.
   - Narrow unknown types properly or align interface fields with the backend contract.
4. **Minimal Surgical Fix:**
   - Fix the build/type error without refactoring unrelated UI layout, styling, or component structure.
   - Do not install new npm packages to work around a build error unless explicitly approved.
5. **Verify Immediately:** Re-run `npm run verify:ci` (`check:deps`, `typecheck`, `lint`, `test`, `build`) immediately after applying the fix to confirm zero remaining errors locally before pushing.
