import { useEffect, useMemo, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import {
  Box, Button, Chip, Fade, Grid, Paper, Stack, Typography,
} from '@mui/material';
import {
  Celebration as CelebrationIcon,
  Launch as LaunchIcon,
  LensBlur as SpotlightIcon,
  Palette as StoryIcon,
  Public as MeteorIcon,
  WbTwilight as AuroraIcon,
} from '@mui/icons-material';
import FireworksEffect from '../components/effects/FireworksEffect';
import { AuroraEffect, SpotlightGridEffect } from '../components/effects/TrendingEffects';

type SceneCategory = 'Story' | 'Motion' | 'Finale';

type SceneDefinition = {
  id: string;
  name: string;
  category: SceneCategory;
  eyebrow: string;
  description: string;
  summary: string;
  icon: ReactNode;
  accent: string;
  component: ComponentType;
  sourceName: string;
  sourceUrl?: string;
};

function LoveLetterExperience() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (phase !== 1) return;
    const timer = window.setTimeout(() => setPhase(2), 1100);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 2) return;
    const timer = window.setTimeout(() => setPhase(3), 1100);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const title = phase === 0 ? 'Open the letter' : phase === 1 ? 'Why this page exists' : phase === 2 ? 'What you should feel' : 'The final line';
  const body =
    phase === 0
      ? 'This page should feel simple on the first glance.'
      : phase === 1
        ? 'I wanted one page that explains itself without insider language or technical jokes.'
        : phase === 2
          ? 'Each scene now has a clear job: one to set the mood, one to pull focus, one to finish strong.'
          : 'For you, not for insiders. Easy to read, easy to share, easy to remember.';

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        width: '100%',
        height: '100%',
        minHeight: 420,
        p: { xs: 2, sm: 3 },
        borderRadius: 4,
        color: 'common.white',
        background: 'linear-gradient(160deg, rgba(17, 24, 39, 0.98), rgba(30, 41, 59, 0.96) 55%, rgba(15, 23, 42, 0.98))',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 28px 90px rgba(15, 23, 42, 0.45)',
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Chip label="Letter / 3 steps" size="small" sx={{ bgcolor: 'rgba(255,255,255,0.1)', color: 'white' }} />
        <Chip label={phase === 3 ? 'Complete' : 'In progress'} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.1)', color: 'white' }} />
      </Stack>

      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          display: 'grid',
          gap: 1.5,
          p: { xs: 2, sm: 3 },
          borderRadius: 3,
          minHeight: 260,
          background:
            'radial-gradient(circle at 20% 20%, rgba(244, 114, 182, 0.22), transparent 28%), radial-gradient(circle at 80% 20%, rgba(34, 211, 238, 0.18), transparent 28%), linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(120deg, transparent 0 28%, rgba(255,255,255,0.06) 28% 31%, transparent 31% 100%)', opacity: 0.5 }} />
        <Typography variant="overline" sx={{ color: 'rgba(255,255,255,0.72)' }}>
          {title}
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.03em', position: 'relative', zIndex: 1 }}>
          A page that explains itself.
        </Typography>
        <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.8)', maxWidth: 580, position: 'relative', zIndex: 1 }}>
          {body}
        </Typography>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 'auto', position: 'relative', zIndex: 1 }}>
          <Button
            variant="contained"
            onClick={() => setPhase((current) => (current === 0 || current === 3 ? 1 : current))}
            sx={{ bgcolor: 'white', color: '#0f172a', '&:hover': { bgcolor: 'rgba(255,255,255,0.92)' } }}
          >
            {phase === 3 ? 'Read again' : phase === 0 ? 'Open letter' : 'Keep reading'}
          </Button>
          <Button
            variant="outlined"
            onClick={() => setPhase(0)}
            sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.2)', '&:hover': { borderColor: 'rgba(255,255,255,0.4)', bgcolor: 'rgba(255,255,255,0.06)' } }}
          >
            Reset
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}

