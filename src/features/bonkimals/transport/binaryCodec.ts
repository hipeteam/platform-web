import type {
  BMGameMode,
  BMMapId,
  BMPhase,
  BMPlayerState,
  ClientInput,
  CombatAttackPhase,
  GhostSnapshot,
  GiantCandySnapshot,
  GrabAnchorSnapshot,
  GroundItemSnapshot,
  HazardSnapshot,
  KnockoutZoneSnapshot,
  PartyCupStanding,
  PlayerSnapshot,
  PodiumEntry,
  RoomSnapshot,
} from './roomSnapshot';

export const BINARY_PACKET_MAGIC = 'BM' as const;
export const BINARY_PACKET_VERSION = 2;

const MAGIC_B0 = 0x42; // 'B'
const MAGIC_B1 = 0x4d; // 'M'
const FRAC_1_SQRT_2 = Math.SQRT1_2;
const TEN_BIT_MAX = 1023;
const MAX_DECODE_LEN = 1_000_000;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

const GAME_MODES: readonly BMGameMode[] = [
  'plushie_knockout',
  'color_rush',
  'gummy_candy_rush',
  'party_cup',
];

const MAP_IDS: readonly BMMapId[] = [
  'steaming_dimsum_table',
  'floating_ducky_tub',
  'gummy_spring_box',
  'tet_candy_tray',
  'boba_milk_tea_factory',
  'toy_train_station',
  'velvet_valley',
  'sweet_canyon',
  'marshmallow_maze',
  'gummy_plains',
  'cotton_peaks',
  'bouncy_arena',
  'clockwork_pendulum_tower',
  'laser_toy_foundry',
  'sky_trampoline_circus',
  'slippery_ice_breaker',
];

const COMBAT_PHASES: readonly CombatAttackPhase[] = [
  'none',
  'windup',
  'active',
  'recovery',
];

const PHASES: readonly BMPhase[] = [
  'lobby',
  'countdown',
  'scramble',
  'round_end',
  'match_end',
];

const PLAYER_STATES: readonly BMPlayerState[] = [
  'idle',
  'running',
  'jumping',
  'dashing',
  'slapping',
  'grabbing',
  'throwing',
  'tumbling',
  'ragdoll',
  'recovering',
  'stunned',
  'ledge_hanging',
  'ledge_climbing',
  'eliminated',
  'ghost',
];

export type BinaryPacketPayload =
  | { type: 'snapshot'; snapshot: RoomSnapshot }
  | { type: 'input'; input: ClientInput }
  | {
      type: 'input_ack';
      player_id: string;
      last_processed_input_seq: number;
      server_tick: number;
    };

export interface BinaryPacket {
  magic: string;
  version: number;
  payload: BinaryPacketPayload;
}

/**
 * Smallest-Three 4-byte packed unit quaternion (`[x, y, z, w]`) matching
 * `bm_protocol::packet::PackedQuat::pack` bit-for-bit.
 */
export function packSmallestThreeQuat(
  q: readonly [number, number, number, number],
): Uint8Array {
  if (
    !Number.isFinite(q[0]) ||
    !Number.isFinite(q[1]) ||
    !Number.isFinite(q[2]) ||
    !Number.isFinite(q[3])
  ) {
    return packSmallestThreeQuat([0, 0, 0, 1]);
  }

  const lenSq = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3];
  const n: [number, number, number, number] =
    lenSq > 1e-12
      ? (() => {
          const inv = 1 / Math.sqrt(lenSq);
          return [q[0] * inv, q[1] * inv, q[2] * inv, q[3] * inv];
        })()
      : [0, 0, 0, 1];

  let maxIdx = 0;
  let maxAbs = Math.abs(n[0]);
  for (let idx = 1; idx < 4; idx += 1) {
    const a = Math.abs(n[idx]);
    if (a > maxAbs) {
      maxAbs = a;
      maxIdx = idx;
    }
  }

  if (n[maxIdx] < 0) {
    n[0] = -n[0];
    n[1] = -n[1];
    n[2] = -n[2];
    n[3] = -n[3];
  }

  const quantized: [number, number, number] = [0, 0, 0];
  let outI = 0;
  for (let idx = 0; idx < 4; idx += 1) {
    if (idx === maxIdx) continue;
    const norm = Math.max(0, Math.min(1, (n[idx] / FRAC_1_SQRT_2) * 0.5 + 0.5));
    quantized[outI] = Math.max(0, Math.min(TEN_BIT_MAX, Math.round(norm * TEN_BIT_MAX)));
    outI += 1;
  }

  const packedU32 =
    ((maxIdx << 30) |
      ((quantized[0] & 0x3ff) << 20) |
      ((quantized[1] & 0x3ff) << 10) |
      (quantized[2] & 0x3ff)) >>>
    0;

  const out = new Uint8Array(4);
  out[0] = packedU32 & 0xff;
  out[1] = (packedU32 >>> 8) & 0xff;
  out[2] = (packedU32 >>> 16) & 0xff;
  out[3] = (packedU32 >>> 24) & 0xff;
  return out;
}

