import { computed, type Ref } from 'vue';
import { buildQuickControlsHint } from '../hud/battleHudHelpers';
import { useGameNavigationAction } from '@/modules/navigation/useGameNavigationAction';
import { useGameNavigationStore } from '@/modules/navigation/useGameNavigationStore';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { useBattleSession } from './useBattleSession';
import { useBattleStore } from './useBattleStore';

/**
 * 戰鬥模組對外 Action 外觀層：統一協調戰鬥引擎場次、暫停控制與跨畫面導覽。
 */
export function useBattleAction(canvasHostRef: Ref<HTMLElement | null>) {
  const battleStore = useBattleStore();
  const settingsStore = useSettingsStore();
  const navigationStore = useGameNavigationStore();
  const navigationAction = useGameNavigationAction();
  const session = useBattleSession(canvasHostRef);
  const isBattlePlayingActive = computed(
    () => Boolean(battleStore.hud && battleStore.hud.outcome === 'playing' && !battleStore.isPaused),
  );
  const isTouchControlsVisible = computed(
    () => isBattlePlayingActive.value && !settingsStore.isControlsOpen,
  );
  const quickControlsHint = computed(() => buildQuickControlsHint(settingsStore.keyBindings.p1));

  function togglePause(): void {
    battleStore.isPaused = !battleStore.isPaused;
  }

  function resumeBattle(): void {
    battleStore.isPaused = false;
  }

  function restartBattle(): void {
    session.handleRestart();
  }

  function advanceToNextStage(): void {
    session.handleNextStage();
  }

  function returnToRoster(): void {
    battleStore.isPaused = false;
    navigationAction.openRoster(navigationStore.activeMatchConfig.mode);
  }

  function returnToTitle(): void {
    battleStore.isPaused = false;
    navigationAction.goToTitle();
  }

  function sendVirtualInput(virtualCode: string, isPressed: boolean): void {
    session.handleVirtualInput(virtualCode, isPressed);
  }

  return {
    isBattlePlayingActive,
    isTouchControlsVisible,
    quickControlsHint,
    togglePause,
    resumeBattle,
    restartBattle,
    advanceToNextStage,
    returnToRoster,
    returnToTitle,
    sendVirtualInput,
  };
}
