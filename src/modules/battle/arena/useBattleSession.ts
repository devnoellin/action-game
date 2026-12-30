import { onMounted, onUnmounted, watch, type Ref } from 'vue';
import { useGameNavigationAction } from '@/modules/navigation/useGameNavigationAction';
import { useGameNavigationStore } from '@/modules/navigation/useGameNavigationStore';
import { preloadMatchTextures } from '@/engine/assets/artManifest';
import { DualInputManager } from '@/engine/core/inputBuffer';
import { GameWorld } from '@/engine/stage/gameWorld';
import { PixiStageRenderer } from '@/engine/stage/pixiStageRenderer';
import {
  recordKoInStorage,
  recordStageClearInStorage,
  recordSurvivalWaveInStorage,
} from '@/engine/storage/localRecords';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import type { BattleLoopState } from '../battle.types';
import { useBattleStore } from './useBattleStore';

const TARGET_FPS = 60;
const FIXED_DT = 1 / TARGET_FPS;
const MAX_FRAME_DT = 0.05;
const MS_PER_SECOND = 1000;
const HUD_SYNC_INTERVAL_SEC = 0.05;

function syncRecordsOnFinish(
  navigationStore: ReturnType<typeof useGameNavigationStore>,
  state: BattleLoopState,
  outcome: 'playing' | 'victory' | 'defeat' | 'stage_clear',
  survivalWave: number,
): void {
  if (state.hasRecordedOutcome || outcome === 'playing') {
    return;
  }
  state.hasRecordedOutcome = true;

  if (outcome === 'stage_clear' || outcome === 'victory') {
    recordStageClearInStorage(navigationStore.activeMatchConfig.stageId);
  }
  if (navigationStore.activeMatchConfig.mode === 'survival') {
    recordSurvivalWaveInStorage(survivalWave);
  }
}

function stepBattleFrame(
  nowMs: number,
  state: BattleLoopState,
  battleStore: ReturnType<typeof useBattleStore>,
  navigationStore: ReturnType<typeof useGameNavigationStore>,
  settingsStore: ReturnType<typeof useSettingsStore>,
  inputManager: DualInputManager,
  renderer: PixiStageRenderer,
): void {
  if (!state.world) {
    return;
  }

  const rawDt = Math.min(MAX_FRAME_DT, Math.max(0, (nowMs - state.lastFrameMs) / MS_PER_SECOND));

  state.lastFrameMs = nowMs;

  if (battleStore.isPaused || settingsStore.isControlsOpen) {
    if (!state.hasRenderedFrozenFrame) {
      renderer.render(state.world, true);
      state.hasRenderedFrozenFrame = true;
    }

    return;
  }

  state.hasRenderedFrozenFrame = false;
  inputManager.pollGamepads(nowMs);

  state.accumulator += rawDt;
  while (state.accumulator >= FIXED_DT) {
    state.world.step(FIXED_DT, inputManager);
    state.accumulator -= FIXED_DT;
  }

  state.hudSyncTimer += rawDt;
  if (state.hudSyncTimer >= HUD_SYNC_INTERVAL_SEC) {
    state.hudSyncTimer = 0;
    const snapshot = state.world.getHudSnapshot();

    battleStore.hud = snapshot;
    syncRecordsOnFinish(navigationStore, state, snapshot.outcome, snapshot.survivalWave);
  }

  renderer.render(state.world, false);
}

async function mountWorldInstance(
  state: BattleLoopState,
  battleStore: ReturnType<typeof useBattleStore>,
  navigationStore: ReturnType<typeof useGameNavigationStore>,
  canvasHostRef: Ref<HTMLElement | null>,
  renderer: PixiStageRenderer,
  scheduleLoop: () => void,
): Promise<void> {
  if (state.rafId) {
    cancelAnimationFrame(state.rafId);
    state.rafId = 0;
  }
  state.world = null;
  battleStore.isPaused = false;
  battleStore.hud = null;
  battleStore.isLoadingAssets = true;
  await preloadMatchTextures(navigationStore.activeMatchConfig);
  if (state.isDisposed) {
    return;
  }
  battleStore.isLoadingAssets = false;

  const host = canvasHostRef.value;

  if (!host) {
    return;
  }
  await renderer.mount(host);
  if (state.isDisposed) {
    renderer.destroy();

    return;
  }

  state.hasRecordedOutcome = false;
  state.hasRenderedFrozenFrame = false;
  state.world = new GameWorld(navigationStore.activeMatchConfig, () => {
    recordKoInStorage();
  });
  battleStore.hud = state.world.getHudSnapshot();
  renderer.render(state.world, false);

  state.lastFrameMs = performance.now();
  state.accumulator = 0;
  state.hudSyncTimer = 0;
  scheduleLoop();
}

function createInitialBattleLoopState(): BattleLoopState {
  return {
    world: null,
    rafId: 0,
    lastFrameMs: 0,
    accumulator: 0,
    hudSyncTimer: 0,
    hasRecordedOutcome: false,
    hasRenderedFrozenFrame: false,
    isDisposed: false,
  };
}

export function useBattleSession(canvasHostRef: Ref<HTMLElement | null>) {
  const battleStore = useBattleStore();
  const navigationStore = useGameNavigationStore();
  const navigationAction = useGameNavigationAction();
  const settingsStore = useSettingsStore();
  const inputManager = new DualInputManager();

  inputManager.applyKeyBindings(settingsStore.keyBindings);
  const renderer = new PixiStageRenderer();
  const state = createInitialBattleLoopState();

  watch(
    () => settingsStore.keyBindingsVersion,
    () => {
      inputManager.applyKeyBindings(settingsStore.keyBindings);
    },
  );

  function loop(nowMs: number): void {
    if (state.isDisposed) {
      return;
    }
    state.rafId = requestAnimationFrame(loop);
    stepBattleFrame(nowMs, state, battleStore, navigationStore, settingsStore, inputManager, renderer);
  }

  function startWorldInstance(): Promise<void> {
    return mountWorldInstance(state, battleStore, navigationStore, canvasHostRef, renderer, () => {
      state.rafId = requestAnimationFrame(loop);
    });
  }

  function handleRestart(): void {
    battleStore.isPaused = false;
    void startWorldInstance();
  }

  function handleNextStage(): void {
    if (navigationAction.advanceActiveStage()) {
      void startWorldInstance();
    }
  }

  function handleGlobalKey(event: KeyboardEvent): void {
    if (
      event.code === 'Escape' &&
      !settingsStore.isControlsOpen &&
      battleStore.hud?.outcome === 'playing'
    ) {
      battleStore.isPaused = !battleStore.isPaused;
    }
  }

  function handleVisibilityChange(): void {
    if (document.hidden && battleStore.hud?.outcome === 'playing' && !battleStore.isPaused) {
      battleStore.isPaused = true;
    }
  }

  function handleVirtualInput(virtualCode: string, isPressed: boolean): void {
    inputManager.setVirtualP1Input(virtualCode, isPressed);
  }

  onMounted(() => {
    state.isDisposed = false;
    inputManager.attach();
    window.addEventListener('keydown', handleGlobalKey);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    void startWorldInstance();
  });

  onUnmounted(() => {
    state.isDisposed = true;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    inputManager.detach();
    window.removeEventListener('keydown', handleGlobalKey);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    renderer.destroy();
    state.world = null;
  });

  return {
    handleRestart,
    handleNextStage,
    handleVirtualInput,
  };
}
