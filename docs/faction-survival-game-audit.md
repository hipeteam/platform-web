# Faction Survival Warfare - Game Quality Audit

**Audit date:** 2026-11-10  
**Scope:** Current Faction Survival Warfare browser build, offline bot practice, its Phaser scene, practice simulation, shared game types, and the game art prototype assets.

## Inspection performed

- Opened `/games/faction-survival` in the shared browser and inspected the live match, HUD, battlefield, minimap, player sprites, bots, and controls.
- Started an offline practice match with the default five characters, moved with WASD, and activated the Warrior Whirlwind skill.
- Observed bots close on the player, health decrease, combat events and score updates, and player-name labels cluster over the characters.
- Read the current scene, collision helpers, practice simulation, skill definitions, art manifest, and existing map notes.
- Did not modify game code. The online room flow was not evaluated; the shared browser had earlier 404/409/502 network errors and the direct route required an authenticated connection for online play.

## Game quality score

| Category | Score | Observed problems | Target |
|---|---:|---|---:|
| Overall game feel | 4/10 | A coherent battlefield is visible, but combat and objectives still feel like a prototype loop. | 8/10 |
| Character | 5/10 | Class sprites exist, but faction identity, directional readability, and combat states are incomplete. | 8/10 |
| Character animation | 3/10 | Human classes have idle/run/attack only; the in-match zombie has only a walk loop. | 8/10 |
| Enemy design | 3/10 | Bots share a nearest-target chase and close-range attack pattern; archetype assets are not represented in their behavior. | 8/10 |
| Combat | 4/10 | Attacks and damage events work, but impact timing, enemy reaction, and hit/death states are limited. | 8/10 |
| Skills | 3/10 | A few skills resolve in the practice simulator, but several declared skills are unavailable or have no local resolution. | 8/10 |
| VFX | 4/10 | Slash, explosion, healing, poison, shield, and shockwave effects exist; many skills reuse generic feedback. | 8/10 |
| Map | 5/10 | Three faction zones, gates, a graveyard, road, and central arena give the field a readable outline; traversal and objective flow need stronger support. | 8/10 |
| Environment | 4/10 | Static hand-drawn shapes and grid fills convey a battlefield, but terrain and props have little gameplay meaning. | 8/10 |
| Faction identity | 5/10 | Zone palettes, castle styling, banners, and undead green establish teams; color/ring changes do most of the work for individual units. | 8/10 |
| Camera | 5/10 | The camera follows and clamps to the world with pixel rounding, but uses fixed zoom and can crowd combat labels and UI. | 8/10 |
| UI/HUD | 4/10 | Match clock, score, HP, skill/action controls, and an event message are present; in-canvas labels and page-level controls compete for attention. | 8/10 |
| Minimap | 5/10 | It shows the three lanes, team bases, player markers, and viewport, but offers little tactical/objective state. | 8/10 |
| Feedback | 3/10 | Floating text and flashes signal some events; no hit-stop, camera shake, or audio feedback was found. | 8/10 |
| Audio | 1/10 | No gameplay audio assets or playback path were found in the inspected game feature. | 7/10 |
| Visual consistency | 4/10 | Pixel-art character/effect sheets sit over a largely geometric, flat-color world; sprite frame dimensions vary substantially. | 8/10 |
| Gameplay loop | 3/10 | The product pitch is flag capture and fortress pressure, while the offline practice mostly exercises chase/combat and does not simulate flag capture. | 8/10 |
| Progression | 3/10 | An armory and gold display exist, but the inspected match did not communicate a post-match reward or progression outcome. | 7/10 |

## Top 10 problems

