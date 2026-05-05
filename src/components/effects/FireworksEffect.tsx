import { useEffect, useRef } from 'react'

export default function FireworksEffect() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight
    const canvasHeight = canvas.height

    let animationFrameId: number
    const particles: Particle[] = []
    const fireworks: Firework[] = []

    class Particle {
      x: number
      y: number
      vx: number
      vy: number
      alpha: number
      color: string
      decay: number

      constructor(x: number, y: number, color: string) {
        this.x = x
        this.y = y
        this.color = color
        this.alpha = 1
        this.decay = Math.random() * 0.015 + 0.005
        const angle = Math.random() * Math.PI * 2
        const speed = Math.random() * 4 + 2
        this.vx = Math.cos(angle) * speed
        this.vy = Math.sin(angle) * speed
      }

      update() {
        this.x += this.vx
        this.y += this.vy
        this.vy += 0.05
        this.alpha -= this.decay
      }

      draw(ctx: CanvasRenderingContext2D) {
        ctx.save()
        ctx.globalAlpha = this.alpha
        ctx.fillStyle = this.color
        ctx.beginPath()
        ctx.arc(this.x, this.y, 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }

    class Firework {
      x: number
      y: number
      targetY: number
      vy: number
      color: string
      exploded: boolean

        constructor(x: number, targetY: number, color: string) {
          this.x = x
          this.y = canvasHeight
          this.targetY = targetY

        this.color = color
        this.vy = -Math.random() * 3 - 8
        this.exploded = false
      }

      update() {
        this.y += this.vy
        this.vy += 0.15

        if (this.vy >= 0 || this.y <= this.targetY) {
          this.exploded = true
          for (let i = 0; i < 80; i++) {
            particles.push(new Particle(this.x, this.y, this.color))
          }
        }
      }

      draw(ctx: CanvasRenderingContext2D) {
        ctx.fillStyle = this.color
        ctx.beginPath()
        ctx.arc(this.x, this.y, 3, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const colors = ['#ff0040', '#ff0080', '#ff00ff', '#bf00ff', '#8000ff', '#00ffff', '#00ff80', '#ffff00', '#ff8000']

    let frame = 0
    const render = () => {
      frame++
      ctx.fillStyle = 'rgba(26, 26, 46, 0.2)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      if (frame % 40 === 0) {
        const x = Math.random() * canvas.width
        const targetY = Math.random() * (canvas.height * 0.5)
        const color = colors[Math.floor(Math.random() * colors.length)]
        fireworks.push(new Firework(x, targetY, color))
      }

      for (let i = fireworks.length - 1; i >= 0; i--) {
        fireworks[i].update()
        fireworks[i].draw(ctx)
        if (fireworks[i].exploded) {
          fireworks.splice(i, 1)
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update()
        particles[i].draw(ctx)
        if (particles[i].alpha <= 0) {
          particles.splice(i, 1)
        }
      }

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return (
    <div style={styles.container}>
      <canvas ref={canvasRef} style={styles.canvas} />
      <div style={styles.text}>
        <span style={styles.emoji}>🎆</span>
        <span style={styles.label}>Fireworks</span>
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
    filter: 'drop-shadow(0 0 20px rgba(255, 255, 0, 0.5))',
  },
  label: {
    fontSize: '16px',
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: 500,
    letterSpacing: '1px',
  },
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  alpha: number
  color: string
  decay: number
  update: () => void
  draw: (ctx: CanvasRenderingContext2D) => void
}

interface Firework {
  x: number
  y: number
  targetY: number
  vy: number
  color: string
  exploded: boolean
  update: () => void
  draw: (ctx: CanvasRenderingContext2D) => void
}
