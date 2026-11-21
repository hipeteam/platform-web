# Frontend Agent Guide (`platform-web`)

> **Universal Compatibility:** Applies to **all** coding agents (Antigravity/Gemini, Claude Code, OpenAI Codex, Kilo Code, Cursor, Cline, Windsurf, OpenCode, GitHub Copilot). This file is the single authoritative agent policy for all `platform-web` changes.

## 0. Mandatory Skill Loading (Universal Protocol)

Before executing ANY non-trivial task (feature, bug fix, refactor, planning), all agents **MUST** read these skill files in order:
1. Master Workflow: `.agents/skills/superpowers/SKILL.md`
2. Session Bootstrap: `.agents/skills/superpowers/using-superpowers/SKILL.md`
3. Plan Creation: `.agents/skills/superpowers/writing-plans/SKILL.md`
4. Design & YAGNI: `.agents/skills/superpowers/brainstorming/SKILL.md` + `.agents/skills/anti-overengineering/SKILL.md`
5. Systematic Debugging: `.agents/skills/superpowers/systematic-debugging/SKILL.md`

> **Bonkimals Core Architecture & Gap References:**
> - System Index: [`../platform-api/docs/superpowers/SYSTEM_INDEX.md`](../platform-api/docs/superpowers/SYSTEM_INDEX.md)
> - Gap Master vs Party Animals & Fall Guys: [`../platform-api/docs/superpowers/BONKIMALS_GAP_MASTER.md`](../platform-api/docs/superpowers/BONKIMALS_GAP_MASTER.md)

## 1. Mandatory Default Execution Workflow (Always-On)

Even when the user prompt does **NOT** specify a skill name, you **MUST** automatically follow this workflow for any non-trivial frontend task:

1. **Mandatory Planning with Superpowers (`superpowers:writing-plans` + `anti-overengineering`):**
   - **BẮT BUỘC:** Bất cứ khi nào được yêu cầu tạo kế hoạch (plan, improvement plan, feature plan, roadmap, refactor plan), agent **PHẢI LUÔN LUÔN** kích hoạt và áp dụng kỹ năng `superpowers:writing-plans` (`.agents/skills/superpowers/writing-plans/SKILL.md`) để tạo plan chi tiết trước khi bắt đầu code.
   - **Cấu trúc Plan chi tiết chuẩn Superpowers:**
     - Header: Mục tiêu (Goal), Kiến trúc (Architecture), Công nghệ (Tech stack), và Tài liệu đặc tả.
     - Phân rã công việc thành các task nhỏ độc lập, theo dõi bằng checkbox (`- [ ]`).
     - Liệt kê chính xác đường dẫn tệp bị ảnh hưởng (tệp mới và tệp sửa đổi).
     - Định rõ kiểm thử TDD cho từng bước (tên file test cụ thể, số lượng test case dự kiến, kịch bản test).
     - Lệnh xác minh chi tiết (`npm run verify:ci`, Playwright E2E) và Definition of Done (DoD) rõ ràng cho từng task.
   - Inspect `package.json`, `src/routes/app-router.tsx`, `src/App.tsx`, `Layout`, theme, query client, API client, và target pages/features trước khi lập plan (`token-optimization`).
   - Áp dụng **Ponytail 7-Rung Ladder of Laziness** (`.agents/skills/anti-overengineering/SKILL.md`): tái sử dụng components, theme tokens, hooks, và dependencies có sẵn trong `package.json`. **Tuyệt đối không** cài package mới hoặc đưa vào Tailwind/shadcn nếu không có sự đồng ý rõ ràng từ người dùng.
   - Đối với tính năng UI mới hoặc thay đổi hành vi, xác nhận thiết kế/plan trước khi code (`superpowers:brainstorming`).
2. **Test-First & Root-Cause Debugging (`superpowers:test-driven-development` + `superpowers:systematic-debugging` + `build-error-resolver`):**
   - For bugs: reproduce the issue in Vitest or Playwright, inspect exact TypeScript/console/network errors, and apply a minimal surgical fix without `as any` or `@ts-ignore`.
   - For features: add/update Vitest unit/component tests and Playwright E2E specs covering user-visible behavior.
3. **Verification Loop (`verification-loop` + `superpowers:verification-before-completion`):**
   - Run `npm run verify:ci` (`npm run check:deps && npm run typecheck && npm run lint && npm test -- --run && npm run build`) before committing/pushing, plus `npx playwright test` when user flows change.
   - Verify Light/Dark modes, 320px mobile responsiveness, keyboard accessibility, and `prefers-reduced-motion` before declaring completion.
4. **Continuous Learning (`continuous-learning`):**
   - Persist non-trivial UI/game bug root causes or user corrections into the relevant `.agents/skills/<skill>/SKILL.md`.

---

## 2. Repo Map

Verify these paths before editing and update this section if the repository differs:

