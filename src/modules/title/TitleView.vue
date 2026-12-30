<script setup lang="ts">
import { ChevronRight, Globe, Volume2, VolumeX } from 'lucide-vue-next';
import TitleElementalFx from './TitleElementalFx.vue';
import { useI18n } from '@/core/i18n';
import {
  PORTRAIT_ART_PATHS,
  SPRITE_ART_PATHS,
  UI_ART_PATHS,
} from '@/engine/assets/artPaths';
import { FIGHTER_ARCHETYPES, PLAYABLE_HERO_IDS } from '@/engine/data/fightersData';
import RecordsModal from '@/modules/records/RecordsModal.vue';
import { useRecordsAction } from '@/modules/records/useRecordsAction';
import { useRecordsStore } from '@/modules/records/useRecordsStore';
import { useSettingsAction } from '@/modules/settings/useSettingsAction';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { useTitleAction } from './useTitleAction';
import { useTitleStore } from './useTitleStore';

const { t } = useI18n();
const titleStore = useTitleStore();
const titleAction = useTitleAction();
const recordsStore = useRecordsStore();
const recordsAction = useRecordsAction();
const settingsStore = useSettingsStore();
const settingsAction = useSettingsAction();
</script>

<template>
  <main class="relative flex min-h-screen flex-col overflow-x-hidden bg-obsidian-base">
    <!-- 滿版古城主視覺背景（WebGL 原畫流體著色器＋柔霧暗角遮罩） -->
    <div class="pointer-events-none fixed inset-0 z-0">
      <img
        :src="UI_ART_PATHS.titleKeyArt"
        :alt="t('title.keyArtAlt')"
        decoding="async"
        class="h-full w-full object-cover object-center"
      />
      <TitleElementalFx :focused-hero-id="titleStore.focusedHeroId" />
      <div
        class="absolute inset-0 bg-gradient-to-r from-obsidian-base/[0.88] via-obsidian-base/[0.48] to-obsidian-base/[0.18]"
      />
      <div
        class="absolute inset-0 bg-gradient-to-t from-obsidian-base/90 via-transparent to-obsidian-base/[0.42]"
      />
    </div>

    <!-- 頂部手繪鍛鐵工具列 -->
    <header
      class="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-end gap-2.5 px-4 py-4 sm:px-8"
    >
      <button
        type="button"
        class="arcade-btn-secondary flex items-center gap-2 whitespace-nowrap px-2 py-0 text-xs font-bold text-ink-primary"
        @click="settingsAction.openControls()"
      >
        <img :src="UI_ART_PATHS.iconScroll" alt="" decoding="async" class="h-5 w-5 object-contain" />
        <span>{{ t('title.controlsButton') }}</span>
      </button>

      <button
        type="button"
        class="arcade-btn-secondary flex items-center gap-2 whitespace-nowrap px-2 py-0 text-xs font-bold text-ink-primary"
        @click="recordsAction.openRecords()"
      >
        <img :src="UI_ART_PATHS.iconTrophy" alt="" decoding="async" class="h-5 w-5 object-contain" />
        <span class="hidden sm:inline">{{ t('title.recordsButton') }}</span>
      </button>

      <button
        type="button"
        class="arcade-btn-secondary flex items-center gap-1.5 whitespace-nowrap px-2 py-0 font-mono text-xs font-bold text-champagne-soft hover:text-ink-primary"
        :aria-label="t('common.localeSwitchAria')"
        @click="settingsAction.toggleLocale()"
      >
        <Globe class="h-3.5 w-3.5" />
        <span>{{ t('common.localeSwitchLabel') }}</span>
      </button>

      <button
        type="button"
        class="arcade-btn-secondary flex items-center justify-center px-1 py-0 text-champagne-soft hover:text-ink-primary"
        :aria-label="t('common.toggleMuteAria')"
        @click="settingsAction.toggleMute()"
      >
        <VolumeX v-if="settingsStore.isMuted" class="h-4 w-4" />
        <Volume2 v-else class="h-4 w-4" />
      </button>
    </header>

    <!-- 主舞台：左側標題與手繪鍛鐵模式銘牌｜右側石台四英雄 -->
    <section
      class="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-8 px-4 pb-8 pt-2 sm:px-8 lg:grid lg:grid-cols-12 lg:items-end lg:gap-8 lg:pb-12"
    >
      <div class="flex flex-col items-center justify-center space-y-6 lg:col-span-5 lg:items-start lg:self-center">
        <div class="flex w-full max-w-[396px] flex-col items-center">
          <h1 class="m-0 w-full">
            <img
              :src="UI_ART_PATHS.titleLogo"
              :alt="t('meta.gameTitle')"
              decoding="async"
              class="mx-auto w-full max-w-[388px] select-none object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.88)]"
            />
          </h1>
          <div class="mt-2 flex w-full items-center justify-center gap-3 px-2">
            <span class="h-[1px] flex-1 bg-gradient-to-r from-transparent via-champagne/60 to-champagne/85" />
            <span class="shrink-0 font-mono text-[11px] font-bold tracking-[0.38em] text-champagne-soft/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {{ t('title.brandSubtitle') }}
            </span>
            <span class="h-[1px] flex-1 bg-gradient-to-l from-transparent via-champagne/60 to-champagne/85" />
          </div>
        </div>

        <nav class="w-full max-w-[396px] space-y-2.5" :aria-label="t('title.modeMenuAria')">
          <button
            type="button"
            class="arcade-mode-plate group flex w-full items-center justify-between gap-3 px-1.5 py-0.5 text-left"
            @click="titleAction.enterModeRoster('stage')"
          >
            <div class="flex items-center gap-3">
              <img
                :src="UI_ART_PATHS.iconStage"
                alt=""
                decoding="async"
                class="h-10 w-10 shrink-0 object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.8)]"
              />
              <div class="flex items-baseline gap-2.5">
                <span class="font-serif text-xl font-black tracking-wider text-ink-primary group-hover:text-champagne-soft">
                  {{ t('modes.stage.title') }}
                </span>
                <span class="font-mono text-xs font-bold tracking-widest text-hp-bright">
                  {{ t('modes.stage.code') }}
                </span>
              </div>
            </div>
            <ChevronRight class="h-5 w-5 text-champagne transition group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            class="arcade-mode-plate group flex w-full items-center justify-between gap-3 px-1.5 py-0.5 text-left"
            @click="titleAction.enterModeRoster('vs')"
          >
            <div class="flex items-center gap-3">
              <img
                :src="UI_ART_PATHS.iconVs"
                alt=""
                decoding="async"
                class="h-10 w-10 shrink-0 object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.8)]"
              />
              <div class="flex items-baseline gap-2.5">
                <span class="font-serif text-xl font-black tracking-wider text-ink-primary group-hover:text-champagne-soft">
                  {{ t('modes.vs.title') }}
                </span>
                <span class="font-mono text-xs font-bold tracking-widest text-mp-bright">
                  {{ t('modes.vs.code') }}
                </span>
              </div>
            </div>
            <ChevronRight class="h-5 w-5 text-champagne transition group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            class="arcade-mode-plate group flex w-full items-center justify-between gap-3 px-1.5 py-0.5 text-left"
            @click="titleAction.enterModeRoster('survival')"
          >
            <div class="flex items-center gap-3">
              <img
                :src="UI_ART_PATHS.iconSurvival"
                alt=""
                decoding="async"
                class="h-10 w-10 shrink-0 object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.8)]"
              />
              <div class="flex items-baseline gap-2.5">
                <span class="font-serif text-xl font-black tracking-wider text-ink-primary group-hover:text-champagne-soft">
                  {{ t('modes.survival.title') }}
                </span>
                <span class="font-mono text-xs font-bold tracking-widest text-jade-soft">
                  {{ t('modes.survival.code') }}
                </span>
              </div>
            </div>
            <ChevronRight class="h-5 w-5 text-champagne transition group-hover:translate-x-1" />
          </button>
        </nav>
      </div>

      <!-- 右側：石台四主角與手繪焦點標籤 -->
      <div class="flex flex-col justify-end gap-4 lg:col-span-7">
        <div
          class="arcade-btn-secondary ml-auto flex items-center gap-3 px-2 py-0.5"
        >
          <img
            :src="PORTRAIT_ART_PATHS[titleStore.focusedHero.id]"
            :alt="t(titleStore.focusedHero.nameKey)"
            decoding="async"
            class="h-11 w-11 shrink-0 rounded border border-champagne/70 object-cover"
          />
          <div>
            <div class="flex items-center gap-2">
              <span class="font-serif text-base font-black text-ink-primary">
                {{ t(titleStore.focusedHero.nameKey) }}
              </span>
              <span class="rounded bg-champagne/20 px-1.5 py-0.5 text-[11px] font-bold text-champagne-soft">
                {{ t(titleStore.focusedHero.titleKey) }}
              </span>
            </div>
            <div class="mt-0.5 text-xs text-ink-secondary">
              {{ t(titleStore.focusedHero.combatRoleKey) }}
            </div>
          </div>
        </div>

        <div class="grid grid-cols-4 items-end gap-1 pt-2 sm:gap-3">
          <button
            v-for="(hid, idx) in PLAYABLE_HERO_IDS"
            :key="hid"
            type="button"
            class="group relative flex flex-col items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
            @mouseenter="titleAction.focusHero(hid)"
            @click="titleAction.focusHero(hid)"
          >
            <div
              class="pointer-events-none absolute bottom-6 h-5 w-20 rounded-full blur-md transition-opacity duration-300 sm:w-28"
              :style="{ backgroundColor: FIGHTER_ARCHETYPES[hid].accentHex }"
              :class="titleStore.focusedHeroId === hid ? 'opacity-60' : 'opacity-0 group-hover:opacity-35'"
            />

            <img
              :src="SPRITE_ART_PATHS[hid][titleStore.focusedHeroId === hid ? 'attack' : 'idle']"
              :alt="t(FIGHTER_ARCHETYPES[hid].nameKey)"
              decoding="async"
              class="animate-hero-breathe relative z-10 h-24 w-24 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.75)] transition-transform duration-200 sm:h-36 sm:w-36"
              :class="titleStore.focusedHeroId === hid ? 'scale-110' : 'opacity-90 group-hover:scale-105'"
              :style="{ animationDelay: `${idx * 0.45}s` }"
            />

            <div class="-mt-2.5 h-3 w-16 rounded-full bg-obsidian-base/80 blur-[1px] sm:w-24" />

            <span
              class="mt-1.5 rounded px-2 py-0.5 font-serif text-xs font-bold tracking-wider transition sm:text-sm"
              :class="
                titleStore.focusedHeroId === hid
                  ? 'bg-obsidian-base/90 text-champagne-soft ring-1 ring-champagne/70'
                  : 'bg-obsidian-base/65 text-ink-secondary group-hover:text-ink-primary'
              "
            >
              {{ t(FIGHTER_ARCHETYPES[hid].nameKey) }}
            </span>
          </button>
        </div>
      </div>
    </section>

    <!-- 手繪武林戰績錄彈窗 -->
    <RecordsModal v-if="recordsStore.isRecordsOpen" />
  </main>
</template>
