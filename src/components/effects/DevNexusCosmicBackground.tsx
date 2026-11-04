import React, { useEffect, useRef } from 'react';
import { Box, useTheme } from '@mui/material';

interface AuroraWavePoint {
  x: number;
  y: number;
  originY: number;
  speed: number;
  amplitude: number;
  phase: number;
}

interface ConstellationNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  depth: number;
  alpha: number;
  pulsePhase: number;
}

interface DevNexusCosmicBackgroundProps {
  reducedMotion?: boolean;
}

export const DevNexusCosmicBackground: React.FC<DevNexusCosmicBackgroundProps> = ({ reducedMotion = false }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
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

    let isVisible = true;
    const handleVisibilityChange = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Initialize Constellation nodes (refined, intelligent data network particles)
    const isMobile = window.innerWidth < 768;
    const nodeCount = reducedMotion ? 12 : isMobile ? 22 : 46;
    const nodes: ConstellationNode[] = [];

    for (let i = 0; i < nodeCount; i++) {
      const depth = 0.4 + Math.random() * 0.8; // 0.4 to 1.2
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35 * depth,
        vy: (Math.random() - 0.5) * 0.35 * depth,
        baseRadius: (1.2 + Math.random() * 2) * depth,
        depth,
        alpha: (0.25 + Math.random() * 0.45) * (depth > 0.8 ? 0.9 : 0.6),
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    // Color definitions based on DevNexus Theme Palette
    // Primary: #3e5ba3 (DevNexus Blue), Secondary: #0d9488 (Teal), Warm Accent: #f43f5e / #fb923c
    const wavePalettes = isDark
      ? [
          { color1: 'rgba(62, 91, 163, 0.22)', color2: 'rgba(13, 148, 136, 0.04)', yRatio: 0.38, speed: 0.0006 },
          { color1: 'rgba(99, 102, 241, 0.16)', color2: 'rgba(236, 72, 153, 0.03)', yRatio: 0.62, speed: 0.0009 },
          { color1: 'rgba(14, 165, 233, 0.18)', color2: 'rgba(59, 130, 246, 0.02)', yRatio: 0.85, speed: 0.0005 },
        ]
      : [
          { color1: 'rgba(62, 91, 163, 0.14)', color2: 'rgba(254, 215, 170, 0.05)', yRatio: 0.36, speed: 0.0006 },
          { color1: 'rgba(13, 148, 136, 0.12)', color2: 'rgba(199, 210, 254, 0.06)', yRatio: 0.58, speed: 0.0008 },
          { color1: 'rgba(244, 63, 94, 0.08)', color2: 'rgba(254, 240, 138, 0.03)', yRatio: 0.82, speed: 0.0005 },
        ];

    let lastTime = performance.now();

    const render = (time: number) => {
      animationFrameId = requestAnimationFrame(render);
      if (!isVisible) return;

      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      // Mouse smooth interpolation
      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.04;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.04;

      ctx.clearRect(0, 0, width, height);

      // 1. Draw Organic Flowing Aurora Ribbons (Harmonic mathematical waves)
      if (!reducedMotion) {
        wavePalettes.forEach((wave, waveIdx) => {
          const baseY = height * wave.yRatio + mouseRef.current.y * (20 * (waveIdx + 1));
          const waveTime = time * wave.speed;

          ctx.save();
          const gradient = ctx.createLinearGradient(0, baseY - 140, width, baseY + 180);
          gradient.addColorStop(0, wave.color1);
          gradient.addColorStop(0.5, wave.color2);
          gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = gradient;

          ctx.beginPath();
          ctx.moveTo(0, height);
          ctx.lineTo(0, baseY);

          const step = width / 6;
          for (let i = 0; i <= 6; i++) {
            const x = i * step;
            const mouseInfluence = Math.sin((x / width) * Math.PI) * mouseRef.current.x * 25;
            const y =
              baseY +
              Math.sin(waveTime + i * 0.85) * 45 +
              Math.cos(waveTime * 0.7 + i * 0.4) * 25 +
              mouseInfluence;

            if (i === 0) {
              ctx.lineTo(x, y);
            } else {
              const prevX = (i - 1) * step;
              const prevY =
                baseY +
                Math.sin(waveTime + (i - 1) * 0.85) * 45 +
                Math.cos(waveTime * 0.7 + (i - 1) * 0.4) * 25 +
                Math.sin(((i - 1) * step / width) * Math.PI) * mouseRef.current.x * 25;
              const cx = (prevX + x) / 2;
              const cy = (prevY + y) / 2;
              ctx.quadraticCurveTo(prevX, prevY, cx, cy);
            }
          }

          ctx.lineTo(width, height);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
      }

      // 2. Render Constellation Nodes & Micro-connections
      const maxDistance = isMobile ? 90 : 130;
      const nodeColor = isDark ? '#93c5fd' : '#3e5ba3';
      const accentNodeColor = isDark ? '#2dd4bf' : '#0d9488';

      // Update positions
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!reducedMotion) {
          n.x += n.vx * 60 * dt;
          n.y += n.vy * 60 * dt;
          n.pulsePhase += 0.02;

          if (n.x < -30) n.x = width + 30;
          if (n.x > width + 30) n.x = -30;
          if (n.y < -30) n.y = height + 30;
          if (n.y > height + 30) n.y = -30;
        }

        const parallaxX = mouseRef.current.x * (n.depth * 24);
        const parallaxY = mouseRef.current.y * (n.depth * 18);
        const renderX = n.x + parallaxX;
        const renderY = n.y + parallaxY;

        // Render Connections between close nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const n2 = nodes[j];
          const n2RenderX = n2.x + mouseRef.current.x * (n2.depth * 24);
          const n2RenderY = n2.y + mouseRef.current.y * (n2.depth * 18);

          const dx = renderX - n2RenderX;
          const dy = renderY - n2RenderY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDistance) {
            const lineAlpha = (1 - dist / maxDistance) * 0.18 * ((n.depth + n2.depth) / 2);
            ctx.save();
            ctx.strokeStyle = isDark
              ? `rgba(147, 197, 253, ${lineAlpha})`
              : `rgba(62, 91, 163, ${lineAlpha * 0.8})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(renderX, renderY);
            ctx.lineTo(n2RenderX, n2RenderY);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Render Node
        const pulse = Math.sin(n.pulsePhase) * 0.4 + 1;
        const radius = n.baseRadius * pulse;
        const isAccent = i % 4 === 0;

        ctx.save();
        ctx.fillStyle = isAccent ? accentNodeColor : nodeColor;
        ctx.globalAlpha = n.alpha;
        ctx.beginPath();
        ctx.arc(renderX, renderY, radius, 0, Math.PI * 2);
        ctx.fill();

        // Subtle soft halo on key nodes
        if (n.depth > 0.85) {
          ctx.globalAlpha = n.alpha * 0.25;
          ctx.beginPath();
          ctx.arc(renderX, renderY, radius * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isDark, reducedMotion]);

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