- `src/main.tsx`: React 18 Strict Mode entry point.
- `src/App.tsx`: top-level providers (QueryClient, Theme, Language, Auth, AI Hub, global error boundary, and `RouterProvider`).
- `src/routes/app-router.tsx`: React Router data router definitions, lazy-loaded routes, `ProtectedAiHubRoute`, and route-level error handling (`RouteErrorPage`, `NotFoundPage`).
- `src/components/`: shared reusable UI components, including `Layout.tsx` and `src/components/auth/AuthModal.tsx`.
- `src/pages/`: route-level pages (`AnimaArenaPage.tsx`, `Backlog2RedminePage.tsx`, `ExtensionHubPage.tsx`, `TableSchemaPage.tsx`, `UserAccountPage.tsx`, `RouteErrorPage.tsx`).
- `src/features/`: modular feature domains (`anima-arena`, `game-hub`, `bonkimals`, `love-lab`, `daylight`, `ai-hub`, `agentflow`). (`pet-world` and `faction-survival` retired).
- `src/services/api.ts`: Axios API client for backend `/api` routes.
- `src/types/`: shared TypeScript API and domain types.
- `src/lib/`: TanStack Query client (`query-client.ts`), `auth-context.tsx`, `account-policy.ts`, and theme-mode context.
- `src/theme.ts` and `src/styles/`: MUI v5 theme and global styling.
- `tests/playwright/`: Playwright E2E and axe-core accessibility test specs.
- `vite.config.ts` & `vitest.config.ts`: Vite React build/proxy config and Vitest test config.

---

## 3. Skill Routing (Lazy Loading — Load Only What You Need)

Load only the `SKILL.md` required for the current task. All skills in `.agents/skills/` are tool-agnostic and work across every agent:

### Core Workflow & Quality Skills
- **Structured Feature Workflow (Superpowers):** `.agents/skills/superpowers/SKILL.md` (`brainstorming`, `writing-plans`, `test-driven-development`, `subagent-driven-development`, `systematic-debugging`, `requesting-code-review`, `verification-before-completion`, `finishing-a-development-branch`)
- **Quality Gate (ECC Verification Loop):** `.agents/skills/verification-loop/SKILL.md`
- **Anti-Overengineering (Ponytail Ladder):** `.agents/skills/anti-overengineering/SKILL.md`
- **Build / Type / Test Error Resolver (ECC):** `.agents/skills/build-error-resolver/SKILL.md`
- **Self-Improvement / Instincts (ECC):** `.agents/skills/continuous-learning/SKILL.md`
- **Context & Token Efficiency:** `.agents/skills/token-optimization/SKILL.md`
- **Code Review:** `.agents/skills/code-review/SKILL.md`

### Frontend & Game Domain Skills
- **React 18, Vite, Routing & MUI UI:** `.agents/skills/frontend-ui/SKILL.md`
- **Axios Client, TanStack Query & API Contracts:** `.agents/skills/api-client/SKILL.md`
- **2D Game Dev, Phaser 3, Pixel Art & Combat:** `.agents/skills/pixel-art-gamedev/SKILL.md`
- **3D Asset QA (GLB/glTF & Three.js runtime):** `.agents/skills/3d-asset-qa/SKILL.md`
- **2D/3D Asset Pipeline & Visual Bible:** `.agents/skills/asset-pipeline/SKILL.md`
- **Browser E2E & Accessibility Testing (Playwright + axe-core):** `.agents/skills/browser-testing/SKILL.md`
- **UI/UX Design Polish & Heuristics (Subordinate to MUI Stack Guardrails):**
  - `.agents/skills/ui-ux-pro-max/SKILL.md` (UX hierarchy, contrast, layout checks)
  - `.agents/skills/impeccable/SKILL.md` (component hardening, edge cases, polish)
  - `.agents/skills/emil-design-eng/SKILL.md` (tactile micro-interactions & animation decision framework)
  - `.agents/skills/frontend-design/SKILL.md` (visual hierarchy & UX copywriting)
  - `.agents/skills/web-design-guidelines/SKILL.md` (WCAG accessibility & semantic HTML audit)
- **Knowledge Graph (Explicit `/graphify` only):** `.agents/skills/graphify/SKILL.md`

---

## 4. Stack & Architecture Guardrails

- Preserve React 18, Vite, TypeScript, MUI v5 (`@mui/material`), React Router v7, TanStack Query v5, Axios, Phaser 3, Three.js, and Motion.
- Reuse the existing `Layout`, providers, MUI theme, spacing, typography, components, API client, and query client.
- **Do not introduce Tailwind directives, shadcn, another component library, another router, another query library, or another HTTP client.**
- Do not add any new npm dependency without checking existing dependencies and obtaining explicit user approval.
- **Dependency & Lockfile Parity Guardrail (Prevent CI `ERESOLVE`):**
  - Keep `typescript` `<6.1.0` (pinned at `^5.8.2`) while `@typescript-eslint/eslint-plugin@^8.x` and `@typescript-eslint/parser@^8.x` require `peer typescript@">=4.8.4 <6.1.0"`. Never bump `typescript` to `6.1+` or `7.x` unless the entire lint/build toolchain explicitly supports it and passes `npm run check:deps`.
  - Never use `--legacy-peer-deps`, `--force`, or `git push --no-verify` to bypass dependency conflicts or hooks. Fix version constraints and regenerate `package-lock.json` cleanly via `npm install`, then verify with `npm run check:deps`.
  - Whenever `package.json` or `package-lock.json` changes, immediately validate CI install resolution locally with `npm run check:deps` (`npm ci --dry-run --prefer-offline --ignore-scripts --no-audit --no-fund`) before committing/pushing.
  - Enforce local CI parity automatically before push via `.githooks/pre-push` (mirrored in `.git/hooks/pre-push`; activate tracked hooks with `npm run prepare:hooks`).
