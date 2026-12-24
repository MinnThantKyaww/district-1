// Where the hand-built blocks of Ton Duc Thang stand (world x, z and turn). One place for these numbers, because each block's paving, gardens,
// people, cars and grass follow them. Set on 2026-12-24 from the map outlines (public/data/bason.json) and Google's pins: Le Meridien moved
// 24 m down the road, The Nexus 32 m and Lotte 11 m, each keeping its distance to the kerb;
// Lotte then came 6 m nearer the road (the strip of lawn outside its fence is not on the map). Local frames: +x to the river, +z down the road.
// Le Meridien then came 12 m and The Nexus 4 m nearer the road, so their canopies and drop-off lanes stand where the map has them. The streets
// and the lane beside them did not move: those keep the _ST frames.
export const MER_ST = { x: -257.53, z: 10.62, ry: -0.3416 };
export const NEXUS_ST = { x: -268.15, z: 72.59, ry: -0.3416 };
export const MER = { x: -246.22, z: 14.64, ry: -0.3416 };
export const NEXUS = { x: -264.38, z: 73.93, ry: -0.3416 };
export const LOTTE = { x: -264.36, z: 53.31, ry: -0.2783 };      // (the court is centred on local z 70)
export const ROW = { x: -230, z: 139, ry: -0.253 };
export const toWorld = (f) => { const c = Math.cos(f.ry), s = Math.sin(f.ry); return (x, z) => [f.x + x * c + z * s, f.z - x * s + z * c]; };
export const toLocal = (f) => { const c = Math.cos(f.ry), s = Math.sin(f.ry); return (X, Z) => { const dx = X - f.x, dz = Z - f.z; return [dx * c - dz * s, dx * s + dz * c]; }; };
