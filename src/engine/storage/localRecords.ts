import type { StageId } from '@/engine/types';

export interface LocalGameRecords {
  stagesCleared: StageId[];
  bestSurvivalWave: number;
  totalWins: number;
  totalKoCount: number;
  isMuted: boolean;
}

const STORAGE_KEY = 'little_brawlers_records_v1';

const DEFAULT_RECORDS: LocalGameRecords = {
  stagesCleared: [],
  bestSurvivalWave: 0,
  totalWins: 0,
  totalKoCount: 0,
  isMuted: false,
};

export function loadLocalRecords(): LocalGameRecords {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_RECORDS };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return { ...DEFAULT_RECORDS };
    }
    const parsed = JSON.parse(raw) as Partial<LocalGameRecords>;

    return {
      stagesCleared: Array.isArray(parsed.stagesCleared) ? parsed.stagesCleared : [],
      bestSurvivalWave: typeof parsed.bestSurvivalWave === 'number' ? parsed.bestSurvivalWave : 0,
      totalWins: typeof parsed.totalWins === 'number' ? parsed.totalWins : 0,
      totalKoCount: typeof parsed.totalKoCount === 'number' ? parsed.totalKoCount : 0,
      isMuted: Boolean(parsed.isMuted),
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function saveLocalRecords(records: LocalGameRecords): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    /* 隱私瀏覽無儲存空間時忽略寫入失敗 */
  }
}

export function recordKoInStorage(): LocalGameRecords {
  const current = loadLocalRecords();

  current.totalKoCount += 1;
  saveLocalRecords(current);

  return current;
}

export function recordStageClearInStorage(stageId: StageId): LocalGameRecords {
  const current = loadLocalRecords();

  if (!current.stagesCleared.includes(stageId)) {
    current.stagesCleared.push(stageId);
  }
  current.totalWins += 1;
  saveLocalRecords(current);

  return current;
}

export function recordSurvivalWaveInStorage(wave: number): LocalGameRecords {
  const current = loadLocalRecords();

  if (wave > current.bestSurvivalWave) {
    current.bestSurvivalWave = wave;
    saveLocalRecords(current);
  }

  return current;
}

export function saveMutedStateInStorage(isMuted: boolean): LocalGameRecords {
  const current = loadLocalRecords();

  current.isMuted = isMuted;
  saveLocalRecords(current);

  return current;
}
