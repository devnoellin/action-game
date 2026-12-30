import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { LocalGameRecords, StageId } from './records.types';

/**
 * 本機戰績紀錄彈窗專屬純狀態 Store：彈窗開關、本機戰績資料與已通關關卡集合。
 */
export const useRecordsStore = defineStore('records', () => {
  const isRecordsOpen = ref(false);
  const records = ref<LocalGameRecords>({
    stagesCleared: [],
    bestSurvivalWave: 0,
    totalWins: 0,
    totalKoCount: 0,
    isMuted: false,
  });

  const clearedStageSet = computed(() => new Set<StageId>(records.value.stagesCleared));

  return {
    isRecordsOpen,
    records,
    clearedStageSet,
  };
});
