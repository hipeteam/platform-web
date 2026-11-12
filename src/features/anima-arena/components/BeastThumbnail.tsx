import React, { useState } from 'react';
import { Box, Typography } from '@mui/material';
import type { BeastElement } from '../types/beast.types';
import { ELEMENT_CONFIG } from '../services/beastCatalog';

export function resolveBeastThumbnailUrl(speciesId: string): string {
  return `/assets/beast-thumbnails/${speciesId}.png`;
}

export interface BeastThumbnailProps {
  speciesId: string;
  size?: number;
  alt?: string;
  element?: BeastElement;
  className?: string;
  style?: React.CSSProperties;
}

export const BeastThumbnail: React.FC<BeastThumbnailProps> = ({
  speciesId,
  size = 40,
  alt,
  element,
  className,
  style,
}) => {
  const [hasError, setHasError] = useState(false);
  const elemCfg = element ? ELEMENT_CONFIG[element] : undefined;

  if (hasError) {
    return (
      <Box
        role="img"
        aria-label={alt || speciesId}
        className={className}
        sx={{
          width: size,
          height: size,
          borderRadius: 1,
          bgcolor: elemCfg ? `${elemCfg.color}22` : 'rgba(255,255,255,0.06)',
          border: `1px solid ${elemCfg ? `${elemCfg.color}55` : 'rgba(255,255,255,0.12)'}`,
          display: 'grid',
          placeItems: 'center',
          userSelect: 'none',
          ...style,
        }}
      >
        <Typography sx={{ fontSize: Math.max(10, Math.floor(size * 0.45)), lineHeight: 1 }}>
          {elemCfg?.icon || '🐾'}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={resolveBeastThumbnailUrl(speciesId)}
      alt={alt || speciesId}
      onError={() => setHasError(true)}
      loading="lazy"
      className={className}
      sx={{
        width: size,
        height: size,
        objectFit: 'contain',
        display: 'block',
        pointerEvents: 'none',
        userSelect: 'none',
        flexShrink: 0,
        ...style,
      }}
    />
  );
};
