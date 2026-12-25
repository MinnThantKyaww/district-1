// The painted look shared with the koi pond: sun direction, haze and noise.
import * as THREE from 'three';
export { NOISE } from '../pond/common.js';
export { SUN as SUN_DIR } from '../pond/common.js';
// where the sun is painted in the sky (and glitters on the water). At sunset it sits lower than the
// light itself, so the sky says sunset while building fronts still catch the light.
export const SKY_SUN = new THREE.Vector3(-0.45, 0.78, 0.42).normalize();

export const HAZE_COLOR = new THREE.Color().setRGB(0.19, 0.47, 0.80, THREE.LinearSRGBColorSpace);
export const HAZE_NEAR = 420;
export const HAZE_FAR = 3000;
// the time of day (look.js sets it). Shaders that do their own lighting take
// their colour from uTint and fade into uHaze
export const MOOD = { uTint: { value: new THREE.Color(1, 1, 1) }, uHaze: { value: HAZE_COLOR.clone() }, uNight: { value: 0 } };
export const HAZE_GLSL = /* glsl */ `
uniform vec3 uTint; uniform vec3 uHaze;
vec3 hazeOnly(vec3 c, vec3 world){
  float d = length(world - cameraPosition);
  return mix(c, uHaze, clamp((d - ${HAZE_NEAR}.0) / ${HAZE_FAR - HAZE_NEAR}.0, 0.0, 1.0));
}
vec3 farHaze(vec3 c, vec3 world){ return hazeOnly(c * uTint, world); }
`;

// materials that only light up after dark: [material, how bright at night]
export const NIGHT_GLOW = [];
// mirror glass: [material, strength]. look.js gives these their own reflection (sky, skyline and
// ground) and sets envMapIntensity = strength x the mood's env level on every change of light
export const MIRRORS = [];
export function glowAtNight(material, color, strength) {
  material.emissive = new THREE.Color(color);
  material.emissiveIntensity = 0;
  NIGHT_GLOW.push([material, strength]);
  return material;
}

// lights that are already on by day and burn brighter after dark: base glow, plus extra that grows with the night
export function boostAtNight(material, base, extra) {
  material.emissiveIntensity = base;
  NIGHT_GLOW.push([material, extra, base]);
  return material;
}

// (calm: true = warm lamps only; 'far' = fewer and fainter too, for the blocks behind the river front)
// rooms with the light on, one window cell at a time, on any upright wall
export function lightWindows(material, wide = 3.25, tall = 3.25, calm = false) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uNight = MOOD.uNight;
    shader.vertexShader = 'varying vec3 vRoom;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      {
        vec4 room = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          room = instanceMatrix * room;
        #endif
        vRoom = (modelMatrix * room).xyz;
      }`);
    shader.fragmentShader = 'uniform float uNight; varying vec3 vRoom;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uNight > 0.0) {
        vec3 face = normalize(cross(dFdx(vRoom), dFdy(vRoom)));
        float along = abs(face.x) > abs(face.z) ? vRoom.z : vRoom.x;
        vec2 cell = vec2(along / ${wide.toFixed(2)}, vRoom.y / ${tall.toFixed(2)}), f = fract(cell);
        float pane = step(0.2, f.x) * step(f.x, 0.8) * step(0.25, f.y) * step(f.y, 0.78) * step(abs(face.y), 0.5);
        float r = fract(sin(dot(floor(cell), vec2(12.99, 78.23))) * 43758.5);
        // people do not all switch on at once: each room has its own moment between late afternoon and dark
        float dusk = 0.06 + 0.62 * fract(r * 37.9), home1 = smoothstep(dusk, dusk + 0.14, uNight);
        vec3 lamp = mix(vec3(1.0, 0.62, 0.28), vec3(0.75, 0.88, 1.0), step(${calm ? '1.1' : '0.86'}, r));   // calm: warm lamps only
        ${calm === 'far' ? `// homes and offices behind the river front: every room its own lamp and brightness, some with the curtain half drawn, and now and then a
        // stairwell lit from top to bottom
        float r2 = fract(r * 71.3), r3 = fract(r * 193.7);
        lamp = mix(vec3(1.0, 0.58, 0.26), r2 > 0.62 ? vec3(0.86, 0.94, 1.0) : vec3(1.0, 0.8, 0.52), smoothstep(0.3, 0.62, r2)) * (0.45 + 1.1 * r3);
        if (r3 < 0.35) pane *= step(f.x, 0.36 + r3);
        float stair = step(abs(mod(floor(cell.x), 13.0) - 6.0), 0.1) * step(0.36, f.x) * step(f.x, 0.64) * step(0.3, f.y) * step(f.y, 0.7) * step(abs(face.y), 0.5);` : ''}
        ${calm === 'far' ? '' : `// rooms are not all equally bright, and one tower has more people at home than the next
        float who = fract(r * 191.7), home = fract(sin(dot(floor(vRoom.xz / 46.0), vec2(5.3, 2.9))) * 517.3);
        lamp *= 0.3 + 1.05 * who * who;`}
        // a few towers wear a colour of their own, like the red, blue and pink lit towers of the real skyline
        float tb = fract(sin(dot(floor(vRoom.xz / 46.0), vec2(3.1, 7.7))) * 913.1);
        if (!${calm ? 'true' : 'false'}) lamp = mix(lamp, tb > 0.94 ? vec3(1.0, 0.25, 0.4) : tb > 0.89 ? vec3(0.35, 0.6, 1.0) : tb > 0.85 ? vec3(1.0, 0.4, 0.8) : lamp, tb > 0.85 ? 0.8 : 0.0);
        float fade = 1.0 - smoothstep(0.2, 0.6, max(fwidth(cell.x), fwidth(cell.y)));   // far off, windows melt into a soft glow (single pixels sparkled)
        float group = 0.5 + fract(sin(dot(floor(cell / vec2(4.0, 3.0)), vec2(41.3, 17.9))) * 9137.5);
        float blur = 1.0 - smoothstep(0.1, 0.5, max(fwidth(cell.x) / 4.0, fwidth(cell.y) / 3.0));
        totalEmissiveRadiance += lamp * mix(0.17 * uNight * step(abs(face.y), 0.5) * mix(1.0, group, blur), home1 * pane * step(${calm === 'far' ? '0.7' : 'mix(0.5, 0.76, home)'}, r) * ${calm === 'far' ? '0.55' : calm ? '0.95' : '1.35'}, fade);
        ${calm === 'far' ? 'totalEmissiveRadiance += vec3(0.8, 0.95, 0.9) * stair * 0.3 * uNight * fade;' : ''}
      }`);
  };
  material.customProgramCacheKey = () => `${key}|rooms ${wide} ${tall}${calm ? ` calm ${calm}` : ''} v2`;
  return material;
}

