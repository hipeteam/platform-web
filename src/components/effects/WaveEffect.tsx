import { useEffect, useRef } from 'react'
import { observeCanvasSize, prefersReducedMotion } from './canvas-utils'

export default function WaveEffect() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { size, disconnect } = observeCanvasSize(canvas, ctx)
    const reducedMotion = prefersReducedMotion()

    let animationFrameId = 0
    let time = 0

    const render = () => {
      time += 0.02
      ctx.clearRect(0, 0, size.width, size.height)

      // Draw multiple wave layers
      for (let i = 0; i < 3; i++) {
        drawWaveLayer(ctx, size.width, size.height, time + i * 0.5, 0.005 + i * 0.001, 20 + i * 10, i)
      }

      if (!reducedMotion) animationFrameId = requestAnimationFrame(render)
    }

    const drawWaveLayer = (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      time: number,
      frequency: number,
      amplitude: number,
      colorIndex: number
    ) => {
      ctx.fillStyle = getColorWithOpacity(colorIndex, 0.2)
      ctx.beginPath()
      ctx.moveTo(0, height)

      const step = 10
      for (let x = 0; x <= width; x += step) {
        const y =
          height / 2 +
          Math.sin(x * frequency + time) * amplitude +
          Math.sin(x * frequency * 1.5 + time * 1.2) * amplitude * 0.5
        ctx.lineTo(x, y)
      }

      ctx.lineTo(width, height)
      ctx.closePath()
      ctx.fill()

      // Optional: stroke for better visibility
      ctx.strokeStyle = getColorWithOpacity(colorIndex, 0.4)
      ctx.lineWidth = 1.5
      ctx.stroke()
    }

    const getColorWithOpacity = (index: number, opacity: number) => {
      const colors = [
        'rgba(59, 130, 246,',    // blue
        'rgba(16, 185, 129,',   // green
        'rgba(244, 63, 94,',    // pink
      ]
      return colors[index % colors.length] + `${opacity})`
    }

    render()

    return () => {
      cancelAnimationFrame(animationFrameId)
      disconnect()
    }
  }, [])

  return (
    <div style={styles.container}>
      <canvas ref={canvasRef} style={styles.canvas} />
      <div style={styles.text}>
        <span style={styles.emoji}>🌊</span>
        <span style={styles.label}>Wave Animation</span>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'relative',
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas: {
    width: '100%',
    height: '100%',
  },
  text: {
    position: 'absolute',
    bottom: '40px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
  },
  emoji: {
    fontSize: '48px',
    filter: 'drop-shadow(0 0 20px rgba(59, 130, 246, 0.5))',
  },
  label: {
    fontSize: '16px',
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: 500,
    letterSpacing: '1px',
  },
}
