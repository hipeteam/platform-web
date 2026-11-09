import { describe, expect, it } from 'vitest';
import { computeSensitiveGazeRatio } from './AuthInteractiveMascot';

function createMockInput(value: string, selectionStart = value.length, clientWidth = 260) {
  return {
    value,
    selectionStart,
    clientWidth,
  } as unknown as HTMLInputElement;
}

describe('computeSensitiveGazeRatio', () => {
  it('returns 0 when input is empty or caret is at position 0', () => {
    const emptyInput = createMockInput('');
    expect(computeSensitiveGazeRatio(emptyInput, 0)).toBe(0);

    const nonEmptyAtStart = createMockInput('hello', 0);
    expect(computeSensitiveGazeRatio(nonEmptyAtStart, 0)).toBe(0);
  });

  it('produces a strong, noticeable gaze shift even for 1 to 3 short characters', () => {
    const oneChar = computeSensitiveGazeRatio(createMockInput('a', 1));
    const twoChars = computeSensitiveGazeRatio(createMockInput('ab', 2));
    const threeChars = computeSensitiveGazeRatio(createMockInput('abc', 3));

    // Ký tự đầu tiên đã phải dịch chuyển > 12% hành trình thay vì ~4% như tuyến tính cũ
    expect(oneChar).toBeGreaterThan(0.12);
    expect(twoChars).toBeGreaterThan(oneChar + 0.08);
    expect(threeChars).toBeGreaterThan(twoChars + 0.07);
  });

  it('monotonically increases and clamps at 1 for long strings', () => {
    const shortRatio = computeSensitiveGazeRatio(createMockInput('dev', 3));
    const midRatio = computeSensitiveGazeRatio(createMockInput('dev_user', 8));
    const longRatio = computeSensitiveGazeRatio(createMockInput('developer_long_email@example.com', 32));

    expect(midRatio).toBeGreaterThan(shortRatio);
    expect(longRatio).toBeGreaterThanOrEqual(midRatio);
    expect(longRatio).toBeLessThanOrEqual(1);
  });
});
