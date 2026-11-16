export interface AudioContextState {
  initialized: boolean;
  suspended: boolean;
  sampleRate: number;
  baseLatency: number;
  outputLatency: number;
}

let audioContext: AudioContext | null = null;
let initializationPromise: Promise<AudioContext> | null = null;
let unlockHandlersAttached = false;
let pendingResumes: Array<() => void> = [];

export function getAudioContext(): AudioContext | null {
  return audioContext;
}

export function isAudioContextInitialized(): boolean {
  return audioContext !== null && audioContext.state !== 'closed';
}

export function getAudioContextState(): AudioContextState {
  if (!audioContext) {
    return {
      initialized: false,
      suspended: true,
      sampleRate: 0,
      baseLatency: 0,
      outputLatency: 0,
    };
  }
  return {
    initialized: true,
    suspended: audioContext.state === 'suspended',
    sampleRate: audioContext.sampleRate,
    baseLatency: audioContext.baseLatency,
    outputLatency: audioContext.outputLatency,
  };
}

async function initAudioContext(): Promise<AudioContext> {
  if (audioContext && audioContext.state !== 'closed') {
    return audioContext;
  }

  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) {
    throw new Error('Web Audio API not supported');
  }

  audioContext = new AudioContextClass({
    latencyHint: 'interactive',
    sampleRate: 44100,
  });

  audioContext.addEventListener('statechange', () => {
    if (audioContext?.state === 'running') {
      pendingResumes.forEach(cb => cb());
      pendingResumes = [];
    }
  });

  return audioContext;
}

export async function initializeAudioContext(): Promise<AudioContext> {
  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = initAudioContext();
  return initializationPromise;
}

function attachUnlockHandlers(): void {
  if (unlockHandlersAttached) return;
  unlockHandlersAttached = true;

  const unlock = async () => {
    if (audioContext && audioContext.state === 'suspended') {
      try {
        await audioContext.resume();
      } catch (e) {
        console.warn('Failed to resume audio context:', e);
      }
    }
    document.removeEventListener('pointerdown', unlock);
    document.removeEventListener('keydown', unlock);
    document.removeEventListener('touchstart', unlock);
  };

  document.addEventListener('pointerdown', unlock, { once: true, passive: true });
  document.addEventListener('keydown', unlock, { once: true, passive: true });
  document.addEventListener('touchstart', unlock, { once: true, passive: true });
}

export async function ensureAudioContextRunning(): Promise<AudioContext> {
  const ctx = await initializeAudioContext();
  attachUnlockHandlers();

  if (ctx.state === 'suspended') {
    return new Promise((resolve, reject) => {
      pendingResumes.push(() => resolve(ctx));
      setTimeout(() => {
        const idx = pendingResumes.indexOf(() => resolve(ctx));
        if (idx !== -1) {
          pendingResumes.splice(idx, 1);
          reject(new Error('Audio context resume timeout'));
        }
      }, 5000);
    });
  }

  return ctx;
}

export async function suspendAudioContext(): Promise<void> {
  if (audioContext && audioContext.state === 'running') {
    await audioContext.suspend();
  }
}

export async function closeAudioContext(): Promise<void> {
  if (audioContext) {
    await audioContext.close();
    audioContext = null;
    initializationPromise = null;
  }
}

export function createGainNode(gain = 1): GainNode | null {
  if (!audioContext) return null;
  const gainNode = audioContext.createGain();
  gainNode.gain.value = gain;
  return gainNode;
}

export function createPannerNode(): PannerNode | null {
  if (!audioContext) return null;
  return audioContext.createPanner();
}

export function createAnalyserNode(fftSize = 2048): AnalyserNode | null {
  if (!audioContext) return null;
  const analyser = audioContext.createAnalyser();
  analyser.fftSize = fftSize;
  analyser.smoothingTimeConstant = 0.8;
  return analyser;
}

export function getCurrentTime(): number {
  return audioContext?.currentTime ?? 0;
}

export function decodeAudioData(arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
  if (!audioContext) {
    return Promise.reject(new Error('Audio context not initialized'));
  }
  return audioContext.decodeAudioData(arrayBuffer);
}