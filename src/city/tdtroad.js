// Tôn Đức Thắng's crossings, made readable like a real Saigon street (QCVN 41:2019 road signs and markings):
//  - a white stop line across the approach lanes before each zebra (0.4 m wide, 1.5 m before the stripes)
//  - straight-ahead lane arrows in each approach lane, a few car lengths before the stop line
//  - yellow tactile warning pads (raised dots) on the footway where the zebra lands, where there is a footway
//  - the blue "pedestrian crossing" sign (I.423b: a white triangle with a walker on stripes) on a galvanised post,
//    facing the traffic that comes up to the crossing; the sign carries no text
// The three crossings already drawn: two red-backed ones beside Mê Linh square (circletowers.js, the road is one-way
// northbound there) and the plain one north of Ngô Văn Năm (nexus.js, two-way with a yellow centre line).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { instances, canvasTexture } from './kit.js';
import { wornPaint } from './roadwear.js';

const T = -0.07;   // slope of Tôn Đức Thắng beside the square (circletowers CROSSINGS)
const ML_ACROSS = [Math.cos(T), -Math.sin(T)], NORTH_ML = [-Math.sin(T), -Math.cos(T)];
const NVN_U = [11 / Math.hypot(11, 30), -30 / Math.hypot(11, 30)];   // along the road, pointing north
const NVN_ACROSS = [NVN_U[1], -NVN_U[0]];                             // + is west

// c: centre; across: unit across the road; half: half width between the kerbs; depth: half the zebra's length along the road;
// y: road surface; ways: approaches [{ d: direction of travel, from, to: across range of its lanes, lanes: lane centres,
// sign: across offset of the sign post or null }]; pads: [{ o: across offset of the pad, y }]
const CROSS = [
  // Ferry entrance and the approach to Hàm Nghi. Offsets measured across both carriageways.
  ...[[-333.9,787.2,.08,.22],[-352.5,1004.4,.09,.365]].map(([x,z,slope,paving]) => {
    const a=Math.atan(slope), c=Math.cos(a), s=Math.sin(a);
    return {c:[x,z],across:[c,s],depth:2,y:.306,
      ways:[
        {d:[-s,c],from:-13.5,to:-.3,lanes:[-11.2,-6.8,-2.3],signs:[-15.1]},
        {d:[s,-c],from:.3,to:13.5,lanes:[2.3,6.8,11.2],signs:[15.3]},
      ],pads:[{o:15.85,y:paving}]};
  }),
  {
    c: [-306, 493], across: ML_ACROSS, depth: 2.3, y: 0.318,
    ways: [{ d: NORTH_ML, from: -8.2, to: 8.2, lanes: [-3.8, 4.0], signs: [-9.9, 9.9], signAt: -3.5 }],   // clear of the kerbside tree
    pads: [{ o: -9.35, y: 0.24 }, { o: 9.35, y: 0.29 }],
  },
  {
    c: [-308.3, 525], across: ML_ACROSS, depth: 2.3, y: 0.318,
    ways: [{ d: NORTH_ML, from: -8.2, to: 8.2, lanes: [-3.8, 4.0], signs: [-9.9, 9.9], signAt: -3.5 }],   // clear of the kerbside tree
    pads: [{ o: -9.35, y: 0.24 }, { o: 9.35, y: 0.29 }],
  },
  {
    c: [-190.3, -21], across: NVN_ACROSS, depth: 1.6, y: 0.302,
    ways: [
      // the centre line runs 0.43 m east of the zebra's middle; lanes 3.1 m wide, edge lines 6.2 m out
      { d: NVN_U, from: -6.6, to: -0.75, lanes: [-1.98, -5.08], signs: [] },
      { d: [-NVN_U[0], -NVN_U[1]], from: -0.1, to: 5.75, lanes: [1.12, 4.22], signs: [10.3] },
    ],
    pads: [],
  },
];

function arrowTexture() {
  return canvasTexture(64, 256, (g) => {
    g.fillStyle = '#ecebe4';
    g.beginPath();
    g.moveTo(32, 4); g.lineTo(60, 96); g.lineTo(41, 96); g.lineTo(41, 252); g.lineTo(23, 252); g.lineTo(23, 96); g.lineTo(4, 96);
    g.closePath(); g.fill();
  }, { repeat: false });
}

