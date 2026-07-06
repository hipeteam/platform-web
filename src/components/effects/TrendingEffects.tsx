import { useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import './trending-effects.css';

const meteorSeeds = Array.from({ length: 20 }, (_, index) => ({
  left: `${(index * 37) % 108}%`,
  top: `${-12 + ((index * 29) % 72)}%`,
  delay: `${(index % 7) * 0.46}s`,
  duration: `${3.2 + (index % 5) * 0.55}s`,
}));

export function AuroraEffect() {
  return (
    <div className="trending-effect aurora-effect" aria-label="Animated aurora background">
      <div className="aurora-band aurora-band-one" />
      <div className="aurora-band aurora-band-two" />
      <div className="aurora-band aurora-band-three" />
      <div className="effect-copy">
        <strong>Aurora</strong>
        <span>Layered color fields with soft atmospheric motion</span>
      </div>
    </div>
  );
}

export function MeteorEffect() {
  return (
    <div className="trending-effect meteor-effect" aria-label="Animated meteor shower">
      <div className="meteor-stars" />
      {meteorSeeds.map((meteor, index) => (
        <span
          key={index}
          className="meteor"
          style={{
            left: meteor.left,
            top: meteor.top,
            animationDelay: meteor.delay,
            animationDuration: meteor.duration,
          }}
        />
      ))}
      <div className="effect-copy">
        <strong>Meteor Shower</strong>
        <span>Lightweight streaks across a layered star field</span>
      </div>
    </div>
  );
}

export function DotFieldEffect() {
  const [pointer, setPointer] = useState({ x: 50, y: 50 });

  const updatePointer = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: ((event.clientX - bounds.left) / bounds.width) * 100,
      y: ((event.clientY - bounds.top) / bounds.height) * 100,
    });
  };

  const style = {
    '--pointer-x': `${pointer.x}%`,
    '--pointer-y': `${pointer.y}%`,
  } as CSSProperties;

  return (
    <div
      className="trending-effect dot-field-effect"
      style={style}
      onPointerMove={updatePointer}
      onPointerLeave={() => setPointer({ x: 50, y: 50 })}
      aria-label="Interactive dot field following the pointer"
    >
      <div className="dot-field-grid" />
      <div className="dot-field-glow" />
      <div className="effect-copy">
        <strong>Interactive Dot Field</strong>
        <span>Move your pointer to bend light across the grid</span>
      </div>
    </div>
  );
}

export function OrbEffect() {
  return (
    <div className="trending-effect orb-effect" aria-label="Animated gradient orb">
      <div className="orb-halo" />
      <div className="orb">
        <div className="orb-surface" />
        <div className="orb-highlight" />
      </div>
      <div className="effect-copy">
        <strong>Gradient Orb</strong>
        <span>Iridescent layers with depth, glow and slow rotation</span>
      </div>
    </div>
  );
}

export function SpotlightGridEffect() {
  const [pointer, setPointer] = useState({ x: 50, y: 40 });

  const updatePointer = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: ((event.clientX - bounds.left) / bounds.width) * 100,
      y: ((event.clientY - bounds.top) / bounds.height) * 100,
    });
  };

  const style = {
    '--spotlight-x': `${pointer.x}%`,
    '--spotlight-y': `${pointer.y}%`,
  } as CSSProperties;

  return (
    <div
      className="trending-effect spotlight-grid-effect"
      style={style}
      aria-label="Interactive spotlight grid"
      onPointerMove={updatePointer}
      onPointerLeave={() => setPointer({ x: 50, y: 40 })}
    >
      <div className="spotlight-grid-background" />
      <div className="spotlight-grid-rings" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="spotlight-grid-panels" aria-hidden="true">
        <span className="spotlight-panel spotlight-panel-large" />
        <span className="spotlight-panel" />
        <span className="spotlight-panel" />
        <span className="spotlight-panel" />
        <span className="spotlight-panel spotlight-panel-wide" />
        <span className="spotlight-panel" />
      </div>
      <div className="spotlight-grid-glow" />
      <div className="effect-copy effect-copy-spotlight">
        <strong>Spotlight Grid</strong>
        <span>Move across the surface to reveal a premium glass-grid glow</span>
      </div>
    </div>
  );
}
