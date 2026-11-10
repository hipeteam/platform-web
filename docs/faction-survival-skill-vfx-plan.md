# Faction Survival Warfare - Skill and VFX Plan

## Presentation contract

Every active skill should communicate the same sequence:

```text
Ready -> Cast/anticipation -> Travel or area -> Impact -> Gameplay result -> Cooldown/ready
```

The effect must match the mechanic's target, range, and area. Keep gameplay authoritative in the simulation/server; VFX must not imply a hit, reveal, shield, or heal that the match state did not accept.

## Exposed class skills

| Skill | Current gameplay | Current VFX/animation/feedback | Planned presentation |
|---|---|---|---|
| Warrior - Heavy Strike | Single target; 260 damage; 96 range; target selection required. | Shared attack pose/slash and generic damage number. | Strong anticipation, a weighty directional blade arc, crisp contact, brief target flinch, distinct high-priority damage number, cooldown ring. |
| Warrior - Whirlwind | 135 damage to opponents within radius 100. | Gold shockwave and generic attack/hit feedback. | Spin animation with a short blade trail; communicate the 100-unit area, show per-target contact, then recovery and cooldown. |
| Ranger - Multi Shot | Ranged action; 180 damage; 500 range. | Generic attack event; no distinct projectile volley is created by the inspected scene. | Draw/release pose, clear multiple-arrow travel/trails, target impact and range-aware feedback. |
| Ranger - Explosive Arrow | Ranged action; 130 damage with 92-unit area radius. | Small explosion at target plus generic hit text. | Arrow travel/trail, brief blast-area cue, explosive impact, separate direct/area target reactions. |
| Tank - Shield Wall | Adds up to 250 shield HP. | Expanding blue ring and shield text. | Guard pose, clear shield-on state, visible shield meter, directional absorbed-hit flash and expiry feedback. |
| Tank - Fortify | Restores 300 HP to friendly structures and clears breach state in practice. | Floating repair text. | Tie effect to the affected keep/gate; show repair progress/pulse and structure health change. |
| Zombie - Pounce | 210 damage and 190 range. | Green shockwave; no dedicated leap pose found. | Crouch, leap trail, landing impact and recovery; cue the target/range and use the same collision geometry as movement. |
| Zombie - Scent Pulse | Reveals opponents within radius 420. | Green shockwave and transient "revealed" text. | Mark affected targets for a defined duration with outline/icon/minimap cue and non-color state text. |

## Declared but not currently exposed as class skills

| Skill ID | Evidence in current code | Plan |
|---|---|---|
| Charge | Offline action profile defines 200 damage and 190 range, but no class button currently exposes it. | Choose a class and authoritative behavior before adding VFX; show travel direction and collision outcome. |
| Snare Trap | Shared skill ID exists; no visible class button or practice-handler resolution was found. | Implement placement, arm time, trigger, duration, and counterplay together, or remove the unused declaration. |
| Taunt | Shared skill ID exists; no visible class button or practice-handler resolution was found. | Implement a target/aggro rule and affected-enemy tell together, or remove the unused declaration. |

## Shared combat feedback

- **Basic attacks:** preserve the existing slash sprite, but attach its angle and timing to the attack event; do not make the slash substitute for every skill.
- **Target hit:** show a brief pose/flash and readable HP change; reserve stronger text and impact treatment for critical/finishing hits.
- **Down/death:** show a short, legible transition and remove or fade stale nameplates; keep score/respawn feedback distinct.
- **Healing/antidote:** existing healing ring/poison cloud sheets can remain distinct, but text and actual health/infection deltas must agree.
- **Objective/structure:** use faction-specific banner/repair/breach cues and update minimap/HUD state; do not use color alone.
- **Screen response:** use hit-stop or camera shake sparingly for major hits, and honor reduced-motion preferences. No current screen shake or hit-stop was found in the inspected scene.
- **Audio:** no game audio path was found; add only properly licensed, mixable effects after skill timing and state are authoritative.

## VFX implementation and validation order

1. Finalize action IDs, targeting, range, area, cooldown, and success/failure events for each exposed skill.
2. Add skill-specific cast and impact visuals that use the same target/area values.
3. Add affected-target reaction and clear cooldown/ready state to the HUD.
4. Verify accepted, missed, out-of-range, blocked, and interrupted cases.
5. Verify multiple simultaneous impacts, reduced motion, accessibility labels, and mobile scaling.

## Asset and style notes

The existing art prototype includes sword slash, healing ring, poison cloud, and small explosion sprite sheets, plus character/effect/environment assets. Preserve the repository's existing attribution/license files and check provenance before production use. Avoid purchasing or downloading assets with unclear license terms.
