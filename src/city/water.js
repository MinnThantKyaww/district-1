// The river: dark jade close by, deep blue far away, coloured mostly by what it
// reflects. Ripples at four scales fade out as they shrink below a pixel, and the
// reflection bends by the real distance to what it shows (harbour-water method).
import * as THREE from 'three';
import { spectrum, waterTime, RIVER_WAVES } from './riverWaves.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { HAZE_GLSL, SKY_SUN, MOOD } from './paint.js';

export const WATER_Y = -2.5;

// Mouse waves, after the hover in the user's reference reel (kabarza, Nov 2026: a clear pond whose surface rolls into smooth waves
// under the cursor and bends the view of the bottom). A small height field simulated on the graphics card, after Evan Wallace's
// WebGL Water (MIT): each step every cell moves toward the average of its four neighbours, so a push spreads as rings that cross,
// overlap and die away. The 256 x 256 patch covers the river round the pointer; when the pointer leaves it or the camera zooms,
// the patch is re-sampled at its new place and size in the same step, so waves already made stay where they are on the river.
const WAVE_N = 256;
function makeWaves() {
  const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  let read = new THREE.WebGLRenderTarget(WAVE_N, WAVE_N, opts), write = read.clone();
  const drops = Array.from({ length: 8 }, () => new THREE.Vector4());
  const step = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, move: { value: new THREE.Vector3(0, 0, 1) }, drops: { value: drops }, count: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tex; uniform vec3 move; uniform vec4 drops[8]; uniform int count; varying vec2 vUv;
      const float D = 1.0 / ${WAVE_N}.0;
      float at(vec2 q){ return all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0))) ? texture2D(tex, q).r : 0.0; }
      void main(){
        vec2 uv = (vUv - 0.5) * move.z + 0.5 + move.xy;   // where this cell was before the patch moved
        vec2 info = all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0))) ? texture2D(tex, uv).rg : vec2(0.0);
        float avg = (at(uv + vec2(D, 0.0)) + at(uv - vec2(D, 0.0)) + at(uv + vec2(0.0, D)) + at(uv - vec2(0.0, D))) * 0.25;
        info.g += (avg - info.r) * 2.0;     // pulled toward the neighbours: the wave travels
        info.g *= 0.992;                    // and slowly calms, over five or six seconds
        info.r += info.g;
        for (int i = 0; i < 8; i++) {       // the pointer pushes the water down in soft round dents
          if (i >= count) break;
          float x = max(0.0, 1.0 - length(vUv - drops[i].xy) / drops[i].z);
          info.r += (0.5 - 0.5 * cos(x * 3.14159)) * drops[i].w;
        }
        // a soft sponge round the edge, so no wave bounces off the patch border
        float e = min(min(vUv.x, vUv.y), min(1.0 - vUv.x, 1.0 - vUv.y));
        info *= mix(0.86, 1.0, smoothstep(0.0, 0.07, e));
        gl_FragColor = vec4(info, 0.0, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), step));
  const box = new THREE.Vector4(0, 0, 60, 0);          // patch centre x, z, size in metres, on (1) or calm (0)
  const queue = [], last = new THREE.Vector2();
  let pending = null, lastPush = -100, simTime = 0, hadLast = false;
  return {
    texture: () => read.texture, box,
    // a push at a river point: `wr` is the dent radius in metres; the patch is sized to what the camera sees
    push(x, z, wr, span, t, gain = 1) {
      const want = Math.max(span, 24);
      if (box.w === 0) { box.set(x, z, want, 1); hadLast = false; simTime = t; }
      else {
        const off = Math.max(Math.abs(x - box.x), Math.abs(z - box.y)) / box.z, ratio = want / box.z;
        if (off > 0.32 || ratio < 0.6 || ratio > 1.7) {   // slide or resize the patch, keeping the waves in place
          const size = ratio < 0.6 || ratio > 1.7 ? want : box.z;
          pending = new THREE.Vector3((x - box.x) / box.z, (z - box.y) / box.z, size / box.z);
          box.set(x, z, size, 1);
        }
      }
      if (t - lastPush > 0.25) hadLast = false;          // a new stroke starts fresh, it does not join the old one
      // a moving pointer drags a continuous wake: dents every half radius along its path, gentler the closer they lie
      const from = hadLast ? last.clone() : new THREE.Vector2(x, z), to = new THREE.Vector2(x, z);
      // Distribute pressure by distance so high-rate mice don't dig a bright trench.
      const travel = from.distanceTo(to) / wr;
      const n = Math.min(8, Math.max(1, Math.ceil(travel / 0.5)));
      const strength = hadLast ? -Math.min(0.62, 1.25 * travel / n) : -0.9;
      if (strength === 0) return;
      for (let i = 1; i <= n; i++) queue.push([from.x + (to.x - from.x) * i / n, from.y + (to.y - from.y) * i / n, wr, strength * gain]);
      while (queue.length > 32) queue.shift();
      last.copy(to); hadLast = true; lastPush = t;
    },
    // step the simulation at 60 steps a second of river time (at most four a frame), only while waves are alive
    step(renderer, t) {
      if (box.w === 0) return;
      const before = renderer.getRenderTarget();
      if (t - lastPush > 7) {   // calm again: clear the patch and stop stepping
        box.w = 0;
        queue.length = 0;
        pending = null;
        renderer.setRenderTarget(read); renderer.clear(); renderer.setRenderTarget(before);
        return;
      }
      const steps = Math.min(4, Math.floor((t - simTime) * 60));
      if (steps <= 0) return;
      simTime = steps === 4 ? t : simTime + steps / 60;
      for (let k = 0; k < steps; k++) {
        const u = step.uniforms;
        u.tex.value = read.texture;
        u.move.value.set(0, 0, 1);
        if (k === 0 && pending) { u.move.value.copy(pending); pending = null; }
        const now = k === 0 ? queue.splice(0, 8) : [];
        now.forEach(([x, z, wr, s], i) => drops[i].set((x - box.x) / box.z + 0.5, (z - box.y) / box.z + 0.5, wr / box.z, s));
        u.count.value = now.length;
        renderer.setRenderTarget(write);
        renderer.render(scene, cam);
        [read, write] = [write, read];
      }
      renderer.setRenderTarget(before);
    },
  };
}

