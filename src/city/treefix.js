// Trees and palms that were planted under a floor slab, balcony or canopy, so the trunk stands below it and the crown pokes up through it.
// Found by a raycast scan of every tall instanced plant (any slab 2.3 m or more above the ground and more than 0.5 m below the crown top);
// (the last scan also lists street trees standing on road asphalt, found by distance to the map's road lines)
// each spot is switched off here, in every instanced mesh that has a plant standing on it. Re-run the scan if buildings or planting move.
const SPOTS = [[-286.8,323.38],[-290.1,365.81], [-282.23,392.85],[-279.75,384.2],[-277.28,375.55],[-274.81,366.89],[-297.5,482],[-297.5,466],[-297.5,454],[-379.8,866],[-325.71,855.19],[-329.41,892.95],[-296.21,349.56], [-437.35, 506.03], [-124.67, -253.1], [-140.9, -204.54], [-158.64, -213.18], [-155.22, -213.89], [-164.43, -211.12], [-138.93, -216.06], [-127.53, -251.8], [-130.21, -227.13], [-160.64, -202.74], [-160.4, -203.9], [-87, -201.8], [-82.5, -214.4], [-82.9, -207.6], [-90, -181], [-87.5, -187.5], [-139.7, -200], [-146, -197.3], [-142.2, -203.6], [-103.9, -180.1], [-88.6, -235.3], [-99.6, -250.1], [-78.3, -248.4], [-89.3, -193.7], [-92.4, -192.7], [-93.3, -174.7], [-98.1, -169.4], [-137.2, -208.8], [-134.9, -214.8], [-143.2, -225.5], [-136.8, -230.6], [-229, -291.8], [-230.8, -293.5], [-232.6, -295.1], [-234.5, -296.8], [-236.3, -298.4], [-238.1, -300.1], [-239.9, -301.7], [-241.7, -303.4], [-243.5, -305], [-245.4, -306.7], [-159.7, -211.8], [-153.5, -208.2], [-155.9, -215.9], [-144.57, -220.86], [-129.8, -211.99], [-122.57, -258.12], [-155.86, -219.4], [-141.62, -229.07], [169.65, 403.33], [190.38, 409.44], [191.45, 411.72], [195.4, 416.5], [192.97, 408.44], [195.07, 411.58], [197.05, 410.25], [191.8, 412.02], [192.32, 409.55], [187.32, 409.98], [-99.15, -177.82], [-103.83, -146.1], [-140.97, -89.94], [-142.76, -89.36], [-146.15, -91.88], [-274.94, 99.8], [-281.2, 121.72], [-304.85, 163.01], [-294.85, 165.87], [-284.85, 168.73], [-270.24, 174.36], [-266.83, 174.81], [-268.66, 217.83], [-277.92, 253.65], [-287.19, 289.48], [289.8, 242.03], [306.57, 213.55], [309.39, 206.41], [327.54, 212.66], [329.75, 214.02], [314.26, 205.12], [161.66, 162.51], [150.41, 158.71], [152.2, 146.96], [157.93, 138.22], [178.43, 169.92], [-366.37, 795.47], [-379.8, 794], [-324.87, 876.42], [-325.12, 877.78], [-325.5, 879], [-120.4, -161], [-117, -179.8], [-124, -241.3], [-139, -242.4], [-125.3, -232.7], [-128.8, -221], [-150, -225], [-217.5, -139], [-205.8, -128.1], [-240.9, -160.8], [-182, -94.6], [-191.7, -185.5], [-100.2, -155.2], [-201.4, -162.4], [-94.6, -266.3], [-291.5, -274], [-276.4, -80], [-275.3, -82.2], [-274.1, -84.4], [-293.3, -84], [-294.6, -81.7], [-110.1, -160.2], [-102.7, -146], [-98.8, -153.9], [-99.3, -140.3], [-94.2, -160.3], [-101.4, -132.8], [-103.7, -126.5], [-109.2, -180.6], [-93.3, -167.8]];   // the stage view lane: trees on the promenade and lawn that stood between the viewer and the Marina stage screen   // trees standing inside or under buildings, and doubled trunks (found with the tree scan)   // the first two stood on the Marina stage front step and against the line-array hang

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
