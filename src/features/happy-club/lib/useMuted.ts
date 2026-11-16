import { useCallback, useEffect, useState } from 'react';
import { sound, SOUND_MUTE_EVENT } from './sound';

interface MutedControls {
  muted: boolean;
  toggle: () => void;
  setMuted: (muted: boolean) => void;
}

/** Reactive view of the shared sound mute state. */
export function useMuted(): MutedControls {
  const [muted, setMutedState] = useState<boolean>(sound.muted);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      setMutedState(typeof detail === 'boolean' ? detail : sound.muted);
    };
    window.addEventListener(SOUND_MUTE_EVENT, handler);
    return () => window.removeEventListener(SOUND_MUTE_EVENT, handler);
  }, []);

  const setMuted = useCallback((next: boolean) => {
    sound.setMuted(next);
    setMutedState(next);
  }, []);

  const toggle = useCallback(() => {
    sound.toggle();
    setMutedState(sound.muted);
  }, []);

  return { muted, toggle, setMuted };
}