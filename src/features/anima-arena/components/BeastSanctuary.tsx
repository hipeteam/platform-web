import { useState, useEffect, useRef, useMemo, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';
import {
  Box,
  Typography,
  Grid,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  useMediaQuery,
} from '@mui/material';
import {
  Restaurant as FeedIcon,
  Savings as AfkIcon,
  Group as TeamIcon,
  Favorite as PetIcon,
  RotateLeft as RotateLeftIcon,
  RotateRight as RotateRightIcon,
} from '@mui/icons-material';
import type { PlayerBeast, CreatureGroup, SpiritRuneType, BeastElement, BeastRarity, BeastSeason } from '../types/beast.types';
import {
  BEAST_CATALOG,
  SHARD_SHOP_CATALOG,
  GROUP_CONFIG,
  ROLE_CONFIG,
  ELEMENT_CONFIG,
  RARITY_CONFIG,
  getSpeciesObtainPaths,
  SEASON_CONFIG,
  SEASON_ROAD,
} from '../services/beastCatalog';
import { CAMPAIGN_SPECIES_IDS } from '../data/campaignStages';
import {
  beastInventoryService,
  HABITAT_UNLOCK_COST,
  normalizeTeamSlotIds,
  TEAM_BEAST_LIMIT,
  teamSlotIndex,
  type UserResources,
} from '../services/beastInventoryService';
import { loadEnvironmentProp3D, registerBeast3DViewport, type PropModelKey } from '../services/threeModelCache';
import { resolveBeastModelUrl } from '../services/beastModelCatalog';
import {
  GROUND_DIFF_URL,
  biomeGroundKind,
  createHabitatPen,
  createOrganicIsland,
  createSkyDome,
  placeNaturalProp,
} from '../services/organicScenery';
import { MythicBeastVisual } from './MythicBeastVisual';
import { HabitatNextStep } from './CampaignOnboarding';
import { BeastDetailPanel, formSlides } from './BeastDetailPanel';

/** Screen rectangle of the yard. Inset keeps the nameplate on the grass, including the corners. */
const PEN_MIN_X = 12;
const PEN_MAX_X = 74;
const PEN_MIN_Y = 28;
const PEN_MAX_Y = 72;

function clampInsidePen(
  x: number,
  y: number,
  vx: number,
  vy: number
): { x: number; y: number; vx: number; vy: number } {
  let nextX = x;
  let nextY = y;
  let nextVx = vx;
  let nextVy = vy;
  if (nextX < PEN_MIN_X) {
    nextX = PEN_MIN_X;
    if (nextVx < 0) nextVx = -nextVx;
  } else if (nextX > PEN_MAX_X) {
    nextX = PEN_MAX_X;
    if (nextVx > 0) nextVx = -nextVx;
  }
  if (nextY < PEN_MIN_Y) {
    nextY = PEN_MIN_Y;
    if (nextVy < 0) nextVy = -nextVy;
  } else if (nextY > PEN_MAX_Y) {
    nextY = PEN_MAX_Y;
    if (nextVy > 0) nextVy = -nextVy;
  }
  return { x: nextX, y: nextY, vx: nextVx, vy: nextVy };
}

const ROAM_SPEED = 7;

type PenMotion = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  nextTurn: number;
  eating: boolean;
};

function randomPointInPen(spread = 0.85): { x: number; y: number } {
  const cx = (PEN_MIN_X + PEN_MAX_X) / 2;
  const cy = (PEN_MIN_Y + PEN_MAX_Y) / 2;
  const rx = (PEN_MAX_X - PEN_MIN_X) / 2;
  const ry = (PEN_MAX_Y - PEN_MIN_Y) / 2;
  return {
    x: cx + (Math.random() * 2 - 1) * rx * spread,
    y: cy + (Math.random() * 2 - 1) * ry * spread,
  };
}

export interface BeastSanctuaryProps {
  beasts: PlayerBeast[];
  activeBeast: PlayerBeast;
  onSelectActiveBeast: (beast: PlayerBeast) => void;
  team: (PlayerBeast | null)[];
  onUpdateTeam: (teamIds: string[]) => void;
  resources: UserResources;
  onRefreshData: () => void;
  view?: 'habitat' | 'roster';
  onOpenRoster?: () => void;
  onOpenSummon?: () => void;
  onOpenCampaign?: () => void;
  onOpenCombat?: () => void;
  onOpenPvp?: () => void;
}

type HabitatBiome = 'volcano' | 'ocean' | 'forest' | 'thunder';
type HabitatConfirmAction = { type: 'unlock'; biome: HabitatBiome } | { type: 'upgrade'; biome: HabitatBiome };

interface RoamingAgent {
  instanceId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  moodBubble: string | null;
}

interface DroppedFood {
  id: string;
  x: number;
  y: number;
}

const BIOME_CONFIG: Record<
  HabitatBiome,
  {
    name: string;
    shortName: string;
    badge: string;
    skyBg: string;
    groundBg: string;
    fenceColor: string;
    accentColor: string;
    bonusDesc: string;
  }
> = {
  forest: {
    name: '🌿 Chuồng Rừng Linh Mộc',
    shortName: 'Rừng',
    badge: 'Mộc + thân mật',
    skyBg: 'linear-gradient(180deg, #7ec8f8 0%, #c9e7fb 42%, #d7ecc4 100%)',
    groundBg: `linear-gradient(180deg, rgba(134, 197, 120, 0.18) 0%, rgba(90, 140, 78, 0.28) 100%), url(${GROUND_DIFF_URL.moss})`,
    fenceColor: '#22c55e',
    accentColor: '#4ade80',
    bonusDesc: 'Suối nguồn cổ thụ giúp linh thú hồi phục thể lực và tăng tốc độ kết nối tâm linh.',
  },
  volcano: {
    name: '🌋 Chuồng Hỏa Sơn',
    shortName: 'Núi lửa',
    badge: 'Hỏa + vàng',
    skyBg: 'linear-gradient(180deg, #f4c27a 0%, #e8a060 45%, #c45c3a 100%)',
    groundBg: `linear-gradient(180deg, rgba(196, 92, 58, 0.22) 0%, rgba(120, 48, 28, 0.32) 100%), url(${GROUND_DIFF_URL.lava})`,
    fenceColor: '#ef4444',
    accentColor: '#f87171',
    bonusDesc: 'Mạch dung nham cổ đại rèn luyện vảy giáp và sản sinh khoáng thạch vàng ròng.',
  },
  ocean: {
    name: '🌊 Chuồng Thủy Cung',
    shortName: 'Biển',
    badge: 'Thủy + EXP',
    skyBg: 'linear-gradient(180deg, #7ec8f8 0%, #b9e0f4 48%, #e8d9b8 100%)',
    groundBg: `linear-gradient(180deg, rgba(214, 196, 150, 0.2) 0%, rgba(176, 150, 108, 0.3) 100%), url(${GROUND_DIFF_URL.sand})`,
    fenceColor: '#38bdf8',
    accentColor: '#7dd3fc',
    bonusDesc: 'Thánh địa san hô dưới đáy đại dương giúp linh thú hấp thụ linh khí biển sâu.',
  },
  thunder: {
    name: '⚡ Chuồng Đảo Thiên Lôi',
    shortName: 'Sấm',
    badge: 'Lôi + tốc',
    skyBg: 'linear-gradient(180deg, #9bb7e8 0%, #c5c0e8 48%, #d4c9a8 100%)',
    groundBg: `linear-gradient(180deg, rgba(180, 168, 140, 0.22) 0%, rgba(120, 110, 96, 0.3) 100%), url(${GROUND_DIFF_URL.pebble})`,
    fenceColor: '#eab308',
    accentColor: '#fde047',
    bonusDesc: 'Đảo nổi tích điện trên tầng mây giúp kích hoạt huyết mạch thần thoại.',
  },
};

type CodexSort = 'owned' | 'pokedex' | 'name' | 'rarity' | 'element';

const RARITY_RANK: Record<string, number> = {
  Common: 0,
  Rare: 1,
  Epic: 2,
  Legendary: 3,
  Mythic: 4,
};

const ELEMENT_ORDER = Object.keys(ELEMENT_CONFIG);

function compareCodexEntries(
  a: { name: string; pokedexId: number; rarity: string; element: string },
  b: { name: string; pokedexId: number; rarity: string; element: string },
  sort: CodexSort,
  hideNames: boolean,
): number {
  if (sort === 'name' && !hideNames) {
    const byName = a.name.localeCompare(b.name, 'vi');
    if (byName !== 0) return byName;
  }
  if (sort === 'rarity') {
    const byRarity = (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0);
    if (byRarity !== 0) return byRarity;
  }
  if (sort === 'element') {
    const byElement = ELEMENT_ORDER.indexOf(a.element) - ELEMENT_ORDER.indexOf(b.element);
    if (byElement !== 0) return byElement;
  }
  return a.pokedexId - b.pokedexId;
}

