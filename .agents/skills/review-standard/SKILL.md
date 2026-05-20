# Skill: review-standard
Purpose: Validate code changes for conventions, architecture, and security before committing.

## Rules
- **Read changed files first** before reviewing or making changes. Use `git diff --name-only` or similar to identify modified files.
- **No full repo scans**: Only scan changed files, not the entire codebase.
- **Conventions**:
  - Check for hardcoded colors. Replace with `theme.palette.*` tokens if in scope.
  - Verify borderRadius consistency (should be 8px from theme).
  - Verify semantic status colors on chips/badges.
- **Architecture**:
  - API calls should go through `src/services/api.ts`. No direct `fetch` or `axios` in components.
  - React Query hooks must use `queryKey` prefix matching existing patterns.
- **Security**:
  - Never expose secrets or API keys in frontend code.
  - Verify all external links have `rel="noopener noreferrer"`.
- **Anti-patterns**:
  - Do not use inline styles (`style={{}}`) for anything other than dynamic values.
  - Avoid `any` type. Define proper interfaces.
  - Do not use `console.log` in production code.

## Validation Checklist
- [ ] Changed files reviewed before making further changes.
- [ ] No hardcoded hex colors, replaced with theme tokens.
- [ ] Border radius uses theme default (8px).
- [ ] No inline styles for static layout.
- [ ] No `any` type in new code.
- [ ] External links have proper `rel` attribute.
- [ ] Build passes (`npm run build`).