// The river: dark jade close by, deep blue far away, coloured mostly by what it
// reflects. Ripples at four scales fade out as they shrink below a pixel, and the
// reflection bends by the real distance to what it shows (harbour-water method).
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { NOISE, HAZE_GLSL, SKY_SUN, MOOD } from './paint.js';

export const WATER_Y = -2.5;

// A small periodic slope field (x, z slopes and a height in b), tiled at several
// scales. Integer frequencies keep it seamless, mipmaps keep it calm far away.
// After the harbour-water skill by Meng To (MIT, .claude/skills/3d-harbour-water).
function makeSpectrum() {
  const size = 128, data = new Uint8Array(size * size * 4);
  const modes = [[1, 2, .83], [2, -1, .71], [3, 2, .44], [2, 5, .39], [-4, 3, .33], [5, 7, .22],
    [8, 3, .23], [-6, 7, .19], [11, -3, .16], [-5, 12, .12], [10, 9, .12], [17, 5, .08], [19, -7, .06]];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let sx = 0, sz = 0, h = 0;
    modes.forEach(([x, z, w], n) => {
      const phase = 2 * Math.PI * (x * i + z * j) / size + n * n * 1.735;
      const slope = w * Math.cos(phase) / Math.hypot(x, z);
      sx += slope * x; sz += slope * z; h += w * Math.sin(phase);
    });
    const o = (j * size + i) * 4;
    [sx, sz, h].forEach((v, k) => (data[o + k] = Math.round(127.5 + 124 * Math.tanh(v * 0.82))));
    data[o + 3] = 255;
  }
  const map = new THREE.DataTexture(data, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const shader = {
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    tDepth: { value: null }, spectrum: { value: null },
    reflectedVP: { value: new THREE.Matrix4() }, inverseVP: { value: new THREE.Matrix4() },
    uTime: { value: 0 }, uSun: { value: SKY_SUN },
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
    uniform sampler2D tDiffuse, tDepth, spectrum; uniform mat4 reflectedVP, inverseVP;
    uniform float uTime; uniform float uNight; uniform vec3 uSun; uniform vec4 uTrail[24];
    varying vec4 vUv; varying vec3 vW;
    // each ripple size fades out once a pixel covers it, so the far river never boils into grain
    float keep(float wave, float fp){ return 1.0 - smoothstep(0.08 * wave, 0.4 * wave, fp); }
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
      // the current runs about north-south here; ripples drift with it and the wind
      vec2 flow = vec2(0.6, 0.8), side = vec2(-0.8, 0.6);
      mat2 turn = mat2(0.80, 0.60, -0.60, 0.80);
      vec3 a = texture2D(spectrum, p / 34.0 + uTime * vec2(-0.011, -0.017)).rgb - 0.5;
      vec3 b = texture2D(spectrum, turn * p / 15.0 + uTime * vec2(0.016, 0.009) + 0.39).rgb - 0.5;
      vec3 cs = texture2D(spectrum, p / 5.6 + uTime * vec2(-0.03, 0.05) + 0.12).rgb - 0.5;
      vec2 fine = texture2D(spectrum, turn * p / vec2(2.6, 7.0) - uTime * vec2(0.06, 0.01)).rg - 0.5;
      vec2 g = a.xy * 0.30 * keep(34.0, fp)
             + transpose(turn) * b.xy * 0.24 * keep(15.0, fp)
             + cs.xy * 0.20 * keep(5.6, fp)
             + transpose(turn) * fine * 0.12 * keep(2.6, fp);
      // long streaks combed along the current: what makes a wide tidal river read as a river, not a lake
      vec2 sp = vec2(dot(p, flow) * 0.03 + uTime * 0.10, dot(p, side) * 0.35);
      float streak = noise2(sp) * 0.65 + noise2(sp * 2.3 + 7.0) * 0.35;
      g += side * (streak - 0.5) * 0.09 * keep(9.0, fp);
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
      g = clamp(g, -0.35, 0.35);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

      // reflection bent by the real distance to what is reflected: a pier leg meets its own
      // reflection, the far towers and their lights break into long moving facets
      vec2 uv = vUv.xy / vUv.w;
      float z = texture2D(tDepth, uv).r;
      vec4 hit = inverseVP * vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
      float path = z > 0.9999 || abs(hit.w) < 0.00001 ? 400.0 : clamp(distance(hit.xyz / hit.w, vW), 0.05, 600.0);
      vec3 ray = reflect(-view, n), ideal = reflect(-view, vec3(0.0, 1.0, 0.0));
      vec4 proj = reflectedVP * vec4(vW + path * normalize(mix(ideal, ray, 0.52)), 1.0);
      vec2 shift = proj.xy / max(0.02, proj.w) * 0.5 + 0.5 - uv;
      vec2 coord = clamp(uv + shift / (1.0 + 13.0 * length(shift)), 0.001, 0.999);
      vec2 texel = 0.65 / vec2(textureSize(tDiffuse, 0));
      vec3 refl = texture2D(tDiffuse, coord).rgb * 0.56 + 0.22 * (texture2D(tDiffuse, coord + texel).rgb + texture2D(tDiffuse, coord - texel).rgb);

      // turquoise river (user: green-blue, aesthetic, like a sunlit lagoon): bright jade-cyan close by,
      // deepening to sapphire blue far off, with slow patches of greener water. The sky still
      // shows on the surface at low angles, so the far river stays a calm blue mirror.
      float facing = clamp(dot(n, view), 0.01, 1.0);
      float fres = 0.02 + 0.98 * pow(1.0 - facing, 5.0);
      float silt = noise2(p * 0.012 + uTime * 0.01);
      vec3 shallow = mix(vec3(0.06, 0.60, 0.56), vec3(0.13, 0.66, 0.48), silt);
      vec3 near = shallow * (0.9 + 0.3 * a.z);
      vec3 body = mix(near, vec3(0.02, 0.25, 0.52), smoothstep(70.0, 520.0, dist));
      vec3 c = mix(body * uTint, refl, 0.08 + 0.74 * fres);
      // the silver sheen on wave backs turned toward the sky, broken up by the larger ripples
      vec2 along = normalize(view.xz + 1e-5);
      float rolled = dot(g, along), broken = smoothstep(-0.16, 0.18, b.z * 0.79 + cs.z * 0.49);
      float silver = smoothstep(0.02, 0.2, rolled + 0.22 * cs.z) * (0.15 + 0.85 * broken) * keep(4.0, fp);
      c += uHaze * uTint * silver * 0.22 * exp(-abs(ray.y - 0.22) * 3.0) * (1.0 - uNight);
      // aesthetic light (all of it fades out at night and with distance, and blurs away when a pixel is wider than the pattern)
      float day = 1.0 - uNight;
      float reachFx = 1.0 - smoothstep(150.0, 600.0, dist);
      // 1. caustics: the bright net of sunlight that dances on a clear bottom
      float cau = riverCaustic(p * 0.55, uTime * 0.6) * (1.0 - smoothstep(0.12, 0.6, fp));
      c += vec3(0.55, 1.0, 0.95) * uTint * cau * 0.42 * day * reachFx * (0.4 + 0.6 * facing);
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
      float hueT = dot(g, along) * 2.2 + dot(p, flow) * 0.012 + uTime * 0.03;
      vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (hueT + vec3(0.0, 0.33, 0.67)));
      c += (rainbow - 0.5) * uTint * 0.07 * day * reachFx * (0.35 + 1.3 * cau + shaft);
      c = mix(c, vec3(0.85, 1.0, 1.0) * uTint, clamp(ring * 0.9, 0.0, 0.8));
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
      float core = exp(-u * u * 70.0);
      float shimmer = pow(0.5 + 0.5 * sin(across * 1.1 + g.x * 40.0 + g.y * 25.0 + uTime * 2.2 + band * 3.0), 2.0) * (0.45 + 0.9 * noise2(vec2(alongB * 0.35, across * 0.12 + uTime * 0.3)));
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
  const u = water.material.uniforms;
  u.spectrum.value = makeSpectrum();
  const target = water.getRenderTarget();
  target.depthTexture = new THREE.DepthTexture(1024, 1024);
  u.tDepth.value = target.depthTexture;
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
      const size = THREE.MathUtils.clamp(hit.distanceTo(camera.position) * 0.016, 0.8, 7);
      if (last.distanceTo(new THREE.Vector2(hit.x, hit.z)) < size * 0.7) return;
      last.set(hit.x, hit.z);
      trail[next++ % 24].set(hit.x, hit.z, water.material.uniforms.uTime.value, size);
    },
  };
}
