// One seamless wave field for the main city. Each material owns its colour and lighting.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { NOISE, MOOD } from './paint.js';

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

export const spectrum = { value: makeSpectrum() };
export const waterTime = { value: 0 };

export const RIVER_WAVES = NOISE + `
    uniform sampler2D spectrum;
    float keep(float wave, float fp){ return 1.0 - smoothstep(0.08 * wave, 0.4 * wave, fp); }
    vec2 riverWaves(vec2 p, float time, float fp, out vec2 swell, out vec3 heights) {
      // the current runs about north-south here; ripples drift with it and the wind
      vec2 flow = vec2(0.6, 0.8), side = vec2(-0.8, 0.6);
      mat2 turn = mat2(0.80, 0.60, -0.60, 0.80);
      vec3 a = texture2D(spectrum, p / 34.0 + time * vec2(-0.026, -0.040)).rgb - 0.5;
      vec3 b = texture2D(spectrum, turn * p / 15.0 + time * vec2(0.040, 0.022) + 0.39).rgb - 0.5;
      vec3 cs = texture2D(spectrum, p / 5.6 + time * vec2(-0.07, 0.11) + 0.12).rgb - 0.5;
      vec2 fine = texture2D(spectrum, turn * p / vec2(2.6, 7.0) - time * vec2(0.13, 0.02)).rg - 0.5;
      swell = a.xy * 0.30 * keep(34.0, fp) + transpose(turn) * b.xy * 0.24 * keep(15.0, fp);
      heights = vec3(a.z, b.z, cs.z);
      vec2 g = swell + cs.xy * 0.20 * keep(5.6, fp)
             + transpose(turn) * fine * 0.12 * keep(2.6, fp);
      // long streaks combed along the current: what makes a wide tidal river read as a river, not a lake
      vec2 sp = vec2(dot(p, flow) * 0.03 + time * 0.10, dot(p, side) * 0.35);
      float streak = noise2(sp) * 0.65 + noise2(sp * 2.3 + 7.0) * 0.35;
      g += side * (streak - 0.5) * 0.09 * keep(9.0, fp);
      // wavelets that travel with the wind in drifting patches: the eye follows their crests, so the river clearly moves
      vec2 wind = vec2(-0.94, 0.34);
      float gust = smoothstep(0.35, 0.75, noise2(p * 0.045 - time * wind * 0.10));
      float wob = noise2(p * 0.21 + time * 0.15) * 3.2;
      g -= wind * cos(dot(p, wind) * 1.45 + wob - time * 3.1) * 0.050 * gust * keep(4.3, fp);
      g -= flow * cos(dot(p, flow) * 0.80 - wob * 1.3 - time * 2.2) * 0.034 * (1.0 - 0.6 * gust) * keep(7.8, fp);
      return clamp(g, -0.35, 0.35);
    }

    // Sheltered water has shorter waves and a slower drift.
    vec2 shelteredWaves(vec2 p, float time) {
      p *= 1.65;
      float fp = max(length(dFdx(p)), length(dFdy(p)));
      vec2 swell;
      vec3 heights;
      vec2 slope = riverWaves(p, time * 0.4, fp, swell, heights);
      return mix(slope, swell, 0.24);
    }
`;

// Bend existing environment reflections in world space, including on rotated pools.
// Modulate brightness without swapping out a surface's tint, emissive or alpha.
export function riverSurface(material, trail = null, mirror = null) {
  material.onBeforeCompile = shader => {
    shader.uniforms.spectrum = spectrum;
    shader.uniforms.uWaterTime = waterTime;
    if (trail) shader.uniforms.uTrail = { value: trail };
    if (mirror) Object.assign(shader.uniforms, mirror);
    shader.vertexShader = 'varying vec3 vWaterWorld;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n vWaterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;'
    );
    if (mirror) {
      shader.vertexShader = 'varying vec4 vReflection; uniform mat4 uProjection;\n' +
        shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vReflection = uProjection * vec4(position, 1.0);');
    }
    shader.fragmentShader = RIVER_WAVES + `
      varying vec3 vWaterWorld;
      uniform float uWaterTime;
      ${mirror ? 'varying vec4 vReflection; uniform sampler2D uMirror; uniform float uNear, uGain, uDark, uNight;' : ''}
      ${trail ? 'uniform vec4 uTrail[16];' : ''}
    ` + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec2 slope = shelteredWaves(vWaterWorld.xz, uWaterTime);
      float foam = 0.0;
      ${trail ? POINTER_RINGS : ''}
      vec3 up = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0);
      float horizontal = smoothstep(0.75, 0.98, dot(normal, up));
      slope *= horizontal;
      normal = normalize(normal - mat3(viewMatrix) * vec3(slope.x, 0.0, slope.y));
    `).replace('#include <clearcoat_normal_fragment_begin>', `
      #include <clearcoat_normal_fragment_begin>
      #ifdef USE_CLEARCOAT
        clearcoatNormal = normal;
      #endif
    `).replace('#include <opaque_fragment>', `
      vec2 along = normalize(cameraPosition.xz - vWaterWorld.xz + 1e-5);
      float roll = dot(slope, along);
      outgoingLight *= 1.0 + 0.78 * roll + 0.18 * smoothstep(0.12, 0.3, roll);
      ${mirror ? POND_REFLECTION : ''}
      outgoingLight += vec3(0.75, 0.95, 1.0) * min(foam, 1.0) * 0.66;
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey = () => mirror ? 'river-pond' : trail ? 'river-surface-trail' : 'river-surface';
  return material;
}

