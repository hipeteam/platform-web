---
name: browser-testing
description: "Run Playwright E2E tests and axe-core checks against the DevNexus frontend, capturing screenshots and console/network errors."
---

# Browser Testing Skill (Frontend)

## Purpose
Run Playwright E2E tests against the DevNexus frontend, capture screenshots, inspect console/network errors, and verify user-facing functionality across desktop and mobile viewports.

## When to use
- Before declaring any frontend feature working
- When verifying login, navigation, forms, dialogs, and CRUD operations
- When capturing visual evidence for UI/UX audit findings
- When testing accessibility with axe-core

## Prerequisites
- Frontend dev server running (`npm run dev -- --host 127.0.0.1` on port 3000)
- Backend API reachable (Vite proxy `/api` → `http://localhost:8000` or `VITE_API_URL`)
- Playwright browsers installed (`npx playwright install chromium`)

## Commands
- `npm run test:e2e` — run all Playwright tests (headless, CI mode)
- `npm run test:e2e:headed` — run with headed browser (debugging)
- `npm run test:e2e:report` — open HTML report
- `npx playwright test --project=chromium` — desktop only
- `npx playwright test --project=mobile-320` — mobile 320px viewport

## Test locations
- `tests/playwright/` — E2E spec files
- `playwright.config.ts` — Playwright configuration (Chromium + mobile-320 projects, webServer auto-starts dev server)

## Conventions
- Test user-visible behavior, not component internals
- Use stable fixtures for screenshots and E2E tests
- Capture screenshots on failure (`screenshot: 'only-on-failure'` in config)
- Trace on first retry (`trace: 'on-first-retry'`)
- Do not create fabricated features to fill the test matrix
- Only test functionality that actually exists in the application

## Available test specs
- `anima-arena.spec.ts` — Anima Arena game routes
- `auth-login.spec.ts` — Auth login, forgot-password OTP, mobile viewport, reduced motion & a11y
- `batch12-verification.spec.ts` — Batch 12 verification flows
- `faction-survival-art-prototype.spec.ts` — Faction Survival art prototype
- `faction-survival-hud-prototype.spec.ts` — Faction Survival HUD prototype
- `faction-survival-map-blockout.spec.ts` — Faction Survival map blockout
- `faction-survival-realtime.spec.ts` — Faction Survival realtime
- `game-hub.spec.ts` — Game Hub
- `happy-club.spec.ts` — Happy Club lobby & mocked realtime flow
- `table-schema.spec.ts` — Table Schema page

## Accessibility
- `@axe-core/playwright` is installed for axe accessibility audits
- Run axe checks against each screen during E2E tests
- Report violations with severity and impact

## Evidence
- Screenshots: `test-results/` and `screenshots/`
- HTML report: `playwright-report/`
- Test results: `test-results/`