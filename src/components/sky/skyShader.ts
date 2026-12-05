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
 * Sea life: whales and fish that now and then leap out of the water. Each animal and each
 * splash lives on an upright plane at its own distance, so one ray test draws it both directly
 * and in the water's reflection (see lifeRay()). Bodies are moonlit silhouettes built from
 * signed distance functions; the spray is glowing droplets in the accent colour.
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
uniform vec4  uRip[20];   // water ripples: x (CSS px), depth below the horizon (CSS px), start time, strength in m (0 = free)
uniform vec4  uAct[16];   // sea life: X (m, sideways), Z (m, distance), start time, kind (0 free · 1 breaching whale · 2 dolphin · 3 flying fish · 4 whale blowing, then diving)
uniform vec4  uActB[16];  // vx (m/s; its sign is where the animal faces), vy (m/s) or glide height (m), body length (m), kind parameter
uniform vec4  uSpl[32];   // splashes: X (m), Z (m), start time, launch speed of the spray (m/s; 0 = free)
uniform float uLife;      // 1 while any animal or splash may be on screen
uniform ivec2 uLifeN;     // how many of uAct / uSpl are live (packed to the front)
uniform vec2  uLifeX;     // the band of screen columns (CSS px) they and their reflections can touch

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
  for (int i = 0; i < 20; i++) {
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

// ── sea life ────────────────────────────────────────────────────
// Every animal and splash stands on an upright plane facing the camera, at distance Z.
// Plane coordinates are metres: x sideways (as the sea's P.x), y up from the calm sea surface.
const float G = 9.81;

// Height of the waves (m) at P, from the same swells as waveSlope (whose slope this is),
// only the long ones: enough to make a body break the surface unevenly.
float waveHeight(vec2 P, float t) {
  float h = 0.0;
  float lambda = 34.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float k = 6.2832 / lambda;
    float ang = 0.35 + sin(fi * 2.39996) * 0.95;
    vec2 d = vec2(sin(ang), cos(ang));
    h += 0.032 / k * sin(dot(d, P) * k - sqrt(9.81 * k) * t + fi * 1.7);
    lambda *= 0.66;
  }
  return h;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec2 rot(vec2 v, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}
// A tapered capsule from a (radius ra) to b (radius rb): the building block of every body and fin.
float seg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 ba = b - a;
  float l = length(ba);
  vec2 d = ba / l;
  vec2 q = p - a;
  q = vec2(abs(dot(q, vec2(-d.y, d.x))), dot(q, d));
  float s = (ra - rb) / l;
  float c = sqrt(1.0 - s * s);
  float k = dot(q, vec2(-s, c));
  if (k < 0.0) return length(q) - ra;
  if (k > c * l) return length(q - vec2(0.0, l)) - rb;
  return dot(q, vec2(c, s)) - ra;
}

// Bodies in their own frame, in units of body length: +x = head, +y = back.
// They return (distance, 1 on the pale or translucent fins).

// Humpback whale: long body, knobbly head, small dorsal hump and the famous long white flippers.
vec2 humpback(vec2 p, float flap) {
  float d = seg(p, vec2(0.5, -0.012), vec2(0.30, 0.0), 0.03, 0.095);
  d = smin(d, seg(p, vec2(0.46, -0.035), vec2(0.16, -0.05), 0.025, 0.085), 0.03);   // throat
  d = smin(d, seg(p, vec2(0.30, 0.0), vec2(0.03, 0.01), 0.095, 0.12), 0.02);
  d = smin(d, seg(p, vec2(0.03, 0.01), vec2(-0.27, 0.0), 0.12, 0.058), 0.02);
  d = smin(d, seg(p, vec2(-0.27, 0.0), vec2(-0.44, 0.0), 0.058, 0.02), 0.02);         // tail stock
  d = smin(d, seg(p, vec2(-0.10, 0.09), vec2(-0.16, 0.135), 0.022, 0.004), 0.025);    // dorsal hump
  d = smin(d, min(seg(p, vec2(-0.44, 0.0), vec2(-0.56, 0.085), 0.018, 0.005),
                  seg(p, vec2(-0.44, 0.0), vec2(-0.56, -0.085), 0.018, 0.005)), 0.015); // flukes, edge-on
  float a = 3.55 + flap;                                                               // flipper: back and down
  vec2 b0 = vec2(0.20, -0.07);
  vec2 b1 = b0 + 0.16 * vec2(cos(a), sin(a));
  vec2 b2 = b1 + 0.15 * vec2(cos(a + 0.25), sin(a + 0.25));
  float fin = min(seg(p, b0, b1, 0.035, 0.024), seg(p, b1, b2, 0.024, 0.008));
  return vec2(smin(d, fin, 0.012), step(fin, d));
}

