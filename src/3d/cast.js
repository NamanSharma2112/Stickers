/*
 * The cast. Units: y is up, the ground is y = 0, characters stand about 1.6 tall and face +z.
 * `mirror` adds a twin on the other side; `bone` names a part that can swing; `solo` keeps a part
 * crisp instead of melting it into the body.
 */
import { ball, limb, ring, puff, poly, smooth } from './sculpt.js';

const TAU = Math.PI * 2;
const S = (shape, color, o = {}) => ({ shape, color, ...o });
const star = (n, R, r, cx = 0, cy = 0, a0 = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => {
  const a = a0 + (i / (n * 2)) * TAU;
  const q = i % 2 ? r : R;
  return [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
});
/** A turned pot: radius r0 at y0 to r1 at y1, softly rounded. */
const pot = (r0, r1, y0, y1) => ({
  d: (x, y, z) => {
    const r = Math.hypot(x, z) - (r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)) + 0.05;
    const h = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + 0.05;
    return Math.hypot(Math.max(r, 0), Math.max(h, 0)) + Math.min(Math.max(r, h), 0) - 0.05;
  },
  box: [-r1, y0, -r1, r1, y1, r1],
});
const disc = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
const union = (...f) => (x, y) => Math.min(...f.map((g) => g(x, y)));
const minus = (a, b) => (x, y) => Math.max(a(x, y), -b(x, y));

/* ---------- mascots ---------- */

