import { onMounted, onUnmounted, ref, watch, type Ref } from 'vue';
import { UI_ART_PATHS } from '@/engine/assets/artPaths';
import type { HeroId } from '@/engine/types';
import { mountCanvasLoop, type CanvasLoopHandle } from '@/engine/webgl/webglQuadRunner';
import { TitleKeyArtShaderEngine } from './titleKeyArtShader';

/**
 * 封裝標題畫面 WebGL 主視覺特效的生命週期、聚焦英雄同步與銷毀清理。
 */
export function useTitleElementalFx(
  canvasRef: Ref<HTMLCanvasElement | null>,
  getFocusedHeroId: () => HeroId,
): { isShaderReady: Ref<boolean> } {
  const isShaderReady = ref(false);
  const engine = new TitleKeyArtShaderEngine();
  let loopHandle: CanvasLoopHandle | null = null;

  watch(
    getFocusedHeroId,
    (hid) => {
      engine.setFocusedHero(hid);
      if (isShaderReady.value) {
        loopHandle?.renderOnce();
      }
    },
    { immediate: true },
  );

  onMounted(() => {
    const canvas = canvasRef.value;

    if (!canvas) {
      return;
    }

    loopHandle = mountCanvasLoop(canvas, {
      onFrame: (dt) => engine.render(dt),
      onContextRestored: () => engine.restoreContext(),
    });

    const isMounted = engine.mount(canvas, UI_ART_PATHS.titleKeyArt, () => {
      isShaderReady.value = true;
      loopHandle?.syncSize();
      loopHandle?.renderOnce();
      loopHandle?.start();
    });

    if (!isMounted) {
      loopHandle.destroy();
      loopHandle = null;
    }
  });

  onUnmounted(() => {
    loopHandle?.destroy();
    loopHandle = null;
    engine.destroy();
  });

  return { isShaderReady };
}
