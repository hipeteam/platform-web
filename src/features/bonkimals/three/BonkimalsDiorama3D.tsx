import React from 'react';
import { BonkimalsStage } from './BonkimalsStage';
import {
  type BonkimalsDiorama3DProps,
  type DioramaMode,
  type LiveRenderBomb,
  type LiveRenderFrame,
  type LiveRenderGhost,
  type LiveRenderPlayer,
} from './dioramaTypes';

export {
  type BonkimalsDiorama3DProps,
  type DioramaMode,
  type LiveRenderBomb,
  type LiveRenderFrame,
  type LiveRenderGhost,
  type LiveRenderPlayer,
};

export function BonkimalsDiorama3D(props: BonkimalsDiorama3DProps): React.JSX.Element {
  return <BonkimalsStage {...props} />;
}
