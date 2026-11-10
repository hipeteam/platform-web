import Phaser from 'phaser';

import {
  pixelFxEffectNames,
  pixelFxEffects,
  type PixelFxEffectName,
} from '@/features/faction-survival-art-prototype/art-prototype-assets';
import { hudVfxEventBus, type HudVfxEvent } from './hud-vfx-event-bus';

const SCENE_WIDTH = 768;
const SCENE_HEIGHT = 288;

export class HudVfxCueScene extends Phaser.Scene {
  private activeEffect?: Phaser.GameObjects.Sprite;
  private assetLoadFailed = false;

  constructor() {
    super({ key: 'FactionSurvivalHudVfxStudy' });
  }

  preload(): void {
    for (const effectName of pixelFxEffectNames) {
      const effect = pixelFxEffects[effectName];
      this.load.spritesheet(`hud-vfx-${effectName}`, effect.url, {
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
      hudVfxEventBus.publish({ type: 'status', status: 'error' });
      return;
    }

    this.cameras.main.setBackgroundColor('#151a22');
    const graphics = this.add.graphics();
    graphics.fillStyle(0x202834, 1);
    graphics.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    graphics.lineStyle(1, 0x647080, 0.6);
    graphics.strokeRect(12, 12, SCENE_WIDTH - 24, SCENE_HEIGHT - 24);
    graphics.lineStyle(1, 0x46515e, 0.45);
    graphics.lineBetween(24, SCENE_HEIGHT / 2, SCENE_WIDTH - 24, SCENE_HEIGHT / 2);

    for (const effectName of pixelFxEffectNames) {
      const effect = pixelFxEffects[effectName];
      this.anims.create({
        key: `hud-vfx-${effectName}`,
        frames: this.anims.generateFrameNumbers(`hud-vfx-${effectName}`, {
          start: 0,
          end: effect.frameCount - 1,
        }),
        frameRate: effect.frameRate,
        repeat: effect.loop ? -1 : 0,
      });
    }

    this.add.text(SCENE_WIDTH / 2, 40, 'VISUAL CUE STUDY / NO MATCH STATE', {
      color: '#f0eadc',
      fontFamily: 'Arial, sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      letterSpacing: 1,
    }).setOrigin(0.5);

    const unsubscribe = hudVfxEventBus.subscribe((event) => this.handleEvent(event));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);
    hudVfxEventBus.publish({ type: 'status', status: 'ready' });
  }

  private handleEvent(event: HudVfxEvent): void {
    if (event.type === 'play') this.playEffect(event.effect);
  }

  private playEffect(effectName: PixelFxEffectName): void {
    this.activeEffect?.destroy();

    const effect = pixelFxEffects[effectName];
    const sprite = this.add.sprite(SCENE_WIDTH / 2, SCENE_HEIGHT / 2 + 16, `hud-vfx-${effectName}`)
      .setOrigin(effect.pivotX / effect.frameWidth, effect.pivotY / effect.frameHeight)
      .setScale(1.25)
      .play(`hud-vfx-${effectName}`);

    this.activeEffect = sprite;
    if (!effect.loop) {
      sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        if (this.activeEffect === sprite) this.activeEffect = undefined;
        sprite.destroy();
      });
    }
  }
}
