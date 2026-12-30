import { reactive, watch } from 'vue';
import type { WorldHudSnapshot } from '@/engine/types';
import { stepLagHp } from './battleHudHelpers';

/**
 * 追蹤每位角色的延遲白條血量（經典格鬥受擊扣血殘影回饋）。
 */
export function useBattleHudLag(
  getFighters: () => WorldHudSnapshot['fighters'],
): Record<string, number> {
  const lagHpMap = reactive<Record<string, number>>({});

  watch(
    getFighters,
    (fighters) => {
      for (const fighter of fighters) {
        lagHpMap[fighter.uid] = stepLagHp(lagHpMap[fighter.uid], fighter.hp);
      }
    },
    { immediate: true },
  );

  return lagHpMap;
}
