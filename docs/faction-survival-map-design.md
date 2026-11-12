# Faction Survival Warfare - Map Design

## Implemented battlefield

The Phaser world remains 1600x900. The map now reads as three cross-map routes around a passable central arena:

- **North route:** runs past the Broken Aqueduct ruins at y=154..210.
- **Center route:** the Ashen Road crosses the Contested Circle; the arena is decorative, not a blocking zone.
- **South route:** runs past the matching barricade ruins and Siege Wreck at y=690..822.
- **Bases:** Dawn Bastion and Bloodmoon Keep remain on the west/east sides, with the blue and red flag pads inside their courtyards.

The world is still composed primarily from static Phaser `Graphics`, not a tilemap or interactive prop system. The minimap uses the same route, base, and blocker geometry so its tactical read matches the battlefield.

## Traversability and geometry

`factionSurvivalCollision.ts` is the source of truth for world bounds, base anchors, spawn points, base walls, and prop blockers. Visible keep walls use those same rectangles. Practice player movement, bot movement, and pounce movement use the shared collision-aware stepper.

- Base walls have a single readable gate opening; the central arena remains walkable.
- North and south ruin blockers have visible art counterparts and open flank routes around them.
- All configured practice spawns and both flag pads are tested for walkability.
- Base gates, structure labels/health bars, objective flags, and minimap markers share the faction base anchors.
- The renderer and simulation use the same blockers, while attack/skill range remains the existing distance/target behavior (no new line-of-sight rule was added).

## Design intent

Keep the existing flag-and-gate match as the single primary loop. Make the field read as a battlefield and make its paths support attack, defense, and flag return. Do not add a separate extraction mode while the capture objective remains primary. If extraction is later approved, model it as the final flag-return/capture point rather than a second simultaneous objective.

## Lane layout

```text
                         NORTH FLANK
       Dawn approach ---- Broken Aqueduct ------ Bloodmoon approach
             |                  |                       |
  Dawn Keep -+-- west route -- Central arena -- east route --+-- Ashen Keep
  blue flag  |                  contested                    |  red flag
             |                  |                       |
       Dawn approach ---- Ashen Road / Siege Wreck -- Bloodmoon approach
                         SOUTH FLANK
```

### 1. Home and spawn zones

- Practice spawns are defined per faction and kept outside all blockers.
- The base perimeter has one visible gate. The north/south routes give players a flank choice before the contested center.

### 2. Flank routes

- Keep northern and southern routes around the center.
- Ruins and the siege wreck shape movement without closing either route.
- Decorative ground details remain non-blocking; prop blockers are represented in collision data.

### 3. Central contest zone

- Retain the circular arena as a recognizable focal point, but do not make its visible footprint an opaque collision rectangle.
- Keep the central objective space traversable and reserve collision for visible, bounded props.
- Keep the arena and route labels visually distinct; dynamic nameplate overlap is tracked separately for Batch 6.

### 4. Gate and flag approaches

- Keep flags, gates, and health bars spatially aligned with the actual base geometry.
- Show the objective carrier, dropped flag, return point, gate breach, and capture progress in the world and minimap.
- Keep the return/capture path readable from the enemy base back to the player's own base.

## Environment rules

Each environment object should serve navigation, combat, or storytelling:

- **Navigation:** paths, gate markers, lane edges, spawn signs.
- **Combat:** tested cover, blockers, safe/open spaces, hazards only when communicated.
- **Storytelling:** banners, damaged walls, abandoned siege gear, grave markers, faction colors/shapes.

Use layered shadows and a consistent top-down perspective. Static terrain should remain at the floor depth; props should sort by Y where they can occlude characters. Avoid random prop spam and avoid placing high-contrast decoration under the player or objective.

## Map validation checklist

- The same collision rules govern offline player and bot movement and visible blockers.
- Every blocker has an obvious art counterpart and an explicit route around it.
- All faction spawns have a safe exit and an understandable path to the contest zone.
- Neither flank is a strictly better route without an intentional trade-off.
- The central arena is not a dead end or an invisible wall.
- Flag, gate, and breach states are visible in the playfield and minimap.
- Player markers, objectives, and viewport remain readable at default zoom and at screen edges.
- A capture-and-return run can be completed in practice without relying on an unavailable server.

## Verification notes

- Offline Practice movement was observed from the Blue base approach through midfield to the Red gate and flag, then back to the Blue capture area.
- The Red flag was picked up, carried back, captured, and returned to base; Blue's existing score increased. No new objective rules were introduced.
- A multi-bot combat view confirmed the central arena stays traversable. Existing nameplate overlap remains a separate Batch 6 issue.
