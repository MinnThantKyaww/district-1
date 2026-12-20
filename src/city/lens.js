// Soft contact shadows in corners, under cars and between leaves, so shapes
// and details stand out. It does not change any colour.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const shader = {
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null }, uInverse: { value: new THREE.Matrix4() },
    uSize: { value: new THREE.Vector2(1, 1) }, uScale: { value: 1 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse, tDepth; uniform mat4 uInverse; uniform vec2 uSize; uniform float uScale;
    varying vec2 vUv;
    vec3 viewAt(vec2 uv){
      vec4 p = uInverse * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2.0 - 1.0, 1.0);
      return p.xyz / p.w;
    }
    void main(){
      vec3 p = viewAt(vUv);
      float dist = -p.z;
      vec3 color = texture2D(tDiffuse, vUv).rgb;
      if (texture2D(tDepth, vUv).x < 0.99999 && dist < 420.0) {
        float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        // a flat surface seen edge-on (the river from a boat) can give a zero-length normal;
        // normalize() of that is NaN, and bloom then spreads one NaN pixel over the whole frame
        vec3 c = cross(dFdx(p), dFdy(p));
        vec3 n = c / max(length(c), 1e-8);
        float radius = clamp(dist * 0.035, 0.45, 5.0);
        float pixels = clamp(radius * uScale / dist, 3.0, 90.0);
        float shade = 0.0;
        for (int i = 0; i < 14; i++) {
          float a = float(i) * 2.39996 + noise * 6.283, r = (float(i) + 0.5) / 14.0;
          vec3 v = viewAt(vUv + vec2(cos(a), sin(a)) * (r * pixels + 1.0) / uSize) - p;
          float len = length(v) + 0.0001;
          shade += max(0.0, dot(n, v) / len - 0.12) * (1.0 - smoothstep(radius * 0.6, radius * 1.6, len));
        }
        if (!(shade >= 0.0)) shade = 0.0;   // false for NaN: never let a bad depth sample through
        float ao = clamp(1.0 - shade / 14.0 * 1.5, 0.55, 1.0);
        color *= mix(ao, 1.0, smoothstep(250.0, 420.0, dist));
      }
      vec3 base = texture2D(tDiffuse, vUv).rgb;
      if (!(dot(color, vec3(1.0)) >= 0.0)) color = base;
      if (!(dot(color, vec3(1.0)) >= 0.0)) color = vec3(0.0);   // the scene itself gave a NaN here: drop it before bloom
      // Bound HDR outliers before the half-float bloom passes.
      gl_FragColor = vec4(clamp(color, 0.0, 8.0), 1.0);
    }`,
};

export function lensPass(camera) {
  const pass = new ShaderPass(shader);
  const u = pass.uniforms;
  const render = pass.render.bind(pass);
  pass.render = (renderer, write, read, ...rest) => {
    u.tDepth.value = read.depthTexture;
    u.uSize.value.set(read.width, read.height);
    u.uInverse.value.copy(camera.projectionMatrixInverse);
    u.uScale.value = read.height * 0.5 * camera.projectionMatrix.elements[5];
    render(renderer, write, read, ...rest);
  };
  return pass;
}
