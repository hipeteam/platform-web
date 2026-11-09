import React, { useEffect, useRef } from 'react';
import { Box, Tooltip, useTheme } from '@mui/material';

export type MascotType = 'cat' | 'shiba' | 'panda';

export interface AuthInteractiveMascotProps {
  /** Loại thú: 'cat' (Mèo Mướp Vàng) | 'shiba' (Cún Shiba Nhật) | 'panda' (Gấu Trúc Bụ Bẫm) */
  mascotType?: MascotType;
  /** Loại trường đang focus ('text' | 'password' | null) */
  activeFieldType: 'text' | 'password' | null;
  /** Tỉ lệ vị trí con trỏ chữ (0..1) */
  gazeRatio: number;
  /** Độ dài văn bản đang nhập */
  activeTextLength: number;
  /** Có chứa ký tự đặc biệt (@, .) */
  hasSpecialChar: boolean;
  /** Người dùng đang bấm nút xem mật khẩu (nhìn trộm) */
  isPeeking: boolean;
  /** Xung nhịp gõ phím */
  typingPulseKey: number;
  /** Báo lỗi sai thông tin */
  hasError?: boolean;
  /** Callback click để đổi thú */
  onCycleMascot?: () => void;
}

let sharedMeasureCtx: CanvasRenderingContext2D | null = null;