const scenes: SceneDefinition[] = [
  {
    id: 'love-letter',
    name: 'Love Letter',
    category: 'Story',
    eyebrow: 'Plain language first',
    description: 'A three-step message that anyone can read without knowing the backstory.',
    summary: 'A clear story with a gentle build and a final line worth sharing.',
    icon: <StoryIcon sx={{ color: '#f472b6' }} />,
    accent: '#f472b6',
    component: LoveLetterExperience,
    sourceName: 'In-house story scene',
  },
  {
    id: 'aurora',
    name: 'Aurora Glow',
    category: 'Motion',
    eyebrow: 'Premium atmosphere',
    description: 'Layered color fields that make the page feel alive before anyone clicks.',
    summary: 'Soft motion that frames the story instead of competing with it.',
    icon: <AuroraIcon sx={{ color: '#22d3ee' }} />,
    accent: '#22d3ee',
    component: AuroraEffect,
    sourceName: 'React Bits',
    sourceUrl: 'https://reactbits.dev/backgrounds/aurora',
  },
  {
    id: 'spotlight-grid',
    name: 'Spotlight Grid',
    category: 'Motion',
    eyebrow: 'Interactive focus',
    description: 'A glass grid that blooms under the pointer like a modern product hero.',
    summary: 'The cursor turns the surface into a clear focal point.',
    icon: <SpotlightIcon sx={{ color: '#f0abfc' }} />,
    accent: '#f0abfc',
    component: SpotlightGridEffect,
    sourceName: 'In-house trending demo',
  },
  {
    id: 'fireworks',
    name: 'Finale Burst',
    category: 'Finale',
    eyebrow: 'Big payoff',
    description: 'A celebration scene for the moment the message lands.',
    summary: 'The finish line, built to feel like a screenshot moment.',
    icon: <CelebrationIcon sx={{ color: '#f59e0b' }} />,
    accent: '#f59e0b',
    component: FireworksEffect,
    sourceName: 'In-house finale demo',
  },
];

const categoryMeta: Record<SceneCategory, { label: string; summary: string; accent: string }> = {
  Story: {
    label: 'Story',
    summary: 'Clear language and a human message first.',
    accent: '#f472b6',
  },
  Motion: {
    label: 'Motion',
    summary: 'Premium visual scenes that keep the page alive.',
    accent: '#22d3ee',
  },
  Finale: {
    label: 'Finale',
    summary: 'A strong finish that makes the page memorable.',
    accent: '#f59e0b',
  },
};

const principles = [
  {
    title: 'One job per scene',
    body: 'Each scene exists for a single reason, so it is easier to understand and easier to remember.',
  },
  {
    title: 'Plain language first',
    body: 'Nobody has to know the code metaphors to get the point.',
  },
  {
    title: 'Finish with a payoff',
    body: 'The last thing people see should feel like a natural ending, not just another animation loop.',
  },
];

const sceneOrder: SceneCategory[] = ['Story', 'Motion', 'Finale'];

