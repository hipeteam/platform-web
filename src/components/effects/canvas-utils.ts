export type CanvasSize = {
  width: number;
  height: number;
};

export function observeCanvasSize(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
): { size: CanvasSize; disconnect: () => void } {
  const size: CanvasSize = { width: 0, height: 0 };

  const resize = () => {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    size.width = Math.max(1, bounds.width);
    size.height = Math.max(1, bounds.height);
    canvas.width = Math.round(size.width * pixelRatio);
    canvas.height = Math.round(size.height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  };

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  return {
    size,
    disconnect: () => observer.disconnect(),
  };
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
