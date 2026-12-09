// Downloads OpenStreetMap data for central District 1, Saigon, via the Overpass API.
// Usage: node scripts/fetch-osm.mjs
import { writeFile } from 'node:fs/promises';

// south, west, north, east
const BBOX = [10.762, 106.686, 10.792, 106.714];
const b = BBOX.join(',');
const query = `
[out:json][timeout:120];
(
  way["building"](${b});
  relation["building"](${b});
  way["building:part"](${b});
  way["highway"](${b});
  way["natural"="water"](${b});
  relation["natural"="water"](${b});
  way["waterway"](${b});
  way["leisure"="park"](${b});
  relation["leisure"="park"](${b});
  way["landuse"="grass"](${b});
  node["natural"="tree"](${b});
);
out body;
>;
out skel qt;
`;

const endpoints = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

for (const url of endpoints) {
  try {
    console.log('Querying', url);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'saigon-3d-demo/0.1' },
      body: 'data=' + encodeURIComponent(query),
    });
    if (!res.ok) throw new Error(res.status + ' ' + (await res.text()).slice(0, 200));
    const json = await res.json();
    json.bbox = BBOX;
    await writeFile(new URL('../public/data/d1.json', import.meta.url), JSON.stringify(json));
    console.log('Saved', json.elements.length, 'elements');
    process.exit(0);
  } catch (e) {
    console.error('Failed:', e.message);
  }
}
process.exit(1);
