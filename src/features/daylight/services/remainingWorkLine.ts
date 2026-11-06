import type { Language } from '../types/daylight.types';

export type RemainingWorkStatus = 'before' | 'working' | 'after';

export function formatRemainClock(lang: Language, remainingSeconds: number): string {
  const clamped = Math.max(0, remainingSeconds);
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  if (lang === 'vi') {
    if (hours > 0 && minutes > 0) return `${hours} giờ ${minutes} phút`;
    if (hours > 0) return `${hours} giờ`;
    return `${minutes} phút`;
  }
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

/** Compact, playful remaining-time copy for the workday bar. Time stays in the line. */
export function remainingWorkLine(
  lang: Language,
  status: RemainingWorkStatus,
  remainingSeconds: number,
): string {
  const clock = formatRemainClock(lang, remainingSeconds);
  const remainingMinutes = Math.floor(Math.max(0, remainingSeconds) / 60);

  if (status === 'after') {
    return lang === 'vi' ? 'Tan làm rồi. Máy tắt, người về!' : 'Workday done. Laptop closed, human freed!';
  }
  if (status === 'before') {
    return lang === 'vi'
      ? `Còn ${clock} vào ca — cà phê đang khởi động.`
      : `${clock} until clock-in — coffee is warming up.`;
  }
  if (remainingMinutes >= 120) {
    return lang === 'vi'
      ? `Còn ${clock} nữa tan làm. Giữ nhịp, chiều còn dài.`
      : `${clock} until 18:00. Keep the pace — afternoon is still long.`;
  }
  if (remainingMinutes >= 60) {
    return lang === 'vi'
      ? `Còn ${clock} nữa tan làm. Não xếp balo rồi.`
      : `${clock} until 18:00. Brain is packing the bag.`;
  }
  if (remainingMinutes >= 20) {
    return lang === 'vi'
      ? `Còn ${clock} là tự do. Đừng ai giao task!`
      : `${clock} to freedom. Please, no new tasks!`;
  }
  return lang === 'vi'
    ? `Còn ${clock} — skill tốc biến sắp nổ.`
    : `${clock} left — teleport home is charging.`;
}
