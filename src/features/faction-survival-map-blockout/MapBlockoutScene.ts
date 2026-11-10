import Phaser from 'phaser';

import {
  MAP_DESIGN_HEIGHT,
  MAP_DESIGN_WIDTH,
  mapVariants,
  type MapBlockoutModel,
  type MapPoint,
} from './map-blockout';

const colors = {
  ink: 0x11151c,
  pale: 0xe6e1d3,
  blue: 0x68c8e5,
  red: 0xf18a78,
  path: 0xf1d27b,
  stone: 0x89857e,
  lower: 0x302d2d,
};

export class MapBlockoutScene extends Phaser.Scene {
  constructor(private readonly model: MapBlockoutModel) {
    super({ key: 'FactionSurvivalMapBlockout' });
  }

  create(): void {
    const palette = mapVariants[this.model.variant];
    this.cameras.main.setBackgroundColor(palette.sky);

    this.drawSky(palette.far);
    this.drawBackgroundDecorations();
    this.drawBattlefield(palette.ground);
    this.drawRouteNetwork();
    this.drawGraveyards(palette.grave);
    this.drawCastles();
    this.drawMarkers();
    this.drawHeader();
  }

  private drawSky(farColor: number): void {
    const graphics = this.add.graphics();
    graphics.fillStyle(farColor, 0.9);
    graphics.fillTriangle(0, 410, 180, 230, 420, 410);
    graphics.fillTriangle(255, 410, 545, 185, 825, 410);
    graphics.fillTriangle(800, 410, 1110, 210, 1370, 410);
    graphics.fillTriangle(1200, 410, 1440, 240, 1600, 410);
    graphics.fillStyle(0x151b21, 0.52);
    graphics.fillRect(0, 410, MAP_DESIGN_WIDTH, 190);
    this.add.text(800, 132, 'UPPER ROUTES / VISUAL BLOCKOUT', {
      color: '#cbd5d1',
      fontFamily: 'Arial, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      letterSpacing: 2,
    }).setOrigin(0.5);
  }

  private drawBackgroundDecorations(): void {
    const graphics = this.add.graphics();
    for (const decoration of this.model.backgroundDecorations) {
      const { x, y, size, kind } = decoration;
      const color = kind === 'tree' ? 0x33483d : kind === 'rock' ? 0x747875 : 0x586365;
      graphics.fillStyle(color, kind === 'hill' ? 0.32 : 0.58);

      if (kind === 'tree') {
        graphics.fillTriangle(x, y - size, x - size * 0.6, y + size, x + size * 0.6, y + size);
        graphics.fillRect(x - 3, y + size * 0.45, 6, size * 0.5);
      } else if (kind === 'rock') {
        graphics.fillEllipse(x, y, size * 1.8, size);
      } else {
        graphics.fillEllipse(x, y, size * 4, size * 1.8);
      }
    }
  }

  private drawBattlefield(groundColor: number): void {
    const graphics = this.add.graphics();
    graphics.fillStyle(groundColor, 1);
    graphics.fillRect(0, 620, MAP_DESIGN_WIDTH, 84);
    graphics.fillStyle(0x242526, 0.9);
    graphics.fillRect(0, 704, MAP_DESIGN_WIDTH, MAP_DESIGN_HEIGHT - 704);
    graphics.fillStyle(0x9b8052, 0.85);
    graphics.fillRect(0, 616, MAP_DESIGN_WIDTH, 9);
    graphics.lineStyle(2, 0xb9a27a, 0.6);
    graphics.lineBetween(0, 704, MAP_DESIGN_WIDTH, 704);
    graphics.fillStyle(colors.lower, 0.95);
    graphics.fillTriangle(0, 760, 260, 704, 470, 760);
    graphics.fillTriangle(1130, 770, 1380, 704, 1600, 760);

    this.add.text(800, 735, 'LOWER GROUND TERRAIN / BLOCKOUT', {
      color: '#c9c4b8',
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      letterSpacing: 1,
    }).setOrigin(0.5);
    this.add.text(800, 430, 'CENTRAL NEUTRAL VALLEY', {
      color: '#fff0bd',
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      letterSpacing: 1,
    }).setOrigin(0.5);
  }

