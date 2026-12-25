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
    low: rgb(1.0, 0.40, 0.12), mid: rgb(0.34, 0.185, 0.41), top: rgb(0.045, 0.10, 0.36),
    shade: rgb(0.44, 0.17, 0.30), cloud: rgb(1.0, 0.50, 0.27), glow: rgb(1.17, 0.50, 0.155),
  },
  night: {
    from: [-0.3, 0.7, 0.55], sun: 0xb4ceff, power: 0.95, dome: 0x6a7fc0, ground: 0x7a5c44, fill: 1.12, env: 0.66,   // deeper than before (1.62 / 0.88 lit every pavement an even grey), so the lamps show
    haze: rgb(0.034, 0.042, 0.1), tint: rgb(0.3, 0.38, 0.58), night: 1, bloom: [0.46, 0.55, 0.84],
    low: rgb(0.066, 0.078, 0.18), mid: rgb(0.011, 0.022, 0.08), top: rgb(0.0025, 0.006, 0.03),
    shade: rgb(0.018, 0.024, 0.07), cloud: rgb(0.05, 0.052, 0.11), glow: rgb(0.10, 0.13, 0.22),
  },
};

// The light the city is in right now. A change of light moves every value here a little each frame, from what it is to the new mood, so nothing
// jumps: day sinks into evening, lamps and windows come on one by one, the moon comes up after the sun has gone.
const COLOURS = ['haze', 'tint', 'low', 'mid', 'top', 'shade', 'cloud', 'glow'];
const SOFT = { day: 3.3, sunset: 4.3, night: 4.7 };   // how soft the shadow edge is
const moodOf = (name) => {
  const m = MOODS[name], c = { power: m.power, fill: m.fill, env: m.env, night: m.night, bloom: [...m.bloom], soft: SOFT[name], gold: name === 'day' ? 1 : 0 };
  for (const k of COLOURS) c[k] = m[k].clone();
  for (const k of ['sun', 'dome', 'ground']) c[k] = new THREE.Color(m[k]);
  c.from = new THREE.Vector3(...m.from).normalize(); c.sky = new THREE.Vector3(...(m.sky ?? m.from)).normalize();
  return c;
};
const copyMood = (m) => { const c = { ...m, bloom: [...m.bloom] }; for (const k of [...COLOURS, 'sun', 'dome', 'ground', 'from', 'sky']) c[k] = m[k].clone(); return c; };
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b), low = new THREE.Vector3();
// the colour of dusk, passed through half way between day and night, so the sky goes blue hour instead of grey
const DUSK = { low: rgb(0.62, 0.30, 0.24), mid: rgb(0.13, 0.12, 0.34), top: rgb(0.014, 0.034, 0.17), haze: rgb(0.24, 0.17, 0.27) };
function mixMood(a, b, k, out) {
  const { lerp } = THREE.MathUtils, far = Math.abs(a.night - b.night) > 0.75, dusk = far ? 0.75 * Math.sin(Math.PI * k) ** 2 : 0;
  for (const c of COLOURS) out[c].lerpColors(a[c], b[c], k);
  for (const c in DUSK) out[c].lerp(DUSK[c], dusk);
  for (const c of ['sun', 'dome', 'ground']) out[c].lerpColors(a[c], b[c], k);
  for (const c of ['power', 'fill', 'env', 'night', 'soft', 'gold']) out[c] = lerp(a[c], b[c], k);
  out.bloom = a.bloom.map((v, i) => lerp(v, b.bloom[i], k));
  if (Math.abs(a.night - b.night) < 0.5) {              // day and evening share one sun: it travels
    out.from.lerpVectors(a.from, b.from, k).normalize();
    out.sky.lerpVectors(a.sky, b.sky, k).normalize();
  } else {                                              // sun and moon: one goes down and fades out, then the other comes up
    const first = k < 0.5, m = first ? a : b, away = first ? smooth(0, 0.5, k) : 1 - smooth(0.5, 1, k);
    out.from.copy(m.from); out.sky.copy(m.sky); out.sun.copy(m.sun);
    out.power = m.power * (1 - away) ** 1.5; out.glow.copy(m.glow).multiplyScalar(1 - away);
    for (const v of [out.from, out.sky]) v.lerp(low.copy(v).setY(v === out.sky ? -0.12 : 0.16), away * (v === out.sky ? 1 : 0.7)).normalize();
  }
  return out;
}
const brightness = (m) => (m.low.r + m.low.g + m.low.b + 2 * (m.mid.r + m.mid.g + m.mid.b)) / 9;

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
      float eve = smoothstep(0.02, 0.3, uNight) * (1.0 - smoothstep(0.4, 0.9, uNight));   // at sunset the blue of the high sky comes lower, over gold and rose
      c = mix(c, uTop, smoothstep(0.42 - 0.2 * eve, 1.0 - 0.3 * eve, h));
      // stars, only after dark and above the haze
      vec3 star = floor(d * 340.0);
      float spark = step(0.9965, fract(sin(dot(star, vec3(12.99, 78.23, 37.71))) * 43758.5));
      c += vec3(0.7, 0.75, 0.9) * spark * smoothstep(0.7, 1.0, uNight) * smoothstep(0.08, 0.3, d.y);
      float n = cloud(d);
      float soft = smoothstep(0.0, 0.3, uNight);   // evening and night clouds have thin, melting edges; hard ones read as blotches
      float dark = smoothstep(0.6, 1.0, uNight);   // by night thin veils, not smudges
      float cover = smoothstep(0.0, mix(0.07, 0.24, soft) + 0.16 * dark, n) * mix(1.0, 0.86, soft) * (1.0 - 0.3 * dark) * smoothstep(-0.02, 0.04, d.y);
      float lit = clamp((n - cloud(d + vec3(-0.018, 0.04, 0.0))) * 3.2 + 0.45, 0.0, 1.0);
      vec3 cc = mix(uShade, uCloud, smoothstep(0.15, 0.85, lit));
      cc += vec3(0.055, 0.035, 0.03) * dark * exp(-h * 3.5);   // the city lights the clouds from below
      c = mix(c, cc, cover);
      // the glow of the city over the rooftops, warmest over District 1 (west)
      c += vec3(0.135, 0.07, 0.03) * dark * exp(-h * 11.0) * (0.45 + 0.55 * smoothstep(-0.3, 0.9, -d.x));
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
  // light. While the light is changing they are taken one side per frame, in the light that is coming, so no frame has to wait for all of
  // them; until its new picture is in, the glass dims or brightens the old one along with the sky. The river stands in as a plain sheet,
  // because its own shader needs the main camera.
  let probes = null;
  const makers = new Map();   // one reflection maker per picture size, so every picture can be renewed in place (same texture, no shader rebuild)
  const soften = (cube, size, into) => { if (!makers.has(size)) makers.set(size, new THREE.PMREMGenerator(renderer)); return makers.get(size).fromCubemap(cube, into); };
  const ball = new THREE.Sphere();
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial());
  sheet.position.y = -2.5;
  function takeSide(p, side, m) {   // one of the six views from p, lit by mood m
    if (!p.eye) {
      p.eye = new THREE.CubeCamera(2, 6000, new THREE.WebGLCubeRenderTarget(p.size ?? 512, { type: THREE.HalfFloatType }));
      p.eye.position.copy(p.at); p.eye.coordinateSystem = renderer.coordinateSystem; p.eye.updateCoordinateSystem(); p.eye.updateMatrixWorld(true);
    }
    if (side === 0 || !p.off) {
      p.off = p.hide.filter((o) => o.visible);
      scene.traverse((o) => {
        if (!o.visible) return;
        if (o.isReflector || o.name === 'fireworks' || o.userData.traffic || o.userData.noStill) { p.off.push(o); return; }   // passing traffic (and parked bikes and cars) does not belong in a still picture, and one glint off it too bright for the format blackens the whole glass   // a burst caught in this still picture stayed on the towers as a white flare all night
        const g = o.isMesh && o.geometry; if (!g?.attributes?.position || o.userData.noShrink || o === sky) return;
        if (o.isSkinnedMesh) { p.off.push(o); return; }
        // too small to be seen in a reflection: leaving these out makes the picture many times quicker to take
        if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); ball.copy(o.boundingSphere); } else { if (!g.boundingSphere) g.computeBoundingSphere(); ball.copy(g.boundingSphere); }
        ball.applyMatrix4(o.matrixWorld);
        if (ball.radius > 0.05 && ball.radius / Math.max(1, ball.center.distanceTo(p.at)) < 0.02) p.off.push(o);
      });
    }
    const off = p.off.filter((o) => o.visible), home = sky.position.clone(), was = live, k = scene.environmentIntensity;
    sheet.material.color.setRGB(0.17, 0.33, 0.42).multiply(m.tint).multiplyScalar(1 - 0.8 * m.night);
    if (m !== was) { wear(m); scene.environmentIntensity = m.env * THREE.MathUtils.clamp(brightness(m) / brightness(was), 0.03, 4); }
    for (const o of off) o.visible = false;
    sky.position.copy(p.at); scene.add(sheet);
    const { texture } = p.eye.renderTarget, mips = texture.mipmapsAutoUpdate, back = renderer.getRenderTarget();
    texture.mipmapsAutoUpdate = side === 5 && mips;
    renderer.setRenderTarget(p.eye.renderTarget, side); renderer.render(scene, p.eye.children[side]); renderer.setRenderTarget(back);
    texture.mipmapsAutoUpdate = mips;
    scene.remove(sheet); sky.position.copy(home);
    for (const o of off) o.visible = true;
    if (m !== was) { wear(was); scene.environmentIntensity = k; }
    if (side < 5) return;
    const fresh = !p.env;
    p.env = soften(texture, p.size ?? 512, p.env ?? undefined);
    p.eye.renderTarget.dispose(); p.eye = p.off = null; p.bright = brightness(m);
    if (fresh) for (const [g] of p.glass) { g.envMap = p.env.texture; g.needsUpdate = true; }
  }
  const shine = () => { for (const p of probes) { const s = live.env * THREE.MathUtils.clamp(brightness(live) / p.bright, 0.04, 2.2); for (const [m, k] of p.glass) m.envMapIntensity = k * s; } };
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

  let live = moodOf('day'), change = null, skyEye = null;
  // put a mood's colours on everything that is lit by them
  function wear(m) {
    SUN_DIR.copy(m.from); SKY_SUN.copy(m.sky);
    sun.color.copy(m.sun); sun.intensity = m.power;
    dome.color.copy(m.dome); dome.groundColor.copy(m.ground); dome.intensity = m.fill;
    scene.fog.color.copy(m.haze);
    MOOD.uTint.value.copy(m.tint); MOOD.uHaze.value.copy(m.haze); MOOD.uNight.value = m.night;
    for (const k of ['Low', 'Mid', 'Top', 'Shade', 'Cloud', 'Glow']) skyMaterial.uniforms[`u${k}`].value.copy(m[k.toLowerCase()]);
    for (const [material, strength, base = 0] of NIGHT_GLOW) material.emissiveIntensity = base + strength * m.night;
  }
  // the soft light and reflections that come from the sky, renewed in place
  function wearSky() {
    skyEye ??= new THREE.CubeCamera(0.1, 100.5, new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }));
    skyEye.update(renderer, envScene);
    env = soften(skyEye.renderTarget.texture, 256, env ?? undefined);
    scene.environment = env.texture;
    scene.environmentIntensity = live.env;
  }
  // at once: at load and for the checks
  function setMood(name) {
    live = moodOf(name); change = null;
    wear(live); wearSky();
    if (probes) { for (const p of probes) for (let i = 0; i < 6; i++) takeSide(p, i, live); shine(); return; }
    // three uses scene.environmentIntensity, not envMapIntensity, for materials without their own
    // envMap, so the mirror glass carries its own map and strength
    mirrorEnv?.dispose();
    mirrorEnv = pmrem.fromScene(mirrorScene);
    for (const [m, k] of MIRRORS) { m.envMap = mirrorEnv.texture; m.envMapIntensity = k * live.env; m.needsUpdate = true; }
  }
  // little by little, over some seconds; picking another light on the way starts from the light of that moment
  function fadeTo(name, seconds) {
    if (!probes) { setMood(name); return; }
    for (const p of probes) { p.eye?.renderTarget.dispose(); p.eye = p.off = null; }
    change = { from: copyMood(live), to: moodOf(name), seconds, at: 0, frame: 0, jobs: probes.flatMap((p) => [0, 1, 2, 3, 4, 5].map((side) => [p, side])) };
  }
  function step(dt) {
    if (!change) return;
    const c = change; c.at = Math.min(1, c.at + dt / c.seconds); c.frame++;
    const k = c.at * c.at * (3 - 2 * c.at);
    mixMood(c.from, c.to, k, live); wear(live);
    if (c.frame % 3 === 0 || c.at === 1) wearSky(); else scene.environmentIntensity = live.env;
    if (c.at > 0.25 && c.jobs.length && (c.frame % 2 || c.at === 1)) takeSide(...c.jobs.shift(), c.to);
    shine();
    if (c.at === 1 && !c.jobs.length) change = null;
  }
  setMood('day');
  const lightTurn = new THREE.Matrix4(), lightBack = new THREE.Matrix4(), snapped = new THREE.Vector3();
  const ORIGIN = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const gold = { sun: new THREE.Color(0xffc978), dome: new THREE.Color(0xe8e2c8), haze: new THREE.Color(0xd8d2a8) };

  return {
    setMood, fadeTo, step,
    get live() { return live; }, get changing() { return !!change; },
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
      for (const p of probes) for (let i = 0; i < 6; i++) takeSide(p, i, live);
      shine();
    },
    update(t, camera, target, golden = 0) {
      golden *= live.gold; // the garden's own glow is a daytime thing
      sun.color.copy(live.sun).lerp(gold.sun, golden);
      sun.intensity = live.power + golden * 0.8;
      dome.color.copy(live.dome).lerp(gold.dome, golden);
      scene.fog.color.copy(live.haze).lerp(gold.haze, golden);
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
      sun.shadow.radius = THREE.MathUtils.lerp(live.soft, 1.65, THREE.MathUtils.smoothstep(texel, 0.02, 0.24));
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
    wear(live) {   // the glow and the night colours follow the light of the moment (sky.live)
      [bloom.strength, bloom.radius, bloom.threshold] = live.bloom;
      dusk.value = smooth(0.35, 1, live.night);
    },
    resize(w, h, pixelRatio = Math.min(devicePixelRatio, 2)) {   // quality.js passes a lower one in Light and Auto
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
    },
  };
}
