---
name: build-error-resolver
description: "ECC diagnostic workflow to systematically isolate and fix TypeScript (tsc), Vite build, ESLint, Vitest, and Playwright errors with minimal surgical diffs."
---

# Build & Error Resolver (ECC — Frontend)

## Purpose
Diagnose and resolve TypeScript (`tsc --noEmit`), Vite bundling (`npm run build`), ESLint, Vitest, and Playwright errors quickly with the smallest possible diff.

## When To Use
- `npm run typecheck` or `npm run build` fails.
- Vite reports unresolved imports, alias errors, or chunk issues.
- Vitest or Playwright tests fail due to broken selectors, provider context missing, or async timing.

## Core Rules (Minimal-Diff Discipline)
1. **Group Errors by Root Cause:** When `tsc` outputs multiple errors, fix the shared type/interface definition in `src/types/` or service signature in `src/services/api.ts` first rather than patching every consumer blindly.
2. **Preserve Type Safety:**
   - Do **NOT** silence TypeScript errors with `@ts-ignore`, `@ts-expect-error`, or `as any`.
   - Narrow unknown types properly or align interface fields with the backend Pydantic schema.
3. **Minimal Surgical Fix:**
   - Fix the build/type error without refactoring unrelated UI layout, styling, or component structure.
   - Do not install new npm packages to work around a build error unless explicitly approved.
4. **Verify Immediately:** Re-run `npm run typecheck && npm run build` immediately after applying the fix to confirm zero remaining errors.
