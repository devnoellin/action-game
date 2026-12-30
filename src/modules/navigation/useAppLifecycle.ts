import { watch, type WatchStopHandle } from 'vue';
import { arcadeBgm, type BgmTrackMode } from '@/engine/core/bgmSynth';
import { useBattleStore } from '@/modules/battle/arena/useBattleStore';
import { useRecordsAction } from '@/modules/records/useRecordsAction';
import { useSettingsAction } from '@/modules/settings/useSettingsAction';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { useGameNavigationStore } from './useGameNavigationStore';

function resolveBgmTrack(screen: string, isPaused: boolean, isMuted: boolean): BgmTrackMode {
  if (isMuted) {
    return 'silent';
  }
  if (screen === 'battle') {
    return isPaused ? 'silent' : 'battle';
  }

  return 'menu';
}

/**
 * 協調頂層 App 外殼初始化、全域背景音樂曲目同步與手勢音訊解鎖（生命週期由 App.vue 註冊呼叫）。
 */
export function useAppLifecycle() {
  const navigationStore = useGameNavigationStore();
  const battleStore = useBattleStore();
  const settingsStore = useSettingsStore();
  const settingsAction = useSettingsAction();
  const recordsAction = useRecordsAction();
  let releaseBgmListeners: (() => void) | null = null;
  let stopBgmWatch: WatchStopHandle | null = null;

  settingsAction.hydrateSettings();
  recordsAction.refreshRecords();

  const syncBgmTrack = (): void => {
    const nextTrack = resolveBgmTrack(
      navigationStore.screen,
      battleStore.isPaused,
      settingsStore.isMuted,
    );

    arcadeBgm.setTrack(nextTrack);
    arcadeBgm.syncPlaybackState();
  };

  function initApp(): void {
    if (stopBgmWatch) {
      stopBgmWatch();
    }
    stopBgmWatch = watch(
      [() => navigationStore.screen, () => battleStore.isPaused, () => settingsStore.isMuted],
      syncBgmTrack,
      { immediate: true },
    );
    releaseBgmListeners = arcadeBgm.bindGestureUnlock();
    arcadeBgm.setTrack(
      resolveBgmTrack(navigationStore.screen, battleStore.isPaused, settingsStore.isMuted),
    );
  }

  function cleanupApp(): void {
    if (stopBgmWatch) {
      stopBgmWatch();
      stopBgmWatch = null;
    }
    if (releaseBgmListeners) {
      releaseBgmListeners();
      releaseBgmListeners = null;
    }
  }

  return {
    navigationStore,
    settingsStore,
    settingsAction,
    initApp,
    cleanupApp,
  };
}
