# Saigon film kit

Makes the cinematic tour film of the game on this computer (Mac or Windows), with its graphics card. Needs Node 22 or newer, Google Chrome (or Edge on Windows), ffmpeg and Python. The finished film: `saigon-film.mp4` (Full HD) and `saigon-film-small.mp4` (for chat apps).

## Start
This folder must be at `<project>/tmp/film-kit`. In a terminal:

    cd <project>
    git pull origin main
    cd tmp/film-kit
    npm install
    node make-film.mjs check
    node make-film.mjs test
    node make-film.mjs all

- `npm install` downloads one package, `playwright-core` (it drives the Google Chrome you already have).
- `check` lists anything still missing, with the command that installs it (ffmpeg; Python with numpy and pillow).
- **4K:** after `test`, run `node film4k.mjs`, then `cut` with `K4=1` set (PowerShell: `$env:K4='1'; node make-film.mjs cut`). It needs a graphics card with about 10 GB. It makes `saigon-film-4k.mp4` as well as the two smaller files.
- `test` makes `test-pictures.png`. Look at it first: sharp, right places, no black buildings.
- `all` records the places, then the gameplay, then joins them with the transitions and music. If it stops, run it again: finished shots are kept.
- Keep the computer awake (Mac: `caffeinate -i node make-film.mjs all`), with other heavy apps closed. About 5 GB of free disk space is needed.

## For Claude Code on this computer
The cloud recording was stopped on 2026-12-25 with 8 of 27 places done. They are not in this kit: everything is recorded again here, so all shots have the same glass and light.
Run the steps above and look at the pictures at each step (`python3 sh.py sheet.png <shots>` makes a sheet of test pictures from `out/pre7`; finished frames are in `out/final/<shot>/`).
What the user asked for, all of it must be in the film:
- longer than the first film; places in District 1 and District 2; the lake near the glass house with its animals
- many night views from District 2 over to District 1; a high drone view from in front of the Galleria over Ba Son bridge; the view from the District 2 harbour
- the water moving under the mouse near the postcard island; the driver asleep on his bike; the Opera Residence pool
- gameplay at the end: choosing the rider, a full turn round the rider beside the bike, getting on, the jump over a car, a delivery
- cinematic transitions, camera moves and good sound. **No wind or whoosh sounds**: every quick transition has the same soft chime

Everything, the gameplay too, was filmed on Windows with a graphics card on 2026-12-25. If the riding goes wrong on a newer game version, fix `play-drive.js`.
Files: `shots3.py` camera paths · `cut.py` order, transitions, titles · `fx.py` the transitions · `music3.py` music and sound · `bursts.json` (optional) `{"24marina":[frames where a firework opens]}` adds soft booms.
`title.cjs` + `clean-titles.py` make a new title · `teasers.py` (not used now) cuts short game pieces for the start and the middle · `python photo.py <picture>` (optional) puts a photo at the very end; keep the photo itself out of git.
Do not commit this folder (`tmp` is ignored by git).
