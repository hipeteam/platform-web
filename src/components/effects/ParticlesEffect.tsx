import { useEffect, useRef } from 'react'
import { observeCanvasSize, prefersReducedMotion } from './canvas-utils'

export default function ParticlesEffect() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { size, disconnect } = observeCanvasSize(canvas, ctx)
    const reducedMotion = prefersReducedMotion()

    let animationFrameId = 0
    const particles: Particle[] = []

    const particleCount = 100

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle(size.width, size.height))
    }

    const render = () => {
      ctx.fillStyle = 'rgba(26, 26, 46, 0.2)'
      ctx.fillRect(0, 0, size.width, size.height)

      particles.forEach((p) => {
        p.update(size.width, size.height)
        p.draw(ctx)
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
        <span style={styles.emoji}>✨</span>
        <span style={styles.label}>Floating Particles</span>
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
    filter: 'drop-shadow(0 0 20px rgba(155, 205, 255, 0.5))',
  },
  label: {
    fontSize: '16px',
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: 500,
    letterSpacing: '1px',
  },
}

class Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  color: string
  alpha: number

  constructor(width: number, height: number) {
    this.x = Math.random() * width
    this.y = Math.random() * height
    this.radius = Math.random() * 2 + 1
    this.color = `hsla(${Math.random() * 360}, 60%, ${Math.random() * 30 + 50}%, 0.8)`
    this.vx = (Math.random() - 0.5) * 0.3
    this.vy = (Math.random() - 0.5) * 0.3
    this.alpha = Math.random() * 0.6 + 0.2
  }

  update(width: number, height: number) {
    this.x += this.vx
    this.y += this.vy

    // Bounce off walls
    if (this.x < 0 || this.x > width) this.vx *= -1
    if (this.y < 0 || this.y > height) this.vy *= -1

    // Gentle drift
    this.vx += (Math.random() - 0.5) * 0.02
    this.vy += (Math.random() - 0.5) * 0.02
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save()
    ctx.globalAlpha = this.alpha
    ctx.fillStyle = this.color
    ctx.beginPath()
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2)
    ctx.fill()

    // Glow
    const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius * 3)
    gradient.addColorStop(0, this.color)
    gradient.addColorStop(1, 'transparent')
    ctx.fillStyle = gradient
    ctx.fill()
    ctx.restore()
  }
}
