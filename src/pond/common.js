import * as THREE from 'three';

export const SUN = new THREE.Vector3(-0.45, 0.78, 0.42).normalize();

// uniforms shared by every material
export const shared = {
  uTime: { value: 0 },
  uSun: { value: SUN },
  uRipples: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, -100, 0)) },
  // short wake left by the mouse, kept apart so it never wipes the other rings
  uTrail: { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, -100, 0)) },
};

let wake = 0;
export function addTrail(x, z, strength) {
  shared.uTrail.value[wake++ % 24].set(x, z, shared.uTime.value, strength);
}

let next = 0;
export function addRipple(x, z, strength = 1) {
  shared.uRipples.value[next++ % 16].set(x, z, shared.uTime.value, strength);
}

export const color = (hex) => ({ value: new THREE.Color(hex) });

export const NOISE = /* glsl */ `
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float noise2(vec2 p){ return noise(vec3(p, 0.37)); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
// bright web of light, as seen on the floor of clear water
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3)))) * 43758.5453); }
float caustic(vec2 p, float t){
  p += 0.35 * vec2(noise2(p * 0.9 + t * 0.25), noise2(p * 0.9 - t * 0.22 + 7.0));
  vec2 i = floor(p), f = fract(p);
  float f1 = 8.0, f2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    vec2 o = 0.5 + 0.42 * sin(t * 0.8 + 6.2831 * h2(i + g));
    float d = length(g + o - f);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return pow(1.0 - smoothstep(0.0, 0.32, f2 - f1), 2.0);
}
// patches of sun falling through leaves
float dapple(vec2 p, float t){
  float n = noise2(p * 1.25 + vec2(sin(t * 0.7) * 0.12, 0.0)) * 0.65 + noise2(p * 3.1 - vec2(0.0, sin(t * 0.9) * 0.15)) * 0.35;
  return smoothstep(0.40, 0.62, n);
}
`;

export const HAZE = /* glsl */ `
vec3 haze(vec3 c, vec3 world){
  float d = length(world - cameraPosition);
  return mix(c, vec3(0.10, 0.40, 0.80), clamp((d - 35.0) / 220.0, 0.0, 0.7));
}
`;

export function material(vertexShader, fragmentShader, uniforms = {}, options = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, ...uniforms },
    vertexShader: NOISE + vertexShader,
    fragmentShader: NOISE + HAZE + 'uniform float uTime; uniform vec3 uSun;\n' + fragmentShader,
    ...options,
  });
}

// seeded random so the scene looks the same on every visit
let seed = 7;
export const rand = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (b - a) * (seed / 2147483647);
};

export function shoreZ(x) {
  return 5.4 - Math.max(0, x - 1.5) * 0.62 + Math.sin(x * 0.45) * 0.45 - Math.max(0, -x - 6) * 0.25;
}

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function bump(x, z) {
  return Math.sin(x * 0.071 + 1.3) * Math.cos(z * 0.053) + 0.5 * Math.sin(x * 0.17 + z * 0.11) + 0.25 * Math.sin(x * 0.41 - z * 0.29);
}

// one height function for the lake floor, the near bank and the far hills
export function ground(x, z) {
  const toShore = z - shoreZ(x);
  let h = -1.6 - 2.5 * smooth(-12, -40, z);
  h = h + (0 - h) * smooth(-2.4, 0, toShore);
  if (toShore > 0) h = Math.min(1.0, toShore * 0.42) + Math.min(12, Math.max(0, x - 3)) * 0.16 * smooth(0, 3, toShore);
  const far = Math.max(
    smooth(-68, -112, z),
    smooth(38, 85, Math.abs(x + z * 0.12)) * smooth(8, -25, z),
    smooth(34, 80, Math.hypot(x, z - 8)) * smooth(-14, 6, z), // hills behind the viewer
  );
  if (far > 0) h += far * (11 + 6.5 * bump(x, z) + 5 * smooth(30, 90, x));
  return h;
}
