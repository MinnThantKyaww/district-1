# Scans for the scene-tidy skill

Paste each into the browser pane's `javascript_tool` (tab with the dev server open, scene loaded: wait about 30 s after a reload until `window.__w` exists). Change the area test (`x > 60 && ...`) to the area you are fixing. Both scans were run on the real scene; the numbers below are from the Thủ Thiêm strip.

## 1. Road cover scan: what lies over or stands on a road?
Samples every 5 m along each map road (kinds with a width), drops a ray from 120 m, and reports anything between 0.5 m and 6 m above the ground at the road centre. Hits at 4 to 6 m are usually canopies (fine); hits under 2 m are trunks, posts or walls on the road (errors). Points that read lower than 0.27 m mean no road was drawn there (check from above: the detailed bank road is drawn lower on purpose).

```js
const {THREE, scene} = window.__w;
const d = await (await fetch('/data/bason.json')).json();
const W = {primary:18,secondary:14,tertiary:11,residential:7,unclassified:7,service:4.5,trunk:18};
const pts = [];
d.roads.forEach((r, ri) => { if (!W[r.kind]) return; for (let i=1;i<r.pts.length;i++){ const [ax,az]=r.pts[i-1],[bx,bz]=r.pts[i]; const L=Math.hypot(bx-ax,bz-az); for(let t=0;t<L;t+=5){ const x=ax+(bx-ax)*t/L, z=az+(bz-az)*t/L; if (x>60&&x<560&&z>30&&z<780) pts.push([x,z,ri,r.kind]); } } });
const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isReflector && o.visible) meshes.push(o); });
const rc = new THREE.Raycaster(); rc.firstHitOnly = true; rc.far = 200;
const bad = [];
for (const [x,z,ri,k] of pts) {
  rc.set(new THREE.Vector3(x, 120, z), new THREE.Vector3(0,-1,0));
  const h = rc.intersectObjects(meshes, false)[0];
  if (h && h.point.y > 0.5 && h.point.y < 6) bad.push([Math.round(x), Math.round(z), ri, k, +h.point.y.toFixed(1), h.object.geometry.type, h.object.isInstancedMesh ? 'inst' : '']);
}
JSON.stringify({n: pts.length, bad: bad.length, sample: bad.slice(0, 40)})
```
Result on the strip: 1,115 points, 4 hits, all canopies at 4 to 5 m plus one grove of mine standing on service road 5 (moved).

## 2. Tree spacing scan: trunks too close, and duplicates
Looks at upright, tree-sized instanced meshes (3.5 to 30 m tall, narrower than 1.6 times their height, 6 to 700 instances), so flat clouds of leaves are skipped. Reports pairs closer than `MIN` metres (and exact duplicates, distance under 0.1 m, which are a separate error: remove one). A hit at 1.8 m between two big trees is a merge; between two shrubs it is fine.

```js
const {THREE, scene} = window.__w;
const MIN = 2.4, found = [], dups = [];
const p = new THREE.Vector3(), m = new THREE.Matrix4(), box = new THREE.Box3(), sz = new THREE.Vector3();
scene.traverse((o) => {
  if (!o.isInstancedMesh || o.count < 6 || o.count > 700) return;
  o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox); box.getSize(sz);
  if (sz.y < 3.5 || sz.y > 30 || Math.max(sz.x, sz.z) > sz.y * 1.6) return;
  const pts = [];
  for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); p.setFromMatrixPosition(m); pts.push([p.x, p.z]); }
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
    if (d < 0.1) dups.push([Math.round(pts[i][0]), Math.round(pts[i][1])]);
    else if (d < MIN) found.push([Math.round(pts[i][0]), Math.round(pts[i][1]), +d.toFixed(1), o.count]);
  }
});
const inArea = ([x, z]) => x > 0 && z > 0 && z < 800;   // change to your area
JSON.stringify({close: found.filter(inArea).length, dups: dups.filter(inArea).length, sample: found.filter(inArea).slice(0, 25)})
```
Result on the strip: 203 close pairs, all in one 184-instance planting in the far south (x 55 to 140, z 750 to 790) at about 1.8 m: check what it is before touching it.

## 3. By eye (no script): trunk through a fence, kerb or wall
For a screenshot like "trees merging with the fence", look from eye height along the row and then from above:
- count trunks per 10 m; they should be even;
- the trunk base should be at least trunk radius plus 0.5 m from the fence or kerb line;
- two root flares should never touch.
Find the row's code (kerb trees: `streets.js`, `decor.js`; park trees: `centralpark.js`; river walk: `riverwalk.js`; Galleria: `galleria.js frontage()`) and change the offset or the spacing rule there. Then redo the scan and the screenshot.

## Not covered by these scans
Road edges (only centre points), footways and paths, two hand-built places clipping each other, flicker between two flat layers, objects under the ground. Check those by eye and say so in the report.

## Notes from the District 1 pass (2026-12-20)
- Switched-off instances: `treefix.js` and `clearUnderBridge` hide trees with a scale-0 matrix. `Matrix4.decompose` returns scale 1 and the group's centre for such a matrix, so a scan sees a full-size "duplicate" pile at the group origin. Skip instances whose matrix determinant is 0.
- Stacked instances (same spot, heights more than 1 m apart: windows, balconies, shop bays per floor) are building parts; leave them out of tree and road scans.
- In the cloud container (software WebGL, no GPU) the ray scans over a large area did not finish in 20 minutes. Faster: put the query points in a 1 m grid, walk every triangle of the solid (not instanced) meshes once, and take the barycentric height of each point inside a triangle. 4,376 road points and 18,000 props took 6 seconds.