1. **World blocking is not consistently represented in the offline simulation.** The renderer clamps displayed player positions against three blocked rectangles, while `advanceBotPractice` only clamps to world bounds. The shared collision helper is not used by the practice simulation, so logical movement, combat range, and rendered movement can disagree near the keep and central arena.
2. **The offline match does not exercise its advertised flag objective.** Flags and an interaction action are displayed, but the inspected practice action handler does not update flag state or capture score.
3. **Bots are behaviorally uniform.** They pursue the nearest enemy and use the same close-range attack cadence regardless of class; no readable melee/ranged/tank/elite role behavior appeared in the inspected practice match.
4. **Skill coverage is uneven.** Only a subset of the declared skill IDs resolve in the offline action handler, and several IDs are not exposed by the current class skill buttons.
5. **Combat lacks strong hit/death states.** No dedicated hurt or death animation, hit-stop, or screen shake was found. Most hits rely on a slash sprite and floating text.
6. **Character animation is incomplete and inconsistent.** Warrior sheets use 200x200 frames, Ranger/Tank use 32x32, and Zombie uses 32x64; the in-match animation state machine does not provide hurt/death or directional animation sets.
7. **Player labels and effects crowd the battlefield.** In the live bot encounter, multiple player names and combat feedback overlapped in a tight cluster, reducing target readability.
8. **The map is visually legible but mostly static decoration.** Terrain is drawn from fixed graphics primitives; most details do not act as cover, hazards, routes, or interactable objectives.
9. **HUD hierarchy is weak at gameplay scale.** Score, timer, minimap, floating labels, a large bottom HUD, and page-level movement/action panels all compete with the character and combat space.
10. **Audio and end-of-match feedback are absent or not demonstrated.** The inspected feature has no audio playback path, and the practice loop did not communicate a reward, extraction, or clear next-match transition.

## Top 10 improvements

1. Use one collision/traversal model for practice simulation and rendering; add a regression test that compares logical and displayed coordinates at every blocker.
2. Make the existing capture-the-flag / gate-pressure objective playable in offline practice, with clear pickup, carry, return, score, and match-end feedback.
3. Give enemy roles distinct movement, range, attack cadence, silhouette, and hit/death response before adding more enemy count.
4. Define skill behavior and availability in one authoritative roster; implement or remove unsupported declarations and expose cooldown/ready feedback.
5. Add class-specific cast, hit, and death beats with readable anticipation and impact; make each skill's VFX match its gameplay footprint.
6. Improve target readability: shorten/distance-prioritize nameplates, suppress distant labels, offset nearby labels, and keep health/selection states legible.
7. Turn the central arena and side lanes into purposeful, connected routes; align visible props, collisions, and combat objectives.
8. Rebalance the HUD around player health, current objective, cooldowns, and nearest threat; avoid duplicate action surfaces where possible.
9. Add a restrained, licensed audio layer for movement, attacks, hits, skills, objective state, and match result.
10. Complete the existing match loop with clear result, reward/progression communication, and a rematch path rather than adding a second competing objective loop.

## Skill-by-skill audit

The current UI exposes two skills per playable class. Numeric values below describe the offline practice implementation where present; they are not a balance recommendation.