// Dolphin: beak, melon, curved dorsal fin, small flippers.
vec2 dolphin(vec2 p) {
  float d = seg(p, vec2(0.5, -0.015), vec2(0.40, -0.005), 0.016, 0.03);
  d = smin(d, seg(p, vec2(0.40, -0.005), vec2(0.27, 0.01), 0.03, 0.08), 0.03);
  d = smin(d, seg(p, vec2(0.27, 0.01), vec2(0.0, 0.0), 0.08, 0.095), 0.02);
  d = smin(d, seg(p, vec2(0.0, 0.0), vec2(-0.32, 0.0), 0.095, 0.038), 0.02);
  d = smin(d, seg(p, vec2(-0.32, 0.0), vec2(-0.45, 0.0), 0.038, 0.014), 0.01);
  d = smin(d, min(seg(p, vec2(0.04, 0.07), vec2(-0.05, 0.16), 0.035, 0.012),
                  seg(p, vec2(-0.05, 0.16), vec2(-0.12, 0.19), 0.012, 0.003)), 0.02);
  d = smin(d, min(seg(p, vec2(-0.45, 0.0), vec2(-0.53, 0.05), 0.014, 0.004),
                  seg(p, vec2(-0.45, 0.0), vec2(-0.53, -0.05), 0.014, 0.004)), 0.008);
  d = smin(d, seg(p, vec2(0.22, -0.06), vec2(0.12, -0.14), 0.022, 0.005), 0.01);
  return vec2(d, 0.0);
}

// Flying fish: slim body, forked tail with the long lower lobe, and wide stiff "wings".
vec2 flyingFish(vec2 p) {
  float d = seg(p, vec2(0.5, 0.0), vec2(0.28, 0.01), 0.035, 0.07);
  d = smin(d, seg(p, vec2(0.28, 0.01), vec2(-0.32, 0.0), 0.07, 0.03), 0.02);
  d = smin(d, seg(p, vec2(-0.32, 0.0), vec2(-0.42, 0.0), 0.03, 0.012), 0.01);
  d = min(d, min(seg(p, vec2(-0.42, 0.0), vec2(-0.6, -0.1), 0.012, 0.004),
                 seg(p, vec2(-0.42, 0.0), vec2(-0.55, 0.06), 0.012, 0.004)));
  float w = min(seg(p, vec2(0.22, 0.03), vec2(-0.05, 0.16), 0.025, 0.06),
                seg(p, vec2(-0.05, 0.16), vec2(-0.28, 0.22), 0.06, 0.01));
  return vec2(min(d, w), step(w, d));
}

// A whale's flukes raised before a deep dive, seen from behind: the tail stock rising out of the
// water and the wide flukes on top, with their notch. Origin at the base of the stock, y up.
vec2 flukeUp(vec2 p) {
  float d = seg(p, vec2(0.0, -0.12), vec2(0.0, 0.17), 0.05, 0.028);
  vec2 q = vec2(abs(p.x), p.y);
  float lobe = seg(q, vec2(0.015, 0.185), vec2(0.17, 0.235), 0.035, 0.006);
  lobe = smin(lobe, seg(q, vec2(0.02, 0.2), vec2(0.11, 0.24), 0.028, 0.012), 0.02);
  d = smin(d, lobe, 0.025);
  d = max(d, -(length(p - vec2(0.0, 0.248)) - 0.022));     // the notch in the trailing edge
  return vec2(d, 0.0);
}

