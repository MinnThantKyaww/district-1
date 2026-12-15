---
name: 1-area-qa
description: Full quality and error check of one area of the Saigon 3D world, ending in a plain checklist (done, note, open) of every building and thing in it. Checks console errors, frame rate and draw calls, each place at eye height in day, sunset and night, and number scans for things on roads, fused trees, flicker and sunk props. Use when the user says "check everything", "final check", "give me a checklist", "is this area finished", or before they move to the next side of the river.
---

# Area QA: check one area end to end and give a checklist

This skill looks for faults. It does not decorate. Fix with `1-scene-tidy` (errors) or `1-hifi-polish` (looks), then come back and tick the list. Read `docs/ART_DIRECTION.md` and the end of `PROGRESS.md` first (the LATER list says what is out of scope).

## 1. Fix the scope
Write down the area (which stretch, which side, front only or also sides and backs) and what is out of scope. Stay inside it. Anything outside goes on a "later" list, not into the work. Use the user's words for the scope; if two readings are possible, ask one question.

## 2. List every place
One line per building, apartment, venue and thing in the scope, in a fixed order (north to south). Find them from `src/city/*.js` headers, `VIEWS` in `src/city/main.js` (the named cameras) and `layout.js`. Give each a view name or a camera position. Save the list as `docs/CHECKLIST_<AREA>.md`.

## 3. Run the machine checks
- `npm run check` (all views, day, sunset, night). Needs: "no console errors", and a note of fps and draw calls per view. Headless fps swings 15 to 60 with machine load, so compare draw calls and triangles, and re-run a view before blaming it. Do not start a second copy while one runs.
- `npm run profile -- --view=<name>` for the heaviest meshes of a slow view.
- The scans in `.claude/skills/1-scene-tidy/references/scans.md` (road cover, tree spacing), plus these two (paste into `javascript_tool`, `window.__w` loaded):
  - flicker: drop rays down on a grid over the area with `firstHitOnly` off, and report hits on different meshes within 0.012 m of each other; then check each pair has a different `polygonOffsetFactor`, or is one mesh overlapping itself (fine).
  - sunk or floating: loop `InstancedMesh` instances in the area, report `y < -0.45` (sunk) and base above 1.2 m for things under 2.5 m tall (floating); butterflies, lights and boards are expected hits.
- Read a hit as a clue, not a verdict.

## 4. Look at every place
For each line of the list, take a shot at eye height and one from above, in day and night (sunset for places with a lot of light). Use `window.__w.look([x,y,z],[tx,ty,tz],fov)` and `document.body.classList.add('quiet')`; issue the look in the same batch as the screenshot, and wait 2 s, because the tour and the user's clicks move the camera. Check: shape and proportions, floating or sunk, clipping, flicker, glare and blown-out lights at night, unreadable signs, bare ground in front, bleached or black interiors, people or props in doorways and openings, trunks through fences. Compare with the real photos named in `PROGRESS.md` where there are some. Never tick a place you did not look at.

## 4b. Score the look (do not skip: errors are not quality)
Error checks only say nothing is broken. They do not say it is beautiful. For every place give a score 1 to 10 on: silhouette (setbacks, crown, podium, not one box), materials (real variety, not one flat texture), detail at eye height (shopfronts, balconies, signs, trims), light at night, and how it sits in its surroundings. Be strict: a box with a window texture is at most 4, a good silhouette with thin detail is 5 to 6, 7 or more needs real construction detail and good light. Say these are judged from screenshots, not measured. Anything under 6 goes on a "rebuild" list with the reason, and the reply lists them worst first. Then use `1-hifi-polish` (research 3+ real photos first) to fix the worst ones.

## 5. The checklist
Plain words, one line per place with its look score: `[x]` looked at and good (score 6 or more), `[~]` good with a note, `[ ]` open. For each give the view and the light you actually saw. Add sections: scans (what was run, the numbers), known and left, later list. Say plainly what was not looked at, what the scans cannot see (road edges, footways under buildings, clipping between two hand-built places, kerb ends), and that fps came from a headless browser.

## 6. Report and log
Reply in short, simple words with the checklist, then one next step. Add a dated entry to `PROGRESS.md` (what was checked, numbers, what is still weak). Ask before committing or deploying.

## What this skill cannot do
It cannot measure beauty or accuracy with a number: it is a person-style review of screenshots plus scans. It cannot test on a real phone or a real GPU. It does not replace looking at the live site after a deploy.
