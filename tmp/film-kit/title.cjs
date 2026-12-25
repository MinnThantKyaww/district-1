// title.cjs <kit> <out.png> <title> <line>: a film title in the same look as the others (1920x1080, see-through)
const [,, kit, out, a, b] = process.argv; const { chromium } = require(kit + '/node_modules/playwright-core');
(async () => {
  const br = await chromium.launch({ channel: 'msedge' }), p = await br.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.route('http://localhost:5175/title-page', r => r.fulfill({ contentType: 'text/html', body: `<meta charset=utf-8><link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Inter:wght@500&display=block"><style>
  @font-face{font-family:'Bodoni Moda';src:url('/fonts/BodoniModa-latin-ext.woff2');font-weight:400 900;unicode-range:U+0100-02BA,U+0300-0330,U+1E00-1EFF}
  @font-face{font-family:'Bodoni Moda';src:url('/fonts/BodoniModa-latin.woff2');font-weight:400 900;unicode-range:U+0000-00FF,U+2000-206F}
  @font-face{font-family:'Title';src:url('/fonts/NotoSerifDisplay.ttf');font-weight:100 900;font-stretch:62.5% 100%}
  body{margin:0;background:transparent;color:#fffaf0}div{position:absolute;left:112px;white-space:nowrap;text-shadow:0 2px 10px #0008,0 0 60px #000a}
  #a{font:450 66px/1 Title;top:889px;letter-spacing:.015em}#b{font:500 26px/1 Inter;top:976px;left:114px;letter-spacing:.06em}</style><div id=a></div><div id=b></div>` }));
  await p.goto('http://localhost:5175/title-page'); await p.evaluate(([a, b]) => { document.getElementById('a').textContent = a; document.getElementById('b').textContent = b; }, [a, b]);
  await p.evaluate(() => Promise.all([document.fonts.load('500 70px Title'), document.fonts.load('500 26px Inter')]).then(() => document.fonts.ready)); await p.waitForTimeout(500);
  await p.screenshot({ path: out, omitBackground: true }); await br.close(); console.log('ok', out);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
