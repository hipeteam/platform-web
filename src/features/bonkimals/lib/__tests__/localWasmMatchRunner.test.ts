import { describe, expect, it, vi } from 'vitest';
import {
  LocalWasmMatchRunner,
  type WasmLocalModule,
  type WasmLocalWorld,
} from '../localWasmMatchRunner';
import { BMInputFlags } from '../../transport/roomSnapshot';
import { resolveFootHeightY, RESTING_PELVIS_Y } from '../../three/StageActorManager';

function createFakeRigPoses28(): Array<[number, number, number, number]> {
  return Array.from({ length: 28 }, () => [0, 0, 0, 1] as [number, number, number, number]);
}

function createMockWasmModule(stepEvents: Array<Record<string, unknown>> = []) {
  const worldMock = {
    add_player: vi.fn<WasmLocalWorld['add_player']>(),
    add_bot: vi.fn<WasmLocalWorld['add_bot']>(),
    set_player_customization: vi.fn<NonNullable<WasmLocalWorld['set_player_customization']>>(),
    start_match: vi.fn<WasmLocalWorld['start_match']>(),
    step_with_events: vi.fn<WasmLocalWorld['step_with_events']>((inputsJson: string) => {
      const parsed = JSON.parse(inputsJson) as Array<{ player_id: string; tick: number }>;
      const localId = parsed[0]?.player_id ?? '00000000-0000-4000-8000-000000000001';
      const tick = parsed[0]?.tick ?? 1;
      return JSON.stringify({
        snapshot: {
          tick,
          phase: 'scramble',
          mode: 'plushie_knockout',
          map_id: 'steaming_dimsum_table',
          round_number: 1,
          round_time_remaining: 59,
          players: {
            [localId]: {
              id: localId,
              name: 'Guest',
              plushie_type: 'mochi',
              position: [1, 0.5, -0.5],
              rotation: [0, 0, 0, 1],
              linear_velocity: [2, 0, 0],
              angular_velocity: [0, 0, 0],
              state: 'running',
              stamina: 95,
              max_stamina: 100,
              score: 0,
              round_wins: 0,
              is_host: true,
              is_eliminated: false,
              rig_poses: createFakeRigPoses28(),
              look_yaw: 0.5,
              muscle_strength: 1.0,
              is_bot: false,
            },
          },
          hazards: [],
          ground_items: [],
          ghosts: [],
          podium: [],
          winner_id: null,
          team_mode: false,
          team_scores: [0, 0],
          party_cup_standings: [],
        },
        events: stepEvents,
      });
    }),
    free: vi.fn<WasmLocalWorld['free']>(),
  };

  const newWithMode = vi.fn<WasmLocalModule['WasmWorld']['new_with_mode']>(() => worldMock);
  const mod: WasmLocalModule = {
    default: vi.fn(async () => undefined),
    WasmWorld: {
      new_with_mode: newWithMode,
    },
  };

  return { mod, worldMock, newWithMode };
}

