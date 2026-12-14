# Reference research and screenshot capture

## Sources, in order of trust
1. References the user gives: Maps links and listing photos, their own photos, TikTok or YouTube links. The user has been to the place, so their correction beats any source.
2. Map pins converted to world coordinates. In this repo the formula is `x = (lon - 106.7095) * 109400`, `z = (10.78 - lat) * 110574`, plus the site's local frame. A pin gives the point, not the footprint or the facing direction.
3. Short videos. These are the best source for layout, because the camera walks through the space.
4. Web search for articles and listings. These are often thin; state it when a search finds nothing.

Only view pages the user asked you to open or that come from your own search. Do not scrape restricted map imagery.

## Scrubbing a video frame by frame (built-in browser pane)
Autoplay screenshots skip most of the content, and the TikTok feed can jump to another clip, so seek directly:

```js
// run once in the video tab
window.sk = async t => { const v = document.querySelector('video'); v.pause(); v.muted = true;
  v.currentTime = t; await new Promise(r => v.addEventListener('seeked', r, { once: true }));
  await new Promise(r => setTimeout(r, 300)); return t; };
document.querySelector('video').duration
```

Then batch `sk(t)` with a zoom on the video region every 1.5–2 s across the whole duration. The tab must be in front, or screenshots time out. If the page title changes to another clip, navigate back to the URL and continue.

For each frame, note:
- what the camera is looking at
- which landmark is behind it, which tells you the facing direction
- materials, colours, sign text, furniture and lighting

## Scene screenshots (this repo)

```js
for (let i = 0; i < 80 && !window.__w; i++) await new Promise(r => setTimeout(r, 500));
document.body.classList.add('quiet');
const w = window.__w, P = { x: 77.1, z: 351.4 };            // example: Waterbus pier frame
const W = (x, z) => [P.x + 0.947 * x - 0.321 * z, P.z + 0.321 * x + 0.947 * z]; // local -> world
const c = W(-10, 14), t = W(3, 24);
w.look([c[0], 1.7, c[1]], [t[0], 2.6, t[1]], 62);            // eye level ~1.7 m
```

To change the mood, click the Day, Sunset or Night buttons:

```js
[...document.querySelectorAll('button')].find(b => /sunset/i.test(b.textContent + b.title)).click()
```

Read console errors after every reload. A stuck loading screen usually means a crash during the build, often from merging an empty geometry list or using an undefined variable.

## Google Images (works when Wikimedia has no photos)
1. Navigate the browser pane to `https://www.google.com/search?q=<specific+words>&tbm=isch`.
2. Take a screenshot, click one result: a side panel opens with a large picture and the source page. Use the panel's Next arrow, or click other results, to get 3 or more angles (front, side, in use, close-up).
3. Write what you saw in the spec (proportions, parts, materials, colours, how it is mounted), and note each source page name for `PROGRESS.md`.
4. Reference only: no downloads, no use as textures. No sign-in, no CAPTCHA.
Worked example: `line array speakers concert stage hanging flown and ground stack delay tower` gave the curved J-shaped flown arrays used for the Riverstage speaker hangs.

If Google shows a CAPTCHA, do not solve it: use Bing Images (`https://www.bing.com/images/search?q=<words>`; click a result to open the large viewer, arrows for other angles). Worked example: `fireworks launch barge mortar racks river daytime` gave the Flickr and Getty photos used for the launch barges.
