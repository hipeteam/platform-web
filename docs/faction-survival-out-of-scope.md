# Faction Survival Warfare — Out-of-scope record

## Scope boundary
This task is limited to the Faction Survival Warfare game feature and its supporting prototypes/assets. Other active areas in the repo remain outside the requested implementation scope unless they directly block the game from running.

## Unrelated areas observed during audit
- AI Hub routes and auth flows under `src/features/ai-hub/**`
- Love Lab experience flows under `src/features/love-lab/**`
- Other app-wide features and admin pages already present in the repo

## Why they are out of scope
- They are unrelated to the Faction Survival Warfare game loop.
- They are active, separate user or repo workstreams.
- They are not required to complete the survival-warfare task.

## Severity
- Low risk to this task, but high risk of accidental scope creep if they are edited during implementation.

## Recommendation
Leave these files untouched until a separate task explicitly requests work in those areas.
