import { describe, expect, it } from 'vitest';
import {
  BINARY_PACKET_MAGIC,
  BINARY_PACKET_VERSION,
  decodeBinaryPacket,
  encodeBinaryInput,
  encodeBinaryPacket,
  packSmallestThreeQuat,
  unpackSmallestThreeQuat,
} from '../transport/binaryCodec';
import { InputRingBuffer } from '../transport/inputBuffer';
import {
  BMInputFlags,
  type ClientInput,
  type RoomSnapshot,
} from '../transport/roomSnapshot';

describe('Smallest-Three PackedQuat codec', () => {
  it('roundtrips cardinal, antipodal, and arbitrary unit quaternions across all 4 quadrants', () => {
    const samples: Array<[number, number, number, number]> = [
      [0, 0, 0, 1],
      [0, 0, 0, -1],
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0.5, 0.5, 0.5, 0.5],
      [-0.5, 0.5, -0.5, 0.5],
      [0.12, -0.44, 0.67, 0.5855],
      [-0.78, 0.21, -0.35, -0.4743],
    ];

    for (const raw of samples) {
      const len = Math.hypot(raw[0], raw[1], raw[2], raw[3]);
      const norm: [number, number, number, number] = [
        raw[0] / len,
        raw[1] / len,
        raw[2] / len,
        raw[3] / len,
      ];
      const packed = packSmallestThreeQuat(norm);
      expect(packed.byteLength).toBe(4);

      const unpacked = unpackSmallestThreeQuat(packed);
      const dot = Math.abs(
        norm[0] * unpacked[0] +
          norm[1] * unpacked[1] +
          norm[2] * unpacked[2] +
          norm[3] * unpacked[3],
      );
      expect(dot).toBeGreaterThan(0.9999);
    }

    // Parametric sweep across all 4 omitted-index quadrants
    for (let step = 0; step < 200; step += 1) {
      const a = Math.sin(step * 0.37);
      const b = Math.cos(step * 0.71);
      const c = Math.sin(step * 1.13);
      const d = Math.cos(step * 1.49);
      const len = Math.max(1e-4, Math.hypot(a, b, c, d));
      const q: [number, number, number, number] = [a / len, b / len, c / len, d / len];
      const u = unpackSmallestThreeQuat(packSmallestThreeQuat(q));
      const dot = Math.abs(q[0] * u[0] + q[1] * u[1] + q[2] * u[2] + q[3] * u[3]);
      expect(dot).toBeGreaterThan(0.9999);
    }
  });

  it('falls back to identity for zero or non-finite quaternions and packs omitted index into bits 30..32', () => {
    const identityPacked = packSmallestThreeQuat([0, 0, 0, 1]);
    expect(packSmallestThreeQuat([0, 0, 0, 0])).toEqual(identityPacked);
    expect(packSmallestThreeQuat([Number.NaN, 0, 0, 1])).toEqual(identityPacked);

    const unpackedZero = unpackSmallestThreeQuat(packSmallestThreeQuat([0, 0, 0, 0]));
    expect(unpackedZero[3]).toBeGreaterThan(0.9999);
    const unpackedNan = unpackSmallestThreeQuat(packSmallestThreeQuat([Number.NaN, 0, 0, 1]));
    expect(unpackedNan[3]).toBeGreaterThan(0.9999);

    const qx = packSmallestThreeQuat([1, 0, 0, 0]);
    const qxU32 = (qx[0] | (qx[1] << 8) | (qx[2] << 16) | (qx[3] << 24)) >>> 0;
    expect((qxU32 >>> 30) & 0x3).toBe(0);

    const qy = packSmallestThreeQuat([0, 1, 0, 0]);
    const qyU32 = (qy[0] | (qy[1] << 8) | (qy[2] << 16) | (qy[3] << 24)) >>> 0;
    expect((qyU32 >>> 30) & 0x3).toBe(1);

    const qz = packSmallestThreeQuat([0, 0, 1, 0]);
    const qzU32 = (qz[0] | (qz[1] << 8) | (qz[2] << 16) | (qz[3] << 24)) >>> 0;
    expect((qzU32 >>> 30) & 0x3).toBe(2);

    const qw = packSmallestThreeQuat([0, 0, 0, 1]);
    const qwU32 = (qw[0] | (qw[1] << 8) | (qw[2] << 16) | (qw[3] << 24)) >>> 0;
    expect((qwU32 >>> 30) & 0x3).toBe(3);
  });
});

