import React, { useEffect, useRef } from 'react';
import { Box } from '@mui/material';

interface AtmosphericParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  opacity: number;
  targetOpacity: number;
  depth: number; // 0.3 (deep background) to 1.1 (foreground)
  type: 'sakura' | 'leaf' | 'star' | 'orb';
  color: string;
  wobble: number;
  wobbleSpeed: number;
}

interface AtmosphericBackgroundProps {
  reducedMotion?: boolean;
}

export const AtmosphericBackground: React.FC<AtmosphericBackgroundProps> = ({ reducedMotion = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const handleMouseMove = (e: MouseEvent) => {
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      mouseRef.current.targetX = (e.clientX - centerX) / centerX;
      mouseRef.current.targetY = (e.clientY - centerY) / centerY;
    };
    window.addEventListener('mousemove', handleMouseMove);

    const isMobile = window.innerWidth < 768;
    const particleCount = reducedMotion ? 8 : isMobile ? 18 : 36;

    const sakuraColors = ['#fbcfe8', '#f472b6', '#fda4af', '#fed7aa', '#fde047'];
    const leafColors = ['#f59e0b', '#fb923c', '#d97706'];
    const starColors = ['#ffffff', '#fef08a', '#e0e7ff'];

    const particles: AtmosphericParticle[] = [];

    const createParticle = (initialYRandom = false): AtmosphericParticle => {
      const typeRand = Math.random();
      let type: AtmosphericParticle['type'] = 'sakura';
      let color = sakuraColors[Math.floor(Math.random() * sakuraColors.length)];

      if (typeRand > 0.72) {
        type = 'leaf';
        color = leafColors[Math.floor(Math.random() * leafColors.length)];
      } else if (typeRand > 0.52) {
        type = 'star';
        color = starColors[Math.floor(Math.random() * starColors.length)];
      } else if (typeRand > 0.4) {
        type = 'orb';
        color = 'rgba(255, 255, 255, 0.7)';
      }

      const depth = 0.35 + Math.random() * 0.75; // 0.35 background to 1.1 foreground

      return {
        x: Math.random() * width,
        y: initialYRandom ? Math.random() * height : -20,
        vx: (Math.random() - 0.3) * 0.7 * depth,
        vy: (0.35 + Math.random() * 0.75) * depth,
        size: (5 + Math.random() * 10) * depth,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.015,
        opacity: 0,
        targetOpacity: (0.25 + Math.random() * 0.4) * (depth > 0.8 ? 0.85 : 0.5),
        depth,
        type,
        color,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.008 + Math.random() * 0.018,
      };
    };

    for (let i = 0; i < particleCount; i++) {
      particles.push(createParticle(true));
    }

    let isVisible = true;
    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const drawSakuraPetal = (x: number, y: number, size: number, rotation: number, color: string, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-size / 2, -size / 2, -size / 2, size, 0, size * 1.3);
      ctx.bezierCurveTo(size / 2, size, size / 2, -size / 2, 0, 0);
      ctx.fill();
      ctx.restore();
    };

    const drawLeaf = (x: number, y: number, size: number, rotation: number, color: string, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.55, size * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawStar = (x: number, y: number, size: number, rotation: number, color: string, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.lineTo(Math.cos(((18 + i * 90) * Math.PI) / 180) * size, -Math.sin(((18 + i * 90) * Math.PI) / 180) * size);
        ctx.lineTo(Math.cos(((63 + i * 90) * Math.PI) / 180) * (size * 0.35), -Math.sin(((63 + i * 90) * Math.PI) / 180) * (size * 0.35));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawOrb = (x: number, y: number, size: number, color: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha * 0.4;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    let lastTime = performance.now();

    const render = (time: number) => {
      animationFrameId = requestAnimationFrame(render);
      if (!isVisible) return;

      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      // Smooth mouse interpolation
      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.04;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.04;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!reducedMotion) {
          p.wobble += p.wobbleSpeed;
          p.rotation += p.vRot;
          p.x += (p.vx + Math.sin(p.wobble) * 0.5) * 60 * dt;
          p.y += p.vy * 60 * dt;

          if (p.opacity < p.targetOpacity) {
            p.opacity = Math.min(p.targetOpacity, p.opacity + 0.015);
          }

          if (p.y > height + 25 || p.x < -30 || p.x > width + 30) {
            particles[i] = createParticle(false);
          }
        } else {
          p.opacity = p.targetOpacity;
        }

        const parallaxOffsetX = mouseRef.current.x * (p.depth * 20);
        const parallaxOffsetY = mouseRef.current.y * (p.depth * 16);

        const renderX = p.x + parallaxOffsetX;
        const renderY = p.y + parallaxOffsetY;

        if (p.type === 'sakura') {
          drawSakuraPetal(renderX, renderY, p.size, p.rotation, p.color, p.opacity);
        } else if (p.type === 'leaf') {
          drawLeaf(renderX, renderY, p.size, p.rotation, p.color, p.opacity);
        } else if (p.type === 'star') {
          drawStar(renderX, renderY, p.size * 0.65, p.rotation, p.color, p.opacity);
        } else {
          drawOrb(renderX, renderY, p.size, p.color, p.opacity);
        }
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [reducedMotion]);

  return (
    <Box
      component="canvas"
      ref={canvasRef}
      aria-hidden="true"
      sx={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
};
