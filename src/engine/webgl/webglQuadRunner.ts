export interface QuadProgramBundle {
  program: WebGLProgram;
  buffer: WebGLBuffer;
}

export interface CanvasSizeInfo {
  cssWidth: number;
  cssHeight: number;
  pixelWidth: number;
  pixelHeight: number;
}

export interface CanvasLoopCallbacks {
  onResize?: (size: CanvasSizeInfo) => void;
  onFrame: (dt: number) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export interface CanvasLoopHandle {
  start: () => void;
  stop: () => void;
  renderOnce: () => void;
  syncSize: () => CanvasSizeInfo;
  destroy: () => void;
}

export function compileWebglShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);

  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);

    return null;
  }

  return shader;
}

export function createQuadProgram(
  gl: WebGLRenderingContext,
  vertexSrc: string,
  fragmentSrc: string,
  posAttrName: string,
): QuadProgramBundle | null {
  const vs = compileWebglShader(gl, gl.VERTEX_SHADER, vertexSrc);
  const fs = compileWebglShader(gl, gl.FRAGMENT_SHADER, fragmentSrc);

  if (!vs || !fs) {
    return null;
  }

  const program = gl.createProgram();

  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);

    return null;
  }

  const buffer = gl.createBuffer();

  if (!buffer) {
    gl.deleteProgram(program);

    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const posLoc = gl.getAttribLocation(program, posAttrName);

  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  return { program, buffer };
}

function syncCanvasElementSize(
  canvas: HTMLCanvasElement,
  onResize?: (size: CanvasSizeInfo) => void,
): CanvasSizeInfo {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssWidth = Math.max(1, rect.width);
  const cssHeight = Math.max(1, rect.height);
  const pixelWidth = Math.max(1, Math.round(cssWidth * dpr));
  const pixelHeight = Math.max(1, Math.round(cssHeight * dpr));

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const info: CanvasSizeInfo = { cssWidth, cssHeight, pixelWidth, pixelHeight };

  onResize?.(info);

  return info;
}

interface LoopRuntimeFlags {
  rafId: number;
  lastMs: number;
  isVisible: boolean;
  isTabVisible: boolean;
  isContextLost: boolean;
  isActive: boolean;
}

function attachLoopObservers(
  canvas: HTMLCanvasElement,
  flags: LoopRuntimeFlags,
  callbacks: CanvasLoopCallbacks,
  actions: { syncSize: () => CanvasSizeInfo; start: () => void; stop: () => void },
): () => void {
  const resizeObserver = new ResizeObserver(() => {
    actions.syncSize();
    if (flags.isActive && !flags.isContextLost) {
      callbacks.onFrame(0);
    }
  });

  resizeObserver.observe(canvas);

  const intersectionObserver = new IntersectionObserver((entries) => {
    flags.isVisible = entries.some((entry) => entry.isIntersecting);
    if (flags.isVisible && flags.isActive) {
      actions.start();
    } else {
      actions.stop();
    }
  });

  intersectionObserver.observe(canvas);

  const handleVisibility = (): void => {
    flags.isTabVisible = !document.hidden;
    if (flags.isTabVisible && flags.isActive) {
      actions.start();
    } else {
      actions.stop();
    }
  };

  document.addEventListener('visibilitychange', handleVisibility);

  const handleContextLost = (event: Event): void => {
    event.preventDefault();
    flags.isContextLost = true;
    actions.stop();
    callbacks.onContextLost?.();
  };
  const handleContextRestored = (): void => {
    flags.isContextLost = false;
    actions.syncSize();
    callbacks.onContextRestored?.();
    if (flags.isActive) {
      actions.start();
    }
  };

  canvas.addEventListener('webglcontextlost', handleContextLost);
  canvas.addEventListener('webglcontextrestored', handleContextRestored);

  return () => {
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    document.removeEventListener('visibilitychange', handleVisibility);
    canvas.removeEventListener('webglcontextlost', handleContextLost);
    canvas.removeEventListener('webglcontextrestored', handleContextRestored);
  };
}

/** 共用 WebGL Canvas 生命週期控制器：自動處理 DPR、視窗外與背景分頁暫停、降噪模式與 Context Lost 恢復 */
export function mountCanvasLoop(
  canvas: HTMLCanvasElement,
  callbacks: CanvasLoopCallbacks,
): CanvasLoopHandle {
  const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flags: LoopRuntimeFlags = {
    rafId: 0,
    lastMs: 0,
    isVisible: true,
    isTabVisible: !document.hidden,
    isContextLost: false,
    isActive: false,
  };

  const syncSize = (): CanvasSizeInfo => syncCanvasElementSize(canvas, callbacks.onResize);

  const stop = (): void => {
    if (flags.rafId) {
      cancelAnimationFrame(flags.rafId);
      flags.rafId = 0;
    }
  };

  const tick = (nowMs: number): void => {
    if (!flags.isActive || !flags.isVisible || !flags.isTabVisible || flags.isContextLost) {
      flags.rafId = 0;

      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - flags.lastMs) / 1000));

    flags.lastMs = nowMs;
    callbacks.onFrame(dt);
    flags.rafId = isReducedMotion ? 0 : requestAnimationFrame(tick);
  };

  const start = (): void => {
    flags.isActive = true;
    if (flags.rafId || !flags.isVisible || !flags.isTabVisible || flags.isContextLost) {
      return;
    }
    flags.lastMs = performance.now();
    if (isReducedMotion) {
      callbacks.onFrame(0.016);

      return;
    }
    flags.rafId = requestAnimationFrame(tick);
  };

  const renderOnce = (): void => {
    if (!flags.isContextLost) {
      callbacks.onFrame(0);
    }
  };

  const detachObservers = attachLoopObservers(canvas, flags, callbacks, { syncSize, start, stop });

  syncSize();

  return {
    start,
    stop: () => {
      flags.isActive = false;
      stop();
    },
    renderOnce,
    syncSize,
    destroy: () => {
      flags.isActive = false;
      stop();
      detachObservers();
    },
  };
}
