import { useEffect, useRef } from 'react'
import { observeCanvasSize, prefersReducedMotion } from './canvas-utils'

export default function HeartEffect() {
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

    const heartPoints: { x: number; y: number; vx: number; vy: number; size: number; color: string }[] = []

    const heartShape = (t: number) => {
      const x = 16 * Math.pow(Math.sin(t), 3)
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
      return { x, y }
    }

    for (let i = 0; i < 100; i++) {
      const t = (Math.PI * 2 * i) / 100
      const pos = heartShape(t)
      heartPoints.push({
        x: pos.x * 8,
        y: pos.y * 8,
        vx: 0,
        vy: 0,
        size: Math.random() * 3 + 2,
        color: `hsla(${330 + Math.random() * 30}, 100%, ${50 + Math.random() * 20}%, 0.8)`,
      })
    }

    const render = () => {
      time += 0.02
      ctx.fillStyle = 'rgba(26, 26, 46, 0.2)'
      ctx.fillRect(0, 0, size.width, size.height)

      const centerX = size.width / 2
      const centerY = size.height / 2

      heartPoints.forEach((point, i) => {
        const beat = 1 + 0.15 * Math.sin(time * 3 + i * 0.1)
        const x = centerX + point.x * beat
        const y = centerY + point.y * beat

        ctx.beginPath()
        ctx.arc(x, y, point.size * beat, 0, Math.PI * 2)
        ctx.fillStyle = point.color
        ctx.fill()

        const glow = ctx.createRadialGradient(x, y, 0, x, y, point.size * beat * 2)
        glow.addColorStop(0, point.color)
        glow.addColorStop(1, 'transparent')
        ctx.fillStyle = glow
        ctx.fill()
      })

      if (!reducedMotion) animationFrameId = requestAnimationFrame(render)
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
        <span style={styles.emoji}>💖</span>
        <span style={styles.label}>Heart Animation</span>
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
    filter: 'drop-shadow(0 0 20px rgba(244, 114, 182, 0.5))',
  },
  label: {
    fontSize: '16px',
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: 500,
    letterSpacing: '1px',
  },
}
