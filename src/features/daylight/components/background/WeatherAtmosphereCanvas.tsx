import React, { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { WeatherConditionCode } from '../../types/daylight.types';

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  size: number;
  alpha: number;
}

interface WeatherAtmosphereCanvasProps {
  condition: WeatherConditionCode;
  isDay: boolean;
  reducedMotion?: boolean;
}

export const WeatherAtmosphereCanvas: React.FC<WeatherAtmosphereCanvasProps> = ({
  condition,
  isDay,
  reducedMotion = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

    let isVisible = true;
    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Weather Particles initialization
    const particles: WeatherParticle[] = [];
    const isMobile = window.innerWidth < 768;

    let count = 0;
    if (condition === 'RAIN') count = isMobile ? 35 : 75;
    else if (condition === 'HEAVY_RAIN' || condition === 'THUNDERSTORM') count = isMobile ? 70 : 160;
    else if (condition === 'SNOW') count = isMobile ? 30 : 65;
    else if (!isDay) count = isMobile ? 25 : 55; // Night twinkling stars
    else count = isMobile ? 12 : 25; // Gentle atmospheric dust / sun specks

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: condition === 'SNOW' ? (Math.random() - 0.5) * 1.2 : -1.2,
        vy:
          condition === 'HEAVY_RAIN' || condition === 'THUNDERSTORM'
            ? 18 + Math.random() * 8
            : condition === 'RAIN'
            ? 11 + Math.random() * 5
            : condition === 'SNOW'
            ? 1.2 + Math.random() * 2
            : 0.2 + Math.random() * 0.4,
        length: condition === 'HEAVY_RAIN' ? 24 : condition === 'RAIN' ? 16 : 2,
        size: condition === 'SNOW' ? 2 + Math.random() * 3 : 1 + Math.random() * 2,
        alpha: 0.2 + Math.random() * 0.6,
      });
    }

    let lastTime = performance.now();
    let lightningFlash = 0;

    const render = (time: number) => {
      animationFrameId = requestAnimationFrame(render);
      if (!isVisible) return;

      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      ctx.clearRect(0, 0, width, height);

      // Subtle occasional lightning during thunderstorm
      if (condition === 'THUNDERSTORM') {
        if (Math.random() < 0.003 && lightningFlash <= 0) {
          lightningFlash = 0.35;
        }
        if (lightningFlash > 0) {
          ctx.save();
          ctx.fillStyle = `rgba(255, 255, 255, ${lightningFlash})`;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
          lightningFlash -= dt * 1.5;
        }
      }

      // Draw Weather Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!reducedMotion) {
          p.x += p.vx * 60 * dt;
          p.y += p.vy * 60 * dt;

          if (p.y > height + 20) {
            p.y = -20;
            p.x = Math.random() * width;
          }
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
        }

        ctx.save();
        if (condition === 'RAIN' || condition === 'HEAVY_RAIN' || condition === 'THUNDERSTORM') {
          ctx.strokeStyle = isDay ? 'rgba(186, 230, 253, 0.5)' : 'rgba(147, 197, 253, 0.45)';
          ctx.lineWidth = condition === 'HEAVY_RAIN' ? 1.8 : 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.5, p.y + p.length);
          ctx.stroke();
        } else if (condition === 'SNOW') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (!isDay) {
          // Night Twinkle stars
          const twinkle = Math.sin(time * 0.002 + i) * 0.3 + 0.7;
          ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * twinkle})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Daylight atmospheric sun specks
          ctx.fillStyle = 'rgba(254, 240, 138, 0.4)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [condition, isDay, reducedMotion]);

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
