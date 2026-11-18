import React from 'react';
import { BonkimalsStage } from './BonkimalsStage';
import {
  mapPhysicsStateToLiveFrame,
  type BonkimalsDiorama3DProps,
  type DioramaMode,
  type LiveRenderBomb,
  type LiveRenderFrame,
  type LiveRenderGhost,
  type LiveRenderPlayer,
} from './dioramaTypes';

export {
  mapPhysicsStateToLiveFrame,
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
