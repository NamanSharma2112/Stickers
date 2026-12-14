import { createSticker, configure, renderStickerSvg, listStickers, PACKS, PACK_IDS, PALETTES, playSound } from '../src/index.js';
import { defineStickerElement } from '../src/element.js';

defineStickerElement();

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const NAMES = ['Ada Lovelace', 'Grace Hopper', 'Linus', 'Maria Mitchell', 'Katherine', 'Alan', 'Hedy', 'Margaret', 'Tim', 'Radia', 'Frances', 'Ken', 'Barbara', 'Dennis', 'Annie', 'Guido', 'Yukihiro', 'Brendan', 'Sophie', 'Jun', 'Priya', 'Mateo', 'Zainab', 'Oskar'];
const PACK_BG = { blob: 'var(--rose)', badge: 'var(--lilac)', pixel: 'var(--sky)', doodle: 'var(--mint)' };

/* ---------- shared: logo, sound, copy ---------- */

const logo = $('[data-logo]');
if (logo) createSticker(logo, { sticker: 'blob/41', size: 44, tilt: 22, enter: false, label: 'Peelpop' });

let soundOn = false;
try {
  soundOn = localStorage.getItem('peelpop-sound') === '1';
} catch {
  /* storage blocked */
}
const soundBtn = $('#sound-toggle');
const setSound = (on) => {
  soundOn = on;
  configure({ sound: on, haptics: on });
  soundBtn?.setAttribute('aria-pressed', String(on));
  try {
    localStorage.setItem('peelpop-sound', on ? '1' : '0');
  } catch {
    /* ignore */
  }
};
setSound(soundOn);
soundBtn?.addEventListener('click', () => {
  setSound(!soundOn);
  if (soundOn) playSound('pop');
});

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.appendChild(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  if (soundOn) playSound('pop', 1.2);
  if (!btn) return;
  const label = btn.dataset.label || btn.textContent;
  btn.dataset.label = label;
  btn.textContent = 'Copied';
  btn.classList.add('done');
  clearTimeout(btn._t);
  btn._t = setTimeout(() => {
    btn.textContent = label;
    btn.classList.remove('done');
  }, 1400);
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.copy');
  if (!btn || btn.id === 'pg-copy') return;
  const text = btn.dataset.copy ?? btn.closest('.code')?.querySelector('pre')?.textContent ?? '';
  copyText(text, btn);
});

let toastT;
function toast(msg) {
  let t = $('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
  }
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 1600);
}

