import React from 'react';
import { useReducedMotion } from '../lib/useReducedMotion';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'circle' | 'square' | 'triangle' | 'star' | 'heart';
  rotation: number;
  rotationSpeed: number;
  gravity: number;
  fade: boolean;
}

interface ParticleSystemProps {
  /** Canvas container ref. */
  containerRef: React.RefObject<HTMLDivElement>;
  /** Whether the system is active. */
  active: boolean;
  /** Emit particles at a position (0-1 normalized). */
  emitAt?: { x: number; y: number; count: number; type: 'confetti' | 'sparks' | 'pop' | 'hearts' | 'stars' };
  /** Clear all particles. */
  clear?: boolean;
  /** Canvas width. */
  width?: number;
  /** Canvas height. */
  height?: number;
}

const CONFETTI_SHAPES = ['square', 'circle', 'triangle'] as const;

function randomColor(palette: string[]): string {
  return palette[Math.floor(Math.random() * palette.length)];
}

function createParticle(
  x: number,
  y: number,
  type: 'confetti' | 'sparks' | 'pop' | 'hearts' | 'stars'
): Particle {
  const angle = Math.random() * Math.PI * 2;
  const speed = 0.5 + Math.random() * 2;
  const gravity = 0.008 + Math.random() * 0.01;

  switch (type) {
    case 'confetti':
      return {
        x, y,
        vx: Math.cos(angle) * speed * 0.5,
        vy: -Math.random() * 3 - 1,
        life: 1,
        maxLife: 2 + Math.random() * 2,
        size: 6 + Math.random() * 6,
        color: randomColor(['#FF6B6B', '#4DABF7', '#51CF66', '#FFD43B', '#B197FC', '#FF922B', '#FFFFFF']),
        shape: CONFETTI_SHAPES[Math.floor(Math.random() * CONFETTI_SHAPES.length)],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        gravity,
        fade: true,
      };
    case 'sparks':
      return {
        x, y,
        vx: Math.cos(angle) * speed * 2,
        vy: Math.sin(angle) * speed * 2,
        life: 1,
        maxLife: 0.3 + Math.random() * 0.4,
        size: 2 + Math.random() * 3,
        color: randomColor(['#FFD43B', '#FF922B', '#FF6B6B', '#FFFFFF']),
        shape: 'circle',
        rotation: 0,
        rotationSpeed: 0,
        gravity: 0.02,
        fade: true,
      };
    case 'pop':
      return {
        x, y,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2 - 1,
        life: 1,
        maxLife: 0.5 + Math.random() * 0.5,
        size: 4 + Math.random() * 6,
        color: randomColor(['#4DABF7', '#51CF66', '#FFD43B', '#B197FC', '#FFFFFF']),
        shape: 'circle',
        rotation: 0,
        rotationSpeed: 0,
        gravity: 0.005,
        fade: true,
      };
    case 'hearts':
      return {
        x, y,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -Math.random() * 2 - 0.5,
        life: 1,
        maxLife: 1.5 + Math.random() * 1.5,
        size: 8 + Math.random() * 8,
        color: randomColor(['#FF6B6B', '#EC4899', '#F43F5E', '#FFFFFF']),
        shape: 'heart',
        rotation: 0,
        rotationSpeed: (Math.random() - 0.5) * 0.1,
        gravity: 0.003,
        fade: true,
      };
    case 'stars':
      return {
        x, y,
        vx: (Math.random() - 0.5) * 2,
        vy: -Math.random() * 3 - 1,
        life: 1,
        maxLife: 1 + Math.random() * 1,
        size: 6 + Math.random() * 6,
        color: randomColor(['#FFD43B', '#FF922B', '#FFFFFF', '#B197FC']),
        shape: 'star',
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.3,
        gravity: 0.01,
        fade: true,
      };
  }
}

function drawShape(ctx: CanvasRenderingContext2D, p: Particle) {
  const size = p.size * p.life;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = p.fade ? p.life : 1;
  ctx.fillStyle = p.color;

  switch (p.shape) {
    case 'circle':
      ctx.beginPath();
      ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'square':
      ctx.fillRect(-size / 2, -size / 2, size, size);
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(0, -size / 2);
      ctx.lineTo(size / 2, size / 2);
      ctx.lineTo(-size / 2, size / 2);
      ctx.closePath();
      ctx.fill();
      break;
    case 'star':
      drawStar(ctx, 0, 0, 5, size / 2, size / 4);
      break;
    case 'heart':
      drawHeart(ctx, 0, 0, size);
      break;
  }
  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) {
  let rot = -Math.PI / 2;
  let x = cx;
  let y = cy;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius;
    y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;
    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
  ctx.fill();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const s = size / 20;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 3);
  ctx.bezierCurveTo(cx, cy, cx - s * 5, cy - s * 5, cx - s * 5, cy - s * 2);
  ctx.bezierCurveTo(cx - s * 5, cy - s * 7, cx + s * 2, cy - s * 7, cx + s * 2, cy - s * 2);
  ctx.bezierCurveTo(cx + s * 2, cy - s * 5, cx + s * 5, cy - s * 5, cx + s * 5, cy - s * 2);
  ctx.bezierCurveTo(cx + s * 5, cy - s * 5, cx, cy, cx, cy + s * 3);
  ctx.closePath();
  ctx.fill();
}