| Skill | Current gameplay | Current visual / feedback | Main gap | Improvement direction |
|---|---|---|---|---|
| Warrior - Heavy Strike | Single target, 260 damage, 96 range; requires a selected target. | Uses the shared attack animation/slash and generic damage text. | No heavy wind-up, weight, distinct impact, or cooldown state. | Add a short telegraph/cast pose, heavier directional impact, brief hit-stop, and clear cooldown. |
| Warrior - Whirlwind | 135 damage to opponents within a 100-unit radius. | Gold circular shockwave plus generic attack/hit feedback. | No spin animation or blade trail; area boundary is not communicated before impact. | Use a rotating attack pose, directional blade arcs, an expanding readable radius, and per-target hit feedback. |
| Ranger - Multi Shot | Ranged single-target action, 180 damage, 500 range. | Generic attack/slash feedback; no projectile or volley trail is created by the inspected scene handler. | Gameplay says volley, presentation does not show multiple arrows or a distinct ranged attack. | Add a clear draw/release pose, readable arrow volley, target impact, and appropriate range feedback. |
| Ranger - Explosive Arrow | Ranged target action, 130 damage with a 92-unit area radius. | Small explosion at the target plus generic damage text. | No arrow travel/trail or blast-radius cue. | Show projectile travel, a brief ground warning/radius, then a distinct explosion and area-hit response. |
| Tank - Shield Wall | Grants up to 250 shield HP. | Blue expanding shield ring and floating shield text. | The effect is a generic circle; no defensive pose or persistent shield state is clearly represented. | Add a guard pose, directional/lasting shield read, absorbed-hit feedback, and a visible shield meter. |
| Tank - Fortify | Restores 300 HP to friendly structures and clears breached state in practice. | Floating "repaired" feedback. | No construction/repair interaction, progress, or structure-specific VFX. | Tie it to a visible structure target and show a repair pulse plus before/after structure health. |
| Zombie - Pounce | 210 damage, 190 range, targeted lunge action. | Green shockwave; no dedicated lunge animation is apparent. | No travel/landing arc or displacement feedback. | Add a readable crouch, leap/trail, impact, and landing recovery; keep collision and range in sync. |
| Zombie - Scent Pulse | Reveals enemy players within 420 units in practice. | Green shockwave and transient "revealed" text. | No persistent marked state, target direction, or minimap treatment. | Add a time-limited outline/marker with duration and range communicated without color alone. |
| Declared - Charge | The offline action profile supports 200 damage at 190 range, but no current class button exposes it. | No skill-specific VFX was found. | Defined in types/simulation but not in the visible class loadout. | Decide whether it belongs to a class; then expose it with clear movement, collision, and impact semantics. |
| Declared - Snare Trap | Present in the shared skill ID type but not exposed or resolved by the inspected practice handler. | No current in-match presentation found. | Declaration is not a playable skill contract. | Implement a placed trap with telegraph, trigger, duration, and disarm rules, or remove the unused declaration. |
| Declared - Taunt | Present in the shared skill ID type but not exposed or resolved by the inspected practice handler. | No current in-match presentation found. | Declaration is not a playable skill contract. | Implement a target/aggro effect with clear affected-enemy feedback, or remove the unused declaration. |

## What is already working and should be preserved

- The game has a distinct three-faction premise and an existing multiplayer/action protocol.
- The Phaser scene uses pixel-art rendering, nearest-neighbor style rendering, and rounded pixels.
- There are player sprite sheets, class icons, environment art, traps, and several animated effect sheets in the art prototype.
- The scene already draws two keeps, faction banners, flags, a central arena, a road, a graveyard, and a minimap.
- Keyboard movement is responsive in offline practice, and Whirlwind can be activated from the class-skill panel.
- The UI provides a visible scoreboard, timer, player health, movement controls, and explicit practice status.

## Implementation roadmap

### P0 - Make the existing match coherent and readable

- Reconcile collision, rendered positions, bots, and combat math.
- Make the current flag/gate objective work in offline practice and show the objective state in the HUD.
- Establish stable target/nameplate rules and unclutter the central combat view.
- Add basic hurt/death/respawn feedback and a complete result state.

### P1 - Make roles, skills, and terrain feel intentional

- Differentiate faction and class silhouettes, animation states, and attack patterns.
- Give each exposed skill a distinct cast/travel/impact/result sequence and cooldown state.
- Make lanes, cover, blockers, and central objective geometry match the movement model.
- Rebalance HUD and minimap for the objective and nearest threats.

### P2 - Add finish and progression polish

- Add licensed, mixable game and UI audio.
- Add restrained particles, camera response, and environment motion after core hit feedback is solid.
- Connect match results to the existing armory/progression experience and communicate rewards.

## Related design notes

- [Visual upgrade plan](./faction-survival-visual-upgrade-plan.md)
- [Map design](./faction-survival-map-design.md)
- [Character design](./faction-survival-character-design.md)
- [Skill VFX plan](./faction-survival-skill-vfx-plan.md)
- [Gameplay plan](./faction-survival-gameplay-plan.md)
