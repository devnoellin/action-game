<script setup lang="ts">
import { Globe, Home, Play, RotateCcw, Users } from 'lucide-vue-next';
import GameModal from '@/components/dialog/GameModal.vue';
import { useI18n } from '@/core/i18n';

const emit = defineEmits<{
  resume: [];
  restart: [];
  openRoster: [];
  goTitle: [];
  toggleLocale: [];
}>();

const { t } = useI18n();
</script>

<template>
  <GameModal
    position-mode="absolute"
    z-index-class="z-30"
    max-width-class="max-w-sm"
    panel-class="px-3 py-2 text-center"
    :aria-label="t('battle.pause.title')"
    :can-close-on-backdrop="false"
    :can-close-on-escape="false"
  >
    <div class="font-mono text-xs font-bold tracking-[0.28em] text-champagne">
      {{ t('battle.pause.eyebrow') }}
    </div>
    <h2 class="mt-1 font-serif text-2xl font-black text-ink-primary">
      {{ t('battle.pause.title') }}
    </h2>
    <div class="arcade-header-rule my-3.5" />
    <div class="flex flex-col gap-2">
      <button
        type="button"
        class="arcade-cta-btn flex items-center justify-center gap-2 py-0.5 text-sm font-black tracking-wider text-ink-primary"
        @click="emit('resume')"
      >
        <Play class="h-4 w-4 fill-current" />
        <span>{{ t('battle.pause.resume') }}</span>
      </button>
      <button
        type="button"
        class="arcade-btn-secondary flex items-center justify-center gap-2 py-0.5 text-sm font-bold text-ink-primary"
        @click="emit('restart')"
      >
        <RotateCcw class="h-4 w-4 text-champagne" />
        <span>{{ t('battle.pause.restart') }}</span>
      </button>
      <button
        type="button"
        class="arcade-btn-secondary flex items-center justify-center gap-2 py-0.5 text-sm font-bold text-ink-secondary hover:text-ink-primary"
        @click="emit('openRoster')"
      >
        <Users class="h-4 w-4 text-champagne" />
        <span>{{ t('battle.pause.openRoster') }}</span>
      </button>
      <button
        type="button"
        class="arcade-btn-secondary flex items-center justify-center gap-2 py-0.5 text-sm font-bold text-ink-secondary hover:text-ink-primary"
        @click="emit('goTitle')"
      >
        <Home class="h-4 w-4 text-champagne" />
        <span>{{ t('battle.pause.goTitle') }}</span>
      </button>
      <button
        type="button"
        class="arcade-btn-secondary flex items-center justify-center gap-2 py-0.5 font-mono text-xs font-bold text-champagne-soft hover:text-ink-primary"
        :aria-label="t('common.localeSwitchAria')"
        @click="emit('toggleLocale')"
      >
        <Globe class="h-3.5 w-3.5" />
        <span>{{ t('common.localeSwitchLabel') }}</span>
      </button>
    </div>
  </GameModal>
</template>