vec2 bodySdf(float kind, vec2 p, float flap) {
  if (kind < 1.5) return humpback(p, flap);
  if (kind < 2.5) return dolphin(p);
  if (kind < 3.5) return flyingFish(p);
  return humpback(p, flap);
}

// Height of a flying fish over the water: one long glide, a tap of the tail, a shorter glide.
float glideY(float tau, float hg, float T1, float T2) {
  if (tau < 0.0) return tau * 3.0;
  if (tau < T1) return hg * pow(sin(3.1416 * tau / T1), 0.45);
  if (tau < T1 + T2) return 0.75 * hg * pow(sin(3.1416 * (tau - T1) / T2), 0.45);
  return -(tau - T1 - T2) * 3.0;
}

// Screen position (CSS px) of a point on a plane, for lighting that depends on where the moon is.
vec2 toScreen(vec3 h) {
  float f = focal();
  return vec2(uRes.x * 0.5 + f * h.x / h.z, uHorizon - f * (h.y - CAM_H) / h.z);
}

// A wet silhouette against the night: dark body, a rim of moonlight on the edges that face the
// moon, and, when the animal is nearly in front of the moon, a thin halo all round its outline
// (back light wraps every edge, as on a real backlit whale). A broad sheen rounds the body.
vec3 lifeShade(float dist, vec2 n, float pale, float pw, float L, vec3 hit) {
  float f = focal();
  vec2 sp = toScreen(hit);
  vec2 m = normalize(vec2(uMoon.x - sp.x, sp.y - uMoon.y) + 1e-4);    // towards the moon on screen, y up
  vec3 md = normalize(vec3((uMoon.x - uRes.x * 0.5) / f, (uHorizon - uMoon.y) / f, 1.0));
  vec3 vd = normalize(vec3(hit.x, hit.y - CAM_H, hit.z));
  float back = exp(-(1.0 - dot(vd, md)) / 0.012);                    // ~1 within ~9° of the moon
  float facing = pow(max(dot(n, m), 0.0), 1.6);
  float edge = exp(-max(-dist, 0.0) / max(pw, 0.01 * L));            // ~1 px far off, so thin parts stay dark
  float wide = exp(-max(-dist, 0.0) / (0.07 * L));
  float rim = (facing * (0.7 + back) + back * 0.75) * edge * uMoon.w;
  float sheen = (facing * 0.16 + max(n.y, 0.0) * 0.06) * wide * (0.3 + 0.7 * uMoon.w);
  float sky = max(n.y, 0.0) * edge * 0.12;
  vec3 base = vec3(0.012, 0.017, 0.032) + pale * vec3(0.045, 0.052, 0.07) * (0.4 + 0.6 * uMoon.w);
  return base + vec3(0.72, 0.8, 1.0) * (rim + sheen + sky);
}

// Glowing droplets thrown up by a splash, from a short line on the water at the plane origin.
// q: metres from the origin (y up from the sea), tau: s since the splash, v: launch speed (m/s),
// spread: half-angle of the cone around straight up (rad).
vec3 spray(vec2 q, float tau, float v, float spread, float seed, float pw) {
  vec3 c = vec3(0.0);
  int n = int(clamp(8.0 + v * 3.2, 10.0, 44.0));
  for (int k = 0; k < 44; k++) {
    if (k >= n) break;
    vec4 h = hash42(vec2(float(k) * 7.31 + seed, seed * 1.7 + 3.0));
    float tk = tau - h.w * 0.22;                       // not every drop leaves at once
    if (tk <= 0.0) continue;
    float a = 1.5708 + (h.x - 0.5) * 2.0 * spread;
    float sp = v * (0.3 + 0.7 * h.y * h.y);             // many slow drops, a few fast ones
    vec2 pos = vec2((h.z - 0.5) * (0.4 + v * 0.12) + cos(a) * sp * tk, sin(a) * sp * tk - 0.5 * G * tk * tk);
    if (pos.y < -0.03) continue;
    float flight = 2.0 * sp * sin(a) / G + 0.15;
    float life = 1.0 - smoothstep(0.55, 1.0, tk / flight);
    float rm = 0.03 + 0.07 * h.z;                       // drop radius, m
    float rpx = clamp(rm / pw, 0.7, 3.5);
    float dim = min(rm / pw / 0.7, 1.0);                // drops smaller than a pixel fade rather than shrink
    vec2 dq = (q - pos) / pw;
    float d2 = dot(dq, dq);
    float core = exp(-d2 / (rpx * rpx));
    float halo = exp(-sqrt(d2) / (rpx * 3.0)) * 0.25;
    c += (mix(uAccent, vec3(1.0), 0.45) * core + uAccent * halo) * life * dim * 0.9;
  }
  return c;
}