/**
 * Unpack a Smallest-Three 4-byte unit quaternion matching
 * `bm_protocol::packet::PackedQuat::unpack` bit-for-bit.
 */
export function unpackSmallestThreeQuat(
  bytes: Uint8Array,
  offset = 0,
): [number, number, number, number] {
  if (offset < 0 || offset + 4 > bytes.byteLength) {
    throw new RangeError('PackedQuat requires 4 bytes');
  }

  const packed =
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0;

  const maxIdx = (packed >>> 30) & 0x3;
  const c0 = ((packed >>> 20) & 0x3ff) / TEN_BIT_MAX;
  const c1 = ((packed >>> 10) & 0x3ff) / TEN_BIT_MAX;
  const c2 = (packed & 0x3ff) / TEN_BIT_MAX;

  const vals: [number, number, number] = [
    (c0 * 2 - 1) * FRAC_1_SQRT_2,
    (c1 * 2 - 1) * FRAC_1_SQRT_2,
    (c2 * 2 - 1) * FRAC_1_SQRT_2,
  ];

  const sumSq = vals[0] * vals[0] + vals[1] * vals[1] + vals[2] * vals[2];
  const omitted = Math.sqrt(Math.max(0, 1 - sumSq));

  const q: [number, number, number, number] = [0, 0, 0, 0];
  let inI = 0;
  for (let idx = 0; idx < 4; idx += 1) {
    if (idx === maxIdx) {
      q[idx] = omitted;
    } else {
      q[idx] = vals[inI];
      inI += 1;
    }
  }

  const len = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  if (len > 1e-6) {
    return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
  }
  return [0, 0, 0, 1];
}

function parseUuidToBytes(uuid: string): Uint8Array {
  const hex = uuid.replace(/-/g, '');
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) {
    throw new Error(`Invalid UUID string: ${uuid}`);
  }
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function formatUuidFromBytes(bytes: Uint8Array, offset: number): string {
  const hex: string[] = [];
  for (let i = 0; i < 16; i += 1) {
    hex.push(bytes[offset + i].toString(16).padStart(2, '0'));
  }
  return (
    hex.slice(0, 4).join('') +
    '-' +
    hex.slice(4, 6).join('') +
    '-' +
    hex.slice(6, 8).join('') +
    '-' +
    hex.slice(8, 10).join('') +
    '-' +
    hex.slice(10, 16).join('')
  );
}

function enumIndex<T extends string>(list: readonly T[], value: T, label: string): number {
  const idx = list.indexOf(value);
  if (idx < 0) {
    throw new Error(`Unknown ${label}: ${value}`);
  }
  return idx;
}

function enumValue<T extends string>(list: readonly T[], idx: number, label: string): T {
  if (idx < 0 || idx >= list.length) {
    throw new Error(`Invalid ${label} enum discriminant: ${idx}`);
  }
  return list[idx];
}

class BincodeWriter {
  private buf: Uint8Array;
  private view: DataView;
  private pos = 0;

