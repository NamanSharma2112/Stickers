import { n, polygonPath, smoothClosedPath, shade, luminance, escapeXml } from '../core/svg.js';
import { pickPair } from '../core/palettes.js';

const WORDS = ['WOW', 'YAY', 'NEW', 'OK!', 'HOT', '100', 'GG', 'LOL', 'YES', 'NICE', 'RAD', 'COOL', 'HI!', 'BOOM', 'TA-DA', 'EPIC', 'SHIP', 'FIRE', 'POP', 'ZAP'];
const FONT = "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', Nunito, 'Trebuchet MS', system-ui, sans-serif";

function burst(rnd) {
  const spikes = rnd.int(12, 18);
  const pts = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 36.5 : 44;
    pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]);
  }
  return { d: polygonPath(pts), ring: 30 };
}

function scallop(rnd) {
  const bumps = rnd.int(9, 13);
  const pts = [];
  for (let i = 0; i < bumps * 2; i++) {
    const a = (i / (bumps * 2)) * Math.PI * 2;
    const r = i % 2 ? 39 : 44;
    pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]);
  }
  return { d: smoothClosedPath(pts), ring: 31 };
}

function star() {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 23 : 46;
    pts.push([50 + Math.cos(a) * r, 53 + Math.sin(a) * r]);
  }
  return { d: polygonPath(pts), ring: 0, textY: 57, small: true };
}

function circle() {
  return { d: 'M50 7A43 43 0 1 1 49.99 7Z', ring: 34 };
}

function pill(rnd) {
  const tilt = n(rnd.range(-12, 12));
  const d = 'M24 30H76A20 20 0 0 1 76 70H24A20 20 0 0 1 24 30Z';
  return { d, ring: 0, rotate: tilt, wide: true };
}

function sparkle(x, y, s, fill, ink) {
  const p = `M${n(x)} ${n(y - s)}Q${n(x + s * 0.18)} ${n(y - s * 0.18)} ${n(x + s)} ${n(y)}Q${n(x + s * 0.18)} ${n(y + s * 0.18)} ${n(x)} ${n(y + s)}Q${n(x - s * 0.18)} ${n(y + s * 0.18)} ${n(x - s)} ${n(y)}Q${n(x - s * 0.18)} ${n(y - s * 0.18)} ${n(x)} ${n(y - s)}Z`;
  return `<path d="${p}" fill="${fill}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>`;
}

export const badge = {
  id: 'badge',
  label: 'Badges',
  description: 'Holographic badges that catch the light as you tilt them, and spin when slapped.',
  render(rnd, { colors, ink, text }) {
    const [body, accent] = pickPair(rnd, colors);
    const shapeFn = rnd.weighted([[burst, 3], [scallop, 3], [star, 2], [circle, 2], [pill, 2]]);
    const shape = shapeFn(rnd);
    const word = (text ? String(text) : rnd.pick(WORDS)).toUpperCase().slice(0, 8);
    const dark = shade(body, -0.25);
    const light = luminance(body) > 0.45;
    const textFill = light ? ink : '#ffffff';
    const outline = `stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"`;
    const wrap = (s) => (shape.rotate ? `<g transform="rotate(${shape.rotate} 50 50)">${s}</g>` : s);

    let ring = '';
    if (shape.ring) {
      ring = `<circle cx="50" cy="50" r="${shape.ring}" fill="none" stroke="${light ? ink : '#fff'}" stroke-opacity=".55" stroke-width="1.8" stroke-dasharray="3 4" stroke-linecap="round"/>`;
    }
    const maxW = shape.small ? 34 : shape.wide ? 58 : 54;
    const base = shape.small ? 16 : 26;
    const size = Math.min(base, (maxW / Math.max(word.length, 1)) * 1.6);
    const textY = shape.textY ?? 50;
    const fit = word.length * size * 0.62 > maxW ? ` textLength="${maxW}" lengthAdjust="spacingAndGlyphs"` : '';
    const label = `<text x="50" y="${n(textY)}" dy=".36em" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="${n(size)}" fill="${textFill}" stroke="${light ? '#fff' : ink}" stroke-width="${light ? 0 : 3}" paint-order="stroke" stroke-linejoin="round" letter-spacing=".5"${fit}>${escapeXml(word)}</text>`;

    let deco = '';
    if (!shape.small && rnd.chance(0.65)) {
      const sp = light ? '#fff' : accent;
      deco = sparkle(shape.wide ? 26 : 30, shape.wide ? 38 : 30, 5, sp, ink) + sparkle(shape.wide ? 74 : 71, shape.wide ? 62 : 70, 4, sp, ink);
    }

    const art = `<g class="pp-wobble">${wrap(`<path d="${shape.d}" fill="${dark}" ${outline}/><path d="${shape.d}" fill="${body}" transform="translate(50 50) scale(.93) translate(-51.2 -51.8)"/><path d="${shape.d}" fill="none" ${outline}/>${ring}${deco}${label}`)}</g>`;

    return {
      art,
      silhouette: wrap(`<path d="${shape.d}"/>`),
      face: null,
      foil: true,
      colors: [body, accent],
      label: `${word.toLowerCase()} badge`,
    };
  },
};
