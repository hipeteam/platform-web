export {
  closeAudioContext,
  createAnalyserNode,
  createGainNode,
  createPannerNode,
  decodeAudioData,
  ensureAudioContextRunning,
  getAudioContext,
  getAudioContextState,
  getCurrentTime,
  getPendingResumeCount,
  initializeAudioContext,
  isAudioContextInitialized,
  suspendAudioContext,
  type AudioContextState,
} from './AudioContextManager';

export {
  SpatialAudioEngine,
  spatialAudio,
  type SpatialVec3,
} from './SpatialAudioEngine';

export {
  BGM_BASE_BPM,
  FINAL_30S_TEMPO_MULTIPLIER,
  IMPACT_SFX_NAMES,
  SPECIES_VOCAL_PROFILES,
  resolveSpeciesVocalProfile,
  type BgmMode,
  type ImpactSfxName,
  type SpeciesId,
  type SpeciesVocalProfile,
  type SpeciesVocalReaction,
} from './audioSynthPresets';
