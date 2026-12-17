// Tôn Đức Thắng in world metres, ordered north to south.
// [z, southbound centre, city-bound centre, Ba Son ramp approach centre].
// At Mê Linh southbound traffic follows the western arc; northbound traffic
// stays beside the water. Only reverse the two northbound paths at runtime.
export const frontage = [
  [181.5, -251.6, -243.5, -235.2], [200, -256.6, -248.6, -240.3],
  [230, -264.7, -255.9, -246.8], [255, -271, -262.2, -253],
  [280, -277.4, -268.5, -259.2], [305, -283.4, -274.7, -265.5],
  [330, -289.3, -280.6, -271.7], [355, -295.1, -286.6, -278],
  [380, -301, -292.5, -284.3], [400, -305.6, -297, -289.3],
  [418, -309.8, -301, -293.6], [436, -314, -304.8, -297.3],
];
const square = [
  [-316, 444], [-319, 453], [-325, 460.8], [-336, 463.5], [-348.6, 465],
  [-358.7, 468.9], [-367, 474.3], [-374, 481], [-380, 488], [-385, 497],
  [-388, 507], [-390, 516], [-390, 525], [-389, 534], [-387, 542],
  [-384, 548], [-379, 554], [-373, 561], [-365, 568], [-357, 572],
  [-349, 575], [-339, 577], [-331, 580], [-327.5, 586],
];
const quay = [
  [450, -307.1, -299.4], [467, -308.2, -301.7], [481, -309.1, -301.9],
  [490, -309.8, -302], [514, -311.4, -303.5], [540, -313.3, -305.4],
  [559, -314.8, -306.8], [579, -315.8, -307.6],
];
// Through the two ferry terminals, past the flagpole and beyond the last pier.
const harbour = [
  [594, -326.3, -315.6, -308.6], [650, -330.6, -319.7, -312.8],
  [705, -334.8, -323.6, -316.9], [754, -338.8, -327.8, -320.9],
  [787, -341.5, -330.4, -323.3], [845, -346, -335.1, -327.9],
  [900, -350.5, -339.7, -332.4], [947, -354.5, -343.5, -336.2],
  [973, -356.6, -345.6, -338.4], [1015, -360, -349.1, -342],
];
const north = [[-73,-175.2],[-14,-191.8],[38,-206.5],[73,-216.3],[129,-232.1],[142,-235.7],[160,-240.8]];
const points = (rows, i) => rows.map(row => [row[i], row[0]]);
export const southbound = [...north.map(([z,x]) => [x - (z <= 142 ? 3.1 : 4),z]),
  ...points(frontage,1), ...square, ...points(harbour,1)];
export const cityBound = [...north.map(([z,x]) => [x+3.1,z]),
  ...points(frontage,2), ...points(quay,1), ...points(harbour,2)];
export const bridgeBound = [...points(frontage,3), ...points(quay,2), ...points(harbour,3)];
