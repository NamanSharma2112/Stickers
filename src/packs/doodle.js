import { n, smoothClosedPath, polygonPath, jitter, shade } from '../core/svg.js';
import { pickPair } from '../core/palettes.js';

const ring = (count, fn) => Array.from({ length: count }, (_, i) => fn((i / count) * Math.PI * 2, i));

const SHAPES = {
  heart: {
    smooth: true,
    face: [50, 46],
    shine: [33, 30],
    points: () => ring(36, (t) => {
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return [50 + x * 2.45, 47 - y * 2.45];
    }),
  },
  star: {
    smooth: false,
    face: [50, 55],
    shine: [44, 30],
    points: () => ring(10, (t, i) => {
      const a = t - Math.PI / 2;
      const r = i % 2 ? 20 : 44;
      return [50 + Math.cos(a) * r, 54 + Math.sin(a) * r];
    }),
  },
  bolt: {
    smooth: false,
    face: null,
    shine: [56, 18],
    points: () => [[60, 6], [24, 54], [46, 54], [36, 94], [78, 40], [55, 40], [68, 6]],
  },
  cloud: {
    smooth: true,
    face: [50, 54],
    shine: [30, 42],
    points: () => ring(60, (t) => {
      const r = 30 * (1 + 0.13 * Math.abs(Math.sin(t * 3.5)));
      const y = Math.sin(t) > 0 ? Math.sin(t) * 0.55 : Math.sin(t) * 0.82;
      return [50 + Math.cos(t) * r * 1.3, 56 + y * r];
    }),
  },
  flower: {
    smooth: true,
    face: [50, 50],
    shine: [30, 26],
    center: true,
    points: () => ring(70, (t) => {
      const r = 44 * (0.6 + 0.4 * Math.abs(Math.cos(t * 2.5)));
      return [50 + Math.cos(t - Math.PI / 2) * r, 50 + Math.sin(t - Math.PI / 2) * r];
    }),
  },
  sun: {
    smooth: true,
    face: [50, 50],
    shine: [38, 36],
    rays: true,
    points: () => ring(30, (t) => [50 + Math.cos(t) * 25, 50 + Math.sin(t) * 25]),
  },
  ghost: {
    smooth: true,
    face: [50, 44],
    shine: [36, 24],
    points: () => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        pts.push([50 + Math.cos(a) * 30, 44 + Math.sin(a) * 30]);
      }
      pts.push([80, 62], [80, 80]);
      for (let i = 1; i < 12; i++) {
        const x = 80 - (i / 12) * 60;
        pts.push([x, 84 - (i % 2 ? 0 : 8) - 2]);
      }
      pts.push([20, 80], [20, 62]);
      return pts;
    },
  },
  gem: {
    smooth: false,
    face: [50, 46],
    shine: [34, 30],
    facets: true,
    points: () => [[28, 20], [72, 20], [90, 40], [50, 88], [10, 40]],
  },
};

const SHAPE_KEYS = Object.keys(SHAPES);

