import { useEffect, useMemo, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import {
  ArrowOutward as ArrowOutwardIcon,
  AutoAwesome as SparkIcon,
  Celebration as CelebrationIcon,
  FavoriteBorder as LoveIcon,
  LensBlur as SpotlightIcon,
  WbTwilight as AuroraIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  Fade,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import FireworksEffect from '../components/effects/FireworksEffect';
import { AuroraEffect, SpotlightGridEffect } from '../components/effects/TrendingEffects';

type ShowcaseId = 'love-letter' | 'aurora-drift' | 'spotlight-grid' | 'finale-burst';

type ShowcaseScene = {
  id: ShowcaseId;
  name: string;
  punchline: string;
  description: string;
  accent: string;
  icon: ReactNode;
  component: ComponentType;
  sourceName: string;
  sourceUrl?: string;
};

function LoveLetterExperience() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (phase !== 1) return;
    const timer = window.setTimeout(() => setPhase(2), 1050);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 2) return;
    const timer = window.setTimeout(() => setPhase(3), 1050);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const steps = [
    {
      label: 'Sealed',
      title: 'A note worth opening',
      body: 'This page should feel warm and easy to understand at a glance.',
    },
    {
      label: 'Opening',
      title: 'No insider language',
      body: 'We keep the message plain so anyone can feel the point without decoding it.',
    },
    {
      label: 'Landing',
      title: 'One clear idea',
      body: 'A good page does not ask people to work harder just to get the story.',
    },
    {
      label: 'Kept',
      title: 'For you, not for insiders',
      body: 'Readable, memorable, and strong enough to share without explanation.',
    },
  ] as const;

  const current = steps[phase];

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 460,
        display: 'grid',
        placeItems: 'center',
        overflow: 'hidden',
        borderRadius: 5,
        background: 'radial-gradient(circle at 20% 20%, rgba(244, 114, 182, 0.20), transparent 28%), radial-gradient(circle at 80% 18%, rgba(34, 211, 238, 0.16), transparent 26%), linear-gradient(145deg, rgba(9, 12, 28, 1), rgba(15, 23, 42, 0.98) 54%, rgba(30, 41, 59, 0.98))',
      }}
    >
      <Box sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(120deg, transparent 0 30%, rgba(255,255,255,0.05) 30% 34%, transparent 34% 100%)', opacity: 0.8 }} />
      <Box
        sx={{
          position: 'relative',
          width: 'min(100%, 540px)',
          p: { xs: 2.5, sm: 3.5 },
          borderRadius: 4,
          color: 'common.white',
          border: '1px solid rgba(255,255,255,0.10)',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.04))',
          boxShadow: '0 32px 90px rgba(0, 0, 0, 0.40)',
          backdropFilter: 'blur(18px)',
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
          <Chip label={`Phase ${phase + 1} / ${steps.length}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.10)', color: 'white' }} />
          <Chip label={current.label} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.10)', color: 'white' }} />
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gap: 1.5,
            p: { xs: 2.5, sm: 3 },
            borderRadius: 4,
            minHeight: 260,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <Typography variant="overline" sx={{ color: 'rgba(255,255,255,0.68)', letterSpacing: '0.2em' }}>
            {current.label}
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1.02 }}>
            {current.title}
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.84)', maxWidth: 420, lineHeight: 1.7 }}>
            {current.body}
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mt: 'auto' }}>
            <Button
              variant="contained"
              onClick={() => setPhase((value) => (value === 0 || value === 3 ? 1 : value))}
              sx={{
                bgcolor: 'white',
                color: '#0f172a',
                fontWeight: 800,
                '&:hover': { bgcolor: 'rgba(255,255,255,0.92)' },
              }}
            >
              {phase === 3 ? 'Read again' : phase === 0 ? 'Open the letter' : 'Keep reading'}
            </Button>
            <Button
              variant="outlined"
              onClick={() => setPhase(0)}
              sx={{
                color: 'white',
                borderColor: 'rgba(255,255,255,0.18)',
                '&:hover': { borderColor: 'rgba(255,255,255,0.38)', bgcolor: 'rgba(255,255,255,0.05)' },
              }}
            >
              Reset
            </Button>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}

const scenes: ShowcaseScene[] = [
  {
    id: 'love-letter',
    name: 'Love Letter',
    punchline: 'A note that feels personal, not technical.',
    description: 'The opening scene turns the page into a human message anyone can read.',
    accent: '#f472b6',
    icon: <LoveIcon sx={{ color: '#f472b6' }} />,
    component: LoveLetterExperience,
    sourceName: 'In-house story scene',
  },
  {
    id: 'aurora-drift',
    name: 'Aurora Drift',
    punchline: 'Soft motion that makes the stage breathe.',
    description: 'A slow color field that sets mood before the user even interacts.',
    accent: '#22d3ee',
    icon: <AuroraIcon sx={{ color: '#22d3ee' }} />,
    component: AuroraEffect,
    sourceName: 'React Bits',
    sourceUrl: 'https://reactbits.dev/backgrounds/aurora',
  },
  {
    id: 'spotlight-grid',
    name: 'Spotlight Grid',
    punchline: 'The pointer turns the surface into a premium glass stage.',
    description: 'A reactive panel that feels alive without needing extra explanation.',
    accent: '#a78bfa',
    icon: <SpotlightIcon sx={{ color: '#a78bfa' }} />,
    component: SpotlightGridEffect,
    sourceName: 'In-house trending demo',
  },
  {
    id: 'finale-burst',
    name: 'Finale Burst',
    punchline: 'A finish that lands like applause.',
    description: 'The ending is built to feel memorable and screenshot-worthy.',
    accent: '#f59e0b',
    icon: <CelebrationIcon sx={{ color: '#f59e0b' }} />,
    component: FireworksEffect,
    sourceName: 'In-house finale demo',
  },
];

const principles = [
  {
    title: 'Readable in one glance',
    body: 'The headline and the scene both explain themselves without IT-only metaphors.',
  },
  {
    title: 'One strong mood',
    body: 'Every section supports the same feeling instead of competing for attention.',
  },
  {
    title: 'Big finish',
    body: 'The last moment should feel like an ending, not another item in a list.',
  },
];

export function DemoEffectsPage() {
  const [selectedScene, setSelectedScene] = useState<ShowcaseId>('love-letter');
  const activeScene = scenes.find((scene) => scene.id === selectedScene) ?? scenes[0];
  const ActiveScene = activeScene.component;
  const activeIndex = scenes.findIndex((scene) => scene.id === activeScene.id);
  const sceneCount = useMemo(() => scenes.length, []);

  const randomScene = () => {
    const next = scenes[Math.floor(Math.random() * scenes.length)];
    if (next) setSelectedScene(next.id);
  };

  return (
    <Box sx={{ display: 'grid', gap: 3, width: '100%', minWidth: 0, overflow: 'hidden' }}>
      <Paper
        variant="outlined"
        sx={{
          position: 'relative',
          overflow: 'hidden',
          p: { xs: 2.5, md: 4 },
          borderRadius: 5,
          color: 'common.white',
          background: 'linear-gradient(135deg, rgba(8, 11, 24, 1), rgba(15, 23, 42, 0.98) 50%, rgba(30, 41, 59, 0.95))',
          boxShadow: '0 30px 100px rgba(15, 23, 42, 0.30)',
        }}
      >
        <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(circle at 18% 18%, rgba(244, 114, 182, 0.16), transparent 22%), radial-gradient(circle at 82% 16%, rgba(34, 211, 238, 0.12), transparent 20%), radial-gradient(circle at 50% 82%, rgba(245, 158, 11, 0.07), transparent 24%)' }} />
        <Stack spacing={3} sx={{ position: 'relative', zIndex: 1 }}>
          <Stack direction={{ xs: 'column', lg: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', lg: 'center' }} gap={3}>
            <Box sx={{ maxWidth: 880 }}>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 1.5 }}>
                <Chip icon={<SparkIcon />} label="Demo Effects / rebuilt" sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.12)' }} />
                <Chip label={`${sceneCount} scenes`} sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.12)' }} />
                <Chip label="Built for non-IT readers" sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.12)' }} />
              </Stack>
              <Typography
                variant="h3"
                component="h1"
                sx={{
                  fontWeight: 950,
                  letterSpacing: '-0.05em',
                  lineHeight: 0.96,
                  mb: 1.5,
                  fontSize: { xs: '2.5rem', sm: '3.4rem', md: '4.6rem' },
                  maxWidth: 980,
                  background: 'linear-gradient(135deg, #ffffff 0%, #fbcfe8 32%, #c4b5fd 64%, #67e8f9 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                A page should feel like an invitation, not a catalog.
              </Typography>
              <Typography
                variant="body1"
                sx={{ color: 'rgba(226, 232, 240, 0.84)', maxWidth: 760, fontSize: { xs: '0.98rem', md: '1.08rem' }, lineHeight: 1.75 }}
              >
                This rebuild drops the noise, keeps one strong idea, and presents it like a release poster:
                immediate, readable, and memorable even for people who never think about code.
              </Typography>
            </Box>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ width: { xs: '100%', sm: 'auto' } }}>
              <Button
                variant="contained"
                size="large"
                onClick={() => setSelectedScene('love-letter')}
                sx={{
                  minWidth: 190,
                  bgcolor: 'white',
                  color: '#0f172a',
                  fontWeight: 800,
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.92)' },
                }}
              >
                Open the letter
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={randomScene}
                endIcon={<ArrowOutwardIcon />}
                sx={{
                  minWidth: 190,
                  color: 'white',
                  borderColor: 'rgba(255,255,255,0.22)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.45)' },
                }}
              >
                Surprise me
              </Button>
            </Stack>
          </Stack>

          <Grid container spacing={1.5}>
            <Grid item xs={12} sm={4}>
              <Paper variant="outlined" sx={{ p: 2.25, height: '100%', borderRadius: 3, bgcolor: 'rgba(15, 23, 42, 0.56)', borderColor: 'rgba(255,255,255,0.10)' }}>
                <Typography variant="overline" sx={{ color: 'rgba(226,232,240,0.72)' }}>Focus</Typography>
                <Typography variant="h4" sx={{ fontWeight: 950, lineHeight: 1, mt: 0.5 }}>One story</Typography>
                <Typography variant="body2" sx={{ color: 'rgba(226,232,240,0.74)', mt: 1.25 }}>
                  Every scene serves the same feeling instead of fighting for space.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Paper variant="outlined" sx={{ p: 2.25, height: '100%', borderRadius: 3, bgcolor: 'rgba(15, 23, 42, 0.56)', borderColor: 'rgba(255,255,255,0.10)' }}>
                <Typography variant="overline" sx={{ color: 'rgba(226,232,240,0.72)' }}>Tone</Typography>
                <Typography variant="h4" sx={{ fontWeight: 950, lineHeight: 1, mt: 0.5 }}>Plain words</Typography>
                <Typography variant="body2" sx={{ color: 'rgba(226,232,240,0.74)', mt: 1.25 }}>
                  No technical jokes, no insider framing, just a clear human message.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Paper variant="outlined" sx={{ p: 2.25, height: '100%', borderRadius: 3, bgcolor: 'rgba(15, 23, 42, 0.56)', borderColor: 'rgba(255,255,255,0.10)' }}>
                <Typography variant="overline" sx={{ color: 'rgba(226,232,240,0.72)' }}>Payoff</Typography>
                <Typography variant="h4" sx={{ fontWeight: 950, lineHeight: 1, mt: 0.5 }}>Strong end</Typography>
                <Typography variant="body2" sx={{ color: 'rgba(226,232,240,0.74)', mt: 1.25 }}>
                  The last moment should feel like a screenshot, not a shrug.
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      </Paper>

      <Grid container spacing={3} sx={{ width: '100%', minWidth: 0, alignItems: 'stretch' }}>
        <Grid item xs={12} lg={4} sx={{ minWidth: 0 }}>
          <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 4 }}>
              <Typography variant="overline" sx={{ color: 'text.secondary' }}>Why this rebuild holds up</Typography>
              <Typography variant="h6" sx={{ fontWeight: 900, mb: 1 }}>We stopped treating the page like a list.</Typography>
              <Stack spacing={1.5}>
                {principles.map((principle) => (
                  <Paper key={principle.title} variant="outlined" sx={{ p: 1.75, borderRadius: 3, bgcolor: 'background.default' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 850 }}>{principle.title}</Typography>
                    <Typography variant="body2" color="text.secondary">{principle.body}</Typography>
                  </Paper>
                ))}
              </Stack>
            </Paper>

            <Paper
              variant="outlined"
              sx={{
                p: 2.5,
                borderRadius: 4,
                color: 'common.white',
                background: `linear-gradient(145deg, ${activeScene.accent}22, rgba(15, 23, 42, 0.95))`,
                borderColor: `${activeScene.accent}55`,
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25 }}>
                <Typography variant="h6" sx={{ fontWeight: 900, flexGrow: 1 }}>{activeScene.name}</Typography>
                <Chip label={`0${activeIndex + 1}`} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: 'white' }} />
              </Stack>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.82)', mb: 1.5 }}>{activeScene.description}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 800, color: 'white' }}>{activeScene.punchline}</Typography>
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
                borderRadius: 4,
                minWidth: 0,
              }}
              aria-live="polite"
            >
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5, flexWrap: 'wrap' }}>
                  <Typography variant="h6" sx={{ fontWeight: 900 }}>{activeScene.name}</Typography>
                  <Chip label={activeScene.sourceName} size="small" />
                  <Chip label={`${activeIndex + 1} / ${sceneCount}`} size="small" variant="outlined" />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere', maxWidth: 780 }}>
                  {activeScene.punchline}
                </Typography>
              </Box>

              {activeScene.sourceUrl ? (
                <Button href={activeScene.sourceUrl} target="_blank" rel="noopener noreferrer" endIcon={<ArrowOutwardIcon />} size="small" sx={{ flexShrink: 0 }}>
                  Open source
                </Button>
              ) : (
                <Chip label="In-house scene" size="small" variant="outlined" />
              )}
            </Paper>

            <Fade in key={selectedScene} timeout={450}>
              <Paper
                data-testid="effect-preview"
                sx={{
                  position: 'relative',
                  overflow: 'hidden',
                  minHeight: { xs: 460, md: 700 },
                  borderRadius: 5,
                  boxShadow: (theme) => theme.shadows[8],
                  background: `radial-gradient(circle at 20% 18%, ${activeScene.accent}34, transparent 26%), radial-gradient(circle at 82% 16%, rgba(255,255,255,0.10), transparent 22%), linear-gradient(135deg, #07111f 0%, #101b38 45%, #1c1438 100%)`,
                  border: `1px solid ${activeScene.accent}30`,
                }}
              >
                <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(120deg, transparent 0 30%, rgba(255,255,255,0.06) 30% 33%, transparent 33% 100%)' }} />
                <Box sx={{ position: 'relative', zIndex: 1, width: '100%', height: '100%', display: 'grid', placeItems: 'center', p: { xs: 1.5, md: 2 } }}>
                  <ActiveScene />
                </Box>
              </Paper>
            </Fade>
          </Stack>
        </Grid>
      </Grid>

      <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={1.5}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 900 }}>Choose the chapter</Typography>
            <Typography variant="body2" color="text.secondary">Each row is a different mood, but the same story.</Typography>
          </Box>
          <Chip label={`${sceneCount} moments`} color="primary" variant="outlined" />
        </Stack>

        <Stack spacing={1.5}>
          {scenes.map((scene, index) => {
            const selected = selectedScene === scene.id;
            return (
              <Paper
                key={scene.id}
                component="button"
                type="button"
                data-testid={`mode-${scene.id}`}
                aria-current={selected ? 'true' : undefined}
                onClick={() => setSelectedScene(scene.id)}
                variant="outlined"
                sx={{
                  width: '100%',
                  textAlign: 'left',
                  p: 0,
                  borderRadius: 4,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  color: 'inherit',
                  transition: 'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
                  borderColor: selected ? `${scene.accent}AA` : 'divider',
                  boxShadow: selected ? `0 20px 52px ${scene.accent}24` : 'none',
                  background: selected ? `linear-gradient(180deg, ${scene.accent}10, rgba(255,255,255,0.98))` : undefined,
                  bgcolor: selected ? undefined : 'background.paper',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    borderColor: `${scene.accent}77`,
                    boxShadow: `0 18px 48px ${scene.accent}16`,
                  },
                }}
              >
                <Box sx={{ p: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '88px 1fr 180px' }, gap: 1.5, alignItems: 'center', minHeight: 132 }}>
                  <Stack direction="row" spacing={1.75} alignItems="center" sx={{ minWidth: 0 }}>
                    <Box sx={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 2, bgcolor: `${scene.accent}18`, flexShrink: 0 }}>
                      {scene.icon}
                    </Box>
                    <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.15 }}>{scene.name}</Typography>
                      <Typography variant="caption" color="text.secondary">Moment {index + 1}</Typography>
                    </Box>
                  </Stack>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle1" sx={{ display: { xs: 'none', md: 'block' }, fontWeight: 900, lineHeight: 1.15 }}>{scene.name}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 760 }}>
                      {scene.punchline}
                    </Typography>
                  </Box>

                  <Stack direction="row" justifyContent={{ xs: 'flex-start', md: 'flex-end' }} alignItems="center" spacing={1.5}>
                    <Chip label={`0${index + 1}`} size="small" sx={{ fontWeight: 800 }} />
                    <Typography variant="caption" sx={{ color: selected ? scene.accent : 'text.secondary', fontWeight: 800 }}>
                      {selected ? 'Selected' : 'Open scene'}
                    </Typography>
                  </Stack>
                </Box>
              </Paper>
            );
          })}
        </Stack>
      </Box>
    </Box>
  );
}