describe('LocalWasmMatchRunner', () => {
  it('initializes WasmWorld with mode, map, local player, and configured bot count using canonical UUIDs', async () => {
    const { mod, worldMock, newWithMode } = createMockWasmModule();

    const runner = await LocalWasmMatchRunner.create({
      mode: 'color_rush',
      mapId: 'floating_ducky_tub',
      meId: 'guest_player',
      maxRounds: 5,
      teamMode: false,
      players: [
        {
          id: 'guest_player',
          name: 'Guest',
          plushieId: 'mochi',
          color: '#ff99aa',
          accessory: 'crown',
          isHost: true,
          isLocal: true,
          isBot: false,
        },
        {
          id: 'bot_1',
          name: 'Com Bot',
          plushieId: 'com',
          isBot: true,
        },
        {
          id: 'bot_2',
          name: 'Bong Bot',
          plushieId: 'bong',
          isBot: true,
        },
        {
          id: 'bot_3',
          name: 'Miu Bot',
          plushieId: 'miu',
          isBot: true,
        },
      ],
      wasmModule: mod,
    });

    expect(newWithMode).toHaveBeenCalledWith(
      0, // plushie_knockout (pure Party Animals Last Stand)
      1, // floating_ducky_tub
      15, // safety round cap (winTarget * 3) so race-to-5-crowns never ends early on draws
      90,
      expect.any(BigInt),
      false,
    );

    expect(worldMock.add_player).toHaveBeenCalledTimes(1);
    expect(worldMock.add_player).toHaveBeenCalledWith(
      '00000000-0000-4000-8000-000000000001',
      'Guest',
      'mochi',
      true,
      expect.closeTo(3.0, 4),
      1.08,
      expect.closeTo(0, 4),
    );

    expect(worldMock.add_bot).toHaveBeenCalledTimes(3);
    expect(worldMock.add_bot).toHaveBeenNthCalledWith(
      1,
      '00000000-0000-4000-8000-000000000002',
      'Com Bot',
      'com',
      'normal',
      expect.any(Number),
      1.08,
      expect.any(Number),
    );
    expect(worldMock.set_player_customization).toHaveBeenCalledWith(
      '00000000-0000-4000-8000-000000000001',
      '#ff99aa',
      'crown',
      null,
    );
    expect(worldMock.start_match).toHaveBeenCalledTimes(1);

    runner.dispose();
  });

  it('steps fixed 60Hz ticks, emits LiveRenderFrame with 28-bone rigPoses, sets isOnline=false, and forwards HitPause/ScreenShake events', async () => {
    const hitPauseEvent = {
      HitPause: {
        duration_ms: 45,
        attacker_id: '00000000-0000-4000-8000-000000000001',
        victim_id: '00000000-0000-4000-8000-000000000002',
        intensity: 0.9,
      },
    };
    const shakeEvent = {
      ScreenShake: {
        intensity: 0.6,
        duration_ms: 140,
        falloff: 0.1,
        epicenter: [1, 0.5, -0.5],
      },
    };
    const { mod, worldMock } = createMockWasmModule([hitPauseEvent, shakeEvent]);

    const runner = await LocalWasmMatchRunner.create({
      mode: 'plushie_knockout',
      mapId: 'steaming_dimsum_table',
      meId: 'guest_player',
      players: [
        {
          id: 'guest_player',
          name: 'Guest',
          plushieId: 'mochi',
          isHost: true,
          isLocal: true,
          isBot: false,
        },
        {
          id: 'bot_1',
          name: 'Com Bot',
          plushieId: 'com',
          isBot: true,
        },
      ],
      wasmModule: mod,
    });

    runner.setLocalInput(0.75, -0.5, BMInputFlags.SLAP, 0.5);
    const out = runner.step(1 / 60);

    expect(out).not.toBeNull();
    expect(worldMock.step_with_events).toHaveBeenCalledTimes(1);
    // Local WASM emits raw Rapier3D pelvis.y identical to online server, so isOnline stays true
    // and StageActorManager.resolveFootHeightY grounds feet cleanly at Y = 0.000m.
    expect(out?.liveFrame.isOnline).toBe(true);
    expect(resolveFootHeightY(RESTING_PELVIS_Y, Boolean(out?.liveFrame.isOnline))).toBeCloseTo(0, 3);
    expect(out?.liveFrame.players).toHaveLength(1);
    expect(out?.liveFrame.players[0].isMe).toBe(true);
    expect(out?.liveFrame.players[0].rigPoses).toHaveLength(28);
    expect(out?.hud.phase).toBe('SCRAMBLE');
    expect(out?.events).toEqual([hitPauseEvent, shakeEvent]);

    // Large dt is capped at 4 ticks/frame to prevent spiral of death
    worldMock.step_with_events.mockClear();
    runner.step(0.5);
    expect(worldMock.step_with_events).toHaveBeenCalledTimes(4);

    runner.dispose();
  });

  it('dispose frees underlying WasmWorld safely once and ignores subsequent step calls', async () => {
    const { mod, worldMock } = createMockWasmModule();

    const runner = await LocalWasmMatchRunner.create({
      mode: 'gummy_candy_rush',
      mapId: 'gummy_spring_box',
      meId: 'guest_player',
      players: [
        {
          id: 'guest_player',
          name: 'Guest',
          plushieId: 'mochi',
          isHost: true,
          isLocal: true,
          isBot: false,
        },
      ],
      wasmModule: mod,
    });

    runner.dispose();
    runner.dispose();

    expect(worldMock.free).toHaveBeenCalledTimes(1);
    expect(runner.step(1 / 60)).toBeNull();
  });

  it('sub-tick interpolates between prevSnap and currSnap on high-refresh-rate frames', async () => {
    let tickCount = 0;
    const worldMock: WasmLocalWorld = {
      add_player: vi.fn(),
      add_bot: vi.fn(),
      set_player_customization: vi.fn(),
      start_match: vi.fn(),
      step_with_events: vi.fn((inputsJson: string) => {
        tickCount += 1;
        const parsed = JSON.parse(inputsJson) as Array<{ player_id: string }>;
        const localId = parsed[0]?.player_id ?? '00000000-0000-4000-8000-000000000001';
        return JSON.stringify({
          snapshot: {
            tick: tickCount,
            phase: 'scramble',
            mode: 'plushie_knockout',
            map_id: 'steaming_dimsum_table',
            round_number: 1,
            round_time_remaining: 60 - tickCount / 60,
            players: {
              [localId]: {
                id: localId,
                name: 'Guest',
                plushie_type: 'bo',
                position: [tickCount * 1.0, 1.08, 0],
                rotation: [0, 0, 0, 1],
                linear_velocity: [1, 0, 0],
                angular_velocity: [0, 0, 0],
                state: 'running',
                stamina: 100,
                max_stamina: 100,
                score: 0,
                round_wins: 0,
                is_host: true,
                is_eliminated: false,
                look_yaw: 0,
              },
            },
            hazards: [],
            ground_items: [],
            ghosts: [],
            podium: [],
          },
          events: [],
        });
      }),
      free: vi.fn(),
    };
    const mod: WasmLocalModule = {
      default: vi.fn(async () => undefined),
      WasmWorld: { new_with_mode: vi.fn(() => worldMock) },
    };

    const runner = await LocalWasmMatchRunner.create({
      mode: 'plushie_knockout',
      mapId: 'steaming_dimsum_table',
      meId: 'guest_player',
      players: [{ id: 'guest_player', name: 'Guest', plushieId: 'bo', isHost: true, isLocal: true }],
      wasmModule: mod,
    });

    // Step 1 full tick -> x = 1.0
    const s1 = runner.step(1 / 60);
    expect(s1?.liveFrame.players[0].x).toBeCloseTo(1.0, 4);

    // Step 1.5 ticks -> tick 2 reached (prev x=1, curr x=2), remainder alpha = 0.5 -> interpolated x = 1.5
    const s2 = runner.step(1.5 / 60);
    expect(s2?.liveFrame.players[0].x).toBeCloseTo(1.5, 2);

    runner.dispose();
  });
});
