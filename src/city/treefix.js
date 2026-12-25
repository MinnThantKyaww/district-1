// Trees and palms that were planted under a floor slab, balcony or canopy, so the trunk stands below it and the crown pokes up through it.
// Found by a raycast scan of every tall instanced plant (any slab 2.3 m or more above the ground and more than 0.5 m below the crown top);
// (the last scan also lists street trees standing on road asphalt, found by distance to the map's road lines)
// each spot is switched off here, in every instanced mesh that has a plant standing on it. Re-run the scan if buildings or planting move.
const SPOTS = [
  // three on the drive in the Opera Residence court, and one street tree in its way in from D6
  [331.6, 267.2], [314.0, 269.3], [322.0, 256.3], [371.4, 290.2],
  // six inside the Saigon Marina tower's podium and lobby
  [-141.2, -223.4], [-146.2, -223.4], [-128.8, -224.2], [-158.1, -215.3], [-147.1, -219.0], [-119.1, -258.4],
  // round the widened tower: one inside its glass skirt, one whose crown came through it, two under the podium terraces, three on the back walk
  [-159.2, -208.2], [-144.4, -196.9], [-118.8, -249.3], [-122.2, -235.5], [-111.7, -260.0], [-117.6, -263.2], [-104.0, -260.5],
  // one on the island under the bridge approach: its crown grew into a pier
  [-191.8, -95.3],
  // two on the new footway of Ngo Van Nam street and at the kerb before Le Meridien
  [-241.5, -32.9], [-223.0, 51.9],
  // street trees standing unseen inside buildings (scan of 2026-12-24), two of them in the Customs House; the last one was planted twice
  [-397.0, 993.3], [-413.0, 992.6], [-508.9, 988.4], [-573.4, 546.4], [-619.1, 613.1], [-409.0, 662.8], [-565.4, 254.9], [-554.5, 243.2], [-595.3, 251.9], [-532.6, 219.9], [-346.9, -137.2], [-241.9, -110.4], [-253.6, -121.4], [-465.6, 758.7],
  // two palms by the river road that grew out of the same spot as a shade tree (final round, 2026-12-25)
  [-325.8, 867.0], [-325.8, 873.0],
  // one in the Nexus front garden, where the steel ring stands now
  [-227.6, 67.1],
  // seven in front of the Marina stage: they hid the LED wall from the steps and the river (user, 2026-12-23)
  [-99.5,-146.7],[-100.1,-139.6],[-101.2,-153.8],[-93.5,-154.2],[-119.7,-163.9],[-100.8,-133.2],[-98.3,-160.5],
  [-286.8,323.38],[-290.1,365.81], [-282.23,392.85],[-279.75,384.2],[-277.28,375.55],[-274.81,366.89],[-297.5,482],[-297.5,466],[-297.5,454],[-379.8,866],[-325.71,855.19],[-329.41,892.95],[-296.21,349.56], [-437.35, 506.03], [-124.67, -253.1], [-140.9, -204.54], [-158.64, -213.18], [-155.22, -213.89], [-164.43, -211.12], [-138.93, -216.06], [-127.53, -251.8], [-130.21, -227.13], [-160.64, -202.74], [-160.4, -203.9], [-87, -201.8], [-82.5, -214.4], [-82.9, -207.6], [-90, -181], [-87.5, -187.5], [-139.7, -200], [-146, -197.3], [-142.2, -203.6], [-103.9, -180.1], [-88.6, -235.3], [-99.6, -250.1], [-78.3, -248.4], [-89.3, -193.7], [-92.4, -192.7], [-93.3, -174.7], [-98.1, -169.4], [-137.2, -208.8], [-134.9, -214.8], [-143.2, -225.5], [-136.8, -230.6], [-229, -291.8], [-230.8, -293.5], [-232.6, -295.1], [-234.5, -296.8], [-236.3, -298.4], [-238.1, -300.1], [-239.9, -301.7], [-241.7, -303.4], [-243.5, -305], [-245.4, -306.7], [-159.7, -211.8], [-153.5, -208.2], [-155.9, -215.9], [-144.57, -220.86], [-129.8, -211.99], [-122.57, -258.12], [-155.86, -219.4], [-141.62, -229.07], [169.65, 403.33], [190.38, 409.44], [191.45, 411.72], [195.4, 416.5], [192.97, 408.44], [195.07, 411.58], [197.05, 410.25], [191.8, 412.02], [192.32, 409.55], [187.32, 409.98], [-99.15, -177.82], [-103.83, -146.1], [-140.97, -89.94], [-142.76, -89.36], [-146.15, -91.88], [-274.94, 99.8], [-281.2, 121.72], [-304.85, 163.01], [-294.85, 165.87], [-284.85, 168.73], [-270.24, 174.36], [-266.83, 174.81], [-268.66, 217.83], [-277.92, 253.65], [-287.19, 289.48], [-299.66, 341.53], [-306.79, 372.72], [-313.87, 403.98], [289.8, 242.03], [306.57, 213.55], [309.39, 206.41], [327.54, 212.66], [329.75, 214.02], [314.26, 205.12], [161.66, 162.51], [150.41, 158.71], [152.2, 146.96], [157.93, 138.22], [178.43, 169.92], [-366.37, 795.47], [-379.8, 794], [-324.87, 876.42], [-325.12, 877.78], [-325.5, 879], [-120.4, -161], [-117, -179.8], [-124, -241.3], [-139, -242.4], [-125.3, -232.7], [-128.8, -221], [-150, -225], [-217.5, -139], [-205.8, -128.1], [-240.9, -160.8], [-182, -94.6], [-191.7, -185.5], [-100.2, -155.2], [-201.4, -162.4], [-94.6, -266.3], [-291.5, -274], [-276.4, -80], [-275.3, -82.2], [-274.1, -84.4], [-293.3, -84], [-294.6, -81.7], [-110.1, -160.2], [-102.7, -146], [-98.8, -153.9], [-99.3, -140.3], [-94.2, -160.3], [-101.4, -132.8], [-103.7, -126.5], [-109.2, -180.6], [-93.3, -167.8]];   // the stage view lane: trees on the promenade and lawn that stood between the viewer and the Marina stage screen   // trees standing inside or under buildings, and doubled trunks (found with the tree scan)   // the first two stood on the Marina stage front step and against the line-array hang

