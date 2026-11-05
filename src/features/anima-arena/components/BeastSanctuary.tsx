import { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Box,
  ButtonBase,
  Typography,
  Grid,
  Button,
  Chip,
  LinearProgress,
  Dialog,
  DialogContent,
} from '@mui/material';
import {
  Upgrade as UpgradeIcon,
  Restaurant as FeedIcon,
  AutoMode as EvolveIcon,
  Star as StarIcon,
  Savings as AfkIcon,
  Group as TeamIcon,
  CheckCircle as SelectedIcon,
  Favorite as PetIcon,
} from '@mui/icons-material';
import type { PlayerBeast, CreatureGroup, SpiritRuneType } from '../types/beast.types';
import {
  BEAST_CATALOG,
  GROUP_CONFIG,
  ROLE_CONFIG,
  ELEMENT_CONFIG,
  RARITY_CONFIG,
} from '../services/beastCatalog';
import {
  beastInventoryService,
  SPIRIT_RUNE_CONFIG,
  HABITAT_UNLOCK_COST,
  type UserResources,
} from '../services/beastInventoryService';
import { loadEnvironmentProp3D, registerBeast3DViewport, type PropModelKey } from '../services/threeModelCache';
import { MythicBeastVisual } from './MythicBeastVisual';

export interface BeastSanctuaryProps {
  beasts: PlayerBeast[];
  activeBeast: PlayerBeast;
  onSelectActiveBeast: (beast: PlayerBeast) => void;
  team: PlayerBeast[];
  onUpdateTeam: (teamIds: string[]) => void;
  resources: UserResources;
  onRefreshData: () => void;
}

type HabitatBiome = 'volcano' | 'ocean' | 'forest' | 'thunder';

