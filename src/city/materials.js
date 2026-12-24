// The world's material library: one set of presets so stone, concrete, wood, metal, glass,
// soil, grass, foliage and water share the same level of craft. Each preset sets its own
// physical properties (roughness, metalness, reflectivity) and, through weather(), its own
// kind of wear: grain on wood, grime that gathers low down, paint chipped back to bare metal,
// slightly uneven gloss. Nothing here is noise for its own sake: every term is tied to a real
// process (dirt rising from the ground, paint losing its bond, grain running with the board).
//
// Colour rules: natural greens, warm earthy browns, balanced stone and concrete, controlled
// accents. Presets take the base colour so landmark colours are kept; they never overwrite it.
//
// Usage:  import { MAT } from './materials.js';  const m = MAT.concrete();  // vertex colours
//         MAT.paintedMetal({ color: 0x1d7a4c })                              // one flat colour
import * as THREE from 'three';
import { grain3d } from './textures.js';
import { MIRRORS } from './paint.js';
import { grassMaterial, leafMaterial } from './plants.js';

const WEAR_VERTEX = `
  vec4 wearP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wearP = instanceMatrix * wearP;
  #endif
  vWear = (modelMatrix * wearP).xyz;`;

// wear = [grain, grime, chips, mottle]; rough = how much the gloss varies; ground = world y of the
// ground the object stands on, where dirt gathers
export function weather(material, key, { grain = 0, grime = 0, chip = 0, mottle = 0, rough = 0.2, ground = 0, crease = 0 } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWear = { value: new THREE.Vector4(grain, grime, chip, mottle) };
    shader.uniforms.uWearRough = { value: rough };
    shader.uniforms.uGround = { value: ground };
    shader.uniforms.uCrease = { value: crease };
    shader.vertexShader = 'varying vec3 vWear;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WEAR_VERTEX);
    shader.fragmentShader = `
      varying vec3 vWear; uniform vec4 uWear; uniform float uWearRough, uGround, uCrease;
      float wr(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float wnz(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(wr(i), wr(i + vec3(1,0,0)), f.x), mix(wr(i + vec3(0,1,0)), wr(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(wr(i + vec3(0,0,1)), wr(i + vec3(1,0,1)), f.x), mix(wr(i + vec3(0,1,1)), wr(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
    ` + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 c = diffuseColor.rgb;
          // large soft patches of slightly different tone, as in any real batch of material
          c *= 1.0 + (wnz(vWear * 0.35) - 0.5) * 0.3 * uWear.w;
          // dirt gathers low down and streaks upward from the ground
          float low = 1.0 - smoothstep(0.0, 1.2, vWear.y - uGround);
          c *= 1.0 - 0.3 * uWear.y * low * (0.45 + wnz(vec3(vWear.x * 3.0, vWear.y * 0.8, vWear.z * 3.0)));
          // paint chipped back to the base material at edges and knocks
          float chip = step(0.8, wnz(vWear * 21.0)) * step(0.5, wnz(vWear * 2.7 + 5.0));
          c = mix(c, c * 0.5 + 0.28, chip * 0.55 * uWear.z);
          // wood grain runs along the board
          float gr = wnz(vec3(vWear.x * 30.0, vWear.y * 2.0, vWear.z * 30.0));
          c *= 1.0 + (gr - 0.5) * 0.4 * uWear.x;
          diffuseColor.rgb = c;
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uCrease > 0.0) {
          // soft pressure wrinkles of stretched vinyl: long creases that catch the light
          vec3 cp = vWear * vec3(2.6, 6.5, 2.6);
          float c0 = wnz(cp), cx = wnz(cp + vec3(0.06, 0.0, 0.0)), cy = wnz(cp + vec3(0.0, 0.06, 0.0)), cz = wnz(cp + vec3(0.0, 0.0, 0.06));
          normal = normalize(normal - mat3(viewMatrix) * vec3(cx - c0, cy - c0, cz - c0) * (1.0 / 0.06) * 0.045 * uCrease);
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (wnz(vWear * 9.0) - 0.5) * uWearRough, 0.12, 1.0);`);
  };
  material.customProgramCacheKey = () => 'weather-' + key;
  return material;
}

const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: !('color' in o), ...o });
const cache = new Map();
const make = (key, build) => {
  if (!cache.has(key)) cache.set(key, build());
  return cache.get(key);
};
const k = (name, o) => name + ':' + JSON.stringify(o);

// coated tower glass (curtain walls): a strong, slightly blue sky reflection that grows toward
// grazing angles, over the rooms behind. F0 is about 0.45, like reflective low-e coated glass;
// plain glass (0.04 to 0.16) reads as a dark hole when the rooms behind are dark.
export function coatedGlass({ mirror = 2.0, ...o } = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    metalness: 0, ior: 2.333, specularIntensity: 1, specularColor: new THREE.Color(2.6, 2.85, 3.1),
    roughness: 1, color: 0x8a929c, ...o,
  });
  // the sun's or moon's own glint is capped: on panes this smooth it was far brighter than any lit window and burst into white flares at night
  m.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.8));\n  reflectedLight.indirectSpecular = min(reflectedLight.indirectSpecular, vec3(1.3));'); };
  MIRRORS.push([m, mirror]);
  return m;
}

// polished metal or clear shop glass that should also show the real surroundings (the pictures taken in look.js)
export function mirrored(material, mirror = 1) {
  MIRRORS.push([material, mirror]);
  return material;
}

export const MAT = {
  // quarried stone: honed, a little rough, dirt at the foot, chipped edges
  stone: (o = {}) => make(k('stone', o), () => weather(std({ roughness: 0.88, metalness: 0, ...o }), 'stone', { grime: 1.2, chip: 1.2, mottle: 1, rough: 0.25 })),
  // cast concrete: matte, mottled, stained low down
  concrete: (o = {}) => make(k('concrete', o), () => weather(std({ roughness: 0.93, metalness: 0, ...o }), 'concrete', { grime: 1.3, mottle: 1, rough: 0.15 })),
  // old timber: visible grain, weathered, uneven gloss
  agedWood: (o = {}) => make(k('agedWood', o), () => weather(std({ roughness: 0.82, metalness: 0, ...o }), 'agedwood', { grain: 1, grime: 1, chip: 0.4, mottle: 0.8, rough: 0.2 })),
  // painted timber: satin paint that has started to chip
  paintedWood: (o = {}) => make(k('paintedWood', o), () => weather(std({ roughness: 0.55, metalness: 0, ...o }), 'paintedwood', { grain: 0.5, grime: 0.8, chip: 1, rough: 0.2 })),
  // anodised or brushed aluminium and steel: controlled reflection, a little dirt
  brushedMetal: (o = {}) => make(k('brushedMetal', o), () => weather(std({ roughness: 0.36, metalness: 0.85, ...o }), 'brushed', { grime: 0.5, rough: 0.12 })),
  // painted steel: semi-gloss over metal, chipped back to the bare surface at edges
  paintedMetal: (o = {}) => make(k('paintedMetal', o), () => weather(std({ roughness: 0.42, metalness: 0.45, ...o }), 'paintedmetal', { grime: 0.7, chip: 0.9, rough: 0.14 })),
  // architectural glass: low roughness, strong reflection of the sky, no diffuse body
  glass: (o = {}) => make(k('glass', o), () => new THREE.MeshPhysicalMaterial({ roughness: 0.08, metalness: 0.2, reflectivity: 0.9, clearcoat: 0.3, clearcoatRoughness: 0.1, envMapIntensity: 2.0, ...o })),
  // earth: photographic soil texture from three sides
  soil: (size = 2.6) => make('soil' + size, () => grain3d(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }), 'forest_ground_04', size, 0.85)),
  // the living things and the water have their own shaders; the library points to them
  grass: () => grassMaterial,
  foliage: () => leafMaterial,
  water: 'water.js: buildWater() is the shared reflecting river, one instance for the whole world',
};
