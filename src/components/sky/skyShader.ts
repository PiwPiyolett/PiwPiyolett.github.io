/*
 * The page-wide night sky, one full-screen fragment shader (WebGL2).
 * Everything is procedural: no textures to download.
 *
 * Layers, back to front:
 *   gradient (space → clouds → moonlit night, driven by uDepth 0..3)
 *   moon glow · stars (3 parallax layers, twinkling) · nebula + dust band (space only)
 *   shooting stars · the moon disc · clouds (2–3 fbm layers, lit from the moon)
 * Below the horizon: a sea of world-space waves (+ cursor ripples) that reflects all of the
 * above by looking the reflected ray back up in skyAt(), with Fresnel and moon glitter · dither
 *
 * Coordinates: `px` is CSS pixels from the top-left of the viewport (y down), so the
 * uniforms coming from the DOM (moon, meteors) need no conversion.
 */
export const skyVertex = /* glsl */ `#version 300 es
void main() {
  // one triangle that covers the screen, no vertex buffer needed
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const skyFragment = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2  uRes;       // viewport, CSS px
uniform float uDpr;       // render pixels per CSS px
uniform float uTime;
uniform float uDepth;     // story depth 0..3
uniform float uScroll;    // CSS px scrolled
uniform vec2  uMouse;     // -1..1, smoothed
uniform vec3  uAccent;
uniform vec4  uMoon;      // x, y, radius (CSS px), visibility
uniform vec4  uMet[12];   // shooting stars: x0, y0, angle, start time (0 = free slot)
uniform vec2  uMetB[12];   // speed (px/s), tail length (px)
uniform float uHigh;      // 1 on capable devices: more cloud detail
uniform float uHorizon;   // sea horizon, CSS px from the top (off-screen when the sea is not in view)
uniform vec4  uRip[12];   // water ripples: x (CSS px), depth below the horizon (CSS px), start time, strength in m (0 = free)

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec4 hash42(vec2 p) {
  vec4 p4 = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
  p4 += dot(p4, p4.wzxy + 33.33);
  return fract((p4.xxyz + p4.yzzw) * p4.zywx);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x),
             mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p, int oct) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    v += a * noise(p);
    p = r * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}

// One star layer on a hash grid: each cell may hold one star with its own size,
// brightness, colour and twinkle rate. Cost is constant however many stars there are.
vec3 stars(vec2 px, float cell, float dens, float seed, float t, float sizeK) {
  vec2 g = floor(px / cell);
  vec2 f = px / cell - g;
  vec4 h = hash42(g + seed);
  if (h.x > dens) return vec3(0.0);
  vec2 rel = (f - (0.15 + 0.7 * h.yz)) * cell; // px from the star centre
  float b = pow(h.w, 2.4);
  float size = (0.55 + 1.15 * b) * sizeK;
  float core = exp(-dot(rel, rel) / (size * size));
  vec2 q = abs(rel);
  float glare = b > 0.8 ? (exp(-q.x * 0.8) * exp(-q.y * q.y * 1.4) + exp(-q.y * 0.8) * exp(-q.x * q.x * 1.4)) * 0.3 : 0.0;
  float tw = 0.6 + 0.4 * sin(t * (0.5 + 2.6 * h.y) + h.z * 6.283);
  vec3 tint = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.9, 0.78), h.z);
  return tint * (core + glare) * (0.3 + 0.7 * b) * tw;
}

// ── the sky, at any screen point (also sampled by the sea for its reflections) ──
vec3 skyAt(vec2 px, float t) {
  vec2 uv = px / uRes.y;
  float yN = px.y / uRes.y;

  float space = 1.0 - smoothstep(0.7, 1.25, uDepth);
  float clouds = smoothstep(0.45, 1.0, uDepth) * (1.0 - 0.25 * smoothstep(1.8, 2.5, uDepth));
  float night = smoothstep(1.6, 2.3, uDepth);
  float mid = smoothstep(0.5, 1.4, uDepth);

  // ── gradient ────────────────────────────────────────────────
  vec3 top = mix(mix(vec3(0.003, 0.004, 0.011), vec3(0.012, 0.02, 0.05), mid), vec3(0.016, 0.034, 0.09), night);
  vec3 bot = mix(mix(vec3(0.010, 0.013, 0.034), vec3(0.03, 0.048, 0.10), mid), vec3(0.06, 0.105, 0.21), night);
  vec3 col = mix(top, bot, smoothstep(0.0, 1.0, yN));

  vec2 mc = uMoon.xy;
  float mr = max(uMoon.z, 1.0);
  float mv = uMoon.w;
  float md = length(px - mc);
  col += vec3(0.22, 0.3, 0.5) * mv * (0.11 * exp(-md / (mr * 5.0)) + 0.07 * exp(-md / (mr * 14.0)));

  // ── stars ───────────────────────────────────────────────────
  vec2 par = uMouse;
  vec3 st = stars(px + vec2(0.0, uScroll * 0.02) + par * 4.0, 44.0, 0.45, 1.0, t, 1.0) * 0.65
          + stars(px + vec2(0.0, uScroll * 0.05) + par * 10.0, 72.0, 0.4, 7.0, t, 1.2)
          + stars(px + vec2(0.0, uScroll * 0.1) + par * 18.0, 140.0, 0.32, 13.0, t, 1.55) * 1.15;
  float starAmt = mix(1.0, 0.45, smoothstep(0.8, 1.6, uDepth));
  starAmt *= 1.0 - mv * 0.85 * exp(-md / (mr * 4.0)); // drowned out by the moonlight

  // ── nebula + dust band (deep space only) ────────────────────
  if (space > 0.001) {
    vec2 q = uv * 1.5 + vec2(0.0, uScroll * 0.00008) + par * 0.012;
    float n = fbm(q + vec2(t * 0.004, 0.0), 4);
    float n2 = fbm(q * 1.8 - vec2(0.0, t * 0.003) + 5.2, 4);
    float neb = smoothstep(0.48, 0.86, n) * (0.55 + 0.45 * n2);
    col += (uAccent * 0.5 + vec3(0.1, 0.07, 0.32) * 0.7) * neb * 0.1 * space;
    float band = exp(-pow(uv.y - 0.32 + (uv.x - 0.9) * 0.38 + uScroll * 0.00005, 2.0) / 0.025);
    col += vec3(0.45, 0.5, 0.72) * band * n2 * 0.035 * space;
    st *= 1.0 + band * 0.7 * space;
  }
  col += st * starAmt;

  // ── shooting stars ──────────────────────────────────────────
  for (int i = 0; i < 12; i++) {
    vec4 m = uMet[i];
    if (m.w <= 0.0) continue;
    float age = t - m.w;
    const float LIFE = 1.15;
    if (age < 0.0 || age > LIFE) continue;
    vec2 dir = vec2(cos(m.z), sin(m.z));
    vec2 head = m.xy + dir * uMetB[i].x * age;
    vec2 rel = px - head;
    float along = -dot(rel, dir);
    float across = abs(dot(rel, vec2(-dir.y, dir.x)));
    float tail = clamp(along / uMetB[i].y, 0.0, 1.0);
    float w = mix(1.5, 0.35, tail);
    float streak = step(-1.5, along) * step(along, uMetB[i].y) * exp(-across * across / (w * w)) * pow(1.0 - tail, 1.7);
    float glow = exp(-dot(rel, rel) / 26.0);
    float fade = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(LIFE * 0.55, LIFE, age));
    vec3 tc = mix(vec3(0.85, 0.92, 1.0), uAccent, tail * 0.45);
    col += (tc * streak * 1.3 + vec3(1.0) * glow) * fade;
  }

  // ── moon ────────────────────────────────────────────────────
  if (mv > 0.001) {
    vec2 lp = (px - mc) / mr;
    float r = length(lp);
    float disc = smoothstep(1.0, 1.0 - 1.6 / mr, r);
    if (disc > 0.0) {
      float maria = fbm(lp * 1.5 + 3.1, 4);
      float crater = fbm(lp * 5.5 + 9.7, 3);
      vec3 mcol = vec3(0.94, 0.95, 0.91) * (0.74 + 0.26 * smoothstep(0.32, 0.68, maria));
      mcol -= 0.07 * smoothstep(0.56, 0.74, crater);
      mcol *= 0.62 + 0.38 * sqrt(max(0.0, 1.0 - r * r)); // limb darkening
      col = mix(col, mcol, disc * mv);
    }
    float out_ = max(r - 1.0, 0.0);
    col += vec3(0.75, 0.83, 1.0) * mv * (1.0 - disc) * (0.3 * exp(-out_ * 3.2) + 0.07 * exp(-out_ * 0.7));
  }

  // ── clouds ──────────────────────────────────────────────────
  if (clouds > 0.001) {
    int oct = uHigh > 0.5 ? 5 : 4;
    vec2 toMoon = normalize(mc - px + vec2(0.0001)) * 0.03;
    for (int i = 0; i < 3; i++) {
      if (i == 2 && uHigh < 0.5) break;
      float fi = float(i);
      float depthK = 0.6 + fi * 0.45; // nearer layers drift and scroll faster
      vec2 q = uv * vec2(1.25 - fi * 0.22, 2.1 - fi * 0.4)
             + vec2(t * (0.005 + fi * 0.005) + par.x * 0.03 * depthK, uScroll * 0.00042 * depthK + par.y * 0.02 * depthK)
             + fi * 11.3;
      // fbm bunches up around 0.5: stretch it so clouds get real gaps and real bodies
      float d = clamp((fbm(q, oct) - 0.5) * 2.4 + 0.5, 0.0, 1.0);
      // inside the cloud layer they fill the view; under the night sky they settle low
      float vmask = mix(1.0, smoothstep(0.12 - fi * 0.06, 0.85, yN), night);
      float cover = mix(0.6, 0.36, clouds); // lower threshold = more sky covered
      float dens = smoothstep(cover, cover + 0.35, d) * vmask * clouds;
      if (dens < 0.003) continue;
      float d2 = clamp((fbm(q + toMoon, oct) - 0.5) * 2.4 + 0.5, 0.0, 1.0);
      float lit = clamp((d - d2) * 4.0 + 0.35, 0.0, 1.0); // brighter on the side facing the light
      // kept dim on purpose: body text sits on top of these clouds
      vec3 dark = vec3(0.075, 0.095, 0.165) + fi * vec3(0.018, 0.022, 0.034);
      vec3 light = mix(vec3(0.25, 0.29, 0.40), vec3(0.40, 0.46, 0.60), mv);
      float topLight = 1.0 - smoothstep(0.0, 1.0, yN) * 0.5; // faint skylight from above
      vec3 cc = mix(dark, light, (0.25 + 0.75 * lit) * topLight);
      cc += vec3(0.55, 0.65, 0.9) * mv * exp(-md / (mr * 3.2)) * 0.45; // silver lining around the moon
      col = mix(col, cc, dens * (0.7 + 0.12 * fi));
    }
  }
  return col;
}

// ── the sea ─────────────────────────────────────────────────────
// Every pixel below the horizon is projected onto a flat water plane seen from CAM_H metres up,
// so the waves live in world space (metres) and perspective comes for free.
const float CAM_H = 3.0;

float focal() { return max(uRes.y, uRes.x * 0.55) * 1.05; }

// Slope of the water surface at P (metres): (dh/dx, dh/dz), plus the slope variance
// that was filtered out because it is finer than a pixel (fp = pixel footprint, metres).
vec3 waveSlope(vec2 P, float t, float fp) {
  vec2 g = vec2(0.0);
  float lost = 0.0;
  float lambda = 34.0;
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    float k = 6.2832 / lambda;
    float w = sqrt(9.81 * k);                       // deep-water dispersion: long swells run faster
    float ang = 0.35 + sin(fi * 2.39996) * 0.95;    // a main swell direction with some spread
    vec2 d = vec2(sin(ang), cos(ang));
    float s = 0.032;                                // the same steepness at every scale (a calm sea)
    float keep = exp(-pow(k * fp * 0.55, 2.0));     // too fine for this pixel: fade it out...
    g += d * (s * keep * cos(dot(d, P) * k - w * t + fi * 1.7));
    lost += 0.5 * s * s * (1.0 - keep * keep);      // ...and keep its roughness for the moon glitter
    lambda *= 0.66;
  }
  return vec3(g, lost);
}

// Expanding rings left by the cursor and by clicks.
vec2 rippleSlope(vec2 P, float t, float f, float fp) {
  vec2 g = vec2(0.0);
  const float K = 9.0, W = 0.55;
  float keep = exp(-pow(K * fp * 0.55, 2.0));
  if (keep < 0.01) return g;
  for (int i = 0; i < 12; i++) {
    vec4 r = uRip[i];
    if (r.w <= 0.0 || r.y < 1.0) continue;
    float age = t - r.z;
    if (age < 0.0 || age > 4.5) continue;
    vec2 R = vec2((r.x - uRes.x * 0.5) * CAM_H / r.y, CAM_H * f / r.y);
    vec2 dv = P - R;
    float d = length(dv) + 1e-4;
    float front = 0.15 + age * 1.05;
    float x = d - front;
    float env = exp(-x * x / (W * W));
    if (env < 0.003) continue;
    float A = r.w * exp(-age * 1.05) * smoothstep(0.0, 0.12, age) / (1.0 + front * 0.9) * keep;
    float dh = A * env * (K * cos(K * x) - sin(K * x) * 2.0 * x / (W * W));
    g += dv / d * dh;
  }
  return g;
}

vec3 seaAt(vec2 px, float t) {
  float f = focal();
  float cx = uRes.x * 0.5;
  float dy = max(px.y - uHorizon, 0.35);
  float z = CAM_H * f / dy;
  vec2 P = vec2((px.x - cx) * CAM_H / dy, z);
  float fp = z * z / (CAM_H * f);                   // metres of water under one pixel (along the view)

  vec3 wv = waveSlope(P, t, fp);
  vec2 g = wv.xy + rippleSlope(P, t, f, fp);
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 v = normalize(vec3(P.x, -CAM_H, z));          // camera -> water
  vec3 r = reflect(v, n);
  r.y = max(r.y, 0.0004);                            // a reflection never dips into the sea
  r.z = max(r.z, 0.02);

  // look the reflected ray up in the sky, back in screen space
  vec2 s = vec2(cx + f * r.x / r.z, uHorizon - f * r.y / r.z);
  vec3 refl = skyAt(s, t);

  float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(n, -v), 0.0, 1.0), 5.0); // Fresnel
  vec3 deep = vec3(0.004, 0.009, 0.02) + vec3(0.006, 0.012, 0.024) * uMoon.w;
  vec3 col = mix(deep, refl, F);

  // moon glitter: the broad, sparkling path the sub-pixel waves make out of the moon
  float mv = uMoon.w;
  if (mv > 0.001) {
    vec3 m = normalize(vec3((uMoon.x - cx) / f, (uHorizon - uMoon.y) / f, 1.0));
    float a2 = 2.0 * (1.0 - dot(r, m));              // ~ angle^2 between the reflection and the moon
    float mr2 = pow(uMoon.z / f, 2.0);
    float s2 = mr2 * 0.6 + wv.z * 0.7 + 0.0001;
    float glit = exp(-a2 / (2.0 * s2)) * min(mr2 * 2.2 / s2, 1.0);
    col += vec3(0.78, 0.84, 1.0) * glit * mv * (0.35 + 1.6 * F);
  }
  return col;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float t = uTime;

  vec3 col;
  if (px.y < uHorizon - 1.0) {
    col = skyAt(px, t);
  } else {
    col = seaAt(px, t);
    if (px.y < uHorizon + 1.0) col = mix(skyAt(px, t), col, smoothstep(uHorizon - 1.0, uHorizon + 1.0, px.y));
  }
  if (uHorizon < uRes.y + 4.0) {
    // a thin haze lying on the horizon
    col += vec3(0.25, 0.32, 0.5) * exp(-abs(px.y - uHorizon) / 5.0) * 0.1 * smoothstep(1.6, 2.3, uDepth);
  }

  // dither: kills banding in the long dark gradients
  col += (hash12(gl_FragCoord.xy + fract(t) * 91.7) - 0.5) / 255.0;
  outColor = vec4(col, 1.0);
}
`;
