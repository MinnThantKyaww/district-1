import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createProjection, parseOSM, coordsOf, centroid } from './geo.js';
import { buildBuildings } from './buildings.js';
import { buildWorld } from './world.js';
import { Traffic } from './traffic.js';

const $ = (id) => document.getElementById(id);
const status = (t) => { $('loading-status').textContent = t; };
const nextFrame = () => new Promise((r) => setTimeout(r, 20));

const LANDMARKS = [
  { name: 'Bến Thành Market', sub: 'Chợ Bến Thành · 1914', id: 39514795 },
  { name: 'Notre-Dame Cathedral', sub: 'Nhà thờ Đức Bà · 1880', id: 801950766 },
  { name: 'Central Post Office', sub: 'Bưu điện Thành phố · 1891', id: 39514793 },
  { name: 'Saigon Opera House', sub: 'Nhà hát Thành phố · 1900', id: 801710792 },
  { name: 'City Hall', sub: 'UBND Thành phố · 1908', id: 341504305 },
  { name: 'Independence Palace', sub: 'Dinh Độc Lập · 1966', id: 39598493 },
  { name: 'Bitexco Financial Tower', sub: '262 m · 2010', id: 804073951 },
  { name: 'Nguyễn Huệ Walking Street', sub: 'Phố đi bộ', id: 341504312 },
  { name: 'Bùi Viện Street', sub: 'Phố Tây backpacker street', id: 192680124 },
  { name: 'Bạch Đằng Wharf', sub: 'Bến Bạch Đằng · Saigon River', id: 472074784 },
  { name: 'Tao Đàn Park', sub: 'Công viên Tao Đàn', id: 500888743 },
  { name: 'Saigon Zoo & Botanical Garden', sub: 'Thảo Cầm Viên · 1864', id: 32735038 },
];

