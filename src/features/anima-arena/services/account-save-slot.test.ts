import { beforeEach, describe, expect, it } from 'vitest';
import { beastInventoryService, createStarterBeast, isFairOpeningRoster, saveHasProgress } from './beastInventoryService';

describe('account save slots', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => { store.set(key, value); },
        removeItem: (key: string) => { store.delete(key); },
        clear: () => { store.clear(); },
      },
    });
    beastInventoryService.resetForTests();
  });

  it('keeps the guest roster when a logged-in slot is empty, then restores it on logout', () => {
    const veteran = createStarterBeast('gale_falcon', 'Ưng');
    veteran.level = 12;
    beastInventoryService.saveBeasts([veteran]);
    const guestSnapshot = beastInventoryService.exportSnapshot();

    beastInventoryService.switchSlot('user:acc_1');
    expect(isFairOpeningRoster(beastInventoryService.getBeasts().map((beast) => beast.speciesId))).toBe(true);

    beastInventoryService.switchSlot('guest');
    expect(beastInventoryService.getBeasts()[0].nickname).toBe('Ưng');
    expect(saveHasProgress(guestSnapshot)).toBe(true);
    expect(saveHasProgress(beastInventoryService.readSnapshot('user:acc_1'))).toBe(false);
  });
});
