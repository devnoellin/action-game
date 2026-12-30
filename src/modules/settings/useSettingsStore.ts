import { defineStore } from 'pinia';
import { ref } from 'vue';
import { DEFAULT_KEY_BINDINGS } from '@/engine/storage/keyBindings';
import type { DualKeyBindingsConfig, KeyCaptureTarget } from './settings.types';

/**
 * 遊戲操作鍵位、音效靜音開關與控制說明彈窗純狀態 Store（跨大廳、選角與戰鬥共用）。
 */
export const useSettingsStore = defineStore('settings', () => {
  const isControlsOpen = ref(false);
  const keyBindings = ref<DualKeyBindingsConfig>({
    p1: { ...DEFAULT_KEY_BINDINGS.p1 },
    p2: { ...DEFAULT_KEY_BINDINGS.p2 },
  });
  const keyBindingsVersion = ref(0);
  const capturingTarget = ref<KeyCaptureTarget | null>(null);
  const isMuted = ref(false);

  return {
    isControlsOpen,
    keyBindings,
    keyBindingsVersion,
    capturingTarget,
    isMuted,
  };
});
