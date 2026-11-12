import React from 'react';
import { resolveEffectivePresentation } from '../services/creaturePresentationResolver';
import { MythicBeastVisual, type MythicBeastVisualProps } from './MythicBeastVisual';
import { BeastThumbnail } from './BeastThumbnail';

export interface CreaturePresentationProps extends Partial<MythicBeastVisualProps> {
  speciesId: string;
  size?: number;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Universal creature presentation component.
 * Dispatches to MythicBeastVisual (3D) or BeastThumbnail (2D/2.5D)
 * based on resolveEffectivePresentation(speciesId).
 */
export const CreaturePresentation: React.FC<CreaturePresentationProps> = ({
  speciesId,
  size = 64,
  element,
  rarity,
  stage,
  level,
  isShiny,
  variant,
  alt,
  fill = false,
  className,
  style,
  ...rest
}) => {
  const effective = resolveEffectivePresentation(speciesId);

  if (effective === '3d') {
    return (
      <MythicBeastVisual
        speciesId={speciesId}
        element={element}
        rarity={rarity}
        stage={stage}
        level={level}
        isShiny={isShiny}
        variant={variant}
        size={size}
        fill={fill}
        {...rest}
      />
    );
  }

  return (
    <BeastThumbnail
      speciesId={speciesId}
      element={element}
      size={size}
      alt={alt}
      className={className}
      style={style}
    />
  );
};
