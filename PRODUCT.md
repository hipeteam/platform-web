# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Players who join friends in a browser-based Faction Survival Warfare match.

## Product Purpose

Let players create or join a room, coordinate in a lobby, and play and follow a real-time match. Success means players can understand their room and match state and send game actions reliably.

## Positioning

A room-based, server-authoritative survival match with three factions: Blue, Red, and Zombie.

## Operating Context

Players authenticate with a DevNexus account to obtain a room connection ticket. The interface supports Vietnamese and English. Players can create or join rooms, ready up, start a match as host, and reconnect after a dropped connection.

## Capabilities and Constraints

- The game route is `/games/faction-survival`.
- Room state, match snapshots, and action acknowledgements come from the existing realtime WebSocket protocol; the client must not present optimistic actions as confirmed state.
- Preserve the existing ticket API, room workflow, match actions, reconnect behavior, and keyboard and touch movement controls.
- During a match, render a Phaser 2D battlefield using the available local character, environment, structure, and effect assets.
- Use server snapshots as the authoritative source for player positions, health, infection, structures, flags, scores, and match time; interpolate only for visual smoothness.
- Keep an accessible text summary of player positions alongside the canvas.
- The client-side terrain is visual only until collision and movement rules are confirmed by the realtime server contract.

## Evidence on Hand

- Protocol types: `src/features/faction-survival/types/protocol.ts`.
- Ticket client: `src/features/faction-survival/api/faction-survival-ticket.ts`.
- Realtime client and tests: `src/features/faction-survival/services/faction-survival-client.ts`.
- Existing local art is in `src/features/faction-survival-art-prototype/assets/`; confirm licensing and production suitability before treating it as final game art.

## Product Principles

- Treat server state as authoritative.
- Make connection, lobby, and match phases easy to distinguish.
- Keep room entry and match actions direct and understandable.
- Never imply that client-rendered terrain or interpolation is authoritative physics or collision.
