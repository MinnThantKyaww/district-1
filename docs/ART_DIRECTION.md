# District 1: art direction (saved from the user's briefs)

Goal: premium stylized-realistic 3D world (professionally art-directed adventure game). Colourful and welcoming. Not photoreal, not low-poly, not cartoon. Remove "AI slop" by rebuilding geometry, proportions and construction, not by hiding it with lighting or noise.

## Rules
1. Research first: identify the real object, check references (photos, Street View), keep real proportions and landmark colours. Do not invent details when references exist.
2. Audit for: primitives pretending to be complex objects, wrong proportions, floating or disconnected parts, repetition, flat faces without construction detail, missing mechanics, weak silhouettes. Rebuild instead of masking.
3. Model in layers: primary structure, secondary construction detail, tertiary surface detail; bevels, real thickness, joints, a little imperfection.
4. Materials: each real material behaves differently (stone, concrete, wood grain, painted and bare metal, glass with frame depth, soil, grass, foliage, water with depth and shoreline). Use the library in `src/city/materials.js` (`MAT.*`, `weather()`). Never plastic-looking.
5. Colour: rich natural greens, warm earthy browns, balanced stone and concrete, natural blue sky, controlled accents, warm sun with balanced shadows. Avoid neon, washed-out, flat, overly dark shadows. Same grading everywhere.
6. Lighting: inspect renderer settings before changing; do not stack post effects. (Current: no explicit tone mapping, OutputPass, half-float composer with MSAA, bloom and lens pass per mood, PCF shadows.)
7. Tools: Three.js, procedural geometry, instancing; Blender MCP or GLB only when needed; no new dependencies.
8. Loop per location: screenshot, find weak assets, plan, rebuild, screenshot, compare, repeat. Score separately: accuracy, geometry, silhouette, materials, textures, integration, lighting, direction. Do not score high just because there are more details.
9. Priority order: landmarks, buildings, vehicles, rides, trees, roads and pavement, street furniture, final polish.
10. Keep interactions, camera and navigation working. Work autonomously; keep PROGRESS.md current (done, weak, references, QA, issues, next).
11. No Chinese-style motifs (user rejected them). Reference images show quality bar only, not objects to copy.
12. Desktop only: no mobile or phone version (owner, 2026-12-18). Design and check the UI at 1280 x 720 and wider.

## Tooling notes
- Vite dev server port 5175; `window.__w = {renderer, scene, look}`; `look([pos],[target],fov)`; add `quiet` class to body to hide UI. Wait ~25 s after edits (hot reload).
- macOS sed breaks on multiline: use Python for edits.

## Online reference research protocol (added 2026-12-09)
- Never rely only on AI-generated references. Use real photography, architectural documentation, Google Maps / Street View where available (viewing only; do not scrape restricted map imagery or redistribute copyrighted photographs), professional environment art, and good material libraries.
- Sources: Poly Haven (polyhaven.com), ambientCG (ambientcg.com), Blender Manual, Three.js docs.
- For every downloaded asset: record the original source; verify the licence; check resolution and quality; inspect topology, UVs, normals and material setup; check it matches the project's art direction; optimise before integrating. Do not download things just because they look impressive.
- Downloads need the user's explicit yes first (state file name, source, size).