  constructor(initialCapacity = 512) {
    this.buf = new Uint8Array(initialCapacity);
    this.view = new DataView(this.buf.buffer);
  }

  private ensure(extra: number): void {
    const needed = this.pos + extra;
    if (needed <= this.buf.byteLength) return;
    let nextCap = this.buf.byteLength * 2;
    while (nextCap < needed) nextCap *= 2;
    const next = new Uint8Array(nextCap);
    next.set(this.buf.subarray(0, this.pos));
    this.buf = next;
    this.view = new DataView(this.buf.buffer);
  }

  writeU8(v: number): void {
    this.ensure(1);
    this.buf[this.pos] = v & 0xff;
    this.pos += 1;
  }

  writeBool(v: boolean): void {
    this.writeU8(v ? 1 : 0);
  }

  writeU32(v: number): void {
    this.ensure(4);
    this.view.setUint32(this.pos, v >>> 0, true);
    this.pos += 4;
  }

  writeU64(v: number | bigint): void {
    this.ensure(8);
    const bi = typeof v === 'bigint' ? v : BigInt(Math.max(0, Math.trunc(v)));
    this.view.setBigUint64(this.pos, bi, true);
    this.pos += 8;
  }

  writeF32(v: number): void {
    this.ensure(4);
    this.view.setFloat32(this.pos, v, true);
    this.pos += 4;
  }

  writeRawBytes(bytes: Uint8Array): void {
    this.ensure(bytes.byteLength);
    this.buf.set(bytes, this.pos);
    this.pos += bytes.byteLength;
  }

  writeVec3(v: readonly [number, number, number]): void {
    this.writeF32(v[0]);
    this.writeF32(v[1]);
    this.writeF32(v[2]);
  }

  writeVec4(v: readonly [number, number, number, number]): void {
    this.writeF32(v[0]);
    this.writeF32(v[1]);
    this.writeF32(v[2]);
    this.writeF32(v[3]);
  }

  writePackedQuat(q: readonly [number, number, number, number]): void {
    this.writeRawBytes(packSmallestThreeQuat(q));
  }

  writeString(s: string): void {
    const encoded = textEncoder.encode(s);
    this.writeU64(encoded.byteLength);
    this.writeRawBytes(encoded);
  }

  /**
   * `uuid::Uuid` in non-human-readable bincode 1.3 serializes via
   * `serialize_bytes(self.as_bytes())` -> u64 LE length `16` + 16 raw bytes.
   */
  writeUuid(uuid: string): void {
    const bytes = parseUuidToBytes(uuid);
    this.writeU64(16);
    this.writeRawBytes(bytes);
  }

  writeOption<T>(val: T | null | undefined, writeInner: (v: T) => void): void {
    if (val !== null && val !== undefined) {
      this.writeU8(1);
      writeInner(val);
    } else {
      this.writeU8(0);
    }
  }

  finish(): Uint8Array {
    return this.buf.slice(0, this.pos);
  }
}

class BincodeReader {
  private readonly view: DataView;
  private pos = 0;

