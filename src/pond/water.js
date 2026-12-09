import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { shared, NOISE, HAZE } from './common.js';

const shader = {
  name: 'Pond',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
    void main(){
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: NOISE + HAZE + /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime; uniform vec3 uSun; uniform vec4 uRipples[16]; uniform vec4 uTrail[24];
    varying vec4 vUv; varying vec3 vW;
    void main(){
      vec2 p = vW.xz;
      // slope of the small wind waves
      vec2 g = vec2(0.0);
      g += vec2(0.8, 0.6) * cos(dot(p, vec2(0.8, 0.6)) * 2.1 + uTime * 1.3) * 0.016;
      g += vec2(-0.5, 0.86) * cos(dot(p, vec2(-0.5, 0.86)) * 3.7 + uTime * 1.9) * 0.012;
      g += (vec2(noise2(p * 1.7 + uTime * 0.4), noise2(p * 1.7 - uTime * 0.35 + 5.0)) - 0.5) * 0.045;
      // rings from fish, leaves and clicks
      float ring = 0.0;
      for (int i = 0; i < 16; i++) {
        vec4 r = uRipples[i];
        float age = uTime - r.z;
        if (age < 0.0 || age > 6.0) continue;
        vec2 d = p - r.xy; float len = length(d);
        float front = len - age * 0.55;
        float env = (1.0 - smoothstep(0.0, 0.18, front)) * exp(min(front, 0.0) * 1.9) * smoothstep(0.0, 0.25, len) * pow(1.0 - age / 6.0, 1.2) * r.w;
        float w = sin(front * 22.0);
        ring += pow(max(w, 0.0), 3.0) * env;
        g += d / max(len, 0.001) * cos(front * 22.0) * env * 0.12;
      }
      // water pushed around by the mouse
      for (int i = 0; i < 24; i++) {
        vec4 r = uTrail[i];
        float age = uTime - r.z;
        if (age < 0.0 || age > 3.0) continue;
        vec2 d = p - r.xy; float len = length(d);
        float front = len - 0.15 - age * 0.8;
        float env = exp(-front * front * 6.0) * pow(1.0 - age / 3.0, 1.3) * r.w;
        ring += pow(max(sin(front * 20.0 + 1.5), 0.0), 2.0) * env * 0.7;
        g += d / max(len, 0.001) * cos(front * 20.0) * env * 0.2;
      }
      g = clamp(g, -0.32, 0.32);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
      vec3 view = normalize(cameraPosition - vW);
      float fres = 0.03 + 0.97 * pow(1.0 - max(view.y, 0.0), 4.0);
      float dist = length(cameraPosition - vW);

      vec4 uv = vUv; uv.xy += g * uv.w * (0.35 + 1.2 / (1.0 + dist * 0.08));
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      // far water turns solid blue only when seen at a low angle, not from above
      float low = 1.0 - smoothstep(0.35, 0.8, view.y);
      vec3 tint = mix(vec3(0.07, 0.66, 0.66), vec3(0.004, 0.17, 0.42), smoothstep(8.0, 40.0, dist) * low);
      float a = clamp(max(fres, 0.14 + 0.8 * smoothstep(10.0, 45.0, dist) * low), 0.0, 0.96);
      vec3 c = mix(tint, refl, clamp(fres * 1.5 + 0.05, 0.0, 0.92));

      // painted web of light on the surface, strongest when looking straight down
      float web = caustic(p * 0.58 + g * 2.0, uTime * 0.8) * (0.35 + 0.9 * noise2(p * 0.45 + uTime * 0.08)) * (1.0 - smoothstep(9.0, 28.0, dist)) * smoothstep(0.25, 0.9, view.y);
      c = mix(c, vec3(0.80, 1.0, 0.97), web * 0.52);
      a = max(a, web * 0.45);
      float hi = max(ring, 0.0);
      c = mix(c, vec3(0.85, 1.0, 1.0), clamp(hi * 1.4, 0.0, 0.85));
      a = max(a, clamp(hi * 0.95, 0.0, 0.75));
      // sun sparkles
      float spec = pow(max(dot(reflect(-view, n), uSun), 0.0), 220.0);
      float glint = step(0.93, noise2(p * 9.0 + uTime * 1.6)) * step(0.55, noise2(p * 0.4 - uTime * 0.1));
      c += vec3(1.0, 0.95, 0.8) * (spec * 2.0 + glint * 0.55 * smoothstep(3.0, 14.0, dist));
      gl_FragColor = vec4(haze(c, vW), a);
    }`,
};

export function water() {
  const mesh = new Reflector(new THREE.PlaneGeometry(240, 100), {
    shader,
    textureWidth: 1024,
    textureHeight: 1024,
    clipBias: 0.003,
  });
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.z = -41;
  Object.assign(mesh.material.uniforms, shared);
  mesh.material.transparent = true;
  mesh.material.depthWrite = false;
  return mesh;
}
