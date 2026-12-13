// The half-round pool behind the Trần Hưng Đạo statue (user's Street View): clear olive water over curved dark bands, mirroring the square.
// The mirror is a second render of the scene, so it only runs close to the pool; further off the water uses a painted sky tone.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { windTime } from './plants.js';
import { MOOD } from './paint.js';

const NEAR = 30, HIGH = 40; // metres from the pool centre, and camera height, past which the mirror is not redrawn

export function poolWater(radius, centre) {
  const water = new Reflector(new THREE.CircleGeometry(radius, 96, Math.PI / 2, Math.PI), {
    textureWidth: 768, textureHeight: 768, clipBias: 0.02,
    shader: {
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uCentre: { value: null }, uLive: { value: 0 }, uDay: { value: 1 } },
      vertexShader: `
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main(){ vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float uTime, uLive, uDay, uNight; uniform vec2 uCentre; varying vec4 vUv; varying vec3 vW;
        float band(float r, float a, float w){ return smoothstep(a, a + 0.18, r) - smoothstep(a + w, a + w + 0.18, r); }
        void main(){
          vec2 p = vW.xz;
          vec2 rip = vec2(sin(p.x * 1.7 + uTime * 0.9) + sin(p.y * 2.9 - uTime * 1.2 + p.x * 0.7) + 0.5 * sin((p.x - p.y) * 5.3 + uTime * 1.7),
                          cos(p.y * 2.1 + uTime * 0.8) + sin((p.x + p.y) * 3.3 + uTime) + 0.5 * sin(p.x * 6.1 - uTime * 1.5));
          float r = length(p + rip * 0.035 - uCentre);                       // the bands lie on the floor, so ripples bend them
          float dark = band(r, 12.6, 1.3) + band(r, 16.0, 1.5) + band(r, 19.4, 1.3);
          vec3 bed = mix(vec3(0.210, 0.430, 0.300), vec3(0.012, 0.100, 0.115), clamp(dark, 0.0, 1.0));   // jade floor, deep teal rings
          bed = mix(bed, bed * vec3(0.55, 0.75, 0.8), smoothstep(17.0, 21.8, r));                              // deeper to the rim
          bed += vec3(0.05, 0.09, 0.06) * pow(max(0.0, sin(p.x * 2.1 + rip.y * 0.8) * sin(p.y * 1.9 + rip.x * 0.8)), 5.0) * (1.0 - 0.7 * dark); // light dancing on the floor
          vec3 view = normalize(cameraPosition - vW);
          float fresnel = clamp(0.07 + 0.85 * pow(1.0 - max(view.y, 0.0), 3.0), 0.0, 0.9);
          vec4 uv = vUv; uv.xy += rip * 0.0022 * uv.w;
          vec3 sky = mix(vec3(0.20, 0.34, 0.50), vec3(0.36, 0.52, 0.70), 0.5 + 0.25 * rip.x);
          vec3 mirror = mix(sky, texture2DProj(tDiffuse, uv).rgb, uLive);
          vec3 col = mix(bed * uDay, mirror, fresnel * mix(0.6 * uDay + 0.1, 1.0, uLive));
          col += vec3(1.0, 0.95, 0.8) * pow(max(0.0, sin(p.x * 4.7 + uTime * 1.6 + rip.y) * sin(p.y * 5.9 - uTime * 1.3 + rip.x)), 60.0) * 0.6 * uDay; // glints
          // warm lamps under the water along the rim, only as the light goes
          float a = atan(p.y - uCentre.y, p.x - uCentre.x), step_ = 0.2244;
          float da = (fract(a / step_) - 0.5) * step_ * 20.6, dr = length(p - uCentre) - 20.6;
          col += vec3(1.0, 0.62, 0.25) * exp(-(da * da + dr * dr) * 0.9) * smoothstep(0.2, 0.9, uNight) * 1.3;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  });
  const u = water.material.uniforms, at = new THREE.Vector3(centre.x, 0, centre.z), mirror = water.onBeforeRender;
  u.uCentre.value = new THREE.Vector2(centre.x, centre.z);
  u.uTime = windTime;
  u.uNight = MOOD.uNight;
  let frame = 0;
  water.onBeforeRender = function (renderer, scene, camera, ...rest) {
    u.uDay.value = THREE.MathUtils.clamp(scene.environmentIntensity ?? 1, 0.25, 1);
    // the river and the other mirrors draw the scene from under the ground: never redraw for them, or count their frames
    const live = camera.position.y > 0.8 && camera.position.y < HIGH && Math.hypot(camera.position.x - at.x, camera.position.z - at.z) < NEAR;
    u.uLive.value = live ? 1 : 0;
    // rippled water hides a late reflection: redraw every 2nd frame beside the pool, every 4th from the road
    if (live && frame++ % (Math.hypot(camera.position.x - at.x, camera.position.z - at.z) < 25 ? 2 : 3) === 0) mirror.call(this, renderer, scene, camera, ...rest);
  };
  water.rotation.x = -Math.PI / 2;
  return water;
}

// low arching fountain jets on a half circle, leaning toward the statue; one merged mesh, streaks run along each arc
export function poolJets(radius, y, count = 13) {
  const arcs = [];
  for (let i = 0; i < count; i++) {
    const a = -Math.PI * 0.43 + i * Math.PI * 0.86 / (count - 1), dx = Math.cos(a), dz = -Math.sin(a);
    const from = new THREE.Vector3(-Math.cos(a) * radius, y, Math.sin(a) * radius);
    const to = from.clone().add(new THREE.Vector3(dx * 3.4, 0, dz * 3.4));
    const top = from.clone().lerp(to, 0.5).setY(y + 2.8);
    arcs.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, top, to), 24, 0.075, 5));
  }
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: windTime }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      void main(){
        float run = 0.6 + 0.4 * sin(vUv.x * 46.0 - uTime * 11.0 + vUv.y * 6.3);
        gl_FragColor = vec4(mix(vec3(0.55, 0.78, 0.85), vec3(1.0), run), (0.35 + 0.45 * run) * (1.0 - 0.55 * vUv.x));
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(mergeGeometries(arcs), material);
}
