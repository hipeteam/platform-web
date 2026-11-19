import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  closeAudioContext,
  ensureAudioContextRunning,
  FINAL_30S_TEMPO_MULTIPLIER,
  getPendingResumeCount,
  resolveSpeciesVocalProfile,
  SpatialAudioEngine,
  SPECIES_VOCAL_PROFILES,
  type ImpactSfxName,
} from '../index';

interface MockAudioNode {
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

class MockAudioParam {
  value = 1;
  setValueAtTime = vi.fn((v: number) => { this.value = v; });
  exponentialRampToValueAtTime = vi.fn((v: number) => { this.value = v; });
}

function createMockAudioContext(initialState: AudioContextState = 'running') {
  const listeners = new Map<string, Array<() => void>>();
  const createdPanners: Array<{ positionX: MockAudioParam; positionY: MockAudioParam; positionZ: MockAudioParam }> = [];

  const ctx = {
    state: initialState,
    currentTime: 1.0,
    sampleRate: 44100,
    baseLatency: 0.01,
    outputLatency: 0.02,
    destination: { connect: vi.fn(), disconnect: vi.fn() },
    listener: {
      positionX: new MockAudioParam(),
      positionY: new MockAudioParam(),
      positionZ: new MockAudioParam(),
      forwardX: new MockAudioParam(),
      forwardY: new MockAudioParam(),
      forwardZ: new MockAudioParam(),
      upX: new MockAudioParam(),
      upY: new MockAudioParam(),
      upZ: new MockAudioParam(),
    },
    addEventListener: vi.fn((evt: string, cb: () => void) => {
      const list = listeners.get(evt) ?? [];
      list.push(cb);
      listeners.set(evt, list);
    }),
    emitStateChange: (nextState: AudioContextState) => {
      ctx.state = nextState;
      (listeners.get('statechange') ?? []).forEach((cb) => cb());
    },
    resume: vi.fn(async () => {
      ctx.emitStateChange('running');
    }),
    suspend: vi.fn(async () => {
      ctx.state = 'suspended';
    }),
    close: vi.fn(async () => {
      ctx.state = 'closed';
    }),
    createGain: vi.fn((): MockAudioNode & { gain: MockAudioParam } => ({
      gain: new MockAudioParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createPanner: vi.fn(() => {
      const panner = {
        panningModel: 'HRTF',
        distanceModel: 'inverse',
        refDistance: 1,
        maxDistance: 10000,
        rolloffFactor: 1,
        positionX: new MockAudioParam(),
        positionY: new MockAudioParam(),
        positionZ: new MockAudioParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      createdPanners.push(panner);
      return panner;
    }),
    createOscillator: vi.fn(() => ({
      type: 'sine',
      frequency: new MockAudioParam(),
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    createBiquadFilter: vi.fn(() => ({
      type: 'bandpass',
      frequency: new MockAudioParam(),
      Q: new MockAudioParam(),
      connect: vi.fn(),
    })),
    createBuffer: vi.fn((_ch: number, len: number, sampleRate: number) => ({
      sampleRate,
      getChannelData: () => new Float32Array(len),
    })),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    createdPanners,
  };

  return ctx;
}

function setupGlobals(mockCtx: ReturnType<typeof createMockAudioContext>) {
  const storage = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => { storage.set(k, v); },
    removeItem: (k: string) => { storage.delete(k); },
    clear: () => storage.clear(),
  };

  vi.stubGlobal('window', {
    AudioContext: function MockCtor() { return mockCtx; },
  });
  vi.stubGlobal('document', {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal('localStorage', mockLocalStorage);
  return storage;
}

describe('AudioContextManager & SpatialAudioEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(async () => {
    await closeAudioContext();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('cleans up pendingResumes callback on resume timeout without leaking closures', async () => {
    const mockCtx = createMockAudioContext('suspended');
    setupGlobals(mockCtx);

    const promise = ensureAudioContextRunning(200);
    await vi.advanceTimersByTimeAsync(0);
    expect(getPendingResumeCount()).toBe(1);

    const assertion = expect(promise).rejects.toThrow('Audio context resume timeout');
    await vi.advanceTimersByTimeAsync(250);
    await assertion;

    expect(getPendingResumeCount()).toBe(0);
  });

  it('resolves ensureAudioContextRunning cleanly on statechange and clears pending callbacks', async () => {
    const mockCtx = createMockAudioContext('suspended');
    setupGlobals(mockCtx);

    const promise = ensureAudioContextRunning(2000);
    await vi.advanceTimersByTimeAsync(0);
    expect(getPendingResumeCount()).toBe(1);

    mockCtx.emitStateChange('running');
    const resolvedCtx = await promise;
    expect(resolvedCtx).toBe(mockCtx);
    expect(getPendingResumeCount()).toBe(0);
  });

  it('provides distinct pitch-shifted vocal profiles for all 14 species and persists mute/volume', async () => {
    const mockCtx = createMockAudioContext('running');
    const storage = setupGlobals(mockCtx);

    const speciesIds = [
      'bo', 'miu', 'mochi', 'bep', 'com', 'bong', 'hatde', 'bu',
      'bang', 'suong', 'gai', 'bot', 'li', 'mai',
    ] as const;
    const pitches = new Set<number>();
    for (const sid of speciesIds) {
      const profile = resolveSpeciesVocalProfile(sid);
      expect(profile.speciesId).toBe(sid);
      expect(SPECIES_VOCAL_PROFILES[sid].baseHz).toBe(profile.baseHz);
      pitches.add(profile.baseHz);
    }
    expect(pitches.size).toBe(14);

    const engine = new SpatialAudioEngine();
    await engine.unlock();

    engine.setMuted(true);
    expect(engine.isMuted).toBe(true);
    expect(storage.get('bonkimals_muted')).toBe('1');

    engine.setMuted(false);
    engine.setVolume(0.65);
    expect(engine.masterVolume).toBeCloseTo(0.65);
    expect(Number(storage.get('bonkimals_volume'))).toBeCloseTo(0.65, 2);

    // Final-30s tempo speedup
    engine.setFinalSeconds(45);
    expect(engine.currentTempoMultiplier).toBe(1.0);
    engine.setFinalSeconds(28);
    expect(engine.currentTempoMultiplier).toBe(FINAL_30S_TEMPO_MULTIPLIER);

    // Spatial PannerNode + listener position + all 12 impact SFX
    engine.setListenerPosition(1, 9, 11);
    expect(engine.getListenerPosition()).toEqual({ x: 1, y: 9, z: 11 });
    expect(mockCtx.listener.positionX.value).toBe(1);

    const sfxList: ImpactSfxName[] = [
      'plush_thud',
      'heavy_slap',
      'toy_hammer',
      'frying_pan_clang',
      'freeze_ray',
      'taser_zap',
      'bomb_boom',
      'bubble_pop',
      'water_splash',
      'grab_latch',
      'ko_ding',
      'crowd_cheer',
    ];
    sfxList.forEach((sfx, idx) => {
      engine.playImpactSfx(sfx, { x: idx - 5, y: 0.5, z: 2 });
    });
    expect(mockCtx.createdPanners.length).toBe(sfxList.length);
    expect(mockCtx.createdPanners[0].positionX.value).toBe(-5);

    for (const sid of speciesIds) {
      engine.playSpeciesVocal(sid, 'happy', { x: 0, y: 1, z: 0 });
    }
    expect(mockCtx.createdPanners.length).toBe(sfxList.length + speciesIds.length);

    // BGM scheduling + final-30s tempo speedup
    engine.startBgm('brawl');
    expect(engine.activeBgmMode).toBe('brawl');
    await vi.advanceTimersByTimeAsync(200);
    engine.stopBgm();
    expect(engine.activeBgmMode).toBeNull();

    engine.dispose();
  });

  it('guards SSR environment gracefully when window/document are undefined', async () => {
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('document', undefined);
    await expect(ensureAudioContextRunning(100)).rejects.toThrow('Web Audio API not supported');
    expect(getPendingResumeCount()).toBe(0);
  });
});
