<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';

const props = withDefaults(
  defineProps<{
    maxWidthClass?: string;
    positionMode?: 'fixed' | 'absolute';
    zIndexClass?: string;
    panelClass?: string;
    canCloseOnBackdrop?: boolean;
    canCloseOnEscape?: boolean;
    ariaLabel?: string;
  }>(),
  {
    maxWidthClass: 'max-w-xl',
    positionMode: 'fixed',
    zIndexClass: 'z-50',
    panelClass: '',
    canCloseOnBackdrop: true,
    canCloseOnEscape: true,
    ariaLabel: undefined,
  },
);

const emit = defineEmits<{ close: [] }>();

function handleKeyDown(event: KeyboardEvent): void {
  if (props.canCloseOnEscape && event.code === 'Escape') {
    emit('close');
  }
}

function handleBackdropClick(): void {
  if (props.canCloseOnBackdrop) {
    emit('close');
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
});
</script>

<template>
  <div
    class="inset-0 flex items-center justify-center bg-obsidian-base/84 p-4 backdrop-blur-sm"
    :class="[positionMode === 'fixed' ? 'fixed' : 'absolute', zIndexClass]"
    role="dialog"
    aria-modal="true"
    :aria-label="ariaLabel"
    @click.self="handleBackdropClick"
  >
    <div class="arcade-panel w-full" :class="[maxWidthClass, panelClass]">
      <slot />
    </div>
  </div>
</template>