const mascots = {
  pop: {
    name: 'Pop', kind: 'gumdrop', bio: 'Runs the place. Greets everyone, twice.', move: 'spin',
    cell: 0.026, traits: { energy: 0.9, shy: 0.1, bounce: 1 }, lid: '#ff6a3d', blush: '#ff2f3f',
    shapes: [
      S(ball([0, 0.74, 0], [0.66, 0.66, 0.6]), '#ff6a3d'),
      S(ball([0, 0.42, 0.02], [0.68, 0.36, 0.6]), '#ff6a3d', { k: 0.3 }),
      S(ball([0, 0.48, 0.3], [0.42, 0.38, 0.36]), '#ffd9b8', { k: 0.05 }),
      S(limb([0, 1.3, 0, 0.17], [0.05, 1.52, 0.02, 0.12], [0.2, 1.63, 0.03, 0.075], [0.33, 1.56, 0.03, 0.035]), '#ff6a3d', { k: 0.26, bone: 'tuft' }),
      S(limb([0.56, 0.72, 0.1, 0.13], [0.8, 0.56, 0.2, 0.12]), '#ff6a3d', { mirror: true, bone: 'arm', k: 0.12 }),
      S(ball([0.28, 0.1, 0.14], [0.19, 0.11, 0.25]), '#d9401c', { mirror: true, k: 0.06 }),
    ],
    bones: { tuft: [0, 1.32, 0], arm: [0.54, 0.72, 0.1] },
    eyes: { x: 0.235, y: 0.93, r: [0.115, 0.15, 0.06], pupil: 0.62 },
    mouth: { y: 0.72, w: 0.13, curve: 0.075 }, cheeks: { x: 0.42, y: 0.75, r: 0.13 },
  },
  moss: {
    name: 'Moss', kind: 'frog', bio: 'Patient. Will out-stare you, then leap.', move: 'leap',
    traits: { energy: 0.5, shy: 0.2, bounce: 1.3 }, lid: '#5cb83c', blush: '#ff7a6b',
    shapes: [
      S(ball([0, 0.55, 0], [0.76, 0.5, 0.6]), '#66c944'),
      S(ball([0, 0.4, 0.26], [0.56, 0.36, 0.4]), '#e9f7b0', { k: 0.05 }),
      S(ball([0.38, 1.02, 0.12], 0.25), '#66c944', { mirror: true, k: 0.16 }),
      S(ball([0.62, 0.28, -0.05], [0.27, 0.27, 0.36]), '#54b336', { mirror: true, k: 0.1 }),
      S(ball([0.62, 0.07, 0.28], [0.24, 0.075, 0.2]), '#54b336', { mirror: true, k: 0.08 }),
      S(limb([0.3, 0.34, 0.5, 0.1], [0.27, 0.09, 0.6, 0.1]), '#66c944', { mirror: true, k: 0.08, bone: 'arm' }),
    ],
    bones: { arm: [0.3, 0.36, 0.48] },
    eyes: { x: 0.38, y: 1.05, r: [0.175, 0.185, 0.09], pupil: 0.55, flat: 0.75 },
    mouth: { y: 0.68, w: 0.34, curve: 0.13 }, cheeks: { x: 0.52, y: 0.63, r: 0.12 },
  },
  boo: {
    name: 'Boo', kind: 'ghost', bio: 'Easily spooked, which is embarrassing for a ghost.', move: 'vanish',
    traits: { energy: 0.4, shy: 0.9, bounce: 0.8 }, float: 0.16, lid: '#e6e0ff', blush: '#ff8fb8', gloss: 0.35,
    shapes: [
      S(ball([0, 0.95, 0], [0.6, 0.62, 0.54]), '#efeaff'),
      S(ball([0, 0.55, 0], [0.64, 0.42, 0.56]), '#dcd3ff', { k: 0.4 }),
      ...Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * TAU + 0.22;
        return S(ball([Math.sin(a) * 0.45, 0.22, Math.cos(a) * 0.4], [0.17, 0.2, 0.16]), '#c5b8ff', { k: 0.13, bone: i % 2 ? 'hemA' : 'hemB' });
      }),
      S(limb([0.52, 0.8, 0.14, 0.13], [0.76, 0.74, 0.26, 0.1]), '#efeaff', { mirror: true, bone: 'arm', k: 0.14 }),
    ],
    bones: { arm: [0.5, 0.8, 0.12], hemA: [0, 0.45, 0], hemB: [0, 0.45, 0] },
    eyes: { x: 0.2, y: 1.06, r: [0.085, 0.125, 0.045], pupil: 0, beady: true },
    mouth: { y: 0.84, w: 0.07, curve: 0.04, open: 0.05 }, cheeks: { x: 0.36, y: 0.9, r: 0.12 },
  },
  inky: {
    name: 'Inky', kind: 'octopus', bio: 'Eight thoughts at once. Hugs in bulk.', move: 'wave',
    traits: { energy: 0.7, shy: 0.4, bounce: 1.1 }, lid: '#8a5cf0', blush: '#ff6fb0',
    shapes: [
      S(ball([0, 1.0, -0.02], [0.6, 0.6, 0.56]), '#8f62f5'),
      S(ball([0, 0.56, 0.02], [0.46, 0.32, 0.42]), '#8f62f5', { k: 0.25 }),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = ((i + 0.5) / 6) * TAU;
        const s = Math.sin(a), c = Math.cos(a);
        return S(limb([s * 0.28, 0.4, c * 0.26, 0.17], [s * 0.52, 0.17, c * 0.46, 0.135], [s * 0.76, 0.1, c * 0.66, 0.1], [s * 0.93, 0.2, c * 0.8, 0.06]), '#8f62f5', { k: 0.12, bone: `leg${i}` });
      }),
    ],
    paint: (x, y, z) => [y < 0.5 ? '#ffb3d9' : '#b08cff', y < 0.5 ? smooth(0.12, 0.0, y) * 0.85 : smooth(0.1, 0.05, Math.min(Math.hypot(x - 0.3, y - 1.42, z - 0.2), Math.hypot(x - 0.12, y - 1.53, z - 0.12) + 0.03, Math.hypot(x + 0.34, y - 1.38, z - 0.22) + 0.02))],
    bones: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`leg${i}`, [Math.sin(((i + 0.5) / 6) * TAU) * 0.28, 0.4, Math.cos(((i + 0.5) / 6) * TAU) * 0.26]])),
    eyes: { x: 0.22, y: 0.94, r: [0.14, 0.16, 0.07], pupil: 0.6 },
    mouth: { y: 0.72, w: 0.08, curve: 0.05 }, cheeks: { x: 0.38, y: 0.76, r: 0.12 },
  },
  axel: {
    name: 'Axel', kind: 'axolotl', bio: 'Permanently delighted. Nobody knows about what.', move: 'flutter',
    traits: { energy: 0.8, shy: 0.2, bounce: 1 }, lid: '#ffa3bd', blush: '#ff4d80',
    shapes: [
      S(ball([0, 0.92, 0.08], [0.68, 0.46, 0.5]), '#ffb0c6'),
      S(ball([0, 0.42, -0.02], [0.38, 0.38, 0.36]), '#ffb0c6', { k: 0.16 }),
      S(ball([0, 0.4, 0.2], [0.26, 0.28, 0.22]), '#ffe6ec', { k: 0.05 }),
      ...[[0.42, 0.98], [0.02, 1.02], [-0.4, 0.96]].map(([t, r], i) => S(limb([0.52, 0.98 + t * 0.3, -0.02, 0.09], [r * 0.82, 1.0 + t * 0.75, -0.08, 0.085], [r, 1.06 + t * 0.95, -0.12, 0.045]), i === 1 ? '#ff4d80' : '#ff5c8a', { mirror: true, bone: `gill${i}`, k: 0.08 })),
      S(limb([0.3, 0.5, 0.14, 0.1], [0.46, 0.34, 0.26, 0.09]), '#ffb0c6', { mirror: true, bone: 'arm', k: 0.08 }),
      S(ball([0.2, 0.08, 0.1], [0.15, 0.09, 0.2]), '#ff9db8', { mirror: true, k: 0.07 }),
      S(limb([0, 0.3, -0.3, 0.17], [0.12, 0.22, -0.62, 0.12], [0.3, 0.3, -0.84, 0.05]), '#ff9db8', { bone: 'tail', k: 0.14 }),
    ],
    bones: { gill0: [0.5, 1.08, 0], gill1: [0.5, 0.98, 0], gill2: [0.5, 0.88, 0], arm: [0.28, 0.5, 0.14], tail: [0, 0.3, -0.3] },
    eyes: { x: 0.37, y: 0.98, r: [0.08, 0.1, 0.045], pupil: 0, beady: true },
    mouth: { y: 0.84, w: 0.16, curve: 0.08 }, cheeks: { x: 0.47, y: 0.83, r: 0.11 },
  },
  waddle: {
    name: 'Waddle', kind: 'penguin', bio: 'Dressed for a wedding. Was not invited.', move: 'flap',
    traits: { energy: 0.8, shy: 0.3, bounce: 0.9 }, lid: '#eef2ff', blush: '#ff8f8f',
    shapes: [
      S(ball([0, 0.62, 0], [0.6, 0.62, 0.54]), '#27408f'),
      S(ball([0, 1.12, 0], [0.5, 0.46, 0.46]), '#27408f', { k: 0.3 }),
      S(ball([0, 0.55, 0.22], [0.44, 0.5, 0.38]), '#f8faff', { k: 0.03 }),
      S(ball([0.17, 1.08, 0.2], [0.24, 0.27, 0.27]), '#f8faff', { mirror: true, k: 0.03 }),
      S(limb([0.52, 0.86, 0, 0.12], [0.74, 0.58, 0.02, 0.12], [0.84, 0.38, 0.04, 0.06]), '#1f3478', { mirror: true, bone: 'arm', k: 0.08 }),
      S(ball([0, 0.96, 0.49], [0.13, 0.075, 0.15]), '#ff9a2e', { solo: true }),
      S(ball([0.23, 0.07, 0.24], [0.19, 0.075, 0.27]), '#ff9a2e', { solo: true, mirror: true }),
      S(limb([0, 1.52, 0, 0.07], [0.05, 1.68, -0.03, 0.035]), '#27408f', { bone: 'tuft', k: 0.12 }),
    ],
    sharp: 150, cell: 0.034,
    bones: { arm: [0.5, 0.88, 0], tuft: [0, 1.52, 0] },
    eyes: { x: 0.19, y: 1.13, r: [0.075, 0.1, 0.04], pupil: 0, beady: true },
    cheeks: { x: 0.31, y: 0.98, r: 0.1 },
  },
  miso: {
    name: 'Miso', kind: 'cat', bio: 'Loves you. Will not be taking questions.', move: 'stretch',
    traits: { energy: 0.35, shy: 0.5, bounce: 0.8 }, lid: '#ffc56b', blush: '#ff7f6b',
    shapes: [
      S(ball([0, 1.0, 0.04], [0.62, 0.5, 0.52]), '#ffcb78'),
      S(ball([0, 0.42, 0], [0.48, 0.42, 0.44]), '#ffcb78', { k: 0.14 }),
      S(ball([0, 0.4, 0.22], [0.3, 0.32, 0.28]), '#fff4e0', { k: 0.05 }),
      S(ball([0, 0.86, 0.36], [0.24, 0.16, 0.22]), '#fff4e0', { k: 0.05 }),
      S(limb([0.36, 1.3, 0, 0.17], [0.47, 1.56, -0.01, 0.06]), '#ffcb78', { mirror: true, bone: 'ear', k: 0.12 }),
      S(ball([0.4, 1.4, 0.11], [0.07, 0.11, 0.05]), '#ff9a86', { mirror: true, bone: 'ear', k: 0.03 }),
      S(ball([0.2, 0.09, 0.34], [0.14, 0.1, 0.18]), '#fff4e0', { mirror: true, k: 0.06 }),
      S(limb([0.2, 0.2, -0.34, 0.12], [0.58, 0.2, -0.42, 0.11], [0.8, 0.44, -0.36, 0.1], [0.78, 0.72, -0.32, 0.08]), '#f0a040', { bone: 'tail', k: 0.1 }),
    ],
    paint: (x, y, z) => ['#ee9a35', z > -0.1 && y > 1.24 && Math.abs(x) < 0.26 ? smooth(0.045, 0.015, Math.min(Math.abs(x), Math.abs(Math.abs(x) - 0.15) + (y < 1.32 ? 0.04 : 0))) : 0],
    bones: { ear: [0.36, 1.32, 0], tail: [0.2, 0.2, -0.34] },
    eyes: { x: 0.25, y: 1.04, r: [0.1, 0.13, 0.05], pupil: 0.66 },
    mouth: { y: 0.86, w: 0.12, curve: 0.05, cat: true }, cheeks: { x: 0.42, y: 0.88, r: 0.11 },
  },
  bao: {
    name: 'Bao', kind: 'steamed bun', bio: 'Warm inside. Please knead gently.', move: 'puff',
    traits: { energy: 0.25, shy: 0.6, bounce: 1.4 }, lid: '#fff1dc', blush: '#ff8f7a', gloss: 0.25,
    shapes: [
      S(ball([0, 0.55, 0], [0.8, 0.54, 0.74]), '#fff3e0'),
      S(ball([0, 0.92, 0], [0.42, 0.3, 0.4]), '#fff3e0', { k: 0.35 }),
      S(limb([0, 1.16, 0, 0.12], [0.07, 1.3, 0.02, 0.05]), '#f4d9b4', { k: 0.12, bone: 'tuft' }),
      S(ball([0.27, 0.07, 0.42], [0.16, 0.08, 0.17]), '#f4d9b4', { mirror: true, k: 0.05 }),
    ],
    warp: (x, y, z, d) => d + Math.sin(Math.atan2(z, x) * 11 + y * 5) * 0.028 * smooth(0.82, 1.05, y) * smooth(1.28, 1.12, y) * smooth(0.03, 0.2, Math.hypot(x, z)),
    bones: { tuft: [0, 1.16, 0] }, cell: 0.036,
    eyes: { x: 0.21, y: 0.62, r: [0.07, 0.09, 0.04], pupil: 0, beady: true },
    mouth: { y: 0.51, w: 0.07, curve: 0.045 }, cheeks: { x: 0.37, y: 0.52, r: 0.13 },
  },
  spike: {
    name: 'Spike', kind: 'cactus', bio: 'Looks prickly. Cries at adverts.', move: 'bloom',
    traits: { energy: 0.45, shy: 0.7, bounce: 0.7 }, lid: '#3fae7c', blush: '#ff8f8f',
    shapes: [
      S(ball([0, 0.98, 0], [0.42, 0.62, 0.4]), '#45bd87'),
      S(limb([0.36, 0.9, 0, 0.13], [0.66, 0.92, 0, 0.13], [0.69, 1.14, 0, 0.12]), '#45bd87', { bone: 'armR', k: 0.08 }),
      S(limb([-0.36, 0.76, 0, 0.12], [-0.6, 0.78, 0, 0.12], [-0.63, 0.94, 0, 0.11]), '#45bd87', { bone: 'armL', k: 0.08 }),
      S(pot(0.37, 0.46, 0, 0.42), '#e2703a', { solo: true }),
      S(pot(0.53, 0.53, 0.36, 0.52), '#f08248', { solo: true }),
      ...Array.from({ length: 5 }, (_, i) => S(ball([Math.sin((i / 5) * TAU) * 0.12, 1.6, Math.cos((i / 5) * TAU) * 0.12], [0.1, 0.055, 0.1]), '#ff6fa5', { solo: true, bone: 'flower' })),
      S(ball([0, 1.64, 0], [0.08, 0.06, 0.08]), '#ffd447', { solo: true, bone: 'flower' }),
    ],
    warp: (x, y, z, d) => d + Math.cos(Math.atan2(x, z) * 10) * 0.014 * smooth(0.44, 0.3, Math.abs(x)) * smooth(0.08, 0.2, Math.hypot(x, z)),
    paint: (x, y, z) => ['#2c946a', Math.abs(x) < 0.42 ? smooth(0.55, 0.95, Math.cos(Math.atan2(x, z) * 10)) * 0.55 : 0],
    bones: { armR: [0.34, 0.9, 0], armL: [-0.34, 0.76, 0], flower: [0, 1.56, 0] },
    eyes: { x: 0.17, y: 1.1, r: [0.085, 0.11, 0.045], pupil: 0.64 },
    mouth: { y: 0.92, w: 0.09, curve: 0.05 }, cheeks: { x: 0.27, y: 0.95, r: 0.08 },
  },
  nimbo: {
    name: 'Nimbo', kind: 'cloud', bio: 'Feels things. Occasionally on your head.', move: 'rain',
    traits: { energy: 0.3, shy: 0.5, bounce: 1 }, float: 0.3, lid: '#dcecff', blush: '#ff9fc0', gloss: 0.2,
    shapes: [
      S(ball([0, 0.8, 0], [0.62, 0.44, 0.5]), '#d6e9ff'),
      S(ball([-0.56, 0.68, -0.02], [0.32, 0.3, 0.34]), '#bcd9fb', { k: 0.16, bone: 'puffL' }),
      S(ball([0.58, 0.7, -0.02], [0.36, 0.32, 0.36]), '#bcd9fb', { k: 0.16, bone: 'puffR' }),
      S(ball([-0.2, 1.12, -0.04], [0.36, 0.32, 0.36]), '#e6f2ff', { k: 0.14 }),
      S(ball([0.27, 1.08, -0.06], [0.28, 0.26, 0.3]), '#e6f2ff', { k: 0.14 }),
      S(ball([0, 0.52, 0], [0.62, 0.2, 0.42]), '#8fbcf2', { k: 0.2 }),
    ],
    bones: { puffL: [-0.36, 0.7, 0], puffR: [0.38, 0.7, 0] },
    eyes: { x: 0.2, y: 0.82, r: [0.075, 0.1, 0.045], pupil: 0, beady: true },
    mouth: { y: 0.68, w: 0.08, curve: 0.05 }, cheeks: { x: 0.36, y: 0.7, r: 0.12 },
  },
  fern: {
    name: 'Fern', kind: 'small dinosaur', bio: 'Extinct on paper only.', move: 'stomp',
    traits: { energy: 0.85, shy: 0.2, bounce: 1 }, lid: '#29b3ab', blush: '#ff9270',
    shapes: [
      S(ball([0, 1.08, 0.08], [0.52, 0.44, 0.5]), '#30c2b9'),
      S(ball([0, 0.93, 0.36], [0.38, 0.24, 0.3]), '#30c2b9', { k: 0.18 }),
      S(ball([0, 0.46, -0.04], [0.5, 0.44, 0.46]), '#30c2b9', { k: 0.16 }),
      S(ball([0, 0.44, 0.2], [0.33, 0.33, 0.3]), '#fff0bf', { k: 0.05 }),
      S(limb([0.36, 0.62, 0.22, 0.09], [0.48, 0.5, 0.4, 0.075]), '#30c2b9', { mirror: true, bone: 'arm', k: 0.07 }),
      S(ball([0.27, 0.12, 0.1], [0.2, 0.13, 0.27]), '#25a49c', { mirror: true, k: 0.08 }),
      S(limb([0, 0.34, -0.36, 0.24], [0.1, 0.2, -0.72, 0.14], [0.32, 0.2, -0.98, 0.05]), '#30c2b9', { bone: 'tail', k: 0.16 }),
      ...[[1.52, 0.02, 0.13], [1.36, -0.32, 0.15], [1.04, -0.46, 0.13], [0.72, -0.5, 0.14], [0.48, -0.66, 0.1]].map(([y, z, r]) => S(ball([0, y, z], [0.045, r, r]), '#ff8a3d', { solo: true })),
    ],
    bones: { arm: [0.34, 0.62, 0.2], tail: [0, 0.34, -0.36] },
    eyes: { x: 0.3, y: 1.2, r: [0.11, 0.135, 0.055], pupil: 0.62, flat: 0.55 },
    mouth: { y: 0.94, w: 0.2, curve: 0.07 }, cheeks: { x: 0.4, y: 1.0, r: 0.1 },
  },
  bumble: {
    name: 'Bumble', kind: 'bee', bio: 'Aerodynamically unlikely. Goes anyway.', move: 'buzz',
    traits: { energy: 1, shy: 0.2, bounce: 0.9 }, float: 0.32, lid: '#ffc72e', blush: '#ff7a45',
    shapes: [
      S(ball([0, 0.8, 0], [0.62, 0.56, 0.62]), '#ffc72e'),
      S(limb([0.16, 1.28, 0.16, 0.045], [0.24, 1.5, 0.24, 0.04]), '#3a2a22', { mirror: true, bone: 'ear', k: 0.05 }),
      S(ball([0.26, 1.54, 0.26], 0.075), '#3a2a22', { mirror: true, bone: 'ear', k: 0.03 }),
      S(ball([0.62, 1.2, -0.2], [0.4, 0.23, 0.06], [0, 0.55]), '#d3f0ff', { mirror: true, solo: true, bone: 'wing', gloss: 1 }),
      S(ball([0.56, 0.86, -0.26], [0.28, 0.16, 0.05], [0, -0.15]), '#bfe6ff', { mirror: true, solo: true, bone: 'wing', gloss: 1 }),
      S(ball([0.2, 0.26, 0.12], [0.09, 0.09, 0.11]), '#3a2a22', { mirror: true, solo: true }),
      S(limb([0, 0.7, -0.55, 0.12], [0, 0.66, -0.76, 0.02]), '#3a2a22', { k: 0.04 }),
    ],
    paint: (x, y, z) => ['#3a2a22', Math.max(smooth(0.03, 0, Math.abs(y - 0.53 - z * 0.05) - 0.045), smooth(0.03, 0, Math.abs(y - 0.34 - z * 0.05) - 0.04), z < -0.1 ? smooth(0.03, 0, Math.abs(y - 0.76) - 0.05) : 0)],
    bones: { ear: [0.16, 1.28, 0.16], wing: [0.26, 1.02, -0.2] }, cell: 0.028,
    eyes: { x: 0.21, y: 0.96, r: [0.12, 0.145, 0.055], pupil: 0.64 },
    mouth: { y: 0.76, w: 0.1, curve: 0.06 }, cheeks: { x: 0.37, y: 0.79, r: 0.11 },
  },
};