  constructor(private readonly bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  private ensure(needed: number): void {
    if (this.pos + needed > this.bytes.byteLength) {
      throw new RangeError(
        `Unexpected end of bincode packet at offset ${this.pos} (needed ${needed}, total ${this.bytes.byteLength})`,
      );
    }
  }

  readU8(): number {
    this.ensure(1);
    const v = this.bytes[this.pos];
    this.pos += 1;
    return v;
  }

  readBool(): boolean {
    const v = this.readU8();
    if (v !== 0 && v !== 1) {
      throw new Error(`Invalid bincode bool byte: ${v}`);
    }
    return v === 1;
  }

  readU32(): number {
    this.ensure(4);
    const v = this.view.getUint32(this.pos, true);
    this.pos += 4;
    return v;
  }

  readU64Number(): number {
    this.ensure(8);
    const bi = this.view.getBigUint64(this.pos, true);
    this.pos += 8;
    if (bi > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new RangeError(`u64 exceeds JS safe integer range: ${bi.toString()}`);
    }
    return Number(bi);
  }

  readLen(label: string): number {
    const len = this.readU64Number();
    if (len > MAX_DECODE_LEN) {
      throw new RangeError(`${label} length ${len} exceeds safety bound`);
    }
    return len;
  }

  readF32(): number {
    this.ensure(4);
    const v = this.view.getFloat32(this.pos, true);
    this.pos += 4;
    return v;
  }

  readVec3(): [number, number, number] {
    return [this.readF32(), this.readF32(), this.readF32()];
  }

  readVec4(): [number, number, number, number] {
    return [this.readF32(), this.readF32(), this.readF32(), this.readF32()];
  }

  readPackedQuat(): [number, number, number, number] {
    this.ensure(4);
    const q = unpackSmallestThreeQuat(this.bytes, this.pos);
    this.pos += 4;
    return q;
  }

  readString(): string {
    const len = this.readLen('string');
    this.ensure(len);
    const slice = this.bytes.subarray(this.pos, this.pos + len);
    this.pos += len;
    return textDecoder.decode(slice);
  }

  readUuid(): string {
    const len = this.readU64Number();
    if (len !== 16) {
      throw new Error(`Invalid UUID byte length in bincode: expected 16, got ${len}`);
    }
    this.ensure(16);
    const out = formatUuidFromBytes(this.bytes, this.pos);
    this.pos += 16;
    return out;
  }

  readOption<T>(readInner: () => T): T | null {
    const tag = this.readU8();
    if (tag === 0) return null;
    if (tag === 1) return readInner();
    throw new Error(`Invalid bincode Option tag: ${tag}`);
  }
}

function writeClientInput(w: BincodeWriter, input: ClientInput): void {
  w.writeUuid(input.player_id);
  w.writeU32(input.sequence);
  w.writeU32(input.tick);
  w.writeU32(input.flags);
  w.writeF32(input.move_x);
  w.writeF32(input.move_z);
  w.writeF32(input.look_yaw);
  w.writeF32(input.look_pitch);
  w.writeU64(input.timestamp_ms);
}

function readClientInput(r: BincodeReader): ClientInput {
  return {
    player_id: r.readUuid(),
    sequence: r.readU32(),
    tick: r.readU32(),
    flags: r.readU32(),
    move_x: r.readF32(),
    move_z: r.readF32(),
    look_yaw: r.readF32(),
    look_pitch: r.readF32(),
    timestamp_ms: r.readU64Number(),
  };
}

function writeGrabAnchor(w: BincodeWriter, anchor: GrabAnchorSnapshot): void {
  w.writeVec3(anchor.world_target);
  w.writeOption(anchor.target_player_id, (id) => w.writeUuid(id));
}

function readGrabAnchor(r: BincodeReader): GrabAnchorSnapshot {
  return {
    world_target: r.readVec3(),
    target_player_id: r.readOption(() => r.readUuid()),
  };
}

function writeCompactPlayer(w: BincodeWriter, p: PlayerSnapshot): void {
  w.writeUuid(p.id);
  w.writeString(p.name);
  w.writeString(p.plushie_type);
  w.writeVec3(p.position);
  w.writePackedQuat(p.rotation);
  w.writeVec3(p.linear_velocity);
  w.writeVec3(p.angular_velocity);
  w.writeU32(enumIndex(PLAYER_STATES, p.state, 'BMPlayerState'));
  w.writeF32(p.stamina);
  w.writeF32(p.max_stamina);
  w.writeU32(p.score);
  w.writeU32(p.round_wins);
  w.writeBool(p.is_host);
  w.writeBool(p.is_eliminated);
  if (p.rig_poses) {
    w.writeU8(1);
    w.writeU64(p.rig_poses.length);
    for (const q of p.rig_poses) {
      w.writePackedQuat(q);
    }
  } else {
    w.writeU8(0);
  }
  w.writeF32(p.look_yaw ?? 0);
  w.writeU32(p.last_processed_input_seq ?? 0);
  w.writeF32(p.muscle_strength ?? 1.0);
  w.writeF32(p.dizzy ?? 0);
  w.writeF32(p.ko_remaining ?? 0);
  w.writeBool(p.grab_left_active ?? false);
  w.writeBool(p.grab_right_active ?? false);
  w.writeOption(p.left_grab_anchor, (a) => writeGrabAnchor(w, a));
  w.writeOption(p.right_grab_anchor, (a) => writeGrabAnchor(w, a));
  w.writeU32(enumIndex(COMBAT_PHASES, p.combat_phase ?? 'none', 'CombatAttackPhase'));
  w.writeOption(p.held_item, (item) => w.writeString(item));
  w.writeOption(p.team_id, (tid) => w.writeU8(tid));
  w.writeOption(p.color, (col) => w.writeString(col));
  w.writeString(p.accessory ?? '');
  w.writeBool(p.is_bot ?? false);
}

function readCompactPlayer(r: BincodeReader): PlayerSnapshot {
  const id = r.readUuid();
  const name = r.readString();
  const plushie_type = r.readString();
  const position = r.readVec3();
  const rotation = r.readPackedQuat();
  const linear_velocity = r.readVec3();
  const angular_velocity = r.readVec3();
  const state = enumValue(PLAYER_STATES, r.readU32(), 'BMPlayerState');
  const stamina = r.readF32();
  const max_stamina = r.readF32();
  const score = r.readU32();
  const round_wins = r.readU32();
  const is_host = r.readBool();
  const is_eliminated = r.readBool();
  const rig_poses =
    r.readOption(() => {
      const count = r.readLen('rig_poses');
      const poses: Array<[number, number, number, number]> = [];
      for (let i = 0; i < count; i += 1) {
        poses.push(r.readPackedQuat());
      }
      return poses;
    }) ?? undefined;
  const look_yaw = r.readF32();
  const last_processed_input_seq = r.readU32();
  const muscle_strength = r.readF32();
  const dizzy = r.readF32();
  const ko_remaining = r.readF32();
  const grab_left_active = r.readBool();
  const grab_right_active = r.readBool();
  const left_grab_anchor = r.readOption(() => readGrabAnchor(r));
  const right_grab_anchor = r.readOption(() => readGrabAnchor(r));
  const combat_phase = enumValue(COMBAT_PHASES, r.readU32(), 'CombatAttackPhase');
  const held_item = r.readOption(() => r.readString());
  const team_id = r.readOption(() => r.readU8());
  const color = r.readOption(() => r.readString());
  const accessory = r.readString();
  const is_bot = r.readBool();

  return {
    id,
    name,
    plushie_type,
    position,
    rotation,
    linear_velocity,
    angular_velocity,
    state,
    stamina,
    max_stamina,
    score,
    round_wins,
    is_host,
    is_eliminated,
    rig_poses,
    look_yaw,
    last_processed_input_seq,
    muscle_strength,
    dizzy,
    ko_remaining,
    grab_left_active,
    grab_right_active,
    left_grab_anchor,
    right_grab_anchor,
    combat_phase,
    held_item,
    team_id,
    color,
    accessory,
    is_bot,
  };
}

function writeCompactHazard(w: BincodeWriter, h: HazardSnapshot): void {
  w.writeUuid(h.id);
  w.writeString(h.hazard_type);
  w.writeVec3(h.position);
  w.writePackedQuat(h.rotation);
  w.writeVec3(h.scale);
  w.writeBool(h.active);
  w.writeString(JSON.stringify(h.params ?? {}));
}

function readCompactHazard(r: BincodeReader): HazardSnapshot {
  const id = r.readUuid();
  const hazard_type = r.readString();
  const position = r.readVec3();
  const rotation = r.readPackedQuat();
  const scale = r.readVec3();
  const active = r.readBool();
  const paramsJson = r.readString();

  let params: Record<string, unknown> = {};
  if (paramsJson) {
    try {
      const parsed: unknown = JSON.parse(paramsJson);
      if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
        params = parsed as Record<string, unknown>;
      }
    } catch {
      params = {};
    }
  }

