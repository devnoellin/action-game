<script setup lang="ts">
import { computed } from 'vue';
import { HelpCircle, Pause, Volume2, VolumeX } from 'lucide-vue-next';
import { useI18n } from '@/core/i18n';
import { ITEM_ART_PATHS, PORTRAIT_ART_PATHS, UI_ART_PATHS } from '@/engine/assets/artPaths';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import { STAGES_DATA } from '@/engine/data/stagesData';
import type { WorldHudSnapshot } from '@/engine/types';
import {
  MP_GLOW_THRESHOLD,
  formatFighterHudName,
  formatPercentBar,
  resolveComboAttackerName,
  resolveFrameBorderClass,
  resolveHudBannerText,
} from './battleHudHelpers';
import { useBattleHudLag } from './useBattleHudLag';

const props = defineProps<{
  hud: WorldHudSnapshot;
  isMuted: boolean;
  formattedTime: string;
  comboRankTitle: string;
  cameraProgressWidth: string;
}>();

const emit = defineEmits<{
  pause: [];
  openControls: [];
  toggleMute: [];
}>();

const { t } = useI18n();
const lagHpMap = useBattleHudLag(() => props.hud.fighters);
const stageDisplayName = computed(() => t(STAGES_DATA[props.hud.stageId].nameKey));
const activeBannerText = computed(() => resolveHudBannerText(props.hud.bannerPayload));
const comboAttackerLabel = computed(() => resolveComboAttackerName(props.hud));
</script>

