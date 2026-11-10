# Faction Survival Warfare - Gameplay Plan

## Product direction

Preserve the current three-faction, top-down warfare concept. Improve the existing flag-capture and fortress-pressure loop; do not add a parallel survival/extraction loop without an explicit product decision.

## Current observed loop

- The lobby describes a real-time three-faction battlefield and says capturing the opposing flag wins.
- The match screen shows score, a 20-minute timer, player positions, flags, gates, and basic combat controls.
- Offline practice supports movement, bot pursuit/attacks, several skill actions, healing, antidote, and structure repair.
- The inspected offline action handler does not update flag state for flag interaction; practice therefore does not validate the advertised capture objective.
- The practice simulation decrements its timer and runs combat, but its objective/result/progression path was not demonstrated in this inspection.

## Recommended single match loop

```text
Spawn at faction keep
  -> choose north or south route
  -> contest central ground / engage enemies
  -> use class skill and recover
  -> breach or bypass the enemy defense
  -> take the enemy flag
  -> survive the return route to the friendly capture point
  -> score / match result
  -> communicate reward and offer rematch
```

The central arena is the contest space, not a second independent win condition. Gate repair/breach, class skills, and zombie pressure should support the flag run and defense. Zombie conversion/infection should remain a faction interaction within this match loop, not an unrelated objective chain.

## Role goals

| Role | Primary decision | Readable contribution |
|---|---|---|
| Warrior | Commit to close-range threats or protect a flag carrier. | High-impact single target and nearby crowd control. |
| Ranger | Choose sightlines and prioritize a ranged threat/carrier. | Reliable ranged pressure and an area burst with clear projectile travel. |
| Tank | Protect a push, hold a route, or sustain a friendly structure. | Shielding and repair with visible affected state. |
| Zombie | Intercept, convert, or disrupt an exposed opponent. | Distinct pounce and temporary enemy reveal with clear counterplay. |

## Enemy and bot goals

- Replace one-size-fits-all nearest-target chase with a small readable set of roles: melee pressure, ranged support, and defensive/tank behavior.
- Keep the bot's target choice and movement bounded by the same world collision rules as the player.
- Use attack telegraphs and recovery windows so the player can respond; avoid unavoidable damage from multiple bots stacking on one coordinate.
- Communicate whether a bot is pursuing, attacking, carrying, defending, or incapacitated.

## Match-state and feedback requirements

- **Spawn:** show faction, class, current objective, and control reminder; spawn on clear, traversable ground.
- **Encounter:** identify nearby threats and faction without requiring persistent labels over every unit.
- **Combat:** communicate attack start, hit/miss, damage, shield/infection changes, downed state, and score.
- **Objective:** make flag at base/carried/dropped/returned, carrier identity, capture/return progress, and gate breach state visible in both HUD and map.
- **End:** stop or clearly transition the match, announce winner/reason, summarize score/objective contribution, explain reward, and offer rematch/exit.
- **Practice:** allow the same essential objective to be completed offline so art, controls, collision, skills, and result presentation can be tested without an online room.

## Controls and accessibility

- Preserve WASD/mouse aim and the alternate arrow/keyboard aim option.
- Keep pointer/touch movement controls usable without requiring hover-only feedback.
- Make each skill's target requirement, cooldown, and key/button visible.
- Keep the battlefield canvas labeled and keep essential match events available as accessible text.
- Ensure score, objective, faction, health, cooldown, and downed state are not communicated by color alone.
- Respect reduced motion when adding camera and particle responses.

## Progression and armory

- Keep the existing armory as the progression surface; do not invent a second currency or loadout system.
- Ensure post-match rewards and inventory changes have an explicit, testable source of truth.
- Show match-earned rewards and item/loadout changes before rematch; do not imply a reward until the match service confirms it.
- Preserve the existing three tactical loadout slots and consumable behavior only where supported by the actual game contract.

## Acceptance checklist

