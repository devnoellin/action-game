import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { GameMode, MatchConfig } from '@/engine/types';

export type ScreenRoute = 'title' | 'roster' | 'battle';

/**
 * 全站頂層畫面導覽與跨畫面對戰設定交接狀態（純狀態 Store，變更統一由 useGameNavigationAction 協調）。
 */
export const useGameNavigationStore = defineStore('gameNavigation', () => {
  const screen = ref<ScreenRoute>('title');
  const requestedRosterMode = ref<GameMode>('stage');
  const activeMatchConfig = ref<MatchConfig>({
    mode: 'stage',
    stageId: 'stage-01',
    slots: [
      { controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true },
      { controller: 'p2', heroId: 'frost', team: 'blue', isEnabled: false },
      { controller: 'ai', heroId: 'zephyr', team: 'blue', isEnabled: true },
      { controller: 'ai', heroId: 'volt', team: 'blue', isEnabled: false },
    ],
  });

  return {
    screen,
    requestedRosterMode,
    activeMatchConfig,
  };
});
