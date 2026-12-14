import { n, smoothClosedPath, shade } from '../core/svg.js';
import { pickPair } from '../core/palettes.js';

const LEAF = '#49c46a';

function eye(x, y, r, ink, style, faceX) {
  const ex = n(x - faceX);
  if (style === 'dot') {
    const d = r * 0.55;
    return `<g class="pp-eye pp-idle-only"><g class="pp-pupil" data-m="${n(r * 0.45)}" data-ex="${ex}"><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(d)}" ry="${n(d * 1.15)}" fill="${ink}"/><circle cx="${n(x + d * 0.35)}" cy="${n(y - d * 0.45)}" r="${n(d * 0.32)}" fill="#fff"/></g></g>`;
  }
  const pr = r * 0.52;
  return `<g class="pp-eye pp-idle-only"><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#fff" stroke="${ink}" stroke-width="2.2"/><g class="pp-pupil" data-m="${n(r * 0.36)}" data-ex="${ex}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(pr)}" fill="${ink}"/><circle cx="${n(x + pr * 0.38)}" cy="${n(y - pr * 0.4)}" r="${n(pr * 0.34)}" fill="#fff"/></g></g>`;
}

function happyEye(x, y, r, ink) {
  const w = Math.max(r * 0.8, 4);
  return `<path class="pp-happy" d="M${n(x - w)} ${n(y + 1.5)}Q${n(x)} ${n(y - w * 1.1)} ${n(x + w)} ${n(y + 1.5)}" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`;
}

