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
        vec3 lamp = mix(vec3(1.0, 0.62, 0.28), vec3(0.75, 0.88, 1.0), step(${calm ? '1.1' : '0.86'}, r));   // calm: warm lamps only
        // a few towers wear a colour of their own, like the red, blue and pink lit towers of the real skyline
        float tb = fract(sin(dot(floor(vRoom.xz / 46.0), vec2(3.1, 7.7))) * 913.1);
        if (!${calm ? 'true' : 'false'}) lamp = mix(lamp, tb > 0.94 ? vec3(1.0, 0.25, 0.4) : tb > 0.89 ? vec3(0.35, 0.6, 1.0) : tb > 0.85 ? vec3(1.0, 0.4, 0.8) : lamp, tb > 0.85 ? 0.8 : 0.0);
        float fade = 1.0 - smoothstep(0.5, 1.4, max(fwidth(cell.x), fwidth(cell.y)));
        totalEmissiveRadiance += lamp * uNight * mix(0.1, pane * step(${calm === 'far' ? '0.7' : '0.5'}, r) * ${calm === 'far' ? '0.42' : calm ? '0.95' : '1.35'}, fade);
      }`);
  };
  material.customProgramCacheKey = () => `${key}|rooms ${wide} ${tall}${calm ? ` calm ${calm}` : ''}`;
  return material;
}