/* ---------- puffy stickers ---------- */

const beady = (x, y, s = 1) => ({ x, y, r: [0.07 * s, 0.09 * s, 0.035], pupil: 0, beady: true });
const heart2 = (x, y0) => {
  const y = (y0 - 0.28) / 1.22;
  const X = Math.abs(x) / 1.22;
  if (y + X > 1) return (Math.hypot(X - 0.25, y - 0.75) - Math.SQRT2 / 4) * 1.22;
  const m = 0.5 * Math.max(X + y, 0);
  return Math.sqrt(Math.min(X * X + (y - 1) ** 2, (X - m) ** 2 + (y - m) ** 2)) * Math.sign(X - y) * 1.22;
};

const puffs = {
  crush: {
    name: 'Crush', kind: 'heart', move: 'spin', lid: '#ff4468', blush: '#c70f3c',
    cell: 0.027, shapes: [S(puff(heart2, 0.3, [-0.8, 0.22, 0.8, 1.6], 0.55), '#ff4d70')],
    eyes: beady(0.2, 1.04), mouth: { y: 0.88, w: 0.08, curve: 0.05 }, cheeks: { x: 0.36, y: 0.9, r: 0.1 },
  },
  twink: {
    name: 'Twink', kind: 'star', move: 'spin', lid: '#ffd23f', blush: '#ff7a3d',
    cell: 0.027, shapes: [S(puff(poly(star(5, 0.68, 0.38, 0, 0.88), 0.15), 0.28, [-0.85, 0.1, 0.85, 1.75], 0.5), '#ffd84a')],
    eyes: beady(0.17, 0.96), mouth: { y: 0.82, w: 0.07, curve: 0.05 }, cheeks: { x: 0.31, y: 0.83, r: 0.09 },
  },
  glaze: {
    name: 'Glaze', kind: 'doughnut', move: 'roll', lid: '#ff86b8', blush: '#ff3d7f', cell: 0.036,
    shapes: [
      S(ring([0, 0.9, 0], 0.46, 0.29), '#e8a860'),
      ...[[-0.52, 1.18, 0.6, '#5fd4ff'], [0.5, 1.2, -0.5, '#ffe14d'], [0.02, 1.42, 0.2, '#7be08a'], [-0.62, 0.78, -0.3, '#fff'], [0.64, 0.82, 1, '#5fd4ff'], [-0.24, 1.36, -0.8, '#ffe14d'], [0.3, 1.36, 0.9, '#fff']].map(([x, y, a, c]) => S(limb([x - Math.cos(a) * 0.05, y - Math.sin(a) * 0.05, 0.26, 0.032], [x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, 0.26, 0.032]), c.length === 4 ? '#ffffff' : c, { solo: true })),
    ],
    paint: (x, y, z) => ['#ff8fbd', smooth(-0.03, 0.03, z - 0.03 + Math.sin(Math.atan2(y - 0.9, x) * 7) * 0.05)],
    eyes: { ...beady(0.14, 0.51, 0.85) }, mouth: { y: 0.42, w: 0.055, curve: 0.04 }, cheeks: { x: 0.27, y: 0.46, r: 0.075 },
  },
  sunny: {
    name: 'Sunny', kind: 'fried egg', move: 'jelly', lid: '#ffb41f', blush: '#ff7a1f',
    shapes: [
      S(puff(union(disc(-0.1, 0.92, 0.6), disc(0.36, 0.78, 0.44), disc(0.2, 1.2, 0.4), disc(-0.42, 0.62, 0.32)), 0.1, [-0.78, 0.2, 0.86, 1.65], 0.22), '#ffffff', { k: 0.1 }),
      S(ball([0, 0.92, 0.12], [0.4, 0.4, 0.3]), '#ffb81f', { k: 0.03, gloss: 1 }),
    ],
    sharp: 70, eyes: beady(0.13, 0.99, 0.85), mouth: { y: 0.87, w: 0.065, curve: 0.045 }, cheeks: { x: 0.25, y: 0.88, r: 0.075 },
  },
  berry: {
    name: 'Berry', kind: 'strawberry', move: 'hop', lid: '#f53b4c', blush: '#a80f2c',
    shapes: [
      S(ball([0, 1.0, 0], [0.62, 0.46, 0.42]), '#fb4355'),
      S(ball([0, 0.62, 0], [0.4, 0.46, 0.34]), '#fb4355', { k: 0.35 }),
      ...[-0.95, -0.45, 0, 0.45, 0.95].map((a) => S(limb([0, 1.42, 0.08, 0.1], [Math.sin(a * 1.5) * 0.42, 1.44 - Math.abs(a) * 0.16, 0.24, 0.05]), '#4dbd4a', { k: 0.05, bone: 'tuft' })),
      S(limb([0, 1.42, 0, 0.06], [0.07, 1.64, 0, 0.05]), '#3a9c3c', { k: 0.05, bone: 'tuft' }),
    ],
    sharp: 60,
    paint: (x, y, z) => {
      const row = Math.round((y - 0.22) / 0.2);
      const u = (x + (row % 2) * 0.13) / 0.26;
      const d = Math.hypot((u - Math.round(u)) * 0.26, (y - 0.22 - row * 0.2) * 0.7);
      return ['#ffd98a', y < 1.3 && !(Math.abs(x) < 0.4 && y > 0.68 && y < 1.12 && z > 0) ? smooth(0.045, 0.02, d) : 0];
    },
    bones: { tuft: [0, 1.4, 0] }, cell: 0.032,
    eyes: beady(0.19, 0.99), mouth: { y: 0.82, w: 0.075, curve: 0.05 }, cheeks: { x: 0.35, y: 0.85, r: 0.09 },
  },
  shroom: {
    name: 'Shroom', kind: 'mushroom', move: 'jelly', lid: '#fff0dc', blush: '#ff8f7a',
    shapes: [
      S(ball([0, 0.45, 0], [0.36, 0.42, 0.34]), '#fff3e2'),
      S(ball([0, 1.0, 0], [0.76, 0.24, 0.62]), '#e8404a', { k: 0.05, bone: 'cap' }),
      S(ball([0, 1.16, 0], [0.62, 0.46, 0.54]), '#e8404a', { k: 0.2, bone: 'cap' }),
      ...[[0, 1.34, 0.44, 0.15], [-0.42, 1.14, 0.42, 0.12], [0.42, 1.12, 0.42, 0.13], [0.26, 1.54, 0.18, 0.1], [-0.28, 1.52, 0.2, 0.1]].map(([x, y, z, r]) => S(ball([x, y, z], [r, r, 0.07]), '#fff8ee', { solo: true, bone: 'cap' })),
    ],
    bones: { cap: [0, 0.86, 0] }, eyes: beady(0.14, 0.62, 0.9), mouth: { y: 0.48, w: 0.06, curve: 0.04 }, cheeks: { x: 0.24, y: 0.5, r: 0.07 },
  },
  zest: {
    name: 'Zest', kind: 'lemon', move: 'pucker', lid: '#ffdb33', blush: '#ff9a1f',
    shapes: [
      S(ball([0, 0.88, 0], [0.68, 0.52, 0.46], [0, 0.35]), '#ffe03a'),
      S(ball([0.63, 1.12, 0], [0.16, 0.13, 0.13]), '#ffe03a', { k: 0.22 }),
      S(ball([-0.63, 0.64, 0], [0.14, 0.11, 0.12]), '#e9c81a', { k: 0.22 }),
      S(ball([0.52, 1.42, 0.02], [0.26, 0.12, 0.05], [0, 0.7]), '#58bf4c', { solo: true, bone: 'leaf' }),
    ],
    bones: { leaf: [0.4, 1.28, 0] }, eyes: beady(0.17, 0.96), mouth: { y: 0.82, w: 0.07, curve: 0.05 }, cheeks: { x: 0.33, y: 0.83, r: 0.09 },
  },
  duo: {
    name: 'Duo', kind: 'cherries', move: 'swing', lid: '#e0243f', blush: '#8f0a26',
    shapes: [
      S(ball([0.0, 0.58, 0.12], [0.44, 0.42, 0.42]), '#ea2c48', { gloss: 0.9 }),
      S(ball([0.62, 0.8, -0.16], [0.36, 0.35, 0.34]), '#c81a36', { k: 0, gloss: 0.9, bone: 'twin' }),
      S(limb([0, 0.96, 0.1, 0.045], [0.08, 1.3, 0.05, 0.04], [0.3, 1.62, 0, 0.05]), '#5d8f35', { k: 0.05 }),
      S(limb([0.6, 1.1, -0.14, 0.04], [0.48, 1.4, -0.06, 0.04], [0.3, 1.62, 0, 0.05]), '#5d8f35', { k: 0.02 }),
      S(ball([-0.04, 1.62, 0], [0.32, 0.15, 0.06], [0, -0.2]), '#62c152', { solo: true, bone: 'leaf' }),
    ],
    sharp: 60, bones: { twin: [0.3, 1.62, 0], leaf: [0.28, 1.62, 0] },
    faceX: 0, eyes: beady(0.15, 0.66), mouth: { y: 0.52, w: 0.065, curve: 0.045 }, cheeks: { x: 0.27, y: 0.54, r: 0.08 },
  },
  guac: {
    name: 'Guac', kind: 'avocado', move: 'jelly', lid: '#a5692f', blush: '#ff7a4d',
    shapes: [
      S(ball([0, 0.68, 0], [0.62, 0.56, 0.36]), '#3f7d3a'),
      S(ball([0, 1.22, 0], [0.38, 0.42, 0.3]), '#3f7d3a', { k: 0.4 }),
      S(ball([0, 0.68, 0.14], [0.5, 0.45, 0.28]), '#e6f08a', { k: 0.02 }),
      S(ball([0, 1.2, 0.13], [0.27, 0.32, 0.22]), '#e6f08a', { k: 0.34 }),
      S(ball([0, 0.64, 0.32], [0.29, 0.29, 0.22]), '#a5692f', { k: 0.02, gloss: 0.9 }),
    ],
    sharp: 80, eyes: beady(0.11, 0.7, 0.8), mouth: { y: 0.59, w: 0.055, curve: 0.04 }, cheeks: { x: 0.2, y: 0.6, r: 0.06 },
  },
  petal: {
    name: 'Petal', kind: 'daisy', move: 'spin', lid: '#ffc93d', blush: '#ff8a3d',
    shapes: [
      ...Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * TAU + 0.2;
        return S(ball([Math.cos(a) * 0.52, 0.9 + Math.sin(a) * 0.52, 0], [0.3, 0.19, 0.12], [0, a]), i % 2 ? '#7fb2ff' : '#94c0ff', { k: 0.03, bone: 'ring' });
      }),
      S(ball([0, 0.9, 0.09], [0.36, 0.36, 0.24]), '#ffcb40', { solo: true }),
    ],
    sharp: 80, bones: { ring: [0, 0.9, 0] }, cell: 0.034,
    eyes: beady(0.13, 0.96, 0.85), mouth: { y: 0.84, w: 0.06, curve: 0.045 }, cheeks: { x: 0.24, y: 0.85, r: 0.07 },
  },
  bolt: {
    name: 'Bolt', kind: 'lightning', move: 'shock', lid: '#ffd400', blush: '#ff8a00',
    cell: 0.027, shapes: [S(puff(poly([[0.2, 1.66], [-0.5, 0.82], [-0.1, 0.82], [-0.26, 0.14], [0.52, 1.02], [0.1, 1.02], [0.5, 1.6]], 0.1), 0.24, [-0.62, 0.02, 0.64, 1.78], 0.4), '#ffe02e')],
    eyes: beady(0.13, 1.0, 0.85), mouth: { y: 0.87, w: 0.055, curve: 0.04 }, cheeks: { x: 0.24, y: 0.89, r: 0.06 },
  },
  luna: {
    name: 'Luna', kind: 'moon', move: 'nod', lid: '#b3a4ff', blush: '#ff7fc0',
    cell: 0.027, shapes: [S(puff(minus(disc(0, 0.9, 0.74), disc(0.5, 1.16, 0.5)), 0.26, [-0.76, 0.14, 0.76, 1.66], 0.42), '#bdb0ff')],
    faceX: -0.2, eyes: { ...beady(0.14, 0.92, 0.9), cx: -0.24 }, mouth: { y: 0.78, w: 0.06, curve: 0.045 }, cheeks: { x: 0.25, y: 0.8, r: 0.075 },
  },
};

for (const [id, d] of Object.entries(mascots)) Object.assign(d, { id, group: 'mascot', look: 'free' });
for (const [id, d] of Object.entries(puffs)) Object.assign(d, { id, group: 'puffy', look: 'sticker', traits: d.traits || { energy: 0.6, shy: 0.3, bounce: 1.1 } });

export const CAST = { ...mascots, ...puffs };
export const MASCOTS = Object.keys(mascots);
export const PUFFIES = Object.keys(puffs);
