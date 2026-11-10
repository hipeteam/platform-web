import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import Phaser from 'phaser';

import { HudVfxCueScene } from './HudVfxCueScene';
import { hudVfxEventBus } from './hud-vfx-event-bus';

interface HudVfxCueCanvasProps {
  onStatusChange: (status: 'loading' | 'ready' | 'error') => void;
}

export function HudVfxCueCanvas({ onStatusChange }: HudVfxCueCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => hudVfxEventBus.subscribe((event) => {
    if (event.type === 'status') onStatusChange(event.status);
  }), [onStatusChange]);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return undefined;

    hudVfxEventBus.publish({ type: 'status', status: 'loading' });
    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent,
      width: 768,
      height: 288,
      backgroundColor: '#151a22',
      scene: [HudVfxCueScene],
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      render: {
        antialias: false,
        pixelArt: true,
        roundPixels: true,
      },
    });

    return () => {
      game.destroy(true);
      hudVfxEventBus.publish({ type: 'status', status: 'loading' });
    };
  }, []);

  return (
    <Box
      ref={containerRef}
      role="img"
      aria-label="Pixel effect cue study; manually triggered effects only, with no match events or gameplay outcomes"
      aria-describedby="hud-vfx-study-description"
      sx={{
        width: '100%',
        aspectRatio: '8 / 3',
        overflow: 'hidden',
        borderRadius: 1,
        bgcolor: '#151a22',
        '& canvas': {
          display: 'block',
          width: '100% !important',
          height: '100% !important',
          imageRendering: 'pixelated',
        },
      }}
    />
  );
}
