# Faction Survival Warfare — Phase 0–4 Audit and Plan

## Phase 0 — Branch and working state

- Repository branch: `master`
- Remote tracking: `origin/master`
- Working tree: dirty with numerous unrelated changes already present across the repo; Batches 1 and 2 have since been implemented in the scoped Faction Survival feature.
- Safety rule: do not overwrite user or repo changes outside the scope of Faction Survival Warfare.
- Scope for this task remains limited to `src/features/faction-survival/**`, supporting prototypes under `src/features/faction-survival-*`, and the related documentation needed to plan/execute the game work.

## Phase 1 — Repository audit

### Relevant source inspected
- `src/features/faction-survival/FactionSurvivalPage.tsx`
- `src/features/faction-survival/game/FactionSurvivalCanvas.tsx`
- `src/features/faction-survival/game/FactionSurvivalScene.ts`
- `src/features/faction-survival/services/faction-survival-client.ts`
- `src/features/faction-survival/types/protocol.ts`
- `src/features/faction-survival-map-blockout/map-blockout.ts`
- `src/routes/app-router.tsx`
- `.agents/skills/pixel-art-gamedev/SKILL.md`
- `package.json`

### Architectural findings

1. Faction Survival is already integrated as a routed game feature at `/games/faction-survival`.
2. The game stack is built around Phaser 3 with a reactive React shell, WebSocket client for match state, and protocol-driven game snapshots/events.
3. There is a strong prototype layer already in place:
   - `FactionSurvivalScene` renders battlefield entities, flags, structures, minimap, and HUD.
   - `MapBlockoutScene` defines an abstract combat arena with castles, flags, graveyards, and route nodes.
   - `faction-survival-art-prototype` provides sprite sheets and VFX assets for characters and effects.
4. The current feature is a match/arena prototype rather than a complete top-down survival world with full traversal map flow, collision, live spawn rules, and objective logic that matches the intended "survival warfare" loop.

## Phase 2 — Skill audit

| Skill | Location | Purpose | Applicable? | Installed? | Reuse? |
|---|---|---|---|---|---|
| `pixel-art-gamedev` | `.agents/skills/pixel-art-gamedev/SKILL.md` | Phaser 3, 2D combat, pixel art rendering, weapons, hitboxes | Yes | Yes | Yes |
| `frontend-ui` | `.agents/skills/frontend-ui/SKILL.md` | UI composition, MUI layout, router structure | Yes | Yes | Yes |
| `api-client` | `.agents/skills/api-client/SKILL.md` | WebSocket and API integration | Yes | Yes | Yes |
| `code-review` | `.agents/skills/code-review/SKILL.md` | Quality gates and correctness review | Yes | Yes | Yes |
| `token-optimization` | `.agents/skills/token-optimization/SKILL.md` | Large-task scope control | Yes | Yes | Yes |

Conclusion: the required game-dev skill is already present and directly applicable to the Faction Survival task.

## Phase 3 — Existing game capability audit

| System | Status | Evidence | Notes |
|---|---|---|---|
| Player | PARTIAL | Protocol supports player snapshots, input intents, movement direction, facing, HP, infection, downed states | Player logic exists but not necessarily full world-space movement and collision rules in a playable map |
| Enemy | PARTIAL | Match snapshots include opponents and rendering in the Phaser scene | No standalone enemy AI/navmesh/collision simulation inspected as part of the active scene pipeline |
| Combat | PARTIAL | Actions, target selection, event handling, VFX, player/structure health states exist | Need to verify actual live combat flow and targetable world-space interactions against the intended survival loop |
| Skills | PARTIAL | Skill IDs/UI exist, attack and ability types are defined | Skill system exists but needs validation for range, target, cooldown, impact, and map integration |
| Faction | PARTIAL | Faction types, flags, castles, and structure ownership are defined | Faction logic is present but not necessarily fully mapped into a survival objective loop |
| Camera | PARTIAL | Scene sets camera bounds, lerp, and follow behavior for player snapshots | Needs world-boundary validation and stable follow behavior for a full map |
| Map | PARTIAL | `MapBlockoutScene` and `map-blockout.ts` provide route/network design and world size | Actual playable traversal map still not fully integrated into the real match scene |
| Collision | MISSING | No obstacle collision layer or blocked-movement system is evident in the inspected gameplay scene | This is a primary missing system for true top-down survival traversal |
| Spawn | PARTIAL | Spawn positions exist in map blockout; player and match snapshots imply starting state | Respawn/valid spawn checks and enemy spawn spacing not yet validated in live gameplay |
| UI | PARTIAL | Faction survival page and Phaser HUD show loading, status, and gameplay data | The HUD exists but objective and survival loop need real integration |
| Minimap | PARTIAL | Phaser scene creates a minimap and marks players/structures | Useful foundation, but not a complete tactical map for full world navigation |
| Objective | MISSING / PARTIAL | Flag/capture semantics exist in protocol and map blockout | No confirmed end-to-end objective loop (survive, defend, extract, win/loss) is implemented as a full game state |

