import { useGameNavigationAction } from '@/modules/navigation/useGameNavigationAction';
import type { GameMode, HeroId } from './title.types';
import { useTitleStore } from './useTitleStore';

/**
 * 協調大廳模式導覽與英雄預覽焦點切換。
 */
export function useTitleAction() {
  const titleStore = useTitleStore();
  const navigationAction = useGameNavigationAction();

  function focusHero(heroId: HeroId): void {
    titleStore.focusedHeroId = heroId;
  }

  function enterModeRoster(mode: GameMode): void {
    navigationAction.openRoster(mode);
  }

  return {
    focusHero,
    enterModeRoster,
  };
}
