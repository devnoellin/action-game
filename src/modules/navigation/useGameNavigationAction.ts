import { STAGE_ORDER } from '@/engine/data/stagesData';
import type { GameMode, MatchConfig } from '@/engine/types';
import { useGameNavigationStore } from './useGameNavigationStore';

function cloneMatchConfig(config: MatchConfig): MatchConfig {
  return {
    mode: config.mode,
    stageId: config.stageId,
    slots: config.slots.map((slot) => ({ ...slot })),
  };
}

/**
 * 協調全站畫面切換（大廳／選角／戰鬥）與過關推進下一關之導覽行為。
 */
export function useGameNavigationAction() {
  const navigationStore = useGameNavigationStore();

  function goToTitle(): void {
    navigationStore.screen = 'title';
  }

  function openRoster(mode: GameMode): void {
    navigationStore.requestedRosterMode = mode;
    navigationStore.screen = 'roster';
  }

  function launchBattle(config: MatchConfig): void {
    navigationStore.activeMatchConfig = cloneMatchConfig(config);
    navigationStore.screen = 'battle';
  }

  function advanceActiveStage(): boolean {
    const currentIdx = STAGE_ORDER.indexOf(navigationStore.activeMatchConfig.stageId);
    const nextStageId = currentIdx >= 0 ? STAGE_ORDER[currentIdx + 1] : undefined;

    if (!nextStageId) {
      return false;
    }
    navigationStore.activeMatchConfig = {
      ...navigationStore.activeMatchConfig,
      stageId: nextStageId,
    };

    return true;
  }

  return {
    goToTitle,
    openRoster,
    launchBattle,
    advanceActiveStage,
  };
}
