export type HealthSubMode = 'eye' | 'breathing' | 'stretch' | 'posture';
export type BreathPhase = 'inhale' | 'hold' | 'exhale';

export interface StretchRoutine {
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  icon: string;
  target: string;
}

export interface BreathTransition {
  phase: BreathPhase;
  seconds: number;
  cycleCompleted: boolean;
  bellFrequency: number;
}

export const STRETCHES: readonly StretchRoutine[] = [
  {
    titleVi: '1. Nghiêng Cổ Nhẹ Nhàng',
    titleEn: '1. Gentle Neck Side Tilt',
    descVi: 'Nghiêng đầu sang phải 10s rồi sang trái 10s. Giải tỏa áp lực cơ thang sau gáy.',
    descEn: 'Tilt head slowly right for 10s, then left. Relieves trapezoid muscle tension.',
    icon: '🧘',
    target: 'Cổ & Vai (Neck & Traps)',
  },
  {
    titleVi: '2. Xoay Tròn Bả Vai',
    titleEn: '2. Shoulder Blade Circles',
    descVi: 'Xoay tròn hai vai về phía sau 5 vòng thật chậm rãi, mở rộng lồng ngực.',
    descEn: 'Roll both shoulders backwards in 5 slow circles, expanding your chest.',
    icon: '🔄',
    target: 'Bả vai & Khớp ngực (Shoulders & Chest)',
  },
  {
    titleVi: '3. Giãn Cổ Tay Dân Gõ Phím',
    titleEn: '3. Typing Wrist Extension',
    descVi: 'Duỗi thẳng cánh tay, dùng tay còn lại kéo nhẹ các ngón tay về sau trong 15s để chống hội chứng ống cổ tay.',
    descEn: 'Extend arm forward, gently pull fingers backward for 15s to prevent carpal tunnel syndrome.',
    icon: '🖐️',
    target: 'Cổ tay & Ngón tay (Wrists & Forearms)',
  },
  {
    titleVi: '4. Vặn Mình Khử Mỏi Thắt Lưng',
    titleEn: '4. Seated Torso Twist',
    descVi: 'Ngồi thẳng lưng trên ghế, xoay thân trên sang phải bám vào thành ghế 10s rồi đổi bên.',
    descEn: 'Sit tall, gently twist torso right holding chair back for 10s, then repeat left.',
    icon: '🪑',
    target: 'Thắt lưng & Cột sống (Lower Back & Spine)',
  },
  {
    titleVi: '5. Nhón Gót Chân Chống Máu Đông',
    titleEn: '5. Seated Calf Raises',
    descVi: 'Nhấc cao gót chân giữ 3 giây rồi hạ xuống. Lặp lại 15 lần để kích thích tuần hoàn tĩnh mạch chân.',
    descEn: 'Lift heels high, hold 3s and lower. Repeat 15 times to stimulate leg blood flow.',
    icon: '🦶',
    target: 'Bắp chân & Tĩnh mạch (Calves & Veins)',
  },
];

export function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeProgressPercent(remaining: number, total: number): number {
  if (total <= 0) return 0;
  const elapsed = total - remaining;
  const raw = (elapsed / total) * 100;
  return Math.min(100, Math.max(0, Math.round(raw)));
}

export function nextBreathTransition(phase: BreathPhase): BreathTransition {
  if (phase === 'inhale') {
    return { phase: 'hold', seconds: 7, cycleCompleted: false, bellFrequency: 432 };
  }
  if (phase === 'hold') {
    return { phase: 'exhale', seconds: 8, cycleCompleted: false, bellFrequency: 396 };
  }
  return { phase: 'inhale', seconds: 4, cycleCompleted: true, bellFrequency: 528 };
}

/**
 * Plays a gentle sine-wave bell chime and returns a cleanup function
 * that cancels the auto-close timer and closes the AudioContext immediately on unmount.
 */
export function playGentleBell(frequency: number = 528): () => void {
  if (typeof window === 'undefined') return () => undefined;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return () => undefined;

    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(frequency * 1.5, ctx.currentTime + 0.5);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.25);

    const closeCtx = () => {
      try {
        if (ctx.state !== 'closed') {
          void ctx.close();
        }
      } catch {
        // ignore
      }
    };

    const timerId = window.setTimeout(closeCtx, 1350);
    return () => {
      window.clearTimeout(timerId);
      closeCtx();
    };
  } catch {
    return () => undefined;
  }
}