function download(name, data, type) {
  const url = typeof data === 'string' && data.startsWith('data:') ? data : URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (!url.startsWith('data:')) setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function svgToPng(svg, size, cb) {
  const img = new Image();
  const scale = 2;
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = c.height = size * scale;
    c.getContext('2d').drawImage(img, 0, 0, size * scale, size * scale);
    cb(c.toDataURL('image/png'));
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/* ---------- home ---------- */

function initHome() {
  // Board in the hero
  const board = $('#board');
  const wide = () => matchMedia('(min-width: 901px)').matches;
  const SPOTS = [
    { sticker: 'blob/41', x: 58, y: 16, size: 188, r: -6 },
    { sticker: 'badge/9', x: 79, y: 9, size: 162, r: 8 },
    { sticker: 'pixel/12', x: 87, y: 44, size: 140, r: -4 },
    { sticker: 'doodle/5', x: 67, y: 50, size: 160, r: 10 },
    { sticker: 'blob/7', x: 53, y: 66, size: 150, r: 4 },
    { sticker: 'badge/2', x: 79, y: 72, size: 130, r: -12 },
    { sticker: 'doodle/11', x: 93, y: 80, size: 115, r: 6 },
    { sticker: 'pixel/3', x: 94, y: 14, size: 105, r: 3 },
    { sticker: 'blob/18', x: 70, y: 28, size: 115, r: -10 },
    { sticker: 'doodle/2', x: 40, y: 88, size: 108, r: -8 },
  ];
  const MOBILE = [
    { x: 6, y: 6 }, { x: 52, y: 4 }, { x: 74, y: 40 }, { x: 30, y: 38 }, { x: 4, y: 52 },
    { x: 54, y: 70 }, { x: 80, y: 6 }, { x: 22, y: 76 }, { x: 4, y: 26 }, { x: 80, y: 76 },
  ];
  let ctrls = [];
  const build = () => {
    ctrls.forEach((c) => c.destroy());
    board.innerHTML = '';
    const isWide = wide();
    ctrls = SPOTS.map((s, i) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      const pos = isWide ? s : MOBILE[i];
      const size = isWide ? s.size : Math.round(s.size * 0.68);
      slot.style.left = `calc(${pos.x}% - ${isWide ? size / 2 : 0}px)`;
      slot.style.top = `calc(${pos.y}% - ${isWide ? size / 2 : 0}px)`;
      board.appendChild(slot);
      return createSticker(slot, { sticker: s.sticker, size, rotate: s.r, draggable: { bounds: board.closest('.hero') }, delay: 120 + i * 70 });
    });
  };
  build();
  let lastWide = wide();
  addEventListener('resize', () => {
    if (wide() !== lastWide) {
      lastWide = wide();
      build();
    }
  });
  const hint = $('#hint');
  const placeHint = () => {
    hint.style.display = wide() ? '' : 'none';
    hint.style.left = '41%';
    hint.style.top = '10%';
  };
  placeHint();
  addEventListener('resize', placeHint);
  board.addEventListener('peelpop:dragstart', () => hint.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }), { once: true });

  // Feature demos
  for (const el of $$('[data-demo]')) {
    createSticker(el, { sticker: el.dataset.demo, size: Number(el.dataset.size) || 140, draggable: el.hasAttribute('data-drag') ? { bounds: el.closest('.feature') } : false });
  }

  initPlayground();

  // Pack strips
  $('#packs').innerHTML = PACK_IDS.map((id) => `<div class="pack-row" style="background:${PACK_BG[id]}"><div><h3>${PACKS[id].label}</h3><p>${PACKS[id].description}</p><a class="go" href="library.html#${id}">See all ${PACKS[id].label.toLowerCase()} →</a></div><div class="pack-strip" data-strip="${id}"></div></div>`).join('');
  for (const strip of $$('[data-strip]')) {
    for (const key of listStickers(strip.dataset.strip, 8, 20)) {
      const s = document.createElement('peel-sticker');
      s.setAttribute('sticker', key);
      s.setAttribute('size', '78');
      strip.appendChild(s);
    }
  }

  // Footer wall
  const wall = $('#foot-wall');
  NAMES.slice(0, 12).forEach((n, i) => {
    const s = document.createElement('span');
    wall.appendChild(s);
    createSticker(s, { name: n, size: 52, delay: i * 40, tilt: 24 });
  });
}

/* ---------- playground ---------- */

