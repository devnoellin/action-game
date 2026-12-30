import { useGameNavigationAction } from '@/modules/navigation/useGameNavigationAction';
import { prefetchStageBackdropImages } from '@/engine/assets/artPaths';
import type {
  GameMode,
  HeroId,
  RosterSlotConfig,
  StageId,
  TeamId,
  VsPresetKey,
} from '../roster.types';
import { useRosterStore } from './useRosterStore';

function createDefaultSlots(mode: GameMode): RosterSlotConfig[] {
  if (mode === 'vs') {
    return [
      { controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true },
      { controller: 'ai', heroId: 'frost', team: 'blue', isEnabled: true },
      { controller: 'p2', heroId: 'zephyr', team: 'red', isEnabled: false },
      { controller: 'ai', heroId: 'zephyr', team: 'red', isEnabled: true },
      { controller: 'ai', heroId: 'volt', team: 'red', isEnabled: true },
      { controller: 'ai', heroId: 'chixiao', team: 'blue', isEnabled: false },
    ];
  }

  return [
    { controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true },
    { controller: 'p2', heroId: 'frost', team: 'blue', isEnabled: false },
    { controller: 'ai', heroId: 'zephyr', team: 'blue', isEnabled: true },
    { controller: 'ai', heroId: 'volt', team: 'blue', isEnabled: false },
  ];
}

function buildVsPresetSlots(preset: VsPresetKey, p1Hero: HeroId): RosterSlotConfig[] {
  if (preset === '1v1') {
    return [
      { controller: 'p1', heroId: p1Hero, team: 'blue', isEnabled: true },
      { controller: 'ai', heroId: 'frost', team: 'blue', isEnabled: false },
      { controller: 'p2', heroId: 'zephyr', team: 'red', isEnabled: false },
      { controller: 'ai', heroId: 'zephyr', team: 'red', isEnabled: true },
      { controller: 'ai', heroId: 'volt', team: 'red', isEnabled: false },
      { controller: 'ai', heroId: 'chixiao', team: 'blue', isEnabled: false },
    ];
  }
  if (preset === '2v2') {
    const slots = createDefaultSlots('vs');
    const firstSlot = slots[0];

    if (firstSlot) {
      firstSlot.heroId = p1Hero;
    }

    return slots;
  }
  if (preset === 'p1p2') {
    return [
      { controller: 'p1', heroId: p1Hero, team: 'blue', isEnabled: true },
      { controller: 'ai', heroId: 'frost', team: 'blue', isEnabled: false },
      { controller: 'p2', heroId: 'frost', team: 'red', isEnabled: true },
      { controller: 'ai', heroId: 'zephyr', team: 'red', isEnabled: false },
      { controller: 'ai', heroId: 'volt', team: 'red', isEnabled: false },
      { controller: 'ai', heroId: 'chixiao', team: 'blue', isEnabled: false },
    ];
  }

  return [
    { controller: 'p1', heroId: p1Hero, team: 'blue', isEnabled: true },
    { controller: 'ai', heroId: 'frost', team: 'blue', isEnabled: true },
    { controller: 'p2', heroId: 'zephyr', team: 'blue', isEnabled: false },
    { controller: 'ai', heroId: 'zephyr', team: 'red', isEnabled: true },
    { controller: 'ai', heroId: 'volt', team: 'red', isEnabled: true },
    { controller: 'ai', heroId: 'chixiao', team: 'blue', isEnabled: true },
  ];
}

function toggleSlotEnabled(slots: RosterSlotConfig[], index: number): void {
  if (index === 0) {
    return;
  }
  const slot = slots[index];

  if (slot) {
    slot.isEnabled = !slot.isEnabled;
  }
}

/**
 * 協調選角備戰流程：模式初始化、隊伍槽位調整、戰場底圖預載、啟動對戰與返回大廳。
 */
export function useRosterAction() {
  const rosterStore = useRosterStore();
  const navigationAction = useGameNavigationAction();

  function initializeRoster(mode: GameMode): void {
    rosterStore.matchConfig = {
      mode,
      stageId: mode === 'stage' ? 'stage-01' : rosterStore.matchConfig.stageId,
      slots: createDefaultSlots(mode),
    };
    rosterStore.activeSlotIdx = 0;
    prefetchStageBackdropImages(rosterStore.matchConfig.stageId);
  }

  function selectSlot(index: number): void {
    const slot = rosterStore.matchConfig.slots[index];

    if (!slot) {
      return;
    }
    if (!slot.isEnabled) {
      toggleSlotEnabled(rosterStore.matchConfig.slots, index);
    }
    rosterStore.activeSlotIdx = index;
  }

  function removeSlot(index: number): void {
    if (index === 0) {
      return;
    }
    toggleSlotEnabled(rosterStore.matchConfig.slots, index);
    if (rosterStore.activeSlotIdx === index) {
      rosterStore.activeSlotIdx = 0;
    }
  }

  function toggleSlotTeam(index: number): void {
    const slot = rosterStore.matchConfig.slots[index];

    if (slot && rosterStore.matchConfig.mode === 'vs') {
      const next: TeamId = slot.team === 'blue' ? 'red' : 'blue';

      slot.team = next;
    }
  }

  function selectHeroForActiveSlot(heroId: HeroId): void {
    const slot = rosterStore.matchConfig.slots[rosterStore.activeSlotIdx];

    if (slot) {
      slot.heroId = heroId;
    }
  }

  function applyVsPreset(preset: VsPresetKey): void {
    if (rosterStore.matchConfig.mode !== 'vs') {
      return;
    }
    const p1Hero = rosterStore.matchConfig.slots[0]?.heroId ?? 'chixiao';

    rosterStore.matchConfig.slots = buildVsPresetSlots(preset, p1Hero);
    rosterStore.activeSlotIdx = 0;
  }

  function selectStage(stageId: StageId): void {
    rosterStore.matchConfig.stageId = stageId;
    prefetchStageBackdropImages(stageId);
  }

  function startMatch(): void {
    if (!rosterStore.canStartMatch) {
      return;
    }
    navigationAction.launchBattle(rosterStore.matchConfig);
  }

  function returnToTitle(): void {
    navigationAction.goToTitle();
  }

  return {
    initializeRoster,
    selectSlot,
    removeSlot,
    toggleSlotTeam,
    selectHeroForActiveSlot,
    applyVsPreset,
    selectStage,
    startMatch,
    returnToTitle,
  };
}
