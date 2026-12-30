import { onMounted, onUnmounted, ref } from 'vue';

/**
 * 封裝觸控裝置偵測與虛擬手把按鍵狀態管理，並於元件卸載時自動釋放殘留按鍵。
 */
export function useTouchControls(onVirtualInput: (code: string, isPressed: boolean) => void) {
  const isTouchDevice = ref(false);
  const activeCodes = ref<Set<string>>(new Set());

  function pressVirtual(code: string): void {
    if (activeCodes.value.has(code)) {
      return;
    }
    activeCodes.value.add(code);
    onVirtualInput(code, true);
  }

  function releaseVirtual(code: string): void {
    if (!activeCodes.value.has(code)) {
      return;
    }
    activeCodes.value.delete(code);
    onVirtualInput(code, false);
  }

  function releaseAllVirtual(): void {
    for (const code of activeCodes.value) {
      onVirtualInput(code, false);
    }
    activeCodes.value.clear();
  }

  function handleFirstTouch(): void {
    isTouchDevice.value = true;
  }

  onMounted(() => {
    const hasCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const hasTouchPoints = (navigator.maxTouchPoints ?? 0) > 0;

    isTouchDevice.value = hasCoarsePointer || hasTouchPoints;
    window.addEventListener('touchstart', handleFirstTouch, { passive: true, once: true });
  });

  onUnmounted(() => {
    releaseAllVirtual();
    window.removeEventListener('touchstart', handleFirstTouch);
  });

  return {
    isTouchDevice,
    pressVirtual,
    releaseVirtual,
    releaseAllVirtual,
    handleFirstTouch,
  };
}
