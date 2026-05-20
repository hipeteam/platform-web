# Skill: mui-conventions
Purpose: Enforce consistent MUI component usage patterns for this project.

## Rules
- **Theme overrides** live in `src/theme.ts`. Never override MUI styles inline if the component has a global override.
- **Chip**: Use semantic `color` prop (`primary`, `success`, `warning`, `error`). Avoid custom `bgcolor/color` unless the token doesn't exist.
- **Card**: Don't override `boxShadow` or `borderRadius` per-instance — use theme default or wrap in a `Paper`.
- **Typography**: Use `variant` prop with correct semantic variant. Don't set raw `fontSize` unless strictly necessary.
- **Grid**: Use `Grid size={{ xs, md }}` (MUI v6+ API). Do not use `item xs={}` pattern.
- **Imports**: Group: React → MUI → MUI icons → local components → services → types.
- **State management**: Use TanStack Query for server state. Use `useState` for local UI state only.
- **Avoid**: `makeStyles`, `withStyles`, `sx` prop for layout that belongs in theme.

## Validation Checklist
- [ ] All `Chip` components use semantic `color` prop.
- [ ] No `borderRadius`, `boxShadow`, or `fontSize` hard-coded per instance if avoidable.
- [ ] `Grid` uses v6 `size` API.
- [ ] Theme overrides updated in `src/theme.ts`, not scattered.
- [ ] Imports are grouped and ordered.
