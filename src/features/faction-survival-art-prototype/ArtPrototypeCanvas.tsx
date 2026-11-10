import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import Phaser from 'phaser';

import { ArtPrototypeScene } from './ArtPrototypeScene';
import { artPreviewEventBus } from './art-prototype-event-bus';

export function ArtPrototypeCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    artPreviewEventBus.publish({ type: 'status', status: 'loading' });
    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent,
      width: 768,
      height: 432,
      backgroundColor: '#151813',
      scene: [ArtPrototypeScene],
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
      artPreviewEventBus.publish({ type: 'status', status: 'loading' });
    };
  }, []);

  return (
    <Box
      ref={containerRef}
      role="img"
      aria-label="Animated pixel-art art study with human baseline, class and creature placeholders, castle and terrain blockout, biome samples, mock HUD, and a separate VFX lane"
      aria-describedby="art-prototype-canvas-description"
      data-testid="faction-survival-art-canvas"
      sx={{
        width: '100%',
        aspectRatio: '16 / 9',
        overflow: 'hidden',
        borderRadius: 2,
        bgcolor: '#151813',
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
