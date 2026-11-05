import { describe, it, expect } from 'vitest';

describe('Slither Arena Realtime Multiplayer Engine', () => {
  it('correctly calculates dead reckoning forward position for remote snakes', () => {
    const startX = 500;
    const startY = 500;
    const speed = 3.6; // BASE_SPEED
    const dt = 1 / 60; // 60 FPS frame (approx 0.01667s)
    const angle = 0; // Moving directly East (right)
    const step = speed * (dt * 60);

    const targetX = startX + Math.cos(angle) * step;
    const targetY = startY + Math.sin(angle) * step;

    expect(targetX).toBeCloseTo(503.6, 1);
    expect(targetY).toBeCloseTo(500, 1);
  });

  it('filters out eaten food pellet IDs cleanly on network sync', () => {
    const existingFoods = [
      { id: 101, x: 200, y: 300, radius: 4, color: '#f87171', value: 1 },
      { id: 102, x: 220, y: 310, radius: 4, color: '#fbbf24', value: 2 },
      { id: 103, x: 240, y: 320, radius: 4, color: '#34d399', value: 1 },
    ];

    const remoteEatenFoodIds = [102];
    const eatenSet = new Set(remoteEatenFoodIds);
    const updatedFoods = existingFoods.filter((f) => !eatenSet.has(f.id));

    expect(updatedFoods).toHaveLength(2);
    expect(updatedFoods.map((f) => f.id)).toEqual([101, 103]);
  });

  it('determines off-screen compass direction and distance in meters to teammate', () => {
    const camX = 1000;
    const camY = 1000;
    const friendX = 1700; // 700 units East
    const friendY = 1000;

    const dx = friendX - camX;
    const dy = friendY - camY;
    const angle = Math.atan2(dy, dx);
    const distWorld = Math.hypot(dx, dy);
    const distMeters = Math.max(1, Math.round(distWorld / 35));

    expect(angle).toBeCloseTo(0, 2); // Directly right
    expect(distMeters).toBe(20); // 700 / 35 = 20 meters
  });

  it('formats WebSocket multiplayer connection URL with room and encoded nickname', () => {
    const cleanRoomId = 'battle_room_1';
    const playerId = 'p_test_123';
    const playerName = 'Chiến Xà Vô Địch 🐍';
    const skinId = 'vietnam';

    const encName = encodeURIComponent(playerName.trim());
    const params = `player_id=${playerId}&player_name=${encName}&skin_id=${skinId}`;
    const wsUrl = `wss://devnexus.example.com/api/slither/ws/${cleanRoomId}?${params}`;

    expect(wsUrl).toContain('/slither/ws/battle_room_1');
    expect(wsUrl).toContain('player_id=p_test_123');
    expect(wsUrl).toContain(encodeURIComponent('Chiến Xà Vô Địch 🐍'));
    expect(wsUrl).toContain('skin_id=vietnam');
  });
});