  return {
    id,
    hazard_type,
    position,
    rotation,
    scale,
    active,
    params,
  };
}

function writeGroundItem(w: BincodeWriter, item: GroundItemSnapshot): void {
  w.writeUuid(item.id);
  w.writeString(item.item_type);
  w.writeVec3(item.position);
  w.writeVec4(item.rotation);
  if (item.held_by) {
    w.writeU8(1);
    w.writeUuid(item.held_by);
  } else {
    w.writeU8(0);
  }
  w.writeString(item.state);
}

function readGroundItem(r: BincodeReader): GroundItemSnapshot {
  return {
    id: r.readUuid(),
    item_type: r.readString(),
    position: r.readVec3(),
    rotation: r.readVec4(),
    held_by: r.readOption(() => r.readUuid()),
    state: r.readString(),
  };
}

function writeGhost(w: BincodeWriter, g: GhostSnapshot): void {
  w.writeUuid(g.id);
  w.writeUuid(g.player_id);
  w.writeVec3(g.position);
  w.writeF32(g.haunt_cooldown);
}

function readGhost(r: BincodeReader): GhostSnapshot {
  return {
    id: r.readUuid(),
    player_id: r.readUuid(),
    position: r.readVec3(),
    haunt_cooldown: r.readF32(),
  };
}

