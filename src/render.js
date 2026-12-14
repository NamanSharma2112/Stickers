import { hashString, createRandom } from './core/random.js';
import { INK, resolvePalette } from './core/palettes.js';
import { escapeXml } from './core/svg.js';
import { blob } from './packs/blob.js';
import { badge } from './packs/badge.js';
import { pixel } from './packs/pixel.js';
import { doodle } from './packs/doodle.js';

export const PACKS = { blob, badge, pixel, doodle };
export const PACK_IDS = Object.keys(PACKS);

/** The art lives in a 100×100 box; the margin leaves room for the die-cut border. */
export const VIEWBOX = [-8, -8, 116, 116];
const VB = VIEWBOX.join(' ');
const CUT = 9;

/**
 * Work out which sticker a set of options points at.
 * `sticker: "blob/12"` pins one; otherwise `name` picks deterministically.
 */
export function resolveSticker(opts = {}) {
  if (opts.sticker) {
    const [p, id] = String(opts.sticker).split('/');
    const num = Number.parseInt(id, 10);
    if (PACKS[p] && Number.isFinite(num)) return { pack: p, id: Math.abs(num) };
  }
  const seed = hashString(opts.name ?? 'peelpop');
  const pack = PACKS[opts.pack] ? opts.pack : PACK_IDS[seed % PACK_IDS.length];
  return { pack, id: hashString(`${pack}|${opts.name ?? 'peelpop'}`) % 1000000 };
}

/** Build the raw pieces of a sticker. Pure: no DOM needed. */
export function buildSticker(opts = {}) {
  const { pack, id } = resolveSticker(opts);
  const colors = resolvePalette(opts.palette);
  const rnd = createRandom(hashString(`${pack}:${id}:${colors.join('')}`));
  const parts = PACKS[pack].render(rnd, { colors, ink: opts.ink || INK, text: opts.text });
  return { ...parts, pack, id, key: `${pack}/${id}` };
}

/** White die-cut border drawn from the silhouette. */
export function backingMarkup(silhouette) {
  return `<g fill="#1d1a24" stroke="#1d1a24" stroke-width="${CUT + 1.6}" stroke-linejoin="round" stroke-linecap="round" opacity=".1">${silhouette}</g><g fill="#fff" stroke="#fff" stroke-width="${CUT}" stroke-linejoin="round" stroke-linecap="round">${silhouette}</g>`;
}

/** A soft shadow faked with stacked strokes, so the layer never needs a filter. */
export function shadowMarkup(silhouette) {
  return `<g fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><g stroke-width="${CUT + 10}" opacity=".18">${silhouette}</g><g stroke-width="${CUT + 5}" opacity=".3">${silhouette}</g><g stroke-width="${CUT}">${silhouette}</g></g>`;
}

/**
 * Render a static, self-contained SVG string. Works on the server, in workers and in Node.
 */
export function renderStickerSvg(opts = {}) {
  const s = buildSticker(opts);
  const size = Number(opts.size) || 96;
  const title = escapeXml(opts.title ?? opts.name ?? s.label);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB}" width="${size}" height="${size}" role="img" aria-label="${title}" data-sticker="${s.key}"><title>${title}</title>${backingMarkup(s.silhouette)}${s.art}</svg>`;
}

export function renderStickerDataUri(opts = {}) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderStickerSvg(opts))}`;
}

/** Keys for a pack, handy for galleries: listStickers('blob', 12) → ['blob/1', …]. */
export function listStickers(pack, count = 24, start = 1) {
  const p = PACKS[pack] ? pack : PACK_IDS[0];
  return Array.from({ length: count }, (_, i) => `${p}/${start + i}`);
}
