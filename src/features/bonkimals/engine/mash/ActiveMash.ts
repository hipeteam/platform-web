export interface MashConfig {
  requiredPresses: number;      // Number of presses needed
  timeLimit: number;            // Time limit in seconds
  keyCodes: string[];           // Accepted key codes (e.g., ['Space', 'Enter'])
  gamepadButtons: number[];     // Accepted gamepad button indices
  minPressInterval: number;     // Minimum time between presses (ms) to prevent cheating
  maxPressInterval: number;     // Maximum time between presses (ms) before combo breaks
}

export const DEFAULT_MASH_CONFIG: MashConfig = {
  requiredPresses: 12,
  timeLimit: 2.5,
  keyCodes: ['Space', 'Enter', 'KeyE'],
  gamepadButtons: [0, 1, 2, 3], // A, B, X, Y
  minPressInterval: 50,
  maxPressInterval: 800,
};

export interface MashState {
  isActive: boolean;
  presses: number;
  requiredPresses: number;
  timeRemaining: number;
  lastPressTime: number;
  pressTimes: number[];
  success: boolean;
  failed: boolean;
}

export class ActiveMash {
  private config: MashConfig;
  private state: MashState;
  private onComplete: ((success: boolean) => void) | null = null;
  private animationFrame: number | null = null;

  constructor(config: Partial<MashConfig> = {}) {
    this.config = { ...DEFAULT_MASH_CONFIG, ...config };
    this.state = this.createInitialState();
  }

  private createInitialState(): MashState {
    return {
      isActive: false,
      presses: 0,
      requiredPresses: this.config.requiredPresses,
      timeRemaining: this.config.timeLimit,
      lastPressTime: 0,
      pressTimes: [],
      success: false,
      failed: false,
    };
  }

  start(onComplete: (success: boolean) => void): void {
    this.state = this.createInitialState();
    this.state.isActive = true;
    this.onComplete = onComplete;
    this.tick();
  }

  private tick = (): void => {
    if (!this.state.isActive) return;

    const now = performance.now();
    const deltaTime = (now - (this.state.lastPressTime || now)) / 1000;
    
    this.state.timeRemaining = Math.max(0, this.state.timeRemaining - deltaTime);

    if (this.state.timeRemaining <= 0) {
      this.end(false);
      return;
    }

    this.animationFrame = requestAnimationFrame(this.tick);
  };

  handleInput(keyCode: string, isGamepad = false): boolean {
    if (!this.state.isActive || this.state.success || this.state.failed) return false;

    const now = performance.now();
    const timeSinceLastPress = now - this.state.lastPressTime;

    if (timeSinceLastPress < this.config.minPressInterval) return false;

    const validKey = isGamepad 
      ? this.config.gamepadButtons.includes(parseInt(keyCode))
      : this.config.keyCodes.includes(keyCode);

    if (!validKey) return false;

    this.state.presses++;
    this.state.lastPressTime = now;
    this.state.pressTimes.push(now);

    if (this.state.presses >= this.config.requiredPresses) {
      this.end(true);
      return true;
    }

    return true;
  }

  private end(success: boolean): void {
    this.state.isActive = false;
    this.state.success = success;
    this.state.failed = !success;
    
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    if (this.onComplete) {
      this.onComplete(success);
      this.onComplete = null;
    }
  }

  getState(): Readonly<MashState> {
    return { ...this.state };
  }

  getProgress(): number {
    return this.state.presses / this.config.requiredPresses;
  }

  getTimeProgress(): number {
    return 1 - (this.state.timeRemaining / this.config.timeLimit);
  }

  reset(): void {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    this.state = this.createInitialState();
    this.onComplete = null;
  }

  updateConfig(config: Partial<MashConfig>): void {
    this.config = { ...this.config, ...config };
    this.state.requiredPresses = this.config.requiredPresses;
  }
}

export function createActiveMash(config?: Partial<MashConfig>): ActiveMash {
  return new ActiveMash(config);
}