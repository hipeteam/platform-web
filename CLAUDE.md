# DevNexus Frontend — Universal Agent Instructions (Claude Code / Codex / Gemini / Kilo / Cursor)

## 🔑 Skill Loading — Read Before Starting Any Task

Before executing ANY non-trivial task (feature, bug fix, refactor, planning), read these skill files IN ORDER:
1. `.agents/skills/superpowers/SKILL.md` — master agentic workflow (auto-triggered)
2. `.agents/skills/superpowers/using-superpowers/SKILL.md` — session bootstrap

For planning tasks: `.agents/skills/superpowers/writing-plans/SKILL.md`
For new features: `.agents/skills/superpowers/brainstorming/SKILL.md`
For debugging: `.agents/skills/superpowers/systematic-debugging/SKILL.md`
For frontend verification: run `npm run verify:ci` after any change.

Read and strictly follow [`AGENTS.md`](./AGENTS.md).

## Mandatory Default Workflow (Even When No Skill Is Named in Prompt)
1. **Plan First (`superpowers:writing-plans` + `anti-overengineering`):**
   - Never write production code before inspecting existing components/routes/types and formulating a step-by-step plan.
   - Follow the **Ponytail 7-Rung Ladder** (`.agents/skills/anti-overengineering/SKILL.md`): reuse existing MUI components/theme tokens/hooks, and **never** add Tailwind, shadcn, or unapproved npm dependencies.
   - Keep `typescript` `<6.1.0` (`^5.8.2`) for `@typescript-eslint/*@8.x` peer compatibility; never use `--legacy-peer-deps` or `--force`.
2. **Test-First / Reproduce First (`superpowers:test-driven-development` + `superpowers:systematic-debugging` + `build-error-resolver`):**
   - Reproduce bugs in Vitest/Playwright or `tsc` first and fix with minimal surgical diffs (no `as any` or `@ts-ignore`).
   - Add/update Vitest or Playwright tests for changed user-visible behavior.
3. **Verification Loop (`verification-loop`):**
   - Run `npm run verify:ci` (`npm run check:deps && npm run typecheck && npm run lint && npm test -- --run && npm run build`) locally before committing/pushing (plus Playwright E2E when UI flows change).
   - Verify Light/Dark mode, 320px mobile width, keyboard focus, and `prefers-reduced-motion`.
4. **Continuous Learning (`continuous-learning`):**
   - Record non-trivial bug root causes and user corrections into `.agents/skills/<skill>/SKILL.md`.

## Available Universal Skills (`.agents/skills/`)
- `superpowers`: Structured lifecycle (`brainstorming`, `writing-plans`, `test-driven-development`, `subagent-driven-development`, `systematic-debugging`, `requesting-code-review`, `verification-before-completion`, `finishing-a-development-branch`).
- `verification-loop`: 6-phase quality gate (`typecheck` -> `lint` -> `test` -> `build` -> `e2e` -> `diff audit`).
- `anti-overengineering`: Ponytail 7-rung YAGNI & simplicity guardrail.
- `build-error-resolver`: Minimal-diff resolution for `tsc`, Vite build, ESLint, Vitest, and Playwright errors.
- `continuous-learning`: Persist lessons learned and project instincts.
- `token-optimization`: Focused search-first context management.
- `frontend-ui`: React 18, Vite, MUI v5 layout, `src/routes/app-router.tsx` structure.
- `api-client`: Axios client (`src/services/api.ts`), TanStack Query v5, backend contract alignment.
- `pixel-art-gamedev`: 2D Game Dev, Phaser 3, 360° aiming, 110° cone hitbox, pixel art rendering.
- `3d-asset-qa`: 3D GLB/glTF validation and Three.js runtime checks (`threeModelCache.ts`).
- `asset-pipeline`: 2D/3D character visual bible and asset inventory.
- `browser-testing`: Playwright E2E and `@axe-core/playwright` accessibility checks.
- `code-review`: Severity-ordered UI, type, and contract review.
- `ui-ux-pro-max` / `impeccable` / `emil-design-eng` / `frontend-design` / `web-design-guidelines`: UI/UX polish, motion, and accessibility heuristics.