const POINTER_RINGS = `
  for (int i = 0; i < 16; i++) {
    vec4 r = uTrail[i];
    float age = uWaterTime - r.z;
    if (age < 0.0 || age > 4.0) continue;
    vec2 d = vWaterWorld.xz - r.xy;
    float front = length(d) / r.w - 0.3 - age * 0.8;
    float env = exp(-front * front * 0.9) * pow(1.0 - age / 4.0, 1.3) * smoothstep(0.0, 0.12, age);
    slope += d / max(length(d), 0.001) * cos(front * 6.5) * env * 0.85;
    foam += pow(max(cos(front * 6.5), 0.0), 3.0) * env;
  }
`;

// Keep the original material under the reflected scene. Small facets bend the
// swans' reflections, with a stronger mirror at a shallow viewing angle.
const POND_REFLECTION = `
  outgoingLight *= 1.0 - uDark * uNight;   // unlit water after dark: nearly black, so it carries the lights round it
  if (uNear > 0.0) {
    vec2 uv = vReflection.xy / max(vReflection.w, 0.001);
    vec2 bend = (mat3(viewMatrix) * vec3(slope.x, 0.0, slope.y)).xy;
    bend.y += roll * 0.55;
    vec2 at = clamp(uv + bend * vec2(0.038, 0.068), 0.002, 0.998);
    vec3 reflected = texture2D(uMirror, at).rgb;
    float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    float fresnel = 0.08 + 0.43 * pow(1.0 - facing, 3.0) + 0.24 * uDark * uNight;
    outgoingLight = mix(outgoingLight, reflected, min(fresnel * uGain, 0.8) * uNear);
  }
`;

// gain: how strong the mirror is (1 = the park ponds); dark: how much the water's own colour fades at night (0..1)
export function reflectingPond(geometry, material, gain = 1, dark = 0) {
  const pond = new Reflector(geometry, { textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: 0.002 });
  const mirror = {
    uProjection: pond.material.uniforms.textureMatrix,
    uMirror: pond.material.uniforms.tDiffuse,
    uNear: { value: 0 },
    uGain: { value: gain },
    uDark: { value: dark },
    uNight: MOOD.uNight,
  };
  pond.material.dispose();
  pond.material = riverSurface(material, null, mirror);
  pond.rotation.x = -Math.PI / 2;
  const reflect = pond.onBeforeRender;
  let others, frame = 0;
  pond.onBeforeRender = function(renderer, scene, camera, ...rest) {
    const distance = camera.position.distanceTo(pond.position);
    const near = camera.position.y > pond.position.y ? 1 - THREE.MathUtils.smoothstep(distance, 22, 48) : 0;
    mirror.uNear.value = near;
    if (!near) { frame = 0; return; }
    if (frame++ % 2) return;
    // No recursive mirrors or additional river simulation while drawing this reflection.
    if (!others) {
      others = [];
      scene.traverse(o => { if (o !== pond && o.isReflector) others.push(o); });
    }
    const visible = others.filter(o => o.visible);
    visible.forEach(o => { o.visible = false; });
    try { reflect.call(pond, renderer, scene, camera, ...rest); }
    finally { visible.forEach(o => { o.visible = true; }); }
  };
  return pond;
}