async function init() {
  // ---------- Renderer & scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.6;
  $('app').appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.domElement.className = 'labels';
  $('app').appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.3, 20000);

  // ---------- Data ----------
  status('Downloading map of District 1…');
  const json = await (await fetch(`${import.meta.env.BASE_URL}data/d1.json`)).json();
  status('Parsing OpenStreetMap data…');
  await nextFrame();
  const proj = createProjection(json.bbox);
  const data = parseOSM(json, proj);

  status('Raising buildings…');
  await nextFrame();
  const buildings = buildBuildings(data);
  scene.add(buildings.group);

  status('Paving streets, planting trees…');
  await nextFrame();
  const world = buildWorld(data, buildings.grid, proj.size);
  scene.add(world.group);

  status('Starting the motorbikes…');
  await nextFrame();
  const traffic = new Traffic(world.drivable, 4000);
  scene.add(traffic.group);

  // ---------- Sky, sun, environment ----------
  const sky = new Sky();
  sky.scale.setScalar(15000);
  const su = sky.material.uniforms;
  su.turbidity.value = 9;
  su.rayleigh.value = 2.2;
  su.mieCoefficient.value = 0.006;
  su.mieDirectionalG.value = 0.85;
  scene.add(sky);

  const stars = (() => {
    const g = new THREE.BufferGeometry();
    const p = [];
    for (let i = 0; i < 2500; i++) {
      const v = new THREE.Vector3().randomDirection();
      if (v.y < 0.05) v.y = Math.abs(v.y) + 0.05;
      v.multiplyScalar(9000);
      p.push(v.x, v.y, v.z);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const s = new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfd8ff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
    return s;
  })();
  scene.add(stars);

  const sun = new THREE.DirectionalLight('#fff3df', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -350;
  sc.right = sc.top = 350;
  sc.near = 10;
  sc.far = 3000;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#cfe0f0', '#7d7466', 1.1);
  scene.add(hemi);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(1000);
  envScene.add(envSky);
  let envRT = null;

  scene.fog = new THREE.Fog('#c8d2d6', 1400, 6500);

  // ---------- Post-processing ----------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.6, 0.5, 0.85);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------- Time of day ----------
  const state = { time: 17.4, playing: false, speed: 0.25, mode: 'fly' };
  const tmp = new THREE.Vector3();
  const sunDir = new THREE.Vector3(0, 1, 0);
  const dayFog = new THREE.Color('#cdd5d6');
  const duskFog = new THREE.Color('#d9a98a');
  const nightFog = new THREE.Color('#0d1424');
  let lastEnvTime = -99;

  function applyTime(t) {
    const elev = Math.sin((Math.PI * (t - 6)) / 12) * 72; // degrees
    const az = 90 + ((t - 6) / 12) * 180;
    const night = THREE.MathUtils.clamp((-elev + 3) / 10, 0, 1);
    const dusk = THREE.MathUtils.clamp(1 - Math.abs(elev - 4) / 14, 0, 1) * (1 - night);
    const phi = THREE.MathUtils.degToRad(90 - Math.max(elev, -10));
    const theta = Math.PI - THREE.MathUtils.degToRad(az);
    tmp.setFromSphericalCoords(1, phi, theta);
    su.sunPosition.value.copy(tmp);
    envSky.material.uniforms.sunPosition.value.copy(tmp);
    for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) envSky.material.uniforms[k].value = su[k].value;

    // Sun by day, moon by night
    if (elev > -2) {
      sunDir.copy(tmp);
      sun.color.set('#fff1dc').lerp(new THREE.Color('#ffb070'), dusk);
      sun.intensity = 3.2 * THREE.MathUtils.clamp(elev / 8, 0, 1);
    } else {
      tmp.setFromSphericalCoords(1, THREE.MathUtils.degToRad(40), theta + Math.PI);
      sunDir.copy(tmp);
      sun.color.set('#9fb4ff');
      sun.intensity = 0.35;
    }
    hemi.intensity = THREE.MathUtils.lerp(0.75, 0.2, night);
    hemi.color.set('#cfe0f0').lerp(new THREE.Color('#3a4a78'), night);
    hemi.groundColor.set('#7d7466').lerp(new THREE.Color('#1c1a22'), night);

    sky.visible = night < 0.98;
    sky.material.uniforms.rayleigh.value = 2.2;
    scene.background = night > 0.98 ? nightFog : null;
    stars.material.opacity = night;
    scene.fog.color.copy(dayFog).lerp(duskFog, dusk * 0.6).lerp(nightFog, night);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(0.42, 0.8, night);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.55, 0.1, night);

    buildings.materials.lowMat.emissiveIntensity = night * 1.4 + dusk * 0.15;
    buildings.materials.towerMat.emissiveIntensity = night * 1.2 + dusk * 0.2;
    buildings.materials.bxMat.emissiveIntensity = night * 1.2 + dusk * 0.2;
    world.materials.lineMat.emissiveIntensity = night * 0.08;
    world.materials.roadMat.emissiveIntensity = night * 0.5;
    world.materials.waterMat.color.set('#4f6f6a').lerp(new THREE.Color('#0d1a26'), night);
    bloom.strength = THREE.MathUtils.lerp(0.0, 0.85, night);
    bloom.threshold = THREE.MathUtils.lerp(3, 0.6, night);
    bloom.enabled = night > 0.05;
    buildings.signs.setNight(night + dusk * 0.4);
    traffic.setNight(night + dusk * 0.5);

    if (Math.abs(t - lastEnvTime) > 0.3) {
      lastEnvTime = t;
      if (envRT) envRT.dispose();
      envRT = pmrem.fromScene(envScene);
      scene.environment = envRT.texture;
    }
    const h = Math.floor(t), m = Math.floor((t - h) * 60);
    $('clock').textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    $('time').value = t;
    $('sky-label').textContent = night > 0.6 ? 'Night' : dusk > 0.35 ? (t < 12 ? 'Sunrise' : 'Golden hour') : 'Day';
  }

  // ---------- Controls ----------
  const controls = new MapControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = THREE.MathUtils.degToRad(86);
  controls.minDistance = 15;
  controls.maxDistance = 4500;
  controls.screenSpacePanning = false;
  controls.zoomToCursor = true;

  const walk = new PointerLockControls(camera, document.body);
  const keys = {};
  addEventListener('keydown', (e) => { keys[e.code] = true; onKey(e); });
  addEventListener('keyup', (e) => { keys[e.code] = false; });

  // Landmark positions
  const lmPos = LANDMARKS.map((l) => {
    const w = data.ways.get(l.id);
    if (!w) return null;
    const pts = coordsOf(w.nodes, data.nodes);
    const closed = w.nodes[0] === w.nodes[w.nodes.length - 1];
    const [x, z] = closed ? centroid(pts.slice(0, -1)) : pts[Math.floor(pts.length / 2)];
    const b = buildings.named.find((n) => n.el.id === l.id);
    return { ...l, x, z, h: b ? b.h : 0 };
  }).filter(Boolean);

  // Labels
  const labels = [];
  for (const l of lmPos) {
    const div = document.createElement('div');
    div.className = 'label';
    div.innerHTML = `<b>${l.name}</b><span>${l.sub}</span>`;
    div.addEventListener('click', () => flyTo(l));
    const obj = new CSS2DObject(div);
    obj.position.set(l.x, (l.id === 801950766 ? 58 : l.h) + 10, l.z);
    scene.add(obj);
    labels.push(obj);
  }

  // Landmark list
  const list = $('landmarks');
  for (const l of lmPos) {
    const b = document.createElement('button');
    b.innerHTML = `<b>${l.name}</b><span>${l.sub}</span>`;
    b.onclick = () => flyTo(l);
    list.appendChild(b);
  }

  // Camera animation
  let anim = null;
  function flyTo(l) {
    setMode('fly');
    const dist = Math.max(170, l.h * 1.5);
    const target = new THREE.Vector3(l.x, Math.min(l.h * 0.45, 80), l.z);
    const dir = camera.position.clone().sub(controls.target).setY(0).normalize();
    if (dir.lengthSq() < 0.1) dir.set(0, 0, 1);
    const pos = target.clone().add(dir.multiplyScalar(dist * Math.cos(0.6))).setY(target.y + dist * Math.sin(0.6));
    anim = { t: 0, dur: 2.2, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target };
    showInfo(l.name, l.sub);
  }

  // Modes
  let rideIndex = 0;
  let rideView = 'chase';
  function setMode(m) {
    state.mode = m;
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
    controls.enabled = m === 'fly';
    $('hint').innerHTML = {
      fly: 'Drag to pan · Right-drag to rotate · Scroll to zoom · Click a building for info',
      walk: 'Click the view to look around · <kbd>W A S D</kbd> move · <kbd>Shift</kbd> run · <kbd>Esc</kbd> release mouse',
      ride: '<kbd>N</kbd> next bike · <kbd>V</kbd> rider / chase view · Pick “Fly” to leave',
    }[m];
    if (m === 'walk') {
      // drop the walker at the current focus point, on a free spot
      const p = controls.target.clone();
      let found = false;
      for (let r = 0; r < 200 && !found; r += 4) {
        for (let a = 0; a < 6.28 && !found; a += 0.5) {
          const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
          if (!buildings.grid.query(x, z)) { p.set(x, 0, z); found = true; }
        }
      }
      camera.position.set(p.x, 1.7, p.z);
      camera.rotation.set(0, camera.rotation.y, 0, 'YXZ');
      camera.lookAt(p.x - 10, 1.7, p.z - 10);
      walk.lock();
    } else if (walk.isLocked) walk.unlock();
    if (m === 'ride') {
      // nearest bike to the current focus
      let best = 0, bd = Infinity;
      for (let i = 0; i < traffic.active; i++) {
        const d = traffic.bikes[i].pos.distanceToSquared(controls.target);
        if (d < bd) { bd = d; best = i; }
      }
      rideIndex = best;
      camera.position.copy(traffic.bikes[best].pos).add(new THREE.Vector3(0, 4, 0));
    }
    if (m === 'fly' && state.prevMode && state.prevMode !== 'fly') {
      const look = new THREE.Vector3();
      camera.getWorldDirection(look);
      controls.target.copy(camera.position).add(look.setY(0).normalize().multiplyScalar(60)).setY(0);
      camera.position.add(new THREE.Vector3(0, 90, 0)).sub(look.multiplyScalar(1.2));
    }
    state.prevMode = m;
  }
  document.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));
  renderer.domElement.addEventListener('click', () => { if (state.mode === 'walk' && !walk.isLocked) walk.lock(); });

  function onKey(e) {
    if (state.mode === 'ride' && e.code === 'KeyN') rideIndex = Math.floor(Math.random() * traffic.active);
    if (state.mode === 'ride' && e.code === 'KeyV') rideView = rideView === 'chase' ? 'rider' : 'chase';
    if (e.code === 'KeyT' && e.target.tagName !== 'INPUT') { state.playing = !state.playing; $('play').classList.toggle('active', state.playing); }
  }

  // Building info on click
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downAt = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (state.mode !== 'fly' || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(buildings.group.children, false)[0];
    if (!hit) return hideInfo();
    const n = hit.face.normal.clone();
    const p = hit.point.clone().addScaledVector(n.setY(0), -0.6);
    const it = buildings.grid.query(p.x, p.z);
    if (!it) return hideInfo();
    const t = it.payload.el.tags;
    const name = t['name:en'] || t.name || prettyType(t.building);
    const bits = [];
    if (t.name && t['name:en'] && t.name !== t['name:en']) bits.push(t.name);
    bits.push(`${Math.round(it.payload.h)} m tall${t['building:levels'] ? ` · ${t['building:levels']} floors` : ''}`);
    if (t['addr:street']) bits.push(`${t['addr:housenumber'] ? t['addr:housenumber'] + ' ' : ''}${t['addr:street']}`);
    showInfo(name, bits.join('<br>'));
  });
  function prettyType(b) {
    return { yes: 'Building', house: 'House', apartments: 'Apartments', commercial: 'Commercial building', retail: 'Shops', office: 'Office building', hotel: 'Hotel', school: 'School', church: 'Church', civic: 'Civic building' }[b] || 'Building';
  }
  function showInfo(title, body) {
    $('info').innerHTML = `<b>${title}</b><span>${body}</span>`;
    $('info').classList.add('show');
  }
  function hideInfo() { $('info').classList.remove('show'); }

  // UI wiring
  $('time').addEventListener('input', (e) => { state.time = +e.target.value; applyTime(state.time); });
  $('play').onclick = () => { state.playing = !state.playing; $('play').classList.toggle('active', state.playing); };
  $('density').addEventListener('input', (e) => { traffic.active = +e.target.value; $('density-val').textContent = e.target.value; });
  $('labels-toggle').addEventListener('change', (e) => labels.forEach((l) => (l.visible = e.target.checked)));
  $('panel-toggle').onclick = () => $('panel').classList.toggle('collapsed');
  $('density').max = traffic.max;
  $('density').value = traffic.active;
  $('density-val').textContent = traffic.active;
  $('stats').textContent = `${data.ways.size.toLocaleString()} OSM ways · ${buildings.signs.count.toLocaleString()} shop signs · ${world.treeCount.toLocaleString()} trees · ${world.drivable.length.toLocaleString()} streets`;

  // Starting view: over Nguyễn Huệ towards the river and Bitexco
  const nh = lmPos.find((l) => l.id === 341504305) || { x: 0, z: 0 };
  const bx = lmPos.find((l) => l.id === 804073951) || { x: 300, z: 300 };
  controls.target.set((nh.x + bx.x) / 2, 0, (nh.z + bx.z) / 2);
  camera.position.set(nh.x - 420, 330, nh.z - 260);
  controls.update();
  applyTime(state.time);

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
    labelRenderer.setSize(innerWidth, innerHeight);
  });

  // ---------- Loop ----------
  const clock = new THREE.Clock();
  const vel = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const camGoal = new THREE.Vector3();
  const lookGoal = new THREE.Vector3();
  const lookCur = new THREE.Vector3();
  let fpsAcc = 0, fpsN = 0;

  if (import.meta.env.DEV) window.__dbg = { camera, controls, scene, renderer, composer, traffic, buildings, world, sun, bloom, state };
  $('loading').classList.add('done');

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) { $('fps').textContent = `${Math.round(fpsN / fpsAcc)} fps`; fpsAcc = 0; fpsN = 0; }

    if (state.playing) {
      state.time = (state.time + dt * state.speed) % 24;
      applyTime(state.time);
    }
    traffic.update(dt);

    if (anim) {
      anim.t += dt;
      const k = Math.min(anim.t / anim.dur, 1);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(anim.p0, anim.p1, e);
      controls.target.lerpVectors(anim.t0, anim.t1, e);
      if (k >= 1) anim = null;
    }

    if (state.mode === 'fly') controls.update();
    else if (state.mode === 'walk') {
      const speed = keys.ShiftLeft || keys.ShiftRight ? 9 : 3.2;
      camera.getWorldDirection(fwd).setY(0).normalize();
      right.crossVectors(fwd, camera.up);
      vel.set(0, 0, 0);
      if (keys.KeyW || keys.ArrowUp) vel.add(fwd);
      if (keys.KeyS || keys.ArrowDown) vel.sub(fwd);
      if (keys.KeyD || keys.ArrowRight) vel.add(right);
      if (keys.KeyA || keys.ArrowLeft) vel.sub(right);
      if (vel.lengthSq() > 0) {
        vel.normalize().multiplyScalar(speed * dt);
        const p = camera.position;
        // slide along walls: try each axis separately
        if (!buildings.grid.query(p.x + vel.x * 4, p.z)) p.x += vel.x;
        if (!buildings.grid.query(p.x, p.z + vel.z * 4)) p.z += vel.z;
        p.y = 1.7 + Math.sin(performance.now() / 160) * 0.03;
      }
      controls.target.set(camera.position.x, 0, camera.position.z);
    } else if (state.mode === 'ride') {
      const b = traffic.bikes[rideIndex];
      if (rideView === 'chase') {
        camGoal.copy(b.pos).addScaledVector(b.dir3, -6).add(new THREE.Vector3(0, 2.8, 0));
        lookGoal.copy(b.pos).addScaledVector(b.dir3, 10).add(new THREE.Vector3(0, 1.4, 0));
        camera.position.lerp(camGoal, Math.min(1, dt * 5));
      } else {
        camGoal.copy(b.pos).addScaledVector(b.dir3, 0.05).add(new THREE.Vector3(0, 1.72, 0));
        lookGoal.copy(b.pos).addScaledVector(b.dir3, 20).add(new THREE.Vector3(0, 1.5, 0));
        camera.position.copy(camGoal);
      }
      lookCur.lerp(lookGoal, Math.min(1, dt * 6));
      camera.lookAt(lookCur);
      controls.target.copy(b.pos);
    }

    // shadows follow the focus point
    const focus = controls.target;
    sun.target.position.set(focus.x, 0, focus.z);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 1500);
    sun.target.updateMatrixWorld();

    // fade labels by distance
    for (const l of labels) {
      const d = l.position.distanceTo(camera.position);
      l.element.style.opacity = d > 2600 ? 0 : d > 1600 ? (2600 - d) / 1000 : 1;
    }

    const [lat, lon] = proj.toLatLon(focus.x, focus.z);
    $('coords').textContent = `${lat.toFixed(5)}°N  ${lon.toFixed(5)}°E`;

    composer.render();
    labelRenderer.render(scene, camera);
  });
}

init().catch((e) => {
  console.error(e);
  status('Something went wrong: ' + e.message);
});