describe('BinaryPacket bincode 1.3 fixint codec', () => {
  it('encodes exact bincode 1.3 bytes for InputAck and roundtrips cleanly', () => {
    const pid = '11112222-3333-4444-5555-666677778888';
    const bytes = encodeBinaryPacket({
      type: 'input_ack',
      player_id: pid,
      last_processed_input_seq: 42,
      server_tick: 1200,
    });

    // Header: "BM" (2 bytes) + version 2 (1 byte)
    expect(bytes[0]).toBe(0x42);
    expect(bytes[1]).toBe(0x4d);
    expect(bytes[2]).toBe(2);
    // Enum variant 2 (u32 LE)
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getUint32(3, true)).toBe(2);
    // Uuid serialize_bytes: u64 LE len = 16 + 16 BE bytes
    expect(view.getBigUint64(7, true)).toBe(16n);
    expect(bytes[15]).toBe(0x11);
    expect(bytes[30]).toBe(0x88);
    // last_processed_input_seq = 42, server_tick = 1200
    expect(view.getUint32(31, true)).toBe(42);
    expect(view.getUint32(35, true)).toBe(1200);
    expect(bytes.byteLength).toBe(39);

    const decoded = decodeBinaryPacket(bytes.buffer);
    expect(decoded.magic).toBe(BINARY_PACKET_MAGIC);
    expect(decoded.version).toBe(BINARY_PACKET_VERSION);
    expect(decoded.payload).toEqual({
      type: 'input_ack',
      player_id: pid,
      last_processed_input_seq: 42,
      server_tick: 1200,
    });
  });

  it('roundtrips ClientInput binary packet (variant 1)', () => {
    const input: ClientInput = {
      player_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeffff',
      sequence: 17,
      tick: 340,
      flags: BMInputFlags.MOVE_FORWARD | BMInputFlags.DASH | BMInputFlags.GRAB,
      move_x: -0.5,
      move_z: 0.875,
      look_yaw: 2.25,
      look_pitch: -0.35,
      timestamp_ms: 1_700_000_000_123,
    };

    const bytes = encodeBinaryInput(input);
    expect(bytes.byteLength).toBe(67);

    const decoded = decodeBinaryPacket(bytes);
    expect(decoded.payload.type).toBe('input');
    if (decoded.payload.type === 'input') {
      expect(decoded.payload.input.player_id).toBe(input.player_id);
      expect(decoded.payload.input.sequence).toBe(17);
      expect(decoded.payload.input.tick).toBe(340);
      expect(decoded.payload.input.flags).toBe(input.flags);
      expect(decoded.payload.input.move_x).toBeCloseTo(-0.5, 5);
      expect(decoded.payload.input.move_z).toBeCloseTo(0.875, 5);
      expect(decoded.payload.input.look_yaw).toBeCloseTo(2.25, 5);
      expect(decoded.payload.input.look_pitch).toBeCloseTo(-0.35, 5);
      expect(decoded.payload.input.timestamp_ms).toBe(1_700_000_000_123);
    }
  });

  it('roundtrips CompactRoomSnapshot binary packet (variant 0) with 12-bone rig_poses, hazards, items, ghosts, and podium', () => {
    const p1 = '00000000-0000-0000-0000-000000000001';
    const p2 = '00000000-0000-0000-0000-000000000002';
    const h1 = '00000000-0000-0000-0000-000000000010';
    const item1 = '00000000-0000-0000-0000-000000000020';
    const ghost1 = '00000000-0000-0000-0000-000000000030';

    const rigPoses12: Array<[number, number, number, number]> = Array.from(
      { length: 12 },
      (_, idx) => {
        const angle = (idx + 1) * 0.1;
        return [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)];
      },
    );

    const snapshot: RoomSnapshot = {
      room_code: 'BIN123',
      mode: 'gummy_candy_rush',
      map_id: 'boba_milk_tea_factory',
      phase: 'scramble',
      tick: 1200,
      round_number: 2,
      max_rounds: 3,
      win_target: 2,
      round_time_remaining: 74.5,
      players: [
        {
          id: p1,
          name: 'Bơ',
          plushie_type: 'bo',
          position: [1.5, 2.0, -3.25],
          rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2],
          linear_velocity: [0.5, 0.0, -0.25],
          angular_velocity: [0.0, 1.2, 0.0],
          state: 'running',
          stamina: 82.5,
          max_stamina: 100,
          score: 15,
          round_wins: 1,
          is_host: true,
          is_eliminated: false,
          rig_poses: rigPoses12,
          look_yaw: 1.25,
          last_processed_input_seq: 42,
          muscle_strength: 0.85,
        },
        {
          id: p2,
          name: 'Miu',
          plushie_type: 'miu',
          position: [-2.0, 0.5, 1.0],
          rotation: [0, 0, 0, 1],
          linear_velocity: [0, 0, 0],
          angular_velocity: [0, 0, 0],
          state: 'ghost',
          stamina: 100,
          max_stamina: 100,
          score: 5,
          round_wins: 0,
          is_host: false,
          is_eliminated: true,
          rig_poses: undefined,
          look_yaw: -0.5,
          last_processed_input_seq: 19,
          muscle_strength: 0.0,
        },
      ],
      hazards: [
        {
          id: h1,
          hazard_type: 'moving_lid',
          position: [1.0, 3.0, -0.5],
          rotation: [0, 0, 0, 1],
          scale: [2.0, 0.5, 2.0],
          active: true,
          params: { move_range: 2.0, interval_ticks: 180 },
        },
      ],
      ground_items: [
        {
          id: item1,
          item_type: 'toy_hammer',
          position: [1.0, 0.8, 0.0],
          rotation: [0, 0, 0, 1],
          held_by: p1,
          state: 'held',
        },
      ],
      ghosts: [
        {
          id: ghost1,
          player_id: p2,
          position: [0.0, 3.0, 0.0],
          haunt_cooldown: 4.5,
        },
      ],
      podium: [
        {
          player_id: p1,
          name: 'Bơ',
          plushie_type: 'bo',
          placement: 1,
          round_wins: 1,
          score: 15,
          is_host: true,
          is_eliminated: false,
        },
      ],
      winner_id: p1,
    };

    const encoded = encodeBinaryPacket({ type: 'snapshot', snapshot });
    const decoded = decodeBinaryPacket(encoded);
    expect(decoded.payload.type).toBe('snapshot');
    if (decoded.payload.type !== 'snapshot') return;

    const restored = decoded.payload.snapshot;
    expect(restored.room_code).toBe('BIN123');
    expect(restored.mode).toBe('gummy_candy_rush');
    expect(restored.map_id).toBe('boba_milk_tea_factory');
    expect(restored.phase).toBe('scramble');
    expect(restored.tick).toBe(1200);
    expect(restored.round_time_remaining).toBeCloseTo(74.5, 4);
    expect(restored.winner_id).toBe(p1);

    expect(restored.players).toHaveLength(2);
    expect(restored.players[0].name).toBe('Bơ');
    expect(restored.players[0].last_processed_input_seq).toBe(42);
    expect(restored.players[0].muscle_strength).toBeCloseTo(0.85, 4);
    expect(restored.players[0].rig_poses).toHaveLength(12);
    for (let i = 0; i < 12; i += 1) {
      const a = rigPoses12[i];
      const b = restored.players[0].rig_poses![i];
      const dot = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]);
      expect(dot).toBeGreaterThan(0.9999);
    }

    expect(restored.players[1].rig_poses).toBeUndefined();
    expect(restored.players[1].state).toBe('ghost');
    expect(restored.players[1].is_eliminated).toBe(true);

    expect(restored.hazards[0].params).toEqual({ move_range: 2, interval_ticks: 180 });
    expect(restored.ground_items[0].held_by).toBe(p1);
    expect(restored.ghosts[0].haunt_cooldown).toBeCloseTo(4.5, 4);
    expect(restored.podium[0].placement).toBe(1);
  });

  it('rejects invalid magic, version, and truncated packets', () => {
    const valid = encodeBinaryPacket({
      type: 'input_ack',
      player_id: '00000000-0000-0000-0000-000000000001',
      last_processed_input_seq: 1,
      server_tick: 1,
    });

    const badMagic = valid.slice();
    badMagic[0] = 0x58; // 'X'
    expect(() => decodeBinaryPacket(badMagic)).toThrow(/Invalid Bonkimals binary packet header/);

    const badVer = valid.slice();
    badVer[2] = 1;
    expect(() => decodeBinaryPacket(badVer)).toThrow(/Invalid Bonkimals binary packet header/);

    const truncated = valid.slice(0, 12);
    expect(() => decodeBinaryPacket(truncated)).toThrow();
  });
});

describe('InputRingBuffer', () => {
  it('allocates monotonic sequences, caps at 128, trims on ackSequence, and preserves sequence on clear()', () => {
    const buf = new InputRingBuffer(128);
    const pid = '00000000-0000-0000-0000-000000000001';

    for (let i = 0; i < 150; i += 1) {
      buf.record({
        playerId: pid,
        flags: BMInputFlags.MOVE_RIGHT,
        moveX: 1,
        moveZ: 0,
      });
    }

    expect(buf.size).toBe(128);
    expect(buf.currentSequence).toBe(150);
    expect(buf.getUnacked()[0].sequence).toBe(23);

    const trimmed = buf.ackSequence(145);
    expect(trimmed).toBe(123);
    expect(buf.getUnacked().map((e) => e.sequence)).toEqual([146, 147, 148, 149, 150]);

    buf.clear();
    expect(buf.size).toBe(0);
    expect(buf.nextSequence()).toBe(151);

    buf.reset();
    expect(buf.nextSequence()).toBe(1);
  });
});
