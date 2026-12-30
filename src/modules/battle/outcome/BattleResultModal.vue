<script setup lang="ts">
import { computed } from 'vue';
import { ArrowRight, Clock, Home, RotateCcw, Users } from 'lucide-vue-next';
import GameModal from '@/components/dialog/GameModal.vue';
import { useI18n } from '@/core/i18n';
import { PORTRAIT_ART_PATHS, UI_ART_PATHS } from '@/engine/assets/artPaths';
import { STAGES_DATA } from '@/engine/data/stagesData';
import type { WorldHudSnapshot } from '@/engine/types';
import type { BattleResultSummary } from '../hud/battleHudHelpers';

const props = defineProps<{
  hud: WorldHudSnapshot;
  summary: BattleResultSummary;
}>();

const emit = defineEmits<{
  nextStage: [];
  restart: [];
  openRoster: [];
  goTitle: [];
}>();

const { t } = useI18n();
const stageDisplayName = computed(() => t(STAGES_DATA[props.hud.stageId].nameKey));
</script>

<template>
  <GameModal
    position-mode="absolute"
    z-index-class="z-30"
    max-width-class="max-w-xl"
    :aria-label="summary.outcomeTitle"
    :can-close-on-backdrop="false"
    :can-close-on-escape="false"
  >
    <!-- 手繪勝負主題插畫橫幅＋評等徽章 -->
    <div class="relative overflow-hidden rounded-lg border border-champagne/40">
      <img
        :src="summary.isVictory ? UI_ART_PATHS.bannerVictory : UI_ART_PATHS.bannerDefeat"
        alt=""
        loading="lazy"
        decoding="async"
        class="absolute inset-0 h-full w-full object-cover"
      />
      <div
        class="absolute inset-0"
        :class="
          summary.isVictory
            ? 'bg-gradient-to-r from-obsidian-base/[0.72] via-obsidian-base/40 to-obsidian-base/70'
            : 'bg-gradient-to-r from-obsidian-base/75 via-obsidian-base/45 to-obsidian-base/75'
        "
      />

      <div class="relative z-10 flex items-center justify-between gap-4 px-5 py-4">
        <div class="flex items-center gap-3.5">
          <img
            :src="summary.isVictory ? UI_ART_PATHS.iconCrown : UI_ART_PATHS.iconVs"
            alt=""
            loading="lazy"
            decoding="async"
            class="h-14 w-14 shrink-0 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
          />
          <div>
            <div
              class="font-mono text-xs font-bold tracking-[0.28em]"
              :class="summary.isVictory ? 'text-champagne-soft' : 'text-hp-bright'"
            >
              {{ summary.outcomeCode }}
            </div>
            <h2
              class="mt-0.5 font-serif text-3xl font-black tracking-wider drop-shadow-[0_3px_8px_rgba(0,0,0,0.9)]"
              :class="
                summary.isVictory
                  ? 'bg-gradient-to-b from-ink-primary via-champagne-soft to-champagne bg-clip-text text-transparent'
                  : 'text-ink-primary'
              "
            >
              {{ summary.outcomeTitle }}
            </h2>
            <div class="mt-0.5 text-xs font-medium text-ink-primary/85">
              {{ stageDisplayName }}
            </div>
          </div>
        </div>

        <!-- 雙圈金屬評等印章 -->
        <div
          class="relative flex h-[74px] w-[74px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 backdrop-blur-sm"
          :class="summary.gradeStyles"
        >
          <div class="pointer-events-none absolute inset-1 rounded-xl border border-current/30" />
          <span class="font-mono text-[9px] font-bold tracking-[0.2em] opacity-90">
            {{ t('battle.result.rankEyebrow') }}
          </span>
          <span class="font-serif text-3xl font-black leading-none">{{ summary.grade }}</span>
        </div>
      </div>
    </div>

    <div class="space-y-4 pt-4">
      <!-- 戰報關鍵數據列 -->
      <div class="grid grid-cols-3 gap-2.5">
        <div class="arcade-subcard flex items-center gap-2.5 rounded-xl px-3 py-2">
          <Clock class="h-5 w-5 shrink-0 text-champagne" />
          <div>
            <div class="text-[10px] text-ink-secondary">{{ t('battle.result.elapsedLabel') }}</div>
            <div class="font-mono text-sm font-black tabular-nums text-ink-primary">
              {{ summary.elapsedText }}
            </div>
          </div>
        </div>
        <div class="arcade-subcard flex items-center gap-2.5 rounded-xl px-3 py-2">
          <img :src="UI_ART_PATHS.iconVs" alt="" loading="lazy" decoding="async" class="h-6 w-6 shrink-0 object-contain" />
          <div>
            <div class="text-[10px] text-ink-secondary">{{ t('battle.result.totalKillsLabel') }}</div>
            <div class="font-mono text-sm font-black tabular-nums text-ink-primary">
              {{ summary.totalKills }}
            </div>
          </div>
        </div>
        <div class="arcade-subcard flex items-center gap-2.5 rounded-xl px-3 py-2">
          <img :src="UI_ART_PATHS.iconStage" alt="" loading="lazy" decoding="async" class="h-6 w-6 shrink-0 object-contain" />
          <div>
            <div class="text-[10px] text-ink-secondary">{{ t('battle.result.totalDamageLabel') }}</div>
            <div class="font-mono text-sm font-black tabular-nums text-champagne-soft">
              {{ summary.totalDamage }}
            </div>
          </div>
        </div>
      </div>

      <!-- 參戰角色貢獻條清單 -->
      <div class="space-y-2">
        <div
          v-for="fighter in summary.fighterRows"
          :key="fighter.uid"
          class="arcade-subcard rounded-xl px-3.5 py-2.5"
          :class="fighter.isMvp ? 'border-champagne/55' : ''"
        >
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <img
                :src="PORTRAIT_ART_PATHS[fighter.kindId]"
                :alt="fighter.displayName"
                loading="lazy"
                decoding="async"
                class="h-9 w-9 shrink-0 rounded-lg border object-cover"
                :class="fighter.isMvp ? 'border-champagne' : 'border-arcadeLine'"
              />
              <div class="flex items-center gap-2">
                <span class="font-serif text-sm font-bold text-ink-primary">{{ fighter.displayName }}</span>
                <span
                  v-if="fighter.isMvp"
                  class="inline-flex items-center gap-1 rounded-md border border-champagne/65 bg-champagne/20 px-1.5 py-0.5 font-mono text-[10px] font-black text-champagne-soft"
                >
                  <img :src="UI_ART_PATHS.iconCrown" alt="" loading="lazy" decoding="async" class="h-3.5 w-3.5 object-contain" />
                  {{ t('battle.result.mvpBadge') }}
                </span>
              </div>
            </div>

            <div class="flex items-center gap-4 font-mono text-xs tabular-nums">
              <span class="text-ink-secondary">
                {{ t('battle.result.killsPrefix') }} <strong class="text-ink-primary">{{ fighter.kills }}</strong>
              </span>
              <span class="text-ink-secondary">
                {{ t('battle.result.damagePrefix') }} <strong class="text-champagne-soft">{{ fighter.damageDealt }}</strong>
              </span>
            </div>
          </div>

          <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-obsidian-base/90">
            <div
              class="h-full rounded-full transition-all duration-500"
              :class="
                fighter.isMvp
                  ? 'bg-gradient-to-r from-champagne to-champagne-soft'
                  : 'bg-gradient-to-r from-mp-deep to-mp-bright'
              "
              :style="{ width: `${fighter.damageBarPercent}%` }"
            />
          </div>
        </div>
      </div>

      <!-- 底部手繪鍛鐵行動按鈕列 -->
      <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <button
          v-if="hud.outcome === 'stage_clear'"
          type="button"
          class="arcade-cta-btn flex items-center gap-1.5 px-2.5 py-0 text-sm font-black tracking-wider text-ink-primary"
          @click="emit('nextStage')"
        >
          <span>{{ t('battle.result.nextStageButton') }}</span>
          <ArrowRight class="h-4 w-4" />
        </button>

        <button
          type="button"
          class="flex items-center gap-1.5 px-2.5 py-0 text-sm font-black tracking-wider text-ink-primary"
          :class="hud.outcome === 'stage_clear' ? 'arcade-btn-secondary text-champagne-soft' : 'arcade-cta-btn'"
          @click="emit('restart')"
        >
          <RotateCcw class="h-4 w-4" />
          <span>{{ t('battle.result.restartButton') }}</span>
        </button>

        <button
          type="button"
          class="arcade-btn-secondary flex items-center gap-1.5 px-2 py-0 text-sm font-bold text-ink-secondary hover:text-ink-primary"
          @click="emit('openRoster')"
        >
          <Users class="h-4 w-4 text-champagne" />
          <span>{{ t('battle.result.openRosterButton') }}</span>
        </button>

        <button
          type="button"
          class="arcade-btn-secondary flex items-center gap-1.5 px-2 py-0 text-sm font-bold text-ink-secondary hover:text-ink-primary"
          @click="emit('goTitle')"
        >
          <Home class="h-4 w-4 text-champagne" />
          <span>{{ t('battle.result.goTitleButton') }}</span>
        </button>
      </div>
    </div>
  </GameModal>
</template>
