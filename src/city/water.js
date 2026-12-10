// The river painted like the pond: turquoise close by, deep blue far away,
// mirroring the bridge, with a web of light and sun sparkles.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { NOISE, HAZE_GLSL, SUN_DIR, MOOD } from './paint.js';

export const WATER_Y = -2.5;

const shader = {
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    uTime: { value: 0 }, uSun: { value: SUN_DIR },
    uTrail: { value: null }, // ripples left by the mouse: x, z, start time, size
  },
  vertexShader: `
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
    void main(){
      vUv = textureMatrix * vec4(position, 1.0);
      vW = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
    }`,
  fragmentShader: NOISE + HAZE_GLSL + `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uNight; uniform vec3 uSun; uniform vec4 uTrail[24];
    varying vec4 vUv; varying vec3 vW;
    void main(){
      vec2 p = vW.xz;
      vec3 view = normalize(cameraPosition - vW);
      float dist = length(cameraPosition - vW);
      float close = 1.0 - smoothstep(60.0, 280.0, dist);
      vec2 g = vec2(0.0);
      g += vec2(0.8, 0.6) * cos(dot(p, vec2(0.8, 0.6)) * 0.55 + uTime * 1.2) * 0.022;
      g += vec2(-0.5, 0.86) * cos(dot(p, vec2(-0.5, 0.86)) * 0.93 + uTime * 1.7) * 0.016;
      g += (vec2(noise2(p * 0.42 + uTime * 0.35), noise2(p * 0.42 - uTime * 0.3 + 5.0)) - 0.5) * 0.09;
      g += (vec2(noise2(p * 1.6 + uTime * 0.8), noise2(p * 1.6 - uTime * 0.7 + 9.0)) - 0.5) * 0.07 * close;
      float ring = 0.0;
      for (int i = 0; i < 24; i++) {
        vec4 r = uTrail[i];
        float age = uTime - r.z;
        if (age < 0.0 || age > 3.0) continue;
        vec2 d = p - r.xy;
        float len = length(d) / r.w;
        float front = len - 0.2 - age * 0.9;
        float env = exp(-front * front * 5.0) * pow(1.0 - age / 3.0, 1.3);
        ring += pow(max(sin(front * 11.0 + 1.5), 0.0), 2.0) * env;
        g += d / max(length(d), 0.001) * cos(front * 11.0) * env * 0.2;
      }
      // long streaks stretched along the current, the way a wide tidal river is combed by wind and flow
      vec2 flow = vec2(0.6, 0.8), side = vec2(-0.8, 0.6);
      vec2 sp = vec2(dot(p, flow) * 0.045 + uTime * 0.12, dot(p, side) * 0.55);
      float streak = noise2(sp) * 0.65 + noise2(sp * 2.3 + 7.0) * 0.35;
      g += side * (streak - 0.5) * 0.12 * (0.4 + 0.6 * close) + flow * (noise2(sp * 1.7 - 3.0) - 0.5) * 0.04;
      g = clamp(g, -0.35, 0.35);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

      vec4 uv = vUv;
      uv.xy += g * uv.w * 0.42;
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      float fres = 0.05 + 0.95 * pow(1.0 - max(view.y, 0.0), 3.6);
      float wide = noise2(p * 0.014 + uTime * 0.02);
      // the blue-green the user likes: turquoise close by, deeper blue far away, now with a little streak variation
      vec3 near = mix(vec3(0.010, 0.33, 0.34), vec3(0.060, 0.60, 0.50), wide) * (0.9 + 0.2 * streak);
      vec3 tint = mix(near, vec3(0.004, 0.20, 0.42), smoothstep(220.0, 800.0, dist));
      vec3 c = mix(tint * uTint, refl, clamp(fres * 1.35 + 0.07, 0.0, 0.76));

      float web = caustic(p * 0.17 + g * 2.0, uTime * 0.8) * (0.25 + 0.9 * noise2(p * 0.05 + uTime * 0.08)) * (1.0 - smoothstep(200.0, 560.0, dist));
      c = mix(c, vec3(0.45, 0.90, 0.88) * uTint, web * 0.0);
      c = mix(c, vec3(0.85, 1.0, 1.0) * uTint, clamp(ring * 0.9, 0.0, 0.8));
      float spec = pow(max(dot(reflect(-view, n), uSun), 0.0), 180.0);
      float glint = step(0.92, noise2(p * 1.9 + uTime * 1.6)) * step(0.55, noise2(p * 0.07 - uTime * 0.1));
      c += vec3(1.0, 0.95, 0.8) * uTint * (spec * 1.6 + glint * 0.5 * smoothstep(15.0, 60.0, dist) * (1.0 - smoothstep(300.0, 900.0, dist)));
      // at night the lit city on the far bank paints long coloured streaks down the water, like the real photos
      vec2 o = p - vec2(216.0, -52.0);
      float along = dot(o, vec2(-0.40, 0.92)), across = dot(o, vec2(-0.92, -0.40));
      float band = floor(along / 11.0);
      float h1 = fract(sin(band * 12.9898) * 43758.5453), h2 = fract(sin(band * 7.13) * 913.7);
      vec3 hue = h1 < 0.3 ? vec3(1.0, 0.55, 0.18) : h1 < 0.5 ? vec3(1.0, 0.2, 0.25) : h1 < 0.75 ? vec3(1.0, 0.82, 0.5) : h1 < 0.9 ? vec3(0.35, 0.6, 1.0) : vec3(1.0, 0.35, 0.7);
      float reach = exp(-max(172.0 - across, 0.0) / 65.0) * (1.0 - smoothstep(172.0, 182.0, across));
      float u = fract(along / 11.0) - 0.5;
      float core = exp(-u * u * 70.0);
      float shimmer = pow(0.5 + 0.5 * sin(across * 1.1 + g.x * 40.0 + g.y * 25.0 + uTime * 2.2 + band * 3.0), 2.0) * (0.45 + 0.9 * noise2(vec2(along * 0.35, across * 0.12 + uTime * 0.3)));
      float lowView = pow(1.0 - clamp(view.y * 1.5, 0.0, 1.0), 2.2);
      c += hue * step(0.4, h2) * core * reach * shimmer * lowView * uNight * 1.7;
      gl_FragColor = vec4(hazeOnly(c, vW), 1.0);
    }`,
};

