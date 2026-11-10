# Faction Survival Warfare — map and traversal design

## Map layout
The current gameplay arena uses a single playable world with three major lanes and a central combat zone:

- Left flank: Dawn Alliance spawn and safe lane
- Center: contested combat zone with rubble, thorns, and objective clearance
- Right flank: Bloodmoon Order fortress and extraction / objective approach

## Traversal zones
- Spawn area: left and right side of the map; players are kept inside the world bounds and away from fortress collision volumes.
- Combat zone: central battlefield; intended for close-quarters engagements and objective pressure.
- Objective and extract lane: right/left approach between the fortress and central zone, reserved for flag or breach pressure.

## Collision rules
- Static collision volumes prevent characters from walking through major fortress and arena blockers.
- World bounds clamp the player position to the playable arena.
- Camera deadzone and world bounds keep the player centered within the playable battlefield.

## Notes
This map is intentionally a tactical arena rather than a full free-form open world. It preserves the existing architecture and extends the current Faction Survival prototype into a clearer play space while keeping scope aligned with the existing game systems.
