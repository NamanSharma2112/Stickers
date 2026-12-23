import { createSticker, configure, listStickers, defineStickerElement, buildSticker, renderStickerSvg, PALETTES } from '../src/index.js';
import { createPal, CAST, MASCOTS, PUFFIES } from '../src/3d/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const narrow = matchMedia('(max-width:900px)').matches;
const small = matchMedia('(max-width:600px)').matches;

/* ---------- shared ---------- */

const pals = [];
let sound = false;
const pal = (target, o) => {
  const c = createPal(target, { sound, ...o });
  pals.push(c);
  return c;
};

defineStickerElement();

const toggle = $('#sound-toggle');
toggle.addEventListener('click', () => {
  sound = !sound;
  toggle.setAttribute('aria-pressed', String(sound));
  configure({ sound });
  for (const p of pals) p.update({ sound });
});

document.addEventListener('click', async (e) => {
  const b = e.target.closest('.copy');
  if (!b) return;
  const code = b.closest('.code').querySelector('pre');
  try {
    await navigator.clipboard.writeText(code.textContent);
    b.textContent = 'Copied';
  } catch {
    const r = document.createRange();
    r.selectNodeContents(code);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    b.textContent = 'Selected';
  }
  setTimeout(() => (b.textContent = 'Copy'), 1400);
});

for (const [id, size] of [['miso', 92], ['bao', 104], ['moss', 92]]) {
  const s = el('span');
  $('#bed').append(s);
  pal(s, { pal: id, size, enter: false }).feel('asleep', Infinity);
}

/* ---------- home ---------- */

const MOOD_LINE = {
  calm: 'Pop is minding its own business',
  curious: 'Pop has noticed you',
  happy: 'Pop is delighted',
  bliss: 'Pop is melting. Keep going',
  startled: 'Pop did not see that coming',
  grumpy: 'Pop would like some space',
  sleepy: 'Pop can barely keep its eyes open',
  yawn: 'Pop is yawning. It’s catching',
  asleep: 'Pop is asleep. Quietly now',
  dizzy: 'Pop sees two of you',
};

function initHome() {
  const star = pal($('#star'), { pal: 'pop', size: small ? 270 : 350 });
  star.el.addEventListener('peelpop:mood', (e) => ($('#mood').textContent = MOOD_LINE[e.detail.mood]));

  const line = $('#line');
  MASCOTS.filter((id) => id !== 'pop').forEach((id) => {
    const s = el('span');
    line.append(s);
    pal(s, { pal: id, size: 94 });
  });

  for (const s of $$('#feel [data-pal]')) {
    const c = pal(s, { pal: s.dataset.pal, size: 168 });
    if ('asleep' in s.dataset) c.feel('asleep', Infinity);
  }

  initSheet();

  const who = pal($('#who'), { pal: 'axel', size: 220 });
  let id = 'axel';
  let tab = 'html';
  const code = {
    html: () => `<script type="module">import "peelpop/3d/auto";</script>\n\n<peel-pal pal="${id}" size="220"></peel-pal>`,
    js: () => `import { createPal } from "peelpop/3d";\n\nconst ${id} = createPal("#slot", { pal: "${id}", size: 220 });\n${id}.feel("happy");`,
    react: () => `import { Pal } from "peelpop/3d/react";\n\n<Pal pal="${id}" size={220} onReact={() => console.log("boop")} />`,
  };
  const paint = () => ($('#snippet').textContent = code[tab]());
  for (const t of $$('#tabs .tab')) t.addEventListener('click', () => {
    tab = t.dataset.tab;
    $$('#tabs .tab').forEach((q) => q.setAttribute('aria-selected', String(q === t)));
    paint();
  });
  for (const k of ['axel', 'waddle', 'spike', 'bumble', 'nimbo', 'boo', 'crush', 'glaze']) {
    const b = el('button', { type: 'button', className: 'chip', textContent: CAST[k].name });
    b.setAttribute('aria-pressed', String(k === id));
    b.addEventListener('click', () => {
      id = k;
      $$('#pick .chip').forEach((q) => q.setAttribute('aria-pressed', String(q === b)));
      who.update({ pal: k });
      who.do('hop');
      paint();
    });
    $('#pick').append(b);
  }
  paint();
}

