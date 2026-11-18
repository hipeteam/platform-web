import { describe, expect, it } from 'vitest';
import { interpolatePlayers } from '../hooks/useSnapshotInterpolation';
import type { PlayerSnapshot } from '../transport/roomSnapshot';

function makePlayer(id: string, x: number): PlayerSnapshot {
  return {
    id,
    name: id,
    plushie_type: 'bo',
    position: [x, 0, 0],
    rotation: [0, 0, 0, 1],
    linear_velocity: [0, 0, 0],
    angular_velocity: [0, 0, 0],
    state: 'idle',
    stamina: 100,
    max_stamina: 100,
    score: 0,
    round_wins: 0,
    is_host: false,
    is_eliminated: false,
  };
}

describe('interpolatePlayers', () => {
  it('includes newly joined players while interpolating existing players', () => {
    const existingFrom = makePlayer('existing', 0);
    const existingTo = makePlayer('existing', 10);
    const joined = makePlayer('joined', 20);

    const result = interpolatePlayers([existingFrom], [existingTo, joined], 0.5);

    expect(result.map(player => player.id)).toEqual(['existing', 'joined']);
    expect(result[0].position[0]).toBe(5);
    expect(result[1]).toEqual(joined);
  });

  it('retains players removed from the newer snapshot', () => {
    const leaving = makePlayer('leaving', 4);

    expect(interpolatePlayers([leaving], [], 0.5)).toEqual([leaving]);
  });
});