function initPlayground() {
  const state = { name: 'Maria Mitchell', pack: 'auto', palette: 'candy', size: 200, text: '', draggable: true, motion: true, tab: 'html' };
  const stage = $('#pg-stage');
  const packs = [['auto', 'Auto'], ...PACK_IDS.map((id) => [id, PACKS[id].label])];
  $('#pg-pack').innerHTML = packs.map(([id, label]) => `<button type="button" data-pg-pack="${id}" aria-pressed="${id === state.pack}">${label}</button>`).join('');
  $('#pg-palette').innerHTML = Object.entries(PALETTES).map(([id, cols]) => `<button type="button" class="swatch" data-pal="${id}" aria-pressed="${id === state.palette}" aria-label="${id} palette" title="${id}">${cols.map((c) => `<span style="background:${c}"></span>`).join('')}</button>`).join('');

  const opts = () => ({
    name: state.name || 'peelpop',
    pack: state.pack,
    palette: state.palette,
    size: state.size,
    text: state.text || undefined,
    draggable: state.draggable ? { bounds: $('#pg-sheet') } : false,
    motion: state.motion ? 'auto' : 'off',
  });

  const ctrl = createSticker(stage, { ...opts(), delay: 100 });
  let pending = 0;

  const code = () => {
    const o = opts();
    const attrs = [`name="${esc(o.name)}"`];
    if (o.pack !== 'auto') attrs.push(`pack="${o.pack}"`);
    if (o.text) attrs.push(`text="${esc(o.text)}"`);
    if (o.palette !== 'candy') attrs.push(`palette="${o.palette}"`);
    attrs.push(`size="${o.size}"`);
    if (state.draggable) attrs.push('draggable');
    if (!state.motion) attrs.push('motion="off"');
    const props = [`name=${JSON.stringify(o.name)}`];
    if (o.pack !== 'auto') props.push(`pack="${o.pack}"`);
    if (o.text) props.push(`text=${JSON.stringify(o.text)}`);
    if (o.palette !== 'candy') props.push(`palette="${o.palette}"`);
    props.push(`size={${o.size}}`);
    if (state.draggable) props.push('draggable');
    if (!state.motion) props.push('motion="off"');
    const lines = [`  name: ${JSON.stringify(o.name)},`];
    if (o.pack !== 'auto') lines.push(`  pack: "${o.pack}",`);
    if (o.text) lines.push(`  text: ${JSON.stringify(o.text)},`);
    if (o.palette !== 'candy') lines.push(`  palette: "${o.palette}",`);
    lines.push(`  size: ${o.size},`);
    if (state.draggable) lines.push('  draggable: true,');
    if (!state.motion) lines.push('  motion: "off",');
    return {
      html: `<peel-sticker ${attrs.join(' ')}></peel-sticker>`,
      react: `<Sticker ${props.join(' ')} />`,
      js: `createSticker("#slot", {\n${lines.join('\n')}\n});`,
    }[state.tab];
  };

  const sync = () => {
    ctrl.update(opts());
    $('#pg-key').textContent = ctrl.sticker;
    $('#pg-code').textContent = code();
    $('#pg-size-v').textContent = `${state.size}px`;
    $('#pg-text-field').hidden = ctrl.pack !== 'badge';
    for (const b of $$('#pg-pack button')) b.setAttribute('aria-pressed', String(b.dataset.pgPack === state.pack));
    for (const b of $$('#pg-palette button')) b.setAttribute('aria-pressed', String(b.dataset.pal === state.palette));
  };
  const soon = () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(sync);
  };

  $('#pg-name').addEventListener('input', (e) => {
    state.name = e.target.value;
    soon();
  });
  $('#pg-shuffle').addEventListener('click', () => {
    let n;
    do n = NAMES[Math.floor(Math.random() * NAMES.length)];
    while (n === state.name);
    state.name = n;
    $('#pg-name').value = n;
    ctrl.reset();
    sync();
    ctrl.react();
  });
  $('#pg-pack').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pg-pack]');
    if (!b) return;
    state.pack = b.dataset.pgPack;
    sync();
  });
  $('#pg-palette').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pal]');
    if (!b) return;
    state.palette = b.dataset.pal;
    sync();
  });
  $('#pg-text').addEventListener('input', (e) => {
    state.text = e.target.value;
    soon();
  });
  $('#pg-size').addEventListener('input', (e) => {
    state.size = Number(e.target.value);
    soon();
  });
  $('#pg-drag').addEventListener('change', (e) => {
    state.draggable = e.target.checked;
    if (!state.draggable) ctrl.reset();
    sync();
  });
  $('#pg-motion').addEventListener('change', (e) => {
    state.motion = e.target.checked;
    sync();
  });
  $('#pg-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    state.tab = b.dataset.tab;
    for (const t of $$('#pg-tabs button')) t.setAttribute('aria-selected', String(t === b));
    sync();
  });
  $('#pg-copy').addEventListener('click', (e) => copyText(code(), e.currentTarget));
  const fileName = () => `${(state.name || 'sticker').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.`;
  $('#pg-svg').addEventListener('click', () => {
    download(`${fileName()}svg`, renderStickerSvg(opts()), 'image/svg+xml');
    toast('SVG saved');
  });
  $('#pg-png').addEventListener('click', () => {
    svgToPng(renderStickerSvg(opts()), state.size, (url) => {
      download(`${fileName()}png`, url);
      toast('PNG saved');
    });
  });
  sync();
}

