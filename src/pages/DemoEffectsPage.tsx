import { useMemo, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import {
  Box, Button, Chip, Fade, Grid, Paper, Stack, Typography,
} from '@mui/material';
import {
  AutoAwesome as AutoAwesomeIcon, BlurOn as AuroraIcon, Celebration as CelebrationIcon,
  Code as CodeIcon, FavoriteBorder as LoveIcon, Merge as MergeIcon, Terminal as TerminalIcon,
  Favorite as FavoriteIcon, Grain as DotFieldIcon, Launch as LaunchIcon,
  LensBlur as OrbIcon, Palette as PaletteIcon, Public as MeteorIcon, Waves as WavesIcon,
} from '@mui/icons-material';
import FireworksEffect from '../components/effects/FireworksEffect';
import { CodeConfessionEffect, GitLoveStoryEffect, LoveCompilerEffect, MatrixHeartEffect } from '../components/effects/LoveCodeEffects';
import HeartEffect from '../components/effects/HeartEffect';
import ParticlesEffect from '../components/effects/ParticlesEffect';
import { AuroraEffect, DotFieldEffect, MeteorEffect, SpotlightGridEffect as OrbEffect } from '../components/effects/TrendingEffects';
import WaveEffect from '../components/effects/WaveEffect';

type EffectCategory = 'Love Code' | 'Canvas' | 'Trending';


type SceneBeat = {
  id: string;
  label: string;
  summary: string;
};

type EffectDefinition = {
  id: string;
  name: string;
  category: EffectCategory;
  description: string;
  story: string;
  hook: string;
  payoff: string;
  icon: ReactNode;
  component: ComponentType;
  sourceName: string;
  sourceUrl?: string;
};

const effects: EffectDefinition[] = [
  {
    id: 'code-confession',
    name: 'love.exe Terminal',
    category: 'Love Code',
    description: 'Run a terminal program that reveals a developer-style confession line by line.',
    story: 'The scene opens like a hidden app and then turns the shell prompt into a confession.',
    hook: 'Instantly readable for anyone who has ever used a terminal.',
    payoff: 'A final line that feels like a private message, not a component demo.',
    icon: <TerminalIcon sx={{ color: '#f472b6' }} />, 
    component: CodeConfessionEffect,
    sourceName: 'Awesome Love Code',
    sourceUrl: 'https://github.com/sun0225SUN/Awesome-Love-Code',
  },
  {
    id: 'matrix-heart',
    name: 'Matrix Heart',
    category: 'Love Code',
    description: 'Compile a neon heart inside a rain of code, booleans and forever loops.',
    story: 'A familiar hacker visual becomes a reveal, so the scene feels both technical and emotional.',
    hook: 'The green code rain makes it feel like a movie scene immediately.',
    payoff: 'The heart only becomes real after the user triggers it.',
    icon: <CodeIcon sx={{ color: '#4ade80' }} />,
    component: MatrixHeartEffect,
    sourceName: 'Declaration of Love',
    sourceUrl: 'https://github.com/Jacqquard/DeclarationOfLove',
  },
  {
    id: 'love-compiler',
    name: 'Love Compiler',
    category: 'Love Code',
    description: 'Build OurFuture.ts and resolve the only dependencies that really matter.',
    story: 'The editor metaphor makes the page feel familiar, then the result lands like a release note.',
    hook: 'The code pane gives people a place to read before they feel.',
    payoff: 'The success state becomes the emotional climax.',
    icon: <LoveIcon sx={{ color: '#f9a8d4' }} />,
    component: LoveCompilerEffect,
    sourceName: 'GitHub Romantic Projects',
    sourceUrl: 'https://github.com/topics/romantic',
  },
  {
    id: 'git-love-story',
    name: 'Git Merge Story',
    category: 'Love Code',
    description: 'A commit history that ends with the most important merge request.',
    story: 'Relationship history is told as a repository log, so the punchline is built into the structure.',
    hook: 'Every developer understands commits, branches and merges without effort.',
    payoff: 'The merge creates a satisfying, screenshot-friendly ending.',
    icon: <MergeIcon sx={{ color: '#fb7185' }} />,
    component: GitLoveStoryEffect,
    sourceName: 'Awesome Love Code',
    sourceUrl: 'https://github.com/sun0225SUN/Awesome-Love-Code',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    category: 'Trending',
    description: 'Layered atmospheric gradients inspired by modern animated landing pages.',
    story: 'A softer opener that gives the page emotional breathing room before the more playful scenes.',
    hook: 'The motion feels premium even when nobody touches it.',
    payoff: 'A calm atmosphere that makes the stronger stories pop harder.',
    icon: <AuroraIcon sx={{ color: '#22d3ee' }} />,
    component: AuroraEffect,
    sourceName: 'React Bits',
    sourceUrl: 'https://reactbits.dev/backgrounds/aurora',
  },
  {
    id: 'meteors',
    name: 'Meteor Shower',
    category: 'Trending',
    description: 'A star field with lightweight, staggered meteor trails.',
    story: 'This one adds motion depth, making the page feel less like a gallery and more like a moment.',
    hook: 'The streaks create instant cinematic energy.',
    payoff: 'A background that feels alive without stealing focus.',
    icon: <MeteorIcon sx={{ color: '#7dd3fc' }} />,
    component: MeteorEffect,
    sourceName: 'Aceternity UI',
    sourceUrl: 'https://ui.aceternity.com/components/meteors',
  },
  {
    id: 'dot-field',
    name: 'Interactive Dot Field',
    category: 'Trending',
    description: 'A responsive grid whose glow follows mouse, pen or touch input.',
    story: 'This gives the visitor a direct physical connection to the page.',
    hook: 'The pointer becomes part of the scene.',
    payoff: 'A simple interaction that makes the page feel responsive and playful.',
    icon: <DotFieldIcon sx={{ color: '#c4b5fd' }} />,
    component: DotFieldEffect,
    sourceName: 'React Bits',
    sourceUrl: 'https://www.reactbits.dev/backgrounds/dot-field',
  },
  {
    id: 'spotlight-grid',
    name: 'Spotlight Grid',
    category: 'Trending',
    description: 'A glassy grid that blooms with light when the pointer moves across it.',
    story: 'The surface feels like a premium dashboard, so the effect reads as modern before it reads as decorative.',
    hook: 'The spotlight gives the page a clear focal point.',
    payoff: 'It feels like a product hero rather than a background loop.',
    icon: <OrbIcon sx={{ color: '#f0abfc' }} />,
    component: OrbEffect,
    sourceName: 'In-house trending demo',
  },
  {
    id: 'heart',
    name: 'Heart Animation',
    category: 'Canvas',
    description: 'A beating parametric heart assembled from glowing particles.',
    story: 'The shape is obvious, so the emotion lands before any explanation is needed.',
    hook: 'A classic visual with strong instant recognition.',
    payoff: 'Feels like a warm reveal instead of a technical demo.',
    icon: <FavoriteIcon color="error" />,
    component: HeartEffect,
    sourceName: 'In-house canvas demo',
  },
  {
    id: 'fireworks',
    name: 'Fireworks',
    category: 'Canvas',
    description: 'Particle bursts with gravity, trails and randomized launch points.',
    story: 'This is the big celebration moment for after a confession or acceptance.',
    hook: 'Biggest impact per second for pure celebration.',
    payoff: 'A screenshot-friendly climax that makes the page feel finished.',
    icon: <CelebrationIcon sx={{ color: '#f59e0b' }} />,
    component: FireworksEffect,
    sourceName: 'In-house canvas demo',
  },
  {
    id: 'particles',
    name: 'Floating Particles',
    category: 'Canvas',
    description: 'A calm field of drifting, softly glowing particles.',
    story: 'Use this when the scene needs texture without competing with the message.',
    hook: 'Quiet motion that lets copy breathe.',
    payoff: 'Turns empty space into atmosphere.',
    icon: <AutoAwesomeIcon sx={{ color: '#6366f1' }} />,
    component: ParticlesEffect,
    sourceName: 'In-house canvas demo',
  },
  {
    id: 'wave',
    name: 'Wave Animation',
    category: 'Canvas',
    description: 'Three layered sine waves with distinct color and frequency.',
    story: 'The movement feels musical, which helps the page stay soft and emotional.',
    hook: 'Rhythmic, elegant motion with a low visual cost.',
    payoff: 'A background that feels intentional instead of decorative.',
    icon: <WavesIcon sx={{ color: '#3b82f6' }} />,
    component: WaveEffect,
    sourceName: 'In-house canvas demo',
  },
];

const categoryMeta: Record<EffectCategory, { label: string; summary: string; accent: string }> = {
  'Love Code': {
    label: 'Story scenes',
    summary: 'Developer metaphors that turn feelings into something readable and shareable.',
    accent: '#f472b6',
  },
  Trending: {
    label: 'Atmosphere',
    summary: 'Motion backgrounds that make the page feel premium and alive.',
    accent: '#22d3ee',
  },
  Canvas: {
    label: 'Finale pieces',
    summary: 'Classic visual climaxes that work as the payoff after the story builds.',
    accent: '#f59e0b',
  },
};

const storyBeats = [
  {
    step: '01',
    title: 'Hook fast',
    body: 'Use a metaphor people already know, so the first second feels familiar.',
  },
  {
    step: '02',
    title: 'Reward interaction',
    body: 'Let the user click, hover or move before the reveal lands.',
  },
  {
    step: '03',
    title: 'End with a payoff',
    body: 'Make the last state feel like a line they want to share.',
  },
];

const categoryOrder: EffectCategory[] = ['Trending', 'Love Code', 'Canvas'];

const sceneBeatsByCategory: Record<EffectCategory, SceneBeat[]> = {
  'Love Code': [
    { id: 'open', label: 'Open', summary: 'A familiar developer metaphor makes the scene instantly readable.' },
    { id: 'reveal', label: 'Reveal', summary: 'Interaction turns the metaphor into a confession.' },
    { id: 'finish', label: 'Finish', summary: 'The last state lands like a private line worth sharing.' },
  ],
  Trending: [
    { id: 'open', label: 'Atmosphere', summary: 'The background sets a premium tone before the user touches anything.' },
    { id: 'reveal', label: 'Motion', summary: 'Subtle movement makes the page feel alive rather than static.' },
    { id: 'finish', label: 'Focus', summary: 'The effect supports the story instead of competing with it.' },
  ],
  Canvas: [
    { id: 'open', label: 'Build', summary: 'The animation starts small so the eye has somewhere to land.' },
    { id: 'reveal', label: 'Burst', summary: 'The central moment feels bigger because the lead-in was restrained.' },
    { id: 'finish', label: 'Encore', summary: 'The final state invites a screenshot or a second replay.' },
  ],
};

export function DemoEffectsPage() {
  const [selectedEffect, setSelectedEffect] = useState('code-confession');
  const activeEffect = effects.find((effect) => effect.id === selectedEffect) ?? effects[0];
  const ActiveEffect = activeEffect.component;
  const selectedIndex = effects.findIndex((effect) => effect.id === activeEffect.id);

  const categoryCounts = useMemo(() => {
    return categoryOrder.reduce<Record<EffectCategory, number>>((acc, category) => {
      acc[category] = effects.filter((effect) => effect.category === category).length;
      return acc;
    }, { 'Love Code': 0, Trending: 0, Canvas: 0 });
  }, []);

  const pickRandomEffect = () => {
    const nextEffect = effects[Math.floor(Math.random() * effects.length)];
    if (nextEffect) {
      setSelectedEffect(nextEffect.id);
    }
  };

  const activeCategoryMeta = categoryMeta[activeEffect.category];

  return (
    <Box sx={{ position: 'relative', display: 'grid', gap: 3, minWidth: 0, width: '100%', maxWidth: '100%', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(circle at top left, rgba(99, 102, 241, 0.12), transparent 30%), radial-gradient(circle at top right, rgba(236, 72, 153, 0.11), transparent 24%), radial-gradient(circle at bottom center, rgba(34, 211, 238, 0.08), transparent 32%)' }} />

      <Paper
        variant="outlined"
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 4,
          p: { xs: 2.5, md: 4 },
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.96) 58%, rgba(17, 24, 39, 0.98))',
          color: 'common.white',
          boxShadow: '0 24px 80px rgba(15, 23, 42, 0.22)',
        }}
      >
        <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 18% 22%, rgba(129, 140, 248, 0.24), transparent 22%), radial-gradient(circle at 84% 20%, rgba(244, 114, 182, 0.18), transparent 20%), radial-gradient(circle at 62% 84%, rgba(34, 211, 238, 0.16), transparent 24%)' }} />
        <Stack spacing={3} sx={{ position: 'relative', zIndex: 1 }}>
          <Stack direction={{ xs: 'column', lg: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', lg: 'center' }} gap={3}>
            <Box sx={{ maxWidth: 860 }}>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 900, letterSpacing: '-0.04em', mb: 1 }}>
                Demo Effects
              </Typography>
              <Chip
                label="Trending showcase"
                sx={{ mb: 1.5, color: 'white', bgcolor: 'rgba(99, 102, 241, 0.22)', borderColor: 'rgba(99, 102, 241, 0.5)' }}
                variant="outlined"
              />
              <Typography
                variant="h3"
                sx={{
                  fontWeight: 900,
                  letterSpacing: '-0.04em',
                  lineHeight: 1,
                  mb: 1.5,
                  fontSize: { xs: '2.2rem', sm: '3rem', md: '3.65rem' },
                  maxWidth: 780,
                }}
              >
                Trending motion, playful confession scenes, and visual payoff in one place.
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(226, 232, 240, 0.82)', maxWidth: 720, fontSize: { xs: '0.98rem', md: '1.05rem' }, lineHeight: 1.7 }}>
                We start with modern motion first, then layer in developer metaphors so the page feels more like a showcase than a catalog.
              </Typography>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ width: { xs: '100%', sm: 'auto' } }}>
              <Button href="#scene-rail" variant="contained" size="large" sx={{ minWidth: 170, bgcolor: 'white', color: '#0f172a', '&:hover': { bgcolor: 'rgba(255,255,255,0.92)' } }}>
                Explore scenes
              </Button>
              <Button onClick={pickRandomEffect} variant="outlined" size="large" sx={{ minWidth: 170, color: 'white', borderColor: 'rgba(255,255,255,0.22)', '&:hover': { borderColor: 'rgba(255,255,255,0.46)', bgcolor: 'rgba(255,255,255,0.06)' } }}>
                Surprise me
              </Button>
            </Stack>
          </Stack>

          <Grid container spacing={1.5}>
            <Grid item xs={12} sm={6} lg={3}>
              <Paper variant="outlined" sx={{ p: 2, height: '100%', borderRadius: 3, bgcolor: 'rgba(15, 23, 42, 0.55)', borderColor: 'rgba(255,255,255,0.1)' }}>
                <Typography variant="overline" sx={{ color: 'rgba(226, 232, 240, 0.7)' }}>Total scenes</Typography>
                <Typography variant="h4" sx={{ fontWeight: 900, lineHeight: 1, mt: 0.5 }}>{effects.length}</Typography>
                <Typography variant="body2" sx={{ color: 'rgba(226, 232, 240, 0.72)', mt: 1 }}>12 effects across trending motion, story scenes and payoff pieces.</Typography>
              </Paper>
            </Grid>
            {categoryOrder.map((category) => (
              <Grid item xs={12} sm={6} lg={3} key={category}>
                <Paper variant="outlined" sx={{ p: 2, height: '100%', borderRadius: 3, bgcolor: 'rgba(15, 23, 42, 0.55)', borderColor: 'rgba(255,255,255,0.1)' }}>
                  <Typography variant="overline" sx={{ color: 'rgba(226, 232, 240, 0.7)' }}>{categoryMeta[category].label}</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 900, lineHeight: 1, mt: 0.5 }}>{categoryCounts[category]}</Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(226, 232, 240, 0.72)', mt: 1 }}>{categoryMeta[category].summary}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Stack>
      </Paper>

      <Grid container spacing={3} sx={{ width: '100%', minWidth: 0, alignItems: 'stretch' }}>
        <Grid item xs={12} lg={4} sx={{ minWidth: 0 }}>
          <Stack spacing={2} sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, minWidth: 0 }}>
              <Typography variant="overline" sx={{ color: 'text.secondary' }}>Scrollytelling spine</Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>How a scene keeps attention</Typography>
              <Stack spacing={1.5}>
                {storyBeats.map((beat) => (
                  <Paper key={beat.step} variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                    <Stack direction="row" spacing={1.5} alignItems="flex-start">
                      <Chip label={beat.step} size="small" sx={{ mt: 0.2, fontWeight: 800 }} />
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>{beat.title}</Typography>
                        <Typography variant="body2" color="text.secondary">{beat.body}</Typography>
                      </Box>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Paper>

            <Paper
              variant="outlined"
              sx={{
                p: 2.5,
                borderRadius: 3,
                minWidth: 0,
                color: 'common.white',
                background: `linear-gradient(145deg, ${activeCategoryMeta.accent}22, rgba(15, 23, 42, 0.95))`,
                borderColor: `${activeCategoryMeta.accent}55`,
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25 }}>
                <Typography variant="h6" component="div" sx={{ fontWeight: 850, flexGrow: 1 }}>{activeEffect.name}</Typography>
                <Chip label={activeEffect.category} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: 'white' }} />
              </Stack>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', mb: 1.5 }}>{activeEffect.story}</Typography>
              <Stack spacing={1}>
                <Box>
                  <Typography variant="caption" sx={{ textTransform: 'uppercase', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.68)' }}>Hook</Typography>
                  <Typography variant="body2" sx={{ color: 'white' }}>{activeEffect.hook}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ textTransform: 'uppercase', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.68)' }}>Payoff</Typography>
                  <Typography variant="body2" sx={{ color: 'white' }}>{activeEffect.payoff}</Typography>
                </Box>
              </Stack>

              <Stack spacing={1} sx={{ mt: 2 }}>
                <Typography variant="caption" sx={{ textTransform: 'uppercase', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.68)' }}>Chapter notes</Typography>
                {sceneBeatsByCategory[activeEffect.category].map((beat) => (
                  <Paper key={beat.id} variant="outlined" sx={{ p: 1.25, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.12)' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'white', mb: 0.3 }}>{beat.label}</Typography>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.78)' }}>{beat.summary}</Typography>
                  </Paper>
                ))}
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
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5, minWidth: 0, flexWrap: 'wrap' }}>
                  <Typography variant="h6" sx={{ fontWeight: 850 }}>{activeEffect.name}</Typography>
                  <Chip label={activeEffect.category} size="small" />
                  <Chip label={`Scene ${selectedIndex + 1} of ${effects.length}`} size="small" variant="outlined" />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere', maxWidth: 760 }}>
                  {activeEffect.description}
                </Typography>
              </Box>
              {activeEffect.sourceUrl ? (
                <Button href={activeEffect.sourceUrl} target="_blank" rel="noopener noreferrer" endIcon={<LaunchIcon />} size="small" sx={{ flexShrink: 0 }}>
                  Inspired by {activeEffect.sourceName}
                </Button>
              ) : (
                <Chip label={activeEffect.sourceName} size="small" variant="outlined" />
              )}
            </Paper>

            <Fade in key={selectedEffect} timeout={450}>
              <Paper
                data-testid="effect-preview"
                sx={{
                  height: { xs: 430, sm: 520, lg: 620 },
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
                <ActiveEffect />
              </Paper>
            </Fade>
          </Stack>
        </Grid>
      </Grid>

      <Box id="scene-rail" sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={1.5}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 850 }}>Scene gallery</Typography>
            <Typography variant="body2" color="text.secondary">A bento-like rail where each card gives the scene a clearer role.</Typography>
          </Box>
          <Chip label={`${effects.length} scenes`} color="primary" variant="outlined" />
        </Stack>

        <Grid container spacing={2} sx={{ width: '100%', minWidth: 0 }}>
          {effects.map((effect, index) => {
            const selected = selectedEffect === effect.id;
            const meta = categoryMeta[effect.category];
            return (
              <Grid key={effect.id} item xs={12} sm={6} xl={4} sx={{ minWidth: 0 }}>
                <Paper
                  component="button"
                  type="button"
                  data-testid={`effect-option-${effect.id}`}
                  aria-current={selected ? 'true' : undefined}
                  onClick={() => setSelectedEffect(effect.id)}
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
                    borderColor: selected ? `${meta.accent}99` : 'divider',
                    boxShadow: selected ? `0 18px 48px ${meta.accent}26` : 'none',
                    background: selected ? `linear-gradient(180deg, ${meta.accent}12, rgba(255,255,255,0.98))` : undefined,
                    bgcolor: selected ? undefined : 'background.paper',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      borderColor: `${meta.accent}77`,
                      boxShadow: `0 18px 48px ${meta.accent}18`,
                    },
                  }}
                >
                  <Box sx={{ p: 2.25, display: 'grid', gap: 1.4, minHeight: 210 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1.5}>
                      <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
                        <Box sx={{ display: 'grid', placeItems: 'center', width: 38, height: 38, borderRadius: 2, bgcolor: `${meta.accent}18`, flexShrink: 0 }}>
                          {effect.icon}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle1" component="div" sx={{ fontWeight: 850, lineHeight: 1.2 }}>{effect.name}</Typography>
                          <Typography variant="caption" color="text.secondary">Scene {index + 1}</Typography>
                        </Box>
                      </Stack>
                      <Chip label={effect.category} size="small" sx={{ flexShrink: 0 }} />
                    </Stack>

                    <Typography variant="body2" color="text.secondary" sx={{ minHeight: 48, overflowWrap: 'anywhere' }}>
                      {meta.summary}
                    </Typography>

                    <Typography variant="body2" sx={{ fontWeight: 700, color: selected ? 'text.primary' : 'text.secondary', overflowWrap: 'anywhere' }}>
                      {effect.story}
                    </Typography>

                    <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} sx={{ mt: 'auto' }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{effect.sourceName}</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: selected ? `${meta.accent}` : 'text.secondary' }}>
                        {selected ? 'Selected' : 'Open scene'}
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