// true when a tree at this world spot has been switched off (so night lights wrapped round it must go too)
export const treeRemoved = (x, z) => SPOTS.some(([a, b]) => Math.hypot(a - x, b - z) < 1.2);

export function removeTreesUnderSlabs(root) {
  const grid = new Map(), key = (x, z) => Math.round(x / 2) + ',' + Math.round(z / 2);
  for (const [x, z] of SPOTS) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = Math.round(x / 2) + i + ',' + (Math.round(z / 2) + j); (grid.get(k) || grid.set(k, []).get(k)).push([x, z]); }
  root.updateMatrixWorld(true);
  const world = new root.matrixWorld.constructor(), local = new root.matrixWorld.constructor(), zero = new root.matrixWorld.constructor().makeScale(0, 0, 0);
  root.traverse((o) => {
    if (!o.isInstancedMesh) return;
    o.geometry.computeBoundingBox();
    if (o.geometry.boundingBox.max.y - o.geometry.boundingBox.min.y < 1.5) return;
    let hit = false;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, local);
      world.multiplyMatrices(o.matrixWorld, local);
      const e = world.elements;
      if (e[13] > 1.5 || e[13] < -1) continue;
      const near = grid.get(key(e[12], e[14]));
      if (near && near.some(([x, z]) => Math.abs(x - e[12]) < 0.5 && Math.abs(z - e[14]) < 0.5)) { o.setMatrixAt(i, zero); hit = true; }
    }
    if (hit) o.instanceMatrix.needsUpdate = true;
  });
}