export function computeSensitiveGazeRatio(
  input: HTMLInputElement | HTMLTextAreaElement,
  caretPos?: number | null,
): number {
  const value = input.value || '';
  const pos = Math.max(0, Math.min(caretPos ?? input.selectionStart ?? value.length, value.length));
  if (pos === 0) return 0;

  let pixelWidth = pos * 8.5;
  if (typeof document !== 'undefined') {
    if (!sharedMeasureCtx) {
      const canvas = document.createElement('canvas');
      sharedMeasureCtx = canvas.getContext('2d');
    }
    if (sharedMeasureCtx && typeof window !== 'undefined') {
      const style = window.getComputedStyle(input);
      sharedMeasureCtx.font =
        style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily || 'sans-serif'}`;
      pixelWidth = sharedMeasureCtx.measureText(value.slice(0, pos)).width;
    }
  }

  const inputWidth = Math.max(140, (input.clientWidth || 240) - 28);
  const effectiveSpan = Math.min(inputWidth * 0.75, 170);
  const rawPixelRatio = Math.max(0, Math.min(pixelWidth / effectiveSpan, 1));

  // Tăng độ nhạy cao cho những ký tự đầu tiên
  const curvedPixelRatio = 1 - Math.pow(1 - rawPixelRatio, 2.25);
  const shortCharBoost = 1 - Math.pow(1 - Math.min(pos / 14, 1), 2.1);

  return Math.max(0, Math.min(curvedPixelRatio * 0.55 + shortCharBoost * 0.45, 1));
}

interface MascotPhysics {
  pupilX: number;
  pupilY: number;
  headX: number;
  headY: number;
  headRot: number;
  blinkScaleY: number;
  pawLY: number;
  pawLX: number;
  pawLRot: number;
  pawRY: number;
  pawRX: number;
  pawRRot: number;
  pulseNod: number;
  pulseSaccade: number;
}

export const AuthInteractiveMascot: React.FC<AuthInteractiveMascotProps> = ({
  mascotType = 'cat',
  activeFieldType,
  gazeRatio,
  activeTextLength: _activeTextLength,
  hasSpecialChar: _hasSpecialChar,
  isPeeking,
  typingPulseKey,
  hasError: _hasError = false,
  onCycleMascot,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const isTextActive = activeFieldType === 'text';
  const isPasswordCovering = activeFieldType === 'password';

  // Refs tới từng bộ phận chuyển động
  const headRef = useRef<SVGGElement>(null);
  const eyesRef = useRef<SVGGElement>(null);
  const leftPupilRef = useRef<SVGGElement>(null);
  const rightPupilRef = useRef<SVGGElement>(null);
  const pawLRef = useRef<SVGGElement>(null);
  const pawRRef = useRef<SVGGElement>(null);

  const targetRef = useRef<MascotPhysics>({
    pupilX: 0,
    pupilY: 0,
    headX: 0,
    headY: 0,
    headRot: 0,
    blinkScaleY: 1,
    pawLY: 0,
    pawLX: 0,
    pawLRot: 0,
    pawRY: 0,
    pawRX: 0,
    pawRRot: 0,
    pulseNod: 0,
    pulseSaccade: 0,
  });

  const currentRef = useRef<MascotPhysics>({ ...targetRef.current });
  const prevGazeRef = useRef(gazeRatio);

  // Xung gõ phím
  useEffect(() => {
    if (typingPulseKey === 0) return;
    const dir = gazeRatio >= prevGazeRef.current ? 1 : -1;
    prevGazeRef.current = gazeRatio;
    currentRef.current.pulseNod = 2.2;
    currentRef.current.pulseSaccade = dir * 1.6;
  }, [typingPulseKey, gazeRatio]);

  // Tính toán tọa độ che mắt chính xác từng pixel cho từng thú:
  const getCoverOffsets = (type: MascotType) => {
    switch (type) {
      case 'cat':
        // Mắt mèo tại cx=82.6, 117.4; cy=104.5. Paws gốc tại cx=72, 128; cy=174
        return {
          pawLX: 10.6,
          pawLY: -69.5,
          pawRX: -10.6,
          pawRY: -69.5,
          peekLY: -40.0,
          peekLX: -14.0,
        };
      case 'shiba':
        // Mắt cún tại cx=87, 113; cy=84
        return {
          pawLX: 15.0,
          pawLY: -90.0,
          pawRX: -15.0,
          pawRY: -90.0,
          peekLY: -56.0,
          peekLX: -14.0,
        };
      case 'panda':
      default:
        // Mắt gấu tại cx=82.6, 117.4; cy=96
        return {
          pawLX: 10.6,
          pawLY: -78.0,
          pawRX: -10.6,
          pawRY: -78.0,
          peekLY: -46.0,
          peekLX: -14.0,
        };
    }
  };

  // Cập nhật tọa độ đích
  useEffect(() => {
    const t = targetRef.current;

    if (isTextActive) {
      const clamped = Math.max(0, Math.min(gazeRatio, 1));
      // Con ngươi liếc từ trái sang phải
      t.pupilX = (clamped - 0.5) * 11;
      t.pupilY = 3.6;

      // Đầu hơi nghiêng và gật nhẹ xuống nhìn bàn phím
      t.headX = t.pupilX * 0.45;
      t.headY = 2.4;
      t.headRot = (clamped - 0.5) * 7.5;

      // Hai bàn tay gác nhẹ ngoan ngoãn trên bờ mép dưới
      t.pawLY = 0;
      t.pawLX = 0;
      t.pawLRot = 0;
      t.pawRY = 0;
      t.pawRX = 0;
      t.pawRRot = 0;
    } else if (isPasswordCovering) {
      const offsets = getCoverOffsets(mascotType);
      if (isPeeking) {
        // Nhìn trộm qua kẽ tay bên trái
        t.pupilX = -3.8;
        t.pupilY = 2.0;
        t.headX = -2.2;
        t.headY = 1.6;
        t.headRot = -3.5;

        // Tay phải che kín mắt phải theo đúng vị trí của con thú đó
        t.pawRY = offsets.pawRY;
        t.pawRX = offsets.pawRX;
        t.pawRRot = 6;

        // Tay trái hạ xuống nghiêng hé mở để mắt trái nhìn trộm
        t.pawLY = offsets.peekLY;
        t.pawLX = offsets.peekLX;
        t.pawLRot = -28;
      } else {
        // Che kín cả 2 mắt đúng chuẩn vị trí mắt của từng con thú
        t.pupilX = 0;
        t.pupilY = 2;
        t.headX = 0;
        t.headY = 2;
        t.headRot = 0;

        // Cả 2 tay đưa thẳng lên che kín 2 mắt
        t.pawLY = offsets.pawLY;
        t.pawLX = offsets.pawLX;
        t.pawLRot = -8;
        t.pawRY = offsets.pawRY;
        t.pawRX = offsets.pawRX;
        t.pawRRot = 8;
      }
    } else {
      // Idle
      t.pupilX = 0;
      t.pupilY = 0;
      t.headX = 0;
      t.headY = 0;
      t.headRot = 0;

      t.pawLY = 0;
      t.pawLX = 0;
      t.pawLRot = 0;
      t.pawRY = 0;
      t.pawRX = 0;
      t.pawRRot = 0;
    }
  }, [mascotType, isTextActive, isPasswordCovering, isPeeking, gazeRatio]);

  // Giữ nguyên tư thế che mắt khi người dùng click đổi qua lại giữa các thú
  const prevMascotTypeRef = useRef<MascotType>(mascotType);
  useEffect(() => {
    if (prevMascotTypeRef.current !== mascotType) {
      prevMascotTypeRef.current = mascotType;
      if (isPasswordCovering) {
        const offsets = getCoverOffsets(mascotType);
        if (isPeeking) {
          currentRef.current.pawRY = offsets.pawRY;
          currentRef.current.pawRX = offsets.pawRX;
          currentRef.current.pawLY = offsets.peekLY;
          currentRef.current.pawLX = offsets.peekLX;
        } else {
          currentRef.current.pawLY = offsets.pawLY;
          currentRef.current.pawLX = offsets.pawLX;
          currentRef.current.pawRY = offsets.pawRY;
          currentRef.current.pawRX = offsets.pawRX;
        }
      }
    }
  }, [mascotType, isPasswordCovering, isPeeking]);

  // Vòng lặp chớp mắt tự nhiên
  useEffect(() => {
    let t1: number;
    let t2: number;
    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 3200;
      t1 = window.setTimeout(() => {
        targetRef.current.blinkScaleY = 0.08;
        t2 = window.setTimeout(() => {
          targetRef.current.blinkScaleY = 1;
          scheduleBlink();
        }, 120);
      }, delay);
    };
    scheduleBlink();
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // Vòng lặp vật lý mượt mà (Lerp 60fps)
  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.667, 2.5);
      lastTime = now;

      const c = currentRef.current;
      const t = targetRef.current;

      const lerp = (cur: number, tgt: number, speed: number) => {
        const factor = 1 - Math.pow(1 - speed, dt);
        return cur + (tgt - cur) * factor;
      };

      c.pulseNod = lerp(c.pulseNod, 0, 0.25);
      c.pulseSaccade = lerp(c.pulseSaccade, 0, 0.28);

      // Con ngươi liếc nhanh
      c.pupilX = lerp(c.pupilX, t.pupilX + c.pulseSaccade, 0.35);
      c.pupilY = lerp(c.pupilY, t.pupilY + c.pulseNod * 0.7, 0.35);
      c.blinkScaleY = lerp(c.blinkScaleY, t.blinkScaleY, 0.45);

      // Đầu nhích theo
      c.headX = lerp(c.headX, t.headX + c.pulseSaccade * 0.4, 0.22);
      c.headY = lerp(c.headY, t.headY + c.pulseNod * 0.8, 0.22);
      c.headRot = lerp(c.headRot, t.headRot, 0.2);

      // Tay vươn lên che mắt (spring mượt mà)
      c.pawLY = lerp(c.pawLY, t.pawLY, 0.22);
      c.pawLX = lerp(c.pawLX, t.pawLX, 0.22);
      c.pawLRot = lerp(c.pawLRot, t.pawLRot, 0.22);

      c.pawRY = lerp(c.pawRY, t.pawRY, 0.2);
      c.pawRX = lerp(c.pawRX, t.pawRX, 0.2);
      c.pawRRot = lerp(c.pawRRot, t.pawRRot, 0.2);

      if (headRef.current) {
        headRef.current.style.transform = `translate3d(${c.headX.toFixed(2)}px, ${c.headY.toFixed(2)}px, 0) rotate(${c.headRot.toFixed(2)}deg)`;
      }
      if (eyesRef.current) {
        eyesRef.current.style.transform = `scale(1, ${c.blinkScaleY.toFixed(3)})`;
      }
      if (leftPupilRef.current) {
        leftPupilRef.current.style.transform = `translate3d(${c.pupilX.toFixed(2)}px, ${c.pupilY.toFixed(2)}px, 0)`;
      }
      if (rightPupilRef.current) {
        rightPupilRef.current.style.transform = `translate3d(${c.pupilX.toFixed(2)}px, ${c.pupilY.toFixed(2)}px, 0)`;
      }
      if (pawLRef.current) {
        pawLRef.current.style.transform = `translate3d(${c.pawLX.toFixed(2)}px, ${c.pawLY.toFixed(2)}px, 0) rotate(${c.pawLRot.toFixed(2)}deg)`;
      }
      if (pawRRef.current) {
        pawRRef.current.style.transform = `translate3d(${c.pawRX.toFixed(2)}px, ${c.pawRY.toFixed(2)}px, 0) rotate(${c.pawRRot.toFixed(2)}deg)`;
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const meta = {
    cat: {
      name: 'Mèo Mướp Vàng (Calico Cat)',
      badgeBg: isDark ? '#2e190e' : '#fef3c7',
      borderColor: isDark ? '#f59e0b' : '#d97706',
    },
    shiba: {
      name: 'Cún Shiba Nhật (Shiba Inu)',
      badgeBg: isDark ? '#381e0d' : '#ffedd5',
      borderColor: isDark ? '#ea580c' : '#c2410c',
    },
    panda: {
      name: 'Gấu Trúc Đáng Yêu (Fluffy Panda)',
      badgeBg: isDark ? '#0f172a' : '#f1f5f9',
      borderColor: isDark ? '#64748b' : '#475569',
    },
  }[mascotType];

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        my: 1,
        userSelect: 'none',
      }}
    >
      <Tooltip title={`Linh vật: ${meta.name} (Click để đổi)`} arrow placement="top">
        <Box
          onMouseDown={(e) => {
            // Ngăn chặn sự kiện cướp focus khỏi ô mật khẩu khi người dùng nhấp đổi thú
            e.preventDefault();
          }}
          onClick={onCycleMascot}
          role="button"
          tabIndex={0}
          aria-label={`Linh vật ${meta.name}. Nhấn để đổi.`}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onCycleMascot?.();
            }
          }}
          sx={{
            width: 140,
            height: 140,
            borderRadius: '50%',
            overflow: 'hidden',
            border: `3px solid ${meta.borderColor}`,
            boxShadow: isDark
              ? '0 10px 28px rgba(0, 0, 0, 0.5), inset 0 2px 6px rgba(255, 255, 255, 0.1)'
              : '0 10px 24px rgba(15, 23, 42, 0.15), inset 0 2px 6px rgba(255, 255, 255, 0.5)',
            bgcolor: meta.badgeBg,
            position: 'relative',
            cursor: onCycleMascot ? 'pointer' : 'default',
            transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
            '&:hover': {
              transform: 'scale(1.04)',
            },
            '&:active': {
              transform: 'scale(0.96)',
            },
          }}
        >
          <svg
            viewBox="0 0 200 200"
            width="100%"
            height="100%"
            aria-hidden="true"
            style={{ display: 'block', overflow: 'hidden' }}
          >
            <defs>
              <clipPath id="circleBadgeClip">
                <circle cx="100" cy="100" r="98" />
              </clipPath>
              {/* Bóng đổ nhẹ tự nhiên cho bàn chân */}
              <filter id="pawShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.25" />
              </filter>
            </defs>

            <g clipPath="url(#circleBadgeClip)">
              {/* Nền avatar */}
              <circle cx="100" cy="100" r="100" fill={meta.badgeBg} />

              {/* ========================================================================= */}
              {/* 1. MÈO MƯỚP VÀNG (MICROSOFT FLUENT CAT DESIGN - CHUẨN THIẾT KẾ QUỐC TẾ)  */}
              {/* ========================================================================= */}
              {mascotType === 'cat' && (
                <g id="cat-character">
                  {/* Bờ vai và lưng mèo */}
                  <path
                    d="M 38 200 C 38 150 66 142 100 142 C 134 142 162 150 162 200 Z"
                    fill="#FFB02E"
                  />
                  <path
                    d="M 72 150 C 84 166 92 186 100 196 C 108 186 116 166 128 150 C 116 146 84 146 72 150 Z"
                    fill="#FFF8E7"
                  />

                  {/* Nhóm Đầu Mèo (Scale 4.35 từ Fluent UI 32x32) */}
                  <g ref={headRef} style={{ transformOrigin: '100px 96px' }}>
                    <g transform="translate(30.4, 25.4) scale(4.35)">
                      {/* Khuôn mặt mèo chính hãng Fluent UI */}
                      <path
                        d="M4 25.942C4 28.1739 5.76327 30 7.91837 30H24.0816C26.2367 30 28 28.0725 28 25.8406V6.4297C28 5.1297 26.4099 4.5297 25.5155 5.4297L20.9736 10H11.1617L6.5 5.4297C5.6 4.5297 4 5.1297 4 6.4297V25.942Z"
                        fill="#FFB02E"
                      />
                      {/* Lòng tai trái */}
                      <path
                        d="M9.00005 10.9265L6.20005 13.5265C5.70005 14.0265 4.80005 13.6265 4.80005 12.9265V7.72648C4.80005 7.12648 5.70005 6.72648 6.20005 7.22648L9.00005 9.82648C9.30005 10.1265 9.30005 10.6265 9.00005 10.9265Z"
                        fill="#FF822D"
                      />
                      {/* Lòng tai phải */}
                      <path
                        d="M23.05 10.9265L25.85 13.5265C26.35 14.0265 27.25 13.6265 27.25 12.9265V7.72648C27.25 7.12648 26.35 6.72648 25.85 7.22648L23.05 9.82648C22.75 10.1265 22.75 10.6265 23.05 10.9265Z"
                        fill="#FF822D"
                      />
                      {/* Mũi hồng */}
                      <path
                        d="M17.0429 20H14.9571C14.5117 20 14.2886 20.5386 14.6036 20.8536L15.6465 21.8964C15.8417 22.0917 16.1583 22.0917 16.3536 21.8964L17.3965 20.8536C17.7114 20.5386 17.4884 20 17.0429 20Z"
                        fill="#F70A8D"
                      />
                      {/* Ria mép trái */}
                      <path d="M2.72372 20.0528C2.47673 19.9293 2.17639 20.0294 2.0529 20.2764C1.9294 20.5234 2.02951 20.8237 2.2765 20.9472L6.2765 22.9472C6.52349 23.0707 6.82383 22.9706 6.94732 22.7236C7.07082 22.4766 6.97071 22.1763 6.72372 22.0528L2.72372 20.0528Z" fill="#FF6723" />
                      <path d="M2.72372 26.9472C2.47673 27.0707 2.17639 26.9706 2.0529 26.7236C1.9294 26.4766 2.02951 26.1763 2.2765 26.0528L6.2765 24.0528C6.52349 23.9293 6.82383 24.0294 6.94732 24.2764C7.07082 24.5234 6.97071 24.8237 6.72372 24.9472L2.72372 26.9472Z" fill="#FF6723" />
                      {/* Ria mép phải */}
                      <path d="M29.9473 20.2764C29.8238 20.0294 29.5235 19.9293 29.2765 20.0528L25.2765 22.0528C25.0295 22.1763 24.9294 22.4766 25.0529 22.7236C25.1764 22.9706 25.4767 23.0707 25.7237 22.9472L29.7237 20.9472C29.9707 20.8237 30.0708 20.5234 29.9473 20.2764Z" fill="#FF6723" />
                      <path d="M29.2765 26.9472C29.5235 27.0707 29.8238 26.9706 29.9473 26.7236C30.0708 26.4766 29.9707 26.1763 29.7237 26.0528L25.7237 24.0528C25.4767 23.9293 25.1764 24.0294 25.0529 24.2764C24.9294 24.5234 25.0295 24.8237 25.2765 24.9472L29.2765 26.9472Z" fill="#FF6723" />
                      {/* Miệng mèo */}
                      <path d="M15.9999 23.106C15.4625 23.6449 14.5434 24 13.4999 24C12.4681 24 11.5579 23.6527 11.0181 23.1239C11.1384 23.8481 11.9461 27.5 15.9999 27.5C20.0538 27.5 20.8615 23.8481 20.9818 23.1239C20.4419 23.6527 19.5317 24 18.4999 24C17.4564 24 16.5374 23.6449 15.9999 23.106Z" fill="#FF822D" />
                    </g>

                    {/* Mắt mèo tương tác có hồn */}
                    <g ref={eyesRef} style={{ transformOrigin: '100px 105px' }}>
                      <ellipse cx="82.6" cy="104.5" rx="7.5" ry="9" fill="#ffffff" stroke="#402A32" strokeWidth="1.8" />
                      <g ref={leftPupilRef} style={{ transformOrigin: '82.6px 104.5px' }}>
                        <circle cx="82.6" cy="104.5" r="5.5" fill="#10b981" />
                        <circle cx="82.6" cy="104.5" r="3.4" fill="#064e3b" />
                        <circle cx="81.2" cy="102.5" r="1.8" fill="#ffffff" />
                      </g>
                      <ellipse cx="117.4" cy="104.5" rx="7.5" ry="9" fill="#ffffff" stroke="#402A32" strokeWidth="1.8" />
                      <g ref={rightPupilRef} style={{ transformOrigin: '117.4px 104.5px' }}>
                        <circle cx="117.4" cy="104.5" r="5.5" fill="#10b981" />
                        <circle cx="117.4" cy="104.5" r="3.4" fill="#064e3b" />
                        <circle cx="116.0" cy="102.5" r="1.8" fill="#ffffff" />
                      </g>
                    </g>
                  </g>

                  {/* Bờ gờ mép bàn dưới */}
                  <rect x="0" y="174" width="200" height="26" fill={isDark ? '#1e293b' : '#e2e8f0'} />
                  <rect x="0" y="174" width="200" height="4" fill={isDark ? '#334155' : '#cbd5e1'} />

                  {/* Hai bàn tay mèo (Paws) */}
                  <g ref={pawLRef} filter="url(#pawShadow)" style={{ transformOrigin: '72px 174px' }}>
                    <ellipse cx="72" cy="174" rx="18" ry="14" fill="#ffffff" stroke="#ffb02e" strokeWidth="2.5" />
                    <circle cx="64" cy="172" r="3" fill="#fda4af" />
                    <circle cx="72" cy="169" r="3.2" fill="#fda4af" />
                    <circle cx="80" cy="172" r="3" fill="#fda4af" />
                    <ellipse cx="72" cy="178" rx="5.5" ry="4" fill="#fda4af" />
                  </g>
                  <g ref={pawRRef} filter="url(#pawShadow)" style={{ transformOrigin: '128px 174px' }}>
                    <ellipse cx="128" cy="174" rx="18" ry="14" fill="#ffffff" stroke="#ffb02e" strokeWidth="2.5" />
                    <circle cx="120" cy="172" r="3" fill="#fda4af" />
                    <circle cx="128" cy="169" r="3.2" fill="#fda4af" />
                    <circle cx="136" cy="172" r="3" fill="#fda4af" />
                    <ellipse cx="128" cy="178" rx="5.5" ry="4" fill="#fda4af" />
                  </g>
                </g>
              )}

              {/* ========================================================================= */}
              {/* 2. CÚN SHIBA NHẬT (MICROSOFT FLUENT DOG DESIGN - CHUẨN THIẾT KẾ QUỐC TẾ)  */}
              {/* ========================================================================= */}
              {mascotType === 'shiba' && (
                <g id="shiba-character">
                  {/* Bờ vai lông vàng */}
                  <path
                    d="M 38 200 C 38 150 66 142 100 142 C 134 142 162 150 162 200 Z"
                    fill="#F3C07B"
                  />
                  <path
                    d="M 72 150 C 84 166 92 186 100 196 C 108 186 116 166 128 150 C 116 146 84 146 72 150 Z"
                    fill="#FFF8E7"
                  />

                  {/* Nhóm Đầu Cún Shiba */}
                  <g ref={headRef} style={{ transformOrigin: '100px 96px' }}>
                    <g transform="translate(30.4, 25.4) scale(4.35)">
                      {/* Khuôn mặt cún chính hãng Fluent UI */}
                      <path
                        d="M4 9C4 6.79086 5.79086 5 8 5H24C26.2091 5 28 6.79086 28 9V23C28 25.2091 26.2091 27 24 27H8C5.79086 27 4 25.2091 4 23V9Z"
                        fill="#F3C07B"
                      />
                      {/* Tai cún nâu sẫm */}
                      <path
                        d="M11.7259 6.06679L4.42592 16.3617C3.72124 17.3555 2.15625 16.8569 2.15625 15.6387V8.59375C2.15625 6.10847 4.17097 4.09375 6.65625 4.09375H10.7063C11.721 4.09375 12.3129 5.23902 11.7259 6.06679Z"
                        fill="#6D4534"
                      />
                      <path
                        d="M20.2428 6.06679L27.5428 16.3617C28.2475 17.3555 29.8125 16.8569 29.8125 15.6387V8.59375C29.8125 6.10847 27.7978 4.09375 25.3125 4.09375H21.2625C20.2477 4.09375 19.6559 5.23902 20.2428 6.06679Z"
                        fill="#6D4534"
                      />
                      {/* Mõm trắng kem */}
                      <path
                        d="M24.0625 21.8438C24.0625 17.3688 19.75 15.9688 16.0625 15.9688C11.9375 15.9688 8 17.5312 8 21.8438C8 25.7937 12.3125 29.1875 16.0625 29.1875C20.5625 29.1875 24.0625 24.5312 24.0625 21.8438Z"
                        fill="#FFDEA7"
                      />
                      {/* Lưỡi hồng */}
                      <path
                        d="M12.9922 24.6562L16 22.4062L19.0078 24.6562V27C19.0078 28.6569 17.6569 30 16 30C14.3431 30 12.9922 28.6569 12.9922 27V24.6562Z"
                        fill="#CA0B4A"
                      />
                      {/* Mũi cún */}
                      <path
                        d="M17.1446 17H14.8277C14.2439 17 13.7008 17.816 14.19 18.4728C14.5223 18.9188 15.3557 19.8109 16.031 19.8109C16.7064 19.8109 17.4978 18.9188 17.8092 18.4728C18.348 17.6286 17.6236 17.012 17.1446 17Z"
                        fill="#212121"
                      />
                      {/* Nụ cười cún */}
                      <path
                        d="M16.5 20.5156C16.5 20.2395 16.2761 20.0156 16 20.0156L15.9943 20.0157L15.9886 20.0156C15.7124 20.0156 15.4886 20.2395 15.4886 20.5156C15.4886 20.5981 15.4903 20.6795 15.4937 20.7596C15.3779 22.9801 13.6875 23.9844 12.5312 23.9844C12.2551 23.9844 12.0312 24.2082 12.0312 24.4844C12.0312 24.7605 12.2551 24.9844 12.5312 24.9844C13.7421 24.9844 15.2302 24.2385 15.9943 22.7417C16.7584 24.2385 18.2465 24.9844 19.4573 24.9844C19.7335 24.9844 19.9573 24.7605 19.9573 24.4844C19.9573 24.2082 19.7335 23.9844 19.4573 23.9844C18.3011 23.9844 16.6107 22.9801 16.4949 20.7596C16.4983 20.6795 16.5 20.5981 16.5 20.5156Z"
                        fill="#212121"
                      />
                    </g>

                    {/* Mắt cún tương tác */}
                    <g ref={eyesRef} style={{ transformOrigin: '100px 84px' }}>
                      <ellipse cx="87" cy="84" rx="7" ry="8.5" fill="#ffffff" stroke="#212121" strokeWidth="1.8" />
                      <g ref={leftPupilRef} style={{ transformOrigin: '87px 84px' }}>
                        <circle cx="87" cy="84" r="5" fill="#78350F" />
                        <circle cx="87" cy="84" r="3.2" fill="#212121" />
                        <circle cx="85.5" cy="82.5" r="1.6" fill="#ffffff" />
                      </g>
                      <ellipse cx="113" cy="84" rx="7" ry="8.5" fill="#ffffff" stroke="#212121" strokeWidth="1.8" />
                      <g ref={rightPupilRef} style={{ transformOrigin: '113px 84px' }}>
                        <circle cx="113" cy="84" r="5" fill="#78350F" />
                        <circle cx="113" cy="84" r="3.2" fill="#212121" />
                        <circle cx="111.5" cy="82.5" r="1.6" fill="#ffffff" />
                      </g>
                    </g>
                  </g>

                  {/* Bờ gờ mép bàn */}
                  <rect x="0" y="174" width="200" height="26" fill={isDark ? '#1e293b' : '#e2e8f0'} />
                  <rect x="0" y="174" width="200" height="4" fill={isDark ? '#334155' : '#cbd5e1'} />

                  {/* Bàn tay cún */}
                  <g ref={pawLRef} filter="url(#pawShadow)" style={{ transformOrigin: '72px 174px' }}>
                    <ellipse cx="72" cy="174" rx="19" ry="15" fill="#ffffff" stroke="#e59438" strokeWidth="2.5" />
                    <circle cx="64" cy="172" r="3.2" fill="#fed7aa" />
                    <circle cx="72" cy="169" r="3.4" fill="#fed7aa" />
                    <circle cx="80" cy="172" r="3.2" fill="#fed7aa" />
                    <ellipse cx="72" cy="178" rx="6" ry="4.5" fill="#fed7aa" />
                  </g>
                  <g ref={pawRRef} filter="url(#pawShadow)" style={{ transformOrigin: '128px 174px' }}>
                    <ellipse cx="128" cy="174" rx="19" ry="15" fill="#ffffff" stroke="#e59438" strokeWidth="2.5" />
                    <circle cx="120" cy="172" r="3.2" fill="#fed7aa" />
                    <circle cx="128" cy="169" r="3.4" fill="#fed7aa" />
                    <circle cx="136" cy="172" r="3.2" fill="#fed7aa" />
                    <ellipse cx="128" cy="178" rx="6" ry="4.5" fill="#fed7aa" />
                  </g>
                </g>
              )}

              {/* ========================================================================= */}
              {/* 3. GẤU TRÚC (MICROSOFT FLUENT PANDA DESIGN - CHUẨN THIẾT KẾ QUỐC TẾ)       */}
              {/* ========================================================================= */}
              {mascotType === 'panda' && (
                <g id="panda-character">
                  {/* Bờ vai gấu trúc */}
                  <path
                    d="M 38 200 C 38 150 66 142 100 142 C 134 142 162 150 162 200 Z"
                    fill="#332D56"
                  />
                  <path
                    d="M 72 150 C 84 166 92 186 100 196 C 108 186 116 166 128 150 C 116 146 84 146 72 150 Z"
                    fill="#FFFFFF"
                  />

                  {/* Nhóm Đầu Gấu Trúc */}
                  <g ref={headRef} style={{ transformOrigin: '100px 96px' }}>
                    <g transform="translate(30.4, 25.4) scale(4.35)">
                      {/* Vành ngoài tai và đầu gấu */}
                      <path
                        d="M3.46298 12.795C2.58005 11.9734 2.02777 10.8012 2.02777 9.5C2.02777 7.01472 4.04249 5 6.52777 5C7.98562 5 9.28155 5.69325 10.1039 6.76806C11.9125 5.95326 13.9175 5.5 16.0278 5.5C18.1384 5.5 20.1437 5.95271 21.9525 6.76692C22.7749 5.69276 24.0704 5 25.5278 5C28.0131 5 30.0278 7.01472 30.0278 9.5C30.0278 10.8004 29.4762 11.9719 28.5942 12.7935C29.8241 14.9341 30.5278 17.419 30.5278 20.0704C30.5278 24.1186 28.8779 26.7703 26.1827 28.3779C23.5318 29.9591 19.9216 30.5 16.0278 30.5C12.134 30.5 8.52375 29.9591 5.87289 28.3779C3.17762 26.7703 1.52777 24.1186 1.52777 20.0704C1.52777 17.4212 2.2321 14.9363 3.46298 12.795Z"
                        fill="#332D56"
                      />
                      {/* Khuôn mặt gấu trắng */}
                      <path
                        d="M2.52777 20.0704C2.52777 12.5753 8.57627 6.5 16.0278 6.5C23.4795 6.5 29.5278 12.5655 29.5278 20.0704C29.5278 23.791 28.0426 26.1041 25.6704 27.5191C23.2537 28.9605 19.864 29.5 16.0278 29.5C12.1916 29.5 8.8018 28.9605 6.38515 27.5191C4.01292 26.1041 2.52777 23.791 2.52777 20.0704Z"
                        fill="#FFFFFF"
                      />
                      {/* 2 vệt đen hạt đậu quanh mắt */}
                      <path
                        d="M7.82463 18.9368C9.24222 20.3544 11.547 20.3544 12.9646 18.9368C14.3822 17.5192 14.3822 15.2144 12.9646 13.7969C11.547 12.3793 9.87868 13.0157 8.4611 14.4333C7.04351 15.8509 6.40705 17.5192 7.82463 18.9368Z"
                        fill="#433B6B"
                      />
                      <path
                        d="M24.2309 18.9368C25.6485 17.5192 25.012 15.8509 23.5944 14.4333C22.1769 13.0157 20.5085 12.3793 19.091 13.7969C17.6734 15.2144 17.6734 17.5192 19.091 18.9368C20.5085 20.3544 22.8133 20.3544 24.2309 18.9368Z"
                        fill="#433B6B"
                      />
                      {/* Mũi gấu */}
                      <path
                        d="M15.5534 20.8194L14.5396 19.9857C14.3752 19.85 14.2796 19.6482 14.2796 19.435C14.2796 19.0413 14.599 18.7219 14.9927 18.7219H17.0665C17.4602 18.7219 17.7796 19.0413 17.7796 19.435C17.7796 19.6482 17.684 19.85 17.5196 19.9857L16.5065 20.8194C16.2296 21.0469 15.8296 21.0469 15.5534 20.8194Z"
                        fill="#1C1C1C"
                      />
                      {/* Miệng cười gấu trúc */}
                      <path
                        d="M16.0278 22C16.0886 22 16.1479 22.0111 16.2033 22.0319C16.2718 22.0575 16.332 22.0971 16.3814 22.1465C16.431 22.196 16.4707 22.2565 16.4963 22.3253C16.504 22.346 16.5104 22.3672 16.5153 22.3888C16.5997 22.7257 16.7114 23.1343 16.9423 23.4621C17.1548 23.7636 17.4687 24.0001 18.0278 24.0001C18.6821 24.0001 19.0278 23.4657 19.0278 23.0001C19.0278 22.724 19.2516 22.5001 19.5278 22.5001C19.8039 22.5001 20.0278 22.724 20.0278 23.0001C20.0278 23.8678 19.3734 25.0001 18.0278 25.0001C17.1025 25.0001 16.4997 24.57 16.1249 24.0381C16.0906 23.9895 16.0583 23.94 16.0278 23.8901C15.9973 23.94 15.9649 23.9895 15.9306 24.0381C15.5558 24.57 14.9531 25.0001 14.0278 25.0001C12.6821 25.0001 12.0278 23.8678 12.0278 23.0001C12.0278 22.724 12.2516 22.5001 12.5278 22.5001C12.8039 22.5001 13.0278 22.724 13.0278 23.0001C13.0278 23.4657 13.3734 24.0001 14.0278 24.0001C14.5868 24.0001 14.9008 23.7636 15.1132 23.4621C15.3442 23.1343 15.4558 22.7257 15.5402 22.3888C15.5452 22.3669 15.5517 22.3455 15.5595 22.3246C15.5851 22.2561 15.6247 22.1959 15.6742 22.1465C15.7235 22.0971 15.7837 22.0575 15.8523 22.0319C15.9076 22.0111 15.9669 22 16.0278 22Z"
                        fill="#1C1C1C"
                      />
                    </g>

                    {/* Mắt gấu trúc tương tác */}
                    <g ref={eyesRef} style={{ transformOrigin: '100px 96px' }}>
                      <ellipse cx="82.6" cy="96" rx="6.5" ry="8" fill="#ffffff" />
                      <g ref={leftPupilRef} style={{ transformOrigin: '82.6px 96px' }}>
                        <circle cx="82.6" cy="96" r="4.8" fill="#0284c7" />
                        <circle cx="82.6" cy="96" r="3" fill="#0f172a" />
                        <circle cx="81.2" cy="94.5" r="1.5" fill="#ffffff" />
                      </g>
                      <ellipse cx="117.4" cy="96" rx="6.5" ry="8" fill="#ffffff" />
                      <g ref={rightPupilRef} style={{ transformOrigin: '117.4px 96px' }}>
                        <circle cx="117.4" cy="96" r="4.8" fill="#0284c7" />
                        <circle cx="117.4" cy="96" r="3" fill="#0f172a" />
                        <circle cx="116.0" cy="94.5" r="1.5" fill="#ffffff" />
                      </g>
                    </g>
                  </g>

                  {/* Bờ gờ mép bàn */}
                  <rect x="0" y="174" width="200" height="26" fill={isDark ? '#1e293b' : '#e2e8f0'} />
                  <rect x="0" y="174" width="200" height="4" fill={isDark ? '#334155' : '#cbd5e1'} />

                  {/* Bàn tay gấu trúc */}
                  <g ref={pawLRef} filter="url(#pawShadow)" style={{ transformOrigin: '72px 174px' }}>
                    <ellipse cx="72" cy="174" rx="19" ry="15" fill="#332D56" stroke="#252044" strokeWidth="2.5" />
                    <circle cx="64" cy="172" r="3.2" fill="#f472b6" />
                    <circle cx="72" cy="169" r="3.4" fill="#f472b6" />
                    <circle cx="80" cy="172" r="3.2" fill="#f472b6" />
                    <ellipse cx="72" cy="178" rx="6" ry="4.5" fill="#f472b6" />
                  </g>
                  <g ref={pawRRef} filter="url(#pawShadow)" style={{ transformOrigin: '128px 174px' }}>
                    <ellipse cx="128" cy="174" rx="19" ry="15" fill="#332D56" stroke="#252044" strokeWidth="2.5" />
                    <circle cx="120" cy="172" r="3.2" fill="#f472b6" />
                    <circle cx="128" cy="169" r="3.4" fill="#f472b6" />
                    <circle cx="136" cy="172" r="3.2" fill="#f472b6" />
                    <ellipse cx="128" cy="178" rx="6" ry="4.5" fill="#f472b6" />
                  </g>
                </g>
              )}
            </g>
          </svg>
        </Box>
      </Tooltip>
    </Box>
  );
};
