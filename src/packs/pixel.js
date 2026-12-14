import { n, shade } from '../core/svg.js';
import { pickPair } from '../core/palettes.js';

const COLS = 9;
const ROWS = 9;
const CELL = 8.8;
const OX = 50 - (COLS * CELL) / 2;
const OY = 50 - (ROWS * CELL) / 2;

export const pixel = {
  id: 'pixel',
  label: 'Pixels',
  description: 'Symmetric 8-bit critters that bob in place and burst into pixels when clicked.',
  render(rnd, { colors, ink }) {
    const [body, accent] = pickPair(rnd, colors);
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    const half = Math.ceil(COLS / 2);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < half; c++) {
        const centre = c / (half - 1);
        const edgeRow = r === 0 || r === ROWS - 1;
        const p = 0.32 + centre * 0.4 - (edgeRow ? 0.18 : 0);
        if (rnd.chance(p)) grid[r][c] = rnd.chance(0.16) ? 2 : 1;
      }
    }
    // solid core so it reads as one creature
    for (let r = 2; r <= 6; r++) {
      for (let c = 2; c < half; c++) if (!grid[r][c]) grid[r][c] = 1;
    }
    const eyeRow = rnd.int(2, 4);
    const eyeCol = rnd.int(2, 3);
    for (let r = eyeRow - 1; r <= eyeRow + 1; r++) {
      for (let c = eyeCol - 1; c <= Math.min(eyeCol + 1, half - 1); c++) if (!grid[r][c]) grid[r][c] = 1;
    }
    grid[eyeRow][eyeCol] = 3;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < half; c++) grid[r][COLS - 1 - c] = grid[r][c];

    // drop cells with no orthogonal neighbour
    const filled = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r][c] > 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] && !filled(r - 1, c) && !filled(r + 1, c) && !filled(r, c - 1) && !filled(r, c + 1)) grid[r][c] = 0;
      }
    }

    const light = shade(body, 0.4);
    const dark = shade(body, -0.28);
    let outline = '';
    let cells = '';
    let eyes = '';
    let sil = '';
    let i = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = grid[r][c];
        if (!v) continue;
        const x = n(OX + c * CELL);
        const y = n(OY + r * CELL);
        const s = n(CELL + 0.4);
        sil += `<rect x="${x}" y="${y}" width="${s}" height="${s}"/>`;
        outline += `<rect x="${x}" y="${y}" width="${s}" height="${s}"/>`;
        if (v === 3) {
          const ps = CELL * 0.5;
          eyes += `<g class="pp-eye"><rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#fff"/><g class="pp-pupil" data-m="${n(CELL * 0.22)}" data-snap="1" data-ex="${n(OX + c * CELL + CELL / 2 - 50)}"><rect x="${n(OX + c * CELL + (CELL - ps) / 2)}" y="${n(OY + r * CELL + (CELL - ps) / 2)}" width="${n(ps)}" height="${n(ps)}" fill="${ink}"/></g></g>`;
          continue;
        }
        const fill = v === 2 ? accent : body;
        let strips = '';
        if (!filled(r - 1, c)) strips += `<rect x="${x}" y="${y}" width="${s}" height="2" fill="${v === 2 ? shade(accent, 0.45) : light}"/>`;
        if (!filled(r + 1, c)) strips += `<rect x="${x}" y="${n(OY + r * CELL + CELL - 1.8)}" width="${s}" height="2.2" fill="${v === 2 ? shade(accent, -0.3) : dark}"/>`;
        cells += `<g class="pp-px" style="--i:${i++}"><rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${fill}"/>${strips}</g>`;
      }
    }
    const faceY = OY + eyeRow * CELL + CELL / 2;
    const art = `<g class="pp-bob"><g fill="${ink}" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round">${outline}</g><g class="pp-pixels">${cells}</g>${eyes}</g>`;
    return {
      art,
      silhouette: sil,
      face: [50, faceY],
      colors: [body, accent],
      label: 'pixel critter',
    };
  },
};