function CodexSelect<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  const labelId = `codex-${label}`;
  return (
    <FormControl size="small" sx={{ minWidth: 132, flex: '1 1 132px' }}>
      <InputLabel id={labelId} sx={{ color: '#cbd5e1' }}>{label}</InputLabel>
      <Select
        labelId={labelId}
        label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        sx={{
          color: '#f8fafc',
          '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(148,163,184,0.35)' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#c4b5fd' },
        }}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

function CodexPortrait({ speciesId, element, stage, rarity }: { speciesId: string; element: BeastElement; stage: 1 | 2 | 3; rarity: BeastRarity }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof IntersectionObserver === 'undefined') {
      setShow(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      setShow(entries.some((entry) => entry.isIntersecting));
    }, { rootMargin: '160px' });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  return (
    <Box ref={hostRef} sx={{ width: 58, height: 58, flexShrink: 0, overflow: 'hidden', borderRadius: 1 }}>
      {show && (
        <MythicBeastVisual speciesId={speciesId} element={element} stage={stage} rarity={rarity} size={58} />
      )}
    </Box>
  );
}

function CodexFormLook({ speciesId, beasts }: { speciesId: string; beasts: PlayerBeast[] }) {
  const slides = useMemo(() => formSlides(speciesId), [speciesId]);
  const ownedBeast = beasts.find((beast) => beast.speciesId === speciesId);
  const [index, setIndex] = useState(0);
  const [quarter, setQuarter] = useState(0);
  const [dragYaw, setDragYaw] = useState(0);
  const [isRotating, setIsRotating] = useState(false);
  const drag = useRef<{ x: number; yaw: number; pointerId: number } | null>(null);
  useEffect(() => {
    const stars = Math.min(5, Math.max(1, ownedBeast?.stars || 1));
    const live = slides.findIndex((slide) => slide.speciesId === speciesId && slide.stars === stars);
    setIndex(live >= 0 ? live : 0);
    setQuarter(0);
  }, [speciesId, slides, ownedBeast?.stars]);
  const slide = slides[Math.min(index, Math.max(0, slides.length - 1))];
  const shownId = slide?.speciesId || speciesId;
  const species = BEAST_CATALOG[shownId] || BEAST_CATALOG.ember_lizard;
  const shownBeast = beasts.find((beast) => beast.speciesId === shownId);
  const showingOwned = Boolean(shownBeast);
  if (!slide) return null;
  return (
    <Box sx={{ p: 1, borderRadius: 2, border: '1px solid rgba(56,189,248,0.35)', bgcolor: '#090e17', boxShadow: '0 12px 28px rgba(0,0,0,0.45)' }}>
      <Box
        sx={{
          position: 'relative',
          height: 180,
          width: '100%',
          touchAction: 'pan-y',
          cursor: isRotating ? 'grabbing' : 'grab',
          userSelect: 'none',
        }}
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse' && event.button !== 0) return;
          drag.current = { x: event.clientX, yaw: dragYaw, pointerId: event.pointerId };
          setIsRotating(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const session = drag.current;
          if (!session || session.pointerId !== event.pointerId) return;
          setDragYaw(session.yaw + (event.clientX - session.x) * 0.012);
        }}
        onPointerUp={(event) => {
          const session = drag.current;
          drag.current = null;
          setIsRotating(false);
          if (!session || session.pointerId !== event.pointerId) return;
          const delta = event.clientX - session.x;
          // A deliberate long swipe still browses forms; ordinary drags rotate the model.
          if (Math.abs(delta) >= 180) {
            setIndex((value) => Math.max(0, Math.min(slides.length - 1, value + (delta < 0 ? 1 : -1))));
            setDragYaw(0);
          }
        }}
        onPointerCancel={() => { drag.current = null; setIsRotating(false); }}
        onLostPointerCapture={() => { drag.current = null; setIsRotating(false); }}
      >
        <MythicBeastVisual
          key={species.id}
          speciesId={species.id}
          element={species.element}
          stage={species.stage}
          level={shownBeast?.level || slide.level}
          rarity={species.rarity}
          isShiny={shownBeast?.isShiny || false}
          variant={shownBeast?.variant || 'normal'}
          size={180}
          fill
          holdFacing
          yawOffset={quarter * (Math.PI / 2) + dragYaw}
        />
        <IconButton
          aria-label="Xoay trái"
          size="small"
          onPointerDown={(event) => event.stopPropagation()}
          onPointerUp={(event) => event.stopPropagation()}
          onClick={() => setQuarter((value) => value - 1)}
          sx={{ position: 'absolute', left: 4, top: '50%', transform: 'translateY(-50%)', color: '#e2e8f0', bgcolor: 'rgba(9,14,23,0.72)', border: '1px solid rgba(226,232,240,0.28)' }}
        >
          <RotateLeftIcon fontSize="small" />
        </IconButton>
        <IconButton
          aria-label="Xoay phải"
          size="small"
          onPointerDown={(event) => event.stopPropagation()}
          onPointerUp={(event) => event.stopPropagation()}
          onClick={() => setQuarter((value) => value + 1)}
          sx={{ position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)', color: '#e2e8f0', bgcolor: 'rgba(9,14,23,0.72)', border: '1px solid rgba(226,232,240,0.28)' }}
        >
          <RotateRightIcon fontSize="small" />
        </IconButton>
      </Box>
      <Typography variant="caption" sx={{ display: 'block', color: '#fde68a', fontWeight: 800, textAlign: 'center' }}>
        {showingOwned ? 'Đã có' : 'Chưa có'} · {species.name} · {shownBeast?.stars || slide.stars} sao
      </Typography>
    </Box>
  );
}

