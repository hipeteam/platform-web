# Skill: frontend-ux
Purpose: Maintain a modern, professional, and accessible SaaS UI.

## Rules
- **Color Tokens**: Always use `theme.palette` tokens. Never hard-code hex colors.
- **Surface**: Use white for cards, `background.default` for page backgrounds.
- **Borders**: Use `divider` or `grey[200]` for subtle borders (1px solid).
- **Radius**: Use `theme.shape.borderRadius` (8px). Custom radius should not exceed 12px.
- **Typography**: 
  - Titles: `h4` or `h6` with `fontWeight: 700`.
  - Body: `body2` or `caption` with `secondary` text color for metadata.
- **Buttons**: Use `contained` for primary actions, `outlined` for secondary.
- **Status**: Use semantic colors (`success`, `warning`, `error`, `info`) with light backgrounds for badges.

## Validation Checklist
- [ ] No hard-coded colors (hex/rgb) outside `theme.ts`.
- [ ] Border radius is consistent (8px/10px).
- [ ] Contrast ratio meets WCAG AA (use `text.secondary` only for non-critical info).
- [ ] Interactive elements have clear hover/focus states.
- [ ] Hierarchy is clear (Titles > Subtitles > Body).
