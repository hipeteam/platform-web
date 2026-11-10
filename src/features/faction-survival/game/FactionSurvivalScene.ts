import Phaser from 'phaser';

import {
  pixelFxEffects,
  rangerSpriteSheets,
  tankSpriteSheets,
  undeadSpriteSheets,
  warriorSpriteSheets,
} from '@/features/faction-survival-art-prototype/art-prototype-assets';
import { clampCameraScroll, clampToPlayableWorld, WORLD_HEIGHT, WORLD_WIDTH } from './factionSurvivalCollision';
import type {
  ActionType,
  ControlMode,
  Faction,
  FsMatchEvent,
  FsPlayerSnapshot,
  FsStateSnapshot,
} from '../types/protocol';

const FACTION_COLORS: Record<Faction, number> = {
  BLUE: 0x38bdf8,
  RED: 0xfb7185,
  ZOMBIE: 0xa3e635,
};

type SpriteClass = 'warrior' | 'ranger' | 'tank' | 'zombie';
type AnimationState = 'idle' | 'run' | 'attack';

const PLAYER_SPRITE_TARGET_HEIGHT = 56;
const ATTACK_ANIMATION_FPS = 15;
const PLAYER_RING_COLORS = [
  0x38bdf8, 0xfbbf24, 0xe879f9, 0xa3e635, 0xfb7185, 0x818cf8,
  0x2dd4bf, 0xf97316, 0xe2e8f0, 0xd946ef, 0x84cc16, 0x60a5fa,
] as const;
const MINIMAP_WIDTH = 184;
const MINIMAP_HEIGHT = 104;
const MINIMAP_MARGIN = 14;
const PLAYER_SPRITE_LAYOUT: Record<SpriteClass, { frameHeight: number; visibleHeight: number; footY: number }> = {
  warrior: { frameHeight: 200, visibleHeight: 52, footY: 122 },
  ranger: { frameHeight: 32, visibleHeight: 31, footY: 32 },
  tank: { frameHeight: 32, visibleHeight: 25, footY: 28 },
  zombie: { frameHeight: 64, visibleHeight: 48, footY: 64 },
};

interface PlayerObjects {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  ring: Phaser.GameObjects.Graphics;
  healthBar: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  data: FsPlayerSnapshot;
  spriteClass: SpriteClass;
  targetX: number;
  targetY: number;
  animation: string;
  facing: 'left' | 'right';
  aimAngle: number;
  attackUntil: number;
  hitOffsetX: number;
  hitOffsetY: number;
  lastHitAt: number;
  isDowned: boolean;
  flashTimer?: Phaser.Time.TimerEvent;
}

interface StructureObjects {
  healthBar: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
}

function getSpriteClass(player: FsPlayerSnapshot): SpriteClass {
  if (player.faction === 'ZOMBIE' || player.characterClass === 'ZOMBIE_DEFAULT') return 'zombie';
  if (player.characterClass === 'RANGER') return 'ranger';
  if (player.characterClass === 'TANK') return 'tank';
  return 'warrior';
}

function getAnimationKey(spriteClass: SpriteClass, state: AnimationState): string {
  if (spriteClass === 'zombie') {
    if (state === 'idle') return 'zombie-idle-anim';
    if (state === 'attack') return 'zombie-attack-anim';
    return 'zombie-walk-anim';
  }
  return `${spriteClass}-${state}`;
}

function getAnimationFrameCount(spriteClass: SpriteClass, state: AnimationState): number {
  if (spriteClass === 'zombie') return undeadSpriteSheets.zombieWalk.frameCount;
  if (spriteClass === 'warrior') return warriorSpriteSheets[state].frameCount;
  if (spriteClass === 'ranger') return rangerSpriteSheets[state].frameCount;
  return tankSpriteSheets[state].frameCount;
}

function healthRatio(current: number, maximum: number): number {
  if (maximum <= 0) return 0;
  return Phaser.Math.Clamp(current / maximum, 0, 1);
}

function isUnknownRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export class FactionSurvivalScene extends Phaser.Scene {
  public onSendAction?: (action: {
    actionType: ActionType;
    targetEntityId?: string;
    targetX?: number;
    targetY?: number;
  }) => string | void;
  public onSelectTarget?: (targetId: string) => void;
  public onSendInput?: (input: { dx: number; dy: number; facing: 'LEFT' | 'RIGHT'; isRunning?: boolean }) => void;
  public selectedTargetPlayerId: string = '';

  private readonly players = new Map<string, PlayerObjects>();
  private readonly playerRingColors = new Map<string, number>();
  private readonly structures = new Map<string, StructureObjects>();
  private flags = new Map<'BLUE' | 'RED', Phaser.GameObjects.Container>();
  private cameraPlayerId: string | null = null;
  private followedPlayerId: string | null = null;
  private assetsFailed = false;
  private readyCallback: ((scene: FactionSurvivalScene) => void) | null;
  private readonly assetErrorCallback: (() => void) | null;

  private targetReticleGraphics?: Phaser.GameObjects.Graphics;
  private pointerReticleGraphics?: Phaser.GameObjects.Graphics;
  private pointerWorldX = Number.NaN;
  private pointerWorldY = Number.NaN;
  private controlMode: ControlMode = 'mouse-aim';
  private hudContainer?: Phaser.GameObjects.Container;
  private miniMapGraphics?: Phaser.GameObjects.Graphics;
  private hudHpFill?: Phaser.GameObjects.Graphics;
  private hudInfectionFill?: Phaser.GameObjects.Graphics;
  private hudHpText?: Phaser.GameObjects.Text;
  private hudInfectionText?: Phaser.GameObjects.Text;
  private hudRoleText?: Phaser.GameObjects.Text;

  constructor(onReady: (scene: FactionSurvivalScene) => void, onAssetError: () => void) {
    super({ key: 'FactionSurvivalMatch' });
    this.readyCallback = onReady;
    this.assetErrorCallback = onAssetError;
  }

  preload(): void {
    for (const [prefix, sheets] of Object.entries({
      warrior: warriorSpriteSheets,
      ranger: rangerSpriteSheets,
      tank: tankSpriteSheets,
    })) {
      for (const [state, sheet] of Object.entries(sheets)) {
        this.load.spritesheet(`${prefix}-${state}`, sheet.url, {
          frameWidth: sheet.frameWidth,
          frameHeight: sheet.frameHeight,
        });
      }
    }

    this.load.spritesheet('zombie-walk', undeadSpriteSheets.zombieWalk.url, {
      frameWidth: undeadSpriteSheets.zombieWalk.frameWidth,
      frameHeight: undeadSpriteSheets.zombieWalk.frameHeight,
    });
    const slash = pixelFxEffects['sword-slash'];
    this.load.spritesheet('vfx-sword-slash', slash.url, {
      frameWidth: slash.frameWidth,
      frameHeight: slash.frameHeight,
    });

    const heal = pixelFxEffects['healing-ring'];
    this.load.spritesheet('vfx-healing-ring', heal.url, {
      frameWidth: heal.frameWidth,
      frameHeight: heal.frameHeight,
    });

    const poison = pixelFxEffects['poison-cloud'];
    this.load.spritesheet('vfx-poison-cloud', poison.url, {
      frameWidth: poison.frameWidth,
      frameHeight: poison.frameHeight,
    });

    const explosion = pixelFxEffects['small-explosion'];
    this.load.spritesheet('vfx-small-explosion', explosion.url, {
      frameWidth: explosion.frameWidth,
      frameHeight: explosion.frameHeight,
    });

    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.assetsFailed = true;
      console.error(`Faction Survival art asset failed to load: ${file.key}`);
    });
  }

  create(): void {
    if (this.assetsFailed) {
      this.assetErrorCallback?.();
      return;
    }

    this.createAnimations();
    this.drawWorld();
    this.drawStructures();
    this.drawFlags();
    this.targetReticleGraphics = this.add.graphics().setDepth(35);
    this.pointerReticleGraphics = this.add.graphics().setDepth(36);
    this.createInCanvasHud();
    this.createMiniMap();
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    this.game.canvas.addEventListener('contextmenu', this.preventContextMenu);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setZoom(1);
    this.cameras.main.setLerp(0.12, 0.12);
    this.cameras.main.roundPixels = true;
    this.game.canvas.setAttribute('aria-hidden', 'true');
    this.readyCallback?.(this);
    this.readyCallback = null;
  }

  update(_time: number, delta: number): void {
    const interpolation = 1 - Math.exp(-Math.min(delta, 80) * 0.018);
    const hitRecovery = Math.exp(-Math.min(delta, 80) / 62);

    for (const player of this.players.values()) {
      player.hitOffsetX *= hitRecovery;
      player.hitOffsetY *= hitRecovery;
      player.container.x = Phaser.Math.Linear(
        player.container.x,
        player.targetX + player.hitOffsetX,
        interpolation
      );
      player.container.y = Phaser.Math.Linear(
        player.container.y,
        player.targetY + player.hitOffsetY,
        interpolation
      );
    }

    this.updateCameraViewport();
    this.updateTargetReticle();
    this.updateInCanvasHud();
    this.updateMiniMap();
  }

  setControlMode(mode: ControlMode): void {
    this.controlMode = mode;
  }

  setSnapshot(snapshot: FsStateSnapshot, playerId: string | null): void {
    this.cameraPlayerId = playerId;
    this.updatePlayers(snapshot.players);
    this.updateStructures(snapshot);
    this.updateFlags(snapshot);
    this.followLocalPlayer();
  }

  playSkillActivation(actionType: ActionType, skillId?: string, targetPlayerId?: string): void {
    if (!this.cameraPlayerId) return;
    const player = this.players.get(this.cameraPlayerId);
    if (!player) return;

    const target = targetPlayerId ? this.players.get(targetPlayerId) : undefined;
    const angle = target
      ? Phaser.Math.Angle.Between(player.container.x, player.container.y, target.container.x, target.container.y)
      : player.aimAngle;
    const activeSkill = skillId || actionType;
    if (['HEAVY_STRIKE', 'WHIRLWIND', 'MULTI_SHOT', 'EXPLOSIVE_ARROW', 'ZOMBIE_POUNCE'].includes(activeSkill)) {
      this.playPlayerAnimation(player, 'attack');
    }

    switch (activeSkill) {
      case 'HEAVY_STRIKE':
        this.playCastRing(player.container.x, player.container.y - 20, 0xfbbf24, 30);
        this.playDirectionalSlash(player.container.x, player.container.y - 36, angle);
        break;
      case 'WHIRLWIND':
        this.playWhirlwindEffect(player.container.x, player.container.y - 20, false);
        break;
      case 'MULTI_SHOT':
        this.playCastRing(player.container.x, player.container.y - 22, 0x38bdf8, 24);
        this.spawnFloatingText(player.container.x, player.container.y - 52, 'VOLLEY', '#7dd3fc', 13);
        break;
      case 'EXPLOSIVE_ARROW':
        this.playCastRing(player.container.x, player.container.y - 22, 0xfb923c, 28);
        this.spawnFloatingText(player.container.x, player.container.y - 52, 'FIRE!', '#fdba74', 13);
        break;
      case 'SHIELD_WALL':
        this.playShieldEffect(player.container.x, player.container.y);
        this.spawnFloatingText(player.container.x, player.container.y - 34, 'SHIELD', '#7dd3fc', 14);
        break;
      case 'FORTIFY': {
        const structureX = player.data.faction === 'RED' ? WORLD_WIDTH - 116 : 116;
        this.playFortifyEffect(structureX, 510);
        this.spawnFloatingText(structureX, 468, 'FORTIFY', '#fde68a', 14);
        break;
      }
      case 'ZOMBIE_POUNCE':
        this.playCastRing(player.container.x, player.container.y - 18, 0xa3e635, 27);
        if (target) {
          this.playPounceTrail(player.container.x, player.container.y, target.container.x, target.container.y, 0xa3e635);
        }
        break;
      case 'SCENT_PULSE':
        this.playScentPulse(player.container.x, player.container.y);
        this.spawnFloatingText(player.container.x, player.container.y - 42, 'SCENT', '#bef264', 14);
        break;
      default:
        break;
    }
  }

  handleMatchEvent(event: FsMatchEvent): void {
    if (!event.actorPlayerId) return;
    const player = this.players.get(event.actorPlayerId);
    if (!player) return;
    const targetPlayerIds = Array.isArray(event.payload.targetPlayerIds)
      ? event.payload.targetPlayerIds.filter((targetId): targetId is string => typeof targetId === 'string')
      : typeof event.payload.targetPlayerId === 'string' ? [event.payload.targetPlayerId] : [];
    const targets = targetPlayerIds
      .map((targetId) => this.players.get(targetId))
      .filter((target): target is PlayerObjects => target !== undefined);
    const target = targets[0];
    const damage = typeof event.payload.damage === 'number' ? event.payload.damage : 25;
    const skillId = typeof event.payload.skillId === 'string' ? event.payload.skillId : '';
    const actionType = typeof event.payload.actionType === 'string' ? event.payload.actionType : '';
    const isPounce = actionType === 'ZOMBIE_POUNCE';
    const isCombatEvent = /attack|hit|knockout|strike|claw|pounce|shot/i.test(event.eventType);

    if (targets.length > 0 && isCombatEvent) {
      for (const target of targets) {
        this.playHitReaction(target, player, skillId === 'HEAVY_STRIKE' || isPounce ? 14 : 9);
        if (skillId === 'HEAVY_STRIKE') {
          this.playDirectionalSlash(
            target.container.x,
            target.container.y - 36,
            Phaser.Math.Angle.Between(player.container.x, player.container.y, target.container.x, target.container.y)
          );
          this.playImpactBurst(target.container.x, target.container.y - 24, 0xfbbf24);
        } else if (skillId === 'WHIRLWIND') {
          this.playShockwave(target.container.x, target.container.y - 20, 0xfbbf24);
        } else if (skillId === 'MULTI_SHOT') {
          this.playImpactBurst(target.container.x, target.container.y - 24, 0x38bdf8);
        } else if (skillId === 'EXPLOSIVE_ARROW') {
          this.playExplosionEffect(target.container.x, target.container.y - 16);
          this.playShockwave(target.container.x, target.container.y - 20, 0xfb923c);
        } else if (isPounce) {
          this.playImpactBurst(target.container.x, target.container.y - 22, 0xa3e635);
        } else {
          this.playSlashEffect(target.container.x, target.container.y - 36, target.facing === 'left');
        }
        const damageByTarget = isUnknownRecord(event.payload.damageByTarget)
          ? event.payload.damageByTarget[target.data.playerId]
          : undefined;
        const targetDamage = typeof damageByTarget === 'number' ? damageByTarget : damage;
        const isDowned = event.eventType.toLowerCase().includes('knockout') || target.data.isDowned;
        this.spawnFloatingText(
          target.container.x,
          target.container.y - 30,
          isDowned ? 'DOWN!' : `-${targetDamage} HP`,
          isDowned ? '#facc15' : '#f87171',
          isDowned ? 19 : 17
        );
      }
    }

    if (isCombatEvent) {
      this.playPlayerAnimation(player, 'attack');
      if (skillId === 'HEAVY_STRIKE') {
        this.playShockwave(player.container.x, player.container.y - 18, 0xfbbf24);
      } else if (skillId === 'WHIRLWIND') {
        this.playWhirlwindEffect(player.container.x, player.container.y - 20, true);
      } else if (skillId === 'MULTI_SHOT' && target) {
        this.playArrowVolley(player.container.x, player.container.y - 34, target.container.x, target.container.y - 30, 0x7dd3fc);
      } else if (skillId === 'EXPLOSIVE_ARROW' && target) {
        this.playArrowVolley(player.container.x, player.container.y - 34, target.container.x, target.container.y - 30, 0xfb923c);
      } else if (isPounce) {
        const originX = typeof event.payload.originX === 'number' ? event.payload.originX : player.container.x;
        const originY = typeof event.payload.originY === 'number' ? event.payload.originY : player.container.y;
        const impactX = typeof event.payload.impactX === 'number' ? event.payload.impactX : player.container.x;
        const impactY = typeof event.payload.impactY === 'number' ? event.payload.impactY : player.container.y;
        this.playPounceTrail(originX, originY, impactX, impactY, 0xa3e635);
        this.playShockwave(impactX, impactY - 18, 0xa3e635);
      } else {
        this.playSlashEffect(player.container.x, player.container.y - 36, player.facing === 'left');
      }
      if (!target && !skillId && !isPounce) this.spawnFloatingText(player.container.x, player.container.y - 30, 'ATTACK!', '#f87171', 18);
    } else if (/heal|potion/i.test(event.eventType)) {
      this.playHealingEffect(player.container.x, player.container.y);
      this.spawnFloatingText(player.container.x, player.container.y - 30, '+50 HP', '#4ade80', 20);
    } else if (/cure|antidote/i.test(event.eventType)) {
      this.playPoisonEffect(player.container.x, player.container.y);
      this.spawnFloatingText(player.container.x, player.container.y - 30, '-30% INFECTION', '#38bdf8', 18);
    } else if (/repair|fortif/i.test(event.eventType)) {
      const structureX = player.data.faction === 'RED' ? WORLD_WIDTH - 116 : 116;
      this.playFortifyEffect(structureX, 510);
      this.spawnFloatingText(structureX, 468, '+300 STRUCTURE', '#fde68a', 16);
    } else if (/flag/i.test(event.eventType)) {
      this.spawnFloatingText(player.container.x, player.container.y - 30, 'FLAG CONTEST!', '#a855f7', 18);
    } else if (event.eventType === 'PLAYER_SHIELDED') {
      this.playShieldEffect(player.container.x, player.container.y);
      this.spawnFloatingText(player.container.x, player.container.y - 30, 'SHIELD +250', '#38bdf8', 18);
    } else if (event.eventType === 'ZOMBIE_SCENT_PULSE') {
      this.playShockwave(player.container.x, player.container.y - 12, 0xa3e635);
      const count = targetPlayerIds.length;
      this.spawnFloatingText(player.container.x, player.container.y - 30, `SCENT · ${count}`, '#a3e635', 18);
      for (const target of targets) {
        this.playRevealEffect(target.container.x, target.container.y);
        this.spawnFloatingText(target.container.x, target.container.y - 26, 'REVEALED', '#a3e635', 13);
      }
    }

    if (/miss|out_of_range/i.test(event.eventType)) {
      const message = /out_of_range/i.test(event.eventType) ? 'OUT OF RANGE' : 'MISS';
      this.spawnFloatingText(player.container.x, player.container.y - 30, message, '#fbbf24', 14);
    }
  }

  private createAnimations(): void {
    for (const [prefix, sheets] of Object.entries({
      warrior: warriorSpriteSheets,
      ranger: rangerSpriteSheets,
      tank: tankSpriteSheets,
    })) {
      for (const [state, sheet] of Object.entries(sheets)) {
        this.anims.create({
          key: `${prefix}-${state}`,
          frames: this.anims.generateFrameNumbers(`${prefix}-${state}`, {
            start: 0,
            end: sheet.frameCount - 1,
          }),
          frameRate: state === 'attack' ? ATTACK_ANIMATION_FPS : state === 'run' ? 10 : 7,
          repeat: state === 'attack' ? 0 : -1,
        });
      }
    }

    const zombieFrames = this.anims.generateFrameNumbers('zombie-walk', {
      start: 0,
      end: undeadSpriteSheets.zombieWalk.frameCount - 1,
    });
    this.anims.create({
      key: 'zombie-idle-anim',
      frames: this.anims.generateFrameNumbers('zombie-walk', { start: 0, end: 0 }),
      frameRate: 1,
      repeat: -1,
    });
    this.anims.create({
      key: 'zombie-walk-anim',
      frames: zombieFrames,
      frameRate: 9,
      repeat: -1,
    });
    this.anims.create({
      key: 'zombie-attack-anim',
      frames: zombieFrames,
      frameRate: ATTACK_ANIMATION_FPS,
      repeat: 0,
    });

    const slash = pixelFxEffects['sword-slash'];
    this.anims.create({
      key: 'vfx-sword-slash',
      frames: this.anims.generateFrameNumbers('vfx-sword-slash', {
        start: 0,
        end: slash.frameCount - 1,
      }),
      frameRate: slash.frameRate,
      repeat: 0,
    });

    const heal = pixelFxEffects['healing-ring'];
    this.anims.create({
      key: 'vfx-healing-ring',
      frames: this.anims.generateFrameNumbers('vfx-healing-ring', {
        start: 0,
        end: heal.frameCount - 1,
      }),
      frameRate: heal.frameRate,
      repeat: 0,
    });

    const poison = pixelFxEffects['poison-cloud'];
    this.anims.create({
      key: 'vfx-poison-cloud',
      frames: this.anims.generateFrameNumbers('vfx-poison-cloud', {
        start: 0,
        end: poison.frameCount - 1,
      }),
      frameRate: poison.frameRate,
      repeat: 0,
    });

    const explosion = pixelFxEffects['small-explosion'];
    this.anims.create({
      key: 'vfx-small-explosion',
      frames: this.anims.generateFrameNumbers('vfx-small-explosion', {
        start: 0,
        end: explosion.frameCount - 1,
      }),
      frameRate: explosion.frameRate,
      repeat: 0,
    });
  }

  private drawWorld(): void {
    this.cameras.main.setBackgroundColor('#0e1b1f');
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setDeadzone(220, 180);
    const terrain = this.add.graphics().setDepth(0);
    terrain.fillStyle(0x142532, 1);
    terrain.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    terrain.fillStyle(0x1c3b4d, 0.96);
    terrain.fillRect(12, 12, 500, WORLD_HEIGHT - 24);
    terrain.fillStyle(0x4a2d38, 0.94);
    terrain.fillRect(WORLD_WIDTH - 512, 12, 500, WORLD_HEIGHT - 24);
    terrain.fillStyle(0x2f3936, 0.98);
    terrain.fillRect(512, 12, WORLD_WIDTH - 1024, WORLD_HEIGHT - 24);

    terrain.fillStyle(0xcbe7ff, 0.08);
    terrain.fillRoundedRect(58, 430, 270, 160, 28);
    terrain.fillStyle(0xf3d68b, 0.12);
    terrain.fillRoundedRect(520, 300, 560, 230, 30);
    terrain.fillStyle(0xffc4cf, 0.08);
    terrain.fillRoundedRect(1272, 430, 270, 160, 28);

    terrain.lineStyle(1, 0xdfe8d6, 0.1);
    for (let x = 0; x <= WORLD_WIDTH; x += 96) terrain.lineBetween(x, 0, x, WORLD_HEIGHT);
    for (let y = 0; y <= WORLD_HEIGHT; y += 96) terrain.lineBetween(0, y, WORLD_WIDTH, y);

    this.drawTerrainDetails(terrain);

    terrain.fillStyle(0x5d5f4f, 1);
    terrain.fillRoundedRect(150, 446, WORLD_WIDTH - 300, 120, 34);
    terrain.fillStyle(0x8e6b40, 1);
    terrain.fillRoundedRect(220, 488, WORLD_WIDTH - 440, 34, 14);
    this.drawCentralArena(terrain);

    this.drawFactionScenery(terrain);

    terrain.fillStyle(0x0c171d, 0.9);
    terrain.fillRect(0, 0, WORLD_WIDTH, 10);
    terrain.fillRect(0, WORLD_HEIGHT - 10, WORLD_WIDTH, 10);
    terrain.fillRect(0, 0, 10, WORLD_HEIGHT);
    terrain.fillRect(WORLD_WIDTH - 10, 0, 10, WORLD_HEIGHT);
    this.drawMapLabels();
  }

  private drawCentralArena(terrain: Phaser.GameObjects.Graphics): void {
    terrain.fillStyle(0x2d342e, 1);
    terrain.fillCircle(800, 450, 182);
    terrain.fillStyle(0x1a1d1a, 0.42);
    terrain.fillCircle(800, 450, 158);
    terrain.lineStyle(6, 0xd9b77a, 0.9);
    terrain.strokeCircle(800, 450, 184);
    terrain.lineStyle(3, 0xf0d9a5, 0.85);
    terrain.strokeCircle(800, 450, 166);
    terrain.lineStyle(2, 0x8a7856, 0.8);
    terrain.strokeCircle(800, 450, 136);

    for (let i = 0; i < 14; i += 1) {
      const x = 690 + (i % 5) * 55 + (Math.floor(i / 5) % 2) * 18;
      const y = 372 + Math.floor(i / 5) * 62;
      terrain.fillStyle(0x202521, 0.78);
      terrain.fillEllipse(x + 2, y + 3, 26, 13);
      terrain.fillStyle(0x9e8d6d, 0.92);
      terrain.fillRoundedRect(x - 6, y - 20, 12, 28, 3);
      terrain.fillStyle(0xd7c392, 0.65);
      terrain.fillRect(x - 4, y - 18, 3, 16);
    }

    for (let i = 0; i < 20; i += 1) {
      const angle = (Math.PI * 2 * i) / 20;
      const radius = 150 + (i % 4) * 9;
      const x = 800 + Math.cos(angle) * radius;
      const y = 450 + Math.sin(angle) * radius;
      terrain.fillStyle((i % 2 === 0 ? 0xf1d08e : 0x8d775b), 0.86);
      terrain.fillRect(x - 2, y - 2, 4, 4);
    }
  }

  private drawTerrainDetails(terrain: Phaser.GameObjects.Graphics): void {
    const pinePositions = [
      [56, 114], [178, 206], [396, 126], [463, 730], [92, 794], [412, 822],
    ] as const;
    for (const [x, y] of pinePositions) {
      terrain.fillStyle(0x162b31, 0.68);
      terrain.fillTriangle(x - 32, y + 24, x, y - 40, x + 32, y + 24);
      terrain.fillStyle(0x3e7481, 0.55);
      terrain.fillTriangle(x - 23, y + 4, x, y - 46, x + 23, y + 4);
      terrain.fillStyle(0x9ac1b2, 0.3);
      terrain.fillTriangle(x - 12, y - 17, x, y - 44, x + 8, y - 17);
      terrain.fillStyle(0x241e1b, 0.8);
      terrain.fillRect(x - 4, y + 18, 8, 18);
    }

    const deadTreePositions = [
      [594, 137], [694, 204], [906, 120], [1000, 224],
      [572, 746], [700, 798], [908, 744], [1012, 815],
    ] as const;
    for (let index = 0; index < deadTreePositions.length; index += 1) {
      const [x, y] = deadTreePositions[index];
      const height = 48 + (index % 3) * 12;
      terrain.lineStyle(7, 0x262522, 0.84);
      terrain.lineBetween(x, y + 22, x + 3, y - height);
      terrain.lineStyle(4, 0x332a27, 0.9);
      terrain.lineBetween(x + 2, y - 8, x - 18, y - 28);
      terrain.lineBetween(x + 2, y - 16, x + 21, y - 38);
      terrain.lineBetween(x - 11, y - 21, x - 16, y - 39);
      terrain.lineBetween(x + 13, y - 29, x + 18, y - 48);
      terrain.fillStyle(0x141b1a, 0.42);
      terrain.fillEllipse(x + 4, y + 25, 52, 12);
    }

    for (let index = 0; index < 18; index += 1) {
      const x = 1088 + index * 27;
      const y = index % 2 === 0 ? 188 + (index % 5) * 11 : 700 + (index % 4) * 17;
      terrain.fillStyle(0xb24e5c, 0.54);
      terrain.fillCircle(x, y, index % 3 === 0 ? 3 : 2);
      terrain.fillStyle(0xe28a73, 0.35);
      terrain.fillCircle(x + 4, y - 5, 1.5);
    }

    for (let index = 0; index < 6; index += 1) {
      const x = 310 + index * 110;
      const y = 450 + ((index % 2) * 40) - 20;
      terrain.fillStyle(0xa6b28a, 0.18);
      terrain.fillEllipse(x, y, 62, 22);
      terrain.fillEllipse(x + 14, y - 7, 36, 18);
    }

    for (let index = 0; index < 9; index += 1) {
      const x = 1240 + index * 48;
      const y = 454 + ((index % 3) * 44) - 22;
      terrain.fillStyle(0x3e2126, 0.32);
      terrain.fillEllipse(x, y, 42, 18);
      terrain.fillStyle(0x734544, 0.58);
      terrain.fillTriangle(x - 12, y + 6, x, y - 24, x + 12, y + 6);
    }

    terrain.fillStyle(0x96a188, 0.24);
    for (let index = 0; index < 12; index += 1) {
      const x = 548 + index * 44;
      const y = index % 2 === 0 ? 318 : 618;
      terrain.fillPoints([
        { x: x - 13, y: y + 6 },
        { x: x - 7, y: y - 5 },
        { x: x + 8, y: y - 7 },
        { x: x + 16, y: y + 4 },
      ], true);
    }

    terrain.lineStyle(3, 0x9bc7ce, 0.14);
    terrain.strokeEllipse(164, 500, 300, 260);
    terrain.lineStyle(3, 0xc27a79, 0.14);
    terrain.strokeEllipse(WORLD_WIDTH - 164, 500, 300, 260);

    for (const x of [520, 1080]) {
      terrain.lineStyle(3, 0xc8b588, 0.5);
      terrain.lineBetween(x, 40, x, WORLD_HEIGHT - 40);
      terrain.fillStyle(0xd0bb83, 0.76);
      terrain.fillTriangle(x - 8, 460, x + 8, 460, x, 478);
      terrain.fillTriangle(x - 8, 554, x + 8, 554, x, 536);
    }
  }

  private drawFactionScenery(terrain: Phaser.GameObjects.Graphics): void {
    const dawnShrubs = [[62, 348], [282, 328], [450, 662], [272, 694], [468, 312]] as const;
    for (const [x, y] of dawnShrubs) {
      terrain.fillStyle(0x152a27, 0.78);
      terrain.fillEllipse(x, y + 7, 42, 16);
      terrain.fillStyle(0x456a52, 0.8);
      terrain.fillCircle(x - 10, y, 13);
      terrain.fillStyle(0x64815b, 0.86);
      terrain.fillCircle(x + 5, y - 4, 15);
      terrain.fillStyle(0x8fa875, 0.55);
      terrain.fillCircle(x + 14, y + 1, 8);
    }

    for (const [x, y] of [[250, 360], [434, 676], [72, 704]] as const) {
      terrain.fillStyle(0x222a2b, 0.84);
      terrain.fillPoints([
        { x: x - 18, y: y + 10 },
        { x: x - 12, y: y - 5 },
        { x: x + 7, y: y - 12 },
        { x: x + 20, y: y + 4 },
      ], true);
      terrain.lineStyle(2, 0x7b8b7b, 0.46);
      terrain.lineBetween(x - 8, y + 2, x + 5, y - 6);
      terrain.lineBetween(x + 5, y - 6, x + 12, y + 1);
    }

    const centerRubble = [[594, 284], [1000, 330], [590, 646], [1012, 676]] as const;
    for (const [x, y] of centerRubble) {
      terrain.fillStyle(0x252722, 0.8);
      terrain.fillEllipse(x + 4, y + 8, 48, 13);
      terrain.fillStyle(0x777566, 0.78);
      terrain.fillPoints([
        { x: x - 19, y: y + 5 },
        { x: x - 13, y: y - 9 },
        { x: x - 3, y: y - 15 },
        { x: x + 5, y: y - 8 },
        { x: x + 17, y: y - 5 },
        { x: x + 20, y: y + 5 },
      ], true);
      terrain.lineStyle(2, 0xb3a78a, 0.38);
      terrain.lineBetween(x - 10, y - 7, x + 2, y + 2);
    }

    const bloodmoonThorns = [[1114, 344], [1266, 324], [1516, 350], [1150, 668], [1320, 694], [1522, 652]] as const;
    for (let index = 0; index < bloodmoonThorns.length; index += 1) {
      const [x, y] = bloodmoonThorns[index];
      const height = 28 + (index % 3) * 9;
      terrain.fillStyle(0x201c24, 0.84);
      terrain.fillEllipse(x + 2, y + 8, 38, 12);
      terrain.lineStyle(5, 0x38252c, 0.92);
      terrain.lineBetween(x, y + 5, x + (index % 2 === 0 ? 2 : -3), y - height);
      terrain.lineStyle(3, 0x5a303b, 0.94);
      terrain.lineBetween(x, y - 8, x - 15, y - 21);
      terrain.lineBetween(x + 1, y - 15, x + 16, y - 28);
      terrain.lineBetween(x - 8, y - 17, x - 11, y - 29);
      terrain.lineBetween(x + 10, y - 23, x + 13, y - 35);
    }

    for (const [x, y] of [[1180, 294], [1430, 700]] as const) {
      terrain.fillStyle(0x2a2022, 0.82);
      terrain.fillEllipse(x, y + 7, 36, 12);
      terrain.fillStyle(0x63424a, 0.95);
      terrain.fillRect(x - 7, y - 12, 14, 18);
      terrain.fillStyle(0xfb7185, 0.72);
      terrain.fillTriangle(x - 6, y - 10, x, y - 33, x + 6, y - 10);
      terrain.fillStyle(0xffc28b, 0.8);
      terrain.fillCircle(x, y - 13, 4);
    }
  }

  private drawMapLabels(): void {
    const labelText = (x: number, y: number, text: string, color: string): void => {
      this.add.text(x, y, text, this.labelStyle(color))
        .setOrigin(0.5)
        .setDepth(12)
        .setShadow(0, 0, '#000000', 2, true, true);
    };

    labelText(800, 220, 'UNDEAD GRAVEYARD', '#f3e4b7');
    labelText(800, 660, 'THE ASHEN ROAD', '#ebd498');
    labelText(164, 630, 'DAWN ALLIANCE', '#bfeaff');
    labelText(WORLD_WIDTH - 164, 630, 'BLOODMOON ORDER', '#ffd6df');
    labelText(190, 390, 'SPAWN AREA', '#d4efff');
    labelText(800, 285, 'COMBAT ZONE', '#fde4a7');
    labelText(1410, 390, 'OBJECTIVE / EXTRACT', '#ffd8df');
  }

  private drawStructures(): void {
    this.drawCastle('BLUE');
    this.drawCastle('RED');
  }

  private drawCastle(faction: 'BLUE' | 'RED'): void {
    const color = FACTION_COLORS[faction];
    const centerX = faction === 'BLUE' ? 164 : WORLD_WIDTH - 164;
    const facingRight = faction === 'BLUE';
    const direction = facingRight ? 1 : -1;
    const graphics = this.add.graphics().setDepth(9.5);
    const stone = faction === 'BLUE' ? 0x426575 : 0x674653;
    const shadow = faction === 'BLUE' ? 0x1c3440 : 0x39252e;
    const trim = faction === 'BLUE' ? 0x7aa3b2 : 0xa06675;
    const gateAccent = faction === 'BLUE' ? 0x9ad7ea : 0xffb4b4;

    graphics.fillStyle(0x101719, 0.52);
    graphics.fillEllipse(centerX, 587, 230, 34);

    graphics.fillStyle(shadow, 1);
    graphics.fillRect(centerX - 140, 420, 280, 185);
    graphics.fillStyle(stone, 1);
    graphics.fillRect(centerX - 118, 438, 236, 160);
    graphics.fillStyle(trim, 1);
    graphics.fillRect(centerX - 118, 438, 236, 14);
    graphics.lineStyle(4, color, 0.92);
    graphics.strokeRect(centerX - 118, 438, 236, 160);

    for (const towerOffset of [-104, 104]) {
      graphics.fillStyle(shadow, 1);
      graphics.fillRect(centerX + towerOffset - 26, 386, 52, 206);
      graphics.fillStyle(stone, 1);
      graphics.fillRect(centerX + towerOffset - 20, 392, 40, 182);
      graphics.fillStyle(trim, 1);
      graphics.fillRect(centerX + towerOffset - 24, 382, 48, 12);
      graphics.fillStyle(color, 0.92);
      for (let merlon = -1; merlon <= 1; merlon += 1) {
        graphics.fillRect(centerX + towerOffset + merlon * 18 - 5, 370, 10, 12);
      }
      graphics.fillStyle(0x1d2427, 1);
      graphics.fillRoundedRect(centerX + towerOffset - 7, 440, 14, 28, 6);
      graphics.fillStyle(gateAccent, 0.8);
      graphics.fillRect(centerX + towerOffset - 2, 444, 4, 18);
    }

    graphics.fillStyle(0x111a1d, 1);
    graphics.fillRect(centerX - 58, 504, 116, 82);
    graphics.fillStyle(stone, 1);
    graphics.fillRect(centerX - 48, 516, 96, 66);
    graphics.fillStyle(faction === 'BLUE' ? 0xe8d39a : 0xd9a067, 0.95);
    graphics.fillRect(centerX - 58, 500, 116, 10);
    graphics.fillStyle(color, 0.85);
    graphics.fillRect(centerX - 5, 522, 10, 52);
    graphics.fillStyle(faction === 'BLUE' ? 0x9ae1ef : 0xff8686, 1);
    graphics.fillRect(centerX - 38, 532, 76, 44);
    graphics.fillStyle(0x121a1d, 0.9);
    graphics.fillRect(centerX - 28, 540, 56, 30);
    graphics.fillStyle(gateAccent, 0.8);
    graphics.fillRect(centerX - 12, 546, 24, 24);

    graphics.fillStyle(color, 0.9);
    graphics.fillRect(centerX - 128, 470, 14, 5);
    graphics.fillRect(centerX + 114, 470, 14, 5);
    for (const x of [centerX - 92, centerX - 60, centerX + 60, centerX + 92]) {
      graphics.fillStyle(faction === 'BLUE' ? 0xbdeaff : 0xfec5c5, 0.85);
      graphics.fillRect(x, 468, 16, 8);
    }

    const bannerX = centerX + direction * 34;
    graphics.lineStyle(4, 0xd6c49c, 0.9);
    graphics.lineBetween(bannerX, 388, bannerX, 458);
    graphics.fillStyle(color, 1);
    graphics.fillPoints([
      { x: bannerX, y: 392 },
      { x: bannerX + direction * 42, y: 401 },
      { x: bannerX + direction * 26, y: 418 },
      { x: bannerX + direction * 42, y: 434 },
      { x: bannerX, y: 440 },
    ], true);
    graphics.fillStyle(faction === 'BLUE' ? 0xffd77b : 0xffd3a0, 1);
    graphics.fillCircle(bannerX + direction * 16, 418, 5);

    this.add.text(centerX, 360, faction === 'BLUE' ? 'SKY KEEP · DAWN ALLIANCE' : 'ASHEN FORTRESS · BLOODMOON', this.labelStyle(faction === 'BLUE' ? '#bdeeff' : '#ffd1d5'))
      .setOrigin(0.5)
      .setDepth(12);

    if (faction === 'RED') {
      graphics.fillStyle(0x3e2127, 1);
      graphics.fillTriangle(centerX - 108, 436, centerX - 72, 394, centerX - 36, 436);
      graphics.fillTriangle(centerX + 36, 436, centerX + 72, 394, centerX + 108, 436);
      graphics.fillStyle(0xfb7185, 0.82);
      graphics.fillTriangle(centerX - 90, 430, centerX - 72, 408, centerX - 54, 430);
      graphics.fillTriangle(centerX + 54, 430, centerX + 72, 408, centerX + 90, 430);
      graphics.fillStyle(0xfca5a5, 0.92);
      graphics.fillCircle(centerX, 484, 15);
      graphics.fillStyle(stone, 1);
      graphics.fillCircle(centerX + 9, 478, 16);
    } else {
      graphics.fillStyle(0xffd77b, 0.95);
      graphics.fillCircle(centerX, 484, 14);
      graphics.lineStyle(3, 0xffd77b, 0.78);
      for (let ray = 0; ray < 8; ray += 1) {
        const angle = (Math.PI * 2 * ray) / 8;
        graphics.lineBetween(
          centerX + Math.cos(angle) * 19,
          484 + Math.sin(angle) * 19,
          centerX + Math.cos(angle) * 26,
          484 + Math.sin(angle) * 26,
        );
      }
    }
  }

  private drawFlags(): void {
    for (const faction of ['BLUE', 'RED'] as const) {
      const flag = this.add.container(0, 0).setDepth(24);
      const pole = this.add.graphics();
      const direction = faction === 'BLUE' ? 1 : -1;
      pole.fillStyle(0x11191c, 0.5);
      pole.fillEllipse(7, 2, 30, 8);
      pole.fillStyle(0xe4d6aa, 1);
      pole.fillRoundedRect(-2, -46, 4, 48, 2);
      pole.fillStyle(0xf4e7bf, 1);
      pole.fillCircle(0, -48, 4);
      pole.fillStyle(FACTION_COLORS[faction], 1);
      pole.fillPoints([
        { x: 2, y: -44 },
        { x: direction * 34, y: -39 },
        { x: direction * 26, y: -28 },
        { x: direction * 34, y: -17 },
        { x: 2, y: -21 },
      ], true);
      pole.fillStyle(faction === 'BLUE' ? 0xffd77b : 0xffd3a0, 1);
      pole.fillCircle(direction * 13, -31, 4);
      flag.add(pole);
      this.flags.set(faction, flag);
    }
  }

  private updatePlayers(players: FsPlayerSnapshot[]): void {
    const visibleIds = new Set(players.map(({ playerId }) => playerId));
    const assignedColors = new Set<number>();
    for (const playerId of [...visibleIds].sort()) {
      const currentColor = this.playerRingColors.get(playerId);
      if (currentColor !== undefined && !assignedColors.has(currentColor)) {
        assignedColors.add(currentColor);
        continue;
      }
      let hash = 0;
      for (const character of playerId) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
      let colorIndex = hash % PLAYER_RING_COLORS.length;
      while (assignedColors.has(PLAYER_RING_COLORS[colorIndex])) {
        colorIndex = (colorIndex + 1) % PLAYER_RING_COLORS.length;
      }
      const color = PLAYER_RING_COLORS[colorIndex];
      this.playerRingColors.set(playerId, color);
      assignedColors.add(color);
    }
    for (const playerId of this.playerRingColors.keys()) {
      if (!visibleIds.has(playerId)) this.playerRingColors.delete(playerId);
    }

    for (const [playerId, objects] of this.players) {
      if (visibleIds.has(playerId)) continue;
      objects.flashTimer?.remove(false);
      objects.container.destroy(true);
      this.players.delete(playerId);
    }

    for (const player of players) {
      let objects = this.players.get(player.playerId);
      if (!objects) {
        objects = this.createPlayer(player);
        this.players.set(player.playerId, objects);
      }
      this.updatePlayerObjects(objects, player);
    }
  }

  private createPlayer(player: FsPlayerSnapshot): PlayerObjects {
    const spriteClass = getSpriteClass(player);
    const sprite = this.createPlayerSprite(spriteClass);
    const ring = this.add.graphics();
    this.drawPlayerRing(ring, this.playerRingColors.get(player.playerId) ?? FACTION_COLORS[player.faction]);
    const healthBar = this.add.graphics();
    const label = this.add.text(0, -88, '', {
      color: '#f8fafc',
      backgroundColor: '#111827',
      fontFamily: 'Arial, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      padding: { x: 7, y: 4 },
    }).setOrigin(0.5, 1);

    const container = this.add.container(player.x, player.y, [ring, sprite, healthBar, label])
      .setDepth(30 + player.y / 1000);
    const objects: PlayerObjects = {
      container,
      sprite,
      ring,
      healthBar,
      label,
      data: player,
      spriteClass,
      targetX: player.x,
      targetY: player.y,
      animation: '',
      facing: player.facing,
      aimAngle: player.aimAngle ?? (player.facing === 'left' ? Math.PI : 0),
      attackUntil: 0,
      hitOffsetX: 0,
      hitOffsetY: 0,
      lastHitAt: Number.NEGATIVE_INFINITY,
      isDowned: false,
    };

    this.playPlayerAnimation(objects, player.vx || player.vy ? 'run' : 'idle');
    return objects;
  }

  private constrainPlayerToWorld(x: number, y: number): { x: number; y: number } {
    return clampToPlayableWorld(x, y);
  }

  private updatePlayerObjects(objects: PlayerObjects, player: FsPlayerSnapshot): void {
    const previousHp = objects.data.hp;
    const previousShieldHp = objects.data.shieldHp ?? 0;
    const isDowned = player.isDowned || !player.isAlive;
    const justDowned = isDowned && !objects.isDowned;
    const recovered = !isDowned && objects.isDowned;
    if (
      player.hp < previousHp
      || (player.shieldHp ?? 0) < previousShieldHp
    ) {
      this.playHitReaction(objects);
    }
    objects.data = player;
    objects.isDowned = isDowned;
    const spriteClass = getSpriteClass(player);
    if (objects.spriteClass !== spriteClass) {
      objects.sprite.destroy();
      objects.sprite = this.createPlayerSprite(spriteClass);
      objects.container.addAt(objects.sprite, 1);
      objects.spriteClass = spriteClass;
      objects.animation = '';
    }
    this.drawPlayerRing(
      objects.ring,
      isDowned
        ? 0x94a3b8
        : this.playerRingColors.get(player.playerId) ?? FACTION_COLORS[player.faction]
    );

    const boundedPosition = this.constrainPlayerToWorld(player.x, player.y);
    objects.targetX = boundedPosition.x;
    objects.targetY = boundedPosition.y;
    if (player.playerId !== this.cameraPlayerId || this.controlMode === 'keyboard-aim') {
      objects.facing = player.facing;
      objects.aimAngle = player.aimAngle ?? (player.facing === 'left' ? Math.PI : 0);
    }
    objects.sprite.setFlipX(player.facing === 'right');
    objects.container.setDepth(30 + objects.targetY / 1000);
    objects.label.setText(`${player.playerId}${isDowned ? ' · DOWN' : ''}`);
    objects.label.setColor(isDowned ? '#fde68a' : '#f8fafc');
    this.drawHealthBar(objects);

    if (isDowned) {
      if (justDowned) {
        this.spawnFloatingText(objects.targetX, objects.targetY - 30, 'DOWN', '#facc15', 20);
      }
      objects.sprite.anims.stop();
      objects.animation = '';
      objects.sprite.setFrame(0);
      objects.sprite
        .setRotation(player.facing === 'left' ? -Math.PI / 3 : Math.PI / 3)
        .setAlpha(0.8)
        .setTint(0x9ca3af);
    } else {
      if (recovered) {
        objects.sprite.setRotation(0).clearTint().setAlpha(1);
        objects.hitOffsetX = 0;
        objects.hitOffsetY = 0;
      } else {
        objects.sprite.setRotation(0).setAlpha(1);
        if (!objects.flashTimer) objects.sprite.clearTint();
      }
      const isAttacking = this.time.now < objects.attackUntil;
      const isMoving = Math.abs(player.vx) + Math.abs(player.vy) > 0.05;
      this.playPlayerAnimation(objects, isAttacking ? 'attack' : isMoving ? 'run' : 'idle');
    }
  }

  private drawHealthBar(objects: PlayerObjects): void {
    const ratio = healthRatio(objects.data.hp, objects.data.maxHp);
    const width = 46;
    const top = -76;
    objects.healthBar.clear();
    objects.healthBar.fillStyle(0x111827, 0.92);
    objects.healthBar.fillRoundedRect(-width / 2, top, width, 7, 3);
    const healthColor = ratio > 0.55 ? 0x4ade80 : ratio > 0.25 ? 0xfacc15 : 0xfb7185;
    objects.healthBar.fillStyle(healthColor, 1);
    objects.healthBar.fillRoundedRect(-width / 2 + 1, top + 1, (width - 2) * ratio, 5, 2);
    const shieldRatio = Phaser.Math.Clamp((objects.data.shieldHp ?? 0) / 250, 0, 1);
    if (shieldRatio > 0) {
      objects.healthBar.fillStyle(0x111827, 0.92);
      objects.healthBar.fillRoundedRect(-width / 2, top + 9, width, 4, 2);
      objects.healthBar.fillStyle(0x38bdf8, 1);
      objects.healthBar.fillRoundedRect(-width / 2 + 1, top + 10, (width - 2) * shieldRatio, 2, 1);
    }
    if (objects.data.infectionMeter > 0) {
      objects.healthBar.fillStyle(0xa3e635, 1);
      objects.healthBar.fillRect(-width / 2, top + 15, width * Phaser.Math.Clamp(objects.data.infectionMeter / 100, 0, 1), 3);
    }
  }

  private createPlayerSprite(spriteClass: SpriteClass): Phaser.GameObjects.Sprite {
    const key = `${spriteClass}-${spriteClass === 'zombie' ? 'walk' : 'idle'}`;
    const layout = PLAYER_SPRITE_LAYOUT[spriteClass];
    const sprite = this.add.sprite(0, 0, key).setOrigin(0.5, layout.footY / layout.frameHeight);
    const scale = PLAYER_SPRITE_TARGET_HEIGHT / layout.visibleHeight;
    return sprite.setScale(scale);
  }

  private drawPlayerRing(
    ring: Phaser.GameObjects.Graphics,
    color: number
  ): void {
    ring.clear();
    ring.lineStyle(4, color, 0.92);
    ring.strokeEllipse(0, -5, 68, 22);
    ring.lineStyle(2, 0xf8fafc, 0.72);
    ring.strokeEllipse(0, -5, 50, 16);
  }

  private playPlayerAnimation(player: PlayerObjects, state: AnimationState): void {
    const key = getAnimationKey(getSpriteClass(player.data), state);
    if (state === 'attack' && player.animation !== key) {
      const duration = (getAnimationFrameCount(getSpriteClass(player.data), state) / ATTACK_ANIMATION_FPS) * 1000;
      player.attackUntil = Math.max(player.attackUntil, this.time.now + duration);
    }
    if (player.animation === key || !this.anims.exists(key)) return;
    player.animation = key;
    player.sprite.play(key, true);
  }

  private playHitReaction(target: PlayerObjects, attacker?: PlayerObjects, force = 9): void {
    const now = this.time.now;
    if (now - target.lastHitAt < 75) return;
    target.lastHitAt = now;

    const direction = attacker
      ? Phaser.Math.Angle.Between(attacker.container.x, attacker.container.y, target.container.x, target.container.y)
      : target.facing === 'left' ? 0 : Math.PI;
    target.hitOffsetX = Math.cos(direction) * force;
    target.hitOffsetY = Math.sin(direction) * (force * 0.56);
    target.flashTimer?.remove(false);
    target.sprite.setTintFill(0xffffff);
    target.flashTimer = this.time.delayedCall(95, () => {
      target.flashTimer = undefined;
      if (target.sprite.active && !target.isDowned) target.sprite.clearTint();
    });
    if (target.data.playerId === this.cameraPlayerId) {
      this.cameras.main.shake(100, force >= 12 ? 0.004 : 0.0025);
    }
  }

  private updateStructures(snapshot: FsStateSnapshot): void {
    const activeIds = new Set(snapshot.structures.map(({ structureId }) => structureId));
    for (const [id, structure] of this.structures) {
      if (activeIds.has(id)) continue;
      structure.healthBar.destroy();
      structure.label.destroy();
      this.structures.delete(id);
    }

    for (const structure of snapshot.structures) {
      let objects = this.structures.get(structure.structureId);
      if (!objects) {
        const x = structure.ownerFaction === 'BLUE' ? 116 : WORLD_WIDTH - 116;
        const healthBar = this.add.graphics().setDepth(26);
        const label = this.add.text(x, 500, '', {
          color: '#f8fafc',
          backgroundColor: '#111827',
          fontFamily: 'Arial, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          padding: { x: 6, y: 3 },
        }).setOrigin(0.5).setDepth(26);
        objects = { healthBar, label };
        this.structures.set(structure.structureId, objects);
      }
      const x = structure.ownerFaction === 'BLUE' ? 116 : WORLD_WIDTH - 116;
      const ratio = healthRatio(structure.currentHp, structure.maxHp);
      objects.label.setPosition(x, 500).setText(
        `${structure.structureType}${structure.isBreached ? ' · BREACHED' : ''}`
      );
      objects.healthBar.clear();
      objects.healthBar.fillStyle(0x111827, 0.92);
      objects.healthBar.fillRoundedRect(x - 44, 516, 88, 8, 3);
      objects.healthBar.fillStyle(structure.isBreached ? 0xfb7185 : FACTION_COLORS[structure.ownerFaction], 1);
      objects.healthBar.fillRoundedRect(x - 43, 517, 86 * ratio, 6, 2);
    }
  }

  private updateFlags(snapshot: FsStateSnapshot): void {
    for (const faction of ['BLUE', 'RED'] as const) {
      const flagSnapshot = faction === 'BLUE' ? snapshot.flags.blue : snapshot.flags.red;
      this.flags.get(faction)?.setPosition(flagSnapshot.x, flagSnapshot.y);
    }
  }

  private updateCameraViewport(): void {
    const camera = this.cameras.main;
    const player = this.cameraPlayerId ? this.players.get(this.cameraPlayerId) : null;
    if (!player) return;

    const viewportWidth = camera.width / Math.max(camera.zoom, 0.0001);
    const viewportHeight = camera.height / Math.max(camera.zoom, 0.0001);
    const centerX = player.container.x - viewportWidth / 2;
    const centerY = player.container.y - viewportHeight / 2;
    const clamped = clampCameraScroll(centerX, centerY, viewportWidth, viewportHeight);
    camera.setScroll(clamped.x, clamped.y);
  }

  private followLocalPlayer(): void {
    if (!this.cameraPlayerId) {
      this.cameras.main.stopFollow();
      this.followedPlayerId = null;
      return;
    }
    const player = this.players.get(this.cameraPlayerId);
    if (player) {
      this.cameras.main.stopFollow();
      this.followedPlayerId = this.cameraPlayerId;
      this.updateCameraViewport();
    } else {
      this.cameras.main.stopFollow();
      this.followedPlayerId = null;
    }
  }

  private playSlashEffect(x: number, y: number, flip: boolean): void {
    if (!this.anims.exists('vfx-sword-slash')) return;
    const effect = this.add.sprite(x, y, 'vfx-sword-slash')
      .setDepth(40)
      .setScale(1.6)
      .setFlipX(flip);
    effect.play('vfx-sword-slash');
    effect.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => effect.destroy());
  }

  private playDirectionalSlash(x: number, y: number, angle: number): void {
    if (!this.anims.exists('vfx-sword-slash')) return;
    const distance = 38;
    const spawnX = x + Math.cos(angle) * distance;
    const spawnY = y + Math.sin(angle) * distance;
    const effect = this.add.sprite(spawnX, spawnY, 'vfx-sword-slash')
      .setDepth(45)
      .setScale(1.6)
      .setRotation(angle);
    effect.play('vfx-sword-slash');
    effect.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => effect.destroy());
  }

  private playCastRing(x: number, y: number, color: number, radius: number): void {
    const effect = this.add.circle(x, y, radius, color, 0.12)
      .setStrokeStyle(3, color, 0.95)
      .setDepth(43);
    this.tweens.add({
      targets: effect,
      scale: 1.6,
      alpha: 0,
      duration: 280,
      ease: 'Cubic.easeOut',
      onComplete: () => effect.destroy(),
    });
  }

  private playWhirlwindEffect(x: number, y: number, impact: boolean): void {
    this.playShockwave(x, y, 0xfbbf24);
    const rotation = impact ? Math.PI / 6 : 0;
    for (let index = 0; index < 3; index += 1) {
      this.playDirectionalSlash(x, y, rotation + (Math.PI * 2 * index) / 3);
    }
  }

  private playArrowVolley(
    startX: number,
    startY: number,
    targetX: number,
    targetY: number,
    color: number,
    count = 3
  ): void {
    const distance = Phaser.Math.Distance.Between(startX, startY, targetX, targetY);
    if (distance < 1) return;
    const angle = Phaser.Math.Angle.Between(startX, startY, targetX, targetY);
    const perpendicularX = -Math.sin(angle);
    const perpendicularY = Math.cos(angle);

    for (let index = 0; index < count; index += 1) {
      const spread = count === 1 ? 0 : (index - (count - 1) / 2) * 11;
      const destinationX = targetX + perpendicularX * spread;
      const destinationY = targetY + perpendicularY * spread;
      const arrow = this.add.container(startX, startY).setDepth(46);
      const artwork = this.add.graphics();
      artwork.lineStyle(3, color, 1);
      artwork.lineBetween(-11, 0, 7, 0);
      artwork.fillStyle(color, 1);
      artwork.fillTriangle(12, 0, 5, -4, 5, 4);
      arrow.add(artwork);
      arrow.setRotation(Phaser.Math.Angle.Between(startX, startY, destinationX, destinationY));
      this.tweens.add({
        targets: arrow,
        x: destinationX,
        y: destinationY,
        duration: Phaser.Math.Clamp(distance * 1.15, 150, 420),
        delay: index * 45,
        ease: 'Sine.easeIn',
        onComplete: () => arrow.destroy(true),
      });
    }
  }

  private playPounceTrail(fromX: number, fromY: number, toX: number, toY: number, color: number): void {
    const trail = this.add.graphics().setDepth(38);
    trail.lineStyle(7, color, 0.82);
    trail.lineBetween(fromX, fromY - 12, toX, toY - 12);
    trail.lineStyle(2, 0xf7fee7, 0.9);
    trail.lineBetween(fromX, fromY - 12, toX, toY - 12);
    this.tweens.add({
      targets: trail,
      alpha: 0,
      duration: 260,
      ease: 'Cubic.easeOut',
      onComplete: () => trail.destroy(),
    });
  }

  private playFortifyEffect(x: number, y: number): void {
    this.playCastRing(x, y, 0xfbbf24, 34);
    this.playShockwave(x, y, 0xfbbf24);
    const beams = this.add.graphics().setDepth(39);
    beams.lineStyle(3, 0xfde68a, 0.95);
    for (const offset of [-24, 0, 24]) {
      beams.lineBetween(x + offset, y + 22, x + offset, y - 52);
    }
    this.tweens.add({
      targets: beams,
      alpha: 0,
      duration: 500,
      ease: 'Sine.easeOut',
      onComplete: () => beams.destroy(),
    });
  }

  private playScentPulse(x: number, y: number): void {
    const pulse = this.add.circle(x, y, 42, 0xa3e635, 0.045)
      .setStrokeStyle(4, 0xa3e635, 0.82)
      .setDepth(37)
      .setScale(0.2);
    this.tweens.add({
      targets: pulse,
      scale: 10,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => pulse.destroy(),
    });
  }

  private playRevealEffect(x: number, y: number): void {
    const marker = this.add.circle(x, y - 25, 28, 0xa3e635, 0.08)
      .setStrokeStyle(3, 0xbef264, 0.95)
      .setDepth(47);
    this.tweens.add({
      targets: marker,
      scale: 1.4,
      alpha: 0,
      duration: 650,
      ease: 'Sine.easeOut',
      onComplete: () => marker.destroy(),
    });
  }

  private playImpactBurst(x: number, y: number, color: number): void {
    const burst = this.add.graphics().setPosition(x, y).setDepth(48);
    burst.lineStyle(3, color, 1);
    burst.strokeCircle(0, 0, 8);
    for (let index = 0; index < 8; index += 1) {
      const angle = (Math.PI * 2 * index) / 8;
      burst.lineBetween(
        Math.cos(angle) * 12,
        Math.sin(angle) * 12,
        Math.cos(angle) * 23,
        Math.sin(angle) * 23
      );
    }
    this.tweens.add({
      targets: burst,
      scale: 1.65,
      alpha: 0,
      duration: 230,
      ease: 'Cubic.easeOut',
      onComplete: () => burst.destroy(),
    });
  }

  public playHealingEffect(x: number, y: number): void {
    if (!this.anims.exists('vfx-healing-ring')) return;
    const effect = this.add.sprite(x, y - 20, 'vfx-healing-ring')
      .setDepth(42)
      .setScale(1.2);
    effect.play('vfx-healing-ring');
    effect.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => effect.destroy());
  }

  public playPoisonEffect(x: number, y: number): void {
    if (!this.anims.exists('vfx-poison-cloud')) return;
    const effect = this.add.sprite(x, y - 30, 'vfx-poison-cloud')
      .setDepth(42)
      .setScale(1.4);
    effect.play('vfx-poison-cloud');
    effect.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => effect.destroy());
  }

  public playExplosionEffect(x: number, y: number): void {
    if (!this.anims.exists('vfx-small-explosion')) return;
    const effect = this.add.sprite(x, y - 25, 'vfx-small-explosion')
      .setDepth(45)
      .setScale(1.5);
    effect.play('vfx-small-explosion');
    effect.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => effect.destroy());
  }

  private playShockwave(x: number, y: number, color: number): void {
    const effect = this.add.circle(x, y, 34, color, 0.12)
      .setStrokeStyle(4, color, 0.95)
      .setDepth(44);
    this.tweens.add({
      targets: effect,
      scale: 2.8,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => effect.destroy(),
    });
  }

  private playShieldEffect(x: number, y: number): void {
    const effect = this.add.circle(x, y - 28, 38, 0x38bdf8, 0.18)
      .setStrokeStyle(3, 0x7dd3fc, 0.95)
      .setDepth(44);
    this.tweens.add({
      targets: effect,
      scale: 1.35,
      alpha: 0,
      duration: 600,
      ease: 'Sine.easeOut',
      onComplete: () => effect.destroy(),
    });
  }

  public spawnFloatingText(x: number, y: number, text: string, color = '#f8fafc', fontSize = 18): void {
    const textObject = this.add.text(x, y - 40, text, {
      fontFamily: 'Arial, sans-serif',
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color,
      stroke: '#0f172a',
      strokeThickness: 4,
    }).setOrigin(0.5, 1).setDepth(60);

    this.tweens.add({
      targets: textObject,
      y: y - 85,
      alpha: 0,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 800,
      ease: 'Power1',
      onComplete: () => textObject.destroy(),
    });
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (!this.cameraPlayerId) return;
    const localPlayer = this.players.get(this.cameraPlayerId);
    if (!localPlayer || !localPlayer.data.isAlive || localPlayer.data.isDowned) return;

    const miniMapLeft = this.scale.width - MINIMAP_WIDTH - MINIMAP_MARGIN;
    if (
      pointer.y > this.scale.height - 90
      || (pointer.x >= miniMapLeft - MINIMAP_MARGIN && pointer.y <= MINIMAP_HEIGHT + MINIMAP_MARGIN * 2)
    ) {
      return;
    }

    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

    const angle = Phaser.Math.Angle.Between(
      localPlayer.container.x,
      localPlayer.container.y - 25,
      worldPoint.x,
      worldPoint.y
    );

    if (pointer.button === 0) {
      if (this.controlMode === 'keyboard-aim') {
        const target = [...this.players.values()]
          .filter((candidate) =>
            candidate.data.playerId !== this.cameraPlayerId
            && candidate.data.isAlive
            && !candidate.data.isDowned
            && candidate.data.faction !== localPlayer.data.faction
          )
          .sort((left, right) =>
            Phaser.Math.Distance.Between(worldPoint.x, worldPoint.y, left.container.x, left.container.y)
            - Phaser.Math.Distance.Between(worldPoint.x, worldPoint.y, right.container.x, right.container.y)
          )[0];
        if (target && Phaser.Math.Distance.Between(worldPoint.x, worldPoint.y, target.container.x, target.container.y) <= 56) {
          this.onSelectTarget?.(target.data.playerId);
        }
        return;
      }
      localPlayer.aimAngle = angle;
      localPlayer.facing = Math.cos(angle) < 0 ? 'left' : 'right';
      localPlayer.sprite.setRotation(0);
      localPlayer.sprite.setFlipX(localPlayer.facing === 'right');
      this.playPlayerAnimation(localPlayer, 'attack');
      this.playDirectionalSlash(localPlayer.container.x, localPlayer.container.y - 25, angle);
      this.spawnFloatingText(
        localPlayer.container.x + Math.cos(angle) * 35,
        localPlayer.container.y - 25 + Math.sin(angle) * 35,
        'ATTACK!',
        '#f87171',
        16
      );

      this.onSendAction?.({
        actionType: 'LIGHT_ATTACK',
        targetX: Math.round(worldPoint.x),
        targetY: Math.round(worldPoint.y),
      });
    } else if (pointer.button === 2) {
      const blueFlag = this.flags.get('BLUE');
      const redFlag = this.flags.get('RED');
      const distBlue = blueFlag ? Phaser.Math.Distance.Between(localPlayer.container.x, localPlayer.container.y, blueFlag.x, blueFlag.y) : 9999;
      const distRed = redFlag ? Phaser.Math.Distance.Between(localPlayer.container.x, localPlayer.container.y, redFlag.x, redFlag.y) : 9999;

      if (distBlue < 140 || distRed < 140) {
        this.spawnFloatingText(localPlayer.container.x, localPlayer.container.y, 'INTERACT FLAG!', '#a855f7', 18);
        this.onSendAction?.({ actionType: 'INTERACT_FLAG' });
      } else {
        const nearBlueGate = Math.abs(localPlayer.container.x - 116) < 160;
        const nearRedGate = Math.abs(localPlayer.container.x - (WORLD_WIDTH - 116)) < 160;
        if (nearBlueGate || nearRedGate) {
          this.spawnFloatingText(localPlayer.container.x, localPlayer.container.y, 'REPAIR GATE!', '#facc15', 18);
          this.onSendAction?.({ actionType: 'REPAIR_STRUCTURE' });
        }
      }
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    this.pointerWorldX = worldPoint.x;
    this.pointerWorldY = worldPoint.y;
    if (this.controlMode !== 'mouse-aim' || !this.cameraPlayerId) return;
    const localPlayer = this.players.get(this.cameraPlayerId);
    if (!localPlayer || !localPlayer.data.isAlive || localPlayer.data.isDowned) return;
    const angle = Phaser.Math.Angle.Between(
      localPlayer.container.x,
      localPlayer.container.y - 25,
      worldPoint.x,
      worldPoint.y,
    );
    localPlayer.aimAngle = angle;
    localPlayer.facing = Math.cos(angle) < 0 ? 'left' : 'right';
    localPlayer.sprite.setFlipX(localPlayer.facing === 'right');
  }

  private preventContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private createMiniMap(): void {
    const left = this.scale.width - MINIMAP_WIDTH - MINIMAP_MARGIN;
    const top = MINIMAP_MARGIN;
    const label = this.add.text(left + 8, top + 5, 'BATTLE MAP', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#e2e8f0',
      backgroundColor: '#0f172a',
      padding: { x: 4, y: 2 },
    }).setScrollFactor(0).setDepth(111);
    this.miniMapGraphics = this.add.graphics().setScrollFactor(0).setDepth(110);
    label.setScrollFactor(0);
  }

  private updateMiniMap(): void {
    const graphics = this.miniMapGraphics;
    if (!graphics) return;
    const left = this.scale.width - MINIMAP_WIDTH - MINIMAP_MARGIN;
    const top = MINIMAP_MARGIN;
    const mapLeft = left + 6;
    const mapTop = top + 22;
    const mapWidth = MINIMAP_WIDTH - 12;
    const mapHeight = MINIMAP_HEIGHT - 28;
    const scaleX = mapWidth / WORLD_WIDTH;
    const scaleY = mapHeight / WORLD_HEIGHT;
    const cameraView = this.cameras.main.worldView;
    graphics.clear();
    graphics.fillStyle(0x07111c, 0.9);
    graphics.fillRoundedRect(left, top, MINIMAP_WIDTH, MINIMAP_HEIGHT, 8);
    graphics.lineStyle(1.5, 0x94a3b8, 0.72);
    graphics.strokeRoundedRect(left, top, MINIMAP_WIDTH, MINIMAP_HEIGHT, 8);
    graphics.fillStyle(0x294455, 0.95);
    graphics.fillRect(mapLeft, mapTop, mapWidth / 3, mapHeight);
    graphics.fillStyle(0x3b4034, 0.95);
    graphics.fillRect(mapLeft + mapWidth / 3, mapTop, mapWidth / 3, mapHeight);
    graphics.fillStyle(0x472d3a, 0.95);
    graphics.fillRect(mapLeft + (mapWidth * 2) / 3, mapTop, mapWidth / 3, mapHeight);
    graphics.fillStyle(0x95815a, 0.88);
    graphics.fillRect(mapLeft, mapTop + mapHeight * 0.51, mapWidth, mapHeight * 0.055);
    graphics.fillStyle(0x31372f, 0.96);
    graphics.fillCircle(mapLeft + mapWidth / 2, mapTop + mapHeight / 2, Math.min(mapWidth, mapHeight) * 0.16);
    graphics.fillStyle(0x38bdf8, 1);
    graphics.fillRect(mapLeft + 5, mapTop + mapHeight / 2 - 4, 7, 8);
    graphics.fillStyle(0xfb7185, 1);
    graphics.fillRect(mapLeft + mapWidth - 12, mapTop + mapHeight / 2 - 4, 7, 8);

    graphics.lineStyle(1.5, 0xffffff, 0.95);
    graphics.strokeRect(
      mapLeft + cameraView.x * scaleX,
      mapTop + cameraView.y * scaleY,
      Math.min(mapWidth, cameraView.width * scaleX),
      Math.min(mapHeight, cameraView.height * scaleY),
    );

    for (const [playerId, player] of this.players) {
      const x = mapLeft + Phaser.Math.Clamp(player.container.x, 0, WORLD_WIDTH) * scaleX;
      const y = mapTop + Phaser.Math.Clamp(player.container.y, 0, WORLD_HEIGHT) * scaleY;
      const color = this.playerRingColors.get(playerId) ?? FACTION_COLORS[player.data.faction];
      graphics.fillStyle(color, 1);
      graphics.fillCircle(x, y, playerId === this.cameraPlayerId ? 3.5 : 2.5);
      if (playerId === this.cameraPlayerId) {
        graphics.lineStyle(1, 0xffffff, 0.95);
        graphics.strokeCircle(x, y, 5);
      }
    }
  }

  private createInCanvasHud(): void {
    this.hudContainer = this.add.container(this.scale.width / 2, this.scale.height - 44).setScrollFactor(0).setDepth(100);

    const bg = this.add.graphics();
    bg.fillStyle(0x0f172a, 0.88);
    bg.fillRoundedRect(-420, -36, 840, 72, 12);
    bg.lineStyle(2, 0x38bdf8, 0.4);
    bg.strokeRoundedRect(-420, -36, 840, 72, 12);
    this.hudContainer.add(bg);

    this.hudRoleText = this.add.text(-400, -28, 'PLAYER', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#94a3b8',
    });
    this.hudContainer.add(this.hudRoleText);

    const hpBg = this.add.graphics();
    hpBg.fillStyle(0x1e293b, 1);
    hpBg.fillRoundedRect(-400, -8, 170, 12, 3);
    this.hudContainer.add(hpBg);

    this.hudHpFill = this.add.graphics();
    this.hudContainer.add(this.hudHpFill);

    this.hudHpText = this.add.text(-400 + 85, -2, '1000 / 1000', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5);
    this.hudContainer.add(this.hudHpText);

    const infBg = this.add.graphics();
    infBg.fillStyle(0x1e293b, 1);
    infBg.fillRoundedRect(-400, 15, 170, 8, 2);
    this.hudContainer.add(infBg);

    this.hudInfectionFill = this.add.graphics();
    this.hudContainer.add(this.hudInfectionFill);

    this.hudInfectionText = this.add.text(-400 + 85, 19, 'INFECTION: 0%', {
      fontFamily: 'Arial, sans-serif',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#a3e635',
    }).setOrigin(0.5);
    this.hudContainer.add(this.hudInfectionText);

    const actions: Array<{ label: string; keyTag: string; action: ActionType; color: number }> = [
      { label: 'ĐÁNH', keyTag: 'Space/LMB', action: 'LIGHT_ATTACK', color: 0xef4444 },
      { label: 'CỜ', keyTag: 'F/E', action: 'INTERACT_FLAG', color: 0xa855f7 },
      { label: 'MÁU', keyTag: '1', action: 'USE_POTION', color: 0x22c55e },
      { label: 'GIẢI ĐỘC', keyTag: '2', action: 'USE_ANTIDOTE', color: 0x38bdf8 },
      { label: 'SỬA', keyTag: '3', action: 'REPAIR_STRUCTURE', color: 0xfacc15 },
    ];

    const startX = -180;
    const btnWidth = 115;
    actions.forEach((act, idx) => {
      const btnX = startX + idx * (btnWidth + 8);
      const btnContainer = this.add.container(btnX, 0);

      const btnBg = this.add.graphics();
      btnBg.fillStyle(0x1e293b, 0.9);
      btnBg.fillRoundedRect(0, -28, btnWidth, 56, 8);
      btnBg.lineStyle(1.5, act.color, 0.6);
      btnBg.strokeRoundedRect(0, -28, btnWidth, 56, 8);
      btnContainer.add(btnBg);

      const actionText = this.add.text(btnWidth / 2, -14, act.label, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f8fafc',
      }).setOrigin(0.5);
      btnContainer.add(actionText);

      const keyText = this.add.text(btnWidth / 2, 8, `[${act.keyTag}]`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '10px',
        color: '#94a3b8',
      }).setOrigin(0.5);
      btnContainer.add(keyText);

      btnContainer.setSize(btnWidth, 56);
      btnContainer.setInteractive(
        new Phaser.Geom.Rectangle(0, -28, btnWidth, 56),
        Phaser.Geom.Rectangle.Contains
      );

      btnContainer.on(Phaser.Input.Events.POINTER_OVER, () => {
        btnBg.clear();
        btnBg.fillStyle(act.color, 0.25);
        btnBg.fillRoundedRect(0, -28, btnWidth, 56, 8);
        btnBg.lineStyle(2, act.color, 1);
        btnBg.strokeRoundedRect(0, -28, btnWidth, 56, 8);
      });

      btnContainer.on(Phaser.Input.Events.POINTER_OUT, () => {
        btnBg.clear();
        btnBg.fillStyle(0x1e293b, 0.9);
        btnBg.fillRoundedRect(0, -28, btnWidth, 56, 8);
        btnBg.lineStyle(1.5, act.color, 0.6);
        btnBg.strokeRoundedRect(0, -28, btnWidth, 56, 8);
      });

      btnContainer.on(Phaser.Input.Events.POINTER_DOWN, () => {
        if (!this.cameraPlayerId) return;
        const local = this.players.get(this.cameraPlayerId);
        if (!local) return;

        if (act.action === 'LIGHT_ATTACK') {
          this.playPlayerAnimation(local, 'attack');
          this.playSlashEffect(local.container.x, local.container.y - 36, local.facing === 'left');
          this.spawnFloatingText(local.container.x, local.container.y, 'STRIKE!', '#f87171', 18);
        } else if (act.action === 'USE_POTION') {
          this.playHealingEffect(local.container.x, local.container.y);
          this.spawnFloatingText(local.container.x, local.container.y, '+50 HP', '#4ade80', 20);
        } else if (act.action === 'USE_ANTIDOTE') {
          this.playPoisonEffect(local.container.x, local.container.y);
          this.spawnFloatingText(local.container.x, local.container.y, '-30% INFECTION', '#38bdf8', 18);
        } else if (act.action === 'REPAIR_STRUCTURE') {
          this.spawnFloatingText(local.container.x, local.container.y, 'REPAIRING...', '#facc15', 18);
        } else if (act.action === 'INTERACT_FLAG') {
          this.spawnFloatingText(local.container.x, local.container.y, 'INTERACTING...', '#a855f7', 18);
        }

        this.onSendAction?.({
          actionType: act.action,
          targetX: act.action === 'LIGHT_ATTACK' && Number.isFinite(this.pointerWorldX)
            ? Math.round(this.pointerWorldX)
            : undefined,
          targetY: act.action === 'LIGHT_ATTACK' && Number.isFinite(this.pointerWorldY)
            ? Math.round(this.pointerWorldY)
            : undefined,
        });
      });

      this.hudContainer?.add(btnContainer);
    });
  }

  private updateTargetReticle(): void {
    if (this.targetReticleGraphics) {
      this.targetReticleGraphics.clear();
      const target = this.players.get(this.selectedTargetPlayerId);
      if (target && target.data.isAlive && !target.data.isDowned) {
        const x = target.container.x;
        const y = target.container.y - 28;
        const radius = 28 + 2 + Math.sin(this.time.now * 0.008) * 3;
        this.targetReticleGraphics.lineStyle(2, 0xef4444, 0.9);
        this.targetReticleGraphics.strokeCircle(x, y, radius);
        this.targetReticleGraphics.fillStyle(0xef4444, 0.95);
        this.targetReticleGraphics.fillTriangle(x, y - radius - 2, x - 5, y - radius - 10, x + 5, y - radius - 10);
      }
    }

    if (!this.pointerReticleGraphics) return;
    this.pointerReticleGraphics.clear();
    if (!Number.isFinite(this.pointerWorldX) || !Number.isFinite(this.pointerWorldY)) return;
    this.pointerReticleGraphics.lineStyle(2, 0xf8fafc, 0.9);
    this.pointerReticleGraphics.strokeCircle(this.pointerWorldX, this.pointerWorldY, 10);
    this.pointerReticleGraphics.lineBetween(this.pointerWorldX - 16, this.pointerWorldY, this.pointerWorldX - 5, this.pointerWorldY);
    this.pointerReticleGraphics.lineBetween(this.pointerWorldX + 5, this.pointerWorldY, this.pointerWorldX + 16, this.pointerWorldY);
    this.pointerReticleGraphics.lineBetween(this.pointerWorldX, this.pointerWorldY - 16, this.pointerWorldX, this.pointerWorldY - 5);
    this.pointerReticleGraphics.lineBetween(this.pointerWorldX, this.pointerWorldY + 5, this.pointerWorldX, this.pointerWorldY + 16);
  }

  private updateInCanvasHud(): void {
    if (!this.hudContainer || !this.cameraPlayerId) return;
    const localPlayer = this.players.get(this.cameraPlayerId);
    if (!localPlayer) return;

    const data = localPlayer.data;
    if (this.hudRoleText) {
      this.hudRoleText.setText(`${data.playerId} · ${data.characterClass} (${data.faction})`);
    }

    if (this.hudHpFill) {
      const hpRatio = healthRatio(data.hp, data.maxHp);
      this.hudHpFill.clear();
      const color = hpRatio > 0.5 ? 0x22c55e : hpRatio > 0.25 ? 0xeab308 : 0xef4444;
      this.hudHpFill.fillStyle(color, 1);
      this.hudHpFill.fillRoundedRect(-400, -8, 170 * hpRatio, 12, 2);
    }
    if (this.hudHpText) {
      this.hudHpText.setText(`${data.hp} / ${data.maxHp} HP`);
    }

    if (this.hudInfectionFill) {
      const infectionRatio = Phaser.Math.Clamp(data.infectionMeter / 100, 0, 1);
      this.hudInfectionFill.clear();
      this.hudInfectionFill.fillStyle(0xa3e635, 1);
      this.hudInfectionFill.fillRect(-400, 15, 170 * infectionRatio, 8);
    }
    if (this.hudInfectionText) {
      this.hudInfectionText.setText(`INFECTION: ${data.infectionMeter}%`);
    }
  }

  private labelStyle(color: string): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      color,
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      fontFamily: 'Arial, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      letterSpacing: 1,
      padding: { x: 8, y: 5 },
    };
  }
}
