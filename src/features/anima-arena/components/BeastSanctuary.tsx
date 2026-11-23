import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { useReducedMotion } from 'motion/react';
import { Box, useMediaQuery } from '@mui/material';
import type { CreatureGroup, PlayerBeast, SpiritRuneType } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';
import {
  beastInventoryService,
  normalizeTeamSlotIds,
  TEAM_BEAST_LIMIT,
  TEAM_SLOT_COUNT,
  teamSlotIndex,
  type UserResources,
} from '../services/beastInventoryService';
import { loadEnvironmentProp3D, registerBeast3DViewport } from '../services/threeModelCache';
import { resolveBeastModelUrl } from '../services/beastModelCatalog';
import {
  biomeGroundKind,
  createHabitatPen,
  createOrganicIsland,
  createSkyDome,
  placeNaturalProp,
} from '../services/organicScenery';
import { TacticalFormationBoard } from './TacticalFormationBoard';
import { DailyCheckInModal } from './DailyCheckInModal';
import { evolutionLine } from './BeastDetailPanel';
import { BIOME_3D_PALETTE, type HabitatBiome } from './sanctuary/sanctuaryPalette';
import {
  PEN_MAX_X,
  PEN_MAX_Y,
  PEN_MIN_X,
  PEN_MIN_Y,
  ROAM_SPEED,
  type DroppedFood,
  type HabitatConfirmAction,
  type PenMotion,
  type RoamingAgent,
  clampInsidePen,
  computeHabitatCapacity,
  randomPointInPen,
} from './sanctuary/sanctuaryUtils';
import { SanctuaryHabitatView } from './sanctuary/SanctuaryHabitatView';
import { SanctuaryRosterView } from './sanctuary/SanctuaryRosterView';
import { SanctuaryCodexDialog } from './sanctuary/SanctuaryCodexDialog';
import { SanctuaryDialogs } from './sanctuary/SanctuaryDialogs';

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
  onOpenSlither?: () => void;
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
  onOpenSlither,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const narrowRoster = useMediaQuery('(max-width:599.95px)');

  useEffect(() => {
    const ids = Array.from({ length: TEAM_SLOT_COUNT }, (_, index) => team[index]?.instanceId || '');
    const capped = normalizeTeamSlotIds(ids);
    if (capped.some((id, index) => id !== ids[index])) onUpdateTeam(capped);
  }, [team, onUpdateTeam]);

  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [inspectedRoamingId, setInspectedRoamingId] = useState<string | null>(null);
  const [wayTick, setWayTick] = useState(0);
  const [openTeamModal, setOpenTeamModal] = useState(false);
  const [selectedTeamSlot, setSelectedTeamSlot] = useState(0);
  const [openCodex, setOpenCodex] = useState(false);
  const [habitatConfirm, setHabitatConfirm] = useState<HabitatConfirmAction | null>(null);
  const [biome, setBiome] = useState<HabitatBiome>('forest');
  const [unlockedBiomes, setUnlockedBiomes] = useState<HabitatBiome[]>(() => beastInventoryService.getUnlockedBiomes());
  const [biomeLevels, setBiomeLevels] = useState<Record<HabitatBiome, number>>(() => beastInventoryService.getBiomeLevels());
  const [selectedGroup, setSelectedGroup] = useState<CreatureGroup | 'all'>('all');
  const [roamingAgents, setRoamingAgents] = useState<RoamingAgent[]>([]);
  const [droppedFoods, setDroppedFoods] = useState<DroppedFood[]>([]);
  const [afkPeek, setAfkPeek] = useState(() => beastInventoryService.peekAfkHabitatRewards());
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInStatus, setCheckInStatus] = useState(() => beastInventoryService.getDailyCheckInStatus());
  const [teamGhost, setTeamGhost] = useState<{ x: number; y: number; label: string } | null>(null);

  const penMotionRef = useRef<Map<string, PenMotion>>(new Map());
  const penNodeRef = useRef<Map<string, { root: HTMLDivElement; face: HTMLDivElement | null }>>(new Map());
  const droppedFoodsRef = useRef(droppedFoods);
  droppedFoodsRef.current = droppedFoods;
  const habitatCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragSession = useRef<{ id: string; fromSlot: number | null; moved: boolean } | null>(null);
  const dragListen = useRef<{ move: (pointer: PointerEvent) => void; up: (pointer: PointerEvent) => void } | null>(null);

  useEffect(() => {
    setUnlockedBiomes(beastInventoryService.getUnlockedBiomes());
    setBiomeLevels(beastInventoryService.getBiomeLevels());
  }, [beasts.length, resources.gold, resources.gems, resources.shards]);

  const maxRoamingCapacity = computeHabitatCapacity(biomeLevels[biome] || 1);

  // 3D WebGL Habitat Scenery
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

    const pal = BIOME_3D_PALETTE[biome];
    scene.add(createSkyDome());
    scene.add(new THREE.AmbientLight(0xffffff, 1.35));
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
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const edge = 0.92 / Math.max(Math.abs(c) / 12.2, Math.abs(s) / 6.8);
      tree.position.set(c * edge, 0.06, s * edge);
      tree.rotation.y = ang;
      scene.add(tree);
    }

    let disposed = false;
    const propPositions: [number, number, number, number][] = [
      [-11.6, 0.02, -3.4, 1.7], [11.6, 0.02, -3.2, 1.7], [-8.8, 0.02, -5.6, 1.5],
      [8.6, 0.02, -5.4, 1.5], [0.0, 0.02, -6.2, 1.7], [-11.8, 0.02, 2.1, 1.4], [11.8, 0.02, 2.1, 1.4],
    ];
    propPositions.forEach(([px, py, pz, h], idx) => {
      loadEnvironmentProp3D(pal.props[idx % pal.props.length], h)
        .then((propObj) => {
          if (disposed) return;
          propObj.position.set(px, py, pz);
          propObj.rotation.y = idx * 1.1;
          scene.add(propObj);
        })
        .catch(() => undefined);
    });

    const unregister = registerBeast3DViewport({ id: `sanctuary_biome_${biome}`, canvas, ctx2d, scene, camera, onTick: () => undefined });
    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      unregister();
      islandMesh.geometry.dispose();
      if (Array.isArray(islandMesh.material)) islandMesh.material.forEach((m) => m.dispose());
      else islandMesh.material.dispose();
    };
  }, [biome]);

  // Sync roaming agents in pen
  useEffect(() => {
    const allowed = beasts.slice(0, maxRoamingCapacity);
    const motion = penMotionRef.current;
    const allowedIds = new Set(allowed.map((b) => b.instanceId));
    for (const id of motion.keys()) if (!allowedIds.has(id)) motion.delete(id);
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
        isIdle: false,
      });
    });
    setRoamingAgents((prev) =>
      allowed.map((beast, idx) => {
        const existing = prev.find((a) => a.instanceId === beast.instanceId);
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

  // Roaming rAF loop (DOM-driven)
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
          a.x = nextA.x; a.y = nextA.y; b.x = nextB.x; b.y = nextB.y;
        }
      }
      penMotionRef.current.forEach((spot, id) => {
        let desiredVx = spot.isIdle ? 0 : Math.cos(spot.heading) * ROAM_SPEED;
        let desiredVy = spot.isIdle ? 0 : Math.sin(spot.heading) * ROAM_SPEED * 0.65;
        if (food) {
          const dx = food.x - spot.x;
          const dy = food.y - spot.y;
          const dist = Math.hypot(dx, dy) || 1;
          spot.isIdle = false;
          if (dist < 5.5) {
            if (!spot.eating) {
              spot.eating = true;
              setDroppedFoods((foods) => (foods.length > 0 ? foods.slice(1) : foods));
              setRoamingAgents((prev) => prev.map((a) => (a.instanceId === id ? { ...a, moodBubble: 'Đã ăn' } : a)));
            }
          } else {
            spot.eating = false;
            desiredVx = (dx / dist) * ROAM_SPEED * 1.4;
            desiredVy = (dy / dist) * ROAM_SPEED;
          }
        } else {
          spot.eating = false;
          if (now >= spot.nextTurn) {
            if (Math.random() < 0.42) {
              spot.isIdle = true;
              spot.nextTurn = now + 2400 + Math.random() * 2800;
            } else {
              spot.isIdle = false;
              const baseAngle = Math.random() < 0.5 ? 0.35 * Math.PI : 0.65 * Math.PI;
              spot.heading = baseAngle + (Math.random() - 0.5) * 0.85;
              spot.nextTurn = now + 2400 + Math.random() * 3200;
            }
          }
        }
        const blend = 1 - Math.exp(-dt * 2.4);
        spot.vx += (desiredVx - spot.vx) * blend;
        spot.vy += (desiredVy - spot.vy) * blend;
        const next = clampInsidePen(spot.x + spot.vx * dt, spot.y + spot.vy * dt, spot.vx, spot.vy);
        const bounced = next.vx !== spot.vx || next.vy !== spot.vy;
        spot.x = next.x; spot.y = next.y; spot.vx = next.vx; spot.vy = next.vy;
        if (bounced) {
          let ang = Math.atan2(next.vy, next.vx);
          if (ang < 0) ang = -ang * 0.5 + 0.25 * Math.PI;
          spot.heading = Math.max(0.15 * Math.PI, Math.min(0.85 * Math.PI, ang));
        }
        const node = penNodeRef.current.get(id);
        if (!node) return;
        node.root.style.left = `${spot.x}%`;
        node.root.style.top = `${spot.y}%`;
        node.root.style.zIndex = String(Math.round(spot.y));
        if (node.face && Math.abs(spot.vx) > 0.25) node.face.style.transform = spot.vx < 0 ? 'scaleX(-1)' : 'scaleX(1)';
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [prefersReducedMotion]);

  useEffect(() => {
    const tick = () => setAfkPeek(beastInventoryService.peekAfkHabitatRewards());
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => () => {
    const listen = dragListen.current;
    if (!listen) return;
    window.removeEventListener('pointermove', listen.move, true);
    window.removeEventListener('pointerup', listen.up, true);
    dragListen.current = null;
    dragSession.current = null;
  }, []);

  const handleClickHabitatBeast = (b: PlayerBeast) => {
    setInspectedRoamingId(b.instanceId);
    onSelectActiveBeast(b);
    const res = beastInventoryService.petBeast(b.instanceId);
    if (res.beast) onSelectActiveBeast(res.beast);
    setRoamingAgents((prev) => prev.map((a) => (a.instanceId === b.instanceId ? { ...a, moodBubble: res.success ? 'Vui' : 'Đang nghỉ' } : a)));
    setActionFeedback(res.message);
    onRefreshData();
  };

  const handleDropFoodInHabitat = () => {
    if (resources.foodBait < 1) { setActionFeedback('Hết thức ăn.'); return; }
    const res = beastInventoryService.feedBeast(activeBeast.instanceId);
    if (!res.success) { setActionFeedback(res.message); return; }
    if (res.beast) onSelectActiveBeast(res.beast);
    setDroppedFoods((prev) => [...prev, { id: `food_${Date.now()}`, ...randomPointInPen(0.55) }]);
    setActionFeedback(res.message);
    onRefreshData();
  };

  const handleCollectAfk = () => {
    const res = beastInventoryService.collectAfkHabitatRewards();
    setAfkPeek({ gold: 0, food: 0, hours: 0 });
    setActionFeedback(res.hours <= 0 ? 'Chưa có gì để thu.' : `+${res.gold} vàng · +${res.food} thức ăn`);
    onRefreshData();
  };

  const runBeastAction = (res: { success?: boolean; message: string; beast?: PlayerBeast }) => {
    setActionFeedback(res.message);
    if (res.success && res.beast) onSelectActiveBeast(res.beast);
    onRefreshData();
  };

  const handleConfirmHabitatAction = () => {
    if (!habitatConfirm) return;
    if (habitatConfirm.type === 'unlock') {
      const res = beastInventoryService.unlockBiome(habitatConfirm.biome);
      setActionFeedback(res.message);
      if (res.success) { setUnlockedBiomes(res.unlocked); setBiome(habitatConfirm.biome); onRefreshData(); }
    } else {
      const res = beastInventoryService.upgradeBiome(habitatConfirm.biome);
      setActionFeedback(res.message);
      if (res.success) { setBiomeLevels(beastInventoryService.getBiomeLevels()); onRefreshData(); }
    }
    setHabitatConfirm(null);
  };

  const slotFromPoint = (x: number, y: number) => {
    const read = (slot: Element | null) => (slot instanceof HTMLElement ? teamSlotIndex(slot.dataset.teamSlot) : null);
    for (const node of document.elementsFromPoint(x, y)) {
      const idx = read(node.closest('[data-team-slot]'));
      if (idx != null) return idx;
    }
    let found: number | null = null;
    for (const slot of document.querySelectorAll<HTMLElement>('[data-team-slot]')) {
      const rect = slot.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        const idx = read(slot);
        if (idx != null) found = idx;
      }
    }
    return found;
  };

  const removeFromTeam = (instanceId: string) => {
    const ids = Array.from({ length: TEAM_SLOT_COUNT }, (_, i) => team[i]?.instanceId || '');
    if (ids.filter(Boolean).length <= 1) { setActionFeedback('Giữ ít nhất 1 thú trong đội.'); return; }
    const leaving = team.find((b) => b?.instanceId === instanceId);
    const next = [...ids];
    const idx = next.indexOf(instanceId);
    if (idx >= 0) next[idx] = '';
    onUpdateTeam(next);
    setActionFeedback(`Bỏ ${leaving?.nickname || 'thú'} khỏi đội.`);
  };

  const reorderTeam = (from: number, to: number) => {
    if (from === to) { setSelectedTeamSlot(to); return; }
    const ids = Array.from({ length: TEAM_SLOT_COUNT }, (_, i) => team[i]?.instanceId || '');
    if (!ids[from]) return;
    const next = [...ids];
    if (ids[to]) { [next[from], next[to]] = [next[to], next[from]]; }
    else { next[to] = ids[from]; next[from] = ''; }
    onUpdateTeam(next);
    setSelectedTeamSlot(to);
    setActionFeedback(`${team[from]?.nickname || 'Thú'} sang ô ${to + 1}.`);
  };

  const placeOnTeam = (instanceId: string, slotIdx = selectedTeamSlot) => {
    const ids = Array.from({ length: TEAM_SLOT_COUNT }, (_, i) => team[i]?.instanceId || '');
    const slot = teamSlotIndex(slotIdx);
    const targetBeast = beasts.find((b) => b.instanceId === instanceId);
    if (slot == null || !targetBeast) return;
    const from = ids.indexOf(instanceId);
    if (from === slot) { removeFromTeam(instanceId); return; }
    if (from >= 0) {
      const next = [...ids];
      next[from] = ids[slot] || '';
      next[slot] = instanceId;
      onUpdateTeam(next);
      setSelectedTeamSlot(slot);
      setActionFeedback(`${targetBeast.nickname} sang ô ${slot + 1}.`);
      return;
    }
    if (ids.filter(Boolean).length >= TEAM_BEAST_LIMIT && !ids[slot]) { setActionFeedback('Tối đa 4 thú · 4 ô trước, 4 ô sau.'); return; }
    const next = [...ids];
    const replaced = beasts.find((b) => b.instanceId === next[slot]);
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
    const nickname = beasts.find((b) => b.instanceId === instanceId)?.nickname || 'Thú';
    if (dragListen.current) {
      window.removeEventListener('pointermove', dragListen.current.move, true);
      window.removeEventListener('pointerup', dragListen.current.up, true);
    }
    dragSession.current = { id: instanceId, fromSlot, moved: false };
    const move = (pointer: PointerEvent) => {
      const s = dragSession.current;
      if (!s) return;
      if (!s.moved && Math.hypot(pointer.clientX - startX, pointer.clientY - startY) < 6) return;
      s.moved = true;
      setTeamGhost({ x: pointer.clientX, y: pointer.clientY, label: nickname });
    };
    const up = (pointer: PointerEvent) => {
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      dragListen.current = null;
      const s = dragSession.current;
      dragSession.current = null;
      setTeamGhost(null);
      if (!s) return;
      if (!s.moved) {
        const owned = beasts.find((b) => b.instanceId === s.id);
        const slot = s.fromSlot ?? team.findIndex((b) => b?.instanceId === s.id);
        if (slot >= 0) setSelectedTeamSlot(slot);
        if (owned) onSelectActiveBeast(owned);
        return;
      }
      const target = slotFromPoint(pointer.clientX, pointer.clientY);
      if (target == null) return;
      if (s.fromSlot != null) reorderTeam(s.fromSlot, target);
      else placeOnTeam(s.id, target);
    };
    dragListen.current = { move, up };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
  };

  const modeledBeasts = beasts.filter((b) => BEAST_CATALOG[b.speciesId] && resolveBeastModelUrl(b.speciesId));
  const filteredBeasts = modeledBeasts.filter((b) => selectedGroup === 'all' || BEAST_CATALOG[b.speciesId]?.group === selectedGroup);
  const ownedSpeciesIds = new Set(modeledBeasts.map((b) => b.speciesId));
  modeledBeasts.forEach((b) => { const line = evolutionLine(b.speciesId); if (line.length > 0) ownedSpeciesIds.add(line[0]); });
  const codexSpecies = Object.values(BEAST_CATALOG).filter((s) => resolveBeastModelUrl(s.id) && s.stage === 1 && evolutionLine(s.id)[0] === s.id);
  const codexTotalCount = codexSpecies.length;
  const codexDiscoveredCount = codexSpecies.filter((e) => ownedSpeciesIds.has(e.id)).length;

  const renderFormation = () => (
    <TacticalFormationBoard
      teamSlots={team} beasts={beasts} selectedSlot={selectedTeamSlot}
      onSelectSlot={setSelectedTeamSlot} onSelectBeast={onSelectActiveBeast} onReorderSlots={reorderTeam}
      onAutoArrange={(arranged) => onUpdateTeam(arranged.map((b) => b?.instanceId ?? ''))}
      onPlaceBeast={placeOnTeam} onRemoveFromTeam={removeFromTeam} compact={narrowRoster}
    />
  );

  return (
    <Box sx={{ width: '100%', height: view === 'habitat' || view === 'roster' ? '100%' : undefined, minHeight: 0, py: view === 'habitat' || view === 'roster' ? 0 : 1, display: 'flex', flexDirection: 'column' }}>
      {view === 'habitat' && (
        <SanctuaryHabitatView
          biome={biome} unlockedBiomes={unlockedBiomes} biomeLevels={biomeLevels} beasts={beasts}
          activeBeast={activeBeast} team={team} resources={resources} inspectedRoamingId={inspectedRoamingId}
          roamingAgents={roamingAgents} droppedFoods={droppedFoods} afkPeek={afkPeek}
          checkInCanClaim={checkInStatus.canClaim} actionFeedback={actionFeedback} wayTick={wayTick}
          habitatCanvasRef={habitatCanvasRef} penMotionRef={penMotionRef} penNodeRef={penNodeRef}
          onSelectBiome={setBiome} onRequestUnlockBiome={(bKey) => setHabitatConfirm({ type: 'unlock', biome: bKey })}
          onUpgradeBiome={() => setHabitatConfirm({ type: 'upgrade', biome })} onCollectAfk={handleCollectAfk}
          onDropFood={handleDropFoodInHabitat} onClickBeast={handleClickHabitatBeast}
          onOpenCheckIn={() => setCheckInOpen(true)} onOpenTeam={() => (onOpenRoster ? onOpenRoster() : setOpenTeamModal(true))}
          onOpenSlither={onOpenSlither}
          onWayClaimed={() => { setWayTick((v) => v + 1); onRefreshData(); }}
          onWayGo={(place) => { if (place === 'roster') onOpenRoster?.(); if (place === 'map') onOpenCampaign?.(); if (place === 'summon') onOpenSummon?.(); }}
        />
      )}

      {view === 'roster' && (
        <SanctuaryRosterView
          beasts={beasts} filteredBeasts={filteredBeasts} activeBeast={activeBeast} team={team}
          resources={resources} selectedGroup={selectedGroup} codexDiscoveredCount={codexDiscoveredCount}
          codexTotalCount={codexTotalCount} actionFeedback={actionFeedback} prefersReducedMotion={Boolean(prefersReducedMotion)}
          renderFormation={renderFormation} onSelectGroup={setSelectedGroup} onOpenCodex={() => setOpenCodex(true)}
          onSelectActiveBeast={onSelectActiveBeast} onBeginTeamDrag={beginTeamDrag}
          onTrain={() => runBeastAction(beastInventoryService.trainBeast(activeBeast.instanceId))}
          onStarUp={() => runBeastAction(beastInventoryService.starUpBeast(activeBeast.instanceId))}
          onFeed={handleDropFoodInHabitat} onPet={() => handleClickHabitatBeast(activeBeast)}
          onEvolve={() => runBeastAction(beastInventoryService.evolveBeast(activeBeast.instanceId))}
          onEquipRune={(rune: SpiritRuneType) => runBeastAction(beastInventoryService.equipRune(activeBeast.instanceId, rune))}
          onForgeRune={(rune: SpiritRuneType) => { const res = beastInventoryService.forgeRune(rune); setActionFeedback(res.message); onRefreshData(); }}
        />
      )}

      <SanctuaryCodexDialog
        open={openCodex} beasts={beasts} ownedSpeciesIds={ownedSpeciesIds}
        codexDiscoveredCount={codexDiscoveredCount} codexTotalCount={codexTotalCount} onClose={() => setOpenCodex(false)}
      />

      <SanctuaryDialogs
        habitatConfirm={habitatConfirm} biomeLevels={biomeLevels} openTeamModal={openTeamModal}
        modeledBeasts={modeledBeasts} team={team} teamGhost={teamGhost} renderFormation={renderFormation}
        onCloseHabitatConfirm={() => setHabitatConfirm(null)} onConfirmHabitatAction={handleConfirmHabitatAction}
        onCloseTeamModal={() => setOpenTeamModal(false)} onBeginTeamDrag={(e, id, slot) => beginTeamDrag(e, id, slot)}
      />

      <DailyCheckInModal
        open={checkInOpen}
        onClose={() => setCheckInOpen(false)}
        onClaimed={() => { onRefreshData(); setCheckInStatus(beastInventoryService.getDailyCheckInStatus()); }}
      />

      <style>{`@keyframes foodBounce { 0% { transform: translate(-50%, -50%) scale(1); } 100% { transform: translate(-50%, -65%) scale(1.15); } }`}</style>
    </Box>
  );
};