- A new player can explain the match objective from the in-game screen without reading external docs.
- A practice player can capture and return a flag, defend a gate, and reach a clear match result.
- Movement, bots, collisions, visual position, attack range, and objectives agree on the same coordinates.
- Every class has a meaningful role and every exposed skill has a useful, readable gameplay consequence.
- Enemies telegraph and react; players can distinguish hit, miss, down, and recovery.
- The HUD retains its hierarchy during close combat and objective pressure.
- Match end, rewards, armory state, and rematch are explicit and verifiable.

## Remaining implementation phases

This roadmap starts from the current state: Batch 1 (character/combat feedback) and Batch 2 (the eight exposed class skills and their VFX/cooldowns) are recorded complete in `faction-survival-progress.md`. The phases below are planned work, not claims that those systems are already complete. Earlier checklist entries for map/traversal and collision represent completed groundwork; Batch 5 specifically closes the remaining runtime/simulation/render consistency and gameplay-geometry gaps. Work stays within Faction Survival Warfare; do not modify LoveLab or unrelated features. Implement one batch at a time, verify it in the running game, then update the progress log before moving on.

### Batch 3 — Enemy roles and combat behavior

**Goal:** Make existing enemy classes/roles legible through behavior and presentation rather than color alone, while keeping combat readable and fair.

**Inspect before changing**

- Enumerate the enemy character classes, factions, and role data actually represented by the protocol and practice simulator. Do not invent unsupported enemy roles.
- Trace bot target selection, pursuit, attack range/cadence, collision/movement, health/down states, and existing class-specific art/animations.
- Identify how the current practice setup can produce representative close, ranged, tank-like, elite, or zombie encounters; only use roles supported by source.

**Implementation**

- Give each supported role a distinguishable silhouette/weapon/animation treatment using existing assets where available.
- Make role behavior meaningfully distinct (for example, melee pressure versus ranged spacing) only where the current model supports it.
- Add readable attack anticipation, attack/recovery timing, hit reaction, and death feedback without duplicating Batch 1 effects.
- Prevent multiple bots from collapsing onto one point or applying unavoidable overlapping attacks; preserve the current match rules and keep behavior deterministic enough to test.
- Ensure target selection and bot movement respect existing traversable bounds. If the current collision rules make fair behavior impossible, record the dependency for Batch 5 rather than adding a second collision model here.

**Likely scope:** `src/features/faction-survival/services/faction-survival-bot-match.ts`, its focused tests, `src/features/faction-survival/game/FactionSurvivalScene.ts`, and only the relevant feature UI if a role needs an existing status label.

**Verification gate**

- Test each supported role's pursuit/spacing, attack telegraph, attack result, hit response, and death/down transition in offline practice.
- Verify at least one encounter with multiple roles at once; screenshot normal and crowded combat at battlefield scale.
- Run the focused simulation/game tests and `npm run typecheck`; report roles unavailable in practice or blocked by the server contract.

### Batch 4 — Existing flag objective in offline practice

**Goal:** Turn the already-present flags and interaction controls into a complete, understandable capture/contest/ownership loop. Do not add a new objective.

**Inspect before changing**

- Trace the existing flag/objective protocol fields, action request/acknowledgement events, online server behavior, rendered flag ownership, and current practice `INTERACT_FLAG` handling.
- Establish the existing capture-zone and return/capture semantics before choosing progress, contest, drop, or reset behavior. Do not invent incompatible online rules.
- Identify what the existing score, timer, and result state currently mean and whether a match-ending flag score is already represented by the contract.

**Implementation**

- Make practice interaction and presence in the existing capture zone update the existing flag state instead of emitting a cosmetic-only action.
- Represent the supported ownership/carried/dropped/returned/captured states consistently in simulation snapshots/events and scene rendering.
- Handle contesting by opposing players/bots, capture progress, interruption, return/reset, and faction ownership according to the existing game contract; reject impossible interactions with visible feedback.
- Present current flag owner, carrier/target, capture progress, contested state, and objective status in existing UI/HUD surfaces without beginning the full HUD redesign.
- Keep practice objective behavior deterministic and use the same domain rules as online where shared code is possible.

