import { describe, expect, it } from "vitest";
import {
  SNAKE_HEAD_RADIUS,
  bodySegmentRadius,
  detectSnakeHit,
  distSqPointToSegment,
  headHitsBody,
  headsOverlap,
  isHeadNearBodyAabb,
  resolveHeadOnDeath,
  checkWallCollision,
  getWallProximity,
  calculateTurnSpeed,
  calculateBotDifficulty,
  clampViewportToWorld,
} from "./slitherCollision";

describe("Slither snake-vs-snake collision", () => {
  it("registers a hit when the drawn head overlaps a body segment", () => {
    const body = { x: 100, y: 100 };
    const head = {
      x: body.x + SNAKE_HEAD_RADIUS + bodySegmentRadius(4, 20) - 2,
      y: body.y,
    };
    expect(headHitsBody(head, head, [{ x: 80, y: 100 }, { x: 90, y: 100 }, body])).toBe(true);
  });

  it("does not treat a far-away head as a body hit", () => {
    expect(
      headHitsBody({ x: 400, y: 400 }, { x: 390, y: 400 }, [
        { x: 100, y: 100 },
        { x: 111, y: 100 },
        { x: 122, y: 100 },
      ])
    ).toBe(false);
  });

  it("catches boost tunneling through a thin body in one frame", () => {
    const body = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 100, y: 100 }];
    const prev = { x: 70, y: 100 };
    const next = { x: 130, y: 100 };
    expect(headHitsBody(next, prev, body)).toBe(true);
  });

  it("includes every body segment in the AABB so a curved bulge cannot be skipped", () => {
    const segments = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 30, y: 80 },
      { x: 40, y: 0 },
    ];
    expect(isHeadNearBodyAabb(30, 80, 30, 80, segments)).toBe(true);
  });

  it("kills on head-to-body even when the attacker is a remote snake", () => {
    const localBody = {
      x: 200,
      y: 200,
      score: 100,
      segments: [
        { x: 200, y: 200 },
        { x: 211, y: 200 },
        { x: 222, y: 200 },
        { x: 233, y: 200 },
        { x: 244, y: 200 },
      ],
    };
    const remoteHead = {
      x: 244,
      y: 200,
      prevX: 240,
      prevY: 200,
      score: 80,
      isRemote: true,
      segments: [{ x: 244, y: 200 }],
    };
    expect(detectSnakeHit(remoteHead, localBody)).toBe("body");
  });

  it("resolves similar-size head-on crashes as mutual deaths", () => {
    expect(headsOverlap({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(true);
    expect(resolveHeadOnDeath(100, 100)).toEqual({ attackerDies: true, defenderDies: true });
    expect(resolveHeadOnDeath(50, 200)).toEqual({ attackerDies: true, defenderDies: false });
    expect(resolveHeadOnDeath(200, 50)).toEqual({ attackerDies: false, defenderDies: true });
  });

  it("computes closest distance to a segment", () => {
    expect(distSqPointToSegment(5, 10, 0, 0, 10, 0)).toBeCloseTo(100, 5);
  });

  it('detects boundary wall collisions correctly', () => {
    const worldSize = 3000;
    expect(checkWallCollision({ x: 10, y: 1500 }, worldSize)).toBe(true);
    expect(checkWallCollision({ x: 2990, y: 1500 }, worldSize)).toBe(true);
    expect(checkWallCollision({ x: 1500, y: 5 }, worldSize)).toBe(true);
    expect(checkWallCollision({ x: 1500, y: 2995 }, worldSize)).toBe(true);
    expect(checkWallCollision({ x: 1500, y: 1500 }, worldSize)).toBe(false);
  });

  it('still dies if the head sits on the kill margin after a 20px inner clamp', () => {
    const worldSize = 3000;
    const clamped = { x: 20, y: 1500 };
    expect(checkWallCollision(clamped, worldSize, 14)).toBe(false);
    expect(checkWallCollision({ x: 14, y: 1500 }, worldSize, 14)).toBe(true);
  });

  it('calculates wall proximity warning intensity properly', () => {
    const worldSize = 3000;
    const proxFar = getWallProximity({ x: 1500, y: 1500 }, worldSize);
    expect(proxFar.isNear).toBe(false);
    expect(proxFar.dangerIntensity).toBe(0);

    const proxNear = getWallProximity({ x: 90, y: 1500 }, worldSize, 180);
    expect(proxNear.isNear).toBe(true);
    expect(proxNear.minDistance).toBe(90);
    expect(proxNear.dangerIntensity).toBeCloseTo(0.5, 2);
  });

  it('keeps the viewport camera inside the arena bounds', () => {
    expect(clampViewportToWorld(100, 100, 3000, 1000, 1000, 1)).toEqual({ x: 500, y: 500 });
    expect(clampViewportToWorld(2600, 2600, 3000, 1000, 1000, 1)).toEqual({ x: 2500, y: 2500 });
    expect(clampViewportToWorld(1500, 1500, 3000, 5000, 5000, 1)).toEqual({ x: 1500, y: 1500 });
  });

  it('scales turn inertia progressively with snake segment length', () => {
    const starterSpeed = calculateTurnSpeed(16);
    const midSpeed = calculateTurnSpeed(70);
    const titanSpeed = calculateTurnSpeed(160);

    expect(starterSpeed).toBe(6.4);
    expect(midSpeed).toBeLessThan(starterSpeed);
    expect(titanSpeed).toBe(3.6);
  });

  it('scales bot difficulty phases over survival time', () => {
    const early = calculateBotDifficulty(20);
    expect(early.phaseName).toContain('Khởi Động');
    expect(early.aggressiveRatio).toBe(0.25);

    const mid = calculateBotDifficulty(80);
    expect(mid.phaseName).toContain('Thợ Săn');
    expect(mid.aggressiveRatio).toBe(0.65);

    const late = calculateBotDifficulty(150);
    expect(late.phaseName).toContain('Apex Predators');
    expect(late.aggressiveRatio).toBe(0.9);
  });
});
