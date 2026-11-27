/* tslint:disable */
/* eslint-disable */

export class WasmWorld {
    free(): void;
    [Symbol.dispose](): void;
    add_bot(bot_id: string, name: string, plushie_type: string, difficulty: string, x: number, y: number, z: number): void;
    add_player(player_id: string, name: string, plushie_type: string, is_host: boolean, x: number, y: number, z: number): void;
    get_snapshot(): string;
    constructor(map_id: number, max_rounds: number, round_duration: number, seed: bigint);
    static new_with_mode(mode: number, map_id: number, max_rounds: number, round_duration: number, seed: bigint, team_mode: boolean): WasmWorld;
    reconcile_player(player_snapshot_json: string): void;
    reset_match(): void;
    static restore_world(world_data: Uint8Array | number[]): WasmWorld;
    restore_world_in_place(world_data: Uint8Array | number[]): void;
    serialize_world(): Uint8Array;
    set_player_customization(player_id: string, color?: string | null, accessory?: string | null, team_id?: number | null): void;
    set_player_kinematics(player_id: string, px: number, py: number, pz: number, vx: number, vy: number, vz: number, ax: number, ay: number, az: number): void;
    set_solo_practice(enabled: boolean): void;
    set_win_target(win_target: number): void;
    sim_version(): string;
    start_match(): void;
    step(inputs_json: string): string;
    step_with_events(inputs_json: string): string;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_wasmworld_free: (a: number, b: number) => void;
    readonly wasmworld_add_bot: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => void;
    readonly wasmworld_add_player: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number) => void;
    readonly wasmworld_get_snapshot: (a: number, b: number) => void;
    readonly wasmworld_new: (a: number, b: number, c: number, d: bigint) => number;
    readonly wasmworld_new_with_mode: (a: number, b: number, c: number, d: number, e: bigint, f: number) => number;
    readonly wasmworld_reconcile_player: (a: number, b: number, c: number, d: number) => void;
    readonly wasmworld_reset_match: (a: number, b: number) => void;
    readonly wasmworld_restore_world: (a: number, b: number, c: number) => void;
    readonly wasmworld_restore_world_in_place: (a: number, b: number, c: number, d: number) => void;
    readonly wasmworld_serialize_world: (a: number, b: number) => void;
    readonly wasmworld_set_player_customization: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => void;
    readonly wasmworld_set_player_kinematics: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => void;
    readonly wasmworld_set_solo_practice: (a: number, b: number) => void;
    readonly wasmworld_set_win_target: (a: number, b: number) => void;
    readonly wasmworld_sim_version: (a: number, b: number) => void;
    readonly wasmworld_start_match: (a: number, b: number) => void;
    readonly wasmworld_step: (a: number, b: number, c: number, d: number) => void;
    readonly wasmworld_step_with_events: (a: number, b: number, c: number, d: number) => void;
    readonly __wbindgen_export: (a: number, b: number, c: number) => void;
    readonly __wbindgen_export2: (a: number, b: number) => number;
    readonly __wbindgen_export3: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
    readonly __wbindgen_export4: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
