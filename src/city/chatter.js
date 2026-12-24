// People talking: when you stand near two people who face each other, short chats pop up over their heads in Vietnamese with English below. Someone on
// the phone talks into it, and people greet you when you walk or ride past slowly. At most three talks at once.
// Rebuilt from the published site on 2026-12-24 after the original file was lost.
import * as THREE from 'three';


const TALKS = [
  [
    ['Ăn trưa chưa?', 'Had lunch yet?'],
    ['Chưa, đi ăn cơm tấm không?', 'Not yet. Broken rice?'],
    ['Đi! Quán cũ nha.', 'Yes! The usual place.'],
    ['Ok, để mình chở.', 'OK, I will drive.']
  ],
  [
    ['Trời hôm nay đẹp ghê!', 'What a lovely day!'],
    ['Ừ, gió sông mát quá.', 'Yes, the river breeze is so cool.'],
    ['Lát ra cầu chụp hình nha?', 'Photos at the bridge later?'],
    ['Chịu liền!', 'I am in!']
  ],
  [
    ['Cà phê sữa đá không?', 'Iced milk coffee?'],
    ['Có chứ, ít đường nha.', 'Of course, less sugar.'],
    ['Mình mời!', 'My treat!'],
    ['Dễ thương quá vậy.', 'You are too kind.']
  ],
  [['Kẹt xe quá trời!', 'So much traffic!'], ['Mình đi waterbus cho lẹ.', 'I took the waterbus, faster.'], ['Hay đó, mai mình thử.', 'Nice, I will try tomorrow.']],
  [
    ['Xe mới hả?', 'New bike?'],
    ['Ừ, mới mua hôm qua.', 'Yes, got it yesterday.'],
    ['Màu đẹp ghê!', 'Beautiful colour!'],
    ['Nhớ đội nón bảo hiểm nha.', 'Remember your helmet.']
  ],
  [
    ['Tối nay có pháo hoa đó.', 'There are fireworks tonight.'],
    ['Thiệt hả? Mấy giờ?', 'Really? What time?'],
    ['Ra bờ sông sớm giữ chỗ.', 'Go early for a good spot.'],
    ['Ok, gặp ở đây nha.', 'OK, meet you here.']
  ],
  [['Con mèo nhà bạn sao rồi?', 'How is your cat?'], ['Mập lên rồi!', 'Getting fat!'], ['Haha, giống chủ.', 'Haha, like its owner.']],
  [
    ['Cuối tuần đi đâu chơi?', 'Any weekend plans?'],
    ['Chắc đi Vũng Tàu.', 'Maybe Vũng Tàu.'],
    ['Cho mình đi với!', 'Take me with you!'],
    ['Đi luôn, càng đông càng vui.', 'Come, the more the merrier.']
  ],
  [['Bánh mì ở đây ngon lắm.', 'The bánh mì here is great.'], ['Mình ăn hai ổ rồi.', 'I had two already.'], ['Trời ơi!', 'Oh my!']],
  [
    ['Cầu Ba Son lên đèn đẹp quá.', 'The bridge lights are so pretty.'],
    ['Mỗi đêm một màu luôn.', 'A new colour every night.'],
    ['Chụp giùm mình tấm hình?', 'Take a photo of me?'],
    ['Cười lên nào!', 'Smile!']
  ]
];
const PHONE = [
  ['Alo? Em tới rồi nha!', 'Hello? I have arrived!'],
  ['Dạ, em đứng ngay cổng.', 'Yes, I am right at the gate.'],
  ['Dạ, hai phút nữa ạ.', 'Two more minutes.']
];
const GREETINGS = [
  ['Xin chào!', 'Hello!'],
  ['Chào bạn, đi chơi hả?', 'Hi, out for a walk?'],
  ['Chạy xe cẩn thận nha!', 'Ride safely!'],
  ['Xe đẹp quá!', 'Nice bike!'],
  ['Chào buổi tối vui vẻ!', 'Have a good one!']
];
// height of the speech bubble for each pose
const HEAD = { stand: 1.86, phone: 1.86, crossed: 1.86, sit: 1.5, call: 1.98 };
// m: closer than this, people start to talk
const NEAR = 15;
const MOST = 3;
function bubble() {
  let e = document.createElement('canvas');
  e.width = 640;
  e.height = 190;
  let t = new THREE.CanvasTexture(e);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  let n = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }));
  n.center.set(0.5, 0);
  n.visible = false;
  n.renderOrder = 6;
  n.userData.say = ([n, r]) => {
    let i = e.getContext('2d');
    i.clearRect(0, 0, 640, 190);
    i.textAlign = 'center';
    i.textBaseline = 'alphabetic';
    let a = 'system-ui, "Segoe UI", sans-serif', o = 46, s, c;
    do
      {
        i.font = `650 ${o}px ${a}`;
        s = i.measureText(n).width;
        i.font = `500 ${o * 0.65}px ${a}`;
        c = i.measureText(r).width;
        o -= 2;
      }
    while (Math.max(s, c) > 560);
    o += 2;
    let l = Math.max(s, c) + 60, u = 320 - l / 2;
    i.beginPath();
    i.moveTo(u + 34, 8);
    i.arcTo(u + l, 8, u + l, 146, 34);
    i.arcTo(u + l, 146, u, 146, 34);
    i.lineTo(344, 146);
    i.quadraticCurveTo(328, 156, 320, 184);
    i.quadraticCurveTo(312, 156, 296, 146);
    i.arcTo(u, 146, u, 8, 34);
    i.arcTo(u, 8, u + l, 8, 34);
    i.closePath();
    i.fillStyle = 'rgba(16,22,38,.88)';
    i.fill();
    i.lineWidth = 3;
    i.strokeStyle = 'rgba(255,190,130,.55)';
    i.stroke();
    i.fillStyle = '#f6efe2';
    i.font = `650 ${o}px ${a}`;
    i.fillText(n, 320, 74);
    i.fillStyle = '#ffb27c';
    i.font = `500 ${o * 0.65}px ${a}`;
    i.fillText(r, 320, 120);
    t.needsUpdate = true;
  };
  return n;
}
export function chatter({ scene: e, crowd: t, camera: n, player: r }) {
  let i = new THREE.Group();
  i.name = 'chatter';
  i.userData.noMirror = true;
  e.add(i);
  let a = Array.from({ length: 4 }, bubble);
  i.add(...a);
  let o = t.people.filter((e) => HEAD[e.look.pose ?? 'stand']).map((e) => ({ p: e, x: 0, y: 0, z: 0, fx: 0, fz: 0, rest: 0 })), s = [], c = 0, l = Math.floor(Math.random() * TALKS.length), u = (e) => {
    e.who.forEach((e) => { e.p.talk = 0; e.busy = false; });
    e.s.visible = false;
    a.push(e.s);
    s.splice(s.indexOf(e), 1);
  }, d = (e, t) => {
    e.s.userData.say(e.lines[e.n]);
    e.t = 0;
    e.len = 1.9 + e.lines[e.n][0].length * 0.055;
    e.who.forEach((t, n) => { t.p.talk = +(n === e.n % e.who.length); });
  }, f = (e, t, n, r) => {
    let i = a.pop();
    if (!i) return;
    let o = { who: e, lines: t, n: 0, s: i, pause: 0 };
    e.forEach((e) => { e.busy = true; e.rest = r + n; });
    s.push(o);
    d(o, r);
  }, p = (e, t) => {
    let n = e.p.place(t).matrix.elements;
    e.x = n[12];
    e.y = n[13];
    e.z = n[14];
    e.fx = n[8];
    e.fz = n[10];
  }, m = (e) => s.every((t) => t.who.every((t) => Math.hypot(t.x - e.x, t.z - e.z) > 2.6));
  function h(e) {
    let t = n.position, i = [];
    for (let n of o) { p(n, e); n.d = Math.hypot(n.x - t.x, n.y + 1.5 - t.y, n.z - t.z); if (n.d < NEAR && !n.busy && n.rest < e && n.p.frames) { i.push(n); } }
    i.sort((e, t) => e.d - t.d);
    let a = r.active ? r.where() : null;
    for (let t of i) {
      if (s.length >= MOST || t.busy || !m(t)) continue;
      if (t.p.look.pose === 'call') { f([t], PHONE, 14, e); continue; }
      let n = i.find((e) => {
        if (e === t || e.busy || e.p.look.pose === 'call' || Math.abs(e.y - t.y) > 0.4) return false;
        let n = e.x - t.x, r = e.z - t.z, i = Math.hypot(n, r), a = t.p.look.pose === 'sit' && e.p.look.pose === 'sit';
        return i > 0.4 && i < 1.9 && t.fx * n + t.fz * r > (a ? -0.1 : 0.35) * i && -(e.fx * n + e.fz * r) > (a ? -0.1 : 0.35) * i;
      });
      n ? f([t, n], TALKS[l = (l + 1) % TALKS.length], 26, e) : a && r.kmh < 14 && Math.hypot(a.x - t.x, a.z - t.z) < 3.4 && f([t], [GREETINGS[Math.floor(Math.random() * (r.riding ? 5 : 3))]], 45, e);
    }
  }
  return {
    get live() {
      return s.map((e) => ({ at: [e.who[0].x, e.who[0].y, e.who[0].z].map((e) => +e.toFixed(1)), n: e.n, line: e.lines[e.n][0] }));
    },
    update(e, t) {
      if ((c -= e) <= 0) { c = 0.6; h(t); }
      for (let r of [...s]) {
        let i = r.who[r.n % r.who.length];
        p(i, t);
        let a = n.position, o = Math.hypot(i.x - a.x, i.y + 1.5 - a.y, i.z - a.z);
        if (r.t += e, o > 19) { u(r); continue; }
        if (r.t > r.len + 0.35) {
          if (++r.n >= r.lines.length) { u(r); continue; }
          d(r, t);
          continue;
        }
        let s = THREE.MathUtils.smoothstep(r.t, 0, 0.18), c = 1 - THREE.MathUtils.smoothstep(r.t, r.len, r.len + 0.3), l = THREE.MathUtils.clamp(o * 0.2, 0.85, 2.1) * (0.8 + 0.2 * s);
        r.s.visible = !document.body.classList.contains('quiet');
        r.s.position.set(i.x, i.y + HEAD[i.p.look.pose ?? 'stand'] * (i.p.look.scale ?? 1), i.z);
        r.s.scale.set(l, l * 190 / 640, 1);
        r.s.material.opacity = s * c * (1 - THREE.MathUtils.smoothstep(o, NEAR, 18)) * THREE.MathUtils.smoothstep(o, 0.7, 1.4);
        if (r.t > r.len) { i.p.talk = c; }
      }
    }
  };
}
