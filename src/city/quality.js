// Graphics: Auto / Full / Light, chosen at the top of the ? panel and remembered in the browser.
// Full is the city as it always was. Light draws fewer pixels, refreshes the sun's shadows half as often on a map half the size,
// gives the river mirror half its resolution, hides the grass blades round the camera and takes small far things away sooner.
// Auto starts from the loading-screen device check (window.__device, index.html), then watches the frame rate: below 24 fps it
// turns Light on (Full quality is never lowered a little at a time), and inside Light it may lower the resolution further, like a
// big game's dynamic resolution; with plenty of room it steps back up and leaves Light.
// Every quality cut lives in Light only. Nothing about play changes: every place, vehicle and person stays.
const KEY = 'district1-graphics';
const LOW_FPS = 24, HIGH_FPS = 50, WINDOW = 2;   // seconds per frame-rate reading

export function setupQuality({ renderer, effects, scene, water, carpet }) {
  const dpr = devicePixelRatio || 1;
  const FULL_PR = Math.min(dpr, 2), LIGHT_PR = Math.max(0.8, Math.min(dpr * 0.5, 1)), MIN_PR = 0.65;   // Light: 80% on an ordinary 1x screen, 1x on a 2x one
  const sun = (() => { let s = null; scene.traverse((o) => { if (!s && o.isDirectionalLight && o.castShadow) s = o; }); return s; })();
  const mirror = water.mesh.getRenderTarget?.();
  const mirrorSize = mirror ? mirror.width : 1024;

  let time = 0, frames = 0, settle = 4, roomy = 0;   // settle: seconds to wait after a change (or at start) before judging
  // a browser that blocks storage (some private windows) throws here: then the choice just isn't remembered
  const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
  let choice = ['auto', 'full', 'light'].includes(saved) ? saved : 'auto';
  let light = false, pr = FULL_PR, fps = 0;
  const state = { shadowEvery: 2, smallLimit: 0.0025 };

  function setPR(r) {
    pr = Math.round(r * 100) / 100;
    renderer.setPixelRatio(Math.min(pr, 1.5));
    renderer.setSize(innerWidth, innerHeight);
    effects.resize(innerWidth, innerHeight, pr);
  }
  function setLight(on) {
    if (light === on) return;
    light = on;
    state.shadowEvery = on ? 4 : 2;
    state.smallLimit = on ? 0.004 : 0.0025;   // about 5.5 instead of 3.5 pixels across
    if (sun) {
      sun.shadow.mapSize.set(on ? 2048 : 4096, on ? 2048 : 4096);
      sun.shadow.map?.dispose(); sun.shadow.map = null;   // rebuilt at the new size on the next shadow pass
      renderer.shadowMap.needsUpdate = true;
    }
    if (mirror) mirror.setSize(on ? mirrorSize / 2 : mirrorSize, on ? mirrorSize / 2 : mirrorSize);
    if (carpet?.group) carpet.group.visible = !on;
  }

  // ---- the panel row and the notice ----
  const box = document.createElement('div');
  box.id = 'gfx';
  box.innerHTML = `<div class="row"><b>Graphics</b><span class="now"></span></div>
    <div class="seg" role="radiogroup" aria-label="Graphics"><button data-gfx="auto">Auto</button><button data-gfx="full">Full</button><button data-gfx="light">Light</button></div>
    <small></small>`;
  const now = box.querySelector('.now'), note = box.querySelector('small');
  const place = () => { const help = document.getElementById('city-help'); if (help && !help.contains(box)) help.prepend(box); };
  place();
  for (const b of box.querySelectorAll('[data-gfx]')) b.onclick = () => choose(b.dataset.gfx);
  const toast = document.createElement('div');
  toast.id = 'gfx-toast';
  toast.innerHTML = '<i></i>Light mode on for smoother play <u>· change it under ?</u>';
  document.body.append(toast);
  let toastTimer = 0, toldOnce = false;
  function tell() {   // once, and only once the loading screen has gone, so it is seen
    if (toldOnce) return;
    toldOnce = true;
    const go = () => {
      if (document.getElementById('loading')) { setTimeout(go, 500); return; }
      toast.classList.add('on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('on'), 6000);
    };
    go();
  }
  function show() {
    for (const b of box.querySelectorAll('[data-gfx]')) { b.classList.toggle('on', b.dataset.gfx === choice); b.setAttribute('aria-checked', b.dataset.gfx === choice); }
    note.innerHTML = choice === 'auto'
      ? (light ? 'Auto chose <b>Light</b> for this computer: softer image, fewer shadow updates and reflections, smoother movement.'
        : pr < FULL_PR - 0.01 ? `Auto is drawing at <b>${Math.round((pr / FULL_PR) * 100)}%</b> resolution to keep it smooth.` : 'Auto: full quality, it lowers itself if the frame rate drops.')
      : choice === 'full' ? 'Everything at full quality. Best with a graphics card.' : 'Softer image, fewer shadow updates and reflections. Smoothest on slower computers.';
    now.textContent = fps ? `Running at ${Math.round(fps)} fps` : '';
  }

  function choose(c) {
    choice = c;
    try { localStorage.setItem(KEY, c); } catch { /* not remembered, still applied */ }
    if (c === 'full') { setLight(false); setPR(FULL_PR); }
    else if (c === 'light') { setLight(true); setPR(LIGHT_PR); }
    else start();
    settle = 3; show();
  }
  // Auto's first guess, from the device check on the loading screen
  function start() {
    const d = window.__device || {};
    if (d.soft) { setLight(true); setPR(MIN_PR); tell(); }
    else if ((d.mem && d.mem < 4) || (d.cores && d.cores < 4)) { setLight(true); setPR(LIGHT_PR); tell(); }
    else { setLight(false); setPR(FULL_PR); }
  }
  if (choice === 'auto') start(); else choose(choice);

  // ---- the frame-rate watch ----
  let last = 0;
  function update() {   // the real clock, not the game's frame step (that is capped at 0.1 s, which would hide a slow machine)
    const t = performance.now() / 1000, dt = last ? Math.min(t - last, 1) : 0;
    last = t;
    if (document.hidden || !dt) return;
    if (document.getElementById('loading')) { settle = 5; return; }   // loading is slow on every computer: judge only once in the city
    if (settle > 0) { settle -= dt; return; }
    time += dt; frames++;
    if (time < WINDOW) return;
    fps = frames / time; time = 0; frames = 0;
    place(); show();
    if (choice !== 'auto') return;
    if (fps < LOW_FPS) {
      roomy = 0;
      // Every cut belongs to Light (docs/PERFORMANCE.md): outside Light, Auto keeps full quality and goes straight to Light.
      if (!light) { setLight(true); setPR(Math.min(pr, LIGHT_PR)); tell(); }
      else if (pr > MIN_PR + 0.01) setPR(Math.max(MIN_PR, pr - 0.15));   // dynamic resolution, inside Light only
      settle = 1.5; show();
    } else if (fps > HIGH_FPS && ++roomy >= 3) {                        // 6 s with room to spare: step back up
      roomy = 0;
      const top = light ? LIGHT_PR : FULL_PR;
      if (pr < top - 0.01) setPR(Math.min(top, pr + 0.1));
      else if (light && fps > 58) { setLight(false); }
      settle = 1.5; show();
    } else if (fps <= HIGH_FPS) roomy = 0;
  }
  show();
  return {
    update,
    get shadowEvery() { return state.shadowEvery; },
    get smallLimit() { return state.smallLimit; },
    get mode() { return choice; }, get light() { return light; }, get pixelRatio() { return pr; }, get fps() { return fps; },
    resize() { setPR(pr); },
  };
}
