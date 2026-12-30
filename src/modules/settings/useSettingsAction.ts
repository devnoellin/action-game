import { toggleLocale as toggleAppLocale } from '@/core/i18n';
import { arcadeAudio } from '@/engine/core/audioSynth';
import {
  DEFAULT_KEY_BINDINGS,
  loadKeyBindings,
  saveKeyBindings,
} from '@/engine/storage/keyBindings';
import { loadLocalRecords, saveMutedStateInStorage } from '@/engine/storage/localRecords';
import type { ActionKeySlot, DualKeyBindingsConfig, SettingsPlayerSide } from './settings.types';
import { useSettingsStore } from './useSettingsStore';

let activeCaptureHandler: ((event: KeyboardEvent) => void) | null = null;

function buildDefaultKeyBindings(): DualKeyBindingsConfig {
  return {
    p1: { ...DEFAULT_KEY_BINDINGS.p1 },
    p2: { ...DEFAULT_KEY_BINDINGS.p2 },
  };
}

function buildUpdatedKeyBindings(
  current: DualKeyBindingsConfig,
  player: SettingsPlayerSide,
  slot: ActionKeySlot,
  code: string,
): DualKeyBindingsConfig {
  return {
    p1: { ...current.p1 },
    p2: { ...current.p2 },
    [player]: {
      ...current[player],
      [slot]: code,
    },
  };
}

function applyKeyBindings(
  settingsStore: ReturnType<typeof useSettingsStore>,
  nextBindings: DualKeyBindingsConfig,
  shouldPersist: boolean,
): void {
  settingsStore.keyBindings = nextBindings;
  settingsStore.keyBindingsVersion += 1;
  if (shouldPersist) {
    saveKeyBindings(nextBindings);
  }
}

/**
 * 協調操作說明彈窗開關、鍵盤按鍵擷取監聽、音效靜音切換與自訂鍵位持久化。
 */
export function useSettingsAction() {
  const settingsStore = useSettingsStore();

  function hydrateSettings(): void {
    applyKeyBindings(settingsStore, loadKeyBindings(), false);
    settingsStore.isMuted = loadLocalRecords().isMuted;
    arcadeAudio.setMuted(settingsStore.isMuted);
  }

  function isCapturing(player: SettingsPlayerSide, slot: ActionKeySlot): boolean {
    return (
      settingsStore.capturingTarget?.player === player &&
      settingsStore.capturingTarget?.slot === slot
    );
  }

  function stopCapture(): void {
    settingsStore.capturingTarget = null;
    if (activeCaptureHandler) {
      window.removeEventListener('keydown', activeCaptureHandler, true);
      activeCaptureHandler = null;
    }
  }

  function handleCaptureKeyDown(event: KeyboardEvent): void {
    const target = settingsStore.capturingTarget;

    if (!target) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    if (event.code === 'Escape') {
      stopCapture();

      return;
    }

    applyKeyBindings(
      settingsStore,
      buildUpdatedKeyBindings(settingsStore.keyBindings, target.player, target.slot, event.code),
      true,
    );
    stopCapture();
  }

  function startCapture(player: SettingsPlayerSide, slot: ActionKeySlot): void {
    stopCapture();
    settingsStore.capturingTarget = { player, slot };
    activeCaptureHandler = handleCaptureKeyDown;
    window.addEventListener('keydown', activeCaptureHandler, true);
  }

  function openControls(): void {
    settingsStore.isControlsOpen = true;
  }

  function closeControls(): void {
    stopCapture();
    settingsStore.isControlsOpen = false;
  }

  function resetKeyBindings(): void {
    stopCapture();
    applyKeyBindings(settingsStore, buildDefaultKeyBindings(), true);
  }

  function toggleMute(): void {
    const isNextMuted = !settingsStore.isMuted;

    settingsStore.isMuted = isNextMuted;
    arcadeAudio.setMuted(isNextMuted);
    saveMutedStateInStorage(isNextMuted);
  }

  function toggleLocale(): void {
    toggleAppLocale();
  }

  return {
    hydrateSettings,
    isCapturing,
    openControls,
    closeControls,
    startCapture,
    stopCapture,
    resetKeyBindings,
    toggleMute,
    toggleLocale,
  };
}