export const doodle = {
  id: 'doodle',
  label: 'Doodles',
  description: 'Hand-drawn marker doodles with a living, boiling line that redraws itself on click.',
  render(rnd, { colors, ink }) {
    const key = rnd.pick(SHAPE_KEYS);
    const shape = SHAPES[key];
    const [body, accent] = pickPair(rnd, colors);
    const base = shape.points();
    const toPath = (pts) => (shape.smooth ? smoothClosedPath(pts) : polygonPath(pts));
    const stroke = `stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
    const dark = shade(body, -0.22);

    const variants = [0, 1, 2].map((v) => {
      const pts = v === 0 ? jitter(base, rnd.fork(`j${v}`), 0.6) : jitter(base, rnd.fork(`j${v}`), 1.1);
      const d = toPath(pts);
      let extra = '';
      if (shape.facets) {
        const j = rnd.fork(`f${v}`);
        const w = (x) => n(x + j.range(-0.8, 0.8));
        extra = `<path d="M${w(10)} ${w(40)}H${w(90)}M${w(28)} ${w(20)}L${w(38)} ${w(40)}L${w(50)} ${w(88)}M${w(72)} ${w(20)}L${w(62)} ${w(40)}L${w(50)} ${w(88)}" fill="none" ${stroke} stroke-width="2.2"/>`;
      }
      return `<g><path d="${d}" fill="${dark}"/><path d="${d}" fill="${body}" transform="translate(50 50) scale(.9) translate(-51.4 -52)"/>${extra}<path class="pp-ink" pathLength="1" d="${d}" fill="none" ${stroke}/></g>`;
    });

    let sil = `<path d="${toPath(base)}"/>`;
    let under = '';
    let over = '';
    if (shape.rays) {
      const count = rnd.int(8, 11);
      let rays = '';
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const p = `M${n(50 + Math.cos(a) * 32)} ${n(50 + Math.sin(a) * 32)}L${n(50 + Math.cos(a) * 43)} ${n(50 + Math.sin(a) * 43)}`;
        rays += `<path class="pp-ink" pathLength="1" d="${p}"/>`;
      }
      sil = '<circle cx="50" cy="50" r="44"/>';
      under = `<g class="pp-spin" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round">${rays}</g>`;
    }
    if (shape.center) over += `<circle cx="50" cy="50" r="12" fill="${accent}" ${stroke}/>`;

    // Hand-drawn sparkle marks
    let marks = '';
    if (rnd.chance(0.6)) {
      const side = rnd.chance(0.5) ? 1 : -1;
      const mx = 50 + side * 40;
      const my = 18;
      const m = `M${mx} ${my - 6}V${my + 6}M${mx - 6} ${my}H${mx + 6}`;
      marks = `<path class="pp-ink" pathLength="1" d="${m}" fill="none" ${stroke} stroke-width="2.6"/>`;
      sil += `<path d="${m}"/>`;
    }

    const [sx, sy] = shape.shine;
    const shine = `<path d="M${sx} ${sy + 6}Q${sx + 1} ${sy} ${sx + 7} ${sy - 2}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;

    let face = '';
    let faceAt = null;
    const wantsFace = shape.face && (key === 'ghost' || rnd.chance(0.7));
    if (wantsFace) {
      const [fx, fy] = shape.face;
      faceAt = [fx, fy];
      const gap = key === 'flower' ? 4.5 : 7.5;
      const eyeR = key === 'flower' ? 1.8 : 2.6;
      const dots = [-1, 1].map((s) => `<g class="pp-eye pp-idle-only"><g class="pp-pupil" data-m="1.6" data-ex="${s * gap}"><ellipse cx="${fx + s * gap}" cy="${fy}" rx="${eyeR}" ry="${n(eyeR * 1.2)}" fill="${ink}"/></g></g>`).join('');
      const happy = [-1, 1].map((s) => `<path d="M${n(fx + s * gap - 3)} ${fy + 1}Q${fx + s * gap} ${fy - 3.5} ${n(fx + s * gap + 3)} ${fy + 1}" fill="none" ${stroke} stroke-width="2.4"/>`).join('');
      const my = fy + (key === 'flower' ? 5 : 7);
      const smile = `<path d="M${fx - 4} ${my}Q${fx} ${my + 4.5} ${fx + 4} ${my}" fill="none" ${stroke} stroke-width="2.4"/>`;
      const open = `<path d="M${fx - 5} ${my - 1}Q${fx} ${my + 8} ${fx + 5} ${my - 1}Z" fill="${ink}" ${stroke} stroke-width="1.6"/>`;
      const blush = key === 'flower' ? '' : [-1, 1].map((s) => `<ellipse cx="${fx + s * (gap + 6)}" cy="${my - 1}" rx="3.6" ry="2.2" fill="#ff6f9c" opacity=".5"/>`).join('');
      face = `<g class="pp-face">${blush}${dots}<g class="pp-idle-only">${smile}</g><g class="pp-react-only">${happy}${open}</g></g>`;
    }

    const art = `<g class="pp-doodle">${under}<g class="pp-boil">${variants.join('')}</g>${over}${shine}${marks}${face}</g>`;
    return {
      art,
      silhouette: sil,
      face: faceAt,
      colors: [body, accent],
      label: `${key} doodle`,
    };
  },
};
