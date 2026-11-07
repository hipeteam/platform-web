export type SideName = 'player' | 'opp';

export type SideActor = { side: SideName; index: number };

type TurnUnit = {
  spd: number;
  isFainted?: boolean;
  currentHp?: number;
};

function canAct(unit: TurnUnit): boolean {
  return !unit.isFainted && (unit.currentHp ?? 1) > 0;
}

/** Living beasts on one side, fastest first. A fainted beast does not take a slot. */
export function livingSideOrder(units: TurnUnit[], side: SideName): SideActor[] {
  return units
    .map((unit, index) => ({ unit, index }))
    .filter(({ unit }) => canAct(unit))
    .sort((a, b) => b.unit.spd - a.unit.spd || a.index - b.index)
    .map(({ index }) => ({ side, index }));
}

/** The side of the single fastest living beast opens the round. */
export function fasterSide(players: TurnUnit[], opps: TurnUnit[]): SideName {
  const best = (units: TurnUnit[]) =>
    units.reduce((max, unit) => (canAct(unit) ? Math.max(max, unit.spd) : max), 0);
  return best(players) >= best(opps) ? 'player' : 'opp';
}

/**
 * A hiệp covers both sides. The number advances when the side that opened
 * the battle is about to act again.
 */
export function nextRoundNumber(
  current: number,
  previousSide: SideName,
  nextSide: SideName,
  openingSide: SideName,
): number {
  if (nextSide === openingSide && previousSide !== openingSide) return current + 1;
  return current;
}
