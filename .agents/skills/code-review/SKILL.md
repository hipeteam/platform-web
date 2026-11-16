---
name: code-review
description: "Review frontend changes for correctness, UI consistency, integration safety, and project rules."
---

# Code Review (Frontend)

## Name
code-review

## Description
Review frontend changes for correctness, UI consistency, integration safety, and project rules.

## When To Use
- The user asks for review, audit, risk check, or pre-merge validation.
- Frontend files changed under `src/`, `vite.config.ts`, `tsconfig*.json`, or package files.

## Concise Rules
- Review changed files first with `git diff` or focused file reads.
- Validate against `AGENTS.md`, relevant frontend skills, and existing source patterns.
- Avoid full repo scans unless changed-file analysis leaves a concrete gap.
- Check API contract drift against `src/services/api.ts`, `src/types/`, and backend routes when relevant.
- Detect risky refactors, route/provider breakage, secret hardcoding, and generated-file edits.
- Flag unconfigured framework directives, `any` casts around API data, and hidden mock admin data.
- Do not rewrite unrelated files during review.

## Validation Checklist
- Findings are ordered by severity (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`) with file/line references.
- React Router (`src/routes/app-router.tsx`), providers (`src/App.tsx`), aliases, and MUI conventions remain intact.
- API URL and credentials are not hardcoded.
- Changed UI remains usable in light/dark modes and 320px mobile viewports.
- Test/build gaps are called out without inventing commands.
