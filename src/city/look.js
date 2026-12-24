// Sky, sunlight and finishing: the bright painted day of the koi pond.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { lensPass } from './lens.js';
import { NOISE, SUN_DIR, SKY_SUN, HAZE_NEAR, HAZE_FAR, MOOD, NIGHT_GLOW, MIRRORS } from './paint.js';

// Exponential height fog (the Unreal Engine idea): haze sits thick over the river and streets and thins out up the towers,
// so low distance melts away while skyline tops stay crisp. The linear near/far fog still sets how far the haze starts;
// on top of that each pixel gets the fog density integrated along its ray through air that thins with height.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth;\n varying float vFogY;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z;\n vFogY = cameraPosition.y + dot(viewMatrix[1].xyz, mvPosition.xyz);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying float vFogY;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  {
    const float k = 1.0 / 70.0;                       // the haze halves about every 50 m of height
    float ha = max(cameraPosition.y, 0.0), hb = max(vFogY, 0.0), dh = hb - ha;
    float ea = exp(-k * ha), eb = exp(-k * hb);
    float dens = abs(dh) < 0.5 ? ea : (ea - eb) / (k * dh);   // mean air density along the ray, 1 at the water
    fogFactor *= clamp(0.4 + 0.85 * dens, 0.0, 1.0);
  }
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;

const rgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
// from -x is the west, over District 1
export const MOODS = {
  day: {
    from: [-0.45, 0.78, 0.42], sun: 0xffefd1, power: 2.72, dome: 0xd1e7ff, ground: 0xa5a184, fill: 1.21, env: 0.38,
    haze: rgb(0.46, 0.64, 0.84), tint: rgb(1, 1, 1), night: 0, bloom: [0.17, 0.42, 0.96],
    low: rgb(0.62, 0.78, 0.94), mid: rgb(0.10, 0.34, 0.80), top: rgb(0.012, 0.13, 0.56),
    shade: rgb(0.34, 0.52, 0.80), cloud: rgb(0.92, 0.91, 0.88), glow: rgb(0.45, 0.36, 0.20),
  },
  sunset: {
    from: [-0.86, 0.27, 0.36], sky: [-0.86, 0.12, 0.36], sun: 0xffa35e, power: 3.12, dome: 0xcabde9, ground: 0x9a705d, fill: 1.08, env: 0.5,
    haze: rgb(0.62, 0.27, 0.27), tint: rgb(1.05, 0.7, 0.55), night: 0.3, bloom: [0.34, 0.56, 0.89],
    low: rgb(1.0, 0.40, 0.12), mid: rgb(0.46, 0.17, 0.34), top: rgb(0.035, 0.06, 0.28),
    shade: rgb(0.44, 0.17, 0.30), cloud: rgb(1.0, 0.50, 0.27), glow: rgb(1.17, 0.50, 0.155),
  },
  night: {
    from: [-0.3, 0.7, 0.55], sun: 0xb4ceff, power: 1.18, dome: 0x7187bf, ground: 0x65554a, fill: 1.62, env: 0.88,
    haze: rgb(0.026, 0.044, 0.115), tint: rgb(0.3, 0.38, 0.58), night: 1, bloom: [0.43, 0.51, 0.86],
    low: rgb(0.055, 0.075, 0.19), mid: rgb(0.011, 0.022, 0.08), top: rgb(0.0025, 0.006, 0.03),
    shade: rgb(0.014, 0.021, 0.056), cloud: rgb(0.036, 0.047, 0.098), glow: rgb(0.10, 0.13, 0.22),
  },
};

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    uSun: { value: SKY_SUN }, uTime: { value: 0 }, uNight: MOOD.uNight,
    ...Object.fromEntries(['Low', 'Mid', 'Top', 'Shade', 'Cloud', 'Glow'].map((k) => [`u${k}`, { value: MOODS.day[k.toLowerCase()].clone() }])),
  },
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: NOISE + `
    uniform vec3 uSun; uniform float uTime; uniform float uNight; varying vec3 vDir;
    uniform vec3 uLow, uMid, uTop, uShade, uCloud, uGlow;
    float cloud(vec3 d){
      vec3 p = d * vec3(4.2, 7.5, 4.2) + vec3(uTime * 0.012, 0.0, 0.0);
      float a = 0.55, s = 0.0;
      for (int i = 0; i < 6; i++) { s += a * (1.0 - abs(noise(p) * 2.0 - 1.0)); p = p * 2.1 + 3.1; a *= 0.5; }
      float top = 0.17 + 0.30 * noise(vec3(d.x * 2.3 + 5.0, 1.0, d.z * 2.3 + 4.0));
      return s - 0.665 - smoothstep(top * 0.45, top * 1.25, d.y) * 0.55;
    }
    void main(){
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.0);
      vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.30, h));
      c = mix(c, uTop, smoothstep(0.42, 1.0, h));
      // stars, only after dark and above the haze
      vec3 star = floor(d * 340.0);
      float spark = step(0.9965, fract(sin(dot(star, vec3(12.99, 78.23, 37.71))) * 43758.5));
      c += vec3(0.7, 0.75, 0.9) * spark * smoothstep(0.7, 1.0, uNight) * smoothstep(0.08, 0.3, d.y);
      float n = cloud(d);
      float soft = smoothstep(0.0, 0.3, uNight);   // evening and night clouds have thin, melting edges; hard ones read as blotches
      float cover = smoothstep(0.0, mix(0.07, 0.24, soft), n) * mix(1.0, 0.86, soft) * smoothstep(-0.02, 0.04, d.y);
      float lit = clamp((n - cloud(d + vec3(-0.018, 0.04, 0.0))) * 3.2 + 0.45, 0.0, 1.0);
      vec3 cc = mix(uShade, uCloud, smoothstep(0.15, 0.85, lit));
      c = mix(c, cc, cover);
      float toSun = max(dot(d, uSun), 0.0);
      c += uGlow * (pow(toSun, 60.0) + pow(toSun, 900.0) * 1.5);
      gl_FragColor = vec4(c, 1.0);
    }`,
});