// an office tower after dark, as in photos of the real skyline: whole runs of a floor lit together, not scattered dots, and a line of light
// along every floor slab. tall = floor height, line = colour of the slab lights, k = their strength, rooms = strength of the lit offices,
// lit = share of runs that are lit, cool = share with cool white lamps
export function floorLight(material, { tall = 3.6, line = [0.75, 0.88, 1], k = 0.8, rooms = 0.7, lit = 0.42, cool = 0.6, from = 0 } = {}) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey(), n = (v) => Number(v).toFixed(3);
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uNight = MOOD.uNight;
    shader.vertexShader = 'varying vec3 vRun;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vRun = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = 'uniform float uNight; varying vec3 vRun;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uNight > 0.0 && vRun.y > ${n(from)}) {
        vec3 face = normalize(cross(dFdx(vRun), dFdy(vRun)));
        float along = abs(face.x) > abs(face.z) ? vRun.z : vRun.x, wall = step(abs(face.y), 0.6);
        float fy = vRun.y / ${n(tall)}, storey = floor(fy), f = fract(fy), w = fwidth(fy);
        float slab = mix(1.0 - smoothstep(0.05, 0.12, min(f, 1.0 - f)), 0.16, smoothstep(0.25, 0.8, w));
        float h = fract(sin(storey * 37.7) * 4375.5), run = along / (7.0 + 9.0 * h) + h * 11.0;
        float r = fract(sin(dot(vec2(floor(run), storey), vec2(12.99, 78.23))) * 43758.5), r2 = fract(r * 57.3);
        float on = step(${n(1 - lit)}, r) * (0.45 + 0.55 * r2);
        float pane = mix(smoothstep(0.16, 0.22, f) * (1.0 - smoothstep(0.74, 0.8, f)) * (0.8 + 0.2 * step(0.12, fract(along / 1.5))), 0.55, smoothstep(0.3, 0.9, w));
        vec3 lamp = mix(vec3(1.0, 0.72, 0.4), vec3(0.8, 0.92, 1.0), step(${n(1 - cool)}, r2));
        float dusk = 0.06 + 0.62 * fract(r * 37.9);   // each run of offices comes on at its own moment
        totalEmissiveRadiance += wall * (vec3(${line.map(n).join(', ')}) * slab * ${n(k)} * uNight + lamp * on * pane * ${n(rooms)} * smoothstep(dusk, dusk + 0.14, uNight));
      }`);
  };
  material.customProgramCacheKey = () => `${key}|runs2 ${[tall, ...line, k, rooms, lit, cool, from]}`;
  return material;
}

// a pale building floodlit from its foot after dark: strongest near the ground, fading up the wall, tinted by the wall's own colour
export function floodlit(material, color = 0xffa04c, k = 0.6, reach = 40, top = 0.35) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey(), c = new THREE.Color(color), n = (v) => Number(v).toFixed(3);
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uNight = MOOD.uNight;
    shader.vertexShader = 'varying float vRise;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vRise = (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = (/uniform float uNight\b/.test(shader.fragmentShader) ? '' : 'uniform float uNight; ') + 'varying float vRise;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vec3(${n(c.r)}, ${n(c.g)}, ${n(c.b)}) * uNight * ${n(k)} * (${n(top)} + ${n(1 - top)} * exp(-max(vRise, 0.0) / ${n(reach)}));`);
  };
  material.customProgramCacheKey = () => `${key}|flood ${[color, k, reach, top]}`;
  return material;
}

// a wall washed after dark by two colours of light, `low` at height y0 passing into `high` at y1, in the wall's own paint
export function washAtNight(material, low, high, y0, y1, k = 0.5) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey(), a = new THREE.Color(low), b = new THREE.Color(high), n = (v) => Number(v).toFixed(3);
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uNight = MOOD.uNight;
    shader.vertexShader = 'varying float vWashY;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWashY = (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = (/uniform float uNight\b/.test(shader.fragmentShader) ? '' : 'uniform float uNight; ') + 'varying float vWashY;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float h = smoothstep(${n(y0)}, ${n(y1)}, vWashY);
        totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(${n(a.r)}, ${n(a.g)}, ${n(a.b)}), vec3(${n(b.r)}, ${n(b.g)}, ${n(b.b)}), h) * uNight * ${n(k)} * (1.0 - 0.45 * h); }`);
  };
  material.customProgramCacheKey = () => `${key}|wash ${[low, high, y0, y1, k]}`;
  return material;
}