**Likely scope:** `src/features/faction-survival/services/faction-survival-bot-match.ts` and tests, `src/features/faction-survival/types/protocol.ts` only if the existing contract truly lacks required state, `src/features/faction-survival/game/FactionSurvivalScene.ts`, and narrowly related controls/status in `FactionSurvivalPage.tsx`.

**Verification gate**

- In practice, verify entering/leaving the zone, uncontested capture progress, contested progress behavior, ownership/visual marker changes, return/reset, and objective status.
- Verify an objective update is visible to both the scene and accessible text/status; test action rejection and edge cases such as downed player or unavailable flag if supported.
- Confirm objective completion only ends a match if that outcome exists in the contract. Otherwise record match-result integration as a Batch 7 dependency.
- Run focused tests, `npm run typecheck`, and inspect screenshots for idle, capturing, contested, and captured states.

### Batch 5 — Map, movement, collision, and camera consistency

**Goal:** Make rendered geometry, player/bot simulation, collision boundaries, and camera/world bounds agree. Turn selected existing environment pieces into readable gameplay geometry without making every decoration collidable.

**Inspect before changing**

- Inventory existing world dimensions, movement updates, Phaser colliders, practice simulation rules, map props, spawn areas, routes, combat zones, and objective zones.
- Identify every independent collision/bounds implementation and choose one shared source of truth for player, bots, and rendered obstacle geometry.
- Check camera follow, viewport bounds, responsive canvas scaling, and any art that currently looks solid but should remain traversable (or the reverse).

**Implementation**

- Reuse or extract one feature-local geometry/collision contract for world bounds and supported obstacles; use it for practice movement, bot movement, and scene rendering/debug visualization.
- Align simulation and render coordinates so player/bot visible position, attack position, and collision position cannot drift apart.
- Define clear traversable routes, objective/combat spaces, spawn areas, and only selected walls/cover/buildings as blockers. Keep decorative props non-blocking unless intentionally designated otherwise.
- Validate spawn placement and prevent actors from becoming trapped or spawning inside blockers.
- Tune camera follow/bounds to the same world dimensions; apply restrained impact/skill camera response only where justified and respect reduced-motion preferences.
- Add intentional terrain/POI/faction marking improvements after geometry is readable; avoid random prop spam and preserve character/effect priority.

**Likely scope:** `src/features/faction-survival/game/FactionSurvivalScene.ts`, the practice simulator and tests, existing feature-local map/collision modules, and focused camera tests. Do not alter unrelated game features.

**Verification gate**

- Test player and bot movement into/out of each blocker, diagonal movement, map edges, spawn validity, attack/skill range before and after collision, and capture-zone access.
- Confirm render position = simulation position = collision position for player and bot.
- Inspect screenshots at multiple viewport sizes; verify the map has readable routes and the camera never exposes invalid world space.
- Run focused collision/camera/simulation tests, `npm run typecheck`, and the production build if scene/configuration code changes.

### Batch 6 — Combat readability, HUD priority, and minimap

**Goal:** Make player, ally, enemy, target, objective, health, skill state, and threat distinguishable during crowded combat without redesigning unrelated screens.

**Inspect before changing**

- Inventory existing scene labels, HP bars, target indicators, faction/team rings, damage feedback, minimap markers, HUD panels, keyboard/touch controls, and accessible status events.
- Check current label/effect overlap at battlefield scale and narrow mobile widths; reuse existing scene objects and UI patterns.

**Implementation**

- Establish visual hierarchy: player identity and health first, objective/target state next, then allies/enemies and secondary information.
- Improve local-player emphasis, selected-target marker, HP readability, and nameplate placement/occlusion rules; avoid solving overlap by hiding critical target state.
- Make team/faction and objective identity readable by icon/shape/text as well as color.
- Keep the minimap focused on player, objective, nearby threat, faction territory, and important POIs already represented by the game. Add only markers backed by actual state.
- Keep skill cooldown state legible in combat and avoid duplicating its Batch 2 controls.
- Preserve semantic labels, keyboard/focus behavior, touch controls, reduced motion, and responsive reflow; do not let the HUD cover the active battlefield.