// Density of a column of white water or of a whale's blow: rises fast, billows, drifts and fades.
// H: height (m), W: half-width at the base (m).
float mist(vec2 q, float tau, float H, float W, float drift, float seed) {
  float h = H * (1.0 - exp(-tau * 3.0));
  if (q.y < -0.2 || q.y > h * 1.3 + 0.5) return 0.0;
  float y = clamp(q.y / max(h, 0.05), 0.0, 1.3);
  q.x -= drift * tau * y;
  float w = W * (0.5 + 0.9 * y) * (0.8 + tau * 0.35);
  float n = fbm(vec2(q.x / W, q.y / H * 3.0) * 1.6 + vec2(seed, -tau * 0.7), 4);
  float body = smoothstep(1.0, 0.3, abs(q.x) / w + (1.0 - n) * 0.9 - 0.3) * smoothstep(1.3, 0.55, y);
  return body * exp(-tau * 0.65) * smoothstep(-0.2, 0.15, q.y);
}

vec3 mistColour() {
  return mix(vec3(0.5, 0.58, 0.76), uAccent, 0.16) * (0.45 + 0.55 * uMoon.w);
}

// Lay one body sample over the accumulated colour (premultiplied, front-to-back order not needed:
// the animals rarely overlap).
void over(inout vec3 c, inout float a, vec3 col, float cov) {
  c = c * (1.0 - cov) + col * cov;
  a = a + cov * (1.0 - a);
}

