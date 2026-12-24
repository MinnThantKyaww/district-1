// Dark vehicle glass you can see a little way into: seats, headrests, a steering wheel and a driver behind it. Nothing is modelled inside; each
// pixel follows the line of sight on through the glass and finds the first of a few rounded shapes, so they shift correctly as you pass.
import * as THREE from 'three';

const f = (v) => v.toFixed(3);
/** blobs: [x, y, z, rx, ry, rz, colour] in the vehicle's own metres. low: nothing shows through glass below this height (lamps, grille). */
export function cabinGlass(base, name, blobs, low = 0) {
  const m = base.clone();
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vGl;\nvarying vec3 vEye;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { mat4 mm = modelMatrix;
      #ifdef USE_INSTANCING
        mm = mm * instanceMatrix;
      #endif
        vGl = position; vEye = (inverse(mm) * vec4(cameraPosition, 1.)).xyz; }`);
    const c = new THREE.Color(), n = blobs.length;
    s.fragmentShader = `varying vec3 vGl;\nvarying vec3 vEye;\nfloat glHit = 0.;
      void glBlob(vec3 o, vec3 d, vec3 p, vec3 r, vec3 col, inout float best, inout vec3 seen) {
        vec3 a = (o - p) / r, b = d / r; float A = dot(b, b), B = dot(a, b), C = dot(a, a) - 1., D = B * B - A * C;
        if (D < 0.) return; float t = (-B - sqrt(D)) / A; if (t < 0. || t > best) return;
        best = t; vec3 nn = normalize((a + b * t) / r); seen = col * (.55 + .45 * max(0., nn.y) + .25 * abs(nn.x)); }
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vGl.y > ${f(low)}) { vec3 d = normalize(vGl - vEye), seen = vec3(0.); float best = 4.;
        ${blobs.map(([x, y, z, a, b, e, k]) => { c.set(k); return `glBlob(vGl, d, vec3(${f(x)},${f(y)},${f(z)}), vec3(${f(a)},${f(b)},${f(e)}), vec3(${f(c.r)},${f(c.g)},${f(c.b)}), best, seen);`; }).join('\n        ')}
        glHit = step(best, 3.99) * mix(.62, .3, smoothstep(.2, 1.6, best)); diffuseColor.rgb = mix(diffuseColor.rgb, seen, glHit); }`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= 1. - .9 * glHit;');
  };
  m.customProgramCacheKey = () => 'cabin' + name;
  return m;
}
const SEAT = 0x5d5850, SKIN = 0xd9a27c, HAIR = 0x17130f;
// one seat: back and headrest; and a person in it. (x, y, z): the middle of the seat back
export const seat = (x, y, z, c = SEAT) => [[x, y - 0.06, z, 0.27, 0.44, 0.07, c], [x, y + 0.45, z - 0.02, 0.14, 0.08, 0.05, c]];
export const person = (x, y, z, shirt) => [[x, y + 0.13, z + 0.14, 0.25, 0.16, 0.13, shirt], [x, y - 0.12, z + 0.15, 0.2, 0.32, 0.14, shirt], [x + 0.2, y + 0.02, z + 0.34, 0.055, 0.055, 0.2, SKIN], [x, y + 0.42, z + 0.17, 0.085, 0.115, 0.1, SKIN], [x, y + 0.49, z + 0.14, 0.095, 0.085, 0.105, HAIR]];
export const wheelOf = (x, y, z) => [[x, y, z, 0.18, 0.17, 0.025, 0x0c0d0f]];
