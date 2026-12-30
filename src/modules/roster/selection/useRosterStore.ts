import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { resolveModeMeta } from '../rosterDisplayHelpers';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import { STAGES_DATA } from '@/engine/data/stagesData';
import type { MatchConfig } from '../roster.types';

/**
 * 選角與備戰編隊純狀態 Store（管理模式、關卡選擇、參戰槽位與焦點英雄預覽，與戰鬥實況完全解耦）。
 */
export const useRosterStore = defineStore('roster', () => {
  const matchConfig = ref<MatchConfig>({
    mode: 'stage',
    stageId: 'stage-01',
    slots: [
      { controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true },
      { controller: 'p2', heroId: 'frost', team: 'blue', isEnabled: false },
      { controller: 'ai', heroId: 'zephyr', team: 'blue', isEnabled: true },
      { controller: 'ai', heroId: 'volt', team: 'blue', isEnabled: false },
    ],
  });
  const activeSlotIdx = ref(0);

  const activeSlot = computed(
    () => matchConfig.value.slots[activeSlotIdx.value] ?? matchConfig.value.slots[0],
  );
  const activeRosterHero = computed(
    () => FIGHTER_ARCHETYPES[activeSlot.value?.heroId ?? 'chixiao'],
  );
  const selectedStage = computed(() => STAGES_DATA[matchConfig.value.stageId]);
  const modeMeta = computed(() => resolveModeMeta(matchConfig.value.mode));
  const canStartMatch = computed(() => {
    const activeSlots = matchConfig.value.slots.filter((slot) => slot.isEnabled);

    if (matchConfig.value.mode === 'vs') {
      return (
        activeSlots.some((slot) => slot.team === 'blue') &&
        activeSlots.some((slot) => slot.team === 'red')
      );
    }

    return activeSlots.length >= 1;
  });

  return {
    matchConfig,
    activeSlotIdx,
    activeSlot,
    activeRosterHero,
    selectedStage,
    modeMeta,
    canStartMatch,
  };
});