export function setupSky(renderer, scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 16), skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);

  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMaterial));
  // a far skyline round the horizon, only for reflections: glass towers mirror a line of
  // blue-grey city under the sky (lit windows after dark) instead of an endless sky
  const skyline = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 24, 96, 1, true), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uHaze: MOOD.uHaze, uNight: MOOD.uNight, uLow: skyMaterial.uniforms.uLow },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uHaze, uLow; uniform float uNight; varying vec3 vP;
      float h1(float n){ return fract(sin(n * 127.1) * 43758.5); }
      void main(){
        float a = atan(vP.z, vP.x) * 30.0;                // about 190 blocks round the horizon
        float id = floor(a), f = fract(a);
        float tall = mix(1.2, 6.5, pow(h1(id), 1.8)) + 6.0 * step(0.9, h1(id + 7.0)); // a few towers stand out
        float y = vP.y + 10.0;                            // metres above the horizon line on the ring
        float edge = step(0.06, f) * step(f, 0.96);       // thin gaps between blocks
        float body = step(y, tall) * mix(1.0, edge, step(0.4, y));
        if (body < 0.5) discard;
        float far = h1(id + 3.0);                         // nearer blocks darker, far ones hazier
        vec3 day = mix(mix(uHaze, uLow, 0.4) * 0.45, mix(uHaze, uLow, 0.6) * 0.75, far) * (0.85 + 0.15 * y / max(tall, 0.1));
        vec3 c = mix(day, vec3(0.012, 0.016, 0.03), uNight);
        float win = step(0.6, h1(floor(f * 6.0) + floor(y * 2.0) * 13.0 + id * 7.0)) * step(0.3, y);
        c += vec3(1.0, 0.72, 0.4) * win * 0.35 * uNight;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  skyline.position.y = 10;
  skyline.renderOrder = 1;   // over the sky, which writes no depth
  envScene.add(skyline);
  // mirror glass gets its own reflection with the ground under the horizon: a tower seen from
  // above mirrors dark land, not pale sky. (Kept out of the shared env, which lights everything.)
  const mirrorScene = new THREE.Scene();
  mirrorScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMaterial), skyline.clone());
  const ground = new THREE.Mesh(new THREE.SphereGeometry(96, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uHaze: MOOD.uHaze, uNight: MOOD.uNight },
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uHaze; uniform float uNight; varying vec3 vD;
      void main(){
        float down = -normalize(vD).y;                       // 0 at the horizon, 1 straight down
        vec3 land = mix(vec3(0.075, 0.09, 0.07), vec3(0.012, 0.014, 0.02), uNight);
        vec3 far = uHaze * mix(0.4, 0.25, uNight);           // land fading into haze at the horizon
        gl_FragColor = vec4(mix(far, land, smoothstep(0.0, 0.12, down)), 1.0);
      }`,
  }));
  ground.renderOrder = 1;
  mirrorScene.add(ground);
  let mirrorEnv = null;
  // Once the city is built the mirror glass reflects a real picture of it: six views taken from one spot on each bank, once per change of
  // light (nothing per frame). The river stands in as a plain sheet, because its own shader needs the main camera.
  let probes = null;
  function takeMirrors() {
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.17, 0.33, 0.42).multiply(mood.tint).multiplyScalar(1 - 0.8 * mood.night) }));
    sheet.position.y = -2.5;
    const off = [];
    scene.traverse((o) => { if ((o.isReflector || o.name === 'fireworks') && o.visible) off.push(o); });   // a burst caught in this still picture stayed on the towers as a white flare all night
    const home = sky.position.clone();
    scene.add(sheet);
    for (const o of off) o.visible = false;
    for (const p of probes) {
      const target = new THREE.WebGLCubeRenderTarget(p.size ?? 512, { type: THREE.HalfFloatType });
      const eye = new THREE.CubeCamera(2, 6000, target);
      eye.position.copy(p.at); sky.position.copy(p.at);
      const hide = p.hide.filter((o) => o.visible);
      for (const o of hide) o.visible = false;
      scene.add(eye);
      eye.update(renderer, scene);
      scene.remove(eye);
      for (const o of hide) o.visible = true;
      const next = pmrem.fromCubemap(target.texture);
      target.dispose();
      for (const [m, k] of p.glass) { m.envMap = next.texture; m.envMapIntensity = k * mood.env; m.needsUpdate = true; }
      p.env?.dispose();
      p.env = next;
    }
    for (const o of off) o.visible = true;
    sky.position.copy(home);
    scene.remove(sheet);
    sheet.geometry.dispose(); sheet.material.dispose();
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  let env = null;
  scene.fog = new THREE.Fog(MOODS.day.haze.clone(), HAZE_NEAR, HAZE_FAR);

  const dome = new THREE.HemisphereLight(0xd4ecff, 0x8fb04a, 1.15);
  scene.add(dome);
  const sun = new THREE.DirectionalLight(0xfff0c4, 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  let mood = MOODS.day;
  function setMood(name) {
    mood = MOODS[name];
    SUN_DIR.set(...mood.from).normalize();
    SKY_SUN.set(...(mood.sky ?? mood.from)).normalize();
    dome.color.set(mood.dome);
    dome.groundColor.set(mood.ground);
    dome.intensity = mood.fill;
    MOOD.uTint.value.copy(mood.tint);
    MOOD.uHaze.value.copy(mood.haze);
    MOOD.uNight.value = mood.night;
    for (const k of ['Low', 'Mid', 'Top', 'Shade', 'Cloud', 'Glow']) skyMaterial.uniforms[`u${k}`].value.copy(mood[k.toLowerCase()]);
    for (const [material, strength, base = 0] of NIGHT_GLOW) material.emissiveIntensity = base + strength * mood.night;
    env?.dispose();
    env = pmrem.fromScene(envScene);
    scene.environment = env.texture;
    scene.environmentIntensity = mood.env;
    // three uses scene.environmentIntensity, not envMapIntensity, for materials without their own
    // envMap, so the mirror glass carries its own map and strength
    if (probes) { takeMirrors(); return; }
    mirrorEnv?.dispose();
    mirrorEnv = pmrem.fromScene(mirrorScene);
    for (const [m, k] of MIRRORS) { m.envMap = mirrorEnv.texture; m.envMapIntensity = k * mood.env; m.needsUpdate = true; }
  }
  setMood('day');
  const lightTurn = new THREE.Matrix4(), lightBack = new THREE.Matrix4(), snapped = new THREE.Vector3();
  const ORIGIN = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const gold = { sun: new THREE.Color(0xffc978), dome: new THREE.Color(0xe8e2c8), haze: new THREE.Color(0xd8d2a8) };

  return {
    setMood,
    // list: [{ at: Vector3, hide: [objects left out of that picture], size: pixels a side, 512 if left out }]; every mirror material takes the picture nearest to it
    mirrorCity(list) {
      const strength = new Map(MIRRORS), box = new THREE.Box3(), mid = new THREE.Vector3();
      const sets = list.map((p) => ({ ...p, glass: [], env: null }));
      scene.updateMatrixWorld(true);
      scene.traverse((o) => {
        if (!o.isMesh) return;
        for (const m of [].concat(o.material)) {
          if (!strength.has(m)) continue;
          box.setFromObject(o).getCenter(mid);
          sets.reduce((a, b) => (Math.hypot(b.at.x - mid.x, b.at.z - mid.z) < Math.hypot(a.at.x - mid.x, a.at.z - mid.z) ? b : a)).glass.push([m, strength.get(m)]);
          strength.delete(m);
        }
      });
      probes = sets;
      takeMirrors();
    },
    update(t, camera, target, golden = 0) {
      if (mood !== MOODS.day) golden = 0; // the garden's own glow is a daytime thing
      sun.color.set(mood.sun).lerp(gold.sun, golden);
      sun.intensity = mood.power + golden * 0.8;
      dome.color.set(mood.dome).lerp(gold.dome, golden);
      scene.fog.color.copy(mood.haze).lerp(gold.haze, golden);
      scene.fog.near = THREE.MathUtils.lerp(HAZE_NEAR, 55, golden);
      scene.fog.far = THREE.MathUtils.lerp(HAZE_FAR, 1100, golden);
      skyMaterial.uniforms.uTime.value = t;
      sky.position.copy(camera.position);
      // shadows stay sharp: the shadow box follows what you look at
      const size = THREE.MathUtils.clamp(camera.position.distanceTo(target) * 0.62, 26, 600);
      const cam = sun.shadow.camera;
      if (Math.abs(cam.right - size) > size * 0.08) {
        // a shallow depth range keeps shadows touching feet and wheels
        const depth = size * 2 + 150;
        Object.assign(cam, { left: -size, right: size, top: size, bottom: -size, near: 900 - depth, far: 900 + depth });
        const pixelWidth = 2 * size / sun.shadow.mapSize.x;
        sun.shadow.normalBias = 0.018 + 1.12 * pixelWidth;
        sun.shadow.bias = -(0.014 + 0.12 * pixelWidth) / (depth * 2);
        cam.updateProjectionMatrix();
      }
      // move the shadow box only in whole shadow-map pixels, so shadow edges do not shimmer as the camera moves
      const texel = (cam.right * 2) / sun.shadow.mapSize.x;
      // A softer penumbra at dusk, with a tighter filter as each texel spans more ground.
      const penumbra = mood === MOODS.sunset ? 4.3 : mood === MOODS.night ? 4.7 : 3.3;
      sun.shadow.radius = THREE.MathUtils.lerp(penumbra, 1.65, THREE.MathUtils.smoothstep(texel, 0.02, 0.24));
      lightTurn.lookAt(SUN_DIR, ORIGIN, UP);
      snapped.copy(target).applyMatrix4(lightBack.copy(lightTurn).transpose());
      snapped.x = Math.round(snapped.x / texel) * texel;
      snapped.y = Math.round(snapped.y / texel) * texel;
      snapped.applyMatrix4(lightTurn);
      sun.target.position.copy(snapped);
      sun.position.copy(snapped).addScaledVector(SUN_DIR, 900);
    },
  };
}

export function setupEffects(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(lensPass(camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), ...MOODS.day.bloom);
  composer.addPass(bloom);
  // Roll off bright highlights after bloom in linear light, leaving midtones unchanged.
  const output = new OutputPass();
  const dusk = output.material.uniforms.uDusk = { value: 0 };   // 1 at night
  output.material.fragmentShader = output.material.fragmentShader.replace(
    'uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform float uDusk;',
  ).replace(
    'gl_FragColor = texture2D( tDiffuse, vUv );',
    `gl_FragColor = texture2D( tDiffuse, vUv );
     // The eye loses green in the dark: unlit lawns, fields and trees sink to a deep blue-green, as in night photos from over Thủ Thiêm
     // (they glowed like day). Grass under a warm lamp, signs and anything bright keep their colour.
     {
       vec3 q = gl_FragColor.rgb;
       float lum = dot(q, vec3(0.21, 0.72, 0.07)), green = (q.g - max(q.r, q.b)) / max(q.g, 0.0001);
       float unlit = smoothstep(0.08, 0.42, green) * (1.0 - smoothstep(0.16, 0.5, lum)) * uDusk;
       gl_FragColor.rgb = mix(q, lum * vec3(0.30, 0.66, 0.46), unlit);
     }
     vec3 excess = max(gl_FragColor.rgb - 0.76, vec3(0.0));
     gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(0.76)) + excess / (1.0 + excess / 0.24);`,
  );
  composer.addPass(output);
  return {
    composer,
    setMood(name) {
      [bloom.strength, bloom.radius, bloom.threshold] = MOODS[name].bloom;
      dusk.value = name === 'night' ? 1 : 0;
    },
    resize(w, h, pixelRatio = Math.min(devicePixelRatio, 2)) {   // quality.js passes a lower one in Light and Auto
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
    },
  };
}