function mouth(type, x, y, ink) {
  const s = `fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;
  switch (type) {
    case 'grin':
      return `<path d="M${n(x - 6.5)} ${n(y - 1)}Q${n(x)} ${n(y + 9)} ${n(x + 6.5)} ${n(y - 1)}Z" fill="${ink}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${n(x - 3.2)} ${n(y + 3.6)}Q${n(x)} ${n(y + 7.6)} ${n(x + 3.2)} ${n(y + 3.6)}Q${n(x)} ${n(y + 2)} ${n(x - 3.2)} ${n(y + 3.6)}Z" fill="#ff7a9c"/>`;
    case 'cat':
      return `<path d="M${n(x - 6)} ${n(y)}Q${n(x - 3)} ${n(y + 4.5)} ${n(x)} ${n(y)}Q${n(x + 3)} ${n(y + 4.5)} ${n(x + 6)} ${n(y)}" ${s}/>`;
    case 'o':
      return `<ellipse cx="${n(x)}" cy="${n(y + 1.5)}" rx="2.8" ry="3.4" fill="${ink}"/>`;
    case 'fang':
      return `<path d="M${n(x - 6)} ${n(y)}L${n(x + 6)} ${n(y)}" ${s}/><path d="M${n(x + 1)} ${n(y + 0.8)}L${n(x + 4.4)} ${n(y + 0.8)}L${n(x + 2.7)} ${n(y + 4.2)}Z" fill="#fff" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/>`;
    default:
      return `<path d="M${n(x - 6)} ${n(y)}Q${n(x)} ${n(y + 6)} ${n(x + 6)} ${n(y)}" ${s}/>`;
  }
}

function reactMouth(x, y, ink) {
  return `<g class="pp-react-only"><path d="M${n(x - 8)} ${n(y - 2)}Q${n(x)} ${n(y + 12)} ${n(x + 8)} ${n(y - 2)}Z" fill="${ink}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${n(x - 4)} ${n(y + 4.5)}Q${n(x)} ${n(y + 9.5)} ${n(x + 4)} ${n(y + 4.5)}Q${n(x)} ${n(y + 2.6)} ${n(x - 4)} ${n(y + 4.5)}Z" fill="#ff7a9c"/></g>`;
}

export const blob = {
  id: 'blob',
  label: 'Blobs',
  description: 'Squishy creatures that watch your cursor, blink, and giggle when poked.',
  render(rnd, { colors, ink }) {
    const [body, accent] = pickPair(rnd, colors);
    const dark = shade(body, -0.22);
    const light = shade(body, 0.45);
    const cx = 50;
    const cy = 54;
    const R = rnd.range(31, 36);
    const count = rnd.int(6, 9);
    const start = rnd.next() * Math.PI * 2;
    const pts = [];
    for (let i = 0; i < count; i++) {
      const a = start + (i / count) * Math.PI * 2;
      const rr = R * (1 + rnd.range(-0.09, 0.09));
      pts.push([cx + Math.cos(a) * rr * 1.04, cy + Math.sin(a) * rr * 0.9]);
    }
    const d = smoothClosedPath(pts);
    const top = cy - R * 0.9;
    const bottom = cy + R * 0.9;

    // Extras behind or above the body
    const extra = rnd.weighted([['none', 3], ['ears', 3], ['antenna', 3], ['sprout', 2], ['horns', 2]]);
    let behind = '';
    let above = '';
    let sil = '';
    const outline = `stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
    if (extra === 'ears') {
      const er = R * 0.3;
      for (const side of [-1, 1]) {
        const ex = cx + side * R * 0.62;
        const ey = top + R * 0.2;
        behind += `<circle cx="${n(ex)}" cy="${n(ey)}" r="${n(er)}" fill="${body}" ${outline}/><circle cx="${n(ex)}" cy="${n(ey)}" r="${n(er * 0.5)}" fill="${accent}"/>`;
        sil += `<circle cx="${n(ex)}" cy="${n(ey)}" r="${n(er)}"/>`;
      }
    } else if (extra === 'horns') {
      for (const side of [-1, 1]) {
        const bx = cx + side * R * 0.48;
        const by = top + R * 0.28;
        const tip = [bx + side * 7, by - 16];
        const p = `M${n(bx - 6)} ${n(by)}Q${n(tip[0] - side * 2)} ${n(by - 8)} ${n(tip[0])} ${n(tip[1])}Q${n(bx + side * 2)} ${n(by - 6)} ${n(bx + 6)} ${n(by)}Z`;
        behind += `<path d="${p}" fill="${accent}" ${outline}/>`;
        sil += `<path d="${p}"/>`;
      }
    } else if (extra === 'antenna') {
      const lean = rnd.range(-8, 8);
      const tipX = cx + lean;
      const tipY = top - 13;
      const stem = `M${cx} ${n(top + 3)}Q${n(cx + lean * 0.2)} ${n(top - 6)} ${n(tipX)} ${n(tipY)}`;
      above += `<g class="pp-sway"><path d="${stem}" fill="none" ${outline}/><circle cx="${n(tipX)}" cy="${n(tipY)}" r="4.6" fill="${accent}" ${outline}/></g>`;
      sil += `<path d="${stem}" fill="none"/><circle cx="${n(tipX)}" cy="${n(tipY)}" r="4.6"/>`;
    } else if (extra === 'sprout') {
      const sy = top + 2;
      const stem = `M${cx} ${n(sy + 2)}L${cx} ${n(sy - 9)}`;
      const leafL = `M${cx} ${n(sy - 8)}Q${cx - 12} ${n(sy - 18)} ${cx - 15} ${n(sy - 9)}Q${cx - 7} ${n(sy - 4)} ${cx} ${n(sy - 8)}Z`;
      const leafR = `M${cx} ${n(sy - 9)}Q${cx + 10} ${n(sy - 22)} ${cx + 16} ${n(sy - 14)}Q${cx + 9} ${n(sy - 6)} ${cx} ${n(sy - 9)}Z`;
      above += `<g class="pp-sway"><path d="${stem}" fill="none" ${outline}/><path d="${leafL}" fill="${LEAF}" ${outline}/><path d="${leafR}" fill="${LEAF}" ${outline}/></g>`;
      sil += `<path d="${stem}"/><path d="${leafL}"/><path d="${leafR}"/>`;
    }

    // Little feet
    if (rnd.chance(0.45)) {
      for (const side of [-1, 1]) {
        const fx = cx + side * R * 0.42;
        behind += `<ellipse cx="${n(fx)}" cy="${n(bottom - 1)}" rx="7.5" ry="5" fill="${dark}" ${outline}/>`;
        sil += `<ellipse cx="${n(fx)}" cy="${n(bottom - 1)}" rx="7.5" ry="5"/>`;
      }
    }

    // Face
    const fx = cx + rnd.range(-3, 3);
    const fy = cy - R * 0.12;
    const eyes = rnd.weighted([[2, 7], [1, 2], [3, 1]]);
    const style = rnd.weighted([['round', 3], ['dot', 2]]);
    let face = '';
    let happy = '';
    const eyeList = [];
    if (eyes === 1) eyeList.push([fx, fy - 1, rnd.range(10, 12.5)]);
    if (eyes === 2) {
      const gap = rnd.range(9.5, 13);
      const r = style === 'dot' ? rnd.range(6, 7.5) : rnd.range(6.5, 8.5);
      eyeList.push([fx - gap, fy, r], [fx + gap, fy, r]);
    }
    if (eyes === 3) {
      eyeList.push([fx - 13, fy + 1, 5.6], [fx, fy - 5, 6.4], [fx + 13, fy + 1, 5.6]);
    }
    for (const [x, y, r] of eyeList) {
      face += eye(x, y, r, ink, style, fx);
      happy += happyEye(x, y, r, ink);
    }
    const my = fy + (eyes === 3 ? 15 : 13);
    const mouthType = rnd.weighted([['smile', 4], ['grin', 3], ['cat', 2], ['o', 1], ['fang', 2]]);
    const cheeks = rnd.chance(0.7)
      ? [-1, 1].map((s) => `<ellipse cx="${n(fx + s * (eyes === 1 ? 14 : 19))}" cy="${n(my - 2)}" rx="4.6" ry="2.8" fill="#ff6f9c" opacity=".55"/>`).join('')
      : '';

    const art = `<g class="pp-breathe">${behind}<path d="${d}" fill="${dark}"/><path d="${d}" fill="${body}" transform="translate(${cx} ${cy}) scale(.92) translate(${-cx - 1.6} ${-cy - 2.4})"/><ellipse cx="${n(cx - R * 0.5)}" cy="${n(cy - R * 0.52)}" rx="${n(R * 0.2)}" ry="${n(R * 0.11)}" transform="rotate(-35 ${n(cx - R * 0.5)} ${n(cy - R * 0.52)})" fill="${light}" opacity=".9"/><path d="${d}" fill="none" ${outline}/>${above}<g class="pp-face">${cheeks}${face}<g class="pp-react-only">${happy}</g><g class="pp-idle-only">${mouth(mouthType, fx, my, ink)}</g>${reactMouth(fx, my, ink)}</g></g>`;

    return {
      art,
      silhouette: `<path d="${d}"/>${sil}`,
      face: [fx, fy],
      colors: [body, accent],
      label: `${eyes === 1 ? 'one-eyed' : eyes === 3 ? 'three-eyed' : 'two-eyed'} blob${extra === 'none' ? '' : ` with ${extra}`}`,
    };
  },
};
