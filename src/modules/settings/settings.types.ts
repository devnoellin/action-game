import type { ActionKeySlot, DualKeyBindingsConfig } from '@/engine/storage/keyBindings';

export type SettingsPlayerSide = 'p1' | 'p2';

export interface KeyCaptureTarget {
  player: SettingsPlayerSide;
  slot: ActionKeySlot;
}

export type { ActionKeySlot, DualKeyBindingsConfig };
