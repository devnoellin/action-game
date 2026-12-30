<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from '@/core/i18n';
import { splitCommandTokens } from '@/core/utils/commandTokens';
import { SHOWCASE_BG_PATHS, SPRITE_ART_PATHS } from '@/engine/assets/artPaths';
import type { FighterArchetype, HeroId } from '@/engine/types';
import { STAT_SEGMENTS, buildHeroStatBars } from '../rosterDisplayHelpers';
import { useHeroAuraCanvas } from './useHeroAuraCanvas';

const props = defineProps<{
  hero: FighterArchetype;
}>();

const SHOWCASE_BG_ENTRIES: Array<{ id: HeroId; src: string }> = [
  { id: 'chixiao', src: SHOWCASE_BG_PATHS.chixiao },
  { id: 'frost', src: SHOWCASE_BG_PATHS.frost },
  { id: 'zephyr', src: SHOWCASE_BG_PATHS.zephyr },
  { id: 'volt', src: SHOWCASE_BG_PATHS.volt },
];

const { t } = useI18n();
const auraCanvasRef = ref<HTMLCanvasElement | null>(null);
const heroStats = computed(() => buildHeroStatBars(props.hero));

useHeroAuraCanvas(auraCanvasRef, () => props.hero.id);
</script>

<template>
  <div class="arcade-panel p-1.5 sm:p-2">
    <div class="relative overflow-hidden rounded-lg">
      <!-- 底層：四象手繪專屬場景＋地面圖層（自然羽化銜接右側深色面板） -->
      <div
        class="showcase-bg-mask pointer-events-none absolute inset-y-0 left-0 z-0 w-full overflow-hidden sm:w-[44%]"
        aria-hidden="true"
      >
        <img
          v-for="bgItem in SHOWCASE_BG_ENTRIES"
          :key="bgItem.id"
          :src="bgItem.src"
          alt=""
          decoding="async"
          class="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300"
          :class="bgItem.id === hero.id ? 'opacity-90' : 'opacity-0'"
        />
        <div
          class="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#0b101b]/90 via-[#0b101b]/42 to-transparent"
        />
      </div>

      <!-- 中層：WebGL GLSL 半透明四象氣場＋曜石玻璃青銅石台 -->
      <canvas
        ref="auraCanvasRef"
        class="pointer-events-none absolute inset-0 z-[5] h-full w-full"
        aria-hidden="true"
      />

      <div class="relative z-10 grid items-center gap-4 sm:grid-cols-12">
        <!-- 立繪石台 -->
        <div class="flex flex-col items-center sm:col-span-4">
          <div class="relative flex h-[116px] w-full items-end justify-center pb-1">
            <img
              :src="SPRITE_ART_PATHS[hero.id].attack"
              :alt="t(hero.nameKey)"
              decoding="async"
              class="animate-hero-breathe relative z-10 h-[108px] w-[108px] object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.85)]"
            />
          </div>
          <div class="mt-3.5 text-center">
            <div class="flex flex-wrap items-center justify-center gap-1.5">
              <span class="font-serif text-lg font-black tracking-wide text-ink-primary">
                {{ t(hero.nameKey) }}
              </span>
              <span
                class="rounded border border-champagne/45 bg-champagne/15 px-1.5 py-0.5 text-[10px] font-bold text-champagne-soft"
              >
                {{ t(hero.titleKey) }}
              </span>
            </div>
            <div class="mt-0.5 text-[11px] text-ink-secondary">{{ t(hero.combatRoleKey) }}</div>
          </div>
        </div>

        <!-- 格狀街機四維能力表＋實體鍵帽必殺技銘牌 -->
        <div class="space-y-2.5 sm:col-span-8">
          <div class="grid grid-cols-2 gap-x-4 gap-y-2">
            <div v-for="stat in heroStats" :key="stat.label" class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-ink-secondary">{{ stat.label }}</span>
                <span class="font-mono font-bold tabular-nums text-ink-primary">{{ stat.text }}</span>
              </div>
              <div class="grid grid-cols-10 gap-1">
                <span
                  v-for="seg in STAT_SEGMENTS"
                  :key="seg"
                  class="h-2 rounded-[2px] transition-all duration-300"
                  :class="seg <= stat.pips ? stat.pipClass : 'bg-obsidian-base/90 ring-1 ring-arcadeLine/70'"
                />
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div
              v-for="sp in hero.specials"
              :key="sp.slot"
              class="arcade-subcard rounded-lg px-2.5 py-1.5"
            >
              <div class="flex items-center justify-between gap-1">
                <span class="truncate text-xs font-bold text-ink-primary">{{ t(sp.nameKey) }}</span>
                <span
                  class="shrink-0 rounded bg-champagne/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-champagne-soft"
                >
                  {{ sp.mpCost }} {{ t('common.mpUnit') }}
                </span>
              </div>
              <div class="mt-1 flex flex-wrap items-center gap-1">
                <template v-for="(tok, tIdx) in splitCommandTokens(t(sp.inputHintKey))" :key="`${sp.slot}-${tok}-${tIdx}`">
                  <span v-if="tIdx > 0" class="font-mono text-[10px] text-champagne/70">+</span>
                  <kbd class="arcade-keycap">{{ tok }}</kbd>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.showcase-bg-mask {
  -webkit-mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.94) 0%,
    rgba(0, 0, 0, 0.84) 68%,
    rgba(0, 0, 0, 0.28) 92%,
    rgba(0, 0, 0, 0) 100%
  );
  mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.94) 0%,
    rgba(0, 0, 0, 0.84) 68%,
    rgba(0, 0, 0, 0.28) 92%,
    rgba(0, 0, 0, 0) 100%
  );
}

@media (min-width: 640px) {
  .showcase-bg-mask {
    -webkit-mask-image: linear-gradient(
      to right,
      rgba(0, 0, 0, 0.96) 0%,
      rgba(0, 0, 0, 0.92) 56%,
      rgba(0, 0, 0, 0.36) 80%,
      rgba(0, 0, 0, 0) 100%
    );
    mask-image: linear-gradient(
      to right,
      rgba(0, 0, 0, 0.96) 0%,
      rgba(0, 0, 0, 0.92) 56%,
      rgba(0, 0, 0, 0.36) 80%,
      rgba(0, 0, 0, 0) 100%
    );
  }
}
</style>
