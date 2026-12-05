/*
 * Particle shaders for the ASCII face in About.
 * Every particle is one face cell (aFace). It streams in from the left or right screen edge.
 *
 *   uMorph   0..1  edges → face (driven by how far About has scrolled into view)
 *   uScatter 0..1  face → back out to the edges (scrolled past)
 *   uFade    0..1  global visibility
 * (aNet / uGrow / uNetScale are leftovers from the old network loader and no longer drive motion.)
 */
export const vertexShader = /* glsl */ `
  attribute vec3 aNet;
  attribute vec3 aFace;
  attribute vec4 aData; // x: luminance, y: glyph index, z: grow delay, w: random

  uniform float uTime;
  uniform float uGrow;
  uniform float uMorph;
  uniform float uScatter;
  uniform float uFade;       // global visibility (hand-over fade, face out of view)
  uniform float uNetScale;
  uniform vec2  uStage;      // face centre, world px
  uniform float uCell;       // face cell size, px
  uniform float uDpr;
  uniform vec2  uMouse;      // world px
  uniform float uMouseRadius;
  uniform float uMouseActive;
  uniform float uFlicker;    // chance per tick that a glyph shows a random digit
  uniform float uHalfW;      // half the viewport width, px (entry streams start beyond it)
  uniform float uHalfCols;   // half the face grid width, in cells

  varying float vAlpha;
  varying float vGlyph;
  varying float vMorph;
  varying float vHeat;
  varying float vLum;

  float hash(float n) { return fract(sin(n) * 43758.5453123); }

  void main() {
    float r = aData.w;
    float r2 = fract(r * 7.31 + 0.17);
    vec3 face = vec3(uStage + aFace.xy * uCell, 0.0);

    // Entry: dots stream in from the screen edges. Cells in the left half of the face come
    // from the left edge, the right half from the right edge, each starting a little
    // further out so they arrive as a stream rather than a wall.
    float side = aFace.x < 0.0 ? -1.0 : 1.0;
    vec3 from = vec3(side * (uHalfW + 40.0 + r * uHalfW * 0.7), face.y + (r2 - 0.5) * 140.0, 0.0);

    // outer cells arrive first, the middle of the face last: it is woven inwards
    float k = clamp(abs(aFace.x) / max(uHalfCols, 1.0), 0.0, 1.0);
    float start = (1.0 - k) * 0.42 + r * 0.14;
    float m = clamp((uMorph - start) / 0.44, 0.0, 1.0);
    m = 1.0 - pow(1.0 - m, 3.0); // ease-out: fast travel, soft landing
    vec3 pos = mix(from, face, m);
    pos.y += sin(m * 3.14159) * (r2 - 0.5) * 90.0; // a gentle arc in flight

    // Exit (scrolled past): the same streams flow back out to the sides
    float s = clamp((uScatter - (1.0 - k) * 0.3 - r * 0.1) / 0.6, 0.0, 1.0);
    s = s * s * s; // ease-in: lingers, then leaves
    pos = mix(pos, from, s);

    // cursor pushes formed glyphs away; they spring back because this is stateless
    vec2 d = pos.xy - uMouse;
    float dist = length(d);
    float push = (1.0 - smoothstep(0.0, uMouseRadius, dist)) * uMouseActive * m * (1.0 - s);
    pos.xy += (d / max(dist, 0.001)) * push * uMouseRadius * 0.55;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);

    // visibility: sprout from the centre during loading
    float grown = smoothstep(aData.z - 0.06, aData.z, uGrow);
    float lum = aData.x;
    float formed = mix(0.22, 1.0, lum);           // dark suit stays visible but dim
    vAlpha = grown * mix(0.75, formed, m) * (1.0 - s * 0.95) * uFade;

    // glyph flicker: now and then a cell shows a random digit
    float tick = floor(uTime * (1.5 + r * 3.0));
    float flick = step(1.0 - uFlicker, hash(tick + r * 1000.0));
    vGlyph = mix(aData.y, floor(hash(tick * 1.37 + r * 77.0) * 10.0), flick);

    vMorph = m;
    vHeat = push;
    vLum = lum;

    // small round dots in flight, full-size glyphs once landed
    float flightSize = 2.4;
    float faceSize = uCell * 1.18;
    gl_PointSize = mix(flightSize, faceSize, m) * (1.0 + push * 0.8) * uDpr;
  }
`;

export const fragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec3 uColor;
  uniform vec3 uColorBright;

  varying float vAlpha;
  varying float vGlyph;
  varying float vMorph;
  varying float vHeat;
  varying float vLum;

  void main() {
    vec2 uv = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y);
    // sharpen the (mip-mapped, slightly soft) glyph so small digits keep their strokes
    float glyph = smoothstep(0.12, 0.6, texture2D(uAtlas, vec2((vGlyph + uv.x) / 10.0, uv.y)).r);
    float dotShape = 1.0 - smoothstep(0.15, 0.5, length(gl_PointCoord - 0.5));
    float shape = mix(dotShape, glyph, vMorph);

    vec3 col = mix(uColor, uColorBright, clamp(vLum + vHeat, 0.0, 1.0));
    // the brightest cells (skin, shirt) get a hot white core so the face reads clearly
    col = mix(col, vec3(1.0, 0.92, 0.94), smoothstep(0.88, 1.0, vLum) * 0.35 * vMorph);
    col = mix(col, vec3(1.0), vHeat * 0.5);

    float a = shape * vAlpha;
    if (a < 0.02) discard;
    gl_FragColor = vec4(col * a, a);
  }
`;
