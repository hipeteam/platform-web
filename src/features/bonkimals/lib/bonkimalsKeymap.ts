import type { BonkimalsAction } from '../hooks/useBonkimalsSocket';

export type RemappableAction =
  | 'jump'
  | 'dash'
  | 'punch'
  | 'grab_left'
  | 'grab_right'
  | 'drop_weapon'
  | 'skill'
  | 'ultimate'
  | 'headbutt'
  | 'block'
  | 'crouch'
  | 'wake_up'
  | 'kick'
  | 'haunt'
  | 'emote';

export const REMAP_ACTION_LABELS: Record<RemappableAction, { en: string; vi: string }> = {
  jump: { en: 'Jump', vi: 'Nhảy' },
  dash: { en: 'Dash', vi: 'Lướt' },
  punch: { en: 'Punch / Charged Punch', vi: 'Tát / Tát Nạp' },
  grab_left: { en: 'Grab Left', vi: 'Túm Trái' },
  grab_right: { en: 'Grab Right', vi: 'Túm Phải' },
  drop_weapon: { en: 'Drop Weapon', vi: 'Bỏ Vũ Khí' },
  skill: { en: 'Skill', vi: 'Chiêu' },
  ultimate: { en: 'Ultimate', vi: 'Tuyệt Kỹ' },
  headbutt: { en: 'Headbutt', vi: 'Cụng Đầu' },
  block: { en: 'Block / Guard', vi: 'Đỡ Đòn' },
  crouch: { en: 'Crouch / Duck', vi: 'Cúi Né' },
  wake_up: { en: 'Wake Up Ally', vi: 'Lay Đồng Đội' },
  kick: { en: 'Kick', vi: 'Đá' },
  haunt: { en: 'Haunt (Ghost)', vi: 'Phá Rối (Ma)' },
  emote: { en: 'Emote Wheel', vi: 'Biểu Cảm' },
};

export interface KeyMap {
  [action: string]: string | null;
}

export const BONKIMALS_KEYMAP_STORAGE_KEY = 'bonkimals_keymap_v1';

export const DEFAULT_KEYMAP: KeyMap = {
  jump: ' ',
  dash: 'Shift',
  punch: 'j',
  grab_left: 'q',
  grab_right: 'e',
  drop_weapon: 'f',
  skill: 'r',
  ultimate: 'F2',
  headbutt: 'c',
  block: 'b',
  crouch: 'z',
  wake_up: 'f',
  kick: 'k',
  haunt: 'h',
  emote: 'Tab',
};

function normalizeKey(key: unknown): string | null {
  if (typeof key !== 'string') return null;
  const k = key.trim();
  if (!k) return null;
  if (k === ' ') return 'Space';
  if (k.toLowerCase() === 'control') return 'Control';
  if (k.toLowerCase() === 'shift') return 'Shift';
  if (k.toLowerCase() === 'alt') return 'Alt';
  if (k.toLowerCase() === 'meta') return 'Meta';
  if (k.toLowerCase() === 'tab') return 'Tab';
  if (k.toLowerCase() === 'enter') return 'Enter';
  if (k.toLowerCase() === 'escape') return 'Escape';
  if (k.toLowerCase() === 'backspace') return 'Backspace';
  if (k.toLowerCase() === 'delete') return 'Delete';
  if (k.toLowerCase() === 'arrowup') return 'ArrowUp';
  if (k.toLowerCase() === 'arrowdown') return 'ArrowDown';
  if (k.toLowerCase() === 'arrowleft') return 'ArrowLeft';
  if (k.toLowerCase() === 'arrowright') return 'ArrowRight';
  if (k.toLowerCase() === 'capslock') return 'CapsLock';
  if (k.startsWith('F') && k.length >= 2) return k.toUpperCase();
  return k.length === 1 ? k.toLowerCase() : k;
}

export function loadKeymap(): KeyMap {
  if (typeof window === 'undefined') return { ...DEFAULT_KEYMAP };
  try {
    const raw = localStorage.getItem(BONKIMALS_KEYMAP_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_KEYMAP };
    const parsed = JSON.parse(raw) as KeyMap;
    const result: KeyMap = { ...DEFAULT_KEYMAP };
    for (const action of Object.keys(DEFAULT_KEYMAP) as (keyof KeyMap)[]) {
      const v = normalizeKey(parsed[action]);
      if (v !== null) result[action] = v;
    }
    return result;
  } catch {
    return { ...DEFAULT_KEYMAP };
  }
}

export function saveKeymap(next: KeyMap): KeyMap {
  const normalized: KeyMap = { ...DEFAULT_KEYMAP };
  for (const action of Object.keys(DEFAULT_KEYMAP) as (keyof KeyMap)[]) {
    const v = normalizeKey(next[action]);
    normalized[action] = v ?? DEFAULT_KEYMAP[action];
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(BONKIMALS_KEYMAP_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }
  return normalized;
}

export function resetKeymap(): KeyMap {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(BONKIMALS_KEYMAP_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return { ...DEFAULT_KEYMAP };
}

export function getKeyForAction(keymap: KeyMap, action: RemappableAction): string {
  return keymap[action] ?? DEFAULT_KEYMAP[action] ?? '';
}

export function keyMatches(e: KeyboardEvent, key: string): boolean {
  if (key === 'Space') return e.code === 'Space' || e.key === ' ';
  if (key === 'Tab') return e.code === 'Tab' || e.key === 'Tab';
  if (key === 'Shift') return e.key === 'Shift';
  if (key === 'Control') return e.key === 'Control';
  if (key === 'Alt') return e.key === 'Alt';
  if (key === 'Meta') return e.key === 'Meta';
  if (key === 'Enter') return e.key === 'Enter';
  if (key === 'Escape') return e.key === 'Escape';
  if (key === 'Backspace') return e.key === 'Backspace';
  if (key === 'Delete') return e.key === 'Delete';
  if (key === 'ArrowUp') return e.key === 'ArrowUp';
  if (key === 'ArrowDown') return e.key === 'ArrowDown';
  if (key === 'ArrowLeft') return e.key === 'ArrowLeft';
  if (key === 'ArrowRight') return e.key === 'ArrowRight';
  if (key === 'CapsLock') return e.key === 'CapsLock';
  if (key.startsWith('F') && key.length >= 2) return e.key === key.toUpperCase();
  return e.key.toLowerCase() === key.toLowerCase();
}

export function keyToDisplay(key: string): string {
  if (key === ' ') return 'Space';
  return key;
}

export const REMAP_ACTIONS: RemappableAction[] = [
  'jump', 'dash', 'punch', 'grab_left', 'grab_right',
  'drop_weapon', 'skill', 'ultimate', 'headbutt', 'block', 'crouch', 'wake_up', 'kick', 'haunt', 'emote',
];

export function actionToBonkimalsAction(action: RemappableAction): BonkimalsAction {
  switch (action) {
    case 'jump': return 'jump';
    case 'dash': return 'bump';
    case 'punch': return 'slap';
    case 'grab_left': return 'grab_left';
    case 'grab_right': return 'grab_right';
    case 'drop_weapon': return 'throw';
    case 'skill': return 'skill';
    case 'ultimate': return 'ultimate';
    case 'headbutt': return 'headbutt';
    case 'block': return 'headbutt';
    case 'crouch': return 'bump';
    case 'wake_up': return 'throw';
    case 'kick': return 'kick';
    case 'haunt': return 'haunt';
    case 'emote': return 'skill'; // not used for action, just toggles emote wheel
    default: return 'skill';
  }
}