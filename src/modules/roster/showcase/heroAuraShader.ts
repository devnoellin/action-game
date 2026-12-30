import type { FighterKindId, HeroId } from '@/engine/types';
import { createQuadProgram } from '@/engine/webgl/webglQuadRunner';
import {
  HERO_AURA_FRAGMENT_SRC,
  HERO_AURA_VERTEX_SRC,
} from './heroAuraShaderSource';

const HERO_INDEX: Record<HeroId, number> = {
  chixiao: 0,
  frost: 1,
  zephyr: 2,
  volt: 3,
};

export class HeroAuraShaderEngine {
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private uRes: WebGLUniformLocation | null = null;
  private uTime: WebGLUniformLocation | null = null;
  private uHeroIdx: WebGLUniformLocation | null = null;

  private elapsed = 0;
  private heroIdx = 0;
  private cssWidth = 640;
  private cssHeight = 200;

  public mount(canvas: HTMLCanvasElement): boolean {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      depth: false,
      stencil: false,
    });

    if (!gl) {
      return false;
    }

    const bundle = createQuadProgram(gl, HERO_AURA_VERTEX_SRC, HERO_AURA_FRAGMENT_SRC, 'a_pos');

    if (!bundle) {
      return false;
    }

    this.gl = gl;
    this.program = bundle.program;
    this.buffer = bundle.buffer;
    this.uRes = gl.getUniformLocation(bundle.program, 'u_res');
    this.uTime = gl.getUniformLocation(bundle.program, 'u_time');
    this.uHeroIdx = gl.getUniformLocation(bundle.program, 'u_heroIdx');

    return true;
  }

  public restoreContext(): void {
    if (!this.canvas) {
      return;
    }
    this.mount(this.canvas);
  }

  public setSize(cssWidth: number, cssHeight: number): void {
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
  }

  public setHero(kindId: FighterKindId): void {
    if (kindId === 'chixiao' || kindId === 'frost' || kindId === 'zephyr' || kindId === 'volt') {
      this.heroIdx = HERO_INDEX[kindId];
    } else {
      this.heroIdx = 0;
    }
  }

  public render(dt: number): void {
    if (!this.gl || !this.program) {
      return;
    }
    this.elapsed += dt;
    const gl = this.gl;

    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform2f(this.uRes, this.cssWidth, this.cssHeight);
    gl.uniform1f(this.uTime, this.elapsed);
    gl.uniform1f(this.uHeroIdx, this.heroIdx);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  public destroy(): void {
    this.canvas = null;
    if (!this.gl) {
      return;
    }
    if (this.buffer) {
      this.gl.deleteBuffer(this.buffer);
    }
    if (this.program) {
      this.gl.deleteProgram(this.program);
    }
    this.gl = null;
    this.buffer = null;
    this.program = null;
  }
}
