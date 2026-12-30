import type { HeroId } from '@/engine/types';
import { createQuadProgram } from '@/engine/webgl/webglQuadRunner';

const VERTEX_SHADER_SRC = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = vec2(a_position.x * 0.5 + 0.5, 0.5 - a_position.y * 0.5);
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

// 純 GLSL 流體熱浪與四象元素泛光著色器：直接驅動原畫手繪火／冰／風漩渦與晨曦光束自然流動呼吸
const FRAGMENT_SHADER_SRC = `
precision mediump float;

uniform sampler2D u_tex;
uniform vec2 u_resolution;
uniform vec2 u_texSize;
uniform float u_time;
uniform float u_focusIndex;

varying vec2 v_uv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    v += amp * valueNoise(p);
    p = p * 2.03 + vec2(13.7, 7.3);
    amp *= 0.5;
  }
  return v;
}

// 精準重現 CSS object-cover 的 UV 座標，確保任何視窗比例零偏移
vec2 coverUv(vec2 screenUv, vec2 res, vec2 texSz) {
  float screenAspect = res.x / max(1.0, res.y);
  float texAspect = texSz.x / max(1.0, texSz.y);
  vec2 uv = screenUv;
  if (screenAspect > texAspect) {
    float scale = texAspect / screenAspect;
    uv.y = (uv.y - 0.5) * scale + 0.5;
  } else {
    float scale = screenAspect / texAspect;
    uv.x = (uv.x - 0.5) * scale + 0.5;
  }
  return uv;
}

// 精準扣除右下古城建築屋簷與城牆區域，避免石材建築跟著水面般扭曲
float skySwirlRegion(vec2 uv) {
  float leftFade = smoothstep(0.42, 0.52, uv.x);
  float bottomFade = 1.0 - smoothstep(0.50, 0.62, uv.y);
  // 排除右側主城樓屋頂與城牆（x > 0.77, y > 0.30）與中景塔樓
  float keepCastle = 1.0 - smoothstep(0.76, 0.83, uv.x) * smoothstep(0.28, 0.37, uv.y);
  float keepLeftTower = 1.0 - (smoothstep(0.65, 0.70, uv.x) * (1.0 - smoothstep(0.74, 0.78, uv.x)) * smoothstep(0.44, 0.51, uv.y));
  return leftFade * bottomFade * keepCastle * keepLeftTower;
}

void main() {
  vec2 uv = coverUv(v_uv, u_resolution, u_texSize);
  vec3 baseCol = texture2D(u_tex, uv).rgb;
  float skyMask = skySwirlRegion(uv);

  // 依據原畫自身色相與亮度自動辨識四象元素筆觸（完全貼合畫作，零外掛幾何線）
  float lum = dot(baseCol, vec3(0.299, 0.587, 0.114));
  float maxC = max(baseCol.r, max(baseCol.g, baseCol.b));
  float minC = min(baseCol.r, min(baseCol.g, baseCol.b));
  float sat = (maxC - minC) / max(0.001, maxC);

  // 1. 緋焰火流（高溫橘金與赤紅火焰筆觸）
  float fireMask = skyMask
    * smoothstep(0.32, 0.54, baseCol.r)
    * smoothstep(0.18, 0.42, baseCol.r - baseCol.b)
    * smoothstep(0.28, 0.52, sat)
    * smoothstep(0.26, 0.44, lum);

  // 2. 寒霜冰流（冷藍白高光霜霧筆觸）
  float iceMask = skyMask
    * smoothstep(0.42, 0.64, baseCol.b)
    * smoothstep(0.04, 0.22, baseCol.b - baseCol.r)
    * smoothstep(0.32, 0.55, lum);

  // 3. 青嵐風流（松石翠綠風帶筆觸）
  float windMask = skyMask
    * smoothstep(0.34, 0.52, baseCol.g)
    * smoothstep(0.02, 0.16, baseCol.g - baseCol.r)
    * smoothstep(-0.04, 0.10, baseCol.g - baseCol.b * 0.96)
    * smoothstep(0.20, 0.42, lum);

  // 4. 旗幟微風飄動遮罩（城樓右側兩面戰旗）
  float flagMask = smoothstep(0.70, 0.74, uv.x) * (1.0 - smoothstep(0.95, 0.99, uv.x))
    * smoothstep(0.16, 0.21, uv.y) * (1.0 - smoothstep(0.42, 0.47, uv.y))
    * smoothstep(0.18, 0.36, baseCol.r - baseCol.b);

  // 多層平滑噪聲流場（分別驅動火上升、冰旋流、風橫掃）
  float t = u_time;
  float nFire1 = fbm(uv * vec2(11.0, 9.0) + vec2(t * 0.18, t * 0.78)) - 0.5;
  float nFire2 = fbm(uv * vec2(18.0, 14.0) + vec2(-t * 0.24, t * 1.12)) - 0.5;
  vec2 fireOffset = vec2(nFire1 * 0.0085, nFire2 * 0.0115 - 0.0018 * sin(t * 2.4 + uv.y * 14.0)) * fireMask;

  float nIce1 = fbm(uv * vec2(9.0, 10.0) + vec2(-t * 0.42, t * 0.22)) - 0.5;
  float nIce2 = fbm(uv * vec2(15.0, 13.0) + vec2(-t * 0.65, -t * 0.18)) - 0.5;
  vec2 iceOffset = vec2(nIce1 * 0.009, nIce2 * 0.0065) * iceMask;

  float nWind = fbm(uv * vec2(8.0, 14.0) + vec2(-t * 0.85, t * 0.12)) - 0.5;
  vec2 windOffset = vec2(nWind * 0.010, sin(uv.x * 26.0 - t * 3.8) * 0.0045) * windMask;

  vec2 flagOffset = vec2(0.0, sin(uv.x * 34.0 - t * 4.4) * 0.0032) * flagMask;

  // 只對元素像素進行流體扭曲取樣，周圍建築與雲層保持 100% 銳利清晰
  vec2 totalOffset = fireOffset + iceOffset + windOffset + flagOffset;
  vec2 displacedUv = clamp(uv + totalOffset, vec2(0.001), vec2(0.999));
  vec3 flowCol = texture2D(u_tex, displacedUv).rgb;

  // 若位移點不小心採樣到暗背景，與原色柔和融合保留飽滿畫筆質感
  float elemWeight = clamp(fireMask + iceMask + windMask + flagMask, 0.0, 1.0);
  vec3 col = mix(baseCol, max(flowCol, baseCol * 0.86), elemWeight * 0.92);

  // 角色焦點微調加成（不浮誇，僅讓選中主角對應元素微微亮起呼吸）
  float fFire = 1.0 + 0.42 * (1.0 - step(0.5, abs(u_focusIndex - 0.0)));
  float fIce = 1.0 + 0.42 * (1.0 - step(0.5, abs(u_focusIndex - 1.0)));
  float fWind = 1.0 + 0.42 * (1.0 - step(0.5, abs(u_focusIndex - 2.0)));
  float fVolt = 1.0 + 0.50 * (1.0 - step(0.5, abs(u_focusIndex - 3.0)));

  // 流動泛光脈衝（沿著畫作自身脈絡前進的柔和光波）
  float fireWave = 0.5 + 0.5 * sin(uv.y * 16.0 + uv.x * 8.0 + t * 3.1 + nFire1 * 5.0);
  float iceWave = 0.5 + 0.5 * sin(uv.x * 15.0 - uv.y * 10.0 - t * 2.5 + nIce1 * 4.0);
  float windWave = 0.5 + 0.5 * sin(uv.x * 18.0 - t * 3.4 + nWind * 4.0);

  // 丁達爾斜射晨光與玄雷雲隙呼吸（貼合畫面中上斜射光束）
  float rayCoord = uv.x * 0.82 - uv.y * 0.56;
  float rayBand = smoothstep(0.28, 0.48, rayCoord) * (1.0 - smoothstep(0.54, 0.72, rayCoord));
  float rayZone = rayBand * (1.0 - smoothstep(0.36, 0.56, uv.y)) * smoothstep(0.18, 0.46, lum);
  float rayPulse = (0.5 + 0.5 * sin(t * 1.4 + uv.x * 6.0)) * rayZone;

  // 柔和低飽和原畫融合泛光（Additive 增量極度克制，保留油畫與水墨筆觸）
  col += vec3(0.24, 0.11, 0.03) * fireMask * (0.35 + 0.65 * fireWave) * fFire;
  col += vec3(0.06, 0.16, 0.24) * iceMask * (0.35 + 0.65 * iceWave) * fIce;
  col += vec3(0.05, 0.20, 0.14) * windMask * (0.35 + 0.65 * windWave) * fWind;
  col += vec3(0.15, 0.12, 0.05) * rayPulse * 0.48 * fVolt;

  // 偶發雲隙微金雷光呼吸（自然柔和、無生硬折線）
  float thunderBeat = pow(max(0.0, sin(t * 0.9 + 1.2) * sin(t * 2.7)), 6.0);
  float thunderZone = skyMask * smoothstep(0.55, 0.82, uv.x) * (1.0 - smoothstep(0.18, 0.34, uv.y));
  col += vec3(0.22, 0.18, 0.09) * thunderBeat * thunderZone * fVolt;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const HERO_FOCUS_INDEX: Record<HeroId, number> = {
  chixiao: 0,
  frost: 1,
  zephyr: 2,
  volt: 3,
};

export class TitleKeyArtShaderEngine {
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private quadBuffer: WebGLBuffer | null = null;
  private texture: WebGLTexture | null = null;
  private loadedImg: HTMLImageElement | null = null;

  private uResolution: WebGLUniformLocation | null = null;
  private uTexSize: WebGLUniformLocation | null = null;
  private uTime: WebGLUniformLocation | null = null;
  private uFocusIndex: WebGLUniformLocation | null = null;

  private texWidth = 1280;
  private texHeight = 720;
  private elapsed = 0;
  private focusIndex = 0;
  private isReady = false;
  private isDestroyed = false;

  public mount(canvas: HTMLCanvasElement, imageUrl: string, onReady?: () => void): boolean {
    this.canvas = canvas;
    this.isDestroyed = false;
    if (!this.initPipeline(canvas)) {
      return false;
    }

    const img = new Image();

    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.isDestroyed) {
        return;
      }
      this.loadedImg = img;
      this.uploadImageTexture(img);
      this.isReady = true;
      onReady?.();
    };
    img.src = imageUrl;

    return true;
  }

  public restoreContext(): void {
    if (this.isDestroyed || !this.canvas) {
      return;
    }
    if (!this.initPipeline(this.canvas)) {
      return;
    }
    if (this.loadedImg) {
      this.uploadImageTexture(this.loadedImg);
      this.isReady = true;
    }
  }

  private initPipeline(canvas: HTMLCanvasElement): boolean {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'default',
    });

    if (!gl) {
      return false;
    }

    const bundle = createQuadProgram(gl, VERTEX_SHADER_SRC, FRAGMENT_SHADER_SRC, 'a_position');

    if (!bundle) {
      return false;
    }

    const texture = gl.createTexture();

    if (!texture) {
      gl.deleteBuffer(bundle.buffer);
      gl.deleteProgram(bundle.program);

      return false;
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.gl = gl;
    this.program = bundle.program;
    this.quadBuffer = bundle.buffer;
    this.texture = texture;
    this.uResolution = gl.getUniformLocation(bundle.program, 'u_resolution');
    this.uTexSize = gl.getUniformLocation(bundle.program, 'u_texSize');
    this.uTime = gl.getUniformLocation(bundle.program, 'u_time');
    this.uFocusIndex = gl.getUniformLocation(bundle.program, 'u_focusIndex');

    return true;
  }

  private uploadImageTexture(img: HTMLImageElement): void {
    if (!this.gl || !this.texture) {
      return;
    }
    this.texWidth = img.naturalWidth || 1280;
    this.texHeight = img.naturalHeight || 720;
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
    this.gl.texImage2D(
      this.gl.TEXTURE_2D,
      0,
      this.gl.RGBA,
      this.gl.RGBA,
      this.gl.UNSIGNED_BYTE,
      img,
    );
  }

  public setFocusedHero(heroId: HeroId): void {
    this.focusIndex = HERO_FOCUS_INDEX[heroId];
  }

  public render(dt: number): void {
    if (!this.isReady || !this.gl || !this.program) {
      return;
    }
    this.elapsed += dt;
    const gl = this.gl;

    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.useProgram(this.program);
    gl.uniform2f(this.uResolution, gl.canvas.width, gl.canvas.height);
    gl.uniform2f(this.uTexSize, this.texWidth, this.texHeight);
    gl.uniform1f(this.uTime, this.elapsed);
    gl.uniform1f(this.uFocusIndex, this.focusIndex);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  public destroy(): void {
    this.isDestroyed = true;
    this.loadedImg = null;
    this.canvas = null;
    if (!this.gl) {
      return;
    }
    if (this.texture) {
      this.gl.deleteTexture(this.texture);
    }
    if (this.quadBuffer) {
      this.gl.deleteBuffer(this.quadBuffer);
    }
    if (this.program) {
      this.gl.deleteProgram(this.program);
    }
    this.gl = null;
    this.texture = null;
    this.quadBuffer = null;
    this.program = null;
    this.isReady = false;
  }
}
