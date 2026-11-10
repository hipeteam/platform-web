# Faction Survival Warfare - Map Design

## Current map observed

The Phaser world is 1600x900. The current composition has three broad faction regions:

- **Dawn Alliance:** western side, centered around the Sky Keep and blue gate.
- **Contested center:** central road, circular combat arena, rubble, and the labeled Undead Graveyard.
- **Bloodmoon Order:** eastern side, centered around the Ashen Fortress and red gate.

The live field also draws the Ashen Road, faction banners, a pair of flags, sparse trees, rocks, shrubs, and a minimap. Most of this is static `Graphics` output rather than a tilemap or interactive prop system. Existing map notes describe a tactical arena, not an open-world level.

## Current geometry and risk

The collision helper defines three blocked rectangles:

- Blue keep: x=94..274, y=370..550.
- Red keep: x=1326..1506, y=370..550.
- Central arena: x=490..1110, y=330..550.

The center rectangle overlaps the visible central combat area and the cross-map road. The renderer applies these blocks when positioning player visuals. The offline practice simulation uses world-bound clamping but does not call the collision helper. This makes the movement model a P0 verification item: rendered positions, logical positions, bot movement, and combat range must all use the same traversability rules.

## Design intent

Keep the existing flag-and-gate match as the single primary loop. Make the field read as a battlefield and make its paths support attack, defense, and flag return. Do not add a separate extraction mode while the capture objective remains primary. If extraction is later approved, model it as the final flag-return/capture point rather than a second simultaneous objective.

## Proposed lane plan

```text
                         NORTH FLANK
       Dawn approach ---- Graveyard / cover ---- Bloodmoon approach
             |                  |                       |
  Dawn Keep -+-- west route -- Central arena -- east route --+-- Ashen Keep
  blue flag  |                  contested                    |  red flag
             |                  |                       |
       Dawn approach ---- Ashen Road / cover ---- Bloodmoon approach
                         SOUTH FLANK
```

### 1. Home and spawn zones

- Keep existing faction keeps and spawn sides.
- Make spawn protection/readiness legible and avoid placing the player directly into a blocked footprint.
- Provide at least two visible exits from each base approach so a single chokepoint cannot lock the match.

### 2. Two flank routes

- Keep one northern and one southern route around the center.
- Give each route a distinct but balanced cover pattern and clear sightlines into the center.
- Use trees, rubble, and walls to shape decisions; do not place decoration where it blocks movement without a readable collision.

### 3. Central contest zone

- Retain the circular arena as a recognizable focal point, but do not make its entire visible footprint an opaque collision rectangle.
- Make the central objective space traversable and communicate any hazard/cover rules with ground markings and matching collision.
- Keep the graveyard visually different from the arena and avoid masking player labels with map labels.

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

- The same collision rules govern player movement, bot movement, rendering, and ability range.
- Every blocker has an obvious art counterpart and an explicit route around it.
- All three spawn regions have a safe exit and an understandable path to the contest zone.
- Neither flank is a strictly better route without an intentional trade-off.
- The central arena is not a dead end or an invisible wall.
- Flag, gate, and breach states are visible in the playfield and minimap.
- Player markers, objectives, and viewport remain readable at default zoom and at screen edges.
- A capture-and-return run can be completed in practice without relying on an unavailable server.
