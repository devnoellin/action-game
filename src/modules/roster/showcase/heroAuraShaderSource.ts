export const HERO_AURA_VERTEX_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// WebGL GLSL 寬幅全舞台四象背景特效（烈焰／飄雪／疾風／雷暴分叉閃電）＋寫實曜石青銅石台
export const HERO_AURA_FRAGMENT_SRC = `
precision mediump float;

uniform vec2 u_res;
uniform float u_time;
uniform float u_heroIdx;

varying vec2 v_uv;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.53);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

// 線性折線雜訊（專供閃電產生銳利折角，絕不圓滑彎曲）
float sharpLinearNoise(float x, float seed) {
  float i = floor(x);
  float f = fract(x);
  float a = hash11(i * 19.31 + seed * 7.13) - 0.5;
  float b = hash11((i + 1.0) * 19.31 + seed * 7.13) - 0.5;
  return mix(a, b, f);
}

float boltJitter(float y, float seed) {
  return sharpLinearNoise(y * 4.5, seed) * 0.34
    + sharpLinearNoise(y * 13.0, seed + 17.3) * 0.13
    + sharpLinearNoise(y * 32.0, seed + 41.9) * 0.045;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.04 + vec2(9.2, 5.7);
    a *= 0.5;
  }
  return v;
}

float warpedFbm(vec2 p, vec2 drift, float t) {
  vec2 q = vec2(
    fbm(p + drift * t),
    fbm(p + vec2(5.2, 1.3) + drift * t * 1.15)
  );
  return fbm(p + 2.3 * q + drift * t * 0.72);
}

vec4 renderStonePedestal(vec2 px, vec2 center, float rx, vec3 elemMid, vec3 elemHot, float t) {
  float ry = rx * 0.27;
  float depth = 13.0;
  vec2 dTop = vec2((px.x - center.x) / rx, (px.y - center.y) / ry);
  vec2 dBot = vec2((px.x - center.x) / rx, (px.y - (center.y + depth)) / ry);
  float rTop = length(dTop);
  float rBot = length(dBot);

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  vec2 dSh = vec2((px.x - center.x) / (rx * 1.18), (px.y - (center.y + depth + 4.0)) / (ry * 1.3));
  float sh = smoothstep(1.05, 0.45, length(dSh)) * 0.48;
  col = vec3(0.02, 0.03, 0.05);
  alpha = sh;

  float inSide = step(center.y, px.y) * step(abs(px.x - center.x), rx) * step(rBot, 1.0) * step(0.95, rTop);
  if (inSide > 0.5) {
    float nx = clamp((px.x - center.x) / rx, -1.0, 1.0);
    float stoneGrain = fbm(px * 0.14) * 0.14;
    float flute = smoothstep(0.35, 0.9, abs(sin(nx * 14.0)));
    float spec = pow(max(0.0, 1.0 - abs(nx + 0.22)), 2.5) * 0.28;
    vec3 sideCol = vec3(0.11, 0.14, 0.20) * (0.72 + flute * 0.35) + stoneGrain + vec3(0.18, 0.20, 0.26) * spec;

    float edgeY = center.y + depth + ry * sqrt(max(0.0, 1.0 - nx * nx));
    float botRim = 1.0 - smoothstep(1.2, 2.8, abs(px.y - edgeY));
    sideCol = mix(sideCol, vec3(0.76, 0.60, 0.30) + spec * 0.35, botRim * 0.92);
    float midY = 1.0 - abs((px.y - (center.y + depth * 0.52 + ry * 0.55 * sqrt(max(0.0, 1.0 - nx * nx)))) / 4.2);
    float stud = smoothstep(0.92, 0.99, abs(cos(nx * 7.85))) * smoothstep(0.3, 0.85, midY);
    sideCol = mix(sideCol, vec3(0.94, 0.80, 0.48), stud * 0.86);

    col = sideCol;
    // 石台側面改為半透明，讓底層手繪石磚隱約穿透，僅青銅飾邊與鉚釘保持高實度
    alpha = clamp(0.46 + botRim * 0.38 + stud * 0.32, 0.0, 0.88);
  }

  if (rTop <= 1.02) {
    float edgeAA = 1.0 - smoothstep(0.96, 1.02, rTop);
    float grain = fbm(dTop * 5.2 + vec2(2.3, 1.7));
    float microCrack = smoothstep(0.46, 0.52, abs(fbm(dTop * 9.0) - 0.5));
    vec3 basalt = vec3(0.08, 0.11, 0.17) + grain * 0.085 - (1.0 - microCrack) * 0.03;

    float pulse = 0.78 + 0.22 * sin(t * 2.8);
    float centerBounce = exp(-rTop * rTop * 2.1) * pulse;
    basalt += elemMid * centerBounce * 0.64;

    float runeRing = exp(-pow((rTop - 0.73) / 0.042, 2.0));
    float angle = atan(dTop.y, dTop.x);
    float runeSegs = 0.55 + 0.45 * sin(angle * 12.0 + t * 0.8);
    float runeGlow = runeRing * runeSegs * (0.78 + 0.22 * pulse);
    basalt += mix(elemMid, elemHot, 0.58) * runeGlow * 1.1;

    float goldRing = smoothstep(0.84, 0.91, rTop) * (1.0 - smoothstep(0.96, 1.01, rTop));
    float metalHighlight = 0.55 + 0.45 * cos(angle + 1.1);
    vec3 goldCol = mix(vec3(0.48, 0.36, 0.17), vec3(0.96, 0.84, 0.56), metalHighlight);
    basalt = mix(basalt, goldCol, goldRing * 0.94);

    // 舞台盤面採通透曜石玻璃質感：中央半透明顯露底層地面，符文光環與青銅外框明亮清晰
    float discAlpha = clamp(0.32 + smoothstep(0.35, 0.92, rTop) * 0.22 + runeGlow * 0.40 + goldRing * 0.52, 0.0, 0.88) * edgeAA;
    col = mix(col, basalt, edgeAA);
    alpha = max(alpha * (1.0 - edgeAA * 0.55), discAlpha);
  }

  return vec4(col, alpha);
}

vec4 renderFireBackdrop(vec2 q, float stageMask, float t) {
  float h = clamp(q.y, 0.0, 1.0);
  float warp = warpedFbm(vec2(q.x * 2.4, h * 2.5), vec2(0.08, -0.95), t);
  float detail = fbm(vec2(q.x * 5.8, h * 5.2 - t * 2.4));

  float arch = 1.0 - q.x * q.x * 0.42;
  float shape = arch - h * 0.92;
  float density = shape + (warp - 0.43) * 1.12 + (detail - 0.5) * 0.36;
  float mask = smoothstep(0.0, 0.56, density) * smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.80, 1.0, h)) * stageMask;

  vec2 ep = vec2(q.x * 8.0 + sin(h * 5.0 - t * 2.0) * 0.4, h * 6.0 - t * 1.5);
  vec2 ec = floor(ep);
  vec2 ef = fract(ep) - 0.5;
  float ernd = hash21(ec + 4.1);
  float ember = step(0.76, ernd) * exp(-length(ef) * 12.0) * stageMask
    * smoothstep(0.03, 0.18, h) * (1.0 - h * 0.5);

  vec3 col = mix(vec3(0.46, 0.08, 0.04), vec3(0.88, 0.32, 0.08), smoothstep(0.06, 0.44, density));
  col = mix(col, vec3(1.0, 0.68, 0.22), smoothstep(0.42, 0.74, density));
  col = mix(col, vec3(1.0, 0.94, 0.76), smoothstep(0.74, 0.98, density));
  col += vec3(1.0, 0.82, 0.42) * ember * 0.9;

  return vec4(col, clamp(mask * 0.56 + ember * 0.68, 0.0, 0.76));
}

float snowLayer(vec2 q, float scale, float fallSpeed, float windDrift, float t, float seed) {
  vec2 p = vec2(q.x * scale + sin(q.y * 3.2 + t * 1.3 + seed) * 0.28 + t * windDrift, q.y * scale + t * fallSpeed);
  vec2 cell = floor(p);
  vec2 f = fract(p) - 0.5;
  float rnd = hash21(cell + seed);
  if (rnd < 0.48) return 0.0;

  vec2 jitter = vec2(hash21(cell + seed + 19.3) - 0.5, hash21(cell + seed + 73.1) - 0.5) * 0.54;
  vec2 d = f - jitter;
  float dist = length(d);
  float size = mix(0.09, 0.20, fract(rnd * 13.7));
  float ang = atan(d.y, d.x) + t * (rnd - 0.5) * 2.2;
  float star = 0.66 + 0.34 * cos(ang * 6.0);
  float core = smoothstep(size * star, size * 0.14, dist);
  float halo = exp(-dist * 9.0) * 0.42;
  float twinkle = 0.65 + 0.35 * sin(t * 4.5 + rnd * 31.4);
  return (core + halo) * twinkle;
}

vec4 renderFrostBackdrop(vec2 q, float stageMask, float t) {
  float h = clamp(q.y, 0.0, 1.0);
  float s1 = snowLayer(q, 5.2, 0.66, -0.32, t, 1.7);
  float s2 = snowLayer(q, 8.2, 0.46, -0.22, t, 8.3) * 0.82;
  float s3 = snowLayer(q, 12.0, 0.32, -0.14, t, 15.9) * 0.58;
  float snow = clamp(s1 + s2 + s3, 0.0, 1.3) * stageMask * (1.0 - smoothstep(0.88, 1.0, h));

  float lowBand = exp(-h * 4.2) * stageMask;
  float coldMist = fbm(vec2(q.x * 2.6 - t * 0.36, h * 3.6)) * lowBand * 0.62;
  float skyHaze = fbm(vec2(q.x * 1.9 + t * 0.15, h * 2.2)) * smoothstep(0.15, 0.85, h) * stageMask * 0.24;

  vec3 mistCol = mix(vec3(0.20, 0.52, 0.78), vec3(0.72, 0.92, 1.0), clamp(coldMist + skyHaze, 0.0, 1.0));
  vec3 snowCol = mix(vec3(0.72, 0.92, 1.0), vec3(0.98, 0.99, 1.0), clamp(snow, 0.0, 1.0));

  vec3 col = mistCol * (coldMist + skyHaze) + snowCol * snow;
  float alpha = clamp((coldMist + skyHaze) * 0.44 + snow * 0.88, 0.0, 0.90);
  return vec4(col, alpha);
}

vec4 renderWindBackdrop(vec2 q, float stageMask, float t) {
  float h = clamp(q.y, 0.0, 1.0);
  float flow = warpedFbm(vec2(q.x * 2.2, h * 2.4), vec2(-0.92, -0.45), t);
  float ribbons = pow(max(0.0, sin(h * 15.0 - t * 5.8 + q.x * 3.6 + flow * 3.0)), 4.5);

  float env = stageMask * smoothstep(0.0, 0.10, h) * (1.0 - smoothstep(0.82, 1.0, h));
  float body = smoothstep(0.24, 0.74, flow) * env * 0.62;
  float slash = ribbons * env * (0.42 + 0.58 * flow);

  vec3 col = mix(vec3(0.07, 0.38, 0.31), vec3(0.28, 0.78, 0.60), body + 0.25);
  col = mix(col, vec3(0.86, 1.0, 0.94), clamp(slash * 1.25, 0.0, 1.0));

  float alpha = clamp(body * 0.34 + slash * 0.66, 0.0, 0.74);
  return vec4(col, alpha);
}

float jaggedLightningBolt(vec2 q, float topX, float botX, float phaseOff, float seed, float t, float speed, out float corona) {
  float cycle = fract(t * speed + phaseOff);
  // 雙段回擊＋高佔空比（四道交錯 0/0.25/0.5/0.75 相位，保證任何瞬間皆有 2~3 道主閃電劈落）
  float strike1 = smoothstep(0.0, 0.03, cycle) * (1.0 - smoothstep(0.28, 0.44, cycle));
  float strike2 = smoothstep(0.36, 0.40, cycle) * (1.0 - smoothstep(0.56, 0.70, cycle)) * 0.85;
  float life = max(strike1, strike2);
  if (life < 0.01) {
    corona = 0.0;
    return 0.0;
  }

  float boltId = floor(t * speed + phaseOff) * 3.17 + seed;
  float h = clamp(q.y, 0.0, 1.0);
  float baseLine = mix(botX, topX, h);
  float mainX = baseLine + boltJitter(h, boltId) * (0.28 + 0.95 * sin(h * 3.14159));

  float dMain = abs(q.x - mainX);
  float core = smoothstep(0.024, 0.004, dMain);
  float innerGlow = exp(-dMain * 15.0) * 0.92;
  float outerGlow = exp(-dMain * 5.2) * 0.52;

  float b1Start = 0.48 + hash11(boltId + 3.1) * 0.26;
  float b1Dir = hash11(boltId + 5.7) > 0.5 ? 1.0 : -1.0;
  float b1Span = (b1Start - h) / 0.42;
  float inB1 = step(0.0, b1Span) * (1.0 - smoothstep(0.68, 1.0, b1Span));
  float b1Base = mix(botX, topX, b1Start) + boltJitter(b1Start, boltId) * (0.28 + 0.95 * sin(b1Start * 3.14159));
  float b1X = b1Base + b1Dir * b1Span * 0.52 + boltJitter(h * 1.4, boltId + 29.0) * 0.5 * b1Span;
  float dB1 = abs(q.x - b1X);
  float branch1 = (smoothstep(0.015, 0.003, dB1) + exp(-dB1 * 24.0) * 0.62) * inB1 * 0.92;

  float b2Start = 0.28 + hash11(boltId + 9.4) * 0.24;
  float b2Dir = -b1Dir;
  float b2Span = (b2Start - h) / 0.32;
  float inB2 = step(0.0, b2Span) * (1.0 - smoothstep(0.62, 1.0, b2Span));
  float b2Base = mix(botX, topX, b2Start) + boltJitter(b2Start, boltId) * (0.28 + 0.95 * sin(b2Start * 3.14159));
  float b2X = b2Base + b2Dir * b2Span * 0.42 + boltJitter(h * 1.8, boltId + 53.0) * 0.4 * b2Span;
  float dB2 = abs(q.x - b2X);
  float branch2 = (smoothstep(0.012, 0.0025, dB2) + exp(-dB2 * 28.0) * 0.5) * inB2 * 0.78;

  float vertMask = smoothstep(0.0, 0.05, h) * (1.0 - smoothstep(0.92, 1.0, h));
  corona = outerGlow * life * vertMask;
  return (core + innerGlow + branch1 + branch2) * life * vertMask;
}

vec4 renderVoltBackdrop(vec2 q, float stageMask, float t) {
  float h = clamp(q.y, 0.0, 1.0);
  float c1 = 0.0;
  float c2 = 0.0;
  float c3 = 0.0;
  float c4 = 0.0;

  // 四道均勻錯相（0.0 / 0.25 / 0.5 / 0.75），絕不出現空窗黑畫面
  float b1 = jaggedLightningBolt(q, -0.62, -0.22, 0.00, 1.3, t, 0.85, c1);
  float b2 = jaggedLightningBolt(q, 0.58, 0.20, 0.25, 4.7, t, 0.85, c2);
  float b3 = jaggedLightningBolt(q, -0.14, 0.28, 0.50, 8.2, t, 0.85, c3);
  float b4 = jaggedLightningBolt(q, 0.26, -0.34, 0.75, 12.6, t, 0.85, c4);

  float bolts = clamp((b1 + b2 + b3 + b4) * stageMask, 0.0, 2.0);
  float coronaSum = clamp((c1 + c2 + c3 + c4) * stageMask, 0.0, 1.2);

  float cloud = fbm(vec2(q.x * 2.1 + t * 0.14, h * 2.8));
  float upperCloud = smoothstep(0.28, 0.92, h) * smoothstep(0.32, 0.76, cloud) * stageMask;
  float flashGlow = upperCloud * (0.28 + coronaSum * 0.75);

  float arcY = 0.05 + sharpLinearNoise(q.x * 16.0, floor(t * 14.0) * 5.3) * 0.045;
  float groundArc = exp(-abs(h - arcY) * 44.0) * (1.0 - smoothstep(0.38, 0.78, abs(q.x)))
    * (0.45 + 0.55 * sin(t * 17.0 + q.x * 9.0)) * stageMask;

  vec3 cloudCol = mix(vec3(0.16, 0.24, 0.48), vec3(0.68, 0.62, 0.36), clamp(coronaSum, 0.0, 1.0)) * flashGlow;
  vec3 coronaCol = vec3(0.95, 0.74, 0.26) * coronaSum * 0.72;
  vec3 boltCol = mix(vec3(0.98, 0.82, 0.32), vec3(1.0, 0.99, 0.95), clamp(bolts * 0.78, 0.0, 1.0)) * bolts;
  boltCol += vec3(0.68, 0.88, 1.0) * smoothstep(0.55, 1.35, bolts) * 0.52;
  vec3 groundCol = vec3(1.0, 0.92, 0.62) * max(0.0, groundArc) * 0.9;

  vec3 col = cloudCol + coronaCol + boltCol + groundCol;
  float alpha = clamp(flashGlow * 0.34 + coronaSum * 0.52 + bolts * 0.95 + max(0.0, groundArc) * 0.72, 0.0, 0.94);
  return vec4(col, alpha);
}

void main() {
  vec2 px = v_uv * u_res;
  float isDesktop = step(520.0, u_res.x);
  vec2 center = vec2(
    mix(u_res.x * 0.5, u_res.x * 0.172, isDesktop),
    mix(u_res.y * 0.35, u_res.y * 0.555, isDesktop)
  );
  float rx = mix(56.0, 64.0, isDesktop);

  vec3 elemMid = vec3(0.88, 0.38, 0.16);
  vec3 elemHot = vec3(1.0, 0.86, 0.54);
  if (u_heroIdx > 0.5 && u_heroIdx < 1.5) {
    elemMid = vec3(0.32, 0.66, 0.88);
    elemHot = vec3(0.88, 0.98, 1.0);
  } else if (u_heroIdx >= 1.5 && u_heroIdx < 2.5) {
    elemMid = vec3(0.24, 0.70, 0.54);
    elemHot = vec3(0.84, 1.0, 0.92);
  } else if (u_heroIdx >= 2.5) {
    elemMid = vec3(0.86, 0.70, 0.28);
    elemHot = vec3(1.0, 0.97, 0.86);
  }

  float stageHalfW = mix(u_res.x * 0.48, u_res.x * 0.23, isDesktop);
  float stageMask = (1.0 - smoothstep(stageHalfW * 0.52, stageHalfW, abs(px.x - center.x)))
    * smoothstep(0.0, 12.0, px.x)
    * smoothstep(0.0, 10.0, px.y)
    * smoothstep(0.0, 12.0, u_res.y - px.y);

  // 氣場平滑消融於石台地面處，讓底層手繪背景與石磚完整銜接
  float rawQy = (center.y + 12.0 - px.y) / max(1.0, center.y + 12.0);
  float aboveFloor = smoothstep(-0.08, 0.16, rawQy);
  vec2 q = vec2(
    (px.x - center.x) / max(1.0, stageHalfW * 0.88),
    clamp(rawQy, 0.0, 1.0)
  );

  vec4 bgVfx = vec4(0.0);
  if (stageMask * aboveFloor > 0.005) {
    float effMask = stageMask * aboveFloor;
    if (u_heroIdx < 0.5) bgVfx = renderFireBackdrop(q, effMask, u_time);
    else if (u_heroIdx < 1.5) bgVfx = renderFrostBackdrop(q, effMask, u_time);
    else if (u_heroIdx < 2.5) bgVfx = renderWindBackdrop(q, effMask, u_time);
    else bgVfx = renderVoltBackdrop(q, effMask, u_time);
  }

  float glowR = stageHalfW * 0.95;
  float backGlow = pow(max(0.0, 1.0 - length(px - vec2(center.x, center.y - 24.0)) / max(1.0, glowR)), 2.2) * 0.16;

  vec4 ped = renderStonePedestal(px, center, rx, elemMid, elemHot, u_time);

  vec3 outCol = elemMid * backGlow + bgVfx.rgb * bgVfx.a;
  float outAlpha = clamp(backGlow + bgVfx.a, 0.0, 1.0);

  // 以半透明石台覆蓋氣場，保留底層石磚透視感
  outCol = mix(outCol, ped.rgb, ped.a);
  outAlpha = clamp(outAlpha * (1.0 - ped.a) + ped.a, 0.0, 1.0);

  if (u_heroIdx >= 2.5 && ped.a > 0.25) {
    outCol += bgVfx.rgb * bgVfx.a * 0.28;
  }

  gl_FragColor = vec4(clamp(outCol, 0.0, 1.0) * outAlpha, outAlpha);
}
`;
