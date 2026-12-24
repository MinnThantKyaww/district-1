// Character select for Game mode. A chip at the top right shows who you are (a portrait, the name and the C key);
// clicking it or pressing C opens a row of cards: a portrait of each character drawn from its own 3D model, its name,
// a tag and one line about it. 1-4 or ← → pick (the new one goes on at once, so you see it in the city), Enter or Esc
// close. Portraits are drawn once per character, off screen, when its model has loaded.
import * as THREE from 'three';
import { sfx } from './sound.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const INFO = {
  hiker: { tag: 'Backpacker', line: 'First trip to Saigon. Camera always out.', tint: '#f0a04b' },
  avatar: { tag: 'The maker', line: 'Built this riverside. Now he rides it.', tint: '#46c2b0' },
  cyborg: { tag: 'Chrome courier', line: 'Never late, never tired, never hungry.', tint: '#7d8cff' },
  santa: { tag: 'Off season', line: 'Still delivering, now with bánh mì.', tint: '#e8574f' },
};
const W = 300, H = 380, SS = 2;   // portrait size, drawn at twice the size and scaled down (smooth edges without MSAA)

export function buildCharSelect({ renderer, player }) {
  const C = player.characters;
  const pics = {};   // key -> data URL

  // ---- portraits: the model in its standing pose, three lights, a 3/4 view from the knees up, transparent behind ----
  const stage = new THREE.Scene();
  stage.add(new THREE.HemisphereLight(0xfff2de, 0x303848, 1.5));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2); keyLight.position.set(2.5, 3, 4);
  const rim = new THREE.DirectionalLight(0xcfe6ff, 2.4); rim.position.set(-3, 2.5, -3.5);
  stage.add(keyLight, rim);
  const cam = new THREE.PerspectiveCamera(26, W / H, 0.05, 50);
  const rt = new THREE.WebGLRenderTarget(W * SS, H * SS);
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const buf = new Uint8Array(W * SS * H * SS * 4);
  const big = document.createElement('canvas'); big.width = W * SS; big.height = H * SS;
  const small = document.createElement('canvas'); small.width = W; small.height = H;

  const portrait = (key, c) => {
    const fig = cloneSkinned(c.model);
    fig.visible = true;
    const mixer = new THREE.AnimationMixer(fig);
    const clip = (c.acts.stand ?? c.acts.walk)?.getClip();
    if (clip) { mixer.clipAction(clip).play(); mixer.update(0); }
    fig.position.set(0, 0, 0);
    fig.rotation.set(0, 0, 0);
    stage.add(fig);
    fig.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(fig, true), h = box.max.y - box.min.y || 1.7;
    const top = box.max.y + h * 0.04, bottom = box.min.y + h * 0.3, mid = (top + bottom) / 2;
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    const d = ((top - bottom) / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) + (box.max.z - box.min.z) / 2;
    cam.position.set(cx + Math.sin(0.42) * d, mid + h * 0.04, cz + Math.cos(0.42) * d);
    cam.lookAt(cx, mid, cz);
    const was = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(stage, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, W * SS, H * SS, buf);
    renderer.setRenderTarget(was);
    renderer.setClearColor(clear, alpha);
    stage.remove(fig);
    mixer.uncacheRoot(fig);
    // the pixels come bottom row first: flip them into the canvas, then scale down
    const img = new ImageData(W * SS, H * SS), row = W * SS * 4;
    for (let y = 0; y < H * SS; y++) img.data.set(buf.subarray((H * SS - 1 - y) * row, (H * SS - y) * row), y * row);
    big.getContext('2d').putImageData(img, 0, 0);
    const x = small.getContext('2d');
    x.clearRect(0, 0, W, H);
    x.imageSmoothingQuality = 'high';
    x.drawImage(big, 0, 0, W, H);
    pics[key] = small.toDataURL('image/png');
    for (const im of document.querySelectorAll(`[data-pic="${key}"]`)) { im.src = pics[key]; im.classList.add('ready'); }
  };
  const draw = (key) => { if (pics[key]) return; C.load(key).then((c) => { if (c && !pics[key]) try { portrait(key, c); } catch (e) { console.warn('portrait', key, e); } }); };

  // ---- the chip ----
  const chip = document.createElement('button');
  chip.id = 'charchip';
  chip.type = 'button';
  chip.tabIndex = -1;
  chip.className = 'glass';
  chip.title = 'Choose your character (C)';
  chip.innerHTML = '<span class="face"><img alt=""></span><span class="who"><small>Rider</small><b></b></span><kbd>C</kbd>';
  // ---- the cards ----
  const sheet = document.createElement('div');
  sheet.id = 'charsheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'Choose your character');
  sheet.innerHTML = '<header><small>Game mode</small><h2>Choose your rider</h2></header><div class="cards"></div>';
  const row = sheet.querySelector('.cards');
  C.list.forEach(({ key, name }, i) => {
    const info = INFO[key] ?? { tag: '', line: '', tint: '#e6f45c' };
    const card = document.createElement('button');
    card.type = 'button';
    card.tabIndex = -1;
    card.className = 'card';
    card.dataset.key = key;
    card.style.setProperty('--tint', info.tint);
    card.innerHTML = `<span class="num">${i + 1}</span><span class="pic"><img data-pic="${key}" alt=""><i class="wait"></i></span>`
      + `<span class="txt"><b>${name}</b><small>${info.tag}</small><em>${info.line}</em></span><span class="sel">Riding</span>`;
    card.onclick = () => { pick(key); close(true); };   // the rider's own sound is enough
    card.onmouseenter = () => { if (open && i !== at) sfx('card', i); focus(i); };
    row.appendChild(card);
  });
  const veil = document.createElement('div');
  veil.id = 'charveil';
  document.body.append(chip, veil, sheet);

  let open = false, at = 0;
  const cards = [...row.children];
  const sync = () => {
    const cur = C.current, name = C.list.find((c) => c.key === cur)?.name ?? '';
    chip.querySelector('b').textContent = name;
    const face = chip.querySelector('img');
    face.dataset.pic = cur;
    if (pics[cur]) { face.src = pics[cur]; face.classList.add('ready'); } else face.classList.remove('ready');
    chip.style.setProperty('--tint', INFO[cur]?.tint ?? '#e6f45c');
    for (const c of cards) c.classList.toggle('on', c.dataset.key === cur);
  };
  const focus = (i) => { at = (i + cards.length) % cards.length; cards.forEach((c, k) => c.classList.toggle('focus', k === at)); };
  const pick = (key) => { sfx(key); C.choose(key); sync(); };
  const show = () => {
    if (open) return;
    open = true;
    C.list.forEach(({ key }) => draw(key));
    focus(Math.max(0, C.list.findIndex((c) => c.key === C.current)));
    sheet.classList.add('open');
    sfx('cards');
    document.body.classList.add('picking');
  };
  const close = (quiet) => {
    if (!open) return;
    if (quiet !== true) sfx('cardsaway');
    open = false;
    sheet.classList.remove('open');
    document.body.classList.remove('picking');
  };
  chip.onclick = () => { (open ? close : show)(); chip.blur(); };
  // keys: caught before the game sees them while the cards are open (so ← → do not swing the camera)
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !document.body.classList.contains('game-on')) return;
    if (!open) {
      if (e.code === 'KeyC' && !e.repeat) { show(); e.stopPropagation(); }
      return;
    }
    const n = /^Digit([1-9])$/.exec(e.code);
    if (n && +n[1] <= cards.length) { focus(+n[1] - 1); pick(cards[at].dataset.key); }
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { focus(at - 1); pick(cards[at].dataset.key); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { focus(at + 1); pick(cards[at].dataset.key); }
    else if (e.code === 'Enter' || e.code === 'Escape' || e.code === 'KeyC') close();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  // leaving Game mode closes the cards
  new MutationObserver(() => { if (!document.body.classList.contains('game-on')) close(true); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  sync();
  draw(C.current);
  C.load(C.current).then(sync);
  return { show, close, get open() { return open; }, pics };
}