function writePodiumEntry(w: BincodeWriter, p: PodiumEntry): void {
  w.writeUuid(p.player_id);
  w.writeString(p.name);
  w.writeString(p.plushie_type);
  w.writeU32(p.placement);
  w.writeU32(p.round_wins);
  w.writeU32(p.score);
  w.writeBool(p.is_host);
  w.writeBool(p.is_eliminated);
}

function readPodiumEntry(r: BincodeReader): PodiumEntry {
  return {
    player_id: r.readUuid(),
    name: r.readString(),
    plushie_type: r.readString(),
    placement: r.readU32(),
    round_wins: r.readU32(),
    score: r.readU32(),
    is_host: r.readBool(),
    is_eliminated: r.readBool(),
  };
}

function writeGiantCandy(w: BincodeWriter, gc: GiantCandySnapshot): void {
  w.writeVec3(gc.position);
  w.writeU64(gc.carrier_ids.length);
  for (const cid of gc.carrier_ids) {
    w.writeString(cid);
  }
  w.writeU8(gc.holder_count);
}

function readGiantCandy(r: BincodeReader): GiantCandySnapshot {
  const position = r.readVec3();
  const count = r.readLen('carrier_ids');
  const carrier_ids: string[] = [];
  for (let i = 0; i < count; i += 1) {
    carrier_ids.push(r.readString());
  }
  const holder_count = r.readU8();
  return { position, carrier_ids, holder_count };
}

function writeKnockoutZone(w: BincodeWriter, kz: KnockoutZoneSnapshot): void {
  w.writeF32(kz.min_x);
  w.writeF32(kz.max_x);
  w.writeF32(kz.min_z);
  w.writeF32(kz.max_z);
  w.writeF32(kz.water_level);
}

function readKnockoutZone(r: BincodeReader): KnockoutZoneSnapshot {
  return {
    min_x: r.readF32(),
    max_x: r.readF32(),
    min_z: r.readF32(),
    max_z: r.readF32(),
    water_level: r.readF32(),
  };
}

function writePartyCupStanding(w: BincodeWriter, s: PartyCupStanding): void {
  w.writeUuid(s.player_id);
  w.writeString(s.name);
  w.writeString(s.plushie_type);
  w.writeU32(s.crowns);
  w.writeU32(s.total_score);
  w.writeU32(s.placement);
}

function readPartyCupStanding(r: BincodeReader): PartyCupStanding {
  return {
    player_id: r.readUuid(),
    name: r.readString(),
    plushie_type: r.readString(),
    crowns: r.readU32(),
    total_score: r.readU32(),
    placement: r.readU32(),
  };
}

