<script setup lang="ts">
import { onMounted } from 'vue';
import { ArrowLeft } from 'lucide-vue-next';
import HeroShowcaseCard from '../showcase/HeroShowcaseCard.vue';
import StageSelectorPanel from './StageSelectorPanel.vue';
import TeamSlotsPanel from './TeamSlotsPanel.vue';
import { useI18n } from '@/core/i18n';
import { useGameNavigationStore } from '@/modules/navigation/useGameNavigationStore';
import { STAGE_ART_PATHS, UI_ART_PATHS } from '@/engine/assets/artPaths';
import { useSettingsAction } from '@/modules/settings/useSettingsAction';
import { useRosterAction } from './useRosterAction';
import { useRosterStore } from './useRosterStore';

const { t } = useI18n();
const navigationStore = useGameNavigationStore();
const rosterStore = useRosterStore();
const rosterAction = useRosterAction();
const settingsAction = useSettingsAction();

onMounted(() => {
  rosterAction.initializeRoster(navigationStore.requestedRosterMode);
});
</script>

<template>
  <main class="relative min-h-screen overflow-x-hidden bg-obsidian-base px-4 py-3.5 sm:px-6">
    <!-- 動態關卡全景光影底圖 -->
    <div class="pointer-events-none fixed inset-0 z-0">
      <img
        :src="STAGE_ART_PATHS[rosterStore.selectedStage.id]"
        alt=""
        decoding="async"
        class="h-full w-full scale-105 object-cover opacity-20 blur-[3px] transition-all duration-500"
      />
      <div
        class="absolute inset-0 bg-gradient-to-b from-obsidian-base/85 via-obsidian-base/[0.88] to-obsidian-base/95"
      />
    </div>

    <div class="relative z-10 mx-auto max-w-7xl space-y-3.5">
      <!-- 頂部手繪鍛鐵操作列 -->
      <header class="space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <button
              type="button"
              class="arcade-btn-secondary flex items-center gap-1.5 px-1.5 py-0 text-xs font-bold text-ink-secondary hover:text-ink-primary"
              @click="rosterAction.returnToTitle()"
            >
              <ArrowLeft class="h-3.5 w-3.5 text-champagne" />
              <span>{{ t('roster.backToTitle') }}</span>
            </button>

            <div class="flex items-center gap-2">
              <img :src="rosterStore.modeMeta.icon" alt="" decoding="async" class="h-8 w-8 object-contain drop-shadow" />
              <h1
                class="bg-gradient-to-b from-ink-primary via-champagne-soft to-champagne bg-clip-text font-serif text-xl font-black tracking-wider text-transparent sm:text-2xl"
              >
                {{ rosterStore.modeMeta.title }}
              </h1>
            </div>
          </div>

          <div class="flex items-center gap-2.5">
            <button
              type="button"
              class="arcade-btn-secondary flex items-center gap-1.5 px-2 py-0 text-xs font-bold text-ink-primary"
              @click="settingsAction.openControls()"
            >
              <img :src="UI_ART_PATHS.iconScroll" alt="" decoding="async" class="h-5 w-5 object-contain" />
              <span>{{ t('roster.controlsButton') }}</span>
            </button>

            <button
              type="button"
              :disabled="!rosterStore.canStartMatch"
              class="arcade-cta-btn flex items-center gap-2 px-3 py-0 font-serif text-sm font-black tracking-widest text-champagne-soft disabled:cursor-not-allowed disabled:opacity-40"
              @click="rosterAction.startMatch()"
            >
              <img :src="UI_ART_PATHS.iconVs" alt="" decoding="async" class="h-5 w-5 object-contain drop-shadow" />
              <span>{{ t('roster.startBattleButton') }}</span>
            </button>
          </div>
        </div>
        <div class="arcade-header-rule w-full" />
      </header>

      <div class="grid items-stretch gap-3.5 lg:grid-cols-12">
        <section class="flex flex-col gap-3.5 lg:col-span-7">
          <HeroShowcaseCard :hero="rosterStore.activeRosterHero" />
          <TeamSlotsPanel
            :mode="rosterStore.matchConfig.mode"
            :slots="rosterStore.matchConfig.slots"
            :active-slot-idx="rosterStore.activeSlotIdx"
            @select-slot="rosterAction.selectSlot"
            @remove-slot="rosterAction.removeSlot"
            @toggle-team="rosterAction.toggleSlotTeam"
            @select-hero="rosterAction.selectHeroForActiveSlot"
            @apply-preset="rosterAction.applyVsPreset"
          />
        </section>

        <StageSelectorPanel
          :selected-stage-id="rosterStore.matchConfig.stageId"
          @select-stage="rosterAction.selectStage"
        />
      </div>
    </div>
  </main>
</template>
