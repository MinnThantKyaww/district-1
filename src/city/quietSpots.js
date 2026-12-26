// People left out of crowded corners that no tour camera looks at from within 60 m (Min's ask, 2026-12-26: a few people fewer
// where they are not needed). Each [x, z] is one person who only stood about or sat in a full group; every place here keeps
// most of its people. Riders, walkers, sellers, staff, children and the shows are never listed. To bring someone back, delete the pair.
export const SPARE_STANDING = [
  [-405.5, 549.6], [-404.1, 551.4], [-403.6, 550.6], [-352.8, 608.3], [-347.6, 608.6], [-334.2, 407.7], [-326.6, 406.5], [-294.3, 590], [-293.8, 591],
  [-234, 508], [-233.4, 509.6], [-148, -252.3], [-147.2, -255.4], [-88.5, -168.3], [-87.4, -172.9], [75.8, 338.8], [76.4, 337.4], [81.8, 338.9],
  [82, 340], [135.7, 356.5], [135.8, 358.4], [141.6, 348.6], [145.6, 358.6], [146.7, 363], [147.9, 231.4], [147.9, 232.3], [148, 358.2],
  [148.9, 228.2], [149.8, 228.1], [150.7, 236.1], [151.1, 237], [171.2, 246.1], [171.3, 247], [173.6, 244.5], [173.8, 245.4], [182.5, 218.7],
  [200.1, 180.8], [201, 177.5], [267.2, 154.8], [294.5, 261.4], [298.2, 256.7], [300.1, 253.8],
];
export const SPARE_SEATED = [
  [-333.3, 412.9], [-332.7, 410.4], [-316.8, 392.8], [-275.4, 567.9], [-275.4, 570.5], [-273.8, 568.9], [66.5, 337], [67.5, 334.1], [69.7, 336.8],
  [70.7, 333.9], [71.7, 331], [73.7, 325.1], [167.4, 159.3], [169.9, 156.4], [180.3, 165.1], [182.1, 165.7], [182.1, 182.5], [182.4, 175.2],
  [183.8, 181.5], [187.2, 177.1], [187.5, 181.1], [189.5, 185.4], [234.5, 147.6], [235.8, 149.2],
];

const LOITER = new Set(['stand', 'phone', 'crossed']);
export function spare(look, matrix) {
  const pose = look.pose ?? 'stand', list = pose === 'sit' ? SPARE_SEATED : LOITER.has(pose) ? SPARE_STANDING : null;
  if (!list) return false;
  const x = matrix.elements[12], z = matrix.elements[14];
  return list.some(([a, b]) => Math.abs(a - x) < 0.08 && Math.abs(b - z) < 0.08);
}