- Keep the API base URL environment-driven through `import.meta.env.VITE_API_URL || '/api'`.
- Do not hardcode secrets, tokens, credentials, account IDs, production URLs, or API keys.

## Auth store convention

- Token state in `src/services/api.ts` is held by the `AuthTokenStore` singleton (`accessToken`, `loveLabToken`, `roles`, `scopes`, `refreshPromise`, `refreshIsForeground`) rather than bare module-level `let` bindings. All consumers use `getAccessToken`/`setAccessToken`/`clearAccessToken`/`getLoveLabToken`/`setLoveLabToken`/`clearLoveLabToken`/`refreshAuthSession`, so there is a single canonical token source (Phase 4). Do not reintroduce module-level token variables; add new auth state to the store instead.
- Scoped claims live on the store: `setClaims(roles, scopes)`/`clearClaims()` plus `hasScope`/`hasRole`/`getRoles`/`getScopes`/`scopesForRoles`. `AuthContext` populates claims on `login`/`register`/`establishSession` and clears them on `clearSession`. Love Lab keeps its own isolated token slot (unlock/lock never mutates the main platform `accessToken`).
- Preserve `Backlog2RedminePage` (`/backlog2redmine`), `AnimaArenaPage` (`/anima-arena*`, `/arena`), and existing routes unless scope removal is explicitly approved (`Pet World` and `Faction Survival` are approved for full removal).

## 5. Routing, Data, and UI Rules

- Use the existing React Router pattern in `src/routes/app-router.tsx` with lazy-loaded routes.
- Keep HTTP calls in `src/services/api.ts` or feature service modules, not directly inside page components.
- Keep shared API and domain types in `src/types/`.
- Extend the existing MUI theme instead of adding a separate CSS token system.
- Use semantic elements and MUI components with accessible names, labels, descriptions, and focus behavior.
- Provide explicit loading, empty, error, unauthorized, and not-found states where applicable.
- Support 320 CSS pixels mobile width without page-level horizontal scrolling.
- Respect `prefers-reduced-motion` preferences across UI and visual effects.
- **Anti-AI-Cliché & Clean UI:** Follow the `src/theme.ts` token system (`#070b14`/`#f1f5f9` surfaces, `#38bdf8`/`#0369a1` primary, `Inter` typography, `borderRadius: 10–12`, no global glow, subtle lift transitions). Avoid decorative emoji clutter, generic rainbow gradients, redundant sliders/tooltips for obvious interactions, or meaningless status/personality pills (`Direct Manipulation` first). Consult `frontend-design`, `emil-design-eng`, and `impeccable` skills for visual hierarchy and restraint.

## 6. Testing, Verification Commands & Completion Criteria

- Verified scripts:
  - `npm run check:deps` (`npm ci --dry-run --prefer-offline --ignore-scripts --no-audit --no-fund`)
  - `npm run typecheck` (`tsc --noEmit`)
  - `npm run lint` (`eslint --cache "src/**/*.{ts,tsx}"`)
  - `npm test -- --run` (`vitest run`)
  - `npm run build` (`vite build`)
  - `npm run verify:ci` (`check:deps` + `typecheck` + `lint` + `test` + `build` — mandatory local CI parity before commit/push)
  - `npm run test:e2e` (`playwright test`)
- **Local Resource & Anti-Lag Guardrails (DO NOT REVERT):**
  - Keep `maxWorkers: 4` in `vitest.config.ts` and the 2-phase staging (`[typecheck + lint]` → `vitest` → `vite build`) in `.githooks/pre-push`; never re-combine all 3 heavy checks into a single concurrent burst on 16 GB RAM dev machines.
  - During parallel subagent edits (`Phase B`), run `npm run verify:changed` (or `--scope=<feature>`); reserve full `npm run verify:ci` for sequential `Phase C` / `pre-push`.
- **Completion Criteria:**
  - Integrated with existing layout, router, theme, query client, API client, auth behavior, and error handling.
  - Desktop and 320px mobile views work in both Light and Dark modes.
  - Keyboard, focus, and `prefers-reduced-motion` checks pass.
  - `npm run verify:ci` (`check:deps`, `typecheck`, `lint`, `test`, `build`) succeeds locally with zero new errors before pushing.
