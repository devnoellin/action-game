<script setup lang="ts">
import { Plus, X } from 'lucide-vue-next';
import { useI18n } from '@/core/i18n';
import { PORTRAIT_ART_PATHS } from '@/engine/assets/artPaths';
import { FIGHTER_ARCHETYPES, PLAYABLE_HERO_IDS } from '@/engine/data/fightersData';
import type { GameMode, HeroId, RosterSlotConfig, VsPresetKey } from '@/engine/types';
import {
  VS_PRESET_OPTIONS,
  getHeroPickTags,
  getSlotJoinLabel,
  getSlotKey,
  getSlotLabel,
} from '../rosterDisplayHelpers';

defineProps<{
  mode: GameMode;
  slots: RosterSlotConfig[];
  activeSlotIdx: number;
}>();

const emit = defineEmits<{
  selectSlot: [idx: number];
  removeSlot: [idx: number];
  toggleTeam: [idx: number];
  selectHero: [heroId: HeroId];
  applyPreset: [key: VsPresetKey];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="arcade-panel flex flex-1 flex-col justify-between gap-3.5 p-1.5 sm:p-2">
    <!-- 步驟 1：選擇參戰成員 -->
    <div>
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2">
        <div class="flex items-center gap-2">
          <span
            class="flex h-5 w-5 items-center justify-center rounded-full bg-champagne font-mono text-[11px] font-black text-obsidian-base"
          >
            1
          </span>
          <span class="font-serif text-sm font-bold tracking-wide text-ink-primary">
            {{ t('roster.teamStepTitle') }}
          </span>
        </div>

        <div v-if="mode === 'vs'" class="flex flex-wrap gap-1.5">
          <button
            v-for="preset in VS_PRESET_OPTIONS"
            :key="preset.key"
            type="button"
            class="rounded-md border border-champagne/45 bg-obsidian-base/85 px-2.5 py-0.5 text-[11px] font-bold text-champagne-soft transition hover:border-champagne hover:bg-obsidian-elevated"
            @click="emit('applyPreset', preset.key)"
          >
            {{ t(preset.labelKey) }}
          </button>
        </div>
      </div>

      <div
        class="grid grid-cols-2 gap-2"
        :class="slots.length > 4 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'"
      >
        <div v-for="(slot, idx) in slots" :key="getSlotKey(idx, slot.controller)" class="relative">
          <div
            v-if="slot.isEnabled"
            class="flex h-full items-center justify-between gap-1.5 rounded-xl border-2 px-2.5 py-2 transition"
            :class="
              activeSlotIdx === idx
                ? 'border-champagne bg-obsidian-elevated shadow-[0_0_14px_rgba(212,168,79,0.22)]'
                : 'border-arcadeLine bg-obsidian-base/85 hover:border-champagne/55'
            "
          >
            <button
              type="button"
              class="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
              @click="emit('selectSlot', idx)"
            >
              <img
                :src="PORTRAIT_ART_PATHS[slot.heroId]"
                :alt="t(FIGHTER_ARCHETYPES[slot.heroId].nameKey)"
                decoding="async"
                class="h-9 w-9 shrink-0 rounded-md border border-champagne/40 object-cover"
              />
              <div class="min-w-0">
                <div class="truncate font-mono text-[10px] font-black text-champagne-soft">
                  {{ getSlotLabel(idx, slot.controller) }}
                </div>
                <div class="truncate font-serif text-xs font-bold text-ink-primary">
                  {{ t(FIGHTER_ARCHETYPES[slot.heroId].nameKey) }}
                </div>
              </div>
            </button>

            <div class="flex shrink-0 items-center gap-1">
              <button
                v-if="mode === 'vs'"
                type="button"
                class="rounded px-1.5 py-0.5 text-[9px] font-bold"
                :class="
                  slot.team === 'blue'
                    ? 'bg-mp-deep/55 text-mp-bright ring-1 ring-mp-bright/60'
                    : 'bg-hp-deep/55 text-hp-bright ring-1 ring-hp-bright/60'
                "
                @click="emit('toggleTeam', idx)"
              >
                {{ slot.team === 'blue' ? t('roster.teamBlueShort') : t('roster.teamRedShort') }}
              </button>

              <button
                v-if="idx > 0"
                type="button"
                class="shrink-0 rounded p-1 text-ink-muted transition hover:bg-hp-deep/30 hover:text-hp-bright"
                :aria-label="t('roster.removeSlotAria', { slot: getSlotLabel(idx, slot.controller) })"
                @click="emit('removeSlot', idx)"
              >
                <X class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <button
            v-else
            type="button"
            class="flex h-full min-h-[54px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-arcadeLine-bright/80 bg-obsidian-base/45 px-2.5 py-2 text-xs font-bold text-ink-secondary transition hover:border-champagne/70 hover:bg-obsidian-elevated/60 hover:text-champagne-soft"
            @click="emit('selectSlot', idx)"
          >
            <Plus class="h-3.5 w-3.5 text-champagne" />
            <span class="truncate">{{ getSlotJoinLabel(idx, slot.controller) }}</span>
          </button>

          <div
            v-if="slot.isEnabled && activeSlotIdx === idx"
            class="pointer-events-none absolute -bottom-2 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[6px] border-t-[7px] border-x-transparent border-t-champagne"
          />
        </div>
      </div>
    </div>

    <div class="arcade-header-rule w-full opacity-65" />

    <!-- 步驟 2：直接為目前選擇的成員挑選英雄 -->
    <div>
      <div class="mb-2.5 flex items-center gap-2">
        <span
          class="flex h-5 w-5 items-center justify-center rounded-full bg-champagne font-mono text-[11px] font-black text-obsidian-base"
        >
          2
        </span>
        <span class="font-serif text-sm font-bold text-ink-primary">
          {{ t('roster.pickHeroTitle') }}
        </span>
        <span
          class="rounded-md border border-champagne/60 bg-champagne/20 px-2 py-0.5 font-mono text-xs font-black text-champagne-soft"
        >
          {{ getSlotLabel(activeSlotIdx, slots[activeSlotIdx]?.controller ?? 'p1') }}
        </span>
      </div>

      <div class="grid grid-cols-4 gap-2.5">
        <button
          v-for="hid in PLAYABLE_HERO_IDS"
          :key="hid"
          type="button"
          class="group relative overflow-hidden rounded-xl border-2 text-left transition duration-150"
          :class="
            (slots[activeSlotIdx]?.heroId ?? 'chixiao') === hid
              ? 'border-champagne bg-obsidian-elevated shadow-[0_0_20px_rgba(212,168,79,0.32)]'
              : 'border-arcadeLine bg-obsidian-base/90 hover:border-champagne/65'
          "
          @click="emit('selectHero', hid)"
        >
          <div
            class="h-1 w-full transition-opacity"
            :style="{ backgroundColor: FIGHTER_ARCHETYPES[hid].accentHex }"
            :class="
              (slots[activeSlotIdx]?.heroId ?? 'chixiao') === hid
                ? 'opacity-100'
                : 'opacity-45 group-hover:opacity-85'
            "
          />

          <div class="relative aspect-square w-full overflow-hidden bg-obsidian-base">
            <img
              :src="PORTRAIT_ART_PATHS[hid]"
              :alt="t(FIGHTER_ARCHETYPES[hid].nameKey)"
              decoding="async"
              class="h-full w-full object-cover transition duration-200 group-hover:scale-105"
            />
            <div
              class="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-obsidian-base via-obsidian-base/80 to-transparent"
            />

            <div
              v-if="getHeroPickTags(slots, hid).length > 0"
              class="absolute right-1.5 top-1.5 flex flex-wrap justify-end gap-1"
            >
              <span
                v-for="tag in getHeroPickTags(slots, hid)"
                :key="tag"
                class="rounded bg-obsidian-base/90 px-1.5 py-0.5 font-mono text-[10px] font-black text-champagne-soft ring-1 ring-champagne/70"
              >
                {{ tag }}
              </span>
            </div>

            <div class="absolute inset-x-0 bottom-1.5 px-2 text-center">
              <div class="font-serif text-sm font-black text-ink-primary">
                {{ t(FIGHTER_ARCHETYPES[hid].nameKey) }}
              </div>
              <div class="truncate text-[10px] font-medium text-champagne-soft/90">
                {{ t(FIGHTER_ARCHETYPES[hid].titleKey) }}
              </div>
            </div>
          </div>
        </button>
      </div>
    </div>
  </div>
</template>
