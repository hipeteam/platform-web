import { useEffect, useRef } from 'react';
import Phaser from 'phaser';

import {
  MAP_DESIGN_HEIGHT,
  MAP_DESIGN_WIDTH,
  type MapVariantId,
  createMapBlockout,
} from './map-blockout';
import { MapBlockoutScene } from './MapBlockoutScene';

interface MapBlockoutCanvasProps {
  seed: number;
  variant: MapVariantId;
}

export function MapBlockoutCanvas({ seed, variant }: MapBlockoutCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return undefined;

    const model = createMapBlockout(seed, variant);
    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      width: MAP_DESIGN_WIDTH,
      height: MAP_DESIGN_HEIGHT,
      parent: containerRef.current,
      backgroundColor: '#202c36',
      scene: [new MapBlockoutScene(model)],
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      render: {
        antialias: false,
        pixelArt: true,
      },
    });

    return () => game.destroy(true);
  }, [seed, variant]);

  return (
    <div
      role="region"
      aria-label="Scrollable map blockout preview"
      tabIndex={0}
      style={{
        width: '100%',
        overflowX: 'auto',
        overflowY: 'hidden',
        borderRadius: 8,
        outlineOffset: 3,
      }}
    >
      <div
        ref={containerRef}
        role="img"
        aria-label={`Static faction survival map blockout, seed ${seed}, ${variant.replace(/_/g, ' ').toLowerCase()}. Shows mirrored castles, a central valley, two upper Graveyards, ramps, and lower ground terrain.`}
        aria-describedby="faction-survival-map-description"
        style={{
          width: '100%',
          minWidth: 768,
          aspectRatio: `${MAP_DESIGN_WIDTH} / ${MAP_DESIGN_HEIGHT}`,
          overflow: 'hidden',
          border: '1px solid #53606b',
          borderRadius: 8,
          background: '#202c36',
        }}
      />
    </div>
  );
}
