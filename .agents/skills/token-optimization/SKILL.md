---
name: token-optimization
description: "Keep frontend investigation focused when tasks are large, vague, or review-heavy."
---

# Token Optimization

## Name
token-optimization

## Description
Keep frontend investigation focused when tasks are large, vague, or review-heavy.

## When To Use
- Starting broad frontend debugging, reviews, or refactors.
- The likely context spans pages, components, API calls, and theme files.
- The task may tempt loading every skill or generated output.

## Concise Rules
- Search before opening files; use `rg` for components, routes, API calls, and types.
- Open only files directly relevant to the current question.
- Do not load all skills; choose the smallest applicable skill set.
- Prefer changed-file analysis before broad UI review.
- Avoid generated/heavy paths: `node_modules/`, `dist/`, coverage output.
- Summarize findings before broad edits.
- Expand scope only when a specific import, route, or data flow requires it.

## Validation Checklist
- The task scope is stated before editing.
- Relevant files are identified by search or changed-file list.
- Generated/build folders were not read as source.
- The final answer mentions any intentionally skipped broad scans.
