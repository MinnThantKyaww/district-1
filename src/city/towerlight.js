// Coloured light that drifts slowly up a tower after dark (the real IFC One Saigon and Bitexco wear shows like this; night photos on pexels.com,
// canhohcmcaocap.com and istockphoto.com). Four calm colours in a loop; by day nothing changes.
import { MOOD } from './paint.js';
import { windTime } from './plants.js';

export function towerLight(material, { x, z, low, high, colours, k = 0.6, turns = 0.62, speed = 0.012 }) {
  const n = (v) => Number(v).toFixed(3), c = colours.map((q) => `vec3(${q.map(n)})`);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = MOOD.uNight; shader.uniforms.uTime = windTime;
    shader.vertexShader = 'varying vec3 vNet;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vNet = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = 'uniform float uNight, uTime; varying vec3 vNet;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uNight > 0.0) {
        float h = clamp((vNet.y - ${n(low)}) / ${n(high - low)}, 0.0, 1.0), a = atan(vNet.z - ${n(z)}, vNet.x - ${n(x)});
        float q = fract(h * ${n(turns)} + sin(a) * 0.09 + sin(a * 2.0 + 1.0) * 0.04 - uTime * ${n(speed)}) * 4.0;
        vec3 A = ${c[0]}, B = ${c[1]}, C = ${c[2]}, D = ${c[3]};
        vec3 net = q < 1.0 ? mix(A, B, smoothstep(0.0, 1.0, q)) : q < 2.0 ? mix(B, C, smoothstep(0.0, 1.0, q - 1.0)) : q < 3.0 ? mix(C, D, smoothstep(0.0, 1.0, q - 2.0)) : mix(D, A, smoothstep(0.0, 1.0, q - 3.0));
        totalEmissiveRadiance += net * (0.45 + 0.85 * diffuseColor.r) * ${n(k)} * uNight;
      }`);
  };
  material.customProgramCacheKey = () => `towerlight ${[x, z, low, high, k, turns, speed, colours]}`;
  return material;
}
