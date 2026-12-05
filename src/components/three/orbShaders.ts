/*
 * Glowing energy orbs for the About "Dual Core".
 * Drawn on a flat quad: the fragment shader reconstructs a sphere per pixel
 * (z = sqrt(1 - x² - y²)), so each orb costs two triangles.
 *
 *   uKind 0 = AI Core    → ridged-noise "neural filaments" drifting over the surface
 *   uKind 1 = Cyber Core → hexagonal lattice mapped onto the sphere + a scanning band
 */
export const orbVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const orbFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uKind;
  uniform float uHover;   // 0..1 smoothed hover
  uniform float uIntro;   // 0..1 appear animation
  uniform vec3 uColor;
  uniform vec3 uColorBright;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  // distance-to-edge of a hexagonal grid cell (0 at the edge, 0.5 at the centre)
  float hexEdge(vec2 uv) {
    vec2 r = vec2(1.0, 1.732);
    vec2 h = r * 0.5;
    vec2 a = mod(uv, r) - h;
    vec2 b = mod(uv - h, r) - h;
    vec2 g = dot(a, a) < dot(b, b) ? a : b;
    g = abs(g);
    return 0.5 - max(dot(g, normalize(r)), g.x);
  }

  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float R = 0.56 * mix(0.6, 1.0, uIntro) * (1.0 + 0.04 * uHover);
    float r = length(p);
    float breathe = 0.5 + 0.5 * sin(uTime * 1.3 + uKind * 2.4);

    // halo outside the sphere
    float halo = exp(-max(r - R, 0.0) * 7.0) * (0.35 + 0.25 * breathe + 0.35 * uHover);
    halo *= smoothstep(1.0, 0.75, r);   // fade before the quad edge

    vec3 col = vec3(0.0);
    float inside = smoothstep(R, R - 0.012, r);

    if (r < R) {
      vec2 q = p / R;
      float z = sqrt(max(1.0 - dot(q, q), 0.0));
      vec3 n = vec3(q, z);
      vec3 m = n;
      float spin = uTime * (uKind < 0.5 ? 0.22 : -0.16);
      m.xz = rot(spin) * m.xz;
      m.yz = rot(0.35) * m.yz;

      float fres = pow(1.0 - z, 2.4);
      float core = exp(-dot(q, q) * 2.2);
      float pattern = 0.0;

      if (uKind < 0.5) {
        // AI: bright filaments where noise crosses its midpoint, plus firing "synapses"
        float f = fbm(m * 2.6 + vec3(0.0, uTime * 0.12, uTime * 0.05));
        float ridge = 1.0 - abs(f * 2.0 - 1.0);
        pattern = pow(ridge, 7.0) * 1.6;
        float spark = smoothstep(0.82, 0.9, noise(m * 9.0 + uTime * 0.6));
        pattern += spark * 1.2;
      } else {
        // Cyber: hex lattice on spherical UVs + a horizontal scan sweeping up and down
        vec2 suv = vec2(atan(m.x, m.z) / 6.2831 + 0.5, acos(clamp(m.y, -1.0, 1.0)) / 3.1416);
        float e = hexEdge(suv * vec2(14.0, 8.0));
        float lines = 1.0 - smoothstep(0.015, 0.06, e);
        float scanY = sin(uTime * 0.9) * 0.85;
        float scan = exp(-pow((q.y - scanY) * 7.0, 2.0));
        float cellPulse = step(0.93, noise(vec3(floor(suv * vec2(14.0, 8.0)), floor(uTime * 2.0))));
        pattern = lines * (0.55 + scan * 1.4) + scan * 0.25 + cellPulse * (1.0 - smoothstep(0.0, 0.3, e)) * 0.5;
      }

      pattern *= (0.75 + 0.5 * uHover);
      col = uColor * (0.18 + core * 0.75)
          + uColorBright * pattern
          + uColorBright * fres * (0.9 + 0.4 * breathe)
          + vec3(1.0, 0.95, 0.96) * pow(core, 5.0) * (0.35 + 0.25 * uHover);
    }

    vec3 haloCol = mix(uColor, uColorBright, 0.5) * halo;
    vec3 outCol = col * inside + haloCol * (1.0 - inside);
    float outA = max(inside, halo * 0.6) * uIntro;
    gl_FragColor = vec4(outCol * uIntro, outA);
  }
`;
