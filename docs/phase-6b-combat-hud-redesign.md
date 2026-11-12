# Phase 6B — Combat HUD & Battle Flow Redesign Specification

**Status:** READY — specification complete (documentation only)
**Phase:** 6B (Combat HUD & Battle Flow Redesign)
**Production code changes:** 0

## Summary
Phase 6B defined UI-only redesign for Anima Arena Combat Arena (P0): stable HUD zones (A–H), explicit interaction states, unified target selection, active/selected unit readability, turn-order salience, combat feedback prioritization, BATTLE_READY consolidation, and victory/defeat result hierarchy. PvE/AI and PvP flows audited; unsupported states/data marked `REQUIRES GAMEPLAY SUPPORT` or `INVESTIGATE`. No gameplay/combat/protocol/data changes specified.

## Key specs
- **Zones:** A Battle Context, B Player Team, C Opponent Team, D Turn Order, E Action Area, F Targeting, G Combat Feedback, H Result. Progressive disclosure; not all visible at once.
- **Interaction states (derived, UI-only):** Ready, Your turn/choose action, Select target, Resolving/waiting, Auto, Opponent turn/waiting, Victory, Defeat, Timeout. No fake engine states.
- **Targeting:** persistent selected marker, valid/invalid distinction, forced/taunt indication when data exists, single/AoE/ally scope clarity from existing skill data only.
- **Readability:** HP/barrier/energy/critical statuses, active actor, selected target; not color-only; no invented durations/cooldowns/damage previews.
- **Feedback:** prioritize critical outcomes; reuse existing combat logs/events; PvE compact event summary from collected logs; no new PvP authoritative events.
- **Ready:** encounter/mode, team/opponent context, stamina/cost/blockers if available, one dominant Start CTA.
- **Result:** Outcome → Primary next action → Rewards/details → Secondary info; existing actions only; scroll-safe/responsive.

See `docs/phase-6b-combat-state-matrix.json` and `docs/phase-6b-combat-component-spec.json` for detailed matrices.