// The whale that surfaces, blows, arches its back and lifts its flukes to dive.
void blowAndDive(vec4 A, vec4 B, vec3 hit, bool direct, float pw, float t, inout vec3 c, inout float a, inout vec3 glow) {
  float tau = t - A.z;
  float L = B.z;
  float face = B.x < 0.0 ? -1.0 : 1.0;
  float xc = A.x + B.x * tau;
  if (abs(hit.x - xc) > 0.8 * L + 3.0 || hit.y > 9.0 || hit.y < -1.0) return;
  float wl = direct ? waveHeight(hit.xz, t) : 0.0;     // the reflection is cut at the mirror line

  // the back: a mostly submerged body that rolls forward and down
  if (tau < 7.0) {
    float arch = smoothstep(2.6, 6.2, tau);
    vec2 ctr = vec2(xc, L * (-0.105 + 0.035 * smoothstep(0.0, 1.0, tau) - 0.05 * arch));
    float ang = 0.05 - 0.42 * arch;
    vec2 d = hit.xy - ctr;
    d.x *= face;
    vec2 p = rot(d, -ang) / L;
    vec2 s = humpback(p, -0.25);
    float dist = s.x * L;
    float cov = smoothstep(pw, -pw, dist) * smoothstep(wl - pw, wl + pw, hit.y);
    if (cov > 0.0) {
      float e = max(pw / L, 0.002);
      vec2 n = normalize(vec2(humpback(p + vec2(e, 0.0), -0.25).x - s.x, humpback(p + vec2(0.0, e), -0.25).x - s.x) + 1e-6);
      n = rot(n, ang);
      n.x *= face;
      over(c, a, lifeShade(dist, n, 0.0, pw, L, hit), cov);
    }
  }

  // the blow: a bushy column of mist from the blowhole, glittering in the moonlight
  float tb = tau - 0.3;
  if (tb > 0.0 && tb < 5.0) {
    vec2 q = hit.xy - vec2(xc + face * 0.2 * L, 0.2);
    float m = mist(q, tb, 5.5, 0.55, 0.35, 3.7 + B.w) * 0.85;
    over(c, a, mistColour(), m);
    glow += spray(q, tb, 10.0, 0.13, 11.0 + B.w, pw) * 0.7;
  }

  // the flukes rise out of the water, hang, and slide back in
  float tf = tau - 5.4;
  if (tf > 0.0 && tf < 5.0) {
    vec2 base = vec2(xc - face * 0.42 * L, L * (-0.3 + 0.3 * smoothstep(0.0, 1.5, tf) - 0.42 * smoothstep(2.6, 4.6, tf)));
    float tilt = -face * 0.3 * smoothstep(1.0, 4.6, tf);
    vec2 d = hit.xy - base;
    vec2 p = rot(d, -tilt) / L;
    vec2 s = flukeUp(p);
    float dist = s.x * L;
    float cov = smoothstep(pw, -pw, dist) * smoothstep(wl - pw, wl + pw, hit.y);
    if (cov > 0.0) {
      float e = max(pw / L, 0.002);
      vec2 n = normalize(vec2(flukeUp(p + vec2(e, 0.0)).x - s.x, flukeUp(p + vec2(0.0, e)).x - s.x) + 1e-6);
      over(c, a, lifeShade(dist, rot(n, tilt), 0.0, pw, L, hit), cov);
    }
    // water streaming off the trailing edge
    if (tf > 0.6 && tf < 4.4) {
      for (int k = 0; k < 12; k++) {
        vec4 h = hash42(vec2(float(k) * 3.7, B.w + 5.0));
        float ph = fract(tf * (0.9 + 0.5 * h.y) + h.x);
        vec2 from = base + rot(vec2((h.z - 0.5) * 0.32 * L, 0.235 * L), tilt);
        vec2 pos = from - vec2(0.0, 0.5 * G * ph * ph * 1.2);
        if (pos.y < 0.0) continue;
        vec2 dq = (hit.xy - pos) / pw;
        float r = clamp(0.06 / pw, 0.7, 2.5);
        glow += (mix(uAccent, vec3(1.0), 0.45) * exp(-dot(dq, dq) / (r * r)) + uAccent * exp(-length(dq) / (r * 3.0)) * 0.2) * 0.8;
      }
    }
  }
}

