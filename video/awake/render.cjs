// node video/awake/render.cjs --layout tall|wide --out file.mp4 [--audio a.wav] [--from 0 --to 975]
// node video/awake/render.cjs --layout tall --stills 0.5,3.3 --dir some/folder
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const layout = arg('layout', 'tall');

(async () => {
  const [W, H] = layout === 'tall' ? [1080, 1350] : [1920, 1080];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await page.goto(`${arg('base', 'http://localhost:5173')}/video/awake/scene.html?layout=${layout}`);
  const t0 = Date.now();
  while (!(await page.evaluate(() => window.ready === true))) {
    if (Date.now() - t0 > 90000) throw new Error('scene never became ready: ' + errs.join('; '));
    await new Promise((r) => setTimeout(r, 200));
  }
  const { fps, frames } = await page.evaluate(() => ({ fps: film.fps, frames: film.frames }));
  const stills = arg('stills');
  if (stills) {
    const dir = arg('dir', 'video/out/stills');
    fs.mkdirSync(dir, { recursive: true });
    for (const t of stills.split(',').map(Number)) {
      await page.evaluate((i) => film.to(i), Math.round(t * fps));
      await page.screenshot({ path: path.join(dir, `${layout}-${t.toFixed(2)}.png`) });
      console.log(t, JSON.stringify(await page.evaluate(() => film.state())));
    }
  } else {
    const from = +arg('from', 0), to = Math.min(+arg('to', frames), frames);
    const out = arg('out'), audio = arg('audio');
    const a = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-'];
    if (audio) a.push('-i', audio);
    a.push('-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', arg('preset', 'slow'), '-crf', arg('crf', '16'), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(fps));
    if (audio) a.push('-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-map', '0:v:0', '-map', '1:a:0');
    a.push('-movflags', '+faststart', out);
    const ff = spawn('ffmpeg', a, { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error(`ffmpeg ${c}`)) : res())));
    for (let i = from; i < to; i++) {
      await page.evaluate((f) => film.to(f), i);
      if (!ff.stdin.write(await page.screenshot({ type: 'png' }))) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 60 === 0) console.log(`${layout} ${i}/${to}`);
    }
    ff.stdin.end();
    await closed;
  }
  console.log(errs.length ? errs.join('\n') : 'no page errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