/* ---------- library ---------- */

function initLibrary() {
  const state = { palette: 'candy', name: '', counts: Object.fromEntries(PACK_IDS.map((id) => [id, 24])), filter: 'all' };
  const root = $('#lib');
  $('#lib-palette').innerHTML = Object.entries(PALETTES).map(([id, cols]) => `<button type="button" class="swatch" data-pal="${id}" aria-pressed="${id === state.palette}" aria-label="${id} palette" title="${id}">${cols.map((c) => `<span style="background:${c}"></span>`).join('')}</button>`).join('');
  $('#lib-filter').innerHTML = [['all', 'All packs'], ...PACK_IDS.map((id) => [id, PACKS[id].label])].map(([id, l]) => `<button type="button" data-filter="${id}" aria-pressed="${id === 'all'}">${l}</button>`).join('');

  const ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>';
  const ICON_DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>';
  let ctrls = [];

  const keysFor = (id) => {
    const count = state.counts[id];
    if (!state.name) return listStickers(id, count);
    return Array.from({ length: count }, (_, i) => ({ name: i ? `${state.name} ${i}` : state.name, pack: id }));
  };

  const render = () => {
    ctrls.forEach((c) => c.destroy());
    ctrls = [];
    const ids = state.filter === 'all' ? PACK_IDS : [state.filter];
    root.innerHTML = ids.map((id) => `<section class="lib-pack" id="${id}" aria-labelledby="h-${id}"><header><div><h2 id="h-${id}">${PACKS[id].label}</h2><p class="muted">${PACKS[id].description}</p></div><button class="btn sm alt" type="button" data-sheet="${id}">Download sheet</button></header><div class="grid" data-grid="${id}"></div><div class="more"><button class="btn sm" type="button" data-more="${id}">Show 24 more</button></div></section>`).join('');
    for (const id of ids) {
      const grid = $(`[data-grid="${id}"]`);
      keysFor(id).forEach((k, i) => {
        const cell = document.createElement('div');
        cell.className = 'cell';
        const slot = document.createElement('span');
        cell.appendChild(slot);
        const o = typeof k === 'string' ? { sticker: k } : k;
        const c = createSticker(slot, { ...o, palette: state.palette, size: 104, delay: (i % 12) * 35 });
        ctrls.push(c);
        const key = c.sticker;
        cell.insertAdjacentHTML('beforeend', `<span class="cell-key">${key}</span><span class="cell-act"><button type="button" data-copykey="${key}" aria-label="Copy key ${key}" title="Copy key">${ICON_COPY}</button><button type="button" data-dl="${key}" aria-label="Download ${key} as SVG" title="Download SVG">${ICON_DL}</button></span>`);
        grid.appendChild(cell);
      });
    }
  };

  root.addEventListener('click', (e) => {
    const copy = e.target.closest('[data-copykey]');
    if (copy) {
      copyText(`<peel-sticker sticker="${copy.dataset.copykey}"${state.palette !== 'candy' ? ` palette="${state.palette}"` : ''}></peel-sticker>`);
      toast(`Copied ${copy.dataset.copykey}`);
      return;
    }
    const dl = e.target.closest('[data-dl]');
    if (dl) {
      download(`${dl.dataset.dl.replace('/', '-')}.svg`, renderStickerSvg({ sticker: dl.dataset.dl, palette: state.palette, size: 256 }), 'image/svg+xml');
      toast('SVG saved');
      return;
    }
    const more = e.target.closest('[data-more]');
    if (more) {
      state.counts[more.dataset.more] += 24;
      const y = scrollY;
      render();
      scrollTo(0, y);
      return;
    }
    const sheet = e.target.closest('[data-sheet]');
    if (sheet) {
      const id = sheet.dataset.sheet;
      const keys = keysFor(id);
      const cols = 6;
      const cell = 140;
      const rows = Math.ceil(keys.length / cols);
      const body = keys.map((k, i) => {
        const o = typeof k === 'string' ? { sticker: k } : k;
        const svg = renderStickerSvg({ ...o, palette: state.palette, size: 120 }).replace('<svg ', `<svg x="${(i % cols) * cell + 10}" y="${Math.floor(i / cols) * cell + 10}" `);
        return svg;
      }).join('');
      download(`peelpop-${id}-sheet.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}" viewBox="0 0 ${cols * cell} ${rows * cell}"><rect width="100%" height="100%" fill="#ffffff"/>${body}</svg>`, 'image/svg+xml');
      toast('Sheet saved');
    }
  });

  $('#lib-palette').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pal]');
    if (!b) return;
    state.palette = b.dataset.pal;
    for (const x of $$('#lib-palette button')) x.setAttribute('aria-pressed', String(x === b));
    render();
  });
  $('#lib-filter').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (!b) return;
    state.filter = b.dataset.filter;
    for (const x of $$('#lib-filter button')) x.setAttribute('aria-pressed', String(x === b));
    render();
  });
  let t;
  $('#lib-name').addEventListener('input', (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      state.name = e.target.value.trim();
      render();
    }, 250);
  });
  render();
  if (location.hash) $(location.hash)?.scrollIntoView();

  const heads = $('#lib-head');
  ['blob/7', 'badge/9', 'pixel/12', 'doodle/5'].forEach((k, i) => {
    const s = document.createElement('span');
    heads.appendChild(s);
    createSticker(s, { sticker: k, size: 84, rotate: [-8, 6, -4, 10][i], draggable: { bounds: heads.closest('.page-head') }, delay: i * 90 });
  });
}