// One animal on its plane. c/a collect the bodies (premultiplied), glow the light they give off.
void actor(int i, vec3 hit, bool direct, float pw, float t, inout vec3 c, inout float a, inout vec3 glow) {
  vec4 A = uAct[i];
  vec4 B = uActB[i];
  float kind = A.w;
  if (kind > 3.5) {
    blowAndDive(A, B, hit, direct, pw, t, c, a, glow);
    return;
  }
  float tau = t - A.z;
  float L = B.z;
  float face = B.x < 0.0 ? -1.0 : 1.0;
  vec2 ctr;
  float ang;
  float flap = 0.0;
  if (kind < 1.5) {
    // breach: thrown out almost upright, the body turning over as it flies; B.w = turn rate (rad/s)
    if (tau < -1.2 || tau > 2.0 * B.y / G + 1.6) return;
    ctr = vec2(A.x + B.x * tau, B.y * tau - 0.5 * G * tau * tau);
    ang = 1.3 + B.w * tau;
    flap = 0.45 * sin(tau * 3.2) - 0.2;
  } else if (kind < 2.5) {
    // dolphin: one ballistic arc, the body following its own path
    if (tau < -0.4 || tau > 2.0 * B.y / G + 0.4) return;
    ctr = vec2(A.x + B.x * tau, B.y * tau - 0.5 * G * tau * tau);
    ang = atan(B.y - G * tau, abs(B.x));
  } else {
    // flying fish: a fast, low glide; B.y = glide height, B.w = length of the first glide (s)
    float T2 = 0.7 * B.w;
    if (tau < -0.3 || tau > B.w + T2 + 0.9) return;
    float y0 = glideY(tau, B.y, B.w, T2);
    float y1 = glideY(tau + 0.03, B.y, B.w, T2);
    ctr = vec2(A.x + B.x * tau, y0);
    ang = clamp(atan((y1 - y0) / 0.03, abs(B.x)), -0.45, 0.45);
    // a thread of glowing drops shaken off the tail: a fish this small reads by its trail.
    // Each drop leaves at a fixed moment and then falls on its own, so the thread hangs in the air.
    // (Seen directly only: mirrored, these specks would be lost in the waves anyway.)
    vec2 q = hit.xy;
    float behind = (ctr.x - q.x) * face;                   // metres behind the fish's centre
    if (direct && behind > -0.1 && behind < abs(B.x) * 0.36 + 0.6 && q.y < B.y + 0.3 && q.y > -0.05) {
      float k0 = floor(tau / 0.022);
      for (int k = 0; k < 18; k++) {
        vec4 h = hash42(vec2((k0 - float(k)) * 7.3, A.z));
        float te = (k0 - float(k) + h.w * 0.9) * 0.022;   // when this drop left the tail
        if (te < 0.0 || te > B.w + T2 || te > tau) continue;
        float dt = tau - te;
        vec2 from = vec2(A.x + B.x * te - face * 0.42 * L, glideY(te, B.y, B.w, T2));
        vec2 pos = from + vec2(B.x * 0.2 * dt + (h.x - 0.5) * 0.2 * L, (h.y * 0.7 - 0.15) * dt - 0.5 * G * dt * dt);
        if (pos.y < 0.0) continue;
        vec2 dq = (q - pos) / pw;
        float r = clamp((0.015 + 0.03 * h.z) * L / pw, 0.5, 2.0);   // drops in step with the fish's size
        float fade = exp(-dt * 3.0) * (0.45 + 0.55 * h.z);
        glow += (mix(uAccent, vec3(1.0), 0.5) * exp(-dot(dq, dq) / (r * r)) + uAccent * exp(-length(dq) / (r * 3.0)) * 0.22) * fade * 0.75;
      }
    }
    if (tau > B.w + T2 + 0.3) return;
  }
  vec2 d = hit.xy - ctr;
  if (dot(d, d) > 0.45 * L * L) return;
  float wl = direct ? waveHeight(hit.xz, t) : 0.0;     // the reflection is cut at the mirror line
  d.x *= face;
  vec2 p = rot(d, -ang) / L;
  vec2 s = bodySdf(kind, p, flap);
  float dist = s.x * L;
  float cov = smoothstep(pw, -pw, dist) * smoothstep(wl - pw, wl + pw, hit.y);
  if (cov <= 0.0) return;
  float e = max(pw / L, 0.002);
  vec2 n = normalize(vec2(bodySdf(kind, p + vec2(e, 0.0), flap).x - s.x, bodySdf(kind, p + vec2(0.0, e), flap).x - s.x) + 1e-6);
  n = rot(n, ang);
  n.x *= face;
  vec3 col = lifeShade(dist, n, s.y, pw, L, hit);
  // a flying fish is silver: its whole flank catches the moon, brightest along the back
  if (kind > 2.5) col += vec3(0.4, 0.48, 0.64) * (0.2 + 0.35 * max(n.y, 0.0)) * (0.4 + 0.6 * uMoon.w);
  // white water where the body breaks the surface
  col += vec3(0.5, 0.56, 0.7) * exp(-abs(hit.y - wl) / (0.025 * L + pw)) * 0.5;
  // a flying fish's wings are thin enough to let the moonlight through
  float op = kind > 2.5 ? mix(1.0, 0.6, s.y) : 1.0;
  over(c, a, col, cov * op);
}

