import { loadLocalRecords } from '@/engine/storage/localRecords';
import { useRecordsStore } from './useRecordsStore';

/**
 * 協調本機戰績紀錄載入與戰績彈窗開關。
 */
export function useRecordsAction() {
  const recordsStore = useRecordsStore();

  function refreshRecords(): void {
    recordsStore.records = loadLocalRecords();
  }

  function openRecords(): void {
    refreshRecords();
    recordsStore.isRecordsOpen = true;
  }

  function closeRecords(): void {
    recordsStore.isRecordsOpen = false;
  }

  return {
    refreshRecords,
    openRecords,
    closeRecords,
  };
}