export function DemoEffectsPage() {
  const [selectedScene, setSelectedScene] = useState('spotlight-grid');
  const activeScene = scenes.find((scene) => scene.id === selectedScene) ?? scenes[0];
  const ActiveScene = activeScene.component;
  const activeIndex = scenes.findIndex((scene) => scene.id === activeScene.id);

  const sceneCounts = useMemo(
    () =>
      sceneOrder.reduce<Record<SceneCategory, number>>((acc, category) => {
        acc[category] = scenes.filter((scene) => scene.category === category).length;
        return acc;
      }, { Story: 0, Motion: 0, Finale: 0 }),
    [],
  );

  const randomScene = () => {
    const next = scenes[Math.floor(Math.random() * scenes.length)];
    if (next) setSelectedScene(next.id);
  };

  const activeMeta = categoryMeta[activeScene.category];

  return (
    <Box sx={{ display: 'grid', gap: 3, minWidth: 0, width: '100%', overflow: 'hidden' }}>
      <Paper
        variant="outlined"
        sx={{
          position: 'relative',
          overflow: 'hidden',
          p: { xs: 2.5, md: 4 },
          borderRadius: 4,
          color: 'common.white',
          background: 'linear-gradient(135deg, rgba(15,23,42,0.98), rgba(30,41,59,0.96) 55%, rgba(17,24,39,0.98))',
          boxShadow: '0 24px 80px rgba(15,23,42,0.22)',
        }}
      >
        <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(circle at 18% 25%, rgba(244, 114, 182, 0.16), transparent 22%), radial-gradient(circle at 82% 18%, rgba(34, 211, 238, 0.14), transparent 20%), radial-gradient(circle at 60% 82%, rgba(245, 158, 11, 0.08), transparent 24%)' }} />
        <Stack spacing={3} sx={{ position: 'relative', zIndex: 1 }}>
          <Stack direction={{ xs: 'column', lg: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', lg: 'center' }} gap={3}>
            <Box sx={{ maxWidth: 900 }}>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 900, letterSpacing: '-0.04em', mb: 1 }}>
                Demo Effects
              </Typography>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 1.5 }}>
                <Chip label="One strong page" sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.12)' }} variant="outlined" />
                <Chip label={`${scenes.length} scenes`} sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.12)' }} variant="outlined" />
                <Chip label="Plain language" sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.12)' }} variant="outlined" />
              </Stack>
              <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1, mb: 1.5, fontSize: { xs: '2.2rem', sm: '3rem', md: '3.65rem' }, maxWidth: 840 }}>
                A page that feels like a message, not a catalog.
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(226,232,240,0.82)', maxWidth: 760, fontSize: { xs: '0.98rem', md: '1.05rem' }, lineHeight: 1.7 }}>
                We cut the weak pieces, keep only the scenes that carry real weight, and make the love story readable even if the visitor never thinks about code.
              </Typography>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ width: { xs: '100%', sm: 'auto' } }}>
              <Button onClick={() => setSelectedScene('love-letter')} variant="contained" size="large" sx={{ minWidth: 180, bgcolor: 'white', color: '#0f172a', '&:hover': { bgcolor: 'rgba(255,255,255,0.92)' } }}>
                Open letter
              </Button>
              <Button onClick={randomScene} variant="outlined" size="large" sx={{ minWidth: 180, color: 'white', borderColor: 'rgba(255,255,255,0.22)', '&:hover': { bgcolor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.45)' } }}>
                Surprise me
              </Button>
            </Stack>
          </Stack>

          <Grid container spacing={1.5}>
            <Grid item xs={12} sm={4}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%', borderRadius: 3, bgcolor: 'rgba(15, 23, 42, 0.55)', borderColor: 'rgba(255,255,255,0.1)' }}>
                <Typography variant="overline" sx={{ color: 'rgba(226,232,240,0.7)' }}>Scenes</Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, lineHeight: 1, mt: 0.5 }}>{scenes.length}</Typography>
                <Typography variant="body2" sx={{ color: 'rgba(226,232,240,0.72)', mt: 1 }}>Only the pages that feel strong enough to keep.</Typography>
              </Paper>
            </Grid>
            {sceneOrder.map((category) => (
              <Grid item xs={12} sm={4} key={category}>
                <Paper variant="outlined" sx={{ p: 2, height: '100%', borderRadius: 3, bgcolor: 'rgba(15, 23, 42, 0.55)', borderColor: 'rgba(255,255,255,0.1)' }}>
                  <Typography variant="overline" sx={{ color: 'rgba(226,232,240,0.7)' }}>{categoryMeta[category].label}</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 900, lineHeight: 1, mt: 0.5 }}>{sceneCounts[category]}</Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(226,232,240,0.72)', mt: 1 }}>{categoryMeta[category].summary}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Stack>
      </Paper>

      <Grid container spacing={3} sx={{ width: '100%', minWidth: 0, alignItems: 'stretch' }}>
        <Grid item xs={12} lg={4} sx={{ minWidth: 0 }}>
          <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
              <Typography variant="overline" sx={{ color: 'text.secondary' }}>Why this feels better</Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>The page has a clear job now</Typography>
              <Stack spacing={1.5}>
                {principles.map((principle) => (
                  <Paper key={principle.title} variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{principle.title}</Typography>
                    <Typography variant="body2" color="text.secondary">{principle.body}</Typography>
                  </Paper>
                ))}
              </Stack>
            </Paper>

            <Paper
              variant="outlined"
              sx={{
                p: 2.5,
                borderRadius: 3,
                color: 'common.white',
                background: `linear-gradient(145deg, ${activeMeta.accent}22, rgba(15, 23, 42, 0.95))`,
                borderColor: `${activeMeta.accent}55`,
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25 }}>
                <Typography variant="h6" sx={{ fontWeight: 850, flexGrow: 1 }}>{activeScene.name}</Typography>
                <Chip label={activeScene.category} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: 'white' }} />
              </Stack>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', mb: 1.5 }}>{activeScene.description}</Typography>
              <Stack spacing={1}>
                <Box>
                  <Typography variant="caption" sx={{ textTransform: 'uppercase', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.68)' }}>Eyebrow</Typography>
                  <Typography variant="body2" sx={{ color: 'white' }}>{activeScene.eyebrow}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ textTransform: 'uppercase', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.68)' }}>Summary</Typography>
                  <Typography variant="body2" sx={{ color: 'white' }}>{activeScene.summary}</Typography>
                </Box>
              </Stack>
            </Paper>
          </Stack>
        </Grid>

        <Grid item xs={12} lg={8} sx={{ minWidth: 0 }}>
          <Stack spacing={2}>
            <Paper
              variant="outlined"
              sx={{
                p: { xs: 2, md: 2.5 },
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'space-between',
                gap: 1.5,
                borderRadius: 3,
                minWidth: 0,
              }}
              aria-live="polite"
            >
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5, flexWrap: 'wrap' }}>
                  <Typography variant="h6" sx={{ fontWeight: 850 }}>{activeScene.name}</Typography>
                  <Chip label={activeScene.category} size="small" />
                  <Chip label={`${activeIndex + 1} / ${scenes.length}`} size="small" variant="outlined" />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere', maxWidth: 760 }}>
                  {activeScene.description}
                </Typography>
              </Box>
              {activeScene.sourceUrl ? (
                <Button href={activeScene.sourceUrl} target="_blank" rel="noopener noreferrer" endIcon={<LaunchIcon />} size="small" sx={{ flexShrink: 0 }}>
                  Inspired by {activeScene.sourceName}
                </Button>
              ) : (
                <Chip label={activeScene.sourceName} size="small" variant="outlined" />
              )}
            </Paper>

            <Fade in key={selectedScene} timeout={450}>
              <Paper
                data-testid="effect-preview"
                sx={{
                  height: { xs: 430, sm: 520, lg: 640 },
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  position: 'relative',
                  background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
                  borderRadius: 3,
                  boxShadow: (theme) => theme.shadows[6],
                }}
              >
                <ActiveScene />
              </Paper>
            </Fade>
          </Stack>
        </Grid>
      </Grid>

      <Box id="scene-rail" sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={1.5}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 850 }}>Choose a chapter</Typography>
            <Typography variant="body2" color="text.secondary">Four scenes only. Each one has a reason to stay.</Typography>
          </Box>
          <Chip label={`${scenes.length} scenes`} color="primary" variant="outlined" />
        </Stack>

        <Grid container spacing={2} sx={{ width: '100%', minWidth: 0 }}>
          {scenes.map((scene, index) => {
            const selected = selectedScene === scene.id;
            return (
              <Grid key={scene.id} item xs={12} sm={6} sx={{ minWidth: 0 }}>
                <Paper
                  component="button"
                  type="button"
                  data-testid={`effect-option-${scene.id}`}
                  aria-current={selected ? 'true' : undefined}
                  onClick={() => setSelectedScene(scene.id)}
                  variant="outlined"
                  sx={{
                    width: '100%',
                    textAlign: 'left',
                    p: 0,
                    borderRadius: 3,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    color: 'inherit',
                    transition: 'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
                    borderColor: selected ? `${scene.accent}99` : 'divider',
                    boxShadow: selected ? `0 18px 48px ${scene.accent}26` : 'none',
                    background: selected ? `linear-gradient(180deg, ${scene.accent}12, rgba(255,255,255,0.98))` : undefined,
                    bgcolor: selected ? undefined : 'background.paper',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      borderColor: `${scene.accent}77`,
                      boxShadow: `0 18px 48px ${scene.accent}18`,
                    },
                  }}
                >
                  <Box sx={{ p: 2.25, display: 'grid', gap: 1.4, minHeight: 210 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1.5}>
                      <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
                        <Box sx={{ display: 'grid', placeItems: 'center', width: 38, height: 38, borderRadius: 2, bgcolor: `${scene.accent}18`, flexShrink: 0 }}>
                          {scene.icon}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle1" component="div" sx={{ fontWeight: 850, lineHeight: 1.2 }}>{scene.name}</Typography>
                          <Typography variant="caption" color="text.secondary">Chapter {index + 1}</Typography>
                        </Box>
                      </Stack>
                      <Chip label={scene.category} size="small" sx={{ flexShrink: 0 }} />
                    </Stack>

                    <Typography variant="body2" color="text.secondary" sx={{ minHeight: 48, overflowWrap: 'anywhere' }}>
                      {scene.summary}
                    </Typography>

                    <Typography variant="body2" sx={{ fontWeight: 700, color: selected ? 'text.primary' : 'text.secondary', overflowWrap: 'anywhere' }}>
                      {scene.eyebrow}
                    </Typography>

                    <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} sx={{ mt: 'auto' }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{scene.sourceName}</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: selected ? scene.accent : 'text.secondary' }}>
                        {selected ? 'Selected' : 'Open chapter'}
                      </Typography>
                    </Stack>
                  </Box>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </Box>
    </Box>
  );
}