<template>
  <div class="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 p-2.5 sm:p-3">
    <!-- 頂部斜切鍛鐵多人狀態條 -->
    <div class="flex items-start justify-between gap-2">
      <div class="grid flex-1 grid-cols-2 gap-2 md:grid-cols-4">
        <div
          v-for="fighter in hud.fighters"
          :key="fighter.uid"
          class="arcade-hud-frame flex items-center gap-2 border px-2 py-1.5 backdrop-blur-sm transition-opacity"
          :class="[
            resolveFrameBorderClass(fighter.controller, fighter.team),
            fighter.isKo ? 'opacity-45 grayscale' : 'opacity-100',
          ]"
        >
          <div class="relative shrink-0">
            <img
              :src="PORTRAIT_ART_PATHS[fighter.kindId]"
              :alt="formatFighterHudName(fighter.kindId, fighter.controller)"
              decoding="async"
              class="h-10 w-10 rounded-sm border border-champagne/40 object-cover sm:h-11 sm:w-11"
            />
            <img
              v-if="fighter.heldItemKind"
              :src="ITEM_ART_PATHS[fighter.heldItemKind]"
              :alt="t('battle.hud.heldItemAlt')"
              decoding="async"
              class="absolute -bottom-1 -right-1 h-5 w-5 rounded bg-obsidian-base/95 p-0.5 ring-1 ring-champagne/80"
            />
          </div>

          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center justify-between gap-1 text-[11px] leading-none">
              <span class="truncate font-bold text-ink-primary">
                {{ formatFighterHudName(fighter.kindId, fighter.controller) }}
              </span>
              <span
                class="font-mono text-[10px] font-bold tabular-nums"
                :class="fighter.isKo ? 'text-hp-bright' : 'text-champagne-soft'"
              >
                {{ fighter.isKo ? t('battle.hud.koBadge') : fighter.hp }}
              </span>
            </div>

            <!-- HP 條（底層白色延遲扣血殘影＋表層緋紅血條） -->
            <div class="arcade-bar-track relative h-2.5 w-full overflow-hidden rounded-sm">
              <div
                class="absolute inset-y-0 left-0 rounded-sm bg-champagne-soft/85 transition-all duration-300"
                :style="{ width: formatPercentBar(lagHpMap[fighter.uid] ?? fighter.hp, fighter.maxHp) }"
              />
              <div
                class="relative h-full rounded-sm bg-gradient-to-r from-hp-deep to-hp-bright transition-all duration-100"
                :style="{ width: formatPercentBar(fighter.hp, fighter.maxHp) }"
              />
            </div>

            <!-- MP 條（滿魔／足夠施放必殺時微光提示） -->
            <div
              class="arcade-bar-track h-2 w-full overflow-hidden rounded-sm"
              :class="fighter.mp >= MP_GLOW_THRESHOLD ? 'ring-1 ring-mp-bright/45' : ''"
            >
              <div
                class="h-full rounded-sm bg-gradient-to-r from-mp-deep to-mp-bright transition-all duration-100"
                :style="{ width: formatPercentBar(fighter.mp, fighter.maxMp) }"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- 右上角關卡進度與工具鍵 -->
      <div class="pointer-events-auto flex shrink-0 items-center gap-1.5">
        <div
          class="arcade-hud-frame hidden flex-col items-end border border-champagne/35 px-3 py-1 text-right sm:flex"
        >
          <span class="text-[11px] font-bold text-champagne-soft">{{ stageDisplayName }}</span>
          <span class="font-mono text-[11px] tabular-nums text-ink-secondary">
            <template v-if="hud.mode === 'stage'">
              {{ t('battle.hud.stageZone', { current: hud.waveIndex, total: hud.totalWaves }) }} · {{ formattedTime }}
            </template>
            <template v-else-if="hud.mode === 'survival'">
              {{ t('battle.hud.survivalWave', { wave: hud.survivalWave }) }} · {{ formattedTime }}
            </template>
            <template v-else>
              {{ t('battle.hud.vsModeLabel') }} · {{ formattedTime }}
            </template>
          </span>
          <div class="mt-1 h-1 w-28 overflow-hidden rounded-full bg-obsidian-base">
            <div
              class="h-full rounded-full bg-gradient-to-r from-champagne to-champagne-soft transition-all duration-150"
              :style="{ width: cameraProgressWidth }"
            />
          </div>
        </div>

        <button
          type="button"
          class="rounded-lg border border-champagne/35 bg-obsidian-card/90 p-2 text-ink-secondary transition hover:border-champagne hover:text-ink-primary"
          :aria-label="t('common.toggleMuteAria')"
          @click="emit('toggleMute')"
        >
          <VolumeX v-if="isMuted" class="h-4 w-4" />
          <Volume2 v-else class="h-4 w-4" />
        </button>

        <button
          type="button"
          class="rounded-lg border border-champagne/35 bg-obsidian-card/90 p-2 text-ink-secondary transition hover:border-champagne hover:text-ink-primary"
          :aria-label="t('battle.hud.openControlsAria')"
          @click="emit('openControls')"
        >
          <HelpCircle class="h-4 w-4" />
        </button>

        <button
          type="button"
          class="rounded-lg border border-champagne/35 bg-obsidian-card/90 p-2 text-ink-secondary transition hover:border-champagne hover:text-ink-primary"
          :aria-label="t('battle.hud.pauseAria')"
          @click="emit('pause')"
        >
          <Pause class="h-4 w-4" />
        </button>
      </div>
    </div>

    <!-- 魔王專屬緋紅大血條 -->
    <div
      v-if="hud.bossSnapshot"
      class="arcade-hud-frame mx-auto flex w-full max-w-xl items-center gap-3 border border-hp-bright/75 px-3 py-1.5 backdrop-blur-sm"
    >
      <img
        :src="PORTRAIT_ART_PATHS.boss"
        :alt="t('battle.hud.bossAlt')"
        decoding="async"
        class="h-10 w-10 rounded-sm border border-hp-bright/80 object-cover"
      />
      <div class="flex-1 space-y-1">
        <div class="flex items-center justify-between text-xs">
          <span class="font-serif font-bold tracking-wider text-champagne-soft">
            {{ t(FIGHTER_ARCHETYPES[hud.bossSnapshot.kindId].nameKey) }}
          </span>
          <span class="font-mono tabular-nums text-ink-secondary">
            {{ hud.bossSnapshot.hp }} / {{ hud.bossSnapshot.maxHp }}
          </span>
        </div>
        <div class="arcade-bar-track h-3 w-full overflow-hidden rounded-sm">
          <div
            class="h-full bg-gradient-to-r from-hp-deep via-hp-bright to-champagne transition-all duration-150"
            :style="{ width: formatPercentBar(hud.bossSnapshot.hp, hud.bossSnapshot.maxHp) }"
          />
        </div>
      </div>
    </div>

    <!-- 中央演出橫幅 -->
    <div v-if="activeBannerText" class="mx-auto mt-2">
      <div
        class="arcade-hud-frame border border-champagne/75 px-6 py-1.5 font-serif text-sm font-black tracking-widest text-champagne-soft shadow-xl sm:text-base"
      >
        {{ activeBannerText }}
      </div>
    </div>

    <!-- 分級連擊徽章與 GO 推進提示 -->
    <div class="mt-2 flex items-center justify-between px-2">
      <div
        v-if="hud.comboCount >= 2"
        class="arcade-hud-frame border border-champagne/70 px-3.5 py-1.5 backdrop-blur-sm"
      >
        <div class="flex items-baseline gap-1.5">
          <span class="font-mono text-2xl font-black leading-none tabular-nums text-champagne">
            {{ hud.comboCount }}
          </span>
          <span class="font-serif text-xs font-bold text-champagne-soft">{{ comboRankTitle }}</span>
        </div>
        <div class="mt-0.5 text-[11px] text-ink-secondary">{{ comboAttackerLabel }}</div>
      </div>
      <div v-else />

      <!-- 無框簡化立體鍛金 GO＋單枚金屬尖角 -->
      <img
        v-if="hud.shouldShowGoArrow"
        :src="UI_ART_PATHS.goEmblem"
        :alt="t('battle.hud.goArrowAlt')"
        decoding="async"
        class="animate-go-arrow h-8 w-auto select-none object-contain pr-2 sm:h-10"
      />
    </div>
  </div>
</template>