function initSheet() {
  const sheet = $('#sheet');
  // x, y are percentages of the sheet; s is size
  const wide = [
    ['3d', 'glaze', 4, 6, 150, 0], ['odds/toaster', '', 22, 10, 130, -6], ['3d', 'berry', 38, 4, 140, 0], ['odds/clock', '', 55, 9, 126, 7], ['3d', 'twink', 69, 5, 150, 0], ['odds/plane', '', 86, 12, 124, -4],
    ['odds/snail', '', 6, 40, 126, 4], ['3d', 'guac', 21, 38, 150, 0], ['badge/9', '', 40, 40, 124, -8], ['3d', 'crush', 54, 36, 150, 0], ['odds/kettle', '', 73, 40, 128, 6], ['3d', 'luna', 85, 42, 140, 0],
    ['3d', 'shroom', 3, 68, 145, 0], ['odds/umbrella', '', 21, 71, 126, 5], ['3d', 'sunny', 37, 69, 145, 0], ['odds/cassette', '', 55, 73, 126, -5], ['3d', 'duo', 69, 67, 150, 0], ['odds/bulb', '', 87, 72, 118, 7],
  ];
  const phone = [
    ['3d', 'glaze', 2, 2, 112, 0], ['odds/toaster', '', 36, 4, 100, -6], ['3d', 'berry', 67, 2, 108, 0], ['odds/snail', '', 3, 28, 98, 4], ['3d', 'crush', 34, 25, 112, 0], ['odds/clock', '', 69, 28, 98, 7],
    ['3d', 'guac', 2, 50, 112, 0], ['odds/kettle', '', 36, 52, 98, 6], ['3d', 'twink', 67, 50, 110, 0], ['odds/bulb', '', 5, 76, 96, -7], ['3d', 'duo', 35, 75, 108, 0], ['odds/cassette', '', 69, 77, 98, 5],
  ];
  const board = [];
  (small ? phone : wide).forEach(([k, id, x, y, size, rot], i) => {
    const s = el('span');
    s.style.left = `${x}%`;
    s.style.top = `${y}%`;
    sheet.append(s);
    const draggable = { bounds: '#sheet' };
    board.push(k === '3d' ? pal(s, { pal: id, size, draggable, sleep: false }) : createSticker(s, { sticker: k, size, rotate: rot, draggable, delay: i * 40, text: k.startsWith('badge') ? 'PEEL' : undefined }));
  });
  $('#tidy').addEventListener('click', () => board.forEach((b, i) => setTimeout(() => (b.reset ? b.reset() : b.moveTo(0, 0)), i * 25)));
}

/* ---------- library ---------- */

