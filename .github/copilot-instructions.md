# GitHub Copilot Instructions for DevNexus

## Repository Stack & Architecture
- **Frameworks**: React 18, Vite, TypeScript, Material UI (MUI v5).
- **2D Game Engine**: Phaser 3 with WebGL/Canvas renderer.
- **State & Networking**: TanStack Query for REST API, WebSockets for realtime multiplayer games.
- **Routing**: React Router with routes defined in `src/routes/app-router.tsx`.

## Key Disciplines & Standards

### 0. Workspace Skills
- Before specialized work, check the relevant skill in `.agents/skills/` and use its `SKILL.md` when it exists; skill routing is not a substitute for loading the skill.
- For Phaser 3, 2D game development, combat, and pixel-art tasks, use `.agents/skills/pixel-art-gamedev/SKILL.md`.
- Do not install a duplicate skill when the workspace already provides one. If a capability is genuinely missing, add a workspace skill only when the task needs repeatable guidance; keep it discoverable to all repository agents through these instructions.

### 1. 2D Game Development & Pixel Art
When working on game features (`src/features/faction-survival/`, `src/features/anima-arena/`):
- Follow the repository's Pixel Art/Game Dev skill before changing gameplay or Phaser rendering.
- **Pixel Art Rendering**: Apply `image-rendering: pixelated;` and `Phaser.Textures.FilterMode.NEAREST`.
- **Integer Pixel Snapping**: Ensure `roundPixels: true` in Phaser configuration to prevent subpixel edge shimmering.
- **Top-Down Perspective & Depth Sorting**: Dynamic entities must set depth equal to Y coordinate: `entity.setDepth(entity.y)`.
- **Pivot Origin**: Standardize sprite pivot at feet center: `(0.5, 0.9)`.
- **Movement & Combat Math**:
  - 8-way directional movement: normalize diagonals by `0.7071`.
  - Melee hit detection: 110° sector/cone check matching cursor aiming angle.
  - Include floating combat text and screen shake on critical game events.
- **Armory & Loadout System**: Pre-match tactical armory provides loadout slots for hotkeys [1], [2], [3].

### 2. UI & Material Design
- Reuse existing MUI theme tokens, components, and spacing (`theme.spacing(1)` = 8px).
- Provide explicit loading, empty, and error states for all asynchronous operations.
- Ensure light and dark mode compatibility with proper WCAG AA color contrast.

### 3. API & Data Handling
- Keep HTTP client logic in `src/services/api.ts` and domain types in `src/types/`.
- Handle server state and cache invalidation via TanStack Query.
- Never hardcode API tokens or production backend credentials.

### 4. Code Quality & Safety
- Validate with `npm run typecheck` (`tsc --noEmit`) and `npm test` (`vitest`).
- Avoid `any` type casting.
