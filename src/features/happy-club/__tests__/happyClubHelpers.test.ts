import { describe, expect, it } from 'vitest';
import { phaseLabel, tileColor, tileLabel } from '../components/ColorRushArena';
import {
  HC_CR_GRID_COLS,
  HC_CR_GRID_ROWS,
  HC_GAME_ID,
  HC_GAME_TYPE_COLOR_RUSH,
  HC_MAX_PLAYERS,
  HC_MIN_PLAYERS,
  HC_PROTOCOL,
  HC_RECONNECT_GRACE_S,
} from '../types';

describe('happy-club constants and helpers', () => {
  it('exposes protocol/game constants', () => {
    expect(HC_PROTOCOL).toBe('happy-club.v1');
    expect(HC_GAME_ID).toBe('happy-club');
    expect(HC_GAME_TYPE_COLOR_RUSH).toBe('color-rush');
    expect(HC_MIN_PLAYERS).toBe(2);
    expect(HC_MAX_PLAYERS).toBe(10);
    expect(HC_RECONNECT_GRACE_S).toBe(30);
    expect(HC_CR_GRID_COLS).toBe(12);
    expect(HC_CR_GRID_ROWS).toBe(8);
  });

  it('maps tile labels for color-blind-safe distinction', () => {
    expect(tileLabel('red')).toBe('R');
    expect(tileLabel('blue')).toBe('B');
    expect(tileLabel('green')).toBe('G');
    expect(tileLabel('yellow')).toBe('Y');
    expect(tileLabel('purple')).toBe('P');
    expect(tileLabel('orange')).toBe('O');
    expect(tileLabel('unknown')).toBe('U');
    expect(tileLabel(null)).toBe('');
  });

  it('resolves tile colors with Gummy Tile Palette', () => {
    expect(tileColor('red', false)).toBe('#FF6B6B');
    expect(tileColor('blue', true)).toBe('#4DABF7');
    expect(tileColor('green', false)).toBe('#51CF66');
    expect(tileColor('yellow', true)).toBe('#FFD43B');
    expect(tileColor('purple', false)).toBe('#B197FC');
    expect(tileColor('orange', true)).toBe('#FF922B');
    expect(tileColor(null, true)).toBe('#94a3b8');
    expect(tileColor('mystery', false)).toBe('#94a3b8');
  });

  it('formats phase labels in English and Vietnamese', () => {
    expect(phaseLabel('WAITING', false)).toBe('Waiting');
    expect(phaseLabel('COUNTDOWN', true)).toContain('Đếm');
    expect(phaseLabel('SCRAMBLE', false)).toBe('Scramble!');
    expect(phaseLabel('FINISHED', false)).toBe('Finished');
    expect(phaseLabel('CANCELLED', true)).toContain('hủy');
    expect(phaseLabel('UNKNOWN_STATE', false)).toBe('UNKNOWN_STATE');
    expect(phaseLabel(undefined, true)).toBe('-');
  });
});