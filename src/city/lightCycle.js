// Auto light: day, evening and night follow each other by themselves, two minutes each. The round A button beside the moon shows the time left and
// turns it off; the choice is remembered. Choosing a light by hand starts the two minutes again.
// Rebuilt from the published site on 2026-12-24 after the original file was lost.


const SECONDS = 120;
const KEY = 'saigon-light-cycle';
export function lightCycle({ next: e, still: t = false }) {
  let n = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })(), r = !t && n !== 'off', i = SECONDS, a = performance.now(), o = document.createElement('button');
  o.id = 'light-auto';
  o.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke-linecap="round"><circle class="trk" cx="11" cy="11" r="9"/><circle class="val" cx="11" cy="11" r="9" pathLength="100" transform="rotate(-90 11 11)"/><path d="M8.6 14 11 7.6 13.4 14M9.5 11.9h3" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  document.getElementById('light').append(o);
  let s = o.querySelector('.val'), c = () => {
    o.classList.toggle('on', r);
    o.setAttribute('aria-pressed', String(r));
    o.setAttribute('aria-label', 'Change the light by itself');
    o.title = r ? 'Auto light is on: the next one comes every 2 minutes. Click to stay in this light' : 'Auto light is off. Click to move through day, evening and night, 2 minutes each';
    s.style.strokeDasharray = `${r ? (1 - i / SECONDS) * 100 : 0} 200`;
  }, l = () => {
    i = SECONDS;
    a = performance.now();
    c();
  };
  o.onclick = () => {
    r = !r;
    try {
      localStorage.setItem(KEY, r ? 'on' : 'off');
    } catch {}
    l();
  };
  setInterval(() => {
    let t = performance.now(), n = (t - a) / 1e3;
    a = t;
    !r || document.hidden || document.getElementById('loading') || document.body.classList.contains('picking') || (i -= Math.min(n, 2), i <= 0 && (i = SECONDS, e()), c());
  }, 1e3);
  c();
  return {
    restart: l,
    stop() {
      r = false;
      c();
    },
    get on() {
      return r;
    },
    get left() {
      return i;
    },
    set left(e) {
      i = e;
    }
  };
}
