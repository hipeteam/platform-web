export interface NameplateLayoutCandidate {
  playerId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  priority: number;
  distance: number;
  horizontalOffset?: number;
}

const BASE_NAMEPLATE_OFFSET = 88;
const NAMEPLATE_GAP = 6;
const NAMEPLATE_LANE_STEP = 32;

export function calculateNameplateOffsets(
  candidates: readonly NameplateLayoutCandidate[]
): Map<string, number> {
  const placed: Array<{
    left: number;
    right: number;
    top: number;
    bottom: number;
  }> = [];
  const offsets = new Map<string, number>();
  const ordered = [...candidates].sort((left, right) =>
    left.priority - right.priority
    || left.distance - right.distance
    || left.playerId.localeCompare(right.playerId)
  );

  for (const candidate of ordered) {
    const width = Math.max(0, candidate.width);
    const height = Math.max(0, candidate.height);
    const centerX = candidate.x + (candidate.horizontalOffset ?? 0);
    const left = centerX - width / 2;
    const right = centerX + width / 2;
    let offset = 0;

    while (true) {
      const bottom = candidate.y - BASE_NAMEPLATE_OFFSET - offset;
      const top = bottom - height;
      const overlaps = placed.some((bounds) =>
        left < bounds.right + NAMEPLATE_GAP
        && right + NAMEPLATE_GAP > bounds.left
        && top < bounds.bottom + NAMEPLATE_GAP
        && bottom + NAMEPLATE_GAP > bounds.top
      );
      if (!overlaps) break;
      offset += NAMEPLATE_LANE_STEP;
    }

    offsets.set(candidate.playerId, offset);
    const bottom = candidate.y - BASE_NAMEPLATE_OFFSET - offset;
    placed.push({ left, right, top: bottom - height, bottom });
  }

  return offsets;
}
