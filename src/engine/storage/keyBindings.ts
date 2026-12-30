export type ActionKeySlot =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'attack'
  | 'ranged'
  | 'jump'
  | 'defend';

export type PlayerKeyConfig = Record<ActionKeySlot, string>;

export interface DualKeyBindingsConfig {
  p1: PlayerKeyConfig;
  p2: PlayerKeyConfig;
}

export const ACTION_KEY_SLOTS: ActionKeySlot[] = [
  'up',
  'down',
  'left',
  'right',
  'attack',
  'ranged',
  'jump',
  'defend',
];

export const ACTION_SLOT_LABEL_KEYS: Record<ActionKeySlot, string> = {
  up: 'controls.slots.up',
  down: 'controls.slots.down',
  left: 'controls.slots.left',
  right: 'controls.slots.right',
  attack: 'controls.slots.attack',
  ranged: 'controls.slots.ranged',
  jump: 'controls.slots.jump',
  defend: 'controls.slots.defend',
};

export const DEFAULT_KEY_BINDINGS: DualKeyBindingsConfig = {
  p1: {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    attack: 'KeyJ',
    ranged: 'KeyU',
    jump: 'KeyK',
    defend: 'KeyL',
  },
  p2: {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    attack: 'Numpad1',
    ranged: 'Numpad4',
    jump: 'Numpad2',
    defend: 'Numpad3',
  },
};

const KEY_BINDINGS_STORAGE_KEY = 'wulin_brawl_keybindings_v1';

const SPECIAL_KEY_LABELS: Record<string, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Space: 'Space',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  ShiftLeft: 'L-Shift',
  ShiftRight: 'R-Shift',
  ControlLeft: 'L-Ctrl',
  ControlRight: 'R-Ctrl',
  Enter: 'Enter',
};

function cloneDefaults(): DualKeyBindingsConfig {
  return {
    p1: { ...DEFAULT_KEY_BINDINGS.p1 },
    p2: { ...DEFAULT_KEY_BINDINGS.p2 },
  };
}

function sanitizePlayerConfig(
  raw: Partial<PlayerKeyConfig> | undefined,
  fallback: PlayerKeyConfig,
): PlayerKeyConfig {
  const sanitized: PlayerKeyConfig = { ...fallback };

  if (!raw || typeof raw !== 'object') {
    return sanitized;
  }
  for (const slot of ACTION_KEY_SLOTS) {
    const candidate = raw[slot];

    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      sanitized[slot] = candidate.trim();
    }
  }

  return sanitized;
}

export function loadKeyBindings(): DualKeyBindingsConfig {
  if (typeof window === 'undefined') {
    return cloneDefaults();
  }

  try {
    const raw = window.localStorage.getItem(KEY_BINDINGS_STORAGE_KEY);

    if (!raw) {
      return cloneDefaults();
    }
    const parsed = JSON.parse(raw) as Partial<DualKeyBindingsConfig>;

    return {
      p1: sanitizePlayerConfig(parsed.p1, DEFAULT_KEY_BINDINGS.p1),
      p2: sanitizePlayerConfig(parsed.p2, DEFAULT_KEY_BINDINGS.p2),
    };
  } catch {
    return cloneDefaults();
  }
}

export function saveKeyBindings(config: DualKeyBindingsConfig): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(KEY_BINDINGS_STORAGE_KEY, JSON.stringify(config));
  } catch {
    /* 隱私瀏覽無儲存空間時忽略寫入失敗 */
  }
}

export function formatKeyCodeLabel(code: string): string {
  if (SPECIAL_KEY_LABELS[code]) {
    return SPECIAL_KEY_LABELS[code];
  }
  if (code.startsWith('Key') && code.length === 4) {
    return code.slice(3);
  }
  if (code.startsWith('Digit') && code.length === 6) {
    return code.slice(5);
  }
  if (code.startsWith('Numpad')) {
    return `Num ${code.slice(6)}`;
  }

  return code;
}
