# Brief: action buttons for District 1

A concept brief, not a design. It says which buttons the game needs. How they look is up to you: be creative, try ideas, and make them feel like a real game.

## The idea

District 1 is a 3D world of Saigon around the Ba Son bridge. You fly a drone over it, walk the riverside, ride a bike, or float on the river, in day, evening or night. The buttons should feel like a game's controls: fun, quick to read, satisfying to press. They should not look like a website.

Start from the current flat style (dark glass, lime for the chosen or main action, slanted italic buttons). The owner likes it as a base. A heavy "game lobby" look (big picture cards, thick outlines, chunky plates) was tried and felt dull, so keep it light and clean.

## Buttons we need

1. **Mode switch: Drone, Walk, Bike, River.** The main control: how you move through the world. It must always be clear which mode is on.
2. **Time of day: Day, Evening, Night.** Changes the light of the whole world.
3. **Places.** Jump to a spot (bridge, park, pier, café…). Only places that suit the current mode are shown.
4. **Next view and Back.** Step through the places one by one.
5. **Take the tour.** Starts an automatic tour through the places; press again to stop.
6. **Help (?).** Shows the controls for the current mode.
7. **Hide UI (Aa).** Hides everything for a clean view or a screenshot; press again to bring it back.

Not buttons, but they sit with them and should match:
- **Key prompts** for the current mode (for example W to pedal, Shift to sprint, drag to look).
- **Speed gauge** while riding the bike.
- **Altitude** while flying the drone.
- **Compass** at the top.
- **Place title** for where you are: the big title with its sub-text on the right. The owner likes it as it is: **do not change it** (not its place, size or style).

## Limits

- Desktop only. No phone layout.
- Text must stay readable on bright day skies and dark night skies.
- Don't hide the world: the buttons sit at the edges.
- Keep the existing ids and `data-mode`, `data-light` and `data-view` attributes in `index.html`; the code in `src/city/main.js` uses them.
- No new npm packages, downloaded fonts or images without asking the owner. No real brand logos.
- Read `CLAUDE.md` first. When done: `npx vite build` passes, check it in the browser (`npm run dev`) in day, evening and night, and add a short dated note at the end of `PROGRESS.md`.
