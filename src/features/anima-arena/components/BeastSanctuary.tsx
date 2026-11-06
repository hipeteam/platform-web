import { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';
import {
  Box,
  ButtonBase,
  Typography,
  Grid,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import {
  Restaurant as FeedIcon,
  Savings as AfkIcon,
  Group as TeamIcon,
  CheckCircle as SelectedIcon,
  Favorite as PetIcon,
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
} from '../services/beastCatalog';
import { CAMPAIGN_SPECIES_IDS } from '../data/campaignStages';
import {
  beastInventoryService,
  HABITAT_UNLOCK_COST,
  type UserResources,
} from '../services/beastInventoryService';
import { loadEnvironmentProp3D, registerBeast3DViewport, type PropModelKey } from '../services/threeModelCache';
import {
  GROUND_DIFF_URL,
  biomeGroundKind,
  createHabitatPen,
  createOrganicIsland,
  createSkyDome,
  placeNaturalProp,
} from '../services/organicScenery';
import { MythicBeastVisual } from './MythicBeastVisual';
import { BeastDetailPanel } from './BeastDetailPanel';

/** Overlay ellipse matching the 3D yard so sprites stay inside the fence. */
const PEN_CX = 50;
const PEN_CY = 54;
const PEN_RX = 41;
const PEN_RY = 33;
/** Walk inset leaves room for nameplates so they are not clipped at the fence. */
const WALK_RX = PEN_RX * 0.62;
const WALK_RY = PEN_RY * 0.52;

function clampInsidePen(
  x: number,
  y: number,
  vx: number,
  vy: number
): { x: number; y: number; vx: number; vy: number } {
  const nx = (x - PEN_CX) / WALK_RX;
  const ny = (y - PEN_CY) / WALK_RY;
  const d2 = nx * nx + ny * ny;
  if (d2 <= 1) return { x, y, vx, vy };
  const len = Math.sqrt(d2) || 1;
  const nnx = nx / len;
  const nny = ny / len;
  const dot = vx * nnx + vy * nny;
  return {
    x: PEN_CX + nnx * WALK_RX * 0.96,
    y: PEN_CY + nny * WALK_RY * 0.96,
    vx: dot > 0 ? vx - 2 * dot * nnx : vx,
    vy: dot > 0 ? vy - 2 * dot * nny : vy,
  };
}

function habitatCardAnchor(x: number, y: number): string {
  const tx = x < PEN_CX - 14 ? '8%' : x > PEN_CX + 14 ? '-108%' : '-50%';
  const ty = y < PEN_CY - 10 ? '4%' : y > PEN_CY + 12 ? '-108%' : '-50%';
  return `translate(${tx}, ${ty})`;
}

function randomPointInPen(spread = 0.7): { x: number; y: number } {
  const ang = Math.random() * Math.PI * 2;
  const r = Math.sqrt(Math.random()) * spread;
  return {
    x: PEN_CX + Math.cos(ang) * PEN_RX * r,
    y: PEN_CY + Math.sin(ang) * PEN_RY * r,
  };
}

export interface BeastSanctuaryProps {
  beasts: PlayerBeast[];
  activeBeast: PlayerBeast;
  onSelectActiveBeast: (beast: PlayerBeast) => void;
  team: PlayerBeast[];
  onUpdateTeam: (teamIds: string[]) => void;
  resources: UserResources;
  onRefreshData: () => void;
  view?: 'habitat' | 'roster';
  onOpenRoster?: () => void;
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
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [openTeamModal, setOpenTeamModal] = useState(false);
  const [selectedTeamSlot, setSelectedTeamSlot] = useState(0);
  const [openCodex, setOpenCodex] = useState(false);
  const [codexSearch, setCodexSearch] = useState('');
  const [codexFilter, setCodexFilter] = useState<'all' | 'owned' | 'undiscovered'>('all');
  const [codexGroup, setCodexGroup] = useState<CreatureGroup | 'all'>('all');
  const [codexElement, setCodexElement] = useState<BeastElement | 'all'>('all');
  const [codexRarity, setCodexRarity] = useState<BeastRarity | 'all'>('all');
  const [codexObtain, setCodexObtain] = useState<'all' | 'shard' | 'campaign'>('all');
  const [codexSeason, setCodexSeason] = useState<BeastSeason | 'all'>('all');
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
    for (let t = 0; t < fenceTrees; t++) {
      const tree = placeNaturalProp('tree', biome === 'forest' ? 2.15 : 1.7);
      const ang = (t / fenceTrees) * Math.PI * 2 + 0.18;
      tree.position.set(Math.cos(ang) * 10.6, 0.06, Math.sin(ang) * 5.9);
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
    if (selectedGroup === 'all') return true;
    const s = BEAST_CATALOG[b.speciesId];
    return s && s.group === selectedGroup;
  });
  const ownedSpeciesIds = new Set(beasts.map((beast) => beast.speciesId));
  const codexSpecies = Object.values(BEAST_CATALOG);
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
      return !query || (isOwned && `${entry.name} ${entry.title} ${entry.id}`.toLocaleLowerCase('vi').includes(query));
    })
    .sort((a, b) => a.pokedexId - b.pokedexId);

  // Sync roaming agents when beasts list or habitat capacity changes
  useEffect(() => {
    setRoamingAgents((prev) => {
      return beasts.slice(0, maxRoamingCapacity).map((b, idx) => {
        const existing = prev.find((a) => a.instanceId === b.instanceId);
        if (existing) return existing;
        const angle = (idx * 1.3) % (Math.PI * 2);
        const startX = PEN_CX + Math.cos(angle) * PEN_RX * 0.42;
        const startY = PEN_CY + Math.sin(angle) * PEN_RY * 0.38;
        const vx = Math.cos(angle) * 0.45;
        return {
          instanceId: b.instanceId,
          x: startX,
          y: startY,
          vx,
          vy: Math.sin(angle) * 0.3,
          facing: vx >= 0 ? 'right' : 'left',
          moodBubble: idx % 2 === 0 ? '🪙' : '❤️',
        };
      });
    });
  }, [beasts]);

  // Autonomous Roaming & Eating Loop inside the Habitat Enclosure
  useEffect(() => {
    const timer = setInterval(() => {
      setRoamingAgents((prev) =>
        prev.map((agent) => {
          let { x, y, vx, vy, facing, moodBubble } = agent;

          // If there is dropped food on the floor, steer toward the nearest food
          if (droppedFoods.length > 0) {
            const target = droppedFoods[0];
            const dx = target.x - x;
            const dy = target.y - y;
            const dist = Math.hypot(dx, dy);
            if (dist < 6) {
              // Eat food!
              setDroppedFoods((foods) => foods.slice(1));
              moodBubble = '😋 +5❤️';
            } else {
              vx = (dx / dist) * 0.9;
              vy = (dy / dist) * 0.65;
            }
          } else if (Math.random() < 0.06) {
            // Random gentle direction change
            vx = (Math.random() - 0.5) * 0.9;
            vy = (Math.random() - 0.5) * 0.6;
          }

          x += vx;
          y += vy;
          ({ x, y, vx, vy } = clampInsidePen(x, y, vx, vy));

          facing = vx >= 0 ? 'right' : 'left';

          // Periodically spawn coin/heart bubble above beast
          if (!moodBubble && Math.random() < 0.03) {
            moodBubble = Math.random() < 0.5 ? '🪙' : '❤️';
          }

          return {
            ...agent,
            x,
            y,
            vx,
            vy,
            facing,
            moodBubble,
          };
        })
      );
    }, 80);

    return () => clearInterval(timer);
  }, [droppedFoods]);

  const handleClickHabitatBeast = (b: PlayerBeast) => {
    onSelectActiveBeast(b);
    const res = beastInventoryService.petBeast(b.instanceId);
    if (res.beast) onSelectActiveBeast(res.beast);
    setRoamingAgents((prev) =>
      prev.map((a) =>
        a.instanceId === b.instanceId ? { ...a, moodBubble: res.success ? '💖' : '💤' } : a,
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

  const toggleTeamMember = (instanceId: string, slotIdx = selectedTeamSlot) => {
    const currentTeamIds = team.map((b) => b.instanceId);
    const targetBeast = beasts.find((b) => b.instanceId === instanceId);
    const slot = Math.max(0, Math.min(2, slotIdx));

    if (currentTeamIds.includes(instanceId)) {
      if (currentTeamIds.length <= 1) {
        setActionFeedback('Giữ ít nhất 1 thú trong đội.');
        return;
      }
      const nextIds = currentTeamIds.filter((id) => id !== instanceId);
      setActionFeedback(`Bỏ ${targetBeast?.nickname || 'thú'} khỏi đội (${nextIds.length}/3).`);
      onUpdateTeam(nextIds);
      return;
    }

    let nextIds = [...currentTeamIds];
    if (slot < nextIds.length) {
      const replaced = beasts.find((b) => b.instanceId === nextIds[slot]);
      nextIds[slot] = instanceId;
      setActionFeedback(
        replaced
          ? `${targetBeast?.nickname} vào ô ${slot + 1}, thay ${replaced.nickname}.`
          : `${targetBeast?.nickname} vào ô ${slot + 1}.`,
      );
    } else if (nextIds.length < 3) {
      nextIds.push(instanceId);
      setActionFeedback(`${targetBeast?.nickname} vào đội (${nextIds.length}/3).`);
    } else {
      const replaced = beasts.find((b) => b.instanceId === nextIds[2]);
      nextIds[2] = instanceId;
      setActionFeedback(`${targetBeast?.nickname} thay ${replaced?.nickname || 'ô 3'}.`);
    }
    onUpdateTeam(nextIds);
  };

  return (
    <Box sx={{ width: '100%', height: view === 'habitat' ? '100%' : undefined, minHeight: 0, py: view === 'habitat' ? 0 : 1, display: 'flex', flexDirection: 'column' }}>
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
              label={`Lv.${currentBiomeLevel} · ${Math.min(beasts.length, maxRoamingCapacity)}/${maxRoamingCapacity}`}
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
                Nâng cấp · {currentBiomeLevel * 800}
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
            const isInTeam = team.some((t) => t.instanceId === b.instanceId);

            return (
              <Box
                key={b.instanceId}
                onClick={() => handleClickHabitatBeast(b)}
                sx={{
                  position: 'absolute',
                  left: `${agent.x}%`,
                  top: `${agent.y}%`,
                  transform: habitatCardAnchor(agent.x, agent.y),
                  zIndex: Math.round(agent.y),
                  cursor: 'pointer',
                  transition: 'left 0.08s linear, top 0.08s linear, transform 0.12s linear',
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
                  facingDirection={agent.facing}
                />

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
                Đội {team.length}/3
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>
      )}

      {view === 'roster' && (
      <Grid container spacing={3}>
        {/* LEFT: Beast Roster with 5-Group Filter Tabs */}
        <Grid item xs={12} md={4}>
          <Box
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid rgba(255,255,255,0.08)',
              height: '100%',
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
              <Typography variant="subtitle1" fontWeight={800} sx={{ color: '#f8fafc' }}>
                Linh thú ({beasts.length})
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 800 }}>
                  {resources.shards} Mảnh 💎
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
              <Typography variant="caption" fontWeight={900} sx={{ color: '#38bdf8', display: 'block', mb: 0.6, fontSize: '0.66rem' }}>
                Đội {team.length}/3 · bấm ô rồi chọn thú
              </Typography>
              <Grid container spacing={0.8}>
                {[0, 1, 2].map((slotIdx) => {
                  const member = team[slotIdx];
                  const isSlotSelected = selectedTeamSlot === slotIdx;
                  return (
                    <Grid item xs={4} key={slotIdx}>
                      <Box
                        onClick={() => {
                          setSelectedTeamSlot(slotIdx);
                          if (member) onSelectActiveBeast(member);
                        }}
                        sx={{
                          p: 0.6,
                          borderRadius: 1.5,
                          bgcolor: member ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255,255,255,0.03)',
                          border: `1px ${isSlotSelected ? 'solid' : 'dashed'} ${isSlotSelected ? '#fde047' : member ? '#38bdf8' : 'rgba(255,255,255,0.15)'}`,
                          boxShadow: isSlotSelected ? '0 0 0 1px #fde047' : 'none',
                          textAlign: 'center',
                          position: 'relative',
                          cursor: 'pointer',
                          minHeight: 54,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                        }}
                      >
                        <Typography variant="caption" sx={{ fontSize: '0.56rem', color: '#94a3b8', fontWeight: 800 }}>
                          {slotIdx === 0 ? 'Ô 1' : `Ô ${slotIdx + 1}`}
                        </Typography>
                        {!member ? (
                          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.58rem', fontWeight: 700 }}>
                            Trống
                          </Typography>
                        ) : (
                          <>
                            <Box sx={{ height: 40, display: 'grid', placeItems: 'center' }}>
                              <MythicBeastVisual
                                speciesId={member.speciesId}
                                element={(BEAST_CATALOG[member.speciesId] || BEAST_CATALOG.ember_lizard).element}
                                stage={(BEAST_CATALOG[member.speciesId] || BEAST_CATALOG.ember_lizard).stage}
                                level={member.level}
                                rarity={(BEAST_CATALOG[member.speciesId] || BEAST_CATALOG.ember_lizard).rarity}
                                isShiny={member.isShiny}
                                variant={member.variant}
                                size={40}
                              />
                            </Box>
                            <Typography
                              variant="caption"
                              fontWeight={900}
                              sx={{
                                color: '#f8fafc',
                                fontSize: '0.64rem',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {member.nickname}
                            </Typography>
                            <Typography variant="caption" sx={{ fontSize: '0.56rem', color: '#fde047', fontWeight: 800 }}>
                              Lv.{member.level}
                            </Typography>
                            {team.length > 1 && (
                              <Box
                                component="span"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleTeamMember(member.instanceId);
                                }}
                                sx={{
                                  position: 'absolute',
                                  top: 2,
                                  right: 4,
                                  fontSize: '0.62rem',
                                  fontWeight: 900,
                                  color: '#f87171',
                                  cursor: 'pointer',
                                  '&:hover': { color: '#ef4444', transform: 'scale(1.2)' },
                                }}
                                title="Bỏ chọn khỏi đội hình"
                              >
                                ✕
                              </Box>
                            )}
                          </>
                        )}
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>

            {/* 5-Group Filter Bar */}
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1.5 }}>
              <Button
                size="small"
                variant={selectedGroup === 'all' ? 'contained' : 'outlined'}
                onClick={() => setSelectedGroup('all')}
                sx={{
                  minWidth: 0,
                  px: 1,
                  py: 0.2,
                  fontSize: '0.65rem',
                  fontWeight: 800,
                  bgcolor: selectedGroup === 'all' ? '#38bdf8' : 'transparent',
                  color: selectedGroup === 'all' ? '#000' : '#94a3b8',
                  borderColor: 'rgba(255,255,255,0.1)',
                }}
              >
                Tất cả
              </Button>
              {(Object.keys(GROUP_CONFIG) as CreatureGroup[]).map((grpKey) => {
                const gCfg = GROUP_CONFIG[grpKey];
                const isAct = selectedGroup === grpKey;
                return (
                  <Button
                    key={grpKey}
                    size="small"
                    variant={isAct ? 'contained' : 'outlined'}
                    onClick={() => setSelectedGroup(grpKey)}
                    sx={{
                      minWidth: 0,
                      px: 0.8,
                      py: 0.2,
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      bgcolor: isAct ? gCfg.color : 'transparent',
                      color: isAct ? '#000' : '#cbd5e1',
                      borderColor: gCfg.color,
                      '&:hover': { bgcolor: isAct ? gCfg.color : 'rgba(255,255,255,0.06)' },
                    }}
                  >
                    {gCfg.icon}
                  </Button>
                );
              })}
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2, maxHeight: 440, overflowY: 'auto', pr: 0.5 }}>
              {filteredBeasts.map((b) => {
                const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
                const isSelected = b.instanceId === activeBeast.instanceId;
                const isInTeam = team.some((t) => t.instanceId === b.instanceId);
                const bGrp = GROUP_CONFIG[bSpecies.group] || GROUP_CONFIG.beast;
                const bRole = ROLE_CONFIG[bSpecies.role] || ROLE_CONFIG.fighter;
                const bElem = ELEMENT_CONFIG[bSpecies.element] || ELEMENT_CONFIG.fire;

                return (
                  <Box
                    key={b.instanceId}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.2,
                      p: 1.2,
                      borderRadius: 2,
                      bgcolor: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${isSelected ? '#38bdf8' : 'rgba(255,255,255,0.06)'}`,
                      transition: 'all 0.2s',
                      position: 'relative',
                      '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.1)' },
                    }}
                  >
                    <MythicBeastVisual
                      speciesId={b.speciesId}
                      element={bSpecies.element}
                      stage={bSpecies.stage}
                      level={b.level}
                      rarity={bSpecies.rarity}
                      isShiny={b.isShiny}
                      variant={b.variant}
                      size={48}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Typography
                          variant="body2"
                          fontWeight={800}
                          sx={{ color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                        >
                          {b.nickname}
                        </Typography>
                        {b.isShiny && (
                          <Typography variant="caption" sx={{ color: '#fde047' }}>
                            ✨
                          </Typography>
                        )}
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.3, flexWrap: 'wrap' }}>
                        <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.68rem' }}>
                          Lv.{b.level} • {b.stars}⭐
                        </Typography>
                        <Chip
                          label={`${bGrp.icon} ${bRole.icon} ${bRole.label}`}
                          size="small"
                          sx={{ height: 16, fontSize: '0.6rem', bgcolor: 'rgba(255,255,255,0.08)', color: bElem.color }}
                        />
                      </Box>
                    </Box>
                    <ButtonBase
                      onClick={() => onSelectActiveBeast(b)}
                      aria-label={`Chọn ${b.nickname}, cấp ${b.level}`}
                      aria-pressed={isSelected}
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        right: 104,
                        zIndex: 1,
                        borderRadius: 2,
                        '&.Mui-focusVisible': { outline: '2px solid #7dd3fc', outlineOffset: 2 },
                      }}
                    />
                    <Button
                      size="small"
                      variant={isInTeam ? 'contained' : 'outlined'}
                      onClick={() => toggleTeamMember(b.instanceId)}
                      sx={{
                        position: 'relative',
                        zIndex: 2,
                        minWidth: 0,
                        px: 1,
                        py: 0.3,
                        fontSize: '0.62rem',
                        fontWeight: 900,
                        borderRadius: 1.5,
                        textTransform: 'none',
                        bgcolor: isInTeam ? 'rgba(239, 68, 68, 0.18)' : 'rgba(56, 189, 248, 0.12)',
                        color: isInTeam ? '#f87171' : '#38bdf8',
                        borderColor: isInTeam ? 'rgba(239, 68, 68, 0.45)' : 'rgba(56, 189, 248, 0.4)',
                        '&:hover': {
                          bgcolor: isInTeam ? 'rgba(239, 68, 68, 0.32)' : 'rgba(56, 189, 248, 0.25)',
                        },
                      }}
                    >
                      {isInTeam ? 'Bỏ' : 'Đội'}
                    </Button>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Grid>

        <Grid item xs={12} md={8}>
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
        </Grid>
      </Grid>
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
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1.5 }}>
            {([
              ['all', `Tất cả (${codexTotalCount})`],
              ['owned', `Đã gặp (${codexDiscoveredCount})`],
              ['undiscovered', `Chưa gặp (${codexTotalCount - codexDiscoveredCount})`],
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
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1.5 }}>
            {([['all', 'Hiếm'], ...Object.entries(RARITY_CONFIG).map(([id, cfg]) => [id, cfg.label] as const)] as const).map(([id, label]) => (
              <Button
                key={id}
                size="small"
                variant={codexRarity === id ? 'contained' : 'outlined'}
                onClick={() => setCodexRarity(id as BeastRarity | 'all')}
                sx={{ textTransform: 'none', fontWeight: 800, minWidth: 0 }}
              >
                {label}
              </Button>
            ))}
            {([['all', 'Nguồn/mùa'], ['shard', 'Đổi mảnh'], ['campaign', 'Ải']] as const).map(([id, label]) => (
              <Button
                key={id}
                size="small"
                variant={codexObtain === id ? 'contained' : 'outlined'}
                onClick={() => setCodexObtain(id)}
                sx={{ textTransform: 'none', fontWeight: 800, minWidth: 0 }}
              >
                {label}
              </Button>
            ))}
            {([['all', 'Mùa'], ...Object.entries(SEASON_CONFIG).map(([id, cfg]) => [id, cfg.label] as const)] as const).map(([id, label]) => (
              <Button
                key={`season-${id}`}
                size="small"
                variant={codexSeason === id ? 'contained' : 'outlined'}
                onClick={() => setCodexSeason(id as BeastSeason | 'all')}
                sx={{ textTransform: 'none', fontWeight: 800, minWidth: 0 }}
              >
                {label}
              </Button>
            ))}
            {([['all', 'Tộc'], ...Object.entries(GROUP_CONFIG).map(([id, cfg]) => [id, cfg.label] as const)] as const).map(([id, label]) => (
              <Button
                key={`group-${id}`}
                size="small"
                variant={codexGroup === id ? 'contained' : 'outlined'}
                onClick={() => setCodexGroup(id as CreatureGroup | 'all')}
                sx={{ textTransform: 'none', fontWeight: 800, minWidth: 0 }}
              >
                {label}
              </Button>
            ))}
            {([['all', 'Hệ'], ...Object.entries(ELEMENT_CONFIG).map(([id, cfg]) => [id, cfg.label] as const)] as const).map(([id, label]) => (
              <Button
                key={`elem-${id}`}
                size="small"
                variant={codexElement === id ? 'contained' : 'outlined'}
                onClick={() => setCodexElement(id as BeastElement | 'all')}
                sx={{ textTransform: 'none', fontWeight: 800, minWidth: 0 }}
              >
                {label}
              </Button>
            ))}
          </Box>
          <TextField
            fullWidth
            size="small"
            value={codexSearch}
            onChange={(event) => setCodexSearch(event.target.value)}
            placeholder="Tìm"
            disabled={codexFilter === 'undiscovered'}
            inputProps={{ 'aria-label': 'Tìm tên linh thú đã khám phá trong sổ tay' }}
            sx={{ mb: 2, '& .MuiOutlinedInput-root': { color: '#f8fafc', bgcolor: 'rgba(255,255,255,0.04)' } }}
          />
          <Grid container spacing={1.25}>
            {codexEntries.map((entry) => {
              const owned = ownedSpeciesIds.has(entry.id);
              const entryGroup = GROUP_CONFIG[entry.group] || GROUP_CONFIG.beast;
              const entryRole = ROLE_CONFIG[entry.role] || ROLE_CONFIG.fighter;
              const entryElement = ELEMENT_CONFIG[entry.element] || ELEMENT_CONFIG.fire;
              const entryRarity = RARITY_CONFIG[entry.rarity] || RARITY_CONFIG.Rare;
              const canEvolveIntoEntry = codexSpecies.some((candidate) => candidate.evolvesTo === entry.id);
              const canBuyFromShardShop = SHARD_SHOP_CATALOG.some((item) => item.speciesId === entry.id);
              return (
                <Grid item xs={12} sm={6} key={entry.id}>
                  <Box sx={{
                    height: '100%',
                    p: 1.5,
                    display: 'flex',
                    gap: 1.25,
                    alignItems: 'flex-start',
                    borderRadius: 2,
                    border: `1px solid ${owned ? `${entryRarity.color}88` : 'rgba(148,163,184,0.2)'}`,
                    bgcolor: owned ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.02)',
                  }}>
                    {owned ? (
                      <MythicBeastVisual speciesId={entry.id} element={entry.element} stage={entry.stage} rarity={entry.rarity} size={58} />
                    ) : (
                      <Box sx={{ width: 58, height: 58, flex: '0 0 58px', borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: 'rgba(148,163,184,0.08)', overflow: 'hidden' }}>
                        <MythicBeastVisual speciesId={entry.id} element={entry.element} stage={entry.stage} rarity={entry.rarity} size={58} undiscovered />
                      </Box>
                    )}
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" fontWeight={900} sx={{ color: owned ? '#f8fafc' : '#94a3b8' }}>
                        {owned ? entry.name : 'Chưa khám phá'}
                      </Typography>
                      {owned ? (
                        <>
                          <Typography variant="caption" display="block" sx={{ color: '#cbd5e1' }}>
                            {entryGroup.icon} {entryGroup.label} · {entryElement.icon} {entryElement.label} · {entryRole.label}
                          </Typography>
                          <Typography variant="caption" display="block" sx={{ color: entryRarity.color, fontWeight: 800, mt: 0.25 }}>
                            {entryRarity.label}
                          </Typography>
                        </>
                      ) : (
                        <>
                          <Typography variant="caption" display="block" sx={{ color: '#64748b' }}>
                            #{entry.pokedexId} · {entryRarity.label} · {entryElement.icon} {entryElement.label}
                          </Typography>
                          <Typography variant="caption" display="block" sx={{ color: '#a5b4fc', mt: 0.35 }}>
                            Gacha{canEvolveIntoEntry ? ' · Tiến hóa' : ''}{canBuyFromShardShop ? ' · Đổi mảnh' : ''}
                          </Typography>
                        </>
                      )}
                    </Box>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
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
          <Typography variant="h6" fontWeight={900} sx={{ color: '#38bdf8', mb: 1 }}>
            Đội {team.length}/3
          </Typography>

          <Grid container spacing={1.5}>
            {beasts.map((b) => {
              const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
              const isSelected = team.some((t) => t.instanceId === b.instanceId);
              const posIndex = team.findIndex((t) => t.instanceId === b.instanceId);
              const bGrp = GROUP_CONFIG[bSpecies.group] || GROUP_CONFIG.beast;
              const bRole = ROLE_CONFIG[bSpecies.role] || ROLE_CONFIG.fighter;

              return (
                <Grid item xs={12} sm={6} key={b.instanceId}>
                  <Box
                    onClick={() => toggleTeamMember(b.instanceId)}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)',
                      border: `2px solid ${isSelected ? '#38bdf8' : 'rgba(255,255,255,0.08)'}`,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.1)' },
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <MythicBeastVisual
                        speciesId={b.speciesId}
                        element={bSpecies.element}
                        rarity={bSpecies.rarity}
                        isShiny={b.isShiny}
                        variant={b.variant}
                        size={44}
                      />
                      <Box>
                        <Typography variant="subtitle2" fontWeight={800}>
                          {b.nickname}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block' }}>
                          Lv.{b.level} • {bGrp.icon} {bRole.label}
                        </Typography>
                        {isSelected && (
                          <Chip
                            label={posIndex === 0 ? '🛡️ Tiên Phong (Slot 1)' : `⚔️ Hậu Phương (Slot ${posIndex + 1})`}
                            size="small"
                            sx={{ mt: 0.4, height: 18, fontSize: '0.6rem', fontWeight: 900, bgcolor: '#38bdf8', color: '#000' }}
                          />
                        )}
                      </Box>
                    </Box>
                    {isSelected && <SelectedIcon sx={{ color: '#38bdf8' }} />}
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </DialogContent>
      </Dialog>

      <style>{`
        @keyframes foodBounce {
          0% { transform: translate(-50%, -50%) scale(1); }
          100% { transform: translate(-50%, -65%) scale(1.15); }
        }
      `}</style>
    </Box>
  );
};
