<script setup lang="ts">
import { ref } from 'vue';
import BattleHud from '../hud/BattleHud.vue';
import BattlePauseModal from '../outcome/BattlePauseModal.vue';
import BattleResultModal from '../outcome/BattleResultModal.vue';
import TouchControlsOverlay from '../controls/TouchControlsOverlay.vue';
import { useI18n } from '@/core/i18n';
import { useSettingsAction } from '@/modules/settings/useSettingsAction';
import { useSettingsStore } from '@/modules/settings/useSettingsStore';
import { useBattleAction } from './useBattleAction';
import { useBattleStore } from './useBattleStore';

const { t } = useI18n();
const battleStore = useBattleStore();
const settingsStore = useSettingsStore();
const settingsAction = useSettingsAction();
const canvasHostRef = ref<HTMLElement | null>(null);
const battleAction = useBattleAction(canvasHostRef);
</script>

<template>
  <main class="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-obsidian-base">
    <!-- 16:9 單一 PixiJS 8 WebGL 戰鬥舞台 -->
    <div
      class="relative aspect-video max-h-full w-full max-w-[1600px] overflow-hidden border-y border-champagne/30 bg-obsidian-base shadow-2xl xl:rounded-xl xl:border"
    >
      <div ref="canvasHostRef" class="h-full w-full" />

      <!-- 載入中提示 -->
      <div
        v-if="battleStore.isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-obsidian-base/90"
      >
        <div class="text-center">
          <div class="font-serif text-lg font-bold text-champagne">
            {{ t('battle.loadingBattlefield') }}
          </div>
        </div>
      </div>

      <!-- 頂部多人血魔 HUD -->
      <BattleHud
        v-if="battleStore.hud"
        :hud="battleStore.hud"
        :is-muted="settingsStore.isMuted"
        :formatted-time="battleStore.formattedTime"
        :combo-rank-title="battleStore.comboRankTitle"
        :camera-progress-width="battleStore.cameraProgressWidth"
        @pause="battleAction.togglePause()"
        @open-controls="settingsAction.openControls()"
        @toggle-mute="settingsAction.toggleMute()"
      />

      <!-- 觸控裝置半透明虛擬手把（桌機不顯示） -->
      <TouchControlsOverlay
        v-if="battleAction.isTouchControlsVisible.value"
        @virtual-input="battleAction.sendVirtualInput"
      />

      <!-- 底部低干擾鍵位快查條（即時反映自訂鍵位） -->
      <div
        v-if="battleAction.isBattlePlayingActive.value"
        class="pointer-events-none absolute inset-x-0 bottom-2 z-10 hidden justify-center md:flex"
      >
        <div
          class="rounded-full border border-champagne/30 bg-obsidian-base/75 px-4 py-1 font-mono text-[11px] text-ink-secondary backdrop-blur-sm"
        >
          {{ battleAction.quickControlsHint.value }}
        </div>
      </div>

      <!-- 手繪鍛鐵暫停銘牌 -->
      <BattlePauseModal
        v-if="battleStore.isPaused && battleStore.hud?.outcome === 'playing'"
        @resume="battleAction.resumeBattle()"
        @restart="battleAction.restartBattle()"
        @open-roster="battleAction.returnToRoster()"
        @go-title="battleAction.returnToTitle()"
        @toggle-locale="settingsAction.toggleLocale()"
      />

      <!-- 手繪街機戰報結算銘牌 -->
      <BattleResultModal
        v-if="battleStore.hud && battleStore.resultSummary && battleStore.hud.outcome !== 'playing'"
        :hud="battleStore.hud"
        :summary="battleStore.resultSummary"
        @next-stage="battleAction.advanceToNextStage()"
        @restart="battleAction.restartBattle()"
        @open-roster="battleAction.returnToRoster()"
        @go-title="battleAction.returnToTitle()"
      />
    </div>
  </main>
</template>
