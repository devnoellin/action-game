<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/core/i18n';
import { STAGE_ART_PATHS } from '@/engine/assets/artPaths';
import { STAGE_ORDER, STAGES_DATA } from '@/engine/data/stagesData';
import type { StageId } from '@/engine/types';

const props = defineProps<{
  selectedStageId: StageId;
}>();

const emit = defineEmits<{
  selectStage: [stageId: StageId];
}>();

const { t } = useI18n();
const selectedStage = computed(() => STAGES_DATA[props.selectedStageId]);
</script>

<template>
  <section class="arcade-panel flex flex-col p-1.5 sm:p-2 lg:col-span-5">
    <div class="flex items-center justify-between pb-2.5">
      <div class="flex items-center gap-2">
        <span
          class="flex h-5 w-5 items-center justify-center rounded-full bg-champagne font-mono text-[11px] font-black text-obsidian-base"
        >
          3
        </span>
        <span class="font-serif text-sm font-bold tracking-wide text-ink-primary">
          {{ t('roster.stageStepTitle') }}
        </span>
      </div>
    </div>
    <div class="arcade-header-rule mb-3 w-full opacity-70" />

    <div class="relative min-h-[200px] flex-1 overflow-hidden rounded-xl border-2 border-champagne/65 shadow-lg">
      <img
        :src="STAGE_ART_PATHS[selectedStage.id]"
        :alt="t(selectedStage.nameKey)"
        decoding="async"
        class="absolute inset-0 h-full w-full object-cover"
      />
      <div
        class="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-base via-obsidian-base/35 to-transparent"
      />
      <div class="absolute inset-x-0 bottom-0 p-3">
        <div class="font-serif text-lg font-black tracking-wide text-champagne-soft drop-shadow">
          {{ t(selectedStage.nameKey) }}
        </div>
        <p class="mt-0.5 text-xs font-medium text-ink-primary/90">
          {{ t(selectedStage.descriptionKey) }}
        </p>
      </div>
    </div>

    <div class="mt-3 grid shrink-0 grid-cols-2 gap-2.5">
      <button
        v-for="sid in STAGE_ORDER"
        :key="sid"
        type="button"
        class="group relative overflow-hidden rounded-xl border-2 text-left transition"
        :class="
          selectedStageId === sid
            ? 'border-champagne shadow-[0_0_16px_rgba(212,168,79,0.28)]'
            : 'border-arcadeLine hover:border-champagne/60'
        "
        @click="emit('selectStage', sid)"
      >
        <img
          :src="STAGE_ART_PATHS[sid]"
          :alt="t(STAGES_DATA[sid].nameKey)"
          loading="lazy"
          decoding="async"
          class="aspect-video w-full object-cover transition duration-200 group-hover:scale-105"
        />
        <div
          class="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-base/95 via-obsidian-base/25 to-transparent"
        />
        <span
          class="absolute left-2 top-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-black"
          :class="
            selectedStageId === sid
              ? 'bg-champagne text-obsidian-base'
              : 'bg-obsidian-base/85 text-champagne-soft ring-1 ring-champagne/40'
          "
        >
          0{{ STAGES_DATA[sid].order }}
        </span>
        <div class="absolute inset-x-0 bottom-1.5 px-2.5">
          <div class="truncate font-serif text-xs font-bold text-ink-primary">
            {{ t(STAGES_DATA[sid].nameKey) }}
          </div>
        </div>
      </button>
    </div>
  </section>
</template>