function initLibrary() {
  const big = $('#big');
  let current = null;
  let shown = null;
  let sel = null;

  const show = (item, tile) => {
    sel?.classList.remove('on');
    sel = tile;
    tile.classList.add('on');
    if (shown?.key === item.key) return;
    shown = item;
    current?.destroy();
    if (item.pal) current = pal(big, { pal: item.pal, size: narrow ? 70 : 230, sleep: false });
    else current = createSticker(big, { ...item.opts, size: narrow ? 62 : 190 });
    $('#i-name').textContent = item.name;
    $('#i-kind').textContent = item.kind;
    $('#i-bio').textContent = item.bio;
    $('#i-code').textContent = item.code;
    const moods = $('#i-moods');
    moods.replaceChildren();
    const chip = (t, f) => {
      const b = el('button', { type: 'button', className: 'chip', textContent: t });
      b.addEventListener('click', f);
      moods.append(b);
    };
    if (item.pal) {
      for (const [t, m] of [['Happy', 'happy'], ['Sulk', 'grumpy'], ['Yawn', 'yawn'], ['Sleep', 'asleep'], ['Dizzy', 'dizzy']]) chip(t, () => current.feel(m, 3200));
      chip(cap(CAST[item.pal].move), () => { current.feel('happy', 1500); current.do(CAST[item.pal].move); });
    } else chip('Do the trick', () => current.react());
  };

  const tile = (parent, item, size) => {
    const s = el('span');
    const t = el('div', { className: 'tile' }, s);
    if (item.caption !== false) t.append(el('span', { textContent: item.name }));
    parent.append(t);
    if (item.pal) pal(s, { pal: item.pal, size, enter: false });
    else createSticker(s, { ...item.opts, size, enter: false });
    s.addEventListener('peelpop:react', () => show(item, t));
    return t;
  };

  const PUFF_BIO = { crush: 'Wears its heart as its whole body.', twink: 'Practising for the sky.', glaze: 'Has a hole. Feels complete.', sunny: 'Best before noon.', berry: 'Not technically a berry. Touchy about it.', shroom: 'A fun guy, and tired of hearing it.', zest: 'Makes the same face you do.', duo: 'One of them does the talking.', guac: 'Costs extra.', petal: 'Loves you. Loves you not.', bolt: 'Three coffees in.', luna: 'Going through a phase.' };
  const palItem = (id) => ({ key: `3d/${id}`, pal: id, name: CAST[id].name, kind: cap(CAST[id].kind), bio: CAST[id].bio || PUFF_BIO[id], code: `<peel-pal pal="${id}" size="220"></peel-pal>` });

  let first;
  for (const id of MASCOTS) {
    const t = tile($('[data-grid=mascots]'), palItem(id), 108);
    first ||= t;
  }
  for (const id of PUFFIES) tile($('[data-grid=puffies]'), palItem(id), 108);
  for (const key of listStickers('odds', 99)) {
    const b = buildSticker({ sticker: key });
    tile($('[data-grid=odds]'), { key, name: b.label, kind: 'Odds & ends', bio: b.trait, opts: { sticker: key }, code: `<peel-sticker sticker="${key}" size="120"></peel-sticker>` }, 94);
  }

  const pals2 = $('#who-pal');
  for (const p of Object.keys(PALETTES)) pals2.append(el('option', { value: p, textContent: cap(p) }));
  const made = $('#made');
  const BIO = { blob: 'Squishy, watchful, easily pleased.', badge: 'Holographic. Tilt it.', pixel: 'Falls to bits when tapped, then recovers.', doodle: 'Drawn in marker, and never quite still.' };
  const make = () => {
    const name = $('#who-name').value.trim() || 'Someone';
    made.replaceChildren();
    for (const pack of ['blob', 'badge', 'pixel', 'doodle']) {
      const opts = { name, pack, palette: pals2.value };
      const safe = name.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      tile(made, { key: `${pack}|${name}|${pals2.value}`, name: cap(pack), kind: `Made from “${name}”`, bio: BIO[pack], opts, code: `<peel-sticker name="${safe}" pack="${pack}" palette="${pals2.value}"></peel-sticker>` }, 104);
    }
  };
  let wait;
  $('#who-name').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(make, 160); });
  pals2.addEventListener('change', make);
  const A = ['Ravi', 'Mei', 'Otis', 'Wren', 'Zadie', 'Tomás', 'Ines', 'Kofi', 'Noor', 'Juno'], B = ['Okafor', 'Lindqvist', 'Rao', 'Moreau', 'Tanaka', 'Bell', 'Costa', 'Ferro'];
  $('#shuffle').addEventListener('click', () => {
    $('#who-name').value = `${A[(Math.random() * A.length) | 0]} ${B[(Math.random() * B.length) | 0]}`;
    make();
  });
  make();
  show(palItem('pop'), first);

  // Sandboxed previews block downloads, so don't offer one there
  $('#i-save').hidden = window.origin === 'null' || /claude/.test(location.hostname);
  $('#i-save').addEventListener('click', () => {
    const base = shown.name.toLowerCase().replace(/\W+/g, '-');
    if (shown.pal) current.snapshot(1024)?.toBlob((b) => save(b, `${base}.png`));
    else save(new Blob([renderStickerSvg({ ...shown.opts, size: 512 })], { type: 'image/svg+xml' }), `${base}.svg`);
  });
}

function save(blob, name) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- docs ---------- */

function initDocs() {
  for (const t of $$('table.stack')) {
    const heads = [...t.rows[0].cells].map((c) => c.textContent);
    for (const row of [...t.rows].slice(1)) [...row.cells].forEach((c, i) => (c.dataset.l = heads[i] || ''));
  }
  for (const d of $$('[data-demo]')) createSticker(d, JSON.parse(d.dataset.demo));
  $('#pal-list').textContent = `Mascots: ${MASCOTS.join(', ')}. Puffy: ${PUFFIES.join(', ')}.`;
  const box = $('#mood-demo');
  const c = pal(box.firstElementChild, { pal: 'miso', size: 200, sleep: false });
  for (const m of ['happy', 'bliss', 'startled', 'grumpy', 'yawn', 'asleep', 'dizzy']) {
    const b = el('button', { type: 'button', className: 'chip', textContent: m });
    b.addEventListener('click', () => c.feel(m, 3000));
    $('.moods', box).append(b);
  }
  $('#doc-palettes').innerHTML = Object.entries(PALETTES).map(([id, cols]) => `<div><span class="sw">${cols.map((q) => `<span style="background:${q}"></span>`).join('')}</span>${id}</div>`).join('');
  const links = $$('.toc a');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) for (const l of links) l.classList.toggle('on', l.getAttribute('href') === `#${e.target.id}`);
  }, { rootMargin: '-20% 0px -70% 0px' });
  for (const s of $$('.doc section')) io.observe(s);
  const log = $('#event-log');
  for (const type of ['react', 'dragstart', 'drop']) {
    $('#event-demo').addEventListener(`peelpop:${type}`, (e) => {
      log.textContent = `peelpop:${type}  ${JSON.stringify(e.detail)}\n${log.textContent}`.split('\n').slice(0, 5).join('\n');
    });
  }
}

({ home: initHome, library: initLibrary, docs: initDocs })[document.body.dataset.page]?.();
