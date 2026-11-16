import { HCChaosCard, HCChaosCardId, CHAOS_CARDS } from './chaosCards';

export class ChaosDeck {
  private drawPile: HCChaosCard[] = [];
  private discardPile: HCChaosCard[] = [];
  private seed: number;
  private rng: () => number;
  private cooldowns: Map<HCChaosCardId, number> = new Map();
  private currentTime = 0;

  constructor(seed?: number) {
    this.seed = seed ?? Date.now();
    this.rng = this.createRNG(this.seed);
    this.reset();
  }

  private createRNG(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 0x100000000;
    };
  }

  reset(): void {
    this.drawPile = [...CHAOS_CARDS];
    this.shuffle();
    this.discardPile = [];
    this.cooldowns.clear();
    this.currentTime = 0;
  }

  shuffle(): void {
    for (let i = this.drawPile.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [this.drawPile[i], this.drawPile[j]] = [this.drawPile[j], this.drawPile[i]];
    }
  }

  update(deltaTime: number): void {
    this.currentTime += deltaTime;
    for (const [cardId, expiry] of this.cooldowns) {
      if (this.currentTime >= expiry) {
        this.cooldowns.delete(cardId);
      }
    }
  }

  draw(): HCChaosCard | null {
    if (this.drawPile.length === 0) {
      this.reshuffle();
      if (this.drawPile.length === 0) return null;
    }

    const availableCards = this.drawPile.filter(card => !this.cooldowns.has(card.id));
    if (availableCards.length === 0) return null;

    const totalWeight = availableCards.reduce((sum, c) => sum + c.weight, 0);
    let roll = this.rng() * totalWeight;

    for (const card of availableCards) {
      roll -= card.weight;
      if (roll <= 0) {
        this.drawPile = this.drawPile.filter(c => c.id !== card.id);
        if (card.cooldown) {
          this.cooldowns.set(card.id, this.currentTime + card.cooldown);
        }
        return card;
      }
    }

    return availableCards[availableCards.length - 1];
  }

  drawSpecific(cardId: HCChaosCardId): HCChaosCard | null {
    const index = this.drawPile.findIndex(c => c.id === cardId);
    if (index === -1) return null;

    const card = this.drawPile[index];
    this.drawPile.splice(index, 1);
    if (card.cooldown) {
      this.cooldowns.set(card.id, this.currentTime + card.cooldown);
    }
    return card;
  }

  discard(card: HCChaosCard): void {
    this.discardPile.push(card);
  }

  reshuffle(): void {
    this.drawPile = [...this.discardPile, ...this.drawPile];
    this.discardPile = [];
    this.shuffle();
  }

  getDrawPileCount(): number {
    return this.drawPile.length;
  }

  getDiscardPileCount(): number {
    return this.discardPile.length;
  }

  getRemainingCooldown(cardId: HCChaosCardId): number {
    const expiry = this.cooldowns.get(cardId);
    if (!expiry) return 0;
    return Math.max(0, expiry - this.currentTime);
  }

  getState(): { drawPile: HCChaosCardId[]; discardPile: HCChaosCardId[]; cooldowns: Record<string, number> } {
    return {
      drawPile: this.drawPile.map(c => c.id),
      discardPile: this.discardPile.map(c => c.id),
      cooldowns: Object.fromEntries(this.cooldowns),
    };
  }

  setState(state: { drawPile: HCChaosCardId[]; discardPile: HCChaosCardId[]; cooldowns: Record<string, number> }): void {
    this.drawPile = state.drawPile.map(id => CHAOS_CARDS.find(c => c.id === id)!).filter(Boolean);
    this.discardPile = state.discardPile.map(id => CHAOS_CARDS.find(c => c.id === id)!).filter(Boolean);
    this.cooldowns = new Map(Object.entries(state.cooldowns) as Array<[HCChaosCardId, number]>);
  }

  getSeed(): number {
    return this.seed;
  }
}

export function createChaosDeck(seed?: number): ChaosDeck {
  return new ChaosDeck(seed);
}