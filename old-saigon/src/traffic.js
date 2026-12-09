import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SHIRTS = ['#f4f4f4', '#2d4f8a', '#c0392b', '#1d1d1d', '#e8b923', '#7a9cc6', '#d35490', '#3c8d5a', '#f08a24', '#9b9b9b', '#5b3a8c', '#e9d7b8'];
const BIKES = ['#b91d1d', '#1c1c1c', '#f2f2f2', '#1f4fa3', '#8a8f96', '#d9a400', '#1e6b4a', '#6b1d2f', '#c7c9cc'];
const HELMETS = ['#ffffff', '#e8c21f', '#c0392b', '#1f4fa3', '#1b1b1b', '#e07aa8', '#3c8d5a', '#f08a24', '#7fd1e8'];

function bikeGeometry() {
  const wheel = new THREE.CylinderGeometry(0.29, 0.29, 0.1, 10).rotateZ(Math.PI / 2);
  const w1 = wheel.clone().translate(0, 0.29, 0.62);
  const w2 = wheel.clone().translate(0, 0.29, -0.62);
  const body = new THREE.BoxGeometry(0.36, 0.42, 1.15).translate(0, 0.62, -0.05);
  const front = new THREE.BoxGeometry(0.4, 0.55, 0.2).translate(0, 0.85, 0.5);
  const bar = new THREE.BoxGeometry(0.7, 0.05, 0.05).translate(0, 1.12, 0.5);
  return mergeGeometries([w1, w2, body, front, bar]);
}

function riderGeometry(z = -0.1) {
  const torso = new THREE.BoxGeometry(0.42, 0.58, 0.26).translate(0, 1.2, z).rotateX(0.0);
  const legs = new THREE.BoxGeometry(0.4, 0.2, 0.55).translate(0, 0.9, z + 0.18);
  const arms = new THREE.BoxGeometry(0.55, 0.12, 0.5).translate(0, 1.25, z + 0.3);
  return mergeGeometries([torso, legs, arms]);
}

export class Traffic {
  constructor(roads, max = 3000) {
    this.roads = roads;
    this.max = max;
    this.active = Math.min(1800, max);
    this.adj = new Map();
    roads.forEach((r, ri) => {
      // precompute segment lengths
      r.len = [];
      for (let i = 0; i < r.pts.length - 1; i++) r.len.push(Math.hypot(r.pts[i + 1][0] - r.pts[i][0], r.pts[i + 1][1] - r.pts[i][1]));
      r.nodes.forEach((n, i) => {
        let a = this.adj.get(n);
        if (!a) this.adj.set(n, (a = []));
        a.push([ri, i]);
      });
    });
    // weight spawning towards major roads
    this.spawnPool = [];
    roads.forEach((r, ri) => {
      const total = r.len.reduce((a, b) => a + b, 0);
      const wgt = Math.ceil((total / 40) * (r.major ? 3 : r.width > 4 ? 1 : 0.4));
      for (let k = 0; k < wgt; k++) this.spawnPool.push(ri);
    });

    const n = max;
    this.bikeMesh = new THREE.InstancedMesh(bikeGeometry(), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.4, metalness: 0.3 }), n);
    this.riderMesh = new THREE.InstancedMesh(riderGeometry(), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.9 }), n);
    const paxGeo = mergeGeometries([riderGeometry(-0.55).translate(0, 0.05, 0), new THREE.SphereGeometry(0.16, 10, 8).translate(0, 1.69, -0.55)]);
    this.paxMesh = new THREE.InstancedMesh(paxGeo, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.9 }), n);
    const helmetGeo = new THREE.SphereGeometry(0.17, 10, 8).translate(0, 1.64, -0.1);
    this.helmetMesh = new THREE.InstancedMesh(helmetGeo, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.35 }), n);
    this.headMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.14, 0.06).translate(0, 0.95, 0.62), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 3), toneMapped: false }), n);
    this.tailMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.08, 0.05).translate(0, 0.82, -0.66), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.2, 0.15), toneMapped: false }), n);
    this.meshes = [this.bikeMesh, this.riderMesh, this.paxMesh, this.helmetMesh, this.headMesh, this.tailMesh];
    for (const m of this.meshes) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; }
    for (const m of [this.bikeMesh, this.riderMesh, this.paxMesh, this.helmetMesh]) m.castShadow = true;
    this.group = new THREE.Group();
    this.group.add(...this.meshes);

    const c = new THREE.Color();
    this.bikes = [];
    for (let i = 0; i < n; i++) {
      this.bikeMesh.setColorAt(i, c.set(BIKES[i % BIKES.length]).offsetHSL(0, 0, (Math.random() - 0.5) * 0.1));
      this.riderMesh.setColorAt(i, c.set(SHIRTS[Math.floor(Math.random() * SHIRTS.length)]));
      this.paxMesh.setColorAt(i, c.set(SHIRTS[Math.floor(Math.random() * SHIRTS.length)]));
      this.helmetMesh.setColorAt(i, c.set(HELMETS[Math.floor(Math.random() * HELMETS.length)]));
      const b = { pax: Math.random() < 0.3, yaw: 0, pos: new THREE.Vector3(), dir3: new THREE.Vector3(0, 0, 1) };
      this.spawn(b);
      this.bikes.push(b);
    }
    this.m4 = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
    this.up = new THREE.Vector3(0, 1, 0);
    this.one = new THREE.Vector3(1, 1, 1);
  }

  spawn(b) {
    const ri = this.spawnPool[Math.floor(Math.random() * this.spawnPool.length)];
    const r = this.roads[ri];
    b.r = ri;
    b.dir = r.oneway ? r.oneway : Math.random() < 0.5 ? 1 : -1;
    b.i = Math.floor(Math.random() * r.len.length);
    if (b.dir < 0) b.i += 1;
    b.t = Math.random() * (r.len[b.dir > 0 ? b.i : b.i - 1] || 1);
    b.speed = (r.major ? 9 : 6) + Math.random() * 5;
    b.lane = Math.random();
  }

  // Move bike to the next node; choose a turn at junctions.
  advanceNode(b) {
    const r = this.roads[b.r];
    b.i += b.dir;
    const nodeId = r.nodes[b.i];
    const atEnd = b.i + b.dir < 0 || b.i + b.dir >= r.nodes.length;
    const options = (this.adj.get(nodeId) || []).filter(([ri, idx]) => {
      const rr = this.roads[ri];
      if (ri === b.r && idx === b.i) return false;
      return true;
    });
    if (options.length && (atEnd || Math.random() < 0.35)) {
      // candidate continuations
      const cands = [];
      for (const [ri, idx] of options) {
        const rr = this.roads[ri];
        if (idx + 1 < rr.nodes.length && rr.oneway !== -1) cands.push([ri, idx, 1]);
        if (idx - 1 >= 0 && rr.oneway !== 1) cands.push([ri, idx, -1]);
      }
      if (cands.length) {
        const [ri, idx, dir] = cands[Math.floor(Math.random() * cands.length)];
        b.r = ri; b.i = idx; b.dir = dir; b.t = 0;
        const nr = this.roads[ri];
        b.speed = (nr.major ? 9 : 6) + Math.random() * 5;
        return;
      }
    }
    if (atEnd) {
      if (!r.oneway) { b.dir = -b.dir; b.t = 0; } else this.spawn(b);
      return;
    }
    b.t = 0;
  }

  update(dt) {
    dt = Math.min(dt, 0.1);
    const { m4, q, up, one } = this;
    for (let k = 0; k < this.max; k++) {
      const b = this.bikes[k];
      if (k >= this.active) break;
      let r = this.roads[b.r];
      b.t += b.speed * dt;
      let guard = 0;
      let segIdx = b.dir > 0 ? b.i : b.i - 1;
      while (b.t > (r.len[segIdx] ?? 0) && guard++ < 8) {
        b.t -= r.len[segIdx] ?? 0;
        const carry = b.t;
        this.advanceNode(b);
        b.t = Math.max(b.t, carry);
        r = this.roads[b.r];
        segIdx = b.dir > 0 ? b.i : b.i - 1;
        if (segIdx < 0 || segIdx >= r.len.length) { this.spawn(b); r = this.roads[b.r]; segIdx = b.dir > 0 ? b.i : b.i - 1; }
      }
      const a = r.pts[b.i];
      const c = r.pts[b.i + b.dir];
      if (!a || !c) { this.spawn(b); continue; }
      const L = r.len[segIdx] || 1;
      const f = Math.min(b.t / L, 1);
      const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L;
      // keep right (Vietnam drives on the right); one-way streets use full width
      const hw = r.width / 2 - 0.6;
      const off = r.oneway ? (b.lane * 2 - 1) * hw : 0.6 + b.lane * Math.max(hw - 0.6, 0.2);
      const rx = -uz, rz = ux;
      const x = a[0] + (c[0] - a[0]) * f + rx * off;
      const z = a[1] + (c[1] - a[1]) * f + rz * off;
      const target = Math.atan2(ux, uz);
      let d = target - b.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      b.yaw += d * Math.min(1, dt * 8);
      b.pos.set(x, 0.12, z);
      b.dir3.set(Math.sin(b.yaw), 0, Math.cos(b.yaw));
      q.setFromAxisAngle(up, b.yaw);
      m4.compose(b.pos, q, one);
      this.bikeMesh.setMatrixAt(k, m4);
      this.riderMesh.setMatrixAt(k, m4);
      this.helmetMesh.setMatrixAt(k, m4);
      this.headMesh.setMatrixAt(k, m4);
      this.tailMesh.setMatrixAt(k, m4);
      this.paxMesh.setMatrixAt(k, b.pax ? m4 : this.zero);
    }
    for (const m of this.meshes) {
      m.count = this.active;
      m.instanceMatrix.needsUpdate = true;
      m.instanceMatrix.clearUpdateRanges();
      m.instanceMatrix.addUpdateRange(0, this.active * 16);
    }
  }

  setNight(f) {
    const vis = f > 0.15;
    this.headMesh.visible = this.tailMesh.visible = vis;
  }
}
