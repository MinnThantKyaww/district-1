# Sài Gòn 3D · District 1

A real-time 3D world of central Saigon (Quận 1), generated from real OpenStreetMap data and rendered with Three.js.

## Run

```bash
npm install
npm run dev
```

Open the URL Vite prints (e.g. http://localhost:5173).

## What's in it

- **~4,200 real buildings** extruded from OSM footprints, using real heights/levels where mapped, typical 2–5 storey *nhà ống* tube houses elsewhere, pastel Saigon facade colours, glass curtain-wall towers.
- **Landmarks**: Bến Thành Market, Notre-Dame Cathedral (with spires), Central Post Office, Opera House, City Hall, Independence Palace, Bitexco Financial Tower (custom lotus-bud model + helipad), Nguyễn Huệ, Bùi Viện, Bạch Đằng, Tao Đàn…
- **Streets** with widths by road class, lane markings, the Saigon River, parks, ~25k trees (mapped + park fill + boulevard trees).
- **Street life**: thousands of motorbikes (drivers, passengers, helmets) driving on the right along the real road graph, respecting one-way streets; shop signs and awnings on street-facing shophouses; rooftop stainless water tanks.
- **Day/night cycle**: physical sky, moving sun and shadows, golden hour, night with lit windows, neon signs, headlights and bloom.
- **Modes**: ✈︎ Fly (map controls), 🚶 Walk (first-person WASD with building collision), 🛵 Ride (follow a motorbike — `N` next bike, `V` rider view). `T` toggles time-lapse.

## Project layout

| File | Purpose |
| --- | --- |
| `scripts/fetch-osm.mjs` | Downloads OSM data for the bounding box via Overpass → `public/data/d1.json` |
| `src/geo.js` | Projection, OSM parsing, multipolygon assembly, spatial grid |
| `src/buildings.js` | Building extrusion, window textures, landmarks, signs, water tanks |
| `src/world.js` | Ground, roads, river, parks, trees |
| `src/traffic.js` | Motorbike simulation on the road graph |
| `src/main.js` | Scene, sky & lighting, camera modes, UI |

## Expanding the map

Edit `BBOX` in `scripts/fetch-osm.mjs` (south, west, north, east) and run `npm run fetch-data`. Larger areas work but load slower; tiling/streaming is the next step for whole-city coverage.

Map data © OpenStreetMap contributors (ODbL).
