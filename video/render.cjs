// Usage:
//   node video/render.cjs --layout wide|square --out file.mp4 [--audio video/out/audio.wav]
//   node video/render.cjs --layout wide --stills 0.5,3.3,5.5 --dir video/out/stills
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const layout = arg('layout', 'wide');
const W = layout === 'square' ? 1080 : 1920;
const H = 1080;
const FPS = 60;
const SECS = 8;
const base = arg('base', 'http://localhost:5173');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await page.goto(`${base}/video/scene.html?layout=${layout}`);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 30000 });

  const stills = arg('stills');
  if (stills) {
    const dir = arg('dir', 'video/out/stills');
    fs.mkdirSync(dir, { recursive: true });
    for (const t of stills.split(',').map(Number)) {
      await page.evaluate((x) => window.draw(x), t);
      await page.screenshot({ path: path.join(dir, `${layout}-${t.toFixed(2)}.png`) });
    }
    console.log(errs.join('\n') || 'no errors');
    await browser.close();
    return;
  }

  const out = arg('out', `video/out/peelpop-${layout}.mp4`);
  const audio = arg('audio');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-'];
  if (audio) args.push('-i', audio);
  args.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(FPS));
  if (audio) args.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-map', '0:v:0', '-map', '1:a:0');
  args.push('-movflags', '+faststart', out);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('close', (c) => (c ? rej(new Error(`ffmpeg ${c}`)) : res())); });
  const N = FPS * SECS;
  for (let i = 0; i < N; i++) {
    await page.evaluate((t) => window.draw(t), i / FPS);
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`frame ${i}/${N}`);
  }
  ff.stdin.end();
  await done;
  console.log(errs.join('\n') || 'no page errors', '->', out);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
