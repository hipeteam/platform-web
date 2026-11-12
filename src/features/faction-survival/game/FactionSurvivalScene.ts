import Phaser from 'phaser';

import {
  pixelFxEffects,
  rangerSpriteSheets,
  tankSpriteSheets,
  undeadSpriteSheets,
  warriorSpriteSheets,
} from '@/features/faction-survival-art-prototype/art-prototype-assets';
import {
  BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS,
  BOT_PRACTICE_FLAG_CAPTURE_RADIUS,
  BOT_PRACTICE_FLAG_INTERACTION_RADIUS,
} from '../services/faction-survival-bot-match';
import {
  FACTION_BASES,
  clampCameraScroll,
  clampToPlayableWorld,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getCurrentMapDefinition,
  getBlockedZoneRects,
  getFactionBases,
  getControlPoints,
} from './factionSurvivalCollision';
import { MAP_VARIANT_PALETTES, MapVariantId } from './factionSurvivalMaps';
import { getCameraFollowAlpha, getCombatImpactProfile } from './factionSurvivalGameFeel';
import { calculateNameplateOffsets } from './factionSurvivalNameplates';
import type { BotPracticeSnapshot } from '../services/faction-survival-bot-match';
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
const NAMEPLATE_MAX_DISTANCE = 620;
const SELECTED_NAMEPLATE_HORIZONTAL_OFFSET = 128;
const PLAYER_SPRITE_LAYOUT: Record<SpriteClass, { frameHeight: number; visibleHeight: number; footY: number }> = {
  warrior: { frameHeight: 200, visibleHeight: 52, footY: 122 },
  ranger: { frameHeight: 32, visibleHeight: 31, footY: 32 },
  tank: { frameHeight: 32, visibleHeight: 25, footY: 28 },
  zombie: { frameHeight: 64, visibleHeight: 48, footY: 64 },
};
const PLAYER_ROLE_SCALE: Record<SpriteClass, number> = {
  warrior: 1,
  ranger: 0.9,
  tank: 1.16,
  zombie: 1.05,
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
  baseSpriteScale: number;
  animation: string;
  facing: 'left' | 'right';
  aimAngle: number;
  attackUntil: number;
  hitOffsetX: number;
  hitOffsetY: number;
  lastHitAt: number;
  isDowned: boolean;
  labelPresentation: string;
  flashTimer?: Phaser.Time.TimerEvent;
  hitPauseTimer?: Phaser.Time.TimerEvent;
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
  private readonly flagStatusLabels = new Map<'BLUE' | 'RED', Phaser.GameObjects.Text>();
  private readonly flagCaptureIndicators = new Map<
    'BLUE' | 'RED',
    { graphics: Phaser.GameObjects.Graphics; label: Phaser.GameObjects.Text }
  >();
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

    this.updateCameraViewport(delta);
    this.updateNameplateLayout();
    this.updateTargetReticle();
    this.updateInCanvasHud();
    this.updateMiniMap();
  }

  setControlMode(mode: ControlMode): void {
    this.controlMode = mode;
  }

  setSnapshot(
    snapshot: FsStateSnapshot,
    playerId: string | null,
    objectiveCapture?: BotPracticeSnapshot['objectiveCapture'] | null
  ): void {
    // Update map variant if it changed
    if (snapshot.mapVariantId && snapshot.mapVariantId !== this.currentMapVariant) {
      this.currentMapVariant = snapshot.mapVariantId;
      // Redraw world with new variant
      this.drawWorld();
      this.drawStructures();
      this.drawFlags();
    }
    this.cameraPlayerId = playerId;
    this.updatePlayers(snapshot.players);
    this.updateStructures(snapshot);
    this.updateFlags(snapshot, objectiveCapture);
    this.followLocalPlayer();
  }

  playSkillActivation(actionType: ActionType, skillId?: string): void {
    if (!this.cameraPlayerId) return;
    const player = this.players.get(this.cameraPlayerId);
    if (!player) return;

    const activeSkill = skillId || actionType;
    if ([
      'LIGHT_ATTACK',
      'HEAVY_STRIKE',
      'RANGED_SHOT',
      'ZOMBIE_CLAW',
      'WHIRLWIND',
      'MULTI_SHOT',
      'EXPLOSIVE_ARROW',
      'ZOMBIE_POUNCE',
    ].includes(activeSkill)) {
      this.playPlayerAnimation(player, 'attack');
    }

    switch (activeSkill) {
      case 'HEAVY_STRIKE':
        this.playCastRing(player.container.x, player.container.y - 20, 0xfbbf24, 30);
        break;
      case 'WHIRLWIND':
        this.playCastRing(player.container.x, player.container.y - 20, 0xfbbf24, 34);
        break;
      case 'MULTI_SHOT':
        this.playCastRing(player.container.x, player.container.y - 22, 0x38bdf8, 24);
        this.spawnFloatingText(player.container.x, player.container.y - 52, 'VOLLEY', '#7dd3fc', 13);
        break;
      case 'EXPLOSIVE_ARROW':
        this.playCastRing(player.container.x, player.container.y - 22, 0xfb923c, 28);
        this.spawnFloatingText(player.container.x, player.container.y - 52, 'FIRE!', '#fdba74', 13);
        break;
      case 'RANGED_SHOT':
        this.playCastRing(player.container.x, player.container.y - 22, 0x7dd3fc, 20);
        break;
      case 'SHIELD_WALL':
        this.playCastRing(player.container.x, player.container.y - 18, 0x38bdf8, 30);
        this.spawnFloatingText(player.container.x, player.container.y - 34, 'SHIELD', '#7dd3fc', 14);
        break;
      case 'FORTIFY': {
        this.playCastRing(player.container.x, player.container.y - 18, 0xfbbf24, 28);
        this.spawnFloatingText(player.container.x, player.container.y - 42, 'FORTIFY', '#fde68a', 14);
        break;
      }
      case 'ZOMBIE_POUNCE':
        this.playCastRing(player.container.x, player.container.y - 18, 0xa3e635, 27);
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
    if (event.eventType.startsWith('FLAG_')) {
      this.handleFlagObjectiveEvent(event, player);
      return;
    }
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
    const botAttacks = event.eventType === 'BOT_ATTACK' && Array.isArray(event.payload.attacks)
      ? event.payload.attacks.filter(isUnknownRecord).flatMap((attack) => {
        const attacker = typeof attack.attackerPlayerId === 'string'
          ? this.players.get(attack.attackerPlayerId)
          : undefined;
        const target = typeof attack.targetPlayerId === 'string'
          ? this.players.get(attack.targetPlayerId)
          : undefined;
        return attacker && target ? [{ attacker, target }] : [];
      })
      : [];

    let localImpactFeedbackApplied = false;
    if (targets.length > 0 && isCombatEvent) {
      for (const target of targets) {
        const attacker = botAttacks.find(({ target: attacked }) => attacked === target)?.attacker ?? player;
        const impact = getCombatImpactProfile({
          actionType,
          skillId,
          attackerClass: attacker.data.characterClass,
          targetDowned: target.data.isDowned,
        });
        this.playHitReaction(target, attacker, impact.knockback);
        if (
          !localImpactFeedbackApplied
          && (target.data.playerId === this.cameraPlayerId || attacker.data.playerId === this.cameraPlayerId)
        ) {
          const localPlayer = target.data.playerId === this.cameraPlayerId ? target : attacker;
          this.playHitPause(localPlayer, impact.hitPauseMs);
          this.playCameraImpact(
            impact.cameraShakeIntensity * (target.data.playerId === this.cameraPlayerId ? 1 : 0.65),
            impact.cameraShakeDurationMs
          );
          localImpactFeedbackApplied = true;
        }
        if (skillId === 'HEAVY_STRIKE') {
          this.playDirectionalSlash(
            target.container.x,
            target.container.y - 36,
            Phaser.Math.Angle.Between(player.container.x, player.container.y, target.container.x, target.container.y)
          );
          this.playImpactBurst(target.container.x, target.container.y - 24, 0xfbbf24, impact.burstScale);
        } else if (skillId === 'WHIRLWIND') {
          this.playShockwave(target.container.x, target.container.y - 20, 0xfbbf24);
          this.playImpactBurst(target.container.x, target.container.y - 22, 0xfbbf24, impact.burstScale);
        } else if (skillId === 'MULTI_SHOT') {
          this.playImpactBurst(target.container.x, target.container.y - 24, 0x38bdf8, impact.burstScale);
        } else if (skillId === 'EXPLOSIVE_ARROW') {
          this.playExplosionEffect(target.container.x, target.container.y - 16);
          this.playShockwave(target.container.x, target.container.y - 20, 0xfb923c);
          this.playImpactBurst(target.container.x, target.container.y - 22, 0xfb923c, impact.burstScale);
        } else if (isPounce) {
          this.playImpactBurst(target.container.x, target.container.y - 22, 0xa3e635, impact.burstScale);
        } else if (event.eventType !== 'BOT_ATTACK') {
          this.playSlashEffect(target.container.x, target.container.y - 36, target.facing === 'left');
          this.playImpactBurst(target.container.x, target.container.y - 22, 0xe2e8f0, impact.burstScale);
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
      if (botAttacks.length > 0) {
        for (const { attacker, target: hitTarget } of botAttacks) {
          this.playPlayerAnimation(attacker, 'attack');
          const angle = Phaser.Math.Angle.Between(
            attacker.container.x,
            attacker.container.y,
            hitTarget.container.x,
            hitTarget.container.y
          );
          if (attacker.data.characterClass === 'RANGER') {
            this.playArrowVolley(
              attacker.container.x,
              attacker.container.y - 34,
              hitTarget.container.x,
              hitTarget.container.y - 30,
              0x7dd3fc
            );
          } else if (attacker.data.characterClass === 'TANK') {
            this.playDirectionalSlash(hitTarget.container.x, hitTarget.container.y - 34, angle);
            const impact = getCombatImpactProfile({ actionType, attackerClass: attacker.data.characterClass });
            this.playImpactBurst(hitTarget.container.x, hitTarget.container.y - 22, 0xcbd5e1, impact.burstScale);
          } else if (attacker.data.characterClass === 'ZOMBIE_DEFAULT') {
            this.playDirectionalSlash(hitTarget.container.x, hitTarget.container.y - 34, angle);
            const impact = getCombatImpactProfile({ actionType, attackerClass: attacker.data.characterClass });
            this.playImpactBurst(hitTarget.container.x, hitTarget.container.y - 22, 0xa3e635, impact.burstScale);
          } else {
            this.playDirectionalSlash(hitTarget.container.x, hitTarget.container.y - 34, angle);
            const impact = getCombatImpactProfile({ actionType, attackerClass: attacker.data.characterClass });
            this.playImpactBurst(hitTarget.container.x, hitTarget.container.y - 22, 0xfbbf24, impact.burstScale);
          }
        }
      } else {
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
      }
      if (!target && !skillId && !isPounce) this.spawnFloatingText(player.container.x, player.container.y - 30, 'ATTACK!', '#f87171', 18);
    } else if (/heal|potion/i.test(event.eventType)) {
      this.playHealingEffect(player.container.x, player.container.y);
      this.spawnFloatingText(player.container.x, player.container.y - 30, '+50 HP', '#4ade80', 20);
    } else if (/cure|antidote/i.test(event.eventType)) {
      this.playPoisonEffect(player.container.x, player.container.y);
      this.spawnFloatingText(player.container.x, player.container.y - 30, '-30% INFECTION', '#38bdf8', 18);
    } else if (/repair|fortif/i.test(event.eventType)) {
      const gate = FACTION_BASES[player.data.faction === 'RED' ? 'RED' : 'BLUE'];
      this.playFortifyEffect(gate.gateX, gate.centerY);
      this.spawnFloatingText(gate.gateX, gate.centerY - 42, '+300 STRUCTURE', '#fde68a', 16);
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

  private handleFlagObjectiveEvent(event: FsMatchEvent, player: PlayerObjects): void {
    const flagFaction = event.payload.flagFaction === 'BLUE' || event.payload.flagFaction === 'RED'
      ? event.payload.flagFaction
      : null;
    const scoringFaction = event.payload.scoringFaction === 'BLUE' || event.payload.scoringFaction === 'RED'
      ? event.payload.scoringFaction
      : null;
    const flagPosition = flagFaction ? this.flags.get(flagFaction) : undefined;
    const objectivePosition = scoringFaction ? this.flags.get(scoringFaction) : undefined;
    switch (event.eventType) {
      case 'FLAG_PICKED_UP':
        this.playCastRing(player.container.x, player.container.y - 8, flagFaction ? FACTION_COLORS[flagFaction] : 0xe879f9, 36);
        this.spawnFloatingText(player.container.x, player.container.y - 36, 'FLAG TAKEN', '#f0abfc', 17);
        break;
      case 'FLAG_DROPPED':
        this.playImpactBurst(player.container.x, player.container.y - 10, 0xfb7185);
        this.spawnFloatingText(player.container.x, player.container.y - 36, 'FLAG DROPPED', '#fca5a5', 16);
        break;
      case 'FLAG_RETURNED':
        if (flagPosition) {
          this.playCastRing(
            flagPosition.x,
            flagPosition.y,
            flagFaction ? FACTION_COLORS[flagFaction] : 0x86efac,
            34
          );
        }
        this.spawnFloatingText(player.container.x, player.container.y - 30, 'FLAG RETURNED', '#86efac', 16);
        break;
      case 'FLAG_CAPTURE_STARTED':
      case 'FLAG_CAPTURE_RESUMED':
      case 'FLAG_CAPTURE_CHANNELING':
        if (objectivePosition) {
          this.playCastRing(objectivePosition.x, objectivePosition.y, scoringFaction ? FACTION_COLORS[scoringFaction] : 0xa855f7, 42);
          this.spawnFloatingText(
            objectivePosition.x,
            objectivePosition.y + 66,
            event.eventType === 'FLAG_CAPTURE_RESUMED' ? 'CAPTURE RESUMED' : 'CAPTURING FLAG',
            '#f8fafc',
            15
          );
        }
        break;
      case 'FLAG_CAPTURE_PROGRESS':
        break;
      case 'FLAG_CONTESTED':
        if (objectivePosition) {
          this.playImpactBurst(objectivePosition.x, objectivePosition.y, 0xe879f9);
          this.spawnFloatingText(objectivePosition.x, objectivePosition.y + 66, 'CONTESTED!', '#f0abfc', 17);
        }
        break;
      case 'FLAG_CAPTURE_INTERRUPTED':
        if (objectivePosition) {
          this.spawnFloatingText(objectivePosition.x, objectivePosition.y + 66, 'CAPTURE INTERRUPTED', '#fca5a5', 15);
        }
        break;
      case 'FLAG_CAPTURED':
        if (objectivePosition) {
          this.playShockwave(objectivePosition.x, objectivePosition.y, scoringFaction ? FACTION_COLORS[scoringFaction] : 0xfbbf24);
          this.playImpactBurst(objectivePosition.x, objectivePosition.y - 8, 0xfbbf24);
          this.spawnFloatingText(objectivePosition.x, objectivePosition.y + 66, 'FLAG CAPTURED · +1', '#fde68a', 18);
        }
        break;
      case 'FLAG_INTERACTION_REJECTED': {
        const reason = event.payload.reason;
        const message = reason === 'no_flag_in_range'
          ? 'MOVE CLOSER TO A FLAG'
          : reason === 'own_flag_already_home'
            ? 'YOUR FLAG IS SAFE'
            : reason === 'own_flag_not_at_base'
              ? 'RETURN YOUR FLAG FIRST'
              : reason === 'player_unavailable'
                ? 'CANNOT INTERACT WHILE DOWN'
                : reason === 'faction_cannot_capture_flags'
                  ? 'ZOMBIES CANNOT CARRY FLAGS'
                  : 'FLAG UNAVAILABLE';
        this.spawnFloatingText(player.container.x, player.container.y - 36, message, '#fbbf24', 14);
        break;
      }
      default:
        if (flagPosition) {
          this.spawnFloatingText(flagPosition.x, flagPosition.y + 36, 'FLAG UPDATE', '#f0abfc', 14);
        }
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

  private currentMapVariant: MapVariantId = 'PLAINS_VALLEY';

  private drawWorld(): void {
    const mapDef = getCurrentMapDefinition();
    const palette = MAP_VARIANT_PALETTES[this.currentMapVariant] || MAP_VARIANT_PALETTES.PLAINS_VALLEY;
    this.cameras.main.setBackgroundColor('#0e1b1f');
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setDeadzone(220, 180);
    const terrain = this.add.graphics().setDepth(0);
    terrain.fillStyle(palette.sky, 1);
    terrain.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    terrain.fillStyle(palette.ground, 0.92);
    terrain.fillRoundedRect(22, 24, WORLD_WIDTH - 44, WORLD_HEIGHT - 48, 42);
    terrain.fillStyle(palette.far, 0.68);
    terrain.fillEllipse(264, 484, 470, 650);
    terrain.fillStyle(palette.grave, 0.62);
    terrain.fillEllipse(WORLD_WIDTH - 264, 484, 470, 650);
    terrain.fillStyle(palette.ground, 0.84);
    terrain.fillRoundedRect(456, 48, 688, WORLD_HEIGHT - 96, 42);
    terrain.fillStyle(palette.far, 0.36);
    terrain.fillEllipse(800, 450, 480, 650);

    this.drawBattleRoutes(terrain);
    this.drawTerrainDetails(terrain);
    this.drawCentralArena(terrain);
    this.drawMapLandmarks();
    this.drawFactionScenery(terrain);

    terrain.lineStyle(12, 0x10191d, 0.92);
    terrain.strokeRoundedRect(12, 12, WORLD_WIDTH - 24, WORLD_HEIGHT - 24, 34);
    terrain.lineStyle(2, 0x9aa78b, 0.34);
    terrain.strokeRoundedRect(24, 24, WORLD_WIDTH - 48, WORLD_HEIGHT - 48, 28);
    for (let x = 80; x < WORLD_WIDTH - 40; x += 80) {
      terrain.fillStyle(0xcab77e, 0.65);
      terrain.fillRect(x, 22, 5, 4);
      terrain.fillRect(x, WORLD_HEIGHT - 26, 5, 4);
    }
    this.drawMapLabels();
  }

  private drawBattleRoutes(terrain: Phaser.GameObjects.Graphics): void {
    const routes = [
      { y: 198, height: 56, color: 0x4d5545, inset: 0x69705a },
      { y: 412, height: 82, color: 0x545044, inset: 0x776747 },
      { y: 684, height: 58, color: 0x4b5143, inset: 0x62654d },
    ] as const;

    for (const route of routes) {
      terrain.fillStyle(0x10191c, 0.46);
      terrain.fillRoundedRect(170, route.y + 5, WORLD_WIDTH - 340, route.height, 26);
      terrain.fillStyle(route.color, 0.94);
      terrain.fillRoundedRect(170, route.y, WORLD_WIDTH - 340, route.height, 26);
      terrain.lineStyle(2, 0xb8a77b, 0.26);
      terrain.strokeRoundedRect(178, route.y + 7, WORLD_WIDTH - 356, route.height - 14, 20);
      terrain.fillStyle(route.inset, 0.5);
      terrain.fillRoundedRect(192, route.y + route.height * 0.36, WORLD_WIDTH - 384, route.height * 0.28, 12);
      for (let x = 226; x < WORLD_WIDTH - 220; x += 92) {
        terrain.fillStyle(0xd0c49d, 0.18);
        terrain.fillRect(x, route.y + 8, 24, 3);
        terrain.fillRect(x + 32, route.y + route.height - 11, 18, 3);
      }
    }

    terrain.lineStyle(42, 0x515747, 0.78);
    terrain.lineBetween(248, 226, 318, 452);
    terrain.lineBetween(248, 716, 318, 462);
    terrain.lineBetween(WORLD_WIDTH - 248, 226, WORLD_WIDTH - 318, 452);
    terrain.lineBetween(WORLD_WIDTH - 248, 716, WORLD_WIDTH - 318, 462);
    terrain.lineStyle(2, 0xb8a77b, 0.2);
    terrain.lineBetween(248, 226, 318, 452);
    terrain.lineBetween(248, 716, 318, 462);
    terrain.lineBetween(WORLD_WIDTH - 248, 226, WORLD_WIDTH - 318, 452);
    terrain.lineBetween(WORLD_WIDTH - 248, 716, WORLD_WIDTH - 318, 462);
  }

  private drawCentralArena(terrain: Phaser.GameObjects.Graphics): void {
    terrain.fillStyle(0x111b1b, 0.46);
    terrain.fillCircle(800, 450, 190);
    terrain.fillStyle(0x42483c, 0.98);
    terrain.fillCircle(800, 450, 174);
    terrain.fillStyle(0x30372f, 0.94);
    terrain.fillCircle(800, 450, 154);
    terrain.lineStyle(8, 0x8c7951, 0.94);
    terrain.strokeCircle(800, 450, 180);
    terrain.lineStyle(3, 0xd2bd85, 0.82);
    terrain.strokeCircle(800, 450, 160);
    terrain.lineStyle(2, 0x8d8a70, 0.55);
    terrain.strokeCircle(800, 450, 132);
    terrain.lineStyle(2, 0xb9a777, 0.22);
    terrain.strokeCircle(800, 450, 96);

    for (let i = 0; i < 16; i += 1) {
      const angle = (Math.PI * 2 * i) / 16;
      const radius = i % 2 === 0 ? 168 : 142;
      const x = 800 + Math.cos(angle) * radius;
      const y = 450 + Math.sin(angle) * radius;
      terrain.fillStyle(i % 2 === 0 ? 0xe6cb8b : 0x8c7951, 0.84);
      terrain.fillCircle(x, y, i % 2 === 0 ? 4 : 3);
    }

    terrain.lineStyle(2, 0xcbb882, 0.24);
    terrain.strokeCircle(800, 450, 54);
    terrain.fillStyle(0x25312d, 0.88);
    terrain.fillCircle(800, 450, 42);
    terrain.lineStyle(3, 0xcbb882, 0.72);
    terrain.strokeCircle(800, 450, 34);
    terrain.fillStyle(0xb9a777, 0.75);
    terrain.fillCircle(800, 450, 5);
  }

  private drawTerrainDetails(terrain: Phaser.GameObjects.Graphics): void {
    const mossPatches = [
      [432, 112, 82, 26], [514, 322, 108, 30], [416, 604, 88, 30],
      [1080, 310, 120, 34], [1104, 610, 94, 28], [344, 790, 110, 30],
      [1248, 116, 100, 30], [342, 318, 70, 22], [1258, 624, 74, 26],
    ] as const;
    for (const [x, y, width, height] of mossPatches) {
      terrain.fillStyle(0x72815a, 0.13);
      terrain.fillEllipse(x, y, width, height);
      terrain.fillStyle(0xa0a274, 0.1);
      terrain.fillEllipse(x + width * 0.18, y - 4, width * 0.54, height * 0.55);
    }

    const rubbleMarks = [
      [470, 170], [552, 336], [1046, 336], [1144, 170], [460, 624], [1140, 622],
      [540, 792], [1060, 790], [370, 280], [1240, 286], [418, 738], [1184, 740],
    ] as const;
    for (let index = 0; index < rubbleMarks.length; index += 1) {
      const [x, y] = rubbleMarks[index];
      terrain.fillStyle(index % 3 === 0 ? 0x161f20 : 0x827d67, index % 3 === 0 ? 0.4 : 0.32);
      terrain.fillPoints([
        { x: x - 16, y: y + 5 },
        { x: x - 9, y: y - 7 },
        { x: x + 4, y: y - 11 },
        { x: x + 17, y: y - 2 },
        { x: x + 12, y: y + 7 },
      ], true);
      terrain.lineStyle(1, 0xc2b893, 0.22);
      terrain.lineBetween(x - 7, y - 3, x + 4, y + 3);
    }

    terrain.lineStyle(2, 0x9ba78a, 0.14);
    terrain.strokeEllipse(164, 506, 320, 278);
    terrain.strokeEllipse(WORLD_WIDTH - 164, 506, 320, 278);
  }

  private drawFactionScenery(terrain: Phaser.GameObjects.Graphics): void {
    const crystalClumps = [[368, 162], [414, 730], [520, 286]] as const;
    for (const [x, y] of crystalClumps) {
      terrain.fillStyle(0x14232a, 0.44);
      terrain.fillEllipse(x + 8, y + 18, 58, 18);
      terrain.fillStyle(0x275b67, 0.68);
      terrain.fillPoints([
        { x: x - 14, y: y + 12 },
        { x: x - 7, y: y - 12 },
        { x: x, y: y + 12 },
      ], true);
      terrain.fillStyle(0x42a4b4, 0.64);
      terrain.fillPoints([
        { x: x - 2, y: y + 10 },
        { x: x + 8, y: y - 22 },
        { x: x + 18, y: y + 10 },
      ], true);
      terrain.fillStyle(0xa4e4db, 0.34);
      terrain.lineStyle(2, 0x9edce0, 0.52);
      terrain.lineBetween(x + 8, y - 16, x + 8, y + 4);
    }

    const thornGroves = [[1190, 146], [1240, 750], [1088, 302]] as const;
    for (const [x, y] of thornGroves) {
      terrain.fillStyle(0x211d24, 0.44);
      terrain.fillEllipse(x + 4, y + 16, 54, 18);
      terrain.lineStyle(4, 0x56353e, 0.76);
      terrain.lineBetween(x, y + 10, x + 2, y - 24);
      terrain.lineBetween(x + 2, y - 6, x - 15, y - 20);
      terrain.lineBetween(x + 2, y - 12, x + 18, y - 28);
      terrain.fillStyle(0xd06a70, 0.54);
      terrain.fillCircle(x + 2, y - 14, 3);
    }
  }

  private drawMapLandmarks(): void {
    const graphics = this.add.graphics().setDepth(9);
    const blockedRects = getBlockedZoneRects();
    for (const obstacle of blockedRects) {
      const { x, y, width, height, kind } = obstacle;
      // Skip base walls (those with faction property)
      if (obstacle.faction) continue;
      graphics.fillStyle(0x101719, 0.62);
      graphics.fillRoundedRect(x + 5, y + 7, width, height, 9);
      if (kind === 'wreck') {
        graphics.fillStyle(0x49382b, 0.98);
        graphics.fillRoundedRect(x, y + 6, width, height - 12, 7);
        graphics.lineStyle(5, 0x231f1b, 0.92);
        graphics.strokeCircle(x + 8, y + height / 2, height * 0.34);
        graphics.strokeCircle(x + width - 8, y + height / 2, height * 0.34);
        graphics.lineStyle(3, 0xb28a56, 0.82);
        graphics.lineBetween(x + 12, y + height * 0.34, x + width - 12, y + height * 0.68);
        graphics.lineBetween(x + 15, y + height * 0.68, x + width - 15, y + height * 0.34);
        continue;
      }

      graphics.fillStyle(0x615e50, 0.98);
      graphics.fillRoundedRect(x, y, width, height, 8);
      graphics.lineStyle(2, 0xaaa184, 0.72);
      graphics.strokeRoundedRect(x + 2, y + 2, width - 4, height - 4, 6);
      graphics.lineStyle(2, 0x373a35, 0.72);
      graphics.lineBetween(x + 10, y + height * 0.42, x + width - 10, y + height * 0.42);
      graphics.lineBetween(x + width * 0.5, y + 5, x + width * 0.5, y + height - 5);
      graphics.fillStyle(0xc1b48e, 0.72);
      graphics.fillRect(x + 9, y + 8, 10, 4);
      graphics.fillRect(x + width - 22, y + height - 13, 12, 4);
    }
  }

  private drawMapLabels(): void {
    const labelText = (x: number, y: number, text: string, color: string): void => {
      this.add.text(x, y, text, this.labelStyle(color))
        .setOrigin(0.5)
        .setDepth(12)
        .setShadow(0, 0, '#000000', 2, true, true);
    };

    labelText(800, 116, 'BROKEN AQUEDUCT', '#d9cfad');
    labelText(800, 282, 'NORTH FLANK', '#c4c9a7');
    labelText(800, 321, 'THE CONTESTED CIRCLE', '#fde4a7');
    labelText(800, 813, 'SOUTH FLANK · SIEGE WRECK', '#d6c69d');
    labelText(164, 368, 'DAWN BASTION', '#bfeaff');
    labelText(WORLD_WIDTH - 164, 368, 'BLOODMOON KEEP', '#ffd6df');
  }

  private drawStructures(): void {
    this.drawCastle('BLUE');
    this.drawCastle('RED');
  }

  private drawCastle(faction: 'BLUE' | 'RED'): void {
    const color = FACTION_COLORS[faction];
    const base = FACTION_BASES[faction];
    const centerX = base.centerX;
    const graphics = this.add.graphics().setDepth(9.5);
    const stone = faction === 'BLUE' ? 0x426575 : 0x674653;
    const shadow = faction === 'BLUE' ? 0x1c3440 : 0x39252e;
    const trim = faction === 'BLUE' ? 0x7aa3b2 : 0xa06675;
    const gateAccent = faction === 'BLUE' ? 0x9ad7ea : 0xffb4b4;

    graphics.fillStyle(0x101719, 0.5);
    graphics.fillEllipse(centerX, base.centerY + 36, 250, 54);
    graphics.fillStyle(faction === 'BLUE' ? 0x344c47 : 0x483a3a, 0.96);
    graphics.fillRoundedRect(centerX - 92, 420, 144, 170, 15);
    graphics.lineStyle(2, faction === 'BLUE' ? 0x7da29c : 0xa26b70, 0.48);
    graphics.strokeRoundedRect(centerX - 84, 428, 128, 154, 11);

    for (const wall of getBlockedZoneRects().filter(r => r.faction === faction)) {
      graphics.fillStyle(shadow, 0.96);
      graphics.fillRoundedRect(wall.x + 4, wall.y + 5, wall.width, wall.height, 5);
      graphics.fillStyle(stone, 1);
      graphics.fillRoundedRect(wall.x, wall.y, wall.width, wall.height, 4);
      graphics.lineStyle(2, color, 0.9);
      graphics.strokeRoundedRect(wall.x + 1, wall.y + 1, wall.width - 2, wall.height - 2, 3);
      graphics.fillStyle(trim, 0.95);
      graphics.fillRect(wall.x + 3, wall.y + 3, Math.max(4, wall.width - 6), Math.min(5, wall.height - 4));
      if (wall.width > 40) {
        graphics.lineStyle(1, shadow, 0.7);
        graphics.lineBetween(wall.x + wall.width * 0.34, wall.y + 10, wall.x + wall.width * 0.34, wall.y + wall.height - 5);
        graphics.lineBetween(wall.x + wall.width * 0.68, wall.y + 10, wall.x + wall.width * 0.68, wall.y + wall.height - 5);
      }
    }

    const gateX = base.gateX;
    graphics.fillStyle(0x151b1c, 0.92);
    graphics.fillRoundedRect(gateX - 15, base.centerY - 28, 30, 58, 8);
    graphics.lineStyle(3, gateAccent, 0.84);
    graphics.strokeRoundedRect(gateX - 15, base.centerY - 28, 30, 58, 8);
    graphics.lineStyle(3, 0xdbc99d, 0.82);
    graphics.lineBetween(gateX - 7, base.centerY - 22, gateX - 7, base.centerY + 22);
    graphics.lineBetween(gateX + 7, base.centerY - 22, gateX + 7, base.centerY + 22);

    graphics.fillStyle(0x192326, 0.7);
    graphics.fillEllipse(base.flagX, base.flagY + 4, 72, 30);
    graphics.fillStyle(0x8e7950, 0.74);
    graphics.fillCircle(base.flagX, base.flagY, 20);
    graphics.lineStyle(2, faction === 'BLUE' ? 0x7dd3fc : 0xfda4af, 0.88);
    graphics.strokeCircle(base.flagX, base.flagY, 25);

    const bannerX = faction === 'BLUE' ? centerX + 64 : centerX - 64;
    graphics.lineStyle(4, 0xd6c49c, 0.94);
    graphics.lineBetween(bannerX, 390, bannerX, 446);
    graphics.fillStyle(color, 1);
    graphics.fillPoints([
      { x: bannerX, y: 394 },
      { x: bannerX + (faction === 'BLUE' ? 30 : -30), y: 400 },
      { x: bannerX + (faction === 'BLUE' ? 21 : -21), y: 415 },
      { x: bannerX + (faction === 'BLUE' ? 30 : -30), y: 429 },
      { x: bannerX, y: 434 },
    ], true);
    graphics.fillStyle(gateAccent, 0.92);
    graphics.fillCircle(bannerX, 415, 4);

    graphics.fillStyle(faction === 'BLUE' ? 0xbdeaff : 0xfec5c5, 0.92);
    graphics.fillCircle(centerX, 440, 7);
    graphics.lineStyle(2, gateAccent, 0.82);
    graphics.strokeCircle(centerX, 440, 13);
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

      const captureGraphics = this.add.graphics().setDepth(18);
      const captureLabel = this.add.text(0, 0, '', {
        color: '#f8fafc',
        backgroundColor: '#111827',
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        padding: { x: 6, y: 3 },
        align: 'center',
      }).setOrigin(0.5).setDepth(31).setVisible(false);
      this.flagCaptureIndicators.set(faction, { graphics: captureGraphics, label: captureLabel });

      const statusLabel = this.add.text(0, 0, '', {
        color: '#f8fafc',
        backgroundColor: '#111827',
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        padding: { x: 5, y: 2 },
        align: 'center',
      }).setOrigin(0.5).setDepth(31).setVisible(false);
      this.flagStatusLabels.set(faction, statusLabel);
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
      objects.hitPauseTimer?.remove(false);
      this.tweens.killTweensOf(objects.sprite);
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

  private updateNameplateLayout(): void {
    const localPlayer = this.players.get(this.cameraPlayerId ?? '');
    const candidates = [...this.players.values()]
      .filter((objects) => {
        const isLocal = objects.data.playerId === this.cameraPlayerId;
        const isSelected = objects.data.playerId === this.selectedTargetPlayerId;
        const distance = localPlayer
          ? Phaser.Math.Distance.Between(
            localPlayer.container.x,
            localPlayer.container.y,
            objects.container.x,
            objects.container.y
          )
          : 0;
        const isNear = distance <= NAMEPLATE_MAX_DISTANCE;
        objects.label.setVisible(isLocal || isSelected || isNear);
        objects.healthBar.setVisible(isLocal || isSelected || isNear);
        return isLocal || isSelected || isNear;
      })
      .map((objects) => {
        const isLocal = objects.data.playerId === this.cameraPlayerId;
        const isSelected = objects.data.playerId === this.selectedTargetPlayerId;
        const distance = localPlayer
          ? Phaser.Math.Distance.Between(
            localPlayer.container.x,
            localPlayer.container.y,
            objects.container.x,
            objects.container.y
          )
          : 0;
        const isDowned = objects.isDowned;
        const identity = isLocal
          ? `YOU · ${objects.data.playerId}`
          : isSelected
            ? `TARGET · ${objects.data.playerId}`
            : objects.data.playerId;
        const labelText = isDowned ? `${identity} · DOWN` : identity;
        const backgroundColor = isLocal ? '#075985' : isSelected ? '#7f1d1d' : '#111827';
        const presentation = `${labelText}|${backgroundColor}`;
        if (objects.labelPresentation !== presentation) {
          objects.label
            .setText(labelText)
            .setColor(isDowned ? '#fde68a' : '#f8fafc')
            .setBackgroundColor(backgroundColor);
          objects.labelPresentation = presentation;
        }
        return {
          playerId: objects.data.playerId,
          x: objects.container.x,
          y: objects.container.y,
          width: objects.label.width,
          height: objects.label.height,
          priority: isLocal ? 0 : isSelected ? 1 : 2,
          distance,
          horizontalOffset: isSelected ? SELECTED_NAMEPLATE_HORIZONTAL_OFFSET : 0,
          label: objects.label,
        };
      });

    const offsets = calculateNameplateOffsets(candidates);
    for (const candidate of candidates) {
      candidate.label.setPosition(
        candidate.horizontalOffset ?? 0,
        -88 - (offsets.get(candidate.playerId) ?? 0)
      );
    }
  }

  private createPlayer(player: FsPlayerSnapshot): PlayerObjects {
    const spriteClass = getSpriteClass(player);
    const sprite = this.createPlayerSprite(spriteClass);
    const ring = this.add.graphics();
    this.drawPlayerRing(
      ring,
      this.playerRingColors.get(player.playerId) ?? FACTION_COLORS[player.faction],
      spriteClass
    );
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
      baseSpriteScale: sprite.scale,
      animation: '',
      facing: player.facing,
      aimAngle: player.aimAngle ?? (player.facing === 'left' ? Math.PI : 0),
      attackUntil: 0,
      hitOffsetX: 0,
      hitOffsetY: 0,
      lastHitAt: Number.NEGATIVE_INFINITY,
      isDowned: false,
      labelPresentation: '',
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
      objects.flashTimer?.remove(false);
      objects.flashTimer = undefined;
      objects.hitPauseTimer?.remove(false);
      this.tweens.killTweensOf(objects.sprite);
      objects.sprite.destroy();
      objects.sprite = this.createPlayerSprite(spriteClass);
      objects.baseSpriteScale = objects.sprite.scale;
      objects.container.addAt(objects.sprite, 1);
      objects.spriteClass = spriteClass;
      objects.animation = '';
    }
    this.drawPlayerRing(
      objects.ring,
      isDowned
        ? 0x94a3b8
        : this.playerRingColors.get(player.playerId) ?? FACTION_COLORS[player.faction],
      spriteClass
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
    this.drawHealthBar(objects);

    if (isDowned) {
      if (justDowned) {
        this.spawnFloatingText(objects.targetX, objects.targetY - 30, 'DOWN', '#facc15', 20);
        objects.flashTimer?.remove(false);
        objects.flashTimer = undefined;
        objects.hitPauseTimer?.remove(false);
        objects.hitPauseTimer = undefined;
        this.tweens.killTweensOf(objects.sprite);
        objects.sprite.anims.stop();
        objects.sprite.setFrame(0).setTint(0x9ca3af);
        this.playImpactBurst(objects.targetX, objects.targetY - 8, 0x94a3b8, 0.9);
        if (this.prefersReducedMotion()) {
          objects.sprite
            .setScale(objects.baseSpriteScale, objects.baseSpriteScale * 0.86)
            .setRotation(player.facing === 'left' ? -0.3 : 0.3)
            .setAlpha(0.82);
        } else {
          this.tweens.add({
            targets: objects.sprite,
            scaleX: objects.baseSpriteScale * 1.12,
            scaleY: objects.baseSpriteScale * 0.72,
            rotation: player.facing === 'left' ? -Math.PI / 3 : Math.PI / 3,
            alpha: 0.8,
            duration: 145,
            ease: 'Sine.easeOut',
          });
        }
      }
      objects.animation = '';
    } else {
      if (recovered) {
        objects.flashTimer?.remove(false);
        objects.flashTimer = undefined;
        objects.hitPauseTimer?.remove(false);
        objects.hitPauseTimer = undefined;
        this.tweens.killTweensOf(objects.sprite);
        objects.sprite
          .clearTint()
          .setScale(
            this.prefersReducedMotion() ? objects.baseSpriteScale : objects.baseSpriteScale * 0.82,
            this.prefersReducedMotion() ? objects.baseSpriteScale : objects.baseSpriteScale * 1.1
          )
          .setAlpha(0.84);
        if (this.prefersReducedMotion()) {
          objects.sprite.setRotation(0).setAlpha(1);
        } else {
          this.tweens.add({
            targets: objects.sprite,
            scaleX: objects.baseSpriteScale,
            scaleY: objects.baseSpriteScale,
            rotation: 0,
            alpha: 1,
            duration: 190,
            ease: 'Sine.easeOut',
          });
          this.playCastRing(objects.targetX, objects.targetY - 7, 0x86efac, 28);
        }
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
    const isPriorityPlayer = objects.data.playerId === this.cameraPlayerId
      || objects.data.playerId === this.selectedTargetPlayerId;
    const width = isPriorityPlayer ? 58 : 46;
    const top = -76;
    objects.healthBar.clear();
    objects.healthBar.fillStyle(0x111827, 0.92);
    objects.healthBar.fillRoundedRect(-width / 2, top, width, 8, 3);
    const healthColor = ratio > 0.55 ? 0x4ade80 : ratio > 0.25 ? 0xfacc15 : 0xfb7185;
    objects.healthBar.fillStyle(healthColor, 1);
    objects.healthBar.fillRoundedRect(-width / 2 + 1, top + 1, (width - 2) * ratio, 6, 2);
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
    const scale = (PLAYER_SPRITE_TARGET_HEIGHT / layout.visibleHeight) * PLAYER_ROLE_SCALE[spriteClass];
    return sprite.setScale(scale);
  }

  private drawPlayerRing(
    ring: Phaser.GameObjects.Graphics,
    color: number,
    spriteClass: SpriteClass
  ): void {
    ring.clear();
    if (spriteClass === 'tank') {
      ring.lineStyle(5, color, 0.95);
      ring.strokePoints([
        { x: -27, y: -7 }, { x: -22, y: -15 }, { x: 0, y: -20 },
        { x: 22, y: -15 }, { x: 27, y: -7 },
      ], false);
      ring.lineStyle(3, 0xf8fafc, 0.72);
      ring.strokePoints([
        { x: -17, y: -7 }, { x: -13, y: -12 }, { x: 0, y: -16 },
        { x: 13, y: -12 }, { x: 17, y: -7 },
      ], false);
      return;
    }
    ring.lineStyle(spriteClass === 'zombie' ? 5 : 4, color, 0.92);
    ring.strokeEllipse(0, -5, spriteClass === 'zombie' ? 74 : 68, 22);
    if (spriteClass === 'ranger') {
      ring.lineStyle(3, 0xf8fafc, 0.78);
      ring.lineBetween(-34, -5, -25, -10);
      ring.lineBetween(-34, -5, -25, 0);
      ring.lineBetween(34, -5, 25, -10);
      ring.lineBetween(34, -5, 25, 0);
      return;
    }
    ring.lineStyle(2, 0xf8fafc, 0.72);
    ring.strokeEllipse(0, -5, 50, 16);
    if (spriteClass === 'zombie') {
      ring.lineStyle(2, 0xa3e635, 0.9);
      ring.lineBetween(-30, -13, -35, -18);
      ring.lineBetween(30, -13, 35, -18);
      ring.lineBetween(-30, 3, -35, 8);
      ring.lineBetween(30, 3, 35, 8);
    }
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
    target.hitOffsetX = this.prefersReducedMotion() ? 0 : Math.cos(direction) * force;
    target.hitOffsetY = this.prefersReducedMotion() ? 0 : Math.sin(direction) * (force * 0.56);
    this.tweens.killTweensOf(target.sprite);
    if (this.prefersReducedMotion()) {
      target.sprite.setScale(target.baseSpriteScale);
    } else {
      target.sprite.setScale(target.baseSpriteScale * 1.12, target.baseSpriteScale * 0.88);
      this.tweens.add({
        targets: target.sprite,
        scaleX: target.baseSpriteScale,
        scaleY: target.baseSpriteScale,
        duration: 110,
        ease: 'Sine.easeOut',
      });
    }
    target.flashTimer?.remove(false);
    target.sprite.setTintFill(0xffffff);
    target.flashTimer = this.time.delayedCall(95, () => {
      target.flashTimer = undefined;
      if (target.sprite.active && !target.isDowned) target.sprite.clearTint();
    });
  }

  private playHitPause(player: PlayerObjects, durationMs: number): void {
    if (durationMs <= 0 || this.prefersReducedMotion()) return;
    player.hitPauseTimer?.remove(false);
    player.sprite.anims.pause();
    player.hitPauseTimer = this.time.delayedCall(durationMs, () => {
      player.hitPauseTimer = undefined;
      if (player.sprite.active && !player.isDowned) player.sprite.anims.resume();
    });
  }

  private playCameraImpact(intensity: number, durationMs: number): void {
    if (intensity <= 0 || this.prefersReducedMotion()) return;
    this.cameras.main.shake(durationMs, intensity);
  }

  private prefersReducedMotion(): boolean {
    return typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
        const x = FACTION_BASES[structure.ownerFaction].gateX;
        const healthBar = this.add.graphics().setDepth(26);
        const label = this.add.text(x, FACTION_BASES[structure.ownerFaction].centerY, '', {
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
      const base = FACTION_BASES[structure.ownerFaction];
      const x = base.gateX;
      const ratio = healthRatio(structure.currentHp, structure.maxHp);
      objects.label.setPosition(x, base.centerY - 5).setText(
        `${structure.structureType}${structure.isBreached ? ' · BREACHED' : ''}`
      );
      objects.healthBar.clear();
      objects.healthBar.fillStyle(0x111827, 0.92);
      objects.healthBar.fillRoundedRect(x - 44, base.centerY + 13, 88, 8, 3);
      objects.healthBar.fillStyle(structure.isBreached ? 0xfb7185 : FACTION_COLORS[structure.ownerFaction], 1);
      objects.healthBar.fillRoundedRect(x - 43, base.centerY + 14, 86 * ratio, 6, 2);
    }
  }

  private updateFlags(
    snapshot: FsStateSnapshot,
    objectiveCapture?: BotPracticeSnapshot['objectiveCapture'] | null
  ): void {
    for (const faction of ['BLUE', 'RED'] as const) {
      const flagSnapshot = faction === 'BLUE' ? snapshot.flags.blue : snapshot.flags.red;
      this.flags.get(faction)?.setPosition(flagSnapshot.x, flagSnapshot.y);
      const statusLabel = this.flagStatusLabels.get(faction);
      if (flagSnapshot.state === 'CARRIED' && flagSnapshot.carrierPlayerId) {
        statusLabel?.setPosition(flagSnapshot.x, flagSnapshot.y + 20)
          .setText(`CARRIED · ${flagSnapshot.carrierPlayerId}`)
          .setColor('#fde68a')
          .setVisible(true);
      } else if (flagSnapshot.state === 'DROPPED') {
        statusLabel?.setPosition(flagSnapshot.x, flagSnapshot.y + 20)
          .setText('DROPPED · RETURN')
          .setColor('#fca5a5')
          .setVisible(true);
      } else {
        statusLabel?.setVisible(false);
      }

      const indicator = this.flagCaptureIndicators.get(faction);
      const capture = objectiveCapture?.[faction];
      if (!indicator || !capture?.isCapturing) {
        indicator?.graphics.clear();
        indicator?.label.setVisible(false);
        continue;
      }

      const color = capture.isContested ? 0xe879f9 : FACTION_COLORS[faction];
      const progress = Phaser.Math.Clamp(
        capture.captureProgressMs / BOT_PRACTICE_FLAG_CAPTURE_DURATION_MS,
        0,
        1
      );
      const centerX = flagSnapshot.baseX;
      const centerY = flagSnapshot.baseY;
      indicator.graphics.clear();
      indicator.graphics.lineStyle(3, color, 0.58);
      indicator.graphics.strokeCircle(centerX, centerY, BOT_PRACTICE_FLAG_CAPTURE_RADIUS);
      indicator.graphics.lineStyle(capture.isContested ? 8 : 7, color, 1);
      const segmentCount = Math.ceil(progress * 48);
      for (let segment = 0; segment < segmentCount; segment += 1) {
        const startAngle = -Math.PI / 2 + (Math.PI * 2 * segment) / 48;
        const endAngle = -Math.PI / 2 + (Math.PI * 2 * (segment + 1)) / 48;
        indicator.graphics.lineBetween(
          centerX + Math.cos(startAngle) * (BOT_PRACTICE_FLAG_CAPTURE_RADIUS - 10),
          centerY + Math.sin(startAngle) * (BOT_PRACTICE_FLAG_CAPTURE_RADIUS - 10),
          centerX + Math.cos(endAngle) * (BOT_PRACTICE_FLAG_CAPTURE_RADIUS - 10),
          centerY + Math.sin(endAngle) * (BOT_PRACTICE_FLAG_CAPTURE_RADIUS - 10)
        );
      }
      const percent = Math.round(progress * 100);
      indicator.label.setPosition(centerX, centerY + 40)
        .setText(capture.isContested
          ? `CONTESTED · ${percent}%`
          : `CAPTURING · ${percent}%`)
        .setColor(capture.isContested ? '#f0abfc' : '#f8fafc')
        .setVisible(true);
    }
  }

  private updateCameraViewport(deltaMs = 0): void {
    const camera = this.cameras.main;
    const player = this.cameraPlayerId ? this.players.get(this.cameraPlayerId) : null;
    if (!player) return;

    const viewportWidth = camera.width / Math.max(camera.zoom, 0.0001);
    const viewportHeight = camera.height / Math.max(camera.zoom, 0.0001);
    const centerX = player.container.x - viewportWidth / 2;
    const centerY = player.container.y - viewportHeight / 2;
    const clamped = clampCameraScroll(centerX, centerY, viewportWidth, viewportHeight);
    const alpha = deltaMs === 0 ? 1 : getCameraFollowAlpha(deltaMs);
    camera.setScroll(
      Phaser.Math.Linear(camera.scrollX, clamped.x, alpha),
      Phaser.Math.Linear(camera.scrollY, clamped.y, alpha)
    );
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
      const shouldSnap = this.followedPlayerId !== this.cameraPlayerId;
      this.followedPlayerId = this.cameraPlayerId;
      this.updateCameraViewport(shouldSnap ? 0 : 16);
    } else {
      this.cameras.main.stopFollow();
      this.followedPlayerId = null;
    }
  }

  private playSlashEffect(x: number, y: number, flip: boolean): void {
    if (!this.anims.exists('vfx-sword-slash')) return;
    if (this.prefersReducedMotion()) return;
    const effect = this.add.sprite(x, y, 'vfx-sword-slash')
      .setDepth(40)
      .setScale(1.6)
      .setFlipX(flip);
    effect.play('vfx-sword-slash');
    effect.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => effect.destroy());
  }

  private playDirectionalSlash(x: number, y: number, angle: number): void {
    if (!this.anims.exists('vfx-sword-slash')) return;
    if (this.prefersReducedMotion()) return;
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
    if (this.prefersReducedMotion()) {
      this.time.delayedCall(150, () => effect.destroy());
      return;
    }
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
    if (this.prefersReducedMotion()) return;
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
        duration: Phaser.Math.Clamp(distance * 0.28, 90, 160),
        delay: index * 24,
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
    if (this.prefersReducedMotion()) {
      this.time.delayedCall(150, () => trail.destroy());
      return;
    }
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
    if (this.prefersReducedMotion()) {
      this.time.delayedCall(150, () => beams.destroy());
      return;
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
      .setScale(this.prefersReducedMotion() ? 1 : 0.2);
    if (this.prefersReducedMotion()) {
      this.time.delayedCall(150, () => pulse.destroy());
      return;
    }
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
    if (this.prefersReducedMotion()) {
      this.time.delayedCall(150, () => marker.destroy());
      return;
    }
    this.tweens.add({
      targets: marker,
      scale: 1.4,
      alpha: 0,
      duration: 650,
      ease: 'Sine.easeOut',
      onComplete: () => marker.destroy(),
    });
  }

  private playImpactBurst(x: number, y: number, color: number, scale = 1): void {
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
    burst.setScale(scale);
    if (this.prefersReducedMotion()) {
      this.time.delayedCall(150, () => burst.destroy());
      return;
    }
    this.tweens.add({
      targets: burst,
      scaleX: scale * 1.65,
      scaleY: scale * 1.65,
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
    if (this.prefersReducedMotion()) {
      effect.anims.stop();
      this.time.delayedCall(150, () => effect.destroy());
      return;
    }
    effect.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => effect.destroy());
  }

  public playPoisonEffect(x: number, y: number): void {
    if (!this.anims.exists('vfx-poison-cloud')) return;
    const effect = this.add.sprite(x, y - 30, 'vfx-poison-cloud')
      .setDepth(42)
      .setScale(1.4);
    effect.play('vfx-poison-cloud');
    if (this.prefersReducedMotion()) {
      effect.anims.stop();
      this.time.delayedCall(150, () => effect.destroy());
      return;
    }
    effect.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => effect.destroy());
  }

  public playExplosionEffect(x: number, y: number): void {
    if (!this.anims.exists('vfx-small-explosion')) return;
    const effect = this.add.sprite(x, y - 25, 'vfx-small-explosion')
      .setDepth(45)
      .setScale(1.5);
    effect.play('vfx-small-explosion');
    if (this.prefersReducedMotion()) {
      effect.anims.stop();
      this.time.delayedCall(150, () => effect.destroy());
      return;
    }
    effect.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => effect.destroy());
  }

  private playShockwave(x: number, y: number, color: number): void {
    const effect = this.add.circle(x, y, 34, color, 0.12)
      .setStrokeStyle(4, color, 0.95)
      .setDepth(44);
    if (this.prefersReducedMotion()) {
      this.time.delayedCall(150, () => effect.destroy());
      return;
    }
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
    if (this.prefersReducedMotion()) {
      this.time.delayedCall(150, () => effect.destroy());
      return;
    }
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

    if (this.prefersReducedMotion()) {
      this.time.delayedCall(450, () => textObject.destroy());
      return;
    }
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

      if (
        distBlue < BOT_PRACTICE_FLAG_INTERACTION_RADIUS
        || distRed < BOT_PRACTICE_FLAG_INTERACTION_RADIUS
      ) {
        this.spawnFloatingText(localPlayer.container.x, localPlayer.container.y, 'INTERACT FLAG!', '#a855f7', 18);
        this.onSendAction?.({ actionType: 'INTERACT_FLAG' });
      } else {
        const nearBlueGate = Math.abs(localPlayer.container.x - FACTION_BASES.BLUE.gateX) < 160;
        const nearRedGate = Math.abs(localPlayer.container.x - FACTION_BASES.RED.gateX) < 160;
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
    const bases = getFactionBases();
    const blockedRects = getBlockedZoneRects();
    graphics.clear();
    graphics.fillStyle(0x07111c, 0.9);
    graphics.fillRoundedRect(left, top, MINIMAP_WIDTH, MINIMAP_HEIGHT, 8);
    graphics.lineStyle(1.5, 0x94a3b8, 0.72);
    graphics.strokeRoundedRect(left, top, MINIMAP_WIDTH, MINIMAP_HEIGHT, 8);
    graphics.fillStyle(0x263a32, 0.98);
    graphics.fillRect(mapLeft, mapTop, mapWidth, mapHeight);
    graphics.fillStyle(0x294455, 0.88);
    graphics.fillRect(mapLeft, mapTop, mapWidth * 0.22, mapHeight);
    graphics.fillStyle(0x472d3a, 0.88);
    graphics.fillRect(mapLeft + mapWidth * 0.78, mapTop, mapWidth * 0.22, mapHeight);
    graphics.fillStyle(0x64705a, 0.92);
    for (const routeY of [0.23, 0.5, 0.78]) {
      graphics.fillRoundedRect(
        mapLeft + mapWidth * 0.1,
        mapTop + mapHeight * routeY - 2,
        mapWidth * 0.8,
        4,
        2
      );
    }
    graphics.fillStyle(0x31372f, 0.96);
    graphics.fillCircle(mapLeft + mapWidth / 2, mapTop + mapHeight / 2, Math.min(mapWidth, mapHeight) * 0.16);
    graphics.lineStyle(1, 0xd2bd85, 0.84);
    graphics.strokeCircle(mapLeft + mapWidth / 2, mapTop + mapHeight / 2, Math.min(mapWidth, mapHeight) * 0.16);
    for (const obstacle of blockedRects) {
      graphics.fillStyle(obstacle.kind === 'wall' ? 0x8c9aa0 : 0xaaa184, 0.9);
      graphics.fillRect(
        mapLeft + obstacle.x * scaleX,
        mapTop + obstacle.y * scaleY,
        Math.max(1, obstacle.width * scaleX),
        Math.max(1, obstacle.height * scaleY)
      );
    }
    graphics.fillStyle(0x38bdf8, 1);
    graphics.fillRect(mapLeft + bases.BLUE.flagX * scaleX - 2, mapTop + bases.BLUE.flagY * scaleY - 3, 5, 6);
    graphics.fillStyle(0xfb7185, 1);
    graphics.fillRect(mapLeft + bases.RED.flagX * scaleX - 2, mapTop + bases.RED.flagY * scaleY - 3, 5, 6);

    // Draw control points for Control mode
    const controlPoints = getControlPoints();
    for (const cp of controlPoints) {
      graphics.fillStyle(0xfbbf24, 0.6);
      graphics.fillCircle(mapLeft + cp.x * scaleX, mapTop + cp.y * scaleY, cp.radius * Math.min(scaleX, scaleY));
      graphics.lineStyle(1, 0xfbbf24, 1);
      graphics.strokeCircle(mapLeft + cp.x * scaleX, mapTop + cp.y * scaleY, cp.radius * Math.min(scaleX, scaleY));
    }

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
      } else if (playerId === this.selectedTargetPlayerId) {
        graphics.lineStyle(2, 0xffffff, 1);
        graphics.strokeCircle(x, y, 7);
        graphics.fillStyle(0xef4444, 1);
        graphics.fillTriangle(x, y - 10, x - 3, y - 6, x + 3, y - 6);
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
        const radius = 32 + Math.sin(this.time.now * 0.008) * 3;
        this.targetReticleGraphics.lineStyle(2, 0xffffff, 0.95);
        this.targetReticleGraphics.strokeCircle(x, y, radius + 4);
        this.targetReticleGraphics.lineStyle(3, 0xef4444, 1);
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
