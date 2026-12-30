<script setup lang="ts">
import { Check, X } from 'lucide-vue-next';
import GameModal from '@/components/dialog/GameModal.vue';
import { useI18n } from '@/core/i18n';
import { STAGE_ART_PATHS, UI_ART_PATHS } from '@/engine/assets/artPaths';
import { STAGE_ORDER, STAGES_DATA } from '@/engine/data/stagesData';
import { useRecordsAction } from './useRecordsAction';
import { useRecordsStore } from './useRecordsStore';

const { t } = useI18n();
const recordsStore = useRecordsStore();
const recordsAction = useRecordsAction();
</script>

<template>
  <GameModal
    max-width-class="max-w-xl"
    :aria-label="t('records.title')"
    @close="recordsAction.closeRecords()"
  >
    <!-- 手繪雲紋鎏金標題橫幅 -->
    <div class="relative overflow-hidden rounded-lg border border-champagne/40">
      <img
        :src="UI_ART_PATHS.bannerVictory"
        alt=""
        loading="lazy"
        decoding="async"
        class="absolute inset-0 h-full w-full object-cover"
      />
      <div class="absolute inset-0 bg-gradient-to-r from-obsidian-base/75 via-obsidian-base/45 to-obsidian-base/65" />

      <div class="relative z-10 flex items-center justify-between gap-3 px-4 py-3.5">
        <div class="flex items-center gap-3">
          <img
            :src="UI_ART_PATHS.iconTrophy"
            :alt="t('records.trophyAlt')"
            loading="lazy"
            decoding="async"
            class="h-12 w-12 shrink-0 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
          />
          <div>
            <div class="font-mono text-[10px] font-bold tracking-[0.28em] text-champagne-soft">
              {{ t('records.eyebrow') }}
            </div>
            <h2 class="font-serif text-2xl font-black tracking-wider text-ink-primary drop-shadow">
              {{ t('records.title') }}
            </h2>
          </div>
        </div>

        <button
          type="button"
          class="arcade-btn-secondary flex items-center justify-center px-1 py-0 text-champagne-soft hover:text-ink-primary"
          :aria-label="t('records.closeAria')"
          @click="recordsAction.closeRecords()"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </div>

    <div class="space-y-4 pt-4">
      <!-- 四大關卡制霸進度（手繪古城徽章＋縮圖印記） -->
      <div class="space-y-2.5">
        <div class="flex items-center justify-between text-xs">
          <span class="flex items-center gap-2 font-bold text-champagne-soft">
            <img :src="UI_ART_PATHS.iconStage" alt="" loading="lazy" decoding="async" class="h-5 w-5 object-contain" />
            {{ t('records.stageClearProgress') }}
          </span>
          <span class="font-mono text-sm font-black tabular-nums text-champagne-soft">
            {{ recordsStore.records.stagesCleared.length }} / {{ STAGE_ORDER.length }}
          </span>
        </div>

        <div class="grid grid-cols-4 gap-2">
          <div
            v-for="sid in STAGE_ORDER"
            :key="sid"
            class="relative overflow-hidden rounded-lg border-2 transition"
            :class="
              recordsStore.clearedStageSet.has(sid)
                ? 'border-champagne shadow-[0_0_14px_rgba(212,168,79,0.3)]'
                : 'border-arcadeLine/70 opacity-60'
            "
          >
            <img
              :src="STAGE_ART_PATHS[sid]"
              :alt="t(STAGES_DATA[sid].nameKey)"
              loading="lazy"
              decoding="async"
              class="aspect-video w-full object-cover"
              :class="recordsStore.clearedStageSet.has(sid) ? '' : 'grayscale'"
            />
            <div
              class="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-base via-obsidian-base/30 to-transparent"
            />
            <span
              v-if="recordsStore.clearedStageSet.has(sid)"
              class="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-champagne text-obsidian-base shadow"
            >
              <Check class="h-3 w-3 stroke-[3]" />
            </span>
            <div class="absolute inset-x-0 bottom-1 truncate px-1 text-center font-serif text-[10px] font-bold text-ink-primary">
              0{{ STAGES_DATA[sid].order }} {{ t(STAGES_DATA[sid].shortNameKey) }}
            </div>
          </div>
        </div>
      </div>

      <!-- 三大手繪徽章榮譽牌匾 -->
      <div class="grid grid-cols-3 gap-2.5">
        <div class="arcade-subcard flex flex-col items-center rounded-xl px-2 py-3 text-center">
          <img
            :src="UI_ART_PATHS.iconSurvival"
            :alt="t('records.bestSurvivalWave')"
            loading="lazy"
            decoding="async"
            class="h-12 w-12 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
          />
          <div class="mt-1.5 font-mono text-2xl font-black tabular-nums text-jade-soft">
            {{ recordsStore.records.bestSurvivalWave }}
          </div>
          <div class="mt-0.5 text-[11px] font-bold text-ink-secondary">
            {{ t('records.bestSurvivalWave') }}
          </div>
        </div>

        <div class="arcade-subcard flex flex-col items-center rounded-xl px-2 py-3 text-center">
          <img
            :src="UI_ART_PATHS.iconCrown"
            :alt="t('records.totalWins')"
            loading="lazy"
            decoding="async"
            class="h-12 w-12 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
          />
          <div class="mt-1.5 font-mono text-2xl font-black tabular-nums text-champagne-soft">
            {{ recordsStore.records.totalWins }}
          </div>
          <div class="mt-0.5 text-[11px] font-bold text-ink-secondary">
            {{ t('records.totalWins') }}
          </div>
        </div>

        <div class="arcade-subcard flex flex-col items-center rounded-xl px-2 py-3 text-center">
          <img
            :src="UI_ART_PATHS.iconVs"
            :alt="t('records.totalKoCount')"
            loading="lazy"
            decoding="async"
            class="h-12 w-12 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
          />
          <div class="mt-1.5 font-mono text-2xl font-black tabular-nums text-hp-bright">
            {{ recordsStore.records.totalKoCount }}
          </div>
          <div class="mt-0.5 text-[11px] font-bold text-ink-secondary">
            {{ t('records.totalKoCount') }}
          </div>
        </div>
      </div>
    </div>
  </GameModal>
</template>
