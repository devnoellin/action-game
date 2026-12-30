<script setup lang="ts">
import { onUnmounted } from 'vue';
import { Globe, RotateCcw, X } from 'lucide-vue-next';
import GameModal from '@/components/dialog/GameModal.vue';
import { useI18n } from '@/core/i18n';
import { splitCommandTokens } from '@/core/utils/commandTokens';
import { PORTRAIT_ART_PATHS, UI_ART_PATHS } from '@/engine/assets/artPaths';
import { FIGHTER_ARCHETYPES, PLAYABLE_HERO_IDS } from '@/engine/data/fightersData';
import {
  ACTION_KEY_SLOTS,
  ACTION_SLOT_LABEL_KEYS,
  formatKeyCodeLabel,
} from '@/engine/storage/keyBindings';
import { useSettingsAction } from './useSettingsAction';
import { useSettingsStore } from './useSettingsStore';

const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();
const settingsStore = useSettingsStore();
const settingsAction = useSettingsAction();

onUnmounted(() => {
  settingsAction.stopCapture();
});
</script>

<template>
  <GameModal
    max-width-class="max-w-3xl"
    panel-class="max-h-[88vh] overflow-y-auto"
    :aria-label="t('controls.title')"
    :can-close-on-escape="!settingsStore.capturingTarget"
    @close="emit('close')"
  >
    <!-- 手繪雲紋標題橫幅＋卷軸徽章 -->
    <div class="relative overflow-hidden rounded-lg border border-champagne/40">
      <img
        :src="UI_ART_PATHS.bannerVictory"
        alt=""
        loading="lazy"
        decoding="async"
        class="absolute inset-0 h-full w-full object-cover"
      />
      <div class="absolute inset-0 bg-gradient-to-r from-obsidian-base/[0.78] via-obsidian-base/50 to-obsidian-base/70" />

      <div class="relative z-10 flex items-center justify-between gap-2 px-4 py-3">
        <div class="flex items-center gap-3">
          <img
            :src="UI_ART_PATHS.iconScroll"
            :alt="t('controls.title')"
            loading="lazy"
            decoding="async"
            class="h-11 w-11 shrink-0 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]"
          />
          <div>
            <div class="font-mono text-[10px] font-bold tracking-[0.26em] text-champagne-soft">
              {{ t('controls.eyebrow') }}
            </div>
            <h2 class="font-serif text-xl font-black text-ink-primary drop-shadow">
              {{ t('controls.title') }}
            </h2>
          </div>
        </div>

        <div class="flex items-center gap-2">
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
            :aria-label="t('common.closeModalAria')"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>

    <div class="space-y-4 pt-4">
      <!-- 1P / 2P 可點擊自訂鍵位對照表（支援標準遊戲手把） -->
      <div>
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs text-ink-secondary">
            {{ t('controls.customizeHint') }}
          </span>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-md border border-champagne/40 bg-obsidian-base/80 px-2.5 py-1 text-[11px] font-bold text-champagne-soft transition hover:border-champagne hover:text-ink-primary"
            @click="settingsAction.resetKeyBindings()"
          >
            <RotateCcw class="h-3 w-3" />
            <span>{{ t('controls.resetButton') }}</span>
          </button>
        </div>

        <div class="grid gap-3 md:grid-cols-2">
          <div class="arcade-subcard rounded-xl p-3.5">
            <div class="mb-2.5 flex items-center gap-2">
              <span class="rounded bg-champagne/20 px-2 py-0.5 font-mono text-[11px] font-black text-champagne-soft">
                {{ t('controls.p1Badge') }}
              </span>
              <span class="text-sm font-bold text-ink-primary">{{ t('controls.p1Title') }}</span>
            </div>
            <dl class="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div
                v-for="slot in ACTION_KEY_SLOTS"
                :key="`p1-${slot}`"
                class="flex items-center justify-between gap-1.5"
              >
                <dt class="truncate text-ink-secondary">{{ t(ACTION_SLOT_LABEL_KEYS[slot]) }}</dt>
                <dd>
                  <button
                    type="button"
                    class="arcade-keycap min-w-[2.6rem] cursor-pointer text-center transition hover:border-champagne"
                    :class="settingsAction.isCapturing('p1', slot) ? 'border-champagne bg-champagne/25 text-champagne-soft' : ''"
                    @click="settingsAction.startCapture('p1', slot)"
                  >
                    {{
                      settingsAction.isCapturing('p1', slot)
                        ? t('controls.pressNewKeyLabel')
                        : formatKeyCodeLabel(settingsStore.keyBindings.p1[slot])
                    }}
                  </button>
                </dd>
              </div>
            </dl>
          </div>

          <div class="arcade-subcard rounded-xl p-3.5">
            <div class="mb-2.5 flex items-center gap-2">
              <span class="rounded bg-mp-deep/45 px-2 py-0.5 font-mono text-[11px] font-black text-mp-bright">
                {{ t('controls.p2Badge') }}
              </span>
              <span class="text-sm font-bold text-ink-primary">{{ t('controls.p2Title') }}</span>
            </div>
            <dl class="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div
                v-for="slot in ACTION_KEY_SLOTS"
                :key="`p2-${slot}`"
                class="flex items-center justify-between gap-1.5"
              >
                <dt class="truncate text-ink-secondary">{{ t(ACTION_SLOT_LABEL_KEYS[slot]) }}</dt>
                <dd>
                  <button
                    type="button"
                    class="arcade-keycap min-w-[2.6rem] cursor-pointer text-center transition hover:border-mp-bright"
                    :class="settingsAction.isCapturing('p2', slot) ? 'border-mp-bright bg-mp-deep/45 text-ink-primary' : ''"
                    @click="settingsAction.startCapture('p2', slot)"
                  >
                    {{
                      settingsAction.isCapturing('p2', slot)
                        ? t('controls.pressNewKeyLabel')
                        : formatKeyCodeLabel(settingsStore.keyBindings.p2[slot])
                    }}
                  </button>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <!-- 四主角必殺技 -->
      <div>
        <div class="mb-2.5 flex flex-wrap items-center justify-between gap-1">
          <span class="font-serif text-sm font-bold text-champagne-soft">
            {{ t('controls.specialsTitle') }}
          </span>
          <span class="text-[11px] text-ink-secondary">{{ t('controls.specialsHint') }}</span>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div
            v-for="hid in PLAYABLE_HERO_IDS"
            :key="hid"
            class="arcade-subcard rounded-xl p-3"
          >
            <div class="flex items-center gap-2.5 border-b border-arcadeLine/70 pb-2">
              <img
                :src="PORTRAIT_ART_PATHS[hid]"
                :alt="t(FIGHTER_ARCHETYPES[hid].nameKey)"
                loading="lazy"
                decoding="async"
                class="h-10 w-10 rounded-lg border border-champagne/55 object-cover"
              />
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-serif text-sm font-black text-ink-primary">
                    {{ t(FIGHTER_ARCHETYPES[hid].nameKey) }}
                  </span>
                  <span class="rounded bg-champagne/15 px-1.5 py-0.5 text-[10px] font-bold text-champagne-soft">
                    {{ t(FIGHTER_ARCHETYPES[hid].titleKey) }}
                  </span>
                </div>
                <div class="mt-0.5 text-[11px] text-ink-secondary">
                  {{ t(FIGHTER_ARCHETYPES[hid].combatRoleKey) }}
                </div>
              </div>
            </div>

            <ul class="mt-2.5 space-y-1.5 text-xs">
              <li
                v-for="sp in FIGHTER_ARCHETYPES[hid].specials"
                :key="sp.slot"
                class="grid grid-cols-[1fr_auto_3.1rem] items-center gap-2"
              >
                <span class="truncate font-bold text-ink-primary">{{ t(sp.nameKey) }}</span>
                <div class="flex items-center gap-1">
                  <template v-for="(tok, tIdx) in splitCommandTokens(t(sp.inputHintKey))" :key="`${sp.slot}-${tok}-${tIdx}`">
                    <span v-if="tIdx > 0" class="w-2 text-center font-mono text-[10px] text-champagne/65">+</span>
                    <kbd
                      class="arcade-keycap px-1.5 text-center"
                      :class="tIdx === 0 ? 'min-w-[2.5rem]' : 'min-w-[1.85rem]'"
                    >
                      {{ tok }}
                    </kbd>
                  </template>
                </div>
                <span class="text-right font-mono text-[11px] font-bold tabular-nums text-champagne">
                  {{ sp.mpCost }} {{ t('common.mpUnit') }}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </GameModal>
</template>