export function buildWater(size) {
  const water = new Reflector(new THREE.PlaneGeometry(size, size), {
    textureWidth: 1024, textureHeight: 1024, clipBias: 0.003, shader, multisample: 0,
  });
  water.rotation.x = -Math.PI / 2;
  Object.assign(water.material.uniforms, MOOD); // shared, not Reflector's copies
  const trail = Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, -100, 1));
  water.material.uniforms.uTrail.value = trail;
  let next = 0, last = new THREE.Vector2(1e9, 0);
  water.position.y = WATER_Y;
  // tiny things are left out of the reflection to keep it smooth
  let small = null;
  const mirror = water.onBeforeRender;
  water.onBeforeRender = (renderer, scene, camera, ...rest) => {
    if (!small) {
      small = [];
      scene.traverse((o) => o.userData.noMirror && small.push(o));
    }
    const shown = small.map((o) => o.visible);
    for (const o of small) o.visible = false;
    mirror.call(water, renderer, scene, camera, ...rest);
    small.forEach((o, i) => (o.visible = shown[i]));
  };
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WATER_Y), hit = new THREE.Vector3();
  return {
    mesh: water,
    update: (t) => (water.material.uniforms.uTime.value = t),
    // stir the water under the pointer
    stir(pointer, camera) {
      ray.setFromCamera(pointer, camera);
      if (!ray.ray.intersectPlane(plane, hit)) return;
      const size = THREE.MathUtils.clamp(hit.distanceTo(camera.position) * 0.016, 0.8, 7);
      if (last.distanceTo(new THREE.Vector2(hit.x, hit.z)) < size * 0.7) return;
      last.set(hit.x, hit.z);
      trail[next++ % 24].set(hit.x, hit.z, water.material.uniforms.uTime.value, size);
    },
  };
}