// I.423b: blue square, white border, white triangle, a black walker striding over black stripes
function signTexture() {
  return canvasTexture(256, 256, (g, w) => {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.roundRect(0, 0, w, w, 22); g.fill();
    g.fillStyle = '#0a5fb0';
    g.beginPath(); g.roundRect(9, 9, w - 18, w - 18, 16); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(128, 28); g.lineTo(232, 214); g.lineTo(24, 214); g.closePath(); g.fill();
    g.fillStyle = '#111111';
    for (let k = 0; k < 5; k++) g.fillRect(66 + k * 26, 192, 16, 14);                    // the zebra
    g.strokeStyle = '#111111'; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.arc(128, 82, 11, 0, Math.PI * 2); g.fill();                         // head
    g.lineWidth = 12;
    g.beginPath(); g.moveTo(126, 98); g.lineTo(120, 140); g.stroke();                    // body
    g.lineWidth = 9;
    g.beginPath(); g.moveTo(120, 140); g.lineTo(140, 160); g.lineTo(146, 184); g.stroke();   // front leg
    g.beginPath(); g.moveTo(120, 140); g.lineTo(108, 162); g.lineTo(94, 182); g.stroke();    // back leg
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(125, 106); g.lineTo(142, 122); g.lineTo(150, 136); g.stroke();   // front arm
    g.beginPath(); g.moveTo(124, 106); g.lineTo(110, 124); g.lineTo(104, 138); g.stroke();   // back arm
  }, { repeat: false });
}

// yellow warning tiles, 0.3 m square, with rows of raised dots
function tactileTexture() {
  return canvasTexture(128, 128, (g, w) => {
    g.fillStyle = '#d9a91c'; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(90,60,0,0.55)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, w - 2);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const x = 11 + i * 21, y = 11 + j * 21;
      const grd = g.createRadialGradient(x - 2, y - 2, 1, x, y, 8);
      grd.addColorStop(0, '#ffe27a'); grd.addColorStop(0.7, '#e8b52a'); grd.addColorStop(1, '#9c7410');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
    }
  });
}

export function tdtCrossings() {
  const g = new THREE.Group();
  const stops = [], arrows = [], pads = [], posts = [], faces = [], backs = [];
  for (const k of CROSS) {
    const [cx, cz] = k.c, [ax, az] = k.across;
    const P = (o, along, d) => [cx + ax * o + d[0] * along, cz + az * o + d[1] * along];
    for (const w of k.ways) {
      const d = w.d, ry = Math.atan2(-d[0], -d[1]);
      // the stop line: across the approach, 1.5 m before the stripes (stripes end `depth` back from the centre)
      const back = -(k.depth + 1.5 + 0.2), mid = (w.from + w.to) / 2, [sx, sz] = P(mid, back, d);
      stops.push({ x: sx, y: k.y + 0.012, z: sz, ry, sx: w.to - w.from, sy: 0.02, sz: 0.4 });
      for (const o of w.lanes) {
        const [x, z] = P(o, back - 9, d);
        arrows.push({ x, y: k.y + 0.016, z, ry });
      }
      for (const o of w.signs) {
        const [x, z] = P(o, back + (w.signAt ?? 1.2), d);
        posts.push({ x, y: 0, z, ry });
        faces.push({ x: x - d[0] * 0.045, y: 2.45, z: z - d[1] * 0.045, ry });
        backs.push({ x: x - d[0] * 0.04, y: 2.45, z: z - d[1] * 0.04, ry: ry + Math.PI });
      }
    }
    // tactile pads: two tiles deep along the kerb edge, as wide as the zebra
    for (const p of k.pads) {
      const [x, z] = P(p.o, 0, [0, 0]);
      pads.push({ x, y: p.y + 0.012, z, ry: Math.atan2(-az, ax), sx: 0.6, sy: 0.024, sz: k.depth * 2 });
    }
  }
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const paint = wornPaint(new THREE.MeshStandardMaterial({ color: 0xecebe4, roughness: 0.8 }), { wear: 0.7, seed: 41 });
  const arrowMat = wornPaint(new THREE.MeshStandardMaterial({ map: arrowTexture(), transparent: true, alphaTest: 0.4, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3 }), { wear: 0.7, seed: 43 });
  const arrow = new THREE.PlaneGeometry(1.0, 4.5).rotateX(-Math.PI / 2);
  const tile = tactileTexture(); tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  const padGeo = unit.clone();
  tile.repeat.set(2, 15);   // tiles of 0.3 m on the top face (0.6 by 4.6 m)
  const padMat = new THREE.MeshStandardMaterial({ map: tile, roughness: 0.6 });
  // a galvanised post (76 mm), a cap, and the sign face with its plain grey back
  const post = mergeGeometries([new THREE.CylinderGeometry(0.038, 0.038, 2.9, 10).translate(0, 1.45, 0), new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10).translate(0, 2.92, 0)]);
  const face = new THREE.PlaneGeometry(0.7, 0.7);
  const metal = new THREE.MeshStandardMaterial({ color: 0xa7adb2, roughness: 0.45, metalness: 0.6 });
  const signMat = new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.5 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x8d9398, roughness: 0.6, metalness: 0.4 });
  g.add(instances(unit, paint, stops, false), instances(arrow, arrowMat, arrows, false));
  if (pads.length) g.add(instances(padGeo, padMat, pads, false));
  if (posts.length) g.add(instances(post, metal, posts, true), instances(face, signMat, faces, true), instances(face, backMat, backs, false));
  return g;
}
