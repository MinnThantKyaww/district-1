// Graphics: two modes, Full and Light, on a switch of their own in the top-right corner (beside ? and the eye), remembered
// in the browser. Until one is picked, the first visit guesses from the loading-screen device check (window.__device,
// index.html): Light on a computer without a graphics card or with little memory, otherwise Full. Nothing changes by itself
// after that (the owner's ask, 2026-12-20: only two modes, the switch outside the ? panel).
// Full is the city as it always was. Light draws fewer pixels, refreshes the sun's shadows half as often on a map half the size,
// gives the river mirror half its resolution, hides the grass blades round the camera and takes small far things away sooner.
// Every quality cut lives in Light only. Nothing about play changes: every place, vehicle and person stays.
const KEY = 'district1-graphics';
const WINDOW = 2;   // seconds per frame-rate reading

export function setupQuality({ renderer, effects, scene, water, carpet }) {
  const dpr = devicePixelRatio || 1;
  const FULL_PR = Math.min(dpr, 2), LIGHT_PR = Math.max(0.8, Math.min(dpr * 0.5, 1));   // Light: 80% on an ordinary 1x screen, 1x on a 2x one
  const sun = (() => { let s = null; scene.traverse((o) => { if (!s && o.isDirectionalLight && o.castShadow) s = o; }); return s; })();
  const mirror = water.mesh.getRenderTarget?.();
  const mirrorSize = mirror ? mirror.width : 1024;

  let time = 0, frames = 0, settle = 4;   // settle: seconds to wait after a change (or at start) before judging
  // a browser that blocks storage (some private windows) throws here: then the choice just isn't remembered
  const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
  let choice = ['full', 'light'].includes(saved) ? saved : null;   // null: not picked yet (an old 'auto' counts as not picked)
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

  // ---- the switch (top right, beside ? and the eye) and the notice ----
  const box = document.createElement('div');
  box.id = 'gfx';
  box.className = 'glass';
  box.setAttribute('role', 'radiogroup');
  box.setAttribute('aria-label', 'Graphics');
  box.innerHTML = '<button data-gfx="full" role="radio" title="Full graphics: everything at full quality, best with a graphics card">Full</button>'
    + '<button data-gfx="light" role="radio" title="Light graphics: softer image, fewer shadow updates and reflections, smoother on slower computers">Light</button>';
  const place = () => { const tools = document.getElementById('corner-tools'); if (tools && !tools.contains(box)) tools.prepend(box); };
  place();
  for (const b of box.querySelectorAll('[data-gfx]')) b.onclick = () => choose(b.dataset.gfx, true);
  const toast = document.createElement('div');
  toast.id = 'gfx-toast';
  toast.innerHTML = '<i></i>Light graphics on for smoother play <u>· switch at the top right</u>';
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
    const mode = light ? 'light' : 'full';
    for (const b of box.querySelectorAll('[data-gfx]')) { b.classList.toggle('on', b.dataset.gfx === mode); b.setAttribute('aria-checked', b.dataset.gfx === mode); }
  }

  function choose(c, picked) {
    if (picked) { choice = c; try { localStorage.setItem(KEY, c); } catch { /* not remembered, still applied */ } }
    if (c === 'full') { setLight(false); setPR(FULL_PR); }
    else { setLight(true); setPR(LIGHT_PR); }
    settle = 3; show();
  }
  // not picked yet: a first guess from the device check on the loading screen
  if (choice) choose(choice);
  else {
    const d = window.__device || {};
    const weak = d.soft || (d.mem && d.mem < 4) || (d.cores && d.cores < 4);
    choose(weak ? 'light' : 'full');
    if (weak) tell();
  }

  // ---- the frame-rate reading (for tests and the profile script; it changes nothing) ----
  let last = 0;
  function update() {   // the real clock, not the game's frame step (that is capped at 0.1 s, which would hide a slow machine)
    const t = performance.now() / 1000, dt = last ? Math.min(t - last, 1) : 0;
    last = t;
    if (document.hidden || !dt) return;
    if (document.getElementById('loading')) { settle = 5; return; }
    if (settle > 0) { settle -= dt; return; }
    time += dt; frames++;
    if (time < WINDOW) return;
    fps = frames / time; time = 0; frames = 0;
    place();
  }
  show();
  return {
    update,
    get shadowEvery() { return state.shadowEvery; },
    get smallLimit() { return state.smallLimit; },
    get mode() { return light ? 'light' : 'full'; }, get light() { return light; }, get pixelRatio() { return pr; }, get fps() { return fps; },
    resize() { setPR(pr); },
  };
}
