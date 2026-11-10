import Phaser from 'phaser';

import {
  bossSpriteSheets,
  castleStructureAssets,
  deadForestLayers,
  hudIcons,
  monsterSpriteSheets,
  pixelFxEffectNames,
  pixelFxEffects,
  rangerSpriteSheets,
  tankSpriteSheets,
  trapAssets,
  undeadSpriteSheets,
  warriorSpriteSheets,
  type CharacterAnimation,
  type CharacterClass,
} from './art-prototype-assets';
import { artPreviewEventBus, type ArtPreviewEvent } from './art-prototype-event-bus';

const SCENE_WIDTH = 768;
const SCENE_HEIGHT = 432;

const effectPositions = {
  'sword-slash': { x: 380, y: 310, scale: 0.65 },
  'poison-cloud': { x: 520, y: 320, scale: 0.48 },
  'healing-ring': { x: 230, y: 310, scale: 0.6 },
  'small-explosion': { x: 450, y: 330, scale: 0.35 },
} as const;

export class ArtPrototypeScene extends Phaser.Scene {
  private activeHeroClass: CharacterClass = 'warrior';
  private currentAnimation: CharacterAnimation = 'idle';

  private heroSprite?: Phaser.GameObjects.Sprite;
  private tankNpc?: Phaser.GameObjects.Sprite;
  private rangerNpc?: Phaser.GameObjects.Sprite;
  private zombieNpc?: Phaser.GameObjects.Sprite;
  private skeletonNpc?: Phaser.GameObjects.Sprite;
  private slimeNpc?: Phaser.GameObjects.Sprite;
  private eyeballNpc?: Phaser.GameObjects.Sprite;
  private bossNpc?: Phaser.GameObjects.Sprite;
  private spikeTrap?: Phaser.GameObjects.Sprite;
  private activeEffect?: Phaser.GameObjects.Sprite;

  private heroLabel?: Phaser.GameObjects.Text;
  private assetLoadFailed = false;

  constructor() {
    super({ key: 'FactionSurvivalArtPrototype' });
  }

