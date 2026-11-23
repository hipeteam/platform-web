import { useEffect } from 'react';
import type { SlitherGameState } from './slitherTypes';

export function useSlitherInput(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  gameStateRef: React.MutableRefObject<SlitherGameState>,
): void {
  useEffect(() => {
    const aimFromClient = (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      gameStateRef.current.mousePos = { x, y };
      const player = gameStateRef.current.player;
      if (player && !player.isDead) {
        player.targetAngle = Math.atan2(y - rect.height / 2, x - rect.width / 2);
      }
    };

    const setBoost = (active: boolean) => {
      const player = gameStateRef.current.player;
      if (player && (!active || !player.isDead)) player.isBoosting = active;
    };

    const onMouseMove = (e: MouseEvent) => aimFromClient(e.clientX, e.clientY);
    const onMouseDown = (e: MouseEvent) => { if (e.button === 0) setBoost(true); };
    const onMouseUp = (e: MouseEvent) => { if (e.button === 0) setBoost(false); };
    const onKeyDown = (e: KeyboardEvent) => { if (e.code === 'Space') setBoost(true); };
    const onKeyUp = (e: KeyboardEvent) => { if (e.code === 'Space') setBoost(false); };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) aimFromClient(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchStart = () => setBoost(true);
    const onTouchEnd = () => setBoost(false);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      gameStateRef.current.targetZoom = Math.max(
        0.45,
        Math.min(1.4, gameStateRef.current.targetZoom + (e.deltaY > 0 ? -0.06 : 0.06)),
      );
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('touchmove', onTouchMove, { passive: true });
      canvas.addEventListener('touchstart', onTouchStart, { passive: true });
      canvas.addEventListener('touchend', onTouchEnd, { passive: true });
      canvas.addEventListener('wheel', onWheel, { passive: false });
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (canvas) {
        canvas.removeEventListener('touchmove', onTouchMove);
        canvas.removeEventListener('touchstart', onTouchStart);
        canvas.removeEventListener('touchend', onTouchEnd);
        canvas.removeEventListener('wheel', onWheel);
      }
    };
  }, [canvasRef, gameStateRef]);
}