## Phase 4 — Target game definition

Target remains: Faction Survival Warfare as a playable 2D top-down survival warfare game.

### Intended core loop
- Main menu / faction selection / lobby
- Game start
- Traverse a real world map
- Encounter enemies
- Sustain combat and survive hazards
- Use skill system and faction play
- Complete objective(s)
- Extraction / victory / result

### Current reality
The repo already contains the shell and the battlefield prototype, but it is not yet a complete traversal-based survival experience. The missing gap is not a brand-new project, it is the integration and completion of the existing architecture: map, collision, camera, enemy flow, combat validation, objective loop, and final game state polish.

## Implementation plan (Phase 5 onward)

### 1. Current architecture
- React shell + Phaser canvas + WebSocket match client + protocol snapshots/events.
- Match flow in `FactionSurvivalPage.tsx` and `FactionSurvivalClient` for room status and input.
- Render loop in `FactionSurvivalScene` with player sprites, structure visuals, flag visuals, reticles, minimap, and HUD.

### 2. Existing systems to reuse
- `FactionSurvivalPage.tsx` for game orchestration and lobby flow.
- `FactionSurvivalClient` for server communication contract.
- `FactionSurvivalScene` for runtime rendering and local player follow.
- `map-blockout.ts` for route and terrain design guidance.
- Art prototype assets for sprite sheets and VFX.

### 3. Existing systems to extend
- Map layout from blockout into real gameplay world.
- Camera follow logic to respect world bounds.
- Spawn and objective logic around captured flags / castles / graveyard zones.
- Skill invocation and hit validation around world-space positions.

### 4. Missing systems that must be created or completed
- Real playable map with spawn, traversal zones, combat zones, objective area, exit/retreat logic.
- Collision layer and blocked movement around walls/structures/terrain.
- Enemy spawning, aggression, and clear away-from-player logic.
- Objective and game-state transition loop.
- Final UI completion (HUD, notifications, victory/defeat messaging, loading/error states).

### 5. Files expected to be modified later
- `src/features/faction-survival/FactionSurvivalPage.tsx`
- `src/features/faction-survival/game/FactionSurvivalScene.ts`
- `src/features/faction-survival/game/FactionSurvivalCanvas.tsx`
- `src/features/faction-survival/services/faction-survival-client.ts`
- `src/features/faction-survival/types/protocol.ts`
- `src/features/faction-survival-map-blockout/map-blockout.ts`
- `src/features/faction-survival-art-prototype/*` (if asset fixes are required)

### 6. Files expected to be created later
- `docs/faction-survival-architecture.md`
- `docs/faction-survival-map.md`
- `docs/faction-survival-skills.md`
- `docs/faction-survival-testing.md`
- `docs/faction-survival-agent-guide.md`

### 7. Phase order
1. Map and traversal implementation
2. Collision and player world movement validation
3. Camera and viewport bounds
4. Enemy spawn and behavior integration
5. Combat and skill validation
6. Faction/objective loop
7. HUD and result states
8. Documentation and QA verification

### 8. Dependencies
- Map and collision must come before player movement validation.
- Enemy spawn and behavior depend on map + collision.
- Skills depend on combat target validation and map positions.
- Victory/defeat depends on objective system.

### 9. Testing strategy
- Boot test
- Spawn and movement test
- Collision test
- Camera test
- Combat test
- Skill test
- Faction/objective test
- Full loop regression test