const shader = {
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    tDepth: { value: null }, spectrum: { value: null },
    reflectedVP: { value: new THREE.Matrix4() }, inverseVP: { value: new THREE.Matrix4() },
    uTime: { value: 0 }, uSun: { value: SKY_SUN },
    uWaves: { value: null }, uWaveBox: { value: null }, // the mouse waves: height field, and where it lies (x, z, size, on)
  },
  vertexShader: `
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
    void main(){
      vUv = textureMatrix * vec4(position, 1.0);
      vW = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
    }`,
  fragmentShader: RIVER_WAVES + HAZE_GLSL + `
    uniform sampler2D tDiffuse, tDepth; uniform mat4 reflectedVP, inverseVP;
    uniform float uTime; uniform float uNight; uniform vec3 uSun; uniform sampler2D uWaves; uniform vec4 uWaveBox;
    varying vec4 vUv; varying vec3 vW;
    // sunlit caustic net: two domain-warped ridged layers make thin bright lines that wander and re-knit
    float riverCaustic(vec2 q, float t){
      vec2 w = vec2(noise2(q * 0.9 + t * 0.35), noise2(q * 0.9 + 5.2 - t * 0.3));
      q += (w - 0.5) * 1.6;
      float n1 = 1.0 - abs(noise2(q * 1.3 + vec2(t * 0.2, 0.0)) * 2.0 - 1.0);
      float n2 = 1.0 - abs(noise2(q * 2.1 - vec2(0.0, t * 0.25) + 9.0) * 2.0 - 1.0);
      return pow(n1 * n2, 3.0);
    }
    void main(){
      vec2 p = vW.xz;
      vec3 view = normalize(cameraPosition - vW);
      float dist = length(cameraPosition - vW);
      float fp = max(length(dFdx(p)), length(dFdy(p))); // metres per pixel
      vec2 swell;
      vec3 heights;
      vec2 g = riverWaves(p, uTime, fp, swell, heights);
      // the mouse waves: slope from the simulated height field, faded at the patch edge
      vec2 wuv = (p - uWaveBox.xy) / uWaveBox.z + 0.5, wg = vec2(0.0);
      float wave = 0.0;
      if (uWaveBox.w > 0.5 && all(greaterThan(wuv, vec2(0.0))) && all(lessThan(wuv, vec2(1.0)))) {
        const float WD = 2.0 / 256.0;   // slope over four cells: broad, smooth glassy swells, not thin lines
        float edge = smoothstep(0.0, 0.12, min(min(wuv.x, wuv.y), min(1.0 - wuv.x, 1.0 - wuv.y)));
        wave = texture2D(uWaves, wuv).r * edge;
        wg = vec2(texture2D(uWaves, wuv + vec2(WD, 0.0)).r - texture2D(uWaves, wuv - vec2(WD, 0.0)).r,
                  texture2D(uWaves, wuv + vec2(0.0, WD)).r - texture2D(uWaves, wuv - vec2(0.0, WD)).r) * 3.4 * edge;   // a mouse at an easy pace leaves waves only about 0.1 high: this gain makes that wake readable
        wg /= 1.0 + 1.5 * length(wg);   // steep first dents ease off instead of clipping flat
      }
      g += wg;
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

      // reflection bent by the real distance to what is reflected: a pier leg meets its own
      // reflection, the far towers and their lights break into long moving facets
      vec2 uv = vUv.xy / vUv.w;
      float z = texture2D(tDepth, uv).r;
      vec4 hit = inverseVP * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
      float path = z > 0.9999 || abs(hit.w) < 0.00001 ? 400.0 : clamp(distance(hit.xyz / hit.w, vW), 0.05, 600.0);
      vec3 ray = reflect(-view, n), ideal = reflect(-view, vec3(0.0, 1.0, 0.0));
      // Broad swells carry the image. The finer capillaries still catch direct light.
      float offshore = smoothstep(35.0, 420.0, dist);
      vec2 slope = mix(g - wg, swell, 0.36 + 0.42 * offshore) + wg * 0.72;
      vec3 surface = normalize(vec3(-slope.x, 1.0, -slope.y));
      vec3 bounced = reflect(-view, surface);
      vec4 proj = reflectedVP * vec4(vW + path * normalize(mix(ideal, bounced, 0.36)), 1.0);
      vec2 shift = proj.xy / max(0.02, proj.w) * 0.5 + 0.5 - uv;
      // Ease distortion at screen edges to avoid stretching a single border pixel.
      vec2 border = min(uv, 1.0 - uv);
      vec2 coord = uv + smoothstep(vec2(0.0), vec2(0.065), border) * shift / (1.0 + 15.0 * length(shift));
      vec2 px = 1.0 / vec2(textureSize(tDiffuse, 0));
      float spread = smoothstep(1.0, 75.0, path);
      // Where a wave squeezes many reflected pixels into one, thin things (tower fins, leaves) broke into scribbled lines:
      // widen the taps there, so they melt into a soft tone. Calm water is untouched.
      vec2 squeeze = clamp(max(abs(dFdx(coord)), abs(dFdy(coord))) / px, 1.0, 9.0);
      vec2 dx = vec2(px.x * (0.52 + 0.42 * spread) * squeeze.x, 0.0);
      vec2 dy = vec2(0.0, px.y * (0.6 + spread * (0.85 + 1.25 * uNight)) * squeeze.y);
      // A narrow core keeps quay edges sharp. Longer vertical taps soften distant lights.
      vec3 centre = texture2D(tDiffuse, coord).rgb;
      vec3 sides = texture2D(tDiffuse, coord - dx).rgb + texture2D(tDiffuse, coord + dx).rgb;
      vec3 lobes = texture2D(tDiffuse, coord - dy).rgb + texture2D(tDiffuse, coord + dy).rgb;
      vec3 tails = texture2D(tDiffuse, coord - 2.4 * dy).rgb + texture2D(tDiffuse, coord + 2.4 * dy).rgb;
      vec3 refl = mix(centre, centre * 0.34 + sides * 0.12 + lobes * 0.15 + tails * 0.06, 0.45 + 0.55 * spread);
      // a broken (not-a-number) pixel in the mirror picture spread into black squares on the river: take clean water beside it instead
      if (!(dot(refl, vec3(1.0)) < 1e4)) refl = texture2D(tDiffuse, coord + vec2(0.0, 14.0 * px.y)).rgb;
      if (!(dot(refl, vec3(1.0)) < 1e4)) refl = uHaze * uTint;

      // turquoise river (user: green-blue, aesthetic, like a sunlit lagoon): bright jade-cyan close by,
      // deepening to sapphire blue far off, with slow patches of greener water. The sky still
      // shows on the surface at low angles, so the far river stays a calm blue mirror.
      float facing = clamp(dot(surface, view), 0.01, 1.0);
      float fres = 0.02 + 0.98 * pow(1.0 - facing, 5.0);
      float silt = noise2(p * 0.012 + uTime * 0.01);
      vec3 shallow = mix(vec3(0.06, 0.60, 0.56), vec3(0.13, 0.66, 0.48), silt);
      vec3 near = shallow * (0.9 + 0.3 * heights.x);
      vec3 body = mix(near, vec3(0.02, 0.25, 0.52), smoothstep(70.0, 520.0, dist));
      // after dark the river is deep ink and carries the city lights, as in the night photos (by day it stays the clear jade)
      body = mix(body, body * vec3(0.22, 0.20, 0.36), uNight);
      // at sunset it turns to a deeper teal and takes on the gold and rose of the sky, as in the evening photos
      float eve = smoothstep(0.02, 0.3, uNight) * (1.0 - smoothstep(0.4, 0.95, uNight));
      body = mix(body, body * vec3(1.6, 0.52, 0.78) + vec3(0.035, 0.0, 0.02), eve);
      vec3 c = mix(body * uTint, refl, 0.105 + 0.735 * fres + (uNight * 0.14 + eve * 0.24) * (1.0 - fres));
      // the silver sheen on wave backs turned toward the sky, broken up by the larger ripples
      vec2 along = normalize(view.xz + 1e-5);
      float rolled = dot(g, along), broken = smoothstep(-0.16, 0.18, heights.y * 0.79 + heights.z * 0.49);
      float silver = smoothstep(0.02, 0.2, rolled + 0.22 * heights.z) * (0.15 + 0.85 * broken) * keep(4.0, fp);
      c += uHaze * uTint * silver * 0.22 * exp(-abs(ray.y - 0.22) * 3.0) * (1.0 - uNight);
      // aesthetic light (all of it fades out at night and with distance, and blurs away when a pixel is wider than the pattern)
      float day = 1.0 - uNight;
      float reachFx = 1.0 - smoothstep(150.0, 600.0, dist);
      // 1. caustics: the bright net of sunlight that dances on a clear bottom
      // the waves bend the view of the bright net on the bottom, as the reel's pond bends its pebbles
      float cau = riverCaustic(p * 0.55 + wg * 10.0, uTime * 0.95) * (1.0 - smoothstep(0.12, 0.6, fp));
      c += vec3(0.55, 1.0, 0.95) * uTint * cau * 0.42 * (1.0 - 0.6 * eve) * day * reachFx * (0.4 + 0.6 * facing);
      // 2. soft shafts of sunlight: broad pale bands lying along the sun direction
      vec2 sdir = normalize(uSun.xz + 1e-5);
      float bandS = noise2(vec2(dot(p, vec2(-sdir.y, sdir.x)) * 0.045 + 3.0, uTime * 0.02));
      float shaft = smoothstep(0.55, 0.92, bandS);
      c += vec3(0.38, 0.85, 0.95) * uTint * shaft * 0.12 * day * (1.0 - smoothstep(200.0, 700.0, dist));
      // 3. sparkles: tiny bright glints that blink on and off across the ripples
      float tw = noise2(p * 3.2 + uTime * vec2(0.5, -0.4)) + 0.25 * noise2(p * 7.0 - uTime * 0.9);
      float spark = smoothstep(0.95, 1.12, tw) * smoothstep(0.45, 0.8, noise2(p * 1.1 - uTime * 0.3)) * keep(1.0, fp);
      c += vec3(1.0, 0.97, 0.86) * uTint * spark * 0.9 * day * reachFx;
      // 4. a gentle rainbow shimmer, like light through a bubble film, strongest where the light is
      float hueT = dot(g, along) * 2.2 + dot(p, vec2(0.6, 0.8)) * 0.012 + uTime * 0.03;
      vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (hueT + vec3(0.0, 0.33, 0.67)));
      c += (rainbow - 0.5) * uTint * 0.07 * day * reachFx * (0.35 + 1.3 * cau + shaft);
      // crests of the mouse waves: bright streaks on the slopes that face you, and troughs a shade deeper
      float crest = smoothstep(0.06, 0.45, dot(wg, along)) * (0.5 + 0.5 * smoothstep(0.0, 0.3, -wave));
      c *= 1.0 - clamp(wave, -0.3, 0.3) * 0.62;
      // At grazing angles the sky reflection already lights the crest.
      c += vec3(0.88, 1.0, 1.0) * uTint * crest * (1.0 - fres) * mix(0.15, 0.16, uNight);   // by night the crests catch the moon
      // the rings catch the light from every side, so they read from the drone as well as from a boat, and after dark as moonlit silver
      float steep = length(wg), ring = smoothstep(0.04, 0.15, steep) * (1.0 - 0.8 * smoothstep(0.17, 0.36, steep)) * (0.55 + 0.45 * smoothstep(-0.05, 0.12, -wave));
      c += mix(vec3(0.62, 0.95, 0.92) * uTint * 0.15, vec3(0.42, 0.62, 1.0) * 0.13, uNight) * ring * (1.0 - 0.55 * fres);
      // sun glitter: a broad sheen plus a sharp core that breaks up on the ripples
      float rs = max(dot(ray, uSun), 0.0);
      c += vec3(1.0, 0.93, 0.78) * uTint * (pow(rs, 90.0) * 0.6 + pow(rs, 900.0) * 3.0) * (1.0 - uNight);
      // at night the lit city on the far bank paints long coloured streaks down the water, like the real photos
      vec2 o = p - vec2(216.0, -52.0);
      float alongB = dot(o, vec2(-0.40, 0.92)), across = dot(o, vec2(-0.92, -0.40));
      float band = floor(alongB / 11.0);
      float h1 = fract(sin(band * 12.9898) * 43758.5453), h2 = fract(sin(band * 7.13) * 913.7);
      vec3 hue = h1 < 0.3 ? vec3(1.0, 0.55, 0.18) : h1 < 0.5 ? vec3(1.0, 0.2, 0.25) : h1 < 0.75 ? vec3(1.0, 0.82, 0.5) : h1 < 0.9 ? vec3(0.35, 0.6, 1.0) : vec3(1.0, 0.35, 0.7);
      float reach = exp(-max(172.0 - across, 0.0) / 65.0) * (1.0 - smoothstep(172.0, 182.0, across));
      float u = fract(alongB / 11.0) - 0.5;
      float core = exp(-u * u * 42.0);
      float shimmer = pow(0.5 + 0.5 * sin(across * 1.1 + g.x * 40.0 + g.y * 25.0 + uTime * 2.2 + band * 3.0), 2.0) * (0.45 + 0.9 * noise2(vec2(alongB * 0.35, across * 0.12 + uTime * 0.3)));
      float lowView = pow(1.0 - clamp(view.y * 1.5, 0.0, 1.0), 2.2);
      c += hue * step(0.4, h2) * core * reach * mix(shimmer, 0.32, smoothstep(0.35, 2.8, fp)) * lowView * uNight * 1.25;
      gl_FragColor = vec4(hazeOnly(c, vW), 1.0);
    }`,
};

