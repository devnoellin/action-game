import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import {
  buildBattleResultSummary,
  formatBattleClock,
  resolveCameraProgressWidth,
  resolveComboRankTitle,
} from '../hud/battleHudHelpers';
import type { WorldHudSnapshot } from '../battle.types';

/**
 * 戰鬥舞台專屬純狀態 Store：僅持有即時 HUD 快照、暫停與素材載入旗標及衍生戰報摘要。
 */
export const useBattleStore = defineStore('battle', () => {
  const hud = shallowRef<WorldHudSnapshot | null>(null);
  const isPaused = ref(false);
  const isLoadingAssets = ref(false);

  const resultSummary = computed(() => (hud.value ? buildBattleResultSummary(hud.value) : null));
  const formattedTime = computed(() => formatBattleClock(hud.value?.elapsedSeconds ?? 0));
  const comboRankTitle = computed(() => resolveComboRankTitle(hud.value?.comboCount ?? 0));
  const cameraProgressWidth = computed(() =>
    resolveCameraProgressWidth(hud.value?.cameraProgress ?? 0),
  );

  return {
    hud,
    isPaused,
    isLoadingAssets,
    resultSummary,
    formattedTime,
    comboRankTitle,
    cameraProgressWidth,
  };
});
