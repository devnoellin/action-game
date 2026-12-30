<script setup lang="ts">
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-vue-next';
import { useI18n } from '@/core/i18n';
import { useTouchControls } from './useTouchControls';

const emit = defineEmits<{
  virtualInput: [code: string, isPressed: boolean];
}>();

const { t } = useI18n();
const { isTouchDevice, pressVirtual, releaseVirtual } = useTouchControls((code, isPressed) => {
  emit('virtualInput', code, isPressed);
});
</script>

<template>
  <div
    v-if="isTouchDevice"
    class="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex items-end justify-between px-3 sm:px-5"
    :aria-label="t('battle.touch.padAria')"
  >
    <!-- 左下：半透明鍛鐵十字方向鍵 -->
    <div class="pointer-events-auto grid grid-cols-3 gap-1.5 touch-none select-none">
      <div />
      <button
        type="button"
        class="flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/45 bg-obsidian-base/65 text-champagne-soft backdrop-blur-sm active:bg-champagne/30"
        :aria-label="t('controls.slots.up')"
        @pointerdown.prevent="pressVirtual('GP_UP')"
        @pointerup.prevent="releaseVirtual('GP_UP')"
        @pointercancel.prevent="releaseVirtual('GP_UP')"
        @pointerleave.prevent="releaseVirtual('GP_UP')"
      >
        <ChevronUp class="h-5 w-5" />
      </button>
      <div />

      <button
        type="button"
        class="flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/45 bg-obsidian-base/65 text-champagne-soft backdrop-blur-sm active:bg-champagne/30"
        :aria-label="t('controls.slots.left')"
        @pointerdown.prevent="pressVirtual('GP_LEFT')"
        @pointerup.prevent="releaseVirtual('GP_LEFT')"
        @pointercancel.prevent="releaseVirtual('GP_LEFT')"
        @pointerleave.prevent="releaseVirtual('GP_LEFT')"
      >
        <ChevronLeft class="h-5 w-5" />
      </button>
      <button
        type="button"
        class="flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/45 bg-obsidian-base/65 text-champagne-soft backdrop-blur-sm active:bg-champagne/30"
        :aria-label="t('controls.slots.down')"
        @pointerdown.prevent="pressVirtual('GP_DOWN')"
        @pointerup.prevent="releaseVirtual('GP_DOWN')"
        @pointercancel.prevent="releaseVirtual('GP_DOWN')"
        @pointerleave.prevent="releaseVirtual('GP_DOWN')"
      >
        <ChevronDown class="h-5 w-5" />
      </button>
      <button
        type="button"
        class="flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/45 bg-obsidian-base/65 text-champagne-soft backdrop-blur-sm active:bg-champagne/30"
        :aria-label="t('controls.slots.right')"
        @pointerdown.prevent="pressVirtual('GP_RIGHT')"
        @pointerup.prevent="releaseVirtual('GP_RIGHT')"
        @pointercancel.prevent="releaseVirtual('GP_RIGHT')"
        @pointerleave.prevent="releaseVirtual('GP_RIGHT')"
      >
        <ChevronRight class="h-5 w-5" />
      </button>
    </div>

    <!-- 右下：四象動作圓鈕（近戰／遠程／跳躍／防禦） -->
    <div class="pointer-events-auto grid grid-cols-2 gap-2 touch-none select-none">
      <button
        type="button"
        class="flex h-12 w-12 items-center justify-center rounded-full border-2 border-mp-bright/70 bg-obsidian-base/70 font-serif text-xs font-black text-mp-bright backdrop-blur-sm active:bg-mp-deep/60"
        :aria-label="t('controls.slots.ranged')"
        @pointerdown.prevent="pressVirtual('GP_RANGED')"
        @pointerup.prevent="releaseVirtual('GP_RANGED')"
        @pointercancel.prevent="releaseVirtual('GP_RANGED')"
        @pointerleave.prevent="releaseVirtual('GP_RANGED')"
      >
        {{ t('battle.touch.rangedShort') }}
      </button>
      <button
        type="button"
        class="flex h-12 w-12 items-center justify-center rounded-full border-2 border-champagne/75 bg-obsidian-base/70 font-serif text-xs font-black text-champagne-soft backdrop-blur-sm active:bg-champagne/35"
        :aria-label="t('controls.slots.defend')"
        @pointerdown.prevent="pressVirtual('GP_DEF')"
        @pointerup.prevent="releaseVirtual('GP_DEF')"
        @pointercancel.prevent="releaseVirtual('GP_DEF')"
        @pointerleave.prevent="releaseVirtual('GP_DEF')"
      >
        {{ t('battle.touch.defendShort') }}
      </button>
      <button
        type="button"
        class="flex h-12 w-12 items-center justify-center rounded-full border-2 border-hp-bright/80 bg-hp-deep/45 font-serif text-xs font-black text-ink-primary backdrop-blur-sm active:bg-hp-bright/60"
        :aria-label="t('controls.slots.attack')"
        @pointerdown.prevent="pressVirtual('GP_ATK')"
        @pointerup.prevent="releaseVirtual('GP_ATK')"
        @pointercancel.prevent="releaseVirtual('GP_ATK')"
        @pointerleave.prevent="releaseVirtual('GP_ATK')"
      >
        {{ t('battle.touch.attackShort') }}
      </button>
      <button
        type="button"
        class="flex h-12 w-12 items-center justify-center rounded-full border-2 border-jade-soft/75 bg-obsidian-base/70 font-serif text-xs font-black text-jade-soft backdrop-blur-sm active:bg-jade/40"
        :aria-label="t('controls.slots.jump')"
        @pointerdown.prevent="pressVirtual('GP_JMP')"
        @pointerup.prevent="releaseVirtual('GP_JMP')"
        @pointercancel.prevent="releaseVirtual('GP_JMP')"
        @pointerleave.prevent="releaseVirtual('GP_JMP')"
      >
        {{ t('battle.touch.jumpShort') }}
      </button>
    </div>
  </div>
</template>
