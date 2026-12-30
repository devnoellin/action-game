import { onMounted, onUnmounted, watch, type Ref } from 'vue';
import type { FighterKindId } from '@/engine/types';
import { mountCanvasLoop, type CanvasLoopHandle } from '@/engine/webgl/webglQuadRunner';
import { HeroAuraShaderEngine } from './heroAuraShader';
import { HERO_AURA_INITIAL_DT } from '../rosterDisplayHelpers';

/**
 * 封裝角色展示卡片的 WebGL 四象氣場著色器生命週期與英雄切換同步。
 */
export function useHeroAuraCanvas(
  canvasRef: Ref<HTMLCanvasElement | null>,
  getHeroId: () => FighterKindId,
): void {
  const shaderEngine = new HeroAuraShaderEngine();
  let loopHandle: CanvasLoopHandle | null = null;
  let isMountedGl = false;

  watch(
    getHeroId,
    (hid) => {
      shaderEngine.setHero(hid);
      if (isMountedGl) {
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
      onResize: ({ cssWidth, cssHeight }) => shaderEngine.setSize(cssWidth, cssHeight),
      onFrame: (dt) => shaderEngine.render(dt),
      onContextRestored: () => shaderEngine.restoreContext(),
    });

    isMountedGl = shaderEngine.mount(canvas);
    if (!isMountedGl) {
      loopHandle.destroy();
      loopHandle = null;

      return;
    }
    shaderEngine.setHero(getHeroId());
    shaderEngine.render(HERO_AURA_INITIAL_DT);
    loopHandle.start();
  });

  onUnmounted(() => {
    loopHandle?.destroy();
    loopHandle = null;
    shaderEngine.destroy();
  });
}
