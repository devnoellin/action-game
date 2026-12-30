<script setup lang="ts">
import { ref } from 'vue';
import type { HeroId } from '@/engine/types';
import { useTitleElementalFx } from './useTitleElementalFx';

const props = defineProps<{
  focusedHeroId: HeroId;
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const { isShaderReady } = useTitleElementalFx(canvasRef, () => props.focusedHeroId);
</script>

<template>
  <canvas
    ref="canvasRef"
    class="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300"
    :class="isShaderReady ? 'opacity-100' : 'opacity-0'"
    aria-hidden="true"
  />
</template>
