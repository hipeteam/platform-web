---
name: token-optimization
description: "Keep frontend investigation focused when tasks are large, vague, or review-heavy to save context window tokens."
---

# Token Optimization (Frontend)

## Name
token-optimization

## Description
Keep frontend investigation focused when tasks are large, vague, or review-heavy.

## When To Use
- Starting broad UI debugging, reviews, or refactors.
- The likely context spans multiple routes, features, components, or API contracts.
- The task may tempt loading every skill or opening generated folders.

## Concise Rules
- Search before opening files; use `rg` / `grep` for components, routes, hooks, and types.
- Open only files directly relevant to the current question.
- Do not load all skills; choose the smallest applicable skill set.
- Prefer changed-file analysis before broad architecture review.
- Avoid generated/heavy paths: `node_modules/`, `dist/`, `playwright-report/`, `test-results/`, `screenshots/`, `.playwright-cli/`, local `.db` files.
- Summarize findings before broad edits.
- Expand scope only when a specific dependency or call path requires it.

## Validation Checklist
- The task scope is stated before editing.
- Relevant files are identified by search or changed-file list.
- Generated/cache folders were not read as source.
- The final answer mentions any intentionally skipped broad scans.