export function buildWater(size) {
  const water = new Reflector(new THREE.PlaneGeometry(size, size), {
    textureWidth: 1024, textureHeight: 1024, clipBias: 0.003, shader, multisample: 0,
  });
  water.rotation.x = -Math.PI / 2;
  Object.assign(water.material.uniforms, MOOD); // shared, not Reflector's copies
  const waves = makeWaves();
  water.material.uniforms.uWaveBox.value = waves.box;
  const u = water.material.uniforms;
  u.spectrum = spectrum;
  u.uTime = waterTime;
  const target = water.getRenderTarget();
  target.depthTexture = new THREE.DepthTexture(1024, 1024);
  u.tDepth.value = target.depthTexture;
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
    waves.step(renderer, u.uTime.value);
    u.uWaves.value = waves.texture();
    mirror.call(water, renderer, scene, camera, ...rest);
    const eye = water.getReflectionCamera(camera);
    u.reflectedVP.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    u.inverseVP.value.copy(u.reflectedVP.value).invert();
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
      const far = hit.distanceTo(camera.position), beyond = Math.max(0, far - 40);
      waves.push(hit.x, hit.z, THREE.MathUtils.clamp(Math.min(far, 40) * 0.075 + beyond * 0.005, 2.5, 5), Math.min(Math.min(far, 40) * 1.2 + beyond * 0.08, 76), u.uTime.value, 1 - 0.5 * Math.min(1, beyond / 260));
    },
  };
}
