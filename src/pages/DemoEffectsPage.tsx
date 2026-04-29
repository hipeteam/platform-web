import { useState } from 'react'
import { colors, borderRadius, spacing, transitions } from '../styles/theme'
import HeartEffect from '../components/effects/HeartEffect'
import FireworksEffect from '../components/effects/FireworksEffect'
import ParticlesEffect from '../components/effects/ParticlesEffect'
import WaveEffect from '../components/effects/WaveEffect'

const effects = [
  { id: 'heart', name: 'Heart Animation', icon: '❤️', component: HeartEffect },
  { id: 'fireworks', name: 'Fireworks', icon: '🎆', component: FireworksEffect },
  { id: 'particles', name: 'Floating Particles', icon: '✨', component: ParticlesEffect },
  { id: 'wave', name: 'Wave Animation', icon: '🌊', component: WaveEffect },
]

export function DemoEffectsPage() {
  const [selectedEffect, setSelectedEffect] = useState<string>('heart')

  const ActiveEffect = effects.find(e => e.id === selectedEffect)?.component || HeartEffect

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>🎨 Demo Effects</h1>
        <p style={styles.subtitle}>Collection of trending animations</p>
      </div>

      <div style={styles.content}>
        <div style={styles.sidebar}>
          <div style={styles.effectList}>
            {effects.map((effect) => (
              <button
                key={effect.id}
                onClick={() => setSelectedEffect(effect.id)}
                style={{
                  ...styles.effectButton,
                  ...(selectedEffect === effect.id ? styles.effectButtonActive : {}),
                }}
              >
                <span style={styles.effectIcon}>{effect.icon}</span>
                <span style={styles.effectName}>{effect.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={styles.displayArea}>
          <ActiveEffect />
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: `linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)`,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  header: {
    padding: `${spacing.xl} ${spacing['2xl']}`,
    borderBottom: `1px solid rgba(255, 255, 255, 0.1)`,
  },
  title: {
    fontSize: '28px',
    fontWeight: 700,
    color: '#fff',
    margin: 0,
    background: 'linear-gradient(135deg, #f472b6 0%, #a78bfa 50%, #60a5fa 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  },
  subtitle: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.6)',
    margin: `${spacing.xs} 0 0 0`,
  },
  content: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
    minHeight: '600px',
    height: 'calc(100vh - 200px)',
  },
  sidebar: {
    width: '280px',
    borderRight: `1px solid rgba(255, 255, 255, 0.1)`,
    padding: spacing.lg,
    overflowY: 'auto' as const,
  },
  effectList: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.sm,
  },
  effectButton: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.md,
    padding: `${spacing.md} ${spacing.lg}`,
    background: 'transparent',
    border: `1px solid rgba(255, 255, 255, 0.1)`,
    borderRadius: borderRadius.lg,
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: `all ${transitions.fast}`,
    textAlign: 'left' as const,
  },
  effectButtonActive: {
    background: 'rgba(167, 139, 250, 0.2)',
    border: '1px solid rgba(167, 139, 250, 0.3)',
    color: '#fff',
  },
  effectIcon: {
    fontSize: '20px',
  },
  effectName: {
    flex: 1,
  },
  displayArea: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative' as const,
  },
}