interface RoamingAgent {
  instanceId: string;
  x: number; // % 12 to 88
  y: number; // % 28 to 78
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
    badge: 'MỘC & THỔ (+15% Thân Mật)',
    skyBg: 'linear-gradient(180deg, #052e16 0%, #064e3b 55%, #022c22 100%)',
    groundBg: 'radial-gradient(ellipse at 50% 60%, rgba(34, 197, 94, 0.28) 0%, rgba(6, 78, 59, 0.85) 75%, #022c22 100%)',
    fenceColor: '#22c55e',
    accentColor: '#4ade80',
    bonusDesc: 'Suối nguồn cổ thụ giúp linh thú hồi phục thể lực và tăng tốc độ kết nối tâm linh.',
  },
  volcano: {
    name: '🌋 Chuồng Hỏa Sơn',
    badge: 'HỎA & HẮC ÁM (+15% Vàng AFK)',
    skyBg: 'linear-gradient(180deg, #2a0808 0%, #450a0a 55%, #180404 100%)',
    groundBg: 'radial-gradient(ellipse at 50% 60%, rgba(239, 68, 68, 0.3) 0%, rgba(69, 10, 10, 0.85) 75%, #180404 100%)',
    fenceColor: '#ef4444',
    accentColor: '#f87171',
    bonusDesc: 'Mạch dung nham cổ đại rèn luyện vảy giáp và sản sinh khoáng thạch vàng ròng.',
  },
  ocean: {
    name: '🌊 Chuồng Thủy Cung',
    badge: 'THỦY & BĂNG (+15% EXP Tinh Thể)',
    skyBg: 'linear-gradient(180deg, #082f49 0%, #0c4a6e 55%, #041e30 100%)',
    groundBg: 'radial-gradient(ellipse at 50% 60%, rgba(56, 189, 248, 0.3) 0%, rgba(12, 74, 110, 0.85) 75%, #041e30 100%)',
    fenceColor: '#38bdf8',
    accentColor: '#7dd3fc',
    bonusDesc: 'Thánh địa san hô dưới đáy đại dương giúp linh thú hấp thụ linh khí biển sâu.',
  },
  thunder: {
    name: '⚡ Chuồng Đảo Thiên Lôi',
    badge: 'LÔI & QUANG MINH (+15% Tốc Độ)',
    skyBg: 'linear-gradient(180deg, #2e1065 0%, #3b0764 55%, #1e1b4b 100%)',
    groundBg: 'radial-gradient(ellipse at 50% 60%, rgba(234, 179, 8, 0.25) 0%, rgba(59, 7, 100, 0.85) 75%, #1e1b4b 100%)',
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
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [openTeamModal, setOpenTeamModal] = useState(false);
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
  const habitatCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const species = BEAST_CATALOG[activeBeast.speciesId] || BEAST_CATALOG.ember_lizard;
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
    const camera = new THREE.PerspectiveCamera(42, 900 / 280, 0.1, 120);
    camera.position.set(0, 7.2, 14.5);
    camera.lookAt(0, 0.4, 0);

    const biomePalette: Record<HabitatBiome, { ground: number; rim: number; light: number; props: PropModelKey[] }> = {
      forest: { ground: 0x064e3b, rim: 0x22c55e, light: 0x4ade80, props: ['tree', 'plant', 'rock', 'totem', 'tree'] },
      volcano: { ground: 0x450a0a, rim: 0xef4444, light: 0xf97316, props: ['rock', 'pillar', 'totem', 'rock', 'pillar'] },
      ocean: { ground: 0x0c4a6e, rim: 0x38bdf8, light: 0x7dd3fc, props: ['plant', 'pillar', 'rock', 'totem', 'plant'] },
      thunder: { ground: 0x3b0764, rim: 0xeab308, light: 0xfde047, props: ['totem', 'pillar', 'rock', 'tree', 'totem'] },
    };
    const pal = biomePalette[biome];

    const ambLight = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambLight);
    const dirLight = new THREE.DirectionalLight(pal.light, 2.2);
    dirLight.position.set(6, 12, 8);
    scene.add(dirLight);

    // 3D Isometric Sanctuary Island Base
    const islandGeo = new THREE.CylinderGeometry(8.8, 9.4, 0.55, 48);
    const islandMat = new THREE.MeshStandardMaterial({
      color: pal.ground,
      roughness: 0.75,
      metalness: 0.15,
    });
    const islandMesh = new THREE.Mesh(islandGeo, islandMat);
    islandMesh.scale.set(1.35, 1, 0.72);
    islandMesh.position.y = -0.35;
    scene.add(islandMesh);

    const ringGeo = new THREE.RingGeometry(8.4, 8.75, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: pal.rim,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.scale.set(1.35, 1, 0.72);
    ringMesh.position.y = -0.05;
    scene.add(ringMesh);

    // Floating 3D Mana Crystals around the Sanctuary perimeter
    const crystalGroup = new THREE.Group();
    const crystalGeo = new THREE.OctahedronGeometry(0.38, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: pal.light,
      emissive: pal.rim,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.8,
    });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(crystalGeo, crystalMat);
      const ang = (i / 6) * Math.PI * 2;
      c.position.set(Math.cos(ang) * 9.5, 0.8 + (i % 2) * 0.4, Math.sin(ang) * 4.8);
      crystalGroup.add(c);
    }
    scene.add(crystalGroup);

    // Load real .glb 3D Props around the Sanctuary perimeter
    let disposed = false;
    const propPositions: [number, number, number, number][] = [
      [-9.2, -0.05, -2.8, 2.3],
      [9.2, -0.05, -2.6, 2.4],
      [-7.5, -0.05, -4.4, 2.1],
      [7.4, -0.05, -4.3, 2.2],
      [0.0, -0.05, -5.2, 2.5],
      [-10.2, -0.05, 1.5, 1.9],
      [10.2, -0.05, 1.5, 1.9],
    ];
    propPositions.forEach(([px, py, pz, h], idx) => {
      const key = pal.props[idx % pal.props.length];
      loadEnvironmentProp3D(key, h, pal.light)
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
      onTick: (_dt, elapsed) => {
        crystalGroup.children.forEach((c, idx) => {
          c.rotation.y = elapsed * 1.4 + idx;
          c.position.y = 0.75 + Math.sin(elapsed * 2.2 + idx) * 0.22;
        });
      },
    });

    return () => {
      disposed = true;
      unregister();
      islandGeo.dispose();
      islandMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      crystalGeo.dispose();
      crystalMat.dispose();
    };
  }, [biome]);

  const groupInfo = GROUP_CONFIG[species.group] || GROUP_CONFIG.beast;
  const roleInfo = ROLE_CONFIG[species.role] || ROLE_CONFIG.fighter;
  const elemInfo = ELEMENT_CONFIG[species.element] || ELEMENT_CONFIG.fire;
  const rarityInfo = RARITY_CONFIG[species.rarity] || RARITY_CONFIG.Rare;

  // Filtered beasts by Group
  const filteredBeasts = beasts.filter((b) => {
    if (selectedGroup === 'all') return true;
    const s = BEAST_CATALOG[b.speciesId];
    return s && s.group === selectedGroup;
  });

  // Sync roaming agents when beasts list or habitat capacity changes
  useEffect(() => {
    setRoamingAgents((prev) => {
      return beasts.slice(0, maxRoamingCapacity).map((b, idx) => {
        const existing = prev.find((a) => a.instanceId === b.instanceId);
        if (existing) return existing;
        const startX = 18 + ((idx * 19) % 64);
        const startY = 34 + ((idx * 17) % 40);
        const angle = (idx * 1.3) % (Math.PI * 2);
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

          // Bounce off enclosure fences
          if (x < 12) {
            x = 12;
            vx = Math.abs(vx);
          } else if (x > 88) {
            x = 88;
            vx = -Math.abs(vx);
          }
          if (y < 28) {
            y = 28;
            vy = Math.abs(vy);
          } else if (y > 78) {
            y = 78;
            vy = -Math.abs(vy);
          }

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

  // Click a roaming beast in the habitat to pet & collect coin
  const handleClickHabitatBeast = (b: PlayerBeast) => {
    onSelectActiveBeast(b);
    const res = beastInventoryService.getResources();
    res.gold += 50;
    beastInventoryService.saveResources(res);

    const allBeasts = beastInventoryService.getBeasts();
    const idx = allBeasts.findIndex((item) => item.instanceId === b.instanceId);
    if (idx !== -1) {
      allBeasts[idx].bond = Math.min(100, allBeasts[idx].bond + 2);
      beastInventoryService.saveBeasts(allBeasts);
    }

    setRoamingAgents((prev) =>
      prev.map((a) => (a.instanceId === b.instanceId ? { ...a, moodBubble: '💖 +50🪙' } : a))
    );
    setActionFeedback(`💖 Bạn vừa vuốt ve [${b.nickname}] trong chuồng: Nhận +50 🪙 Vàng & +2 Độ thân mật!`);
    onRefreshData();
  };

  // Drop food directly into the habitat floor
  const handleDropFoodInHabitat = () => {
    if (resources.foodBait < 1) {
      setActionFeedback('⚠️ Đã hết Thức Ăn! Hãy bấm Thu Hoạch AFK hoặc thắng trận để nhận thêm.');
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
        x: 25 + Math.random() * 50,
        y: 38 + Math.random() * 32,
      },
    ]);
    setActionFeedback(`🍖 Đã rải Thức Ăn Linh Hồn vào chuồng! Các thần thú đang chạy lại ăn (+5 Thân mật).`);
    onRefreshData();
  };

  // Habitat AFK Harvest
  const handleCollectAfk = () => {
    const res = beastInventoryService.collectAfkHabitatRewards();
    setActionFeedback(`🌾 Đã thu hoạch Chuồng Sinh Thái sau ${res.hours} giờ: +${res.gold} 🪙 Vàng, +${res.food} 🍖 Thức Ăn!`);
    onRefreshData();
  };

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

  const canEvolve = !!species.evolvesTo && activeBeast.level >= (species.evolveLevel || 16);
  const starUpCost = activeBeast.stars * 20;

  // Habitat Unlock & Upgrade Handlers
  const handleSelectOrUnlockBiome = (bKey: HabitatBiome) => {
    if (unlockedBiomes.includes(bKey)) {
      setBiome(bKey);
      return;
    }
    const res = beastInventoryService.unlockBiome(bKey);
    setActionFeedback(res.message);
    if (res.success) {
      setUnlockedBiomes(res.unlocked);
      setBiome(bKey);
      onRefreshData();
    }
  };

  const handleUpgradeBiome = () => {
    const res = beastInventoryService.upgradeBiome(biome);
    setActionFeedback(res.message);
    if (res.success) {
      setBiomeLevels(beastInventoryService.getBiomeLevels());
      onRefreshData();
    }
  };

  // Smooth 1-Click Select / Deselect Beast in 3v3 Team (No blocking browser alerts!)
  const toggleTeamMember = (instanceId: string) => {
    let currentTeamIds = team.map((b) => b.instanceId);
    const targetBeast = beasts.find((b) => b.instanceId === instanceId);
    if (currentTeamIds.includes(instanceId)) {
      if (currentTeamIds.length <= 1) {
        setActionFeedback('⚠️ Đội hình xuất chiến cần giữ lại ít nhất 1 thần thú tiên phong!');
        return;
      }
      currentTeamIds = currentTeamIds.filter((id) => id !== instanceId);
      setActionFeedback(`➖ Đã bỏ chọn [${targetBeast?.nickname || 'Thần thú'}] khỏi đội hình 3v3.`);
    } else {
      if (currentTeamIds.length >= 3) {
        // Automatically replace the 3rd slot so 1-click selection always works smoothly
        const replacedId = currentTeamIds[2];
        const replacedBeast = beasts.find((b) => b.instanceId === replacedId);
        currentTeamIds = [currentTeamIds[0], currentTeamIds[1], instanceId];
        setActionFeedback(
          `🔄 Đã đưa [${targetBeast?.nickname}] vào Đội hình 3v3 (thay thế vị trí của [${replacedBeast?.nickname}])!`
        );
      } else {
        currentTeamIds.push(instanceId);
        setActionFeedback(`✅ Đã chọn [${targetBeast?.nickname}] vào Đội hình chiến đấu 3v3 (${currentTeamIds.length}/3)!`);
      }
    }
    beastInventoryService.saveActiveTeam(currentTeamIds);
    onUpdateTeam(currentTeamIds);
  };

  return (
    <Box sx={{ width: '100%', py: 1 }}>
      {/* =====================================================================
          1. INTERACTIVE MULTI-BIOME LIVING HABITAT ENCLOSURE (CHUỒNG THÚ MÔI TRƯỜNG)
         ===================================================================== */}
      <Box
        sx={{
          mb: 3,
          borderRadius: 4,
          overflow: 'hidden',
          border: `2px solid ${currentBiome.fenceColor}`,
          boxShadow: `0 16px 40px rgba(0,0,0,0.75), 0 0 24px ${currentBiome.fenceColor}33`,
          bgcolor: '#090e17',
        }}
      >
        {/* Top Habitat Control Header */}
        <Box
          sx={{
            p: 2,
            background: 'linear-gradient(90deg, rgba(15,23,42,0.95) 0%, rgba(30,41,59,0.95) 100%)',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1.5,
          }}
        >
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="h6" fontWeight={900} sx={{ color: currentBiome.accentColor }}>
                🏡 {currentBiome.name.toUpperCase()} (CẤP {currentBiomeLevel}/5)
              </Typography>
              <Chip
                label={`${currentBiome.badge} • Sức chứa: ${Math.min(beasts.length, maxRoamingCapacity)}/${maxRoamingCapacity}`}
                size="small"
                sx={{
                  bgcolor: 'rgba(255,255,255,0.08)',
                  color: currentBiome.accentColor,
                  fontWeight: 900,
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
                    fontSize: '0.68rem',
                    fontWeight: 900,
                    borderColor: '#fde047',
                    color: '#fde047',
                    bgcolor: 'rgba(250, 204, 21, 0.1)',
                  }}
                >
                  ⬆️ Nâng Chuồng Lv.{currentBiomeLevel + 1} ({currentBiomeLevel * 800} 🪙)
                </Button>
              )}
            </Box>
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 0.3 }}>
              {currentBiome.bonusDesc} (Mới vào mở sẵn Chuồng Rừng; các Chuồng nguyên tố khác cần mở khóa bằng Vàng/Kim Cương!)
            </Typography>
          </Box>

          {/* Biome Switcher & Unlock Buttons */}
          <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
            {(Object.keys(BIOME_CONFIG) as HabitatBiome[]).map((bKey) => {
              const cfg = BIOME_CONFIG[bKey];
              const active = biome === bKey;
              const isUnlocked = unlockedBiomes.includes(bKey);
              const unlockCost = HABITAT_UNLOCK_COST[bKey];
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
                    ? `${cfg.name} (Lv.${biomeLevels[bKey] || 1})`
                    : `🔒 Mở ${cfg.name} (${unlockCost.gold}🪙${unlockCost.gems > 0 ? `+${unlockCost.gems}💎` : ''})`}
                </Button>
              );
            })}
          </Box>
        </Box>

        {/* Visual Interactive 3D WebGL Habitat Field where Beasts Roam & Eat */}
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            height: { xs: 250, sm: 290 },
            background: currentBiome.skyBg,
            overflow: 'hidden',
            userSelect: 'none',
          }}
        >
          {/* 3D WebGL Sanctuary Biome Scenery Canvas (Real .glb Trees, Rocks, Pillars, Totems & Crystals) */}
          <canvas
            ref={habitatCanvasRef}
            width={900}
            height={280}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          {/* Isometric Pasture Floor */}
          <Box
            sx={{
              position: 'absolute',
              inset: '18% 4% 8% 4%',
              borderRadius: '28px',
              background: currentBiome.groundBg,
              border: `2px dashed ${currentBiome.fenceColor}88`,
              boxShadow: `inset 0 0 40px rgba(0,0,0,0.65), 0 8px 24px rgba(0,0,0,0.5)`,
              opacity: 0.55,
              zIndex: 0,
            }}
          />

          {/* Dropped Food Items on the Habitat Floor */}
          {droppedFoods.map((food) => (
            <Box
              key={food.id}
              sx={{
                position: 'absolute',
                left: `${food.x}%`,
                top: `${food.y}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: 15,
                fontSize: '1.6rem',
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.8))',
                animation: 'foodBounce 0.8s ease-in-out infinite alternate',
              }}
            >
              🍖
            </Box>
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
                  transform: 'translate(-50%, -50%)',
                  zIndex: Math.round(agent.y),
                  cursor: 'pointer',
                  transition: 'left 0.08s linear, top 0.08s linear',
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

                {/* Ground Shadow & Nameplate */}
                <Box
                  sx={{
                    mt: -0.8,
                    px: 0.9,
                    py: 0.15,
                    borderRadius: 1.5,
                    bgcolor: isSelected ? 'rgba(56, 189, 248, 0.9)' : 'rgba(9, 14, 23, 0.82)',
                    border: `1px solid ${isSelected ? '#fff' : 'rgba(255,255,255,0.2)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.4,
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: '0.62rem',
                      fontWeight: 900,
                      color: isSelected ? '#000' : '#f8fafc',
                      lineHeight: 1.1,
                    }}
                  >
                    {b.nickname} (Lv.{b.level})
                  </Typography>
                  {isInTeam && (
                    <Box component="span" sx={{ fontSize: '0.6rem' }}>
                      ⚔️
                    </Box>
                  )}
                </Box>
              </Box>
            );
          })}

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
                RẢI THỨC ĂN VÀO CHUỒNG ({resources.foodBait} 🍖)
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
                VUỐT VE [{activeBeast.nickname}] (+50 🪙)
              </Button>
            </Box>

            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                size="small"
                variant="contained"
                startIcon={<AfkIcon />}
                onClick={handleCollectAfk}
                sx={{
                  background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                  color: '#000',
                  fontWeight: 900,
                  borderRadius: 2,
                }}
              >
                THU HOẠCH SẢN LƯỢNG AFK
              </Button>

              <Button
                size="small"
                variant="outlined"
                startIcon={<TeamIcon />}
                onClick={() => setOpenTeamModal(true)}
                sx={{
                  bgcolor: 'rgba(9, 14, 23, 0.85)',
                  borderColor: '#38bdf8',
                  color: '#38bdf8',
                  fontWeight: 900,
                  borderRadius: 2,
                }}
              >
                XẾP ĐỘI HÌNH 3V3 ({team.length}/3)
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* =====================================================================
          2. ROSTER & ACTIVE BEAST TRAINING STUDIO
         ===================================================================== */}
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
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle1" fontWeight={800} sx={{ color: '#f8fafc' }}>
                KHO LINH THÚ ({beasts.length})
              </Typography>
              <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 800 }}>
                {resources.shards} Mảnh 💎
              </Typography>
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
                ⚔️ ĐỘI HÌNH XUẤT CHIẾN 3V3 ({team.length}/3 — Bấm ✕ để bỏ chọn nhanh):
              </Typography>
              <Grid container spacing={0.8}>
                {[0, 1, 2].map((slotIdx) => {
                  const member = team[slotIdx];
                  return (
                    <Grid item xs={4} key={slotIdx}>
                      <Box
                        onClick={() => member && onSelectActiveBeast(member)}
                        sx={{
                          p: 0.6,
                          borderRadius: 1.5,
                          bgcolor: member ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255,255,255,0.03)',
                          border: `1px dashed ${member ? '#38bdf8' : 'rgba(255,255,255,0.15)'}`,
                          textAlign: 'center',
                          position: 'relative',
                          cursor: member ? 'pointer' : 'default',
                          minHeight: 54,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                        }}
                      >
                        <Typography variant="caption" sx={{ fontSize: '0.56rem', color: '#94a3b8', fontWeight: 800 }}>
                          {slotIdx === 0 ? '🛡️ TIÊN PHONG' : `⚔️ HẬU PHƯƠNG ${slotIdx}`}
                        </Typography>
                        {member ? (
                          <>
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
                        ) : (
                          <Typography variant="caption" sx={{ fontSize: '0.6rem', color: '#64748b' }}>
                            + Trống
                          </Typography>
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
                          label={`${bGrp.icon} ${bRole.icon}`}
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
                      {isInTeam ? '✕ Bỏ Chọn' : '+ Chọn Đội'}
                    </Button>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Grid>

        {/* RIGHT: Active Beast Detail, Training, Star-Up & Evolution */}
        <Grid item xs={12} md={8}>
          <Box
            sx={{
              p: { xs: 2, sm: 3 },
              borderRadius: 3,
              bgcolor: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Header info */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.5, flexWrap: 'wrap' }}>
                  <Typography variant="h5" fontWeight={900} sx={{ color: '#f8fafc' }}>
                    {activeBeast.nickname}
                  </Typography>
                  {/* Group Badge */}
                  <Chip
                    label={`${groupInfo.icon} ${groupInfo.label}`}
                    size="small"
                    sx={{ bgcolor: `${groupInfo.color}22`, color: groupInfo.color, border: `1px solid ${groupInfo.color}`, fontWeight: 900, fontSize: '0.68rem' }}
                  />
                  {/* Role Badge */}
                  <Chip
                    label={`${roleInfo.icon} ${roleInfo.label}`}
                    size="small"
                    sx={{ bgcolor: `${roleInfo.color}22`, color: roleInfo.color, border: `1px solid ${roleInfo.color}`, fontWeight: 900, fontSize: '0.68rem' }}
                  />
                  {/* Element Badge */}
                  <Chip
                    label={elemInfo.badge}
                    size="small"
                    sx={{ bgcolor: elemInfo.color, color: '#000', fontWeight: 900, fontSize: '0.68rem' }}
                  />
                  {/* Rarity Badge */}
                  <Chip
                    label={rarityInfo.label}
                    size="small"
                    sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: rarityInfo.color, fontWeight: 900, fontSize: '0.68rem' }}
                  />
                  {activeBeast.variant && activeBeast.variant !== 'normal' && (
                    <Chip label={`BIẾN THỂ ${activeBeast.variant.toUpperCase()}`} size="small" sx={{ bgcolor: '#fde047', color: '#000', fontWeight: 900 }} />
                  )}
                </Box>
                {/* Passive Trait Info & Group Synergy */}
                <Typography variant="caption" sx={{ color: '#eab308', display: 'block', fontWeight: 700 }}>
                  ⚡ Nội Tại Tộc: [{species.passiveTrait.name}] — {species.passiveTrait.description}
                </Typography>
                <Typography variant="caption" sx={{ color: '#38bdf8', display: 'block', fontWeight: 600 }}>
                  🌟 Hào Quang Nhóm [{groupInfo.label}]: {groupInfo.bonus}
                </Typography>
              </Box>

              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="h6" fontWeight={900} sx={{ color: '#38bdf8' }}>
                  CẤP {activeBeast.level}
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.2, justifyContent: 'flex-end', mt: 0.3 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <StarIcon
                      key={s}
                      sx={{
                        fontSize: 18,
                        color: s <= activeBeast.stars ? '#eab308' : 'rgba(255,255,255,0.15)',
                      }}
                    />
                  ))}
                </Box>
              </Box>
            </Box>

            {/* Beast Visual Showcase with 3D Biological Life Stages (Egg/Baby -> Juvenile -> Adult/Titan + X/Y/Z Parts) */}
            <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', my: 1.5 }}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeBeast.instanceId}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4, scale: 0.99 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
                  style={{ minHeight: 180, display: 'grid', placeItems: 'center' }}
                >
                  <MythicBeastVisual
                    speciesId={activeBeast.speciesId}
                    element={species.element}
                    stage={species.stage}
                    level={activeBeast.level}
                    rarity={species.rarity}
                    isShiny={activeBeast.isShiny}
                    variant={activeBeast.variant}
                    size={180}
                  />
                </motion.div>
              </AnimatePresence>
              <Chip
                label={
                  activeBeast.level <= 2 && species.stage === 1
                    ? '🥚 Giai đoạn 1: Ấu Thú Sơ Sinh / Mới Nở (Lv.1-2)'
                    : activeBeast.level < 15 && species.stage < 3
                    ? '🦖 Giai đoạn 2: Trưởng Thành (+Sừng Chiến Đấu X & Gai Lưng Y)'
                    : '👑 Giai đoạn 3: Thần Hóa Tối Thượng (+Đôi Cánh Z, Vũ Khí Tộc & Hào Quang)'
                }
                size="small"
                sx={{
                  mt: 0.5,
                  bgcolor: 'rgba(250, 204, 21, 0.14)',
                  color: '#fde047',
                  border: '1px solid rgba(250, 204, 21, 0.4)',
                  fontWeight: 800,
                  fontSize: '0.66rem',
                }}
              />
            </Box>

            {/* Stat Bars with Star & Spirit Rune Multiplier Applied */}
            <Grid container spacing={1.5} sx={{ mb: 2 }}>
              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="caption" sx={{ color: '#ef4444', fontWeight: 700 }}>
                    HP Sinh Lực
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {Math.round(
                      species.baseStats.hp *
                        (1 + (activeBeast.level - 1) * 0.04) *
                        (1 + (activeBeast.stars - 1) * 0.15) *
                        (activeBeast.equippedRune === 'vitality' ? 1.25 : 1)
                    )}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="caption" sx={{ color: '#f97316', fontWeight: 700 }}>
                    ATK Tấn Công
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {Math.round(
                      species.baseStats.atk *
                        (1 + (activeBeast.level - 1) * 0.04) *
                        (1 + (activeBeast.stars - 1) * 0.15) *
                        (activeBeast.equippedRune === 'fury' ? 1.25 : activeBeast.equippedRune === 'vampire' ? 1.1 : 1)
                    )}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 700 }}>
                    DEF Phòng Thủ
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {Math.round(
                      species.baseStats.def *
                        (1 + (activeBeast.level - 1) * 0.04) *
                        (1 + (activeBeast.stars - 1) * 0.15) *
                        (activeBeast.equippedRune === 'vitality' ? 1.15 : 1)
                    )}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="caption" sx={{ color: '#a855f7', fontWeight: 700 }}>
                    SPD Tốc Độ
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {species.baseStats.spd + activeBeast.level * 2 + (activeBeast.equippedRune === 'swift' ? 22 : 0)}
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            {/* SPIRIT RUNE CUSTOMIZATION SYSTEM (CỔ NGỮ LINH HỒN) */}
            <Box
              sx={{
                mb: 2,
                p: 1.5,
                borderRadius: 2.5,
                bgcolor: 'rgba(9, 14, 23, 0.75)',
                border: '1px solid rgba(250, 204, 21, 0.25)',
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, flexWrap: 'wrap', gap: 0.5 }}>
                <Typography variant="caption" fontWeight={900} sx={{ color: '#fde047', fontSize: '0.74rem' }}>
                  🔯 KHẮC CỔ NGỮ LINH HỒN (TRANG BỊ MIỄN PHÍ TÙY CHỈNH LỐI CHƠI):
                </Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.68rem' }}>
                  {activeBeast.equippedRune
                    ? `Đang khắc: ${SPIRIT_RUNE_CONFIG[activeBeast.equippedRune].icon} ${SPIRIT_RUNE_CONFIG[activeBeast.equippedRune].label}`
                    : 'Chưa khắc Cổ Ngữ (Chọn 1 bên dưới)'}
                </Typography>
              </Box>
              <Grid container spacing={1}>
                {(Object.keys(SPIRIT_RUNE_CONFIG) as SpiritRuneType[]).map((rKey) => {
                  const rCfg = SPIRIT_RUNE_CONFIG[rKey];
                  const isEquipped = activeBeast.equippedRune === rKey;
                  return (
                    <Grid item xs={6} sm={3} key={rKey}>
                      <Button
                        fullWidth
                        size="small"
                        variant={isEquipped ? 'contained' : 'outlined'}
                        onClick={() => handleEquipRune(rKey)}
                        sx={{
                          py: 0.7,
                          px: 1,
                          borderRadius: 2,
                          textTransform: 'none',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          bgcolor: isEquipped ? `${rCfg.color}28` : 'rgba(255,255,255,0.02)',
                          borderColor: isEquipped ? rCfg.color : 'rgba(255,255,255,0.1)',
                          color: isEquipped ? rCfg.color : '#cbd5e1',
                          boxShadow: isEquipped ? `0 0 12px ${rCfg.color}44` : 'none',
                          '&:hover': {
                            bgcolor: `${rCfg.color}22`,
                            borderColor: rCfg.color,
                          },
                        }}
                      >
                        <Typography variant="caption" fontWeight={900} sx={{ fontSize: '0.7rem', color: isEquipped ? '#fff' : rCfg.color }}>
                          {rCfg.icon} {rCfg.label}
                        </Typography>
                        <Typography variant="caption" sx={{ fontSize: '0.6rem', color: '#94a3b8', textAlign: 'left', lineHeight: 1.2 }}>
                          {rCfg.bonusDesc}
                        </Typography>
                      </Button>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>

            {/* Bond Progress */}
            <Box sx={{ mb: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
                <Typography variant="caption" sx={{ color: '#cbd5e1', fontWeight: 600 }}>
                  Độ thân mật với Huấn Luyện Viên:
                </Typography>
                <Typography variant="caption" sx={{ color: '#ef4444', fontWeight: 800 }}>
                  {activeBeast.bond} / 100
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={activeBeast.bond}
                sx={{
                  height: 6,
                  borderRadius: 1,
                  bgcolor: 'rgba(255,255,255,0.08)',
                  '& .MuiLinearProgress-bar': { bgcolor: '#ef4444' },
                }}
              />
            </Box>

            {/* Action Buttons: Train, Star-Up, Feed, Evolve */}
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                startIcon={<UpgradeIcon />}
                onClick={handleTrain}
                sx={{
                  bgcolor: '#38bdf8',
                  color: '#000',
                  fontWeight: 900,
                  borderRadius: 2,
                  '&:hover': { bgcolor: '#0284c7' },
                }}
              >
                LÊN CẤP ({activeBeast.level * 150} 🪙)
              </Button>

              <Button
                variant="contained"
                startIcon={<StarIcon />}
                onClick={handleStarUp}
                disabled={activeBeast.stars >= 5 || resources.shards < starUpCost}
                sx={{
                  background: activeBeast.stars < 5 ? 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)' : 'rgba(255,255,255,0.1)',
                  color: '#000',
                  fontWeight: 900,
                  borderRadius: 2,
                }}
              >
                ĐỘT PHÁ {activeBeast.stars + 1}⭐ ({starUpCost} 💎 Mảnh)
              </Button>

              <Button
                variant="outlined"
                startIcon={<FeedIcon />}
                onClick={handleFeed}
                sx={{
                  borderColor: '#ef4444',
                  color: '#ef4444',
                  fontWeight: 800,
                  borderRadius: 2,
                  '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.1)', borderColor: '#ef4444' },
                }}
              >
                CHO ĂN (CÒN {resources.foodBait} 🍖)
              </Button>

              {species.evolvesTo && (
                <Button
                  variant="contained"
                  startIcon={<EvolveIcon />}
                  onClick={handleEvolve}
                  disabled={!canEvolve}
                  sx={{
                    background: canEvolve ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' : 'rgba(255,255,255,0.1)',
                    color: canEvolve ? '#000' : '#64748b',
                    fontWeight: 900,
                    borderRadius: 2,
                  }}
                >
                  TIẾN HÓA {canEvolve ? 'SẴN SÀNG ⚡' : `(CẦN CẤP ${species.evolveLevel || 16})`}
                </Button>
              )}
            </Box>

            {actionFeedback && (
              <Typography variant="body2" sx={{ mt: 1.5, color: '#38bdf8', fontWeight: 700 }}>
                {actionFeedback}
              </Typography>
            )}
          </Box>
        </Grid>
      </Grid>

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
            THIẾT LẬP ĐỘI HÌNH CHIẾN ĐẤU 3V3 ({team.length}/3)
          </Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
            Vị trí số 1 sẽ đứng Hàng Trước (Tiên Phong nhận +15% Khiên Chắn đầu trận), vị trí 2 & 3 đứng Hàng Sau (Hậu Phương).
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