### 10. Risks
- Existing network protocol may not fully align with the intended world simulation.
- Map blockout exists but is not wired into runtime gameplay.
- Asset and sprite regions may need tuning when integrated in the larger battlefield.
- Unrelated worktree changes must be respected so the implementation stays scoped.

### 11. Definition of Done (for the actual implementation stage)
- Existing game still runs.
- Player can move inside a real world map.
- Camera follows player and respects bounds.
- Collision blocks invalid movement.
- Enemy spawn, combat, skills, faction logic, and objective flow work end-to-end.
- Victory / defeat and HUD states function.
- No major runtime errors and no unrelated feature breakage.

## Phase checklist

- [x] Phase 0 — repo + branch + working tree audit
- [x] Phase 1 — repository audit
- [x] Phase 2 — skills audit
- [x] Phase 3 — existing game capability audit
- [x] Phase 4 — target definition and implementation plan
- [x] Phase 5 — map and traversal implementation
- [x] Phase 6 — collision and movement validation
- [ ] Phase 7 — camera and viewport bounds
- [ ] Phase 8 — enemy spawn and behavior
- [ ] Phase 9 — combat and skill validation
- [ ] Phase 10 — faction integration and objectives
- [ ] Phase 11 — HUD and result state polish
- [ ] Phase 12 — full gameplay verification
- [ ] Phase 13 — docs expansion and handoff
- [ ] Phase 14 — QA regression pass
- [ ] Phase 15 — final game readiness review
- [ ] Phase 16 — feature-locked completion report

## Execution progress - Batch 1: Character and combat feedback

**Status:** Complete; focused checks and offline-practice visual verification passed.

### Files changed

- `src/features/faction-survival/game/FactionSurvivalScene.ts`
- `src/features/faction-survival/services/faction-survival-bot-match.ts`
- `src/features/faction-survival/services/faction-survival-bot-match.test.ts`

### Changes made

- Kept each class's source frame dimensions and feet offset together in its sprite layout so animation frames retain a consistent displayed height and ground anchor despite different source sheet sizes.
- Increased attack playback to 15 FPS and kept the attack pose active for the full animation duration rather than allowing each match snapshot to immediately switch back to idle/run.
- Added distinct zombie idle, run, and attack animation behavior using its existing walk sheet.
- Added a brief white hit flash, directional visual knockback, and a subtle camera shake only when the local player is hit.
- Added a tilted, desaturated down pose, team-ring state change, and one-time down callout; active/recovered players return to their normal pose.
- Added target-specific actual damage values to offline bot attack events so combat feedback can display the damage dealt rather than a generic fallback.
- Added a focused simulation test for bot-attack target/damage reporting.

### Verification

- `npm test -- --run src/features/faction-survival/services/faction-survival-bot-match.test.ts` — passed (15 tests).
- `npm run typecheck` — passed.
- Started an offline practice match in the running game and verified movement through the live player coordinates.
- Triggered Heavy Strike against a nearby practice opponent; the match rendered attack arcs, target damage/down feedback, and updated combat events.
- Observed incoming bot damage and the player hit-feedback response; the downed-state presentation was visible during practice combat.
- Live screenshot review confirmed the effects and down callout are visible at battlefield scale. Nameplates can still overlap in clustered combat and remain for the target-readability batch.
- Online-room behavior was not verified; this batch's runtime check used offline practice.
- Batch 2 is complete. Batches 3-7 have not been started.

Status: Batch 1 is complete. Batch 2 execution and verification are recorded below.

## Execution progress - Batch 2: Skills and VFX

**Status:** Complete for the current offline-practice skill flow. All eight player-exposed class skills were manually activated in practice; cooldown expiry was observed for Scent Pulse. Online cooldown behavior is client-side presentation only and is not server-authoritative.

### Skill audit

