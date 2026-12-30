import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import type { HeroId } from './title.types';

/**
 * 大廳畫面專屬純狀態 Store：焦點預覽英雄。
 */
export const useTitleStore = defineStore('title', () => {
  const focusedHeroId = ref<HeroId>('chixiao');

  const focusedHero = computed(() => FIGHTER_ARCHETYPES[focusedHeroId.value]);

  return {
    focusedHeroId,
    focusedHero,
  };
});