**Likely scope:** `src/features/faction-survival/game/FactionSurvivalScene.ts`, its focused visual tests if present, `FactionSurvivalPage.tsx`/feature CSS for feature-specific HUD, and existing accessibility/status surfaces.

**Verification gate**

- Inspect normal play, selected-target combat, clustered combat, objective action, and minimap with gameplay-scale screenshots.
- Test at 320 CSS pixels and desktop width; check keyboard and touch interactions and ensure essential state is not conveyed by color alone.
- Run relevant feature tests and `npm run typecheck`; use the production build/browser console check when UI or canvas sizing changes.

### Batch 7 — Match result, reward, armory, and rematch integration

**Goal:** Complete the result path for existing match outcomes and connect only rewards/progression already supported by the game service and armory.

**Inspect before changing**

- Trace objective-completion and match-end events through online protocol/client and offline practice, plus existing armory inventory, reward sources, and rematch/exit flows.
- Verify the authoritative source of winner, reward, and inventory changes. Never grant or display a confirmed reward from presentation-only state.
- Identify what practice should do when it completes an objective and whether practice rewards are intentionally disabled.

**Implementation**

- Transition the existing match to a clear victory/defeat/result state on authoritative completion; stop or freeze gameplay updates consistently.
- Summarize winner/reason, objective outcome, score, and supported contribution information.
- Show reward/inventory updates only after the existing service confirms them; preserve existing armory and loadout behavior and do not create a new progression/currency system.
- Provide working rematch and exit actions with clear state reset; prevent duplicate reward claims or repeated match-end transitions.
- If an online event/reward capability is absent, surface that as a backend contract gap rather than simulating success in the frontend.

**Likely scope:** `FactionSurvivalPage.tsx`, the existing feature client/hook and protocol, offline practice service/tests, and armory integration only where current contracts support it.

**Verification gate**

- Test win, loss, draw/timeout if supported, duplicate end event, reward confirmation and failure, rematch reset, and exit.
- Verify practice result behavior separately from online result/reward behavior.
- Run relevant tests, `npm run typecheck`, and production build; inspect result and rematch browser flow and console/network errors.

### Final integration and release-readiness phase

After Batches 3-7 pass individually, perform a scoped end-to-end pass without adding new gameplay scope:

1. Start a fresh practice match for each player class.
2. Verify movement, blockers, enemy role behavior, basic attacks, all eight existing skills, cooldown readiness, flag capture/contest/return, and match result as applicable.
3. Check HUD/minimap readability in solo and clustered combat and at narrow/desktop viewport sizes.
4. Exercise online flow only for behaviors supported by the server contract; explicitly separate server-authoritative state from client presentation.
5. Run feature-focused tests, `npm run typecheck`, `npm test`, and `npm run build` as applicable to the final change set.
6. Review browser console and required requests, capture gameplay screenshots at normal/combat/skill/objective/result states, and record any limitations in `faction-survival-progress.md`.
7. Update this plan's checkboxes/status only from verified evidence. Do not mark the overall game ready if a required objective, collision, server contract, or end-to-end path remains incomplete.

## Cross-batch constraints and handoff

- Keep each batch limited to Faction Survival Warfare; do not modify LoveLab or unrelated pages/services.
- Preserve existing game architecture, class roster, flag objective, armory, and server contracts. No parallel router, objective, progression, or collision rules.
- Before each implementation batch, record the concrete files/systems, expected visible change, and expected gameplay change. After it, record files, tests, live gameplay checks, screenshot inspection, and remaining blockers in `faction-survival-progress.md`.
- A passing unit test or typecheck is not visual/gameplay verification. Every batch that changes player-facing gameplay requires a running-game practice check and battlefield-scale visual inspection.
- Keep temporary Phaser effects bounded and cleaned up. Do not claim online cooldown enforcement until the server contract enforces it; Batch 2 currently supplies client-side feedback only.
- Current completion baseline: Batches 1 and 2 are recorded complete; Batches 3-7 and final integration remain planned and unstarted.
