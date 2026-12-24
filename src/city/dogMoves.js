// The golden retriever on the back of the bike is one still mesh with no bones, so its head, ears and tail are moved in the
// vertex shader: the head turns, nods and tilts about the neck, the ears lift in the wind, the tail wags from its root.
// Model space (dog.glb): nose toward +z (0.50), neck about y 0.44 / z 0.18, tail behind z -0.22 down to -0.50.
import * as THREE from 'three';

const ONE = 'uniform vec3 uHead; uniform vec3 uTail; uniform vec2 uEar;\n';
const MINDS = 4, MANY = `uniform vec3 uHeads[${MINDS}]; uniform vec3 uTails[${MINDS}]; uniform vec2 uEars[${MINDS}]; vec3 uHead, uTail; vec2 uEar; int dogK;\n`;   // the traffic dogs: each coat colour has a mind of its own
const HEAD = /* glsl */`
mat3 dogTurn(vec3 a){ float cy=cos(a.x),sy=sin(a.x),cx=cos(a.y),sx=sin(a.y),cz=cos(a.z),sz=sin(a.z);
  return mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy) * mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx) * mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.); }
float dogHead(vec3 p){ return smoothstep(.40,.55, p.y + .25*(p.z-.2)) * smoothstep(-.02,.14,p.z); }
float dogTail(vec3 p){ return smoothstep(-.21,-.46,p.z) * (1.-smoothstep(.34,.42,p.y)); }
`;
// at: where the mesh has been set down, when its placing is baked into the vertices (the traffic dogs, dog.js)
export function dogMoves(material, at = null) {
  const states = Array.from({ length: at ? MINDS : 1 }, () => ({ uHead: { value: new THREE.Vector3() }, uTail: { value: new THREE.Vector3() }, uEar: { value: new THREE.Vector2() } }));
  const u = at ? { uHeads: { value: states.map((s) => s.uHead.value) }, uTails: { value: states.map((s) => s.uTail.value) }, uEars: { value: states.map((s) => s.uEar.value) } } : states[0];
  const plain = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = (at ? MANY : ONE) + HEAD + s.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float dH = dogHead(position), dT = dogTail(position);
        objectNormal = dogTurn(uHead * dH) * dogTurn(uTail * dT) * objectNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float side = sign(position.x), e = smoothstep(.095,.15,abs(position.x)) * dH * (1.-smoothstep(.36,.42,position.z));
          transformed += vec3(side * uEar.x, uEar.x * .8, -uEar.y) * e;
          vec3 n = vec3(0.,.42,.17); transformed = n + dogTurn(uHead * dH) * (transformed - n);
          vec3 r = vec3(0.,.12,-.2); transformed = r + dogTurn(uTail * dT) * (transformed - r); }`);
  };
  // worn: a helmet and harness that move with the fur under them; on the traffic dogs their pale parts take one of four colours
  const patch = (mat, worn = false) => {
  const m = mat.clone();
  m.onBeforeCompile = (s) => {
    plain(s);
    if (!at) return;
    const f = (v) => v.toFixed(4), P = `vec3(${at.pos.map(f).join(',')})`, K = f(at.scale);
    s.vertexShader = s.vertexShader.replace('float dH = dogHead(position), dT = dogTail(position);', `vec3 dp = (position - ${P}) / ${K}; float dH = dogHead(dp), dT = dogTail(dp);`)
      .replace('{ float side = sign(position.x), e = smoothstep(.095,.15,abs(position.x)) * dH * (1.-smoothstep(.36,.42,position.z));', '{ transformed = dp; float side = sign(dp.x), e = smoothstep(.095,.15,abs(dp.x)) * dH * (1.-smoothstep(.36,.42,dp.z));')
      .replace('* (transformed - r); }', `* (transformed - r); transformed = transformed * ${K} + ${P}; }`);
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      dogK = 0;
      #ifdef USE_INSTANCING_COLOR
        dogK = int(fract(dot(instanceColor, vec3(3.71, 7.13, 5.37))) * 3.999);
      #endif
      uHead = uHeads[dogK]; uTail = uTails[dogK]; uEar = uEars[dogK];
      ${worn ? `{ vec3 pick = dogK == 0 ? vec3(.72,.05,.04) : dogK == 1 ? vec3(.03,.22,.5) : dogK == 2 ? vec3(.9,.5,.03) : vec3(.05,.35,.16); vColor.rgb = color.r > .8 && color.b > .8 ? pick : color.rgb; }` : ''}`);
  };
  m.customProgramCacheKey = () => (at ? 'dogMovesSet' : 'dogMoves') + (worn ? 'Worn' : '');
  return m;
  };
  const m = patch(material);

  // what it is doing: a new thing to look at every second or three, a curious tilt now and then, a wag that comes and goes
  const mind = (u) => {
  let next = Math.random() * 2, last = null, wagTo = 0.5, wag = 0.5, beat = Math.random() * 6, sniff = 0;
  const want = new THREE.Vector3(), now = new THREE.Vector3();
  const rnd = (a, b) => a + Math.random() * (b - a);
  /** t: seconds. go: 0 still .. 1 fast. lean: the bike's lean. air: off the ground. pop: 0..1 barking. toYou: angle to the owner when parked, or null */
  return (t, { go = 0, lean = 0, air = false, pop = 0, toYou = null } = {}) => {
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, t - last));
    last = t;
    if (t > next || next > t + 6) {
      next = t + rnd(1.1, 3.2) * (go > 0.6 ? 1.3 : 1);
      const k = Math.random();
      if (toYou !== null && k < 0.7) want.set(THREE.MathUtils.clamp(toYou, -0.95, 0.95), rnd(-0.12, 0.08), Math.random() < 0.45 ? rnd(-0.32, 0.32) : 0);   // looks at you, head cocked
      else if (k < 0.62) want.set(rnd(-0.9, 0.9) * (1 - go * 0.35), rnd(-0.18, 0.16), rnd(-0.08, 0.08));   // something passes
      else if (k < 0.8) { want.set(rnd(-0.35, 0.35), 0.24, 0); sniff = 0.9; }                              // sniffs the seat
      else want.set(0, -0.16 - go * 0.1, 0);                                                                // nose up into the wind
      wagTo = toYou !== null ? rnd(0.65, 1) : Math.random() < 0.3 ? 0.12 : rnd(0.35, 0.8) * (1 - go * 0.4);
    }
    const ease = 1 - Math.exp(-dt * 5.5);
    now.lerp(want, ease);
    wag += ((pop > 0 ? 1 : air ? 0.15 : wagTo) - wag) * (1 - Math.exp(-dt * 3));
    beat += dt * (7 + 9 * wag);
    sniff = Math.max(0, sniff - dt);
    u.uHead.value.set(
      now.x - lean * 0.5 + Math.sin(t * 0.9) * 0.04,
      now.y + Math.sin(t * 2.1) * 0.015 + (sniff > 0 ? Math.sin(t * 17) * 0.025 : 0) + go * Math.sin(t * 11) * 0.012 - pop * 0.3 + (air ? 0.12 : 0),
      now.z - lean * 0.6);                                                                                  // keeps its head level in a bend
    u.uTail.value.set(Math.sin(beat) * 0.62 * wag, 0.1 + 0.16 * wag + (air ? 0.35 : 0), 0);
    u.uEar.value.set(0.004 + go * (0.02 + 0.012 * Math.sin(t * 23)) + (air ? 0.035 : 0) + pop * 0.012, go * 0.012 * Math.sin(t * 19 + 1));
  };
  };
  const minds = states.map(mind), update = (t, how) => minds.forEach((f) => f(t, how));
  return { material: m, update, uniforms: u, dress: (mat) => patch(mat, true) };
}