// Trees, lamp posts and other tall planted things that stand under the Ba Son bridge deck or its ramps and reach up into it
// (the user saw metal lamp posts and trees through the bridge, 2026-12-19). The deck comes down to 2-4 m over the District 1 landing,
// so anything planted there by the street, park or decor code pokes through it. Uses the bridge's own centre line and ramps
// (x, z, width w, deck top y): every tall instance whose footprint meets the deck while its foot is below it and its top reaches the
// girders is switched off. Things standing on the deck (their foot at deck level) and moving traffic are left alone.
export function clearUnderBridge(root, bridge) {
  const lines = [bridge.centre, ...(bridge.ramps || [])];
  const pts = lines.flat();
  const cell = 8, grid = new Map(), key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
  for (const c of pts) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const k = (Math.floor(c.x / cell) + i) + ',' + (Math.floor(c.z / cell) + j); (grid.get(k) || grid.set(k, []).get(k)).push(c); }
  // deck top over this spot, or null when the spot is off the deck (points are 4 m apart along the line, so the nearest one is close enough)
  // { y: deck top, out: how far past the deck edge (negative inside) } for the nearest deck point within 3 m of the edge, or null
  const deckAt = (x, z) => {
    let best = null, bo = 1e9;
    for (const c of grid.get(key(x, z)) || []) { const out = Math.hypot(c.x - x, c.z - z) - c.w / 2; if (out < 3 && out < bo) { bo = out; best = c; } }
    return best ? { y: best.y, out: bo } : null;
  };
  const skip = new Set(); bridge.group.traverse((o) => skip.add(o));
  root.updateMatrixWorld(true);
  const local = new root.matrixWorld.constructor(), world = new root.matrixWorld.constructor(), zero = new root.matrixWorld.constructor().makeScale(0, 0, 0);
  // every instance of every planted instanced mesh, with its world spot, foot, top and half size
  const items = [];
  root.traverse((o) => {
    if (!o.isInstancedMesh || skip.has(o)) return;
    for (let q = o; q; q = q.parent) if (q.userData && (q.userData.moving || q.userData.traffic)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const g = o.geometry.boundingBox;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, local);
      world.multiplyMatrices(o.matrixWorld, local);
      const e = world.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
      if (!sx || !sy) continue;
      const rx = Math.max(Math.abs(g.min.x), Math.abs(g.max.x)) * sx * 0.6, rz = Math.max(Math.abs(g.min.z), Math.abs(g.max.z)) * sz * 0.6;
      if (rx > 15 || rz > 15) continue;
      // the outline on the ground: the four corners of its own (rotated) box (a crown that only grazed the deck edge at a corner stayed when they were pulled in)
      const corners = [];
      for (const gx of [g.min.x, g.max.x]) for (const gz of [g.min.z, g.max.z]) {
        const wx = e[0] * gx + e[8] * gz + e[12], wz = e[2] * gx + e[10] * gz + e[14];
        corners.push([wx, wz]);
      }
      const cx = corners.reduce((a, c) => a + c[0], 0) / 4, cz = corners.reduce((a, c) => a + c[1], 0) / 4;
      const probe = [[cx, cz], ...corners, ...corners.map(([x, z], k) => { const [x2, z2] = corners[[1, 3, 0, 2][k]]; return [(x + x2) / 2, (z + z2) / 2]; })];   // edge middles in full: a round crown reaches them
      items.push({ o, i, x: e[12], z: e[14], foot: e[13] + g.min.y * sy, top: e[13] + g.max.y * sy, rx, rz, probe });
    }
  });
  // 1: anything 1 m or taller that reaches the deck from below, or hangs over it lower than 3 m (crowns spreading over the edge)
  const gone = [], hitMeshes = new Set();
  const off = (it) => { it.o.setMatrixAt(it.i, zero); hitMeshes.add(it.o); it.off = true; };
  for (const it of items) {
    if (it.top - it.foot < 0.5) continue;   // bushes from 0.5 m (a 0.9 m bush stood on the Thủ Thiêm landing)
    for (const [px, pz] of it.probe) {
      const at = deckAt(px, pz); if (!at) continue;
      const y = at.y;
      // within 1 m of the deck: up through it, or leaves hanging lower than 3 m over it; within 3 m of a raised deck (3 m up or more): a lamp head or crown rising past the railing
      if ((at.out < 1 && it.foot < y + 3 && it.top > y - 2) || (y > 3 && it.top > y + 0.5 && it.foot < y + 2)) { off(it); gone.push(it); break; }
    }
  }
  // 2: a tree's crown and leaves are often their own instanced mesh, starting above the deck, so take away what stood on a removed trunk
  for (const it of items) if (!it.off && it.top - it.foot > 0.3 && gone.some((g) => Math.hypot(g.x - it.x, g.z - it.z) < 2 && it.foot < g.top + 1 && it.top > g.foot)) off(it);
  // At the D2 landing the lamp lenses are separate, thin instances.
  // Match only a removed pole in the same batch at the same anchor.
  for (const it of items) {
    if (it.off || it.x < 260 || it.z < 140 || it.z > 240 || it.top - it.foot > 0.1) continue;
    if (gone.some(p => p.o.parent === it.o.parent && p.i === it.i &&
      p.x === it.x && p.z === it.z && p.top - p.foot > 4 && Math.abs(p.top - it.top) < 0.4)) off(it);
  }
  for (const o of hitMeshes) o.instanceMatrix.needsUpdate = true;
  const removed = items.filter((it) => it.off).length;
  return removed;
}