function writeCompactRoomSnapshot(w: BincodeWriter, snap: RoomSnapshot): void {
  w.writeString(snap.room_code);
  w.writeU32(enumIndex(GAME_MODES, snap.mode, 'BMGameMode'));
  w.writeU32(enumIndex(MAP_IDS, snap.map_id, 'BMMapId'));
  w.writeU32(enumIndex(PHASES, snap.phase, 'BMPhase'));
  w.writeU32(snap.tick);
  w.writeU32(snap.round_number);
  w.writeU32(snap.max_rounds);
  w.writeU32(snap.win_target);
  w.writeF32(snap.round_time_remaining);

  w.writeU64(snap.players.length);
  for (const p of snap.players) writeCompactPlayer(w, p);

  w.writeU64(snap.hazards.length);
  for (const h of snap.hazards) writeCompactHazard(w, h);

  w.writeU64(snap.ground_items.length);
  for (const it of snap.ground_items) writeGroundItem(w, it);

  w.writeU64(snap.ghosts.length);
  for (const g of snap.ghosts) writeGhost(w, g);

  w.writeU64(snap.podium.length);
  for (const entry of snap.podium) writePodiumEntry(w, entry);

  w.writeOption(snap.winner_id, (id) => w.writeUuid(id));

  w.writeBool(snap.team_mode ?? false);
  w.writeU8(snap.bot_count ?? 0);
  w.writeString(snap.bot_difficulty ?? 'normal');
  w.writeOption(snap.safe_color, (c) => w.writeString(c));
  w.writeOption(snap.safe_icon, (ic) => w.writeString(ic));
  w.writeOption(snap.tile_grid, (grid) => {
    w.writeU64(grid.length);
    for (const row of grid) {
      w.writeU64(row.length);
      for (const cell of row) {
        w.writeString(cell);
      }
    }
  });
  w.writeOption(snap.giant_candy, (gc) => writeGiantCandy(w, gc));
  const scores = snap.team_scores ?? [0, 0];
  w.writeU32(scores[0]);
  w.writeU32(scores[1]);
  w.writeOption(snap.knockout_zone, (kz) => writeKnockoutZone(w, kz));
  w.writeOption(snap.active_chaos_card, (cc) => w.writeString(cc));

  const standings = snap.party_cup_standings ?? [];
  w.writeU64(standings.length);
  for (const st of standings) writePartyCupStanding(w, st);
}

function readCompactRoomSnapshot(r: BincodeReader): RoomSnapshot {
  const room_code = r.readString();
  const mode = enumValue(GAME_MODES, r.readU32(), 'BMGameMode');
  const map_id = enumValue(MAP_IDS, r.readU32(), 'BMMapId');
  const phase = enumValue(PHASES, r.readU32(), 'BMPhase');
  const tick = r.readU32();
  const round_number = r.readU32();
  const max_rounds = r.readU32();
  const win_target = r.readU32();
  const round_time_remaining = r.readF32();

  const playerCount = r.readLen('players');
  const players: PlayerSnapshot[] = [];
  for (let i = 0; i < playerCount; i += 1) players.push(readCompactPlayer(r));

  const hazardCount = r.readLen('hazards');
  const hazards: HazardSnapshot[] = [];
  for (let i = 0; i < hazardCount; i += 1) hazards.push(readCompactHazard(r));

  const itemCount = r.readLen('ground_items');
  const ground_items: GroundItemSnapshot[] = [];
  for (let i = 0; i < itemCount; i += 1) ground_items.push(readGroundItem(r));

  const ghostCount = r.readLen('ghosts');
  const ghosts: GhostSnapshot[] = [];
  for (let i = 0; i < ghostCount; i += 1) ghosts.push(readGhost(r));

  const podiumCount = r.readLen('podium');
  const podium: PodiumEntry[] = [];
  for (let i = 0; i < podiumCount; i += 1) podium.push(readPodiumEntry(r));

  const winner_id = r.readOption(() => r.readUuid());
  const team_mode = r.readBool();
  const bot_count = r.readU8();
  const bot_difficulty = r.readString();
  const safe_color = r.readOption(() => r.readString());
  const safe_icon = r.readOption(() => r.readString());
  const tile_grid = r.readOption(() => {
    const rowCount = r.readLen('tile_grid rows');
    const rows: string[][] = [];
    for (let rowIdx = 0; rowIdx < rowCount; rowIdx += 1) {
      const colCount = r.readLen('tile_grid cols');
      const cols: string[] = [];
      for (let colIdx = 0; colIdx < colCount; colIdx += 1) {
        cols.push(r.readString());
      }
      rows.push(cols);
    }
    return rows;
  });
  const giant_candy = r.readOption(() => readGiantCandy(r));
  const team_scores: [number, number] = [r.readU32(), r.readU32()];
  const knockout_zone = r.readOption(() => readKnockoutZone(r));
  const active_chaos_card = r.readOption(() => r.readString());
  const standingsCount = r.readLen('party_cup_standings');
  const party_cup_standings: PartyCupStanding[] = [];
  for (let i = 0; i < standingsCount; i += 1) {
    party_cup_standings.push(readPartyCupStanding(r));
  }

  return {
    room_code,
    mode,
    map_id,
    phase,
    tick,
    round_number,
    max_rounds,
    win_target,
    round_time_remaining,
    players,
    hazards,
    ground_items,
    ghosts,
    podium,
    winner_id,
    team_mode,
    bot_count,
    bot_difficulty,
    safe_color,
    safe_icon,
    tile_grid,
    giant_candy,
    team_scores,
    knockout_zone,
    active_chaos_card,
    party_cup_standings,
  };
}

