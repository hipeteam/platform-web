import React from 'react';

export interface BonkimalsProgressBarProps {
  value: number; // 0..100
  label?: string;
  status?: string;
  milestones?: string[];
  stalled?: boolean;
  reducedMotion?: boolean;
  onBoop?: () => void;
}

export function BonkimalsProgressBar({
  value,
  label,
  status,
  milestones = [],
  stalled = false,
  reducedMotion = false,
  onBoop,
}: BonkimalsProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  const [bark, setBark] = React.useState(false);
  const completed = pct >= 100;

  const handleBoop = () => {
    setBark(true);
    onBoop?.();
    window.setTimeout(() => setBark(false), 400);
  };

  return (
    <div
      data-testid="bonkimals-progress-bar"
      style={{ width: '100%', maxWidth: 720, margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6, opacity: 0.85 }}>
        <span>{label ?? 'Đang tải...'}</span>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.round(pct)}%{status ? ` • ${status}` : ''}</span>
      </div>
      <div
        style={{
          position: 'relative',
          height: 16,
          borderRadius: 999,
          background: 'rgba(15,23,42,0.75)',
          border: '1px solid rgba(255,255,255,0.18)',
          overflow: 'visible',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: `${pct}%`,
            borderRadius: 999,
            background: 'linear-gradient(90deg,#38bdf8,#2dd4bf,#fbbf24)',
            transition: reducedMotion ? 'none' : 'width 200ms linear',
          }}
        />
        {milestones.map((m, i) => {
          const pos = (i / Math.max(1, milestones.length - 1)) * 100;
          const done = pct >= pos;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${pos}%`,
                top: '50%',
                transform: 'translate(-50%,-50%)',
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: done ? '#2dd4bf' : 'rgba(255,255,255,0.3)',
                border: '1px solid rgba(255,255,255,0.4)',
              }}
              title={m}
            />
          );
        })}
        <button
          type="button"
          onClick={handleBoop}
          data-testid="bonkimals-progress-runner"
          style={{
            position: 'absolute',
            left: `${pct}%`,
            top: '50%',
            transform: `translate(-50%,-50%) ${bark ? 'scale(1.2)' : 'scale(1)'}`,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            fontSize: 20,
            transition: reducedMotion ? 'none' : 'left 200ms linear',
          }}
          aria-label="Gâu!"
        >
          🐕
        </button>
      </div>
      {stalled && (
        <div style={{ marginTop: 6, fontSize: 12, color: '#f59e0b' }}>
          Đang kết nối lại máy chủ...
        </div>
      )}
      {completed && (
        <div style={{ marginTop: 6, fontSize: 12, color: '#22c55e' }}>
          Hoàn tất! 🎉
        </div>
      )}
    </div>
  );
}

export default BonkimalsProgressBar;