  private drawRouteNetwork(): void {
    const graphics = this.add.graphics();
    graphics.lineStyle(6, colors.path, 0.82);

    for (const edge of this.model.routeEdges) {
      if (edge.kind === 'flag-room') continue;
      const from = this.model.positions[edge.from];
      const to = this.model.positions[edge.to];
      graphics.lineBetween(from.x, from.y, to.x, to.y);
    }

    graphics.lineStyle(2, 0xfff0bd, 0.72);
    for (let step = 0; step < 7; step += 1) {
      graphics.lineBetween(440 + step * 9, 466 + step * 17, 430 + step * 9, 466 + step * 17);
      graphics.lineBetween(1160 - step * 9, 466 + step * 17, 1170 - step * 9, 466 + step * 17);
    }
    this.add.text(385, 500, 'RAMP / ROUTE STUDY', {
      color: '#fff0bd',
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(1215, 500, 'RAMP / ROUTE STUDY', {
      color: '#fff0bd',
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  private drawGraveyards(graveColor: number): void {
    this.drawGraveyard(250, graveColor);
    this.drawGraveyard(1090, graveColor);

    if (this.model.variant === 'GRAVEYARD_FOG') {
      const graphics = this.add.graphics();
      graphics.fillStyle(0xb9b5cf, 0.14);
      graphics.fillEllipse(380, 330, 340, 140);
      graphics.fillEllipse(1220, 330, 340, 140);
    }
  }

  private drawGraveyard(left: number, graveColor: number): void {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x15171b, 0.88);
    graphics.fillRect(left, 333, 260, 22);
    graphics.fillStyle(graveColor, 1);
    graphics.fillRect(left, 321, 260, 18);
    graphics.fillStyle(colors.stone, 0.94);
    for (const offset of [26, 63, 105, 151, 196, 228]) {
      graphics.fillRect(left + offset, 282 + (offset % 3) * 5, 15, 40);
      graphics.fillRect(left + offset - 4, 279 + (offset % 3) * 5, 23, 5);
    }
    graphics.lineStyle(2, 0xc3b9a2, 0.75);
    graphics.lineBetween(left + 18, 322, left + 18, 300);
    graphics.lineBetween(left + 10, 308, left + 26, 308);

    this.add.text(left + 130, 258, 'GRAVEYARD / OBJECTIVE STUDY', {
      color: '#f0e9dd',
      fontFamily: 'Arial, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      letterSpacing: 1,
      backgroundColor: '#11151c',
      padding: { x: 7, y: 5 },
    }).setOrigin(0.5);
  }

  private drawCastles(): void {
    this.drawCastle(40, false);
    this.drawCastle(1400, true);
  }

  private drawCastle(left: number, redSide: boolean): void {
    const graphics = this.add.graphics();
    const accent = redSide ? colors.red : colors.blue;
    graphics.fillStyle(0x171719, 0.9);
    graphics.fillRect(left - 8, 603, 178, 18);
    graphics.fillStyle(redSide ? 0x514144 : 0x3e4e53, 1);
    graphics.fillRect(left, 510, 160, 96);
    graphics.fillRect(left + 8, 470, 36, 136);
    graphics.fillRect(left + 116, 470, 36, 136);
    graphics.fillStyle(0xbcb4a2, 1);
    graphics.fillRect(left + 13, 465, 26, 8);
    graphics.fillRect(left + 121, 465, 26, 8);
    graphics.fillStyle(colors.ink, 1);
    graphics.fillRect(redSide ? left : left + 137, 558, 23, 48);
    graphics.fillStyle(accent, 0.2);
    graphics.fillRect(left + 54, 529, 52, 48);
    graphics.lineStyle(2, accent, 0.9);
    graphics.strokeRect(left + 54, 529, 52, 48);
    graphics.lineStyle(1, 0xe3d3ae, 0.75);
    graphics.lineBetween(left + 4, 541, left + 156, 541);

    const flagX = redSide ? this.model.positions.redFlag.x : this.model.positions.blueFlag.x;
    graphics.fillStyle(0xe4d6aa, 1);
    graphics.fillRect(flagX, 486, 3, 29);
    graphics.fillStyle(accent, 1);
    if (redSide) graphics.fillTriangle(flagX, 489, flagX - 18, 495, flagX, 501);
    else graphics.fillTriangle(flagX + 3, 489, flagX + 21, 495, flagX + 3, 501);

    this.add.text(left + 80, 442, redSide ? 'RED CASTLE / GATE' : 'BLUE CASTLE / GATE', {
      color: redSide ? '#ffd0c7' : '#c9f3ff',
      fontFamily: 'Arial, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      letterSpacing: 1,
      backgroundColor: '#11151c',
      padding: { x: 6, y: 4 },
    }).setOrigin(0.5);
  }

  private drawMarkers(): void {
    this.drawMarker(this.model.positions.blueFlag, colors.blue, 'FLAG ROOM');
    this.drawMarker(this.model.positions.redFlag, colors.red, 'FLAG ROOM');
    this.drawMarker({ x: 650, y: 590 }, 0xa2be7e, 'NEUTRAL NEST / MOCK');
    this.drawMarker({ x: 950, y: 590 }, 0xa2be7e, 'NEUTRAL NEST / MOCK');
    this.drawMarker({ x: 800, y: 560 }, 0xf0cd75, 'OPTIONAL BOSS / MOCK');
    this.add.text(800, 70, `SEED ${this.model.seed}  /  ${mapVariants[this.model.variant].label.toUpperCase()}`, {
      color: '#f4f1e9',
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      letterSpacing: 1,
      backgroundColor: '#11151c',
      padding: { x: 10, y: 6 },
    }).setOrigin(0.5);
  }

  private drawMarker(position: MapPoint, color: number, label: string): void {
    const graphics = this.add.graphics();
    graphics.fillStyle(colors.ink, 0.85);
    graphics.fillCircle(position.x, position.y, 23);
    graphics.lineStyle(4, color, 1);
    graphics.strokeCircle(position.x, position.y, 18);
    graphics.fillStyle(color, 1);
    graphics.fillCircle(position.x, position.y, 7);
    this.add.text(position.x, position.y - 36, label, {
      color: '#f4f1e9',
      fontFamily: 'Arial, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      backgroundColor: '#11151c',
      padding: { x: 4, y: 3 },
    }).setOrigin(0.5);
  }

  private drawHeader(): void {
    const graphics = this.add.graphics().setDepth(20);
    graphics.fillStyle(colors.ink, 0.92);
    graphics.fillRect(12, 12, MAP_DESIGN_WIDTH - 24, 42);
    graphics.lineStyle(1, 0xcbd5e1, 0.55);
    graphics.strokeRect(12, 12, MAP_DESIGN_WIDTH - 24, 42);
    this.add.text(34, 33, 'FACTION SURVIVAL / MAP BLOCKOUT', {
      color: '#f4f1e9',
      fontFamily: 'Arial, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      letterSpacing: 1,
    }).setOrigin(0, 0.5).setDepth(21);
    this.add.text(MAP_DESIGN_WIDTH - 34, 33, `${MAP_DESIGN_WIDTH} × ${MAP_DESIGN_HEIGHT} DESIGN CANVAS`, {
      color: '#cbd5e1',
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      letterSpacing: 1,
    }).setOrigin(1, 0.5).setDepth(21);
  }
}