export const BeastSanctuary: React.FC<BeastSanctuaryProps> = ({
  beasts,
  activeBeast,
  onSelectActiveBeast,
  team,
  onUpdateTeam,
  resources,
  onRefreshData,
  view = 'habitat',
  onOpenRoster,
  onOpenSummon,
  onOpenCampaign,
}) => {
  const prefersReducedMotion = useReducedMotion();
  useEffect(() => {
    const ids = Array.from({ length: 6 }, (_, index) => team[index]?.instanceId || '');
    const capped = normalizeTeamSlotIds(ids);
    if (capped.some((id, index) => id !== ids[index])) onUpdateTeam(capped);
  }, [team, onUpdateTeam]);
  const narrowRoster = useMediaQuery('(max-width:599.95px)');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [wayTick, setWayTick] = useState(0);
  const [openTeamModal, setOpenTeamModal] = useState(false);
  const [selectedTeamSlot, setSelectedTeamSlot] = useState(0);
  const [openCodex, setOpenCodex] = useState(false);
  const [codexSearch, setCodexSearch] = useState('');
  const [codexFilter, setCodexFilter] = useState<'all' | 'owned' | 'undiscovered'>('all');
  const [codexLookId, setCodexLookId] = useState<string | null>(null);
  const [codexGroup, setCodexGroup] = useState<CreatureGroup | 'all'>('all');
  const [codexElement, setCodexElement] = useState<BeastElement | 'all'>('all');
  const [codexRarity, setCodexRarity] = useState<BeastRarity | 'all'>('all');
  const [codexObtain, setCodexObtain] = useState<'all' | 'shard' | 'campaign'>('all');
  const [codexSeason, setCodexSeason] = useState<BeastSeason | 'all'>('all');
  const [codexSort, setCodexSort] = useState<CodexSort>('owned');
  const [codexFiltersOpen, setCodexFiltersOpen] = useState(false);
  const [habitatConfirm, setHabitatConfirm] = useState<HabitatConfirmAction | null>(null);
  const [biome, setBiome] = useState<HabitatBiome>('forest');
  const [unlockedBiomes, setUnlockedBiomes] = useState<HabitatBiome[]>(() =>
    beastInventoryService.getUnlockedBiomes()
  );
  const [biomeLevels, setBiomeLevels] = useState<Record<HabitatBiome, number>>(() =>
    beastInventoryService.getBiomeLevels()
  );
  const [selectedGroup, setSelectedGroup] = useState<CreatureGroup | 'all'>('all');
  const [roamingAgents, setRoamingAgents] = useState<RoamingAgent[]>([]);
  const [droppedFoods, setDroppedFoods] = useState<DroppedFood[]>([]);
  const penMotionRef = useRef<Map<string, PenMotion>>(new Map());
  const penNodeRef = useRef<Map<string, { root: HTMLDivElement; face: HTMLDivElement | null }>>(new Map());
  const droppedFoodsRef = useRef(droppedFoods);
  droppedFoodsRef.current = droppedFoods;
  const [afkPeek, setAfkPeek] = useState(() => beastInventoryService.peekAfkHabitatRewards());
  const habitatCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentBiome = BIOME_CONFIG[biome];
  const currentBiomeLevel = biomeLevels[biome] || 1;
  const maxRoamingCapacity = 3 + currentBiomeLevel; // Lv.1 = 4 beasts, Lv.5 = 8 beasts

  // 3D WebGL Habitat Environment Scenery (loads real .glb 3D trees, rocks, totems, plants & glowing crystals)
  useEffect(() => {
    const canvas = habitatCanvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight), 0.1, 160);
    camera.position.set(0, 11.4, 10.8);
    camera.lookAt(0, 0.12, 0);

    const syncCanvasSize = () => {
      const w = Math.max(1, Math.floor(canvas.clientWidth));
      const h = Math.max(1, Math.floor(canvas.clientHeight));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    syncCanvasSize();
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncCanvasSize) : null;
    resizeObserver?.observe(canvas);

    const biomePalette: Record<HabitatBiome, { ground: number; rim: number; light: number; props: PropModelKey[] }> = {
      forest: { ground: 0x064e3b, rim: 0x22c55e, light: 0x4ade80, props: ['tree', 'rock', 'tree', 'totem', 'rock'] },
      volcano: { ground: 0x450a0a, rim: 0xef4444, light: 0xf97316, props: ['rock', 'pillar', 'totem', 'rock', 'pillar'] },
      ocean: { ground: 0x0c4a6e, rim: 0x38bdf8, light: 0x7dd3fc, props: ['rock', 'pillar', 'tree', 'totem', 'rock'] },
      thunder: { ground: 0x3b0764, rim: 0xeab308, light: 0xfde047, props: ['totem', 'pillar', 'rock', 'tree', 'totem'] },
    };
    const pal = biomePalette[biome];

    scene.add(createSkyDome());
    const ambLight = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambLight);
    const dirLight = new THREE.DirectionalLight(pal.light, 2.2);
    dirLight.position.set(6, 12, 8);
    scene.add(dirLight);

    const islandMesh = createOrganicIsland({
      radius: 9.6,
      height: 1.85,
      seed: biome === 'forest' ? 4 : biome === 'volcano' ? 8 : biome === 'ocean' ? 12 : 16,
      turf: pal.ground,
      rock: pal.ground,
      groundKind: biomeGroundKind(biome),
    });
    islandMesh.scale.set(1.72, 0.4, 1.18);
    islandMesh.position.y = -0.78;
    scene.add(islandMesh);

    const pen = createHabitatPen(12.2, 6.8, pal.ground, biomeGroundKind(biome));
    pen.position.y = 0.06;
    scene.add(pen);

    const fenceTrees = biome === 'forest' ? 8 : 5;
    const yardHalfX = 12.2;
    const yardHalfZ = 6.8;
    for (let t = 0; t < fenceTrees; t++) {
      const tree = placeNaturalProp('tree', biome === 'forest' ? 2.15 : 1.7);
      const ang = (t / fenceTrees) * Math.PI * 2 + 0.18;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const edge = 0.92 / Math.max(Math.abs(c) / yardHalfX, Math.abs(s) / yardHalfZ);
      tree.position.set(c * edge, 0.06, s * edge);
      tree.rotation.y = ang;
      scene.add(tree);
    }

    let disposed = false;
    const propPositions: [number, number, number, number][] = [
      [-11.6, 0.02, -3.4, 1.7],
      [11.6, 0.02, -3.2, 1.7],
      [-8.8, 0.02, -5.6, 1.5],
      [8.6, 0.02, -5.4, 1.5],
      [0.0, 0.02, -6.2, 1.7],
      [-11.8, 0.02, 2.1, 1.4],
      [11.8, 0.02, 2.1, 1.4],
    ];
    propPositions.forEach(([px, py, pz, h], idx) => {
      const key = pal.props[idx % pal.props.length];
      loadEnvironmentProp3D(key, h)
        .then((propObj) => {
          if (disposed) return;
          propObj.position.set(px, py, pz);
          propObj.rotation.y = idx * 1.1;
          scene.add(propObj);
        })
        .catch(() => {
          // ignore
        });
    });

    const unregister = registerBeast3DViewport({
      id: `sanctuary_biome_${biome}`,
      canvas,
      ctx2d,
      scene,
      camera,
      onTick: () => undefined,
    });

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      unregister();
      islandMesh.geometry.dispose();
      if (Array.isArray(islandMesh.material)) {
        islandMesh.material.forEach((m) => m.dispose());
      } else {
        islandMesh.material.dispose();
      }
    };
  }, [biome]);

  // Filtered beasts by Group
  const filteredBeasts = beasts.filter((b) => {
    const species = BEAST_CATALOG[b.speciesId];
    if (!species || !resolveBeastModelUrl(species.id)) return false;
    if (selectedGroup === 'all') return true;
    return species.group === selectedGroup;
  });
  const modeledBeasts = beasts.filter((beast) => {
    const species = BEAST_CATALOG[beast.speciesId];
    return species && resolveBeastModelUrl(species.id);
  });
  const ownedSpeciesIds = new Set(modeledBeasts.map((beast) => beast.speciesId));
  const codexSpecies = Object.values(BEAST_CATALOG).filter((species) => resolveBeastModelUrl(species.id));
  const codexTotalCount = codexSpecies.length;
  const codexDiscoveredCount = codexSpecies.filter((entry) => ownedSpeciesIds.has(entry.id)).length;
  const codexEntries = codexSpecies
    .filter((entry) => {
      const isOwned = ownedSpeciesIds.has(entry.id);
      if (codexFilter === 'owned' && !isOwned) return false;
      if (codexFilter === 'undiscovered' && isOwned) return false;
      if (codexGroup !== 'all' && entry.group !== codexGroup) return false;
      if (codexElement !== 'all' && entry.element !== codexElement) return false;
      if (codexRarity !== 'all' && entry.rarity !== codexRarity) return false;
      if (codexSeason !== 'all' && entry.season !== codexSeason) return false;
      if (codexObtain !== 'all' && !getSpeciesObtainPaths(entry.id, CAMPAIGN_SPECIES_IDS).includes(codexObtain)) return false;
      const query = codexSearch.trim().toLocaleLowerCase('vi');
      return !query || `${entry.name} ${entry.title} ${entry.id}`.toLocaleLowerCase('vi').includes(query);
    })
    .sort((a, b) => {
      if (codexSort === 'owned') {
        const byOwned = Number(ownedSpeciesIds.has(b.id)) - Number(ownedSpeciesIds.has(a.id));
        if (byOwned !== 0) return byOwned;
        const byRarity = (RARITY_RANK[a.rarity] ?? 0) - (RARITY_RANK[b.rarity] ?? 0);
        if (byRarity !== 0) return byRarity;
      }
      return compareCodexEntries(a, b, codexSort === 'owned' ? 'pokedex' : codexSort, false);
    });

  // Sync who is in the pen. Positions live outside React so a render does not snap them.
  useEffect(() => {
    const allowed = beasts.slice(0, maxRoamingCapacity);
    const motion = penMotionRef.current;
    const allowedIds = new Set(allowed.map((beast) => beast.instanceId));
    for (const id of motion.keys()) {
      if (!allowedIds.has(id)) motion.delete(id);
    }
    allowed.forEach((beast, idx) => {
      if (motion.has(beast.instanceId)) return;
      const cols = Math.min(4, allowed.length);
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const rows = Math.ceil(allowed.length / cols);
      const angle = (idx * 1.3) % (Math.PI * 2);
      motion.set(beast.instanceId, {
        x: PEN_MIN_X + ((col + 0.5) / cols) * (PEN_MAX_X - PEN_MIN_X),
        y: PEN_MIN_Y + ((row + 0.5) / rows) * (PEN_MAX_Y - PEN_MIN_Y),
        vx: Math.cos(angle) * ROAM_SPEED,
        vy: Math.sin(angle) * ROAM_SPEED * 0.65,
        heading: angle,
        nextTurn: performance.now() + 800 + idx * 400,
        eating: false,
      });
    });
    setRoamingAgents((prev) =>
      allowed.map((beast, idx) => {
        const existing = prev.find((agent) => agent.instanceId === beast.instanceId);
        const spot = motion.get(beast.instanceId);
        if (existing && spot) return { ...existing, x: spot.x, y: spot.y };
        return {
          instanceId: beast.instanceId,
          x: spot?.x ?? (PEN_MIN_X + PEN_MAX_X) / 2,
          y: spot?.y ?? (PEN_MIN_Y + PEN_MAX_Y) / 2,
          vx: spot?.vx ?? 0,
          vy: spot?.vy ?? 0,
          facing: (spot?.vx ?? 1) >= 0 ? 'right' : 'left',
          moodBubble: idx % 2 === 0 ? 'Đói' : 'Vui',
        };
      }),
    );
  }, [beasts, maxRoamingCapacity]);

  // Move the pen on the animation frame. Writing the DOM directly avoids a React render every step.
  useEffect(() => {
    if (prefersReducedMotion) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const food = droppedFoodsRef.current[0];
      const ids = [...penMotionRef.current.keys()];
      for (let i = 0; i < ids.length; i += 1) {
        for (let j = i + 1; j < ids.length; j += 1) {
          const a = penMotionRef.current.get(ids[i]);
          const b = penMotionRef.current.get(ids[j]);
          if (!a || !b) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist >= 18) continue;
          const push = (18 - dist) / 2;
          const nx = dx / dist;
          const ny = dy / dist;
          const nextA = clampInsidePen(a.x - nx * push, a.y - ny * push, a.vx, a.vy);
          const nextB = clampInsidePen(b.x + nx * push, b.y + ny * push, b.vx, b.vy);
          a.x = nextA.x;
          a.y = nextA.y;
          b.x = nextB.x;
          b.y = nextB.y;
        }
      }
      penMotionRef.current.forEach((spot, id) => {
        let desiredVx = Math.cos(spot.heading) * ROAM_SPEED;
        let desiredVy = Math.sin(spot.heading) * ROAM_SPEED * 0.72;
        if (food) {
          const dx = food.x - spot.x;
          const dy = food.y - spot.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 5.5) {
            if (!spot.eating) {
              spot.eating = true;
              setDroppedFoods((foods) => foods.slice(1));
              setRoamingAgents((prev) => prev.map((agent) => agent.instanceId === id ? { ...agent, moodBubble: 'Đã ăn' } : agent));
            }
          } else {
            spot.eating = false;
            desiredVx = (dx / dist) * ROAM_SPEED * 1.35;
            desiredVy = (dy / dist) * ROAM_SPEED;
          }
        } else if (now >= spot.nextTurn) {
          spot.heading += (Math.random() - 0.5) * 1.5;
          spot.nextTurn = now + 1400 + Math.random() * 1800;
        }
        const blend = 1 - Math.exp(-dt * 2.4);
        spot.vx += (desiredVx - spot.vx) * blend;
        spot.vy += (desiredVy - spot.vy) * blend;
        const next = clampInsidePen(spot.x + spot.vx * dt, spot.y + spot.vy * dt, spot.vx, spot.vy);
        const bounced = next.vx !== spot.vx || next.vy !== spot.vy;
        spot.x = next.x;
        spot.y = next.y;
        spot.vx = next.vx;
        spot.vy = next.vy;
        if (bounced) spot.heading = Math.atan2(next.vy, next.vx);
        const node = penNodeRef.current.get(id);
        if (!node) return;
        node.root.style.left = `${spot.x}%`;
        node.root.style.top = `${spot.y}%`;
        node.root.style.zIndex = String(Math.round(spot.y));
        if (node.face && Math.abs(spot.vx) > 0.8) {
          node.face.style.transform = spot.vx < 0 ? 'scaleX(-1)' : 'scaleX(1)';
        }
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [prefersReducedMotion]);

  const handleClickHabitatBeast = (b: PlayerBeast) => {
    onSelectActiveBeast(b);
    const res = beastInventoryService.petBeast(b.instanceId);
    if (res.beast) onSelectActiveBeast(res.beast);
    setRoamingAgents((prev) =>
      prev.map((a) =>
        a.instanceId === b.instanceId ? { ...a, moodBubble: res.success ? 'Vui' : 'Đang nghỉ' } : a,
      ),
    );
    setActionFeedback(res.message);
    onRefreshData();
  };

  // Drop food directly into the habitat floor
  const handleDropFoodInHabitat = () => {
    if (resources.foodBait < 1) {
      setActionFeedback('Hết thức ăn.');
      return;
    }
    const res = beastInventoryService.feedBeast(activeBeast.instanceId);
    if (res.success && res.beast) {
      onSelectActiveBeast(res.beast);
    }
    setDroppedFoods((prev) => [
      ...prev,
      {
        id: `food_${Date.now()}`,
        ...randomPointInPen(0.55),
      },
    ]);
    setActionFeedback('Đã cho ăn (+5 thân mật).');
    onRefreshData();
  };

  const handleCollectAfk = () => {
    const res = beastInventoryService.collectAfkHabitatRewards();
    setAfkPeek({ gold: 0, food: 0, hours: 0 });
    setActionFeedback(
      res.hours <= 0
        ? 'Chưa có gì để thu.'
        : `+${res.gold} vàng · +${res.food} thức ăn`,
    );
    onRefreshData();
  };

  useEffect(() => {
    const tick = () => setAfkPeek(beastInventoryService.peekAfkHabitatRewards());
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  const handleTrain = () => {
    const res = beastInventoryService.trainBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) onSelectActiveBeast(res.beast);
    onRefreshData();
  };

  const handleStarUp = () => {
    const res = beastInventoryService.starUpBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) onSelectActiveBeast(res.beast);
    onRefreshData();
  };

  const handleFeed = () => {
    handleDropFoodInHabitat();
  };

  const handleEvolve = () => {
    const res = beastInventoryService.evolveBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) onSelectActiveBeast(res.beast);
    onRefreshData();
  };

  const handleEquipRune = (rune: SpiritRuneType) => {
    const res = beastInventoryService.equipRune(activeBeast.instanceId, rune);
    setActionFeedback(res.message);
    if (res.success && res.beast) onSelectActiveBeast(res.beast);
    onRefreshData();
  };

  // Habitat Unlock & Upgrade Handlers
  const handleSelectOrUnlockBiome = (bKey: HabitatBiome) => {
    if (unlockedBiomes.includes(bKey)) {
      setBiome(bKey);
      return;
    }
    setHabitatConfirm({ type: 'unlock', biome: bKey });
  };

  const handleConfirmHabitatAction = () => {
    if (!habitatConfirm) return;
    if (habitatConfirm.type === 'unlock') {
      const res = beastInventoryService.unlockBiome(habitatConfirm.biome);
      setActionFeedback(res.message);
      if (res.success) {
        setUnlockedBiomes(res.unlocked);
        setBiome(habitatConfirm.biome);
        onRefreshData();
      }
    } else {
      const res = beastInventoryService.upgradeBiome(habitatConfirm.biome);
      setActionFeedback(res.message);
      if (res.success) {
        setBiomeLevels(beastInventoryService.getBiomeLevels());
        onRefreshData();
      }
    }
    setHabitatConfirm(null);
  };

  const handleUpgradeBiome = () => {
    setHabitatConfirm({ type: 'upgrade', biome });
  };

  const dragSession = useRef<{ id: string; fromSlot: number | null; moved: boolean } | null>(null);
  const dragListen = useRef<{ move: (pointer: PointerEvent) => void; up: (pointer: PointerEvent) => void } | null>(null);
  useEffect(() => () => {
    const listen = dragListen.current;
    if (!listen) return;
    window.removeEventListener('pointermove', listen.move, true);
    window.removeEventListener('pointerup', listen.up, true);
    dragListen.current = null;
    dragSession.current = null;
  }, []);
  const [teamGhost, setTeamGhost] = useState<{ x: number; y: number; label: string } | null>(null);
  const [dropSlot, setDropSlot] = useState<number | null>(null);

  const slotFromPoint = (x: number, y: number) => {
    const read = (slot: Element | null) => (slot instanceof HTMLElement ? teamSlotIndex(slot.dataset.teamSlot) : null);
    for (const node of document.elementsFromPoint(x, y)) {
      const index = read(node.closest('[data-team-slot]'));
      if (index != null) return index;
    }
    let found: number | null = null;
    for (const slot of document.querySelectorAll<HTMLElement>('[data-team-slot]')) {
      const rect = slot.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) continue;
      const index = read(slot);
      if (index != null) found = index;
    }
    return found;
  };

  const removeFromTeam = (instanceId: string) => {
    const ids = Array.from({ length: 6 }, (_, index) => team[index]?.instanceId || '');
    if (ids.filter(Boolean).length <= 1) {
      setActionFeedback('Giữ ít nhất 1 thú trong đội.');
      return;
    }
    const leaving = team.find((beast) => beast?.instanceId === instanceId);
    const next = [...ids];
    const leavingIndex = next.indexOf(instanceId);
    if (leavingIndex >= 0) next[leavingIndex] = '';
    onUpdateTeam(next);
    setActionFeedback(`Bỏ ${leaving?.nickname || 'thú'} khỏi đội.`);
  };

  const reorderTeam = (from: number, to: number) => {
    if (from === to) {
      setSelectedTeamSlot(to);
      return;
    }
    const ids = Array.from({ length: 6 }, (_, index) => team[index]?.instanceId || '');
    if (!ids[from]) return;
    if (ids[to]) {
      const next = [...ids];
      [next[from], next[to]] = [next[to], next[from]];
      onUpdateTeam(next);
      setSelectedTeamSlot(to);
      setActionFeedback(`${team[from]?.nickname || 'Thú'} sang ô ${to + 1}.`);
      return;
    }
    const moving = ids[from];
    const next = [...ids];
    next[from] = '';
    next[to] = moving;
    onUpdateTeam(next);
    setSelectedTeamSlot(to);
    setActionFeedback(`${team[from]?.nickname || 'Thú'} sang ô ${to + 1}.`);
  };

  const placeOnTeam = (instanceId: string, slotIdx = selectedTeamSlot) => {
    const ids = Array.from({ length: 6 }, (_, index) => team[index]?.instanceId || '');
    const slot = teamSlotIndex(slotIdx);
    if (slot == null) return;
    const from = ids.indexOf(instanceId);
    const targetBeast = beasts.find((beast) => beast.instanceId === instanceId);
    if (!targetBeast) return;

    if (from === slot) {
      removeFromTeam(instanceId);
      return;
    }
    if (from >= 0) {
      const next = [...ids];
      next[from] = ids[slot] || '';
      next[slot] = instanceId;
      onUpdateTeam(next);
      setSelectedTeamSlot(slot);
      setActionFeedback(`${targetBeast.nickname} sang ô ${slot + 1}.`);
      return;
    }

    const onTeam = ids.filter((id) => id.length > 0).length;
    if (onTeam >= TEAM_BEAST_LIMIT && !ids[slot]) {
      setActionFeedback('Đội chỉ có 3 thú.');
      return;
    }
    const next = [...ids];
    const replaced = beasts.find((beast) => beast.instanceId === next[slot]);
    next[slot] = instanceId;
    onUpdateTeam(next);
    setSelectedTeamSlot(slot);
    setActionFeedback(replaced ? `${targetBeast.nickname} vào ô ${slot + 1}, thay ${replaced.nickname}.` : `${targetBeast.nickname} vào ô ${slot + 1}.`);
  };

  const beginTeamDrag = (event: ReactPointerEvent, instanceId: string, fromSlot: number | null, keepScroll = false) => {
    if (event.button !== 0) return;
    if (!keepScroll) event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startY = event.clientY;
    const nickname = beasts.find((beast) => beast.instanceId === instanceId)?.nickname || 'Thú';
    if (dragListen.current) {
      window.removeEventListener('pointermove', dragListen.current.move, true);
      window.removeEventListener('pointerup', dragListen.current.up, true);
    }
    dragSession.current = { id: instanceId, fromSlot, moved: false };

    const move = (pointer: PointerEvent) => {
      const session = dragSession.current;
      if (!session) return;
      if (!session.moved && Math.hypot(pointer.clientX - startX, pointer.clientY - startY) < 6) return;
      session.moved = true;
      setTeamGhost({ x: pointer.clientX, y: pointer.clientY, label: nickname });
      setDropSlot(slotFromPoint(pointer.clientX, pointer.clientY));
    };
    const up = (pointer: PointerEvent) => {
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      dragListen.current = null;
      const session = dragSession.current;
      dragSession.current = null;
      setTeamGhost(null);
      setDropSlot(null);
      if (!session) return;
        if (!session.moved) {
          const owned = beasts.find((beast) => beast.instanceId === session.id);
          const slot = session.fromSlot ?? team.findIndex((beast) => beast?.instanceId === session.id);
          if (slot >= 0) setSelectedTeamSlot(slot);
          if (owned) onSelectActiveBeast(owned);
          return;
        }
      const target = slotFromPoint(pointer.clientX, pointer.clientY);
      if (target == null) return;
      if (session.fromSlot != null) reorderTeam(session.fromSlot, target);
      else placeOnTeam(session.id, target);
    };
    dragListen.current = { move, up };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
  };

  const renderTeamSlot = (slotIdx: number, compact = false) => {
    const member = team[slotIdx];
    const species = member ? BEAST_CATALOG[member.speciesId] || BEAST_CATALOG.ember_lizard : null;
    const isSlotSelected = selectedTeamSlot === slotIdx;
    const isDrop = dropSlot === slotIdx;
    const rowLabel = slotIdx < 3 ? 'Gần địch' : 'Phía sau';
    return (
      <Box
        key={slotIdx}
        data-team-slot={slotIdx}
        role="button"
        tabIndex={0}
        onPointerDown={member ? (event) => beginTeamDrag(event, member.instanceId, slotIdx) : () => setSelectedTeamSlot(slotIdx)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          setSelectedTeamSlot(slotIdx);
          if (member) onSelectActiveBeast(member);
        }}
        aria-label={member ? `${member.nickname}, ô ${slotIdx + 1} hàng ${rowLabel}` : `Ô ${slotIdx + 1} hàng ${rowLabel}, trống`}
        sx={{
          flex: 1,
          minWidth: 0,
          p: 0.55,
          borderRadius: 1.5,
          bgcolor: member ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255,255,255,0.03)',
          border: `1px ${isSlotSelected || isDrop ? 'solid' : 'dashed'} ${isDrop ? '#4ade80' : isSlotSelected ? '#fde047' : member ? '#38bdf8' : 'rgba(255,255,255,0.15)'}`,
          textAlign: 'center',
          position: 'relative',
          cursor: member ? 'grab' : 'pointer',
          minHeight: compact ? 40 : { xs: 68, sm: 88 },
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          touchAction: 'none',
        }}
      >
        {compact && member ? (
          <Typography variant="caption" sx={{ color: '#f8fafc', fontSize: '0.62rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
            {member.nickname}
          </Typography>
        ) : !member || !species ? (
          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.62rem', fontWeight: 700 }}>
            Trống
          </Typography>
        ) : (
          <>
            <Box sx={{ height: 48, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
              <MythicBeastVisual
                speciesId={member.speciesId}
                element={species.element}
                stage={species.stage}
                level={member.level}
                rarity={species.rarity}
                isShiny={member.isShiny}
                variant={member.variant}
                size={48}
              />
            </Box>
            <Typography
              variant="caption"
              fontWeight={900}
              sx={{ color: '#f8fafc', fontSize: '0.64rem', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              {member.nickname}
            </Typography>
            {team.filter(Boolean).length > 1 && (
              <Box
                component="button"
                type="button"
                aria-label={`Bỏ ${member.nickname} khỏi đội`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  removeFromTeam(member.instanceId);
                }}
                sx={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  width: 18,
                  height: 18,
                  p: 0,
                  border: 0,
                  borderRadius: '50%',
                  bgcolor: 'rgba(15,23,42,0.85)',
                  color: '#f87171',
                  fontSize: '0.68rem',
                  fontWeight: 900,
                  cursor: 'pointer',
                  lineHeight: 1,
                }}
              >
                ×
              </Box>
            )}
          </>
        )}
      </Box>
    );
  };

  const renderFormation = () => (
    narrowRoster ? (
      <Box sx={{ display: 'flex', gap: 0.4 }}>
        {[0, 1, 2, 3, 4, 5].map((slot) => renderTeamSlot(slot, true))}
      </Box>
    ) : (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.45 }}>
        <Typography variant="caption" sx={{ color: '#7dd3fc', fontWeight: 800, fontSize: '0.62rem' }}>
          Hàng trên
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.6 }}>{[0, 1, 2].map((slot) => renderTeamSlot(slot))}</Box>
        <Typography variant="caption" sx={{ color: '#cbd5e1', fontWeight: 800, fontSize: '0.62rem', mt: 0.3 }}>
          Hàng dưới
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.6 }}>{[3, 4, 5].map((slot) => renderTeamSlot(slot))}</Box>
      </Box>
    )
  );

  return (
    <Box sx={{ width: '100%', height: view === 'habitat' || view === 'roster' ? '100%' : undefined, minHeight: 0, py: view === 'habitat' || view === 'roster' ? 0 : 1, display: 'flex', flexDirection: 'column' }}>
      {view === 'habitat' && (
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          borderRadius: 0,
          overflow: 'hidden',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#090e17',
        }}
      >
        {/* Top Habitat Control Header */}
        <Box
          sx={{
            position: 'absolute',
            top: 8,
            left: 8,
            right: 8,
            zIndex: 40,
            p: 1,
            borderRadius: 2,
            background: 'linear-gradient(90deg, rgba(15,23,42,0.82) 0%, rgba(30,41,59,0.78) 100%)',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="subtitle1" fontWeight={900} sx={{ color: currentBiome.accentColor }}>
              {currentBiome.shortName}
            </Typography>
            <Chip
              label={`Lv.${currentBiomeLevel} · ${Math.min(beasts.length, maxRoamingCapacity)}/${maxRoamingCapacity} thú`}
              size="small"
              sx={{
                bgcolor: 'rgba(255,255,255,0.08)',
                color: currentBiome.accentColor,
                fontWeight: 800,
                border: `1px solid ${currentBiome.fenceColor}`,
              }}
            />
            {currentBiomeLevel < 5 && (
              <Button
                size="small"
                variant="outlined"
                onClick={handleUpgradeBiome}
                sx={{
                  py: 0.2,
                  px: 1,
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  borderColor: '#fde047',
                  color: '#fde047',
                  textTransform: 'none',
                }}
              >
                Nâng cấp · {currentBiomeLevel * 800} vàng
              </Button>
            )}
          </Box>

          {/* Biome Switcher & Unlock Buttons */}
          <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
            {(Object.keys(BIOME_CONFIG) as HabitatBiome[]).map((bKey) => {
              const cfg = BIOME_CONFIG[bKey];
              const active = biome === bKey;
              const isUnlocked = unlockedBiomes.includes(bKey);
              return (
                <Button
                  key={bKey}
                  size="small"
                  variant={active ? 'contained' : 'outlined'}
                  onClick={() => handleSelectOrUnlockBiome(bKey)}
                  sx={{
                    fontWeight: 800,
                    fontSize: '0.7rem',
                    borderRadius: 2,
                    textTransform: 'none',
                    bgcolor: active ? cfg.fenceColor : isUnlocked ? 'rgba(15,23,42,0.7)' : 'rgba(15,23,42,0.9)',
                    color: active ? '#000' : isUnlocked ? '#cbd5e1' : '#fde047',
                    borderColor: isUnlocked ? cfg.fenceColor : 'rgba(250, 204, 21, 0.45)',
                    '&:hover': { bgcolor: active ? cfg.fenceColor : 'rgba(255,255,255,0.08)' },
                  }}
                >
                  {isUnlocked
                    ? `${cfg.shortName} ${biomeLevels[bKey] || 1}`
                    : `Mở ${cfg.shortName}`}
                </Button>
              );
            })}
          </Box>
        </Box>

        {/* Visual Interactive 3D WebGL Habitat Field where Beasts Roam & Eat */}
        <Box
          sx={{
            position: 'relative',
            flex: 1,
            minHeight: 0,
            width: '100%',
            background: currentBiome.skyBg,
            overflow: 'hidden',
            userSelect: 'none',
          }}
        >
          {/* 3D WebGL Sanctuary Biome Scenery Canvas (Real .glb Trees, Rocks, Pillars, Totems & Crystals) */}
          <canvas
            ref={habitatCanvasRef}
            width={1600}
            height={900}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: 10,
              overflow: 'visible',
            }}
          >
          {droppedFoods.map((food) => (
            <Box
              key={food.id}
              aria-hidden
              sx={{
                position: 'absolute',
                left: `${food.x}%`,
                top: `${food.y}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: 15,
                width: 16,
                height: 16,
                borderRadius: '50% 46% 48% 52%',
                background: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #ea580c 58%, #7c2d12 100%)',
                boxShadow: '0 3px 6px rgba(0,0,0,0.55)',
                animation: 'foodBounce 0.8s ease-in-out infinite alternate',
                '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
              }}
            />
          ))}

          {/* Roaming Owned Beasts inside the Habitat */}
          {roamingAgents.map((agent) => {
            const b = beasts.find((item) => item.instanceId === agent.instanceId);
            if (!b) return null;
            const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
            const isSelected = b.instanceId === activeBeast.instanceId;
            const isInTeam = team.some((t) => t?.instanceId === b.instanceId);

            return (
              <Box
                key={b.instanceId}
                ref={(node: HTMLDivElement | null) => {
                  if (!node) {
                    penNodeRef.current.delete(b.instanceId);
                    return;
                  }
                  const spot = penMotionRef.current.get(b.instanceId);
                  const current = penNodeRef.current.get(b.instanceId);
                  penNodeRef.current.set(b.instanceId, { root: node, face: current?.face ?? null });
                  if (spot && node.dataset.placed !== '1') {
                    node.style.left = `${spot.x}%`;
                    node.style.top = `${spot.y}%`;
                    node.dataset.placed = '1';
                  }
                }}
                onClick={() => handleClickHabitatBeast(b)}
                sx={{
                  position: 'absolute',
                  transform: 'translate(-50%, -50%)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  '&:hover': { filter: 'brightness(1.2)' },
                }}
              >
                {/* Mood / Coin / Heart Bubble */}
                {agent.moodBubble && (
                  <Box
                    sx={{
                      mb: -0.5,
                      px: 0.8,
                      py: 0.1,
                      borderRadius: 2,
                      bgcolor: 'rgba(15, 23, 42, 0.9)',
                      border: `1px solid ${currentBiome.fenceColor}`,
                      fontSize: '0.68rem',
                      fontWeight: 900,
                      color: '#fde047',
                      whiteSpace: 'nowrap',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
                    }}
                  >
                    {agent.moodBubble}
                  </Box>
                )}

                {/* Custom Mythic Beast 3D Model Walking (with Biological Growth Stage) */}
                <Box
                  ref={(node: HTMLDivElement | null) => {
                    const current = penNodeRef.current.get(b.instanceId);
                    if (current) current.face = node;
                    else if (node) penNodeRef.current.set(b.instanceId, { root: node, face: node });
                  }}
                  sx={{ display: 'flex', justifyContent: 'center' }}
                >
                  <MythicBeastVisual
                    speciesId={b.speciesId}
                    element={bSpecies.element}
                    stage={bSpecies.stage}
                    level={b.level}
                    rarity={bSpecies.rarity}
                    isShiny={b.isShiny}
                    variant={b.variant}
                    size={74}
                    isWalking={true}
                    facingDirection="right"
                  />
                </Box>

                <Box
                  sx={{
                    mt: -0.6,
                    minWidth: 72,
                    maxWidth: 108,
                    px: 0.7,
                    py: 0.25,
                    borderRadius: 1.2,
                    bgcolor: isSelected ? 'rgba(248, 250, 252, 0.95)' : 'rgba(9, 14, 23, 0.88)',
                    border: '1px solid rgba(255,255,255,0.38)',
                    textAlign: 'center',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.55)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Typography
                    variant="caption"
                    noWrap
                    sx={{
                      display: 'block',
                      fontSize: '0.7rem',
                      fontWeight: 900,
                      color: isSelected ? '#0f172a' : '#f8fafc',
                      lineHeight: 1.15,
                    }}
                  >
                    {b.nickname}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      fontSize: '0.58rem',
                      fontWeight: 800,
                      color: isSelected ? '#0369a1' : '#cbd5e1',
                      lineHeight: 1.1,
                    }}
                  >
                    Lv.{b.level}
                    {isInTeam ? ' · Đội' : ''}
                  </Typography>
                </Box>
              </Box>
            );
          })}
          </Box>

          <HabitatNextStep
            key={wayTick}
            onClaimed={() => {
              setWayTick((value) => value + 1);
              onRefreshData();
            }}
            onGo={(place) => {
              if (place === 'roster') onOpenRoster?.();
              if (place === 'map') onOpenCampaign?.();
              if (place === 'summon') onOpenSummon?.();
            }}
          />

          {/* Bottom Habitat Action Bar */}
          <Box
            sx={{
              position: 'absolute',
              bottom: 10,
              left: 16,
              right: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
              zIndex: 90,
            }}
          >
            {actionFeedback && (
              <Typography
                variant="caption"
                fontWeight={800}
                sx={{
                  position: 'absolute',
                  bottom: 48,
                  left: 0,
                  color: '#fde047',
                  textShadow: '0 1px 4px #000',
                }}
              >
                {actionFeedback}
              </Typography>
            )}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                size="small"
                variant="contained"
                startIcon={<FeedIcon />}
                onClick={handleDropFoodInHabitat}
                sx={{
                  bgcolor: '#f97316',
                  color: '#000',
                  fontWeight: 900,
                  borderRadius: 2,
                  boxShadow: '0 4px 14px rgba(249, 115, 22, 0.4)',
                  '&:hover': { bgcolor: '#ea580c' },
                }}
              >
                Cho ăn ({resources.foodBait})
              </Button>

              <Button
                size="small"
                variant="contained"
                startIcon={<PetIcon />}
                onClick={() => handleClickHabitatBeast(activeBeast)}
                sx={{
                  bgcolor: '#ec4899',
                  color: '#fff',
                  fontWeight: 900,
                  borderRadius: 2,
                  '&:hover': { bgcolor: '#db2777' },
                }}
              >
                Vuốt ve
              </Button>
            </Box>

            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                size="small"
                variant="contained"
                startIcon={<AfkIcon />}
                onClick={handleCollectAfk}
                aria-label={
                  afkPeek.gold > 0
                    ? `Thu hoạch ${afkPeek.gold} vàng và ${afkPeek.food} thức ăn`
                    : 'Thu hoạch, chưa có phần thưởng'
                }
                sx={{
                  background: afkPeek.gold > 0
                    ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                    : 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                  color: '#000',
                  fontWeight: 900,
                  borderRadius: 2,
                  textTransform: 'none',
                }}
              >
                {afkPeek.gold > 0 ? `Thu hoạch · ${afkPeek.gold} vàng` : 'Thu hoạch · trống'}
              </Button>

              <Button
                size="small"
                variant="outlined"
                startIcon={<TeamIcon />}
                onClick={() => (onOpenRoster ? onOpenRoster() : setOpenTeamModal(true))}
                sx={{
                  bgcolor: 'rgba(9, 14, 23, 0.85)',
                  borderColor: '#38bdf8',
                  color: '#38bdf8',
                  fontWeight: 900,
                  borderRadius: 2,
                  textTransform: 'none',
                }}
              >
                Sửa đội
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>
      )}

      {view === 'roster' && (
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.2, overflow: { xs: 'auto', sm: 'hidden' } }}>
        <Box sx={{ width: { sm: 300 }, flex: { xs: '0 1 auto', sm: '0 0 300px' }, maxHeight: { xs: '34%', sm: 'none' }, minHeight: 0, minWidth: 0, display: 'flex' }}>
          <Box
            sx={{
              p: 1.2,
              borderRadius: 3,
              bgcolor: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid rgba(255,255,255,0.08)',
              flex: 1,
              minHeight: 0,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
              <Typography variant="subtitle1" fontWeight={800} sx={{ color: '#f8fafc' }}>
                Thú ({beasts.length})
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 800 }}>
                  {resources.shards} mảnh
                </Typography>
                <Button size="small" variant="outlined" onClick={() => setOpenCodex(true)} sx={{ color: '#c4b5fd', borderColor: '#8b5cf6', fontWeight: 900, textTransform: 'none' }}>
                  Sổ tay {codexDiscoveredCount}/{codexTotalCount}
                </Button>
              </Box>
            </Box>

            {/* LIVE 3V3 ACTIVE TEAM SLOTS BAR WITH 1-CLICK DESELECT */}
            <Box
              sx={{
                mb: 1.5,
                p: 1,
                borderRadius: 2,
                bgcolor: 'rgba(9, 14, 23, 0.9)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
              }}
            >
              <Typography variant="caption" fontWeight={900} sx={{ color: '#38bdf8', display: 'block', mb: 0.2, fontSize: '0.72rem' }}>
                Đội {team.filter(Boolean).length} thú
              </Typography>
              {renderFormation()}
            </Box>

            {/* 5-Group Filter Bar */}
            <Box sx={{ display: 'flex', gap: 0.6, mb: 1.2 }} role="group" aria-label="Lọc theo tộc">
              <Button
                size="small"
                aria-pressed={selectedGroup === 'all'}
                aria-label="Tất cả"
                onClick={() => setSelectedGroup('all')}
                sx={{
                  minWidth: 32,
                  width: 32,
                  height: 32,
                  p: 0,
                  borderRadius: '50%',
                  fontSize: '0.85rem',
                  bgcolor: selectedGroup === 'all' ? '#38bdf8' : 'transparent',
                  color: selectedGroup === 'all' ? '#082f49' : '#94a3b8',
                  border: '1px solid',
                  borderColor: selectedGroup === 'all' ? '#38bdf8' : 'rgba(255,255,255,0.16)',
                }}
              >
                ✦
              </Button>
              {(Object.keys(GROUP_CONFIG) as CreatureGroup[]).map((grpKey) => {
                const gCfg = GROUP_CONFIG[grpKey];
                const isAct = selectedGroup === grpKey;
                return (
                  <Button
                    key={grpKey}
                    size="small"
                    aria-pressed={isAct}
                    aria-label={gCfg.label}
                    onClick={() => setSelectedGroup(grpKey)}
                    sx={{
                      minWidth: 32,
                      width: 32,
                      height: 32,
                      p: 0,
                      borderRadius: '50%',
                      fontSize: '0.95rem',
                      bgcolor: isAct ? gCfg.color : 'transparent',
                      color: isAct ? '#0f172a' : '#e2e8f0',
                      border: '1px solid',
                      borderColor: isAct ? gCfg.color : 'rgba(255,255,255,0.16)',
                      '&:hover': { bgcolor: isAct ? gCfg.color : 'rgba(255,255,255,0.06)' },
                    }}
                  >
                    {gCfg.icon}
                  </Button>
                );
              })}
            </Box>

            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns: { xs: 'none', sm: 'repeat(3, minmax(0, 1fr))' },
                gridAutoFlow: { xs: 'column', sm: 'row' },
                gridAutoColumns: { xs: '92px', sm: 'auto' },
                alignContent: 'start',
                gap: 0.7,
                overflowX: { xs: 'auto', sm: 'hidden' },
                overflowY: { xs: 'hidden', sm: 'auto' },
                pr: 0.4,
              }}
            >
              {filteredBeasts.map((b) => {
                const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
                const isSelected = b.instanceId === activeBeast.instanceId;
                const teamIndex = team.findIndex((member) => member?.instanceId === b.instanceId);
                const isInTeam = teamIndex >= 0;
                const bElem = ELEMENT_CONFIG[bSpecies.element] || ELEMENT_CONFIG.fire;

                return (
                  <Box
                    key={b.instanceId}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={isInTeam ? `Kéo ${b.nickname}, ô ${teamIndex + 1}` : `Chọn ${b.nickname}`}
                    onPointerDown={(event) => beginTeamDrag(event, b.instanceId, isInTeam ? teamIndex : null, true)}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter' && event.key !== ' ') return;
                      event.preventDefault();
                      onSelectActiveBeast(b);
                    }}
                    sx={{
                      minWidth: 0,
                      p: 0.6,
                      borderRadius: 1.5,
                      textAlign: 'center',
                      position: 'relative',
                      cursor: 'grab',
                      touchAction: { xs: 'pan-x', sm: 'pan-y' },
                      bgcolor: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${isSelected ? '#38bdf8' : 'rgba(255,255,255,0.06)'}`,
                    }}
                  >
                    <Box sx={{ position: 'relative', zIndex: 2, pointerEvents: 'none' }}>
                      <MythicBeastVisual
                        speciesId={b.speciesId}
                        element={bSpecies.element}
                        stage={bSpecies.stage}
                        level={b.level}
                        rarity={bSpecies.rarity}
                        isShiny={b.isShiny}
                        variant={b.variant}
                        size={72}
                      />
                      {isInTeam && (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                            minWidth: 16,
                            height: 16,
                            borderRadius: '50%',
                            bgcolor: '#38bdf8',
                            color: '#082f49',
                            fontSize: '0.62rem',
                            fontWeight: 900,
                            display: 'grid',
                            placeItems: 'center',
                            pointerEvents: 'none',
                          }}
                        >
                          {teamIndex + 1}
                        </Box>
                      )}
                    </Box>
                    <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1 }}>
                      {'★'.repeat(Math.max(1, b.stars))}
                    </Typography>
                    <Typography variant="caption" fontWeight={800} title={b.nickname} sx={{ display: 'block', color: '#f8fafc', lineHeight: 1.2 }}>
                      {b.nickname}
                    </Typography>
                    <Typography variant="caption" sx={{ color: bElem.color, fontSize: '0.62rem', fontWeight: 800 }}>
                      {bElem.icon} {bElem.label} · Lv.{b.level}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>

        <Box sx={{ flex: { xs: '1 0 auto', sm: '1 1 auto' }, minWidth: 0, minHeight: { xs: 'auto', sm: 0 }, display: 'flex' }}>
          <BeastDetailPanel
            beast={activeBeast}
            resources={resources}
            actionFeedback={actionFeedback}
            prefersReducedMotion={!!prefersReducedMotion}
            onTrain={handleTrain}
            onStarUp={handleStarUp}
            onFeed={handleFeed}
            onPet={() => handleClickHabitatBeast(activeBeast)}
            onEvolve={handleEvolve}
            onEquipRune={handleEquipRune}
            onForgeRune={(rune) => {
              const res = beastInventoryService.forgeRune(rune);
              setActionFeedback(res.message);
              onRefreshData();
            }}
          />
        </Box>
      </Box>
      )}

      <Dialog
        open={openCodex}
        onClose={() => setOpenCodex(false)}
        maxWidth="md"
        fullWidth
        aria-labelledby="beast-handbook-title"
        PaperProps={{ sx: { bgcolor: '#090e17', border: '1px solid rgba(139,92,246,0.5)', borderRadius: 3, color: '#f8fafc' } }}
      >
        <DialogTitle id="beast-handbook-title" sx={{ color: '#c4b5fd', fontWeight: 900, pb: 0.5 }}>
          Sổ tay {codexDiscoveredCount}/{codexTotalCount}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1 }}>
            <TextField
              fullWidth
              size="small"
              value={codexSearch}
              onChange={(event) => setCodexSearch(event.target.value)}
              placeholder="Tìm loài"
              inputProps={{ 'aria-label': 'Tìm loài trong sổ tay' }}
              sx={{ '& .MuiOutlinedInput-root': { color: '#f8fafc', bgcolor: 'rgba(255,255,255,0.04)' } }}
            />
            <Button
              size="small"
              variant={codexFiltersOpen ? 'contained' : 'outlined'}
              aria-expanded={codexFiltersOpen}
              onClick={() => setCodexFiltersOpen((open) => !open)}
              sx={{ flexShrink: 0, textTransform: 'none', fontWeight: 800, color: codexFiltersOpen ? '#0b1020' : '#c4b5fd', borderColor: '#8b5cf6' }}
            >
              Lọc
            </Button>
          </Box>
          {codexFiltersOpen && (
          <Box sx={{ mb: 1.25 }}>
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1 }}>
            {([
              ['all', `Tất cả (${codexTotalCount})`],
              ['owned', `Đã có (${codexDiscoveredCount})`],
              ['undiscovered', `Chưa có (${codexTotalCount - codexDiscoveredCount})`],
            ] as const).map(([filter, label]) => (
              <Button
                key={filter}
                size="small"
                variant={codexFilter === filter ? 'contained' : 'outlined'}
                onClick={() => setCodexFilter(filter)}
                aria-pressed={codexFilter === filter}
                sx={{ textTransform: 'none', fontWeight: 800, color: codexFilter === filter ? '#0b1020' : '#c4b5fd', borderColor: '#8b5cf6' }}
              >
                {label}
              </Button>
            ))}
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <CodexSelect
              label="Độ hiếm"
              value={codexRarity}
              onChange={setCodexRarity}
              options={[{ value: 'all', label: 'Mọi độ hiếm' }, ...Object.entries(RARITY_CONFIG).map(([id, cfg]) => ({ value: id as BeastRarity, label: cfg.label }))]}
            />
            <CodexSelect
              label="Tộc"
              value={codexGroup}
              onChange={setCodexGroup}
              options={[{ value: 'all', label: 'Mọi tộc' }, ...Object.entries(GROUP_CONFIG).map(([id, cfg]) => ({ value: id as CreatureGroup, label: cfg.label }))]}
            />
            <CodexSelect
              label="Hệ"
              value={codexElement}
              onChange={setCodexElement}
              options={[{ value: 'all', label: 'Mọi hệ' }, ...Object.entries(ELEMENT_CONFIG).map(([id, cfg]) => ({ value: id as BeastElement, label: `${cfg.icon} ${cfg.label}` }))]}
            />
            <CodexSelect
              label="Mùa"
              value={codexSeason}
              onChange={setCodexSeason}
              options={[{ value: 'all', label: 'Mọi mùa' }, ...Object.entries(SEASON_CONFIG).map(([id, cfg]) => ({ value: id as BeastSeason, label: `${cfg.icon} ${cfg.label}` }))]}
            />
            <CodexSelect
              label="Nguồn"
              value={codexObtain}
              onChange={setCodexObtain}
              options={[
                { value: 'all', label: 'Mọi nguồn' },
                { value: 'shard', label: 'Đổi mảnh' },
                { value: 'campaign', label: 'Ải' },
              ]}
            />
            <CodexSelect
              label="Sắp xếp"
              value={codexSort}
              onChange={setCodexSort}
              options={[
                { value: 'owned', label: 'Đã có, thường trước' },
                { value: 'pokedex', label: 'Số thứ tự' },
                { value: 'name', label: 'Tên' },
                { value: 'rarity', label: 'Hiếm dần' },
                { value: 'element', label: 'Hệ' },
              ]}
            />
            <Button
              size="small"
              onClick={() => {
                setCodexRarity('all');
                setCodexGroup('all');
                setCodexElement('all');
                setCodexSeason('all');
                setCodexObtain('all');
                setCodexSort('owned');
                setCodexSearch('');
              }}
              sx={{ textTransform: 'none', fontWeight: 800, color: '#c4b5fd' }}
            >
              Xóa lọc
            </Button>
          </Box>
          <Box sx={{ mt: 1 }}>
            {SEASON_ROAD.map((beat) => {
              const season = SEASON_CONFIG[beat.id];
              const active = codexSeason === beat.id;
              return (
                <Typography
                  key={beat.id}
                  variant="caption"
                  display="block"
                  sx={{ color: active ? '#f8fafc' : '#94a3b8', fontWeight: active ? 800 : 500, lineHeight: 1.45 }}
                >
                  {season.icon} {beat.text}
                </Typography>
              );
            })}
          </Box>
          </Box>
          )}
          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 1 }}>
            {codexEntries.length} loài
          </Typography>
          <Box>
          {codexLookId && (
            <Box sx={{ position: 'sticky', top: 0, zIndex: 2, mb: 1.25, bgcolor: '#090e17' }}>
              <CodexFormLook speciesId={codexLookId} beasts={beasts} />
            </Box>
          )}
          {codexEntries.length === 0 && (
            <Typography variant="body2" sx={{ color: '#94a3b8', py: 2 }}>
              Không có loài khớp bộ lọc.
            </Typography>
          )}
          <Grid container spacing={1.25}>
            {codexEntries.map((entry) => {
              const owned = ownedSpeciesIds.has(entry.id);
              const entryRole = ROLE_CONFIG[entry.role] || ROLE_CONFIG.fighter;
              const entryElement = ELEMENT_CONFIG[entry.element] || ELEMENT_CONFIG.fire;
              const entryRarity = RARITY_CONFIG[entry.rarity] || RARITY_CONFIG.Rare;
              return (
                <Grid item xs={12} sm={6} key={entry.id}>
                  <Box
                    onClick={() => setCodexLookId(entry.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setCodexLookId(entry.id);
                      }
                    }}
                    aria-pressed={codexLookId === entry.id}
                    aria-label={`${entry.name}, ${owned ? 'đã có' : 'chưa có'}`}
                    sx={{
                    height: '100%',
                    p: 1.5,
                    display: 'flex',
                    gap: 1.25,
                    alignItems: 'flex-start',
                    borderRadius: 2,
                    cursor: 'pointer',
                    border: codexLookId === entry.id ? '2px solid #38bdf8' : owned ? '2px solid #4ade80' : '1px dashed rgba(148,163,184,0.72)',
                    bgcolor: codexLookId === entry.id ? 'rgba(56,189,248,0.16)' : owned ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.02)',
                  }}>
                    <CodexPortrait speciesId={entry.id} element={entry.element} stage={entry.stage} rarity={entry.rarity} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#f8fafc' }}>
                        {entry.name}
                      </Typography>
                      <Typography variant="caption" display="block" sx={{ color: owned ? '#86efac' : '#94a3b8', fontWeight: 800 }}>
                        {owned ? 'Đã có' : 'Chưa có'}
                      </Typography>
                      <Typography variant="caption" display="block" sx={{ color: '#cbd5e1' }}>
                        {entryElement.icon} {entryElement.label} · {entryRole.label}
                      </Typography>
                      <Typography variant="caption" display="block" sx={{ color: entryRarity.color, fontWeight: 800, mt: 0.25 }}>
                        {entryRarity.label}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenCodex(false)} sx={{ color: '#c4b5fd', fontWeight: 900 }}>Đóng</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={habitatConfirm !== null}
        onClose={() => setHabitatConfirm(null)}
        maxWidth="xs"
        fullWidth
        aria-labelledby="habitat-confirm-title"
        PaperProps={{ sx: { bgcolor: '#090e17', border: '1px solid rgba(56,189,248,0.45)', borderRadius: 3, color: '#f8fafc' } }}
      >
        {habitatConfirm && (() => {
          const targetBiome = habitatConfirm.biome;
          const targetConfig = BIOME_CONFIG[targetBiome];
          const unlockCost = HABITAT_UNLOCK_COST[targetBiome];
          const upgradeCost = (biomeLevels[targetBiome] || 1) * 800;
          const title = habitatConfirm.type === 'unlock' ? `Mở ${targetConfig.shortName}` : `Nâng ${targetConfig.shortName}`;
          return (
            <>
              <DialogTitle id="habitat-confirm-title" sx={{ color: targetConfig.accentColor, fontWeight: 900, pb: 0.5 }}>
                {title}
              </DialogTitle>
              <DialogContent>
                <Typography variant="body2" sx={{ color: '#fde047', fontWeight: 900 }}>
                  {habitatConfirm.type === 'unlock'
                    ? `${unlockCost.gold.toLocaleString('vi-VN')} vàng${unlockCost.gems ? ` + ${unlockCost.gems}💎` : ''}`
                    : `${upgradeCost.toLocaleString('vi-VN')} vàng`}
                </Typography>
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={() => setHabitatConfirm(null)} sx={{ color: '#cbd5e1', fontWeight: 800 }}>
                  Để sau
                </Button>
                <Button onClick={handleConfirmHabitatAction} variant="contained" sx={{ fontWeight: 900 }}>
                  Xác nhận
                </Button>
              </DialogActions>
            </>
          );
        })()}
      </Dialog>

      {/* 3v3 Team Selection Modal */}
      <Dialog
        open={openTeamModal}
        onClose={() => setOpenTeamModal(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { bgcolor: '#090e17', border: '1px solid #38bdf8', borderRadius: 3, color: '#f8fafc' } }}
      >
        <DialogContent sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={900} sx={{ color: '#38bdf8', mb: 0.4 }}>
            Sửa đội
          </Typography>
          <Box sx={{ mb: 1.5 }}>{renderFormation()}</Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {modeledBeasts.map((b) => {
              const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
              const posIndex = team.findIndex((t) => t?.instanceId === b.instanceId);
              return (
                <Box
                  key={b.instanceId}
                  onPointerDown={(event) => beginTeamDrag(event, b.instanceId, posIndex >= 0 ? posIndex : null)}
                  aria-label={`${b.nickname}, cấp ${b.level}`}
                  sx={{
                    width: 92,
                    p: 0.6,
                    borderRadius: 1.5,
                    textAlign: 'center',
                    cursor: 'grab',
                    touchAction: 'none',
                    position: 'relative',
                    bgcolor: posIndex >= 0 ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${posIndex >= 0 ? '#38bdf8' : 'rgba(255,255,255,0.08)'}`,
                  }}
                >
                  {posIndex >= 0 && (
                    <Box sx={{ position: 'absolute', top: 4, right: 4, width: 16, height: 16, borderRadius: '50%', bgcolor: '#38bdf8', color: '#082f49', fontSize: '0.62rem', fontWeight: 900, display: 'grid', placeItems: 'center' }}>
                      {posIndex + 1}
                    </Box>
                  )}
                  <Box sx={{ pointerEvents: 'none' }}>
                    <MythicBeastVisual speciesId={b.speciesId} element={bSpecies.element} rarity={bSpecies.rarity} isShiny={b.isShiny} variant={b.variant} size={56} />
                  </Box>
                  <Typography variant="caption" sx={{ display: 'block', color: '#f8fafc', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {b.nickname}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </DialogContent>
      </Dialog>

      {teamGhost && (
        <Box
          sx={{
            position: 'fixed',
            left: teamGhost.x + 12,
            top: teamGhost.y + 12,
            zIndex: 2000,
            px: 1,
            py: 0.4,
            borderRadius: 1.5,
            bgcolor: '#0f172a',
            border: '1px solid #38bdf8',
            color: '#f8fafc',
            fontSize: '0.75rem',
            fontWeight: 800,
            pointerEvents: 'none',
          }}
        >
          {teamGhost.label}
        </Box>
      )}

      <style>{`
        @keyframes foodBounce {
          0% { transform: translate(-50%, -50%) scale(1); }
          100% { transform: translate(-50%, -65%) scale(1.15); }
        }
      `}</style>
    </Box>
  );
};