/** Encode a `BinaryPacket` (`magic = "BM"`, `version = 2`) in bincode 1.3 fixint LE format. */
export function encodeBinaryPacket(payload: BinaryPacketPayload): Uint8Array {
  const w = new BincodeWriter();
  w.writeU8(MAGIC_B0);
  w.writeU8(MAGIC_B1);
  w.writeU8(BINARY_PACKET_VERSION);

  switch (payload.type) {
    case 'snapshot':
      w.writeU32(0);
      writeCompactRoomSnapshot(w, payload.snapshot);
      break;
    case 'input':
      w.writeU32(1);
      writeClientInput(w, payload.input);
      break;
    case 'input_ack':
      w.writeU32(2);
      w.writeUuid(payload.player_id);
      w.writeU32(payload.last_processed_input_seq);
      w.writeU32(payload.server_tick);
      break;
  }

  return w.finish();
}

/** Encode a `ClientInput` frame as a `BinaryPacket` (`BinaryPacketPayload::Input`). */
export function encodeBinaryInput(input: ClientInput): Uint8Array {
  return encodeBinaryPacket({ type: 'input', input });
}

/** Decode a bincode 1.3 `BinaryPacket` (`magic = "BM"`, `version = 2`). */
export function decodeBinaryPacket(data: ArrayBuffer | Uint8Array): BinaryPacket {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const r = new BincodeReader(bytes);

  const b0 = r.readU8();
  const b1 = r.readU8();
  const version = r.readU8();
  if (b0 !== MAGIC_B0 || b1 !== MAGIC_B1 || version !== BINARY_PACKET_VERSION) {
    throw new Error(
      `Invalid Bonkimals binary packet header: magic=${String.fromCharCode(b0, b1)} version=${version}`,
    );
  }

  const variant = r.readU32();
  let payload: BinaryPacketPayload;
  switch (variant) {
    case 0:
      payload = { type: 'snapshot', snapshot: readCompactRoomSnapshot(r) };
      break;
    case 1:
      payload = { type: 'input', input: readClientInput(r) };
      break;
    case 2:
      payload = {
        type: 'input_ack',
        player_id: r.readUuid(),
        last_processed_input_seq: r.readU32(),
        server_tick: r.readU32(),
      };
      break;
    default:
      throw new Error(`Unknown BinaryPacketPayload discriminant: ${variant}`);
  }

  return {
    magic: BINARY_PACKET_MAGIC,
    version,
    payload,
  };
}