  preload(): void {
    // 1. Warrior
    this.load.spritesheet('warrior-idle', warriorSpriteSheets.idle.url, {
      frameWidth: warriorSpriteSheets.idle.frameWidth,
      frameHeight: warriorSpriteSheets.idle.frameHeight,
    });
    this.load.spritesheet('warrior-run', warriorSpriteSheets.run.url, {
      frameWidth: warriorSpriteSheets.run.frameWidth,
      frameHeight: warriorSpriteSheets.run.frameHeight,
    });
    this.load.spritesheet('warrior-attack', warriorSpriteSheets.attack.url, {
      frameWidth: warriorSpriteSheets.attack.frameWidth,
      frameHeight: warriorSpriteSheets.attack.frameHeight,
    });

    // 2. Tank (Knight)
    this.load.spritesheet('tank-idle', tankSpriteSheets.idle.url, {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('tank-run', tankSpriteSheets.run.url, {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('tank-attack', tankSpriteSheets.attack.url, {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('tank-shield', tankSpriteSheets.shield.url, {
      frameWidth: 32,
      frameHeight: 32,
    });

    // 3. Ranger (Rogue)
    this.load.spritesheet('ranger-idle', rangerSpriteSheets.idle.url, {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('ranger-run', rangerSpriteSheets.run.url, {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('ranger-attack', rangerSpriteSheets.attack.url, {
      frameWidth: 32,
      frameHeight: 32,
    });

    // 4. Boss (Minotaur)
    this.load.spritesheet('boss-idle', bossSpriteSheets.idle.url, {
      frameWidth: 48,
      frameHeight: 48,
    });
    this.load.spritesheet('boss-run', bossSpriteSheets.run.url, {
      frameWidth: 48,
      frameHeight: 48,
    });
    this.load.spritesheet('boss-attack', bossSpriteSheets.attack.url, {
      frameWidth: 48,
      frameHeight: 48,
    });

    // 5. Undead (Zombie & Skeleton)
    this.load.spritesheet('zombie-walk', undeadSpriteSheets.zombieWalk.url, {
      frameWidth: 32,
      frameHeight: 64,
    });
    this.load.spritesheet('skeleton-walk', undeadSpriteSheets.skeletonWalk.url, {
      frameWidth: 32,
      frameHeight: 64,
    });

    // 6. Monsters (Slime & Eyeball)
    this.load.spritesheet('slime-walk', monsterSpriteSheets.slime.url, {
      frameWidth: 22,
      frameHeight: 32,
    });
    this.load.spritesheet('eyeball-float', monsterSpriteSheets.eyeballFloat.url, {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('eyeball-attack', monsterSpriteSheets.eyeballAttack.url, {
      frameWidth: 32,
      frameHeight: 32,
    });

    // 7. Traps
    this.load.spritesheet('spike-trap-strip', trapAssets.strip.url, {
      frameWidth: 48,
      frameHeight: 64,
    });
    this.load.image('spike-trap-armed', trapAssets.armed.url);
    this.load.image('spike-trap-sprung', trapAssets.sprung.url);

    // 8. Castle structures
    this.load.image('castle-gate', castleStructureAssets.gate.url);
    this.load.image('stone-wall', castleStructureAssets.wall.url);
    this.load.image('castle-banner', castleStructureAssets.banner.url);

    // 9. Icons
    this.load.image('icon-gold', hudIcons.gold.url);
    this.load.image('icon-material', hudIcons.material.url);
    this.load.image('icon-cure', hudIcons.cureSupplies.url);
    this.load.image('icon-biomass', hudIcons.biomass.url);
    this.load.image('icon-potion', hudIcons.potion.url);
    this.load.image('icon-antidote', hudIcons.antidote.url);
    this.load.image('icon-bomb', hudIcons.bomb.url);
    this.load.image('icon-trap-kit', hudIcons.trapKit.url);

    // Background layers
    for (const layer of deadForestLayers) {
      this.load.image(layer.key, layer.url);
    }

    // VFX
    for (const effectName of pixelFxEffectNames) {
      const effect = pixelFxEffects[effectName];
      this.load.spritesheet(`vfx-${effectName}`, effect.url, {
        frameWidth: effect.frameWidth,
        frameHeight: effect.frameHeight,
      });
    }

    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      this.assetLoadFailed = true;
    });
  }

  create(): void {
    if (this.assetLoadFailed) {
      artPreviewEventBus.publish({ type: 'status', status: 'error' });
      return;
    }

    this.cameras.main.setBackgroundColor('#151813');

    // 1. Render parallax forest background
    deadForestLayers.forEach((layer, index) => {
      this.add
        .image(SCENE_WIDTH / 2, SCENE_HEIGHT / 2, layer.key)
        .setDisplaySize(SCENE_WIDTH, SCENE_HEIGHT)
        .setDepth(index);
    });

    // 2. Build world environment & castles
    this.drawCastleStructures();
    this.drawWorldTerrain();
    this.drawHudStudy();
    this.drawBiomeLegend();

    // 3. Register all animations
    this.registerAnimations();

    // 4. Place interactive & world sprites
    this.spawnWorldEntities();

    // 5. Connect event bus
    const unsubscribe = artPreviewEventBus.subscribe((event) => this.handlePreviewEvent(event));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);
    artPreviewEventBus.publish({ type: 'status', status: 'ready' });
  }

  private registerAnimations(): void {
    // Warrior
    for (const animation of ['idle', 'run', 'attack'] as const) {
      const sheet = warriorSpriteSheets[animation];
      this.anims.create({
        key: `warrior-${animation}`,
        frames: this.anims.generateFrameNumbers(`warrior-${animation}`, {
          start: 0,
          end: sheet.frameCount - 1,
        }),
        frameRate: animation === 'attack' ? 10 : 8,
        repeat: animation === 'attack' ? 0 : -1,
      });
    }

    // Tank (Knight)
    this.anims.create({
      key: 'tank-idle',
      frames: this.anims.generateFrameNumbers('tank-idle', { start: 0, end: 0 }),
      frameRate: 1,
      repeat: -1,
    });
    this.anims.create({
      key: 'tank-run',
      frames: this.anims.generateFrameNumbers('tank-run', { start: 0, end: 4 }),
      frameRate: 8,
      repeat: -1,
    });
    this.anims.create({
      key: 'tank-attack',
      frames: this.anims.generateFrameNumbers('tank-attack', { start: 0, end: 4 }),
      frameRate: 10,
      repeat: 0,
    });
    this.anims.create({
      key: 'tank-shield',
      frames: this.anims.generateFrameNumbers('tank-shield', { start: 0, end: 4 }),
      frameRate: 8,
      repeat: 0,
    });

    // Ranger (Rogue)
    this.anims.create({
      key: 'ranger-idle',
      frames: this.anims.generateFrameNumbers('ranger-idle', { start: 0, end: 9 }),
      frameRate: 8,
      repeat: -1,
    });
    this.anims.create({
      key: 'ranger-run',
      frames: this.anims.generateFrameNumbers('ranger-run', { start: 0, end: 9 }),
      frameRate: 10,
      repeat: -1,
    });
    this.anims.create({
      key: 'ranger-attack',
      frames: this.anims.generateFrameNumbers('ranger-attack', { start: 0, end: 9 }),
      frameRate: 12,
      repeat: 0,
    });

    // Boss (Minotaur)
    this.anims.create({
      key: 'boss-idle',
      frames: this.anims.generateFrameNumbers('boss-idle', { start: 0, end: 9 }),
      frameRate: 7,
      repeat: -1,
    });
    this.anims.create({
      key: 'boss-run',
      frames: this.anims.generateFrameNumbers('boss-run', { start: 0, end: 9 }),
      frameRate: 9,
      repeat: -1,
    });
    this.anims.create({
      key: 'boss-attack',
      frames: this.anims.generateFrameNumbers('boss-attack', { start: 0, end: 9 }),
      frameRate: 10,
      repeat: 0,
    });

    // Undead
    this.anims.create({
      key: 'zombie-walk-anim',
      frames: this.anims.generateFrameNumbers('zombie-walk', { start: 0, end: 2 }),
      frameRate: 5,
      repeat: -1,
    });
    this.anims.create({
      key: 'skeleton-walk-anim',
      frames: this.anims.generateFrameNumbers('skeleton-walk', { start: 0, end: 2 }),
      frameRate: 5,
      repeat: -1,
    });

    // Monsters
    this.anims.create({
      key: 'slime-anim',
      frames: this.anims.generateFrameNumbers('slime-walk', { start: 0, end: 3 }),
      frameRate: 6,
      repeat: -1,
    });
    this.anims.create({
      key: 'eyeball-anim',
      frames: this.anims.generateFrameNumbers('eyeball-float', { start: 0, end: 7 }),
      frameRate: 8,
      repeat: -1,
    });

    // Trap
    this.anims.create({
      key: 'trap-spring-anim',
      frames: this.anims.generateFrameNumbers('spike-trap-strip', { start: 0, end: 7 }),
      frameRate: 12,
      repeat: 0,
    });

    // PixelFx
    for (const effectName of pixelFxEffectNames) {
      const effect = pixelFxEffects[effectName];
      this.anims.create({
        key: `vfx-${effectName}`,
        frames: this.anims.generateFrameNumbers(`vfx-${effectName}`, {
          start: 0,
          end: effect.frameCount - 1,
        }),
        frameRate: effect.frameRate,
        repeat: effect.loop ? -1 : 0,
      });
    }
  }

  private drawCastleStructures(): void {
    // Castle entrance (Left: Blue Faction base)
    this.add.image(48, 305, 'castle-gate').setScale(1.2).setDepth(9);
    this.add.image(115, 275, 'castle-banner').setScale(1.1).setDepth(10);
    this.addSceneLabel('BLUE CASTLE GATE', 60, 235, 7, '#77d7f2');

    // Castle flag room / fortress (Right: Red Faction base)
    this.add.image(720, 305, 'castle-gate').setScale(1.2).setFlipX(true).setDepth(9);
    this.add.image(655, 275, 'castle-banner').setScale(1.1).setFlipX(true).setDepth(10);
    this.addSceneLabel('RED FLAG FORTRESS', 705, 235, 7, '#ff9a83');
  }

  private drawWorldTerrain(): void {
    const graphics = this.add.graphics().setDepth(8);

    // Ground platform
    graphics.fillStyle(0x211c18, 0.98);
    graphics.fillRect(0, 352, SCENE_WIDTH, 80);
    graphics.fillStyle(0x5a4228, 0.95);
    graphics.fillRect(0, 352, SCENE_WIDTH, 14);
    graphics.fillStyle(0x3e382a, 0.95);
    graphics.fillRect(0, 366, SCENE_WIDTH, 66);

    graphics.lineStyle(2, 0xa18758, 0.85);
    graphics.lineBetween(0, 352, SCENE_WIDTH, 352);
    graphics.lineStyle(1, 0x7a633a, 0.7);
    graphics.lineBetween(0, 366, SCENE_WIDTH, 366);

    // Graveyard zone (center-left)
    graphics.fillStyle(0x36323a, 0.95);
    graphics.fillRect(350, 330, 75, 22);
    graphics.fillStyle(0x8a8480, 1);
    graphics.fillRect(358, 318, 12, 34);
    graphics.fillRect(376, 322, 13, 30);
    graphics.fillRect(395, 314, 11, 38);
    // Cross markers
    graphics.fillRect(362, 323, 4, 8);
    graphics.fillRect(380, 327, 4, 8);
    graphics.fillRect(398, 320, 4, 8);

    this.addSceneLabel('GRAVEYARD BIOME', 388, 298, 6, '#b8b5c9');
    this.addSceneLabel('TERRAIN / DETAILED TILES', 550, 396, 7, '#e3d3ae');
  }

  private drawHudStudy(): void {
    const graphics = this.add.graphics().setDepth(18);
    graphics.fillStyle(0x10151c, 0.94);
    graphics.fillRect(8, 6, 752, 44);
    graphics.lineStyle(1, 0x8ea0b0, 0.75);
    graphics.strokeRect(8, 6, 752, 44);

    this.addSceneLabel('TACTICAL HUD', 54, 16, 8, '#e2e8f0');

    // Display actual 32x32 icons in HUD bar
    const hudItems = [
      { key: 'icon-gold', x: 120, label: '50' },
      { key: 'icon-material', x: 175, label: '12' },
      { key: 'icon-cure', x: 230, label: '3' },
      { key: 'icon-biomass', x: 285, label: '45' },
      { key: 'icon-potion', x: 345, label: 'x2' },
      { key: 'icon-antidote', x: 400, label: 'x1' },
      { key: 'icon-bomb', x: 455, label: 'x1' },
      { key: 'icon-trap-kit', x: 510, label: 'x2' },
    ];

    hudItems.forEach((item) => {
      this.add.image(item.x, 26, item.key).setScale(0.7).setDepth(19);
      this.addSceneLabel(item.label, item.x + 18, 26, 7, '#f8fafc');
    });

    // Health & Infection sample bars
    this.addSceneLabel('HP', 570, 18, 7, '#4ade80');
    graphics.fillStyle(0x22c55e, 0.9);
    graphics.fillRect(585, 14, 55, 8);

    this.addSceneLabel('INFECT', 665, 18, 7, '#f87171');
    graphics.fillStyle(0xef4444, 0.9);
    graphics.fillRect(690, 14, 45, 8);
  }

  private drawBiomeLegend(): void {
    const graphics = this.add.graphics().setDepth(18);
    const samples = [
      { text: 'BLUE FORTRESS', color: 0x38bdf8 },
      { text: 'DEAD FOREST', color: 0x54684e },
      { text: 'GRAVEYARD', color: 0x626173 },
      { text: 'VALLEY AMBUSH', color: 0x746b52 },
      { text: 'RED FORTRESS', color: 0xf87171 },
    ];

    let x = 12;
    for (const sample of samples) {
      graphics.fillStyle(0x10151c, 0.9);
      graphics.fillRect(x, 56, 144, 16);
      graphics.fillStyle(sample.color, 1);
      graphics.fillRect(x + 3, 59, 10, 10);
      this.addSceneLabel(sample.text, x + 76, 64, 6);
      x += 148;
    }
  }

  private spawnWorldEntities(): void {
    // 1. Interactive Hero Sprite (Selected class)
    this.heroSprite = this.add
      .sprite(180, 352, 'warrior-idle')
      .setOrigin(0.5, 1)
      .setScale(1.15)
      .setDepth(12)
      .play('warrior-idle');

    this.heroLabel = this.addSceneLabel('HERO: WARRIOR (ACTIVE)', 180, 250, 7, '#fef08a');

    // 2. Tank (Knight) Ally near base
    this.tankNpc = this.add
      .sprite(110, 352, 'tank-run')
      .setOrigin(0.5, 1)
      .setScale(2.1)
      .setDepth(11)
      .play('tank-run');
    this.addSceneLabel('TANK (KNIGHT)', 110, 275, 6, '#38bdf8');

    // 3. Ranger (Rogue) Ally patrolling
    this.rangerNpc = this.add
      .sprite(260, 352, 'ranger-idle')
      .setOrigin(0.5, 1)
      .setScale(2.1)
      .setDepth(11)
      .play('ranger-idle');
    this.addSceneLabel('RANGER (ARCHER)', 260, 275, 6, '#38bdf8');

    // 4. Undead Patrollers in Graveyard
    this.zombieNpc = this.add
      .sprite(365, 352, 'zombie-walk')
      .setOrigin(0.5, 1)
      .setScale(1.4)
      .setDepth(11)
      .play('zombie-walk-anim');
    this.addSceneLabel('ZOMBIE', 365, 255, 6, '#4ade80');

    this.skeletonNpc = this.add
      .sprite(415, 352, 'skeleton-walk')
      .setOrigin(0.5, 1)
      .setScale(1.4)
      .setDepth(11)
      .play('skeleton-walk-anim');
    this.addSceneLabel('SKELETON', 415, 255, 6, '#e2e8f0');

    // 5. Wild Monsters in Forest / Valley
    this.slimeNpc = this.add
      .sprite(475, 352, 'slime-walk')
      .setOrigin(0.5, 1)
      .setScale(1.6)
      .setDepth(11)
      .play('slime-anim');
    this.addSceneLabel('SLIME', 475, 290, 6, '#86efac');

    this.eyeballNpc = this.add
      .sprite(525, 310, 'eyeball-float')
      .setOrigin(0.5, 1)
      .setScale(1.8)
      .setDepth(11)
      .play('eyeball-anim');
    this.addSceneLabel('BEAST', 525, 245, 6, '#f472b6');

    // 6. Boss (Minotaur) in Red Fortress
    this.bossNpc = this.add
      .sprite(610, 352, 'boss-idle')
      .setOrigin(0.5, 1)
      .setScale(2.5)
      .setFlipX(true)
      .setDepth(11)
      .play('boss-idle');
    this.addSceneLabel('BOSS (MINOTAUR)', 610, 220, 7, '#f87171');

    // 7. Spike Trap on Ground
    this.spikeTrap = this.add
      .sprite(305, 352, 'spike-trap-strip', 0)
      .setOrigin(0.5, 1)
      .setScale(0.9)
      .setDepth(10);
    this.addSceneLabel('SPIKE TRAP', 305, 315, 6, '#facc15');
  }

  private handlePreviewEvent(event: ArtPreviewEvent): void {
    if (event.type === 'character') {
      this.switchHeroClass(event.character);
    } else if (event.type === 'animation') {
      this.playHeroAnimation(event.name);
    } else if (event.type === 'trap') {
      this.triggerTrap(event.action);
    } else if (event.type === 'effect') {
      this.playEffect(event.name);
    }
  }

  private switchHeroClass(character: CharacterClass): void {
    this.activeHeroClass = character;
    if (!this.heroSprite) return;

    if (character === 'warrior') {
      this.heroSprite.setTexture('warrior-idle').setScale(1.15).setOrigin(0.5, 1);
      this.heroSprite.play('warrior-idle');
      if (this.heroLabel) this.heroLabel.setText('HERO: WARRIOR (ACTIVE)');
    } else if (character === 'tank') {
      this.heroSprite.setTexture('tank-idle').setScale(2.2).setOrigin(0.5, 1);
      this.heroSprite.play('tank-run');
      if (this.heroLabel) this.heroLabel.setText('HERO: TANK (ACTIVE)');
    } else if (character === 'ranger') {
      this.heroSprite.setTexture('ranger-idle').setScale(2.2).setOrigin(0.5, 1);
      this.heroSprite.play('ranger-idle');
      if (this.heroLabel) this.heroLabel.setText('HERO: RANGER (ACTIVE)');
    } else if (character === 'zombie') {
      this.heroSprite.setTexture('zombie-walk').setScale(1.5).setOrigin(0.5, 1);
      this.heroSprite.play('zombie-walk-anim');
      if (this.heroLabel) this.heroLabel.setText('HERO: ZOMBIE (ACTIVE)');
    } else if (character === 'boss') {
      this.heroSprite.setTexture('boss-idle').setScale(2.5).setOrigin(0.5, 1);
      this.heroSprite.play('boss-idle');
      if (this.heroLabel) this.heroLabel.setText('HERO: MINOTAUR BOSS (ACTIVE)');
    }
  }

  private playHeroAnimation(animation: CharacterAnimation): void {
    this.currentAnimation = animation;
    if (!this.heroSprite) return;

    const c = this.activeHeroClass;
    if (c === 'warrior') {
      this.heroSprite.play(`warrior-${animation}`);
    } else if (c === 'tank') {
      const animKey = animation === 'run' ? 'tank-run' : animation === 'attack' ? 'tank-attack' : 'tank-idle';
      this.heroSprite.play(animKey);
    } else if (c === 'ranger') {
      this.heroSprite.play(`ranger-${animation}`);
    } else if (c === 'boss') {
      this.heroSprite.play(`boss-${animation}`);
    } else if (c === 'zombie') {
      this.heroSprite.play('zombie-walk-anim');
    }
  }

  private triggerTrap(action: 'spring' | 'reset'): void {
    if (!this.spikeTrap) return;
    if (action === 'spring') {
      this.spikeTrap.play('trap-spring-anim');
    } else {
      this.spikeTrap.stop();
      this.spikeTrap.setTexture('spike-trap-armed');
    }
  }

  private playEffect(effectName: (typeof pixelFxEffectNames)[number]): void {
    const config = effectPositions[effectName];
    if (this.activeEffect) {
      this.activeEffect.destroy();
    }

    this.activeEffect = this.add
      .sprite(config.x, config.y, `vfx-${effectName}`)
      .setScale(config.scale)
      .setDepth(16);

    this.activeEffect.play(`vfx-${effectName}`);
  }

  private addSceneLabel(
    text: string,
    x: number,
    y: number,
    fontSize: number,
    color = '#ffffff',
  ): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, text, {
        fontFamily: 'monospace',
        fontSize: `${fontSize}px`,
        color,
        backgroundColor: '#0c0f12',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(20);
  }
}