| Class | Playable skill | Trigger and practice behavior | Existing feedback before this batch |
|---|---|---|---|
| Warrior | Heavy Strike | Class-skill button/shortcut; close-range single-target damage | Attack animation existed; no dedicated cast/impact identity or cooldown UI |
| Warrior | Whirlwind | Class-skill button/shortcut; close-range area damage | No distinct readable skill effect or cooldown UI |
| Ranger | Multi Shot | Class-skill button/shortcut; ranged arrow volley | No distinct volley/travel/impact chain or cooldown UI |
| Ranger | Explosive Arrow | Class-skill button/shortcut; ranged projectile with area impact | No distinct projectile/explosion chain or cooldown UI |
| Tank | Shield Wall | Class-skill button/shortcut; grants player shield | No distinct shield-cast visual or cooldown UI |
| Tank | Fortify | Class-skill button/shortcut; repairs friendly structure | Practice event lacked consistent skill identity; no dedicated cooldown UI |
| Zombie | Pounce | Class-skill button/shortcut; targets an enemy, lunges, and deals damage | Practice simulation did not move the player for the lunge; no dedicated cooldown UI |
| Zombie | Scent Pulse | Class-skill button/shortcut; scans and marks nearby enemies | Practice event lacked consistent skill identity; no distinct reveal feedback or cooldown UI |

The offline practice bots do not activate class skills; only their basic attacks were observed. `CHARGE`, `SNARE_TRAP`, and `TAUNT` appear in protocol/action definitions but are not exposed as class-skill buttons in this practice flow; they were not presented as playable skills or expanded in this batch.

### Files changed

- `src/features/faction-survival/FactionSurvivalPage.tsx`
- `src/features/faction-survival/FactionSurvivalPage.css`
- `src/features/faction-survival/game/FactionSurvivalCanvas.tsx`
- `src/features/faction-survival/game/FactionSurvivalScene.ts`
- `src/features/faction-survival/hooks/useFactionSurvivalBotMatch.ts`
- `src/features/faction-survival/services/faction-survival-bot-match.ts`
- `src/features/faction-survival/services/faction-survival-bot-match.test.ts`

### Changes made

- Added skill-specific cast and impact visuals: directional slash/impact for Heavy Strike, circular slashes for Whirlwind, a bounded arrow volley for Multi Shot, projectile and explosion for Explosive Arrow, a protective aura for Shield Wall, a structure-repair effect for Fortify, a lunge trail/impact for Pounce, and a scanning ring with enemy reveal markers for Scent Pulse.
- Connected skill activation from the React controls to the Phaser scene for immediate cast feedback. Temporary Phaser effects clean themselves up through tween/animation completion; the arrow volley is capped at three temporary containers per cast.
- Added visible per-skill cooldown countdown/progress and READY state, with local input gating. Offline cooldown begins only after a successful practice skill result; online UI cooldown begins after a successful action acknowledgement.
- Added Pounce movement and origin/impact coordinates to offline practice so the simulation and its lunge VFX share the performed movement.
- Added skill/action identity to Fortify and Scent Pulse practice events.
- Cooldown values introduced for the UI: Heavy Strike 5s, Whirlwind 8s, Multi Shot 6s, Explosive Arrow 9s, Shield Wall 12s, Fortify 15s, Pounce 5s, and Scent Pulse 12s.

### Verification

- `npm test -- --run src/features/faction-survival/services/faction-survival-bot-match.test.ts` — passed (15 tests).
- `npm run typecheck` — passed.
- Tested all eight skills in offline practice:
  - Heavy Strike and Whirlwind activated with Warrior; cooldown states appeared, Heavy Strike produced a `BOT_HIT`, and both slash/impact effects were visible.
  - Multi Shot and Explosive Arrow activated with Ranger; target damage was observed for Multi Shot and both cooldowns appeared.
  - Shield Wall produced the shield cast effect and `PLAYER_SHIELDED`; Fortify activated and entered its 15-second cooldown.
  - Pounce moved the Zombie player toward the selected enemy, entered cooldown, and showed the lunge/impact effect. Scent Pulse showed the scanning/reveal effect and entered cooldown.
  - Scent Pulse returned to READY after its 12-second cooldown. Other cooldowns also returned to READY during the practice session.
- Captured and inspected gameplay-scale screenshots for Shield Wall, Pounce, and Scent Pulse. Effects were visible without filling the battlefield; clustered nameplates still overlap them in places and remain outside this batch's scope.
- Online-room skill impacts and server-enforced cooldowns were not verified. The added online cooldown is client-side feedback after a successful acknowledgement, is not persisted across reconnect/refresh, and must not be treated as authoritative enforcement.

Status: Batch 2 is complete. Do not begin Batch 3 until separately requested.