// Everything alive along one ray: from the eye (direct) or from a point on the water (reflection).
// Returns the premultiplied colour (rgb) and coverage (a) to lay over what is behind.
vec4 lifeRay(vec3 ro, vec3 rd, float t, bool direct) {
  vec3 c = vec3(0.0);
  float a = 0.0;
  vec3 glow = vec3(0.0);
  float f = focal();
  for (int i = 0; i < 16; i++) {
    if (i >= uLifeN.x) break;
    if (uAct[i].w < 0.5) continue;
    float s = (uAct[i].y - ro.z) / rd.z;
    if (s <= 0.0) continue;
    vec3 hit = ro + rd * s;
    float pw = hit.z / f;                               // metres per CSS pixel on that plane
    actor(i, hit, direct, pw, t, c, a, glow);
  }
  for (int i = 0; i < 32; i++) {
    if (i >= uLifeN.y) break;
    vec4 S = uSpl[i];
    if (S.w <= 0.0) continue;
    float tau = t - S.z;
    if (tau < 0.0 || tau > 2.4 * S.w / G + 0.8) continue;
    float s = (S.y - ro.z) / rd.z;
    if (s <= 0.0) continue;
    vec3 hit = ro + rd * s;
    vec2 q = hit.xy - vec2(S.x, 0.0);
    if (abs(q.x) > 0.11 * S.w * S.w + 1.0 || q.y > S.w * S.w / (2.0 * G) + 1.0 || q.y < -0.5) continue;
    float pw = hit.z / f;
    float seed = fract(S.z * 0.137 + S.x * 0.0173) * 97.0;  // the slot moves as others expire: seed by the splash itself
    if (S.w > 6.0) over(c, a, mistColour(), mist(q, tau, S.w * S.w / (2.0 * G) * 0.75, 0.12 * S.w, 0.2, seed) * 0.8);
    glow += spray(q, tau, S.w, 0.55, seed * 13.7, pw);
  }
  return vec4(c + glow, a);
}

// Foam left on the water where something broke through it: a ring that spreads and thins out.
float foamAt(vec2 P, float t) {
  float fo = 0.0;
  for (int i = 0; i < 32; i++) {
    if (i >= uLifeN.y) break;
    vec4 S = uSpl[i];
    if (S.w <= 0.0) continue;
    float age = t - S.z;
    if (age < 0.0 || age > 7.0) continue;
    float R = (0.25 + 0.11 * S.w) * (0.5 + 1.1 * sqrt(age));
    float r = length(P - S.xy) / R;
    if (r > 1.3) continue;
    float ring = smoothstep(1.2, 0.75, r) * (0.45 + 0.55 * smoothstep(0.1, 0.85, r));
    float n = noise(P * 2.3 + fract(S.z * 0.137) * 70.0 + age * 0.3);
    fo += ring * smoothstep(0.35, 0.8, n + 0.15) * exp(-age / (0.8 + S.w * 0.22));
  }
  return min(fo, 1.0);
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
  bool life = uLife > 0.5 && px.x > uLifeX.x && px.x < uLifeX.y;   // most columns have nothing alive
  if (life) {
    // the animals and their spray, mirrored: the same ray test, started from this spot on the water
    // A ray that leaves the water almost flat would really meet the next wave long before a far
    // animal, and would otherwise pick out the white water at its foot: let those see only sky.
    vec4 lr = lifeRay(vec3(P.x, 0.0, z), r, t, false) * smoothstep(0.003, 0.012, r.y / r.z);
    refl = refl * (1.0 - lr.a) + lr.rgb;
  }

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
  if (life) col = mix(col, vec3(0.5, 0.57, 0.72) * (0.45 + 0.55 * mv), foamAt(P, t) * 0.55);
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
  if (uLife > 0.5 && uHorizon < uRes.y + 300.0 && px.x > uLifeX.x && px.x < uLifeX.y) {
    // the animals themselves, in front of the sky and the sea beyond them; the nearer sea hides
    // whatever is below the waves (lifeRay cuts each body at the water line)
    float f = focal();
    vec4 lr = lifeRay(vec3(0.0, CAM_H, 0.0), vec3((px.x - uRes.x * 0.5) / f, (uHorizon - px.y) / f, 1.0), t, true);
    col = col * (1.0 - lr.a) + lr.rgb;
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