/* ---------- docs ---------- */

function initDocs() {
  for (const t of $$('table.stack')) {
    const heads = [...t.rows[0].cells].map((c) => c.textContent);
    for (const row of [...t.rows].slice(1)) [...row.cells].forEach((c, i) => (c.dataset.l = heads[i] || ''));
  }
  for (const el of $$('[data-demo]')) {
    const o = JSON.parse(el.dataset.demo);
    createSticker(el, o);
  }
  const pal = $('#doc-palettes');
  if (pal) pal.innerHTML = Object.entries(PALETTES).map(([id, cols]) => `<div><span class="sw">${cols.map((c) => `<span style="background:${c}"></span>`).join('')}</span>${id}</div>`).join('');
  const links = $$('.toc a');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      for (const l of links) l.classList.toggle('on', l.getAttribute('href') === `#${e.target.id}`);
    }
  }, { rootMargin: '-20% 0px -70% 0px' });
  for (const s of $$('.doc section')) io.observe(s);
  const log = $('#event-log');
  if (log) {
    const demo = $('#event-demo');
    for (const type of ['react', 'dragstart', 'drop']) {
      demo.addEventListener(`peelpop:${type}`, (e) => {
        log.textContent = `peelpop:${type}  ${JSON.stringify(e.detail)}\n${log.textContent}`.split('\n').slice(0, 5).join('\n');
      });
    }
  }
}

const page = document.body.dataset.page;
if (page === 'home') initHome();
if (page === 'library') initLibrary();
if (page === 'docs') initDocs();
