// Colours are handled as plain sRGB end to end, so the floor matches the CSS
// background exactly.

const tones = /* glsl */ `
  struct Tone { vec3 floor; vec3 raised; vec3 side; vec3 spot; float shadow; };
  uniform Tone uFrom;
  uniform Tone uTo;
  uniform vec2 uFloodAt;
  uniform float uFlood;   // radius of the spreading tone, in pins

  float flooded(vec2 p) { return smoothstep(0.0, 6.0, uFlood - distance(p, uFloodAt)); }
`;

export const pinVertex = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  attribute vec2 aCell;
  uniform sampler2D uState;   // r height, g shade, b image, a blurred height
  uniform ivec2 uGrid;
  varying vec3 vWorld;
  flat varying vec3 vNormalF;
  flat varying vec4 vState;
  flat varying vec2 vCell;
  varying vec2 vLocal;

  float heightAt(ivec2 c) { return texelFetch(uState, clamp(c, ivec2(0), uGrid - 1), 0).r; }

  void main() {
    ivec2 c = ivec2(aCell);
    vState = texelFetch(uState, c, 0);
    // A pin only reaches down to its lowest neighbour, so a flat field costs no overdraw.
    float low = min(min(heightAt(c + ivec2(1, 0)), heightAt(c - ivec2(1, 0))),
                    min(heightAt(c + ivec2(0, 1)), heightAt(c - ivec2(0, 1))));
    float y = mix(min(low, vState.r) - 0.05, vState.r, position.y);
    vCell = aCell + 0.5 - vec2(uGrid) * 0.5;
    vLocal = position.xz;
    vNormalF = normal;
    // A hair of overlap, so no gap ever shows between neighbours.
    vWorld = vec3(vCell.x + position.x * 1.006, y, vCell.y + position.z * 1.006);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

export const pinFragment = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  ${tones}
  uniform sampler2D uState;
  uniform sampler2D uImage;
  uniform vec2 uImageSize;
  uniform float uGray;
  uniform ivec2 uGrid;
  uniform vec3 uLight;       // direction towards the light
  varying vec3 vWorld;
  flat varying vec3 vNormalF;
  flat varying vec4 vState;
  flat varying vec2 vCell;
  varying vec2 vLocal;

  float heightAt(vec2 p) {
    ivec2 c = ivec2(floor(p + vec2(uGrid) * 0.5));
    if (c.x < 0 || c.y < 0 || c.x >= uGrid.x || c.y >= uGrid.y) return 0.0;
    return texelFetch(uState, c, 0).r;
  }

  // The field is a height map, so soft shadows are a short walk towards the light.
  float shadowAt(vec3 p) {
    vec2 dir = normalize(uLight.xz);
    float rise = uLight.y / length(uLight.xz);
    float occ = 0.0;
    for (int i = 1; i <= STEPS; i++) {
      float t = float(i) * STEP_LEN;
      float over = heightAt(p.xz + dir * t) - (p.y + t * rise);
      occ = max(occ, clamp(over / (0.3 + t * 0.3), 0.0, 1.0));
    }
    return occ;
  }

  // Darkening where a pin top meets a taller neighbour.
  float contact(vec2 dir) {
    float up = clamp((heightAt(vCell + dir) - vWorld.y) * 0.5, 0.0, 1.0);
    float d = 0.5 - dot(vLocal, dir);
    return up * exp(-d * 2.6);
  }

  void main() {
    float m = flooded(vCell);
    vec3 floorC = mix(uFrom.floor, uTo.floor, m);
    vec3 raised = mix(uFrom.raised, uTo.raised, m);
    vec3 side = mix(uFrom.side, uTo.side, m);
    vec3 spot = mix(uFrom.spot, uTo.spot, m);
    float shadowK = mix(uFrom.shadow, uTo.shadow, m);

    // What the top of this pin looks like here.
    vec3 top = mix(floorC, raised, clamp(vState.g, 0.0, 1.0));
    top = mix(top, spot, clamp(vState.g - 1.0, 0.0, 1.0));

    if (vState.b > 0.01) {
      vec2 uv = clamp(vec2(vWorld.x, -vWorld.z) / uImageSize + 0.5, 0.002, 0.998);
      vec4 t = texture2D(uImage, uv);
      vec3 pic = mix(t.rgb, vec3(dot(t.rgb, vec3(0.3, 0.59, 0.11))), uGray);
      top = mix(top, pic, t.a * clamp(vState.b, 0.0, 1.0));
    }

    vec3 col;
    if (vNormalF.y > 0.5) {
      float sh = shadowAt(vWorld + vec3(0.0, 0.02, 0.0));
      float ao = contact(vec2(1, 0)) + contact(vec2(-1, 0)) + contact(vec2(0, 1)) + contact(vec2(0, -1));
      float wide = clamp((vState.a - vWorld.y) * 0.09, 0.0, 0.3);
      col = top * (1.0 - shadowK * sh) * (1.0 - min(ao, 1.0) * 0.4) * (1.0 - wide);

      // Hairline seam between pins, faded out before it can alias.
      vec2 e = 0.5 - abs(vLocal);
      vec2 fw = fwidth(vLocal);
      float px = max(fw.x, fw.y);
      vec2 s = 1.0 - smoothstep(vec2(0.0), fw * 1.2 + 0.015, e);
      float seam = max(s.x, s.y) * (1.0 - smoothstep(0.1, 0.32, px));
      vec2 edge = abs(vCell) / (vec2(uGrid) * 0.5);
      seam *= 1.0 - smoothstep(0.6, 1.0, max(edge.x, edge.y));
      float lum = dot(top, vec3(0.3, 0.59, 0.11));
      col = mix(col, lum > 0.3 ? col * 0.93 : col + 0.045, seam * mix(1.0, 0.35, vState.b));
    } else {
      float base = heightAt(vCell + vNormalF.xz);
      float up = vWorld.y - base;
      float facing = dot(vNormalF, normalize(uLight));
      float light = 0.74 + 0.36 * max(facing, 0.0) - 0.16 * max(-facing, 0.0);
      light *= mix(0.62, 1.0, smoothstep(0.0, 3.2, up));
      light *= 1.0 - 0.25 * clamp((vState.a - vWorld.y) * 0.12, 0.0, 1.0);
      col = side * light;
      // Pins keep their own edges even when a whole wall is one colour.
      float e = 0.5 - abs(abs(vNormalF.x) > 0.5 ? vLocal.y : vLocal.x);
      float fw = fwidth(abs(vNormalF.x) > 0.5 ? vLocal.y : vLocal.x);
      col *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, fw * 1.2 + 0.03, e)) * (1.0 - smoothstep(0.15, 0.4, fw));
      // Slivers between pins of almost the same height pass for the top.
      col = mix(top, col, smoothstep(0.0, 0.35, vWorld.y - base + (vState.r - vWorld.y)));
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

// The floor beyond the pins, so the field has no visible border.
export const floorVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xz;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

export const floorFragment = /* glsl */ `
  precision highp float;
  ${tones}
  varying vec2 vP;
  void main() { gl_FragColor = vec4(mix(uFrom.floor, uTo.floor, flooded(vP)), 1.0); }
`;