export function ParticleSystem({
  containerRef,
  active,
  emitAt,
  clear,
  width: _width = 800,
  height: _height = 600,
}: ParticleSystemProps): React.JSX.Element {
  const reduced = useReducedMotion();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const particlesRef = React.useRef<Particle[]>([]);
  const animationRef = React.useRef<number>();
  const lastTimeRef = React.useRef<number>(performance.now());

  // Initialize canvas
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const container = containerRef.current;
      if (container) {
        const rect = container.getBoundingClientRect();
        canvas.width = rect.width * window.devicePixelRatio;
        canvas.height = rect.height * window.devicePixelRatio;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      }
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [containerRef]);

  // Animation loop
  React.useEffect(() => {
    if (!active && particlesRef.current.length === 0) return;
    if (reduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tick = (now: number) => {
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      // Clear
      ctx.clearRect(0, 0, canvas.width / window.devicePixelRatio, canvas.height / window.devicePixelRatio);

      // Update particles
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.vy += p.gravity * dt * 60;
        p.rotation += p.rotationSpeed * dt * 60;
        p.life -= dt / p.maxLife;

        if (p.life <= 0) {
          particles.splice(i, 1);
        } else {
          drawShape(ctx, p);
        }
      }

      // Continue if particles remain
      if (particles.length > 0) {
        animationRef.current = requestAnimationFrame(tick);
      }
    };

    animationRef.current = requestAnimationFrame(tick);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [active, reduced, containerRef]);

  // Handle emissions
  React.useEffect(() => {
    if (!emitAt) return;
    const { x, y, count, type } = emitAt;
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const px = x * rect.width;
    const py = y * rect.height;
    for (let i = 0; i < count; i++) {
      particlesRef.current.push(createParticle(px, py, type));
    }
  }, [emitAt, containerRef]);

  // Handle clear
  React.useEffect(() => {
    if (clear) {
      particlesRef.current = [];
    }
  }, [clear]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 50,
      }}
      aria-hidden="true"
    />
  );
}

/** Hook for easy particle emission. */
export function useParticles() {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [emitAt, setEmitAt] = React.useState<ParticleSystemProps['emitAt']>(undefined);
  const [clearCount, setClearCount] = React.useState(0);

  const emit = React.useCallback((
    x: number,
    y: number,
    count: number,
    type: 'confetti' | 'sparks' | 'pop' | 'hearts' | 'stars'
  ) => {
    setEmitAt({ x, y, count, type });
  }, []);

  const clear = React.useCallback(() => {
    setClearCount((c) => c + 1);
  }, []);

  return { containerRef, emitAt, clearCount, emit, clear };
}

/** Confetti burst for victories. */
export function burstConfetti(container: HTMLDivElement, count = 50) {
  const rect = container.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  canvas.style.position = 'absolute';
  canvas.style.inset = '0';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '100';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    particles.push(createParticle(
      Math.random() * rect.width,
      rect.height * 0.3 + Math.random() * rect.height * 0.2,
      'confetti'
    ));
  }

  let startTime = performance.now();
  function animate(now: number) {
    const dt = (now - startTime) / 1000;
    startTime = now;
    ctx.clearRect(0, 0, rect.width, rect.height);
    let alive = 0;
    for (const p of particles) {
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.vy += p.gravity * dt * 60;
      p.rotation += p.rotationSpeed * dt * 60;
      p.life -= dt / p.maxLife;
      if (p.life > 0) {
        alive++;
        drawShape(ctx, p);
      }
    }
    if (alive > 0) {
      requestAnimationFrame(animate);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(animate);
}

/** Hit sparks at a position. */
export function spawnHitSparks(container: HTMLDivElement, x: number, y: number, count = 12) {
  const rect = container.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  canvas.style.position = 'absolute';
  canvas.style.inset = '0';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '100';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    particles.push(createParticle(x, y, 'sparks'));
  }

  let startTime = performance.now();
  function animate(now: number) {
    const dt = (now - startTime) / 1000;
    startTime = now;
    ctx.clearRect(0, 0, rect.width, rect.height);
    let alive = 0;
    for (const p of particles) {
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.vy += p.gravity * dt * 60;
      p.life -= dt / p.maxLife;
      if (p.life > 0) {
        alive++;
        drawShape(ctx, p);
      }
    }
    if (alive > 0) {
      requestAnimationFrame(animate);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(animate);
}

/** Victory stars orbit. */
export function spawnVictoryStars(container: HTMLDivElement, x: number, y: number) {
  const rect = container.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  canvas.style.position = 'absolute';
  canvas.style.inset = '0';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '100';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const particles: Particle[] = [];
  for (let i = 0; i < 10; i++) {
    particles.push(createParticle(x, y, 'stars'));
  }

  let startTime = performance.now();
  function animate(now: number) {
    const dt = (now - startTime) / 1000;
    startTime = now;
    ctx.clearRect(0, 0, rect.width, rect.height);
    let alive = 0;
    for (const p of particles) {
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.vy += p.gravity * dt * 60;
      p.rotation += p.rotationSpeed * dt * 60;
      p.life -= dt / p.maxLife;
      if (p.life > 0) {
        alive++;
        drawShape(ctx, p);
      }
    }
    if (alive > 0) {
      requestAnimationFrame(animate);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(animate);
}