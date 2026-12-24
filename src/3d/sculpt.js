/*
 * Sculpting: characters are described as soft shapes (signed distance fields) that melt into each
 * other, then turned into a mesh once. That is why an arm grows out of a body instead of poking
 * through it. No model files, no dependencies.
 */

const { abs, min, max, sqrt, exp, sin, cos, PI } = Math;
/** Math.hypot guards against overflow we never hit, and costs several times more. */
const hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/* ---------- shapes: each returns { d(x,y,z), box:[minx,miny,minz,maxx,maxy,maxz] } ---------- */

/** Ellipsoid. `rot` is [x, z] in radians. */
export function ball(c, r, rot) {
  const [cx, cy, cz] = c;
  const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r;
  const [ax, az] = rot || [0, 0];
  const cX = cos(-ax), sX = sin(-ax), cZ = cos(-az), sZ = sin(-az);
  const R = rot ? max(rx, ry, rz) : 0;
  const m = min(rx, ry, rz);
  return {
    d(x, y, z) {
      let px = x - cx, py = y - cy, pz = z - cz;
      if (rot) {
        const a = px * cZ - py * sZ;
        const b = px * sZ + py * cZ;
        px = a;
        py = b * cX - pz * sX;
        pz = b * sX + pz * cX;
      }
      const k0 = hypot(px / rx, py / ry, pz / rz);
      if (k0 < 1e-4) return -m;
      const k1 = hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
      return (k0 * (k0 - 1)) / k1;
    },
    box: [cx - (R || rx), cy - (R || ry), cz - (R || rz), cx + (R || rx), cy + (R || ry), cz + (R || rz)],
  };
}

/** Tapered limb through a list of points: [[x,y,z,radius], …]. Three or more points make a curve. */
export function limb(...joints) {
  let pts = joints;
  if (joints.length > 2) {
    pts = [];
    const at = (i) => joints[max(0, min(joints.length - 1, i))];
    for (let i = 0; i < joints.length - 1; i++)
      for (let q = 0; q < 4; q++) {
        const t = q / 4;
        pts.push([0, 1, 2, 3].map((k) => {
          const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
          return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
        }));
      }
    pts.push(at(joints.length - 1));
  }
  const box = [9, 9, 9, -9, -9, -9];
  for (const [x, y, z, r] of pts) {
    box[0] = min(box[0], x - r); box[1] = min(box[1], y - r); box[2] = min(box[2], z - r);
    box[3] = max(box[3], x + r); box[4] = max(box[4], y + r); box[5] = max(box[5], z + r);
  }
  return {
    d(x, y, z) {
      let best = 9;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
        const px = x - a[0], py = y - a[1], pz = z - a[2];
        const l2 = bx * bx + by * by + bz * bz, l = Math.sqrt(l2);
        let h = (px * bx + py * by + pz * bz) / l2;
        // Lean towards the thicker end, so a taper is the true envelope of its spheres and has no ridges
        const s = max(-0.9, min(0.9, (b[3] - a[3]) / l));
        h = clamp(h + (hypot(px - bx * h, py - by * h, pz - bz * h) * s) / (Math.sqrt(1 - s * s) * l));
        const d = hypot(px - bx * h, py - by * h, pz - bz * h) - (a[3] + (b[3] - a[3]) * h);
        if (d < best) best = d;
      }
      return best;
    },
    box,
  };
}

/** Ring facing the viewer (axis z) or lying flat (axis y). */
export function ring(c, R, r, axis = 'z') {
  const e = R + r;
  return {
    d(x, y, z) {
      const px = x - c[0], py = y - c[1], pz = z - c[2];
      return axis === 'z' ? hypot(hypot(px, py) - R, pz) - r : hypot(hypot(px, pz) - R, py) - r;
    },
    box: axis === 'z' ? [c[0] - e, c[1] - e, c[2] - r, c[0] + e, c[1] + e, c[2] + r] : [c[0] - e, c[1] - r, c[2] - e, c[0] + e, c[1] + r, c[2] + e],
  };
}

const smax = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return max(a, b) + h * h * k * 0.25;
};

/** A flat outline inflated like a cushion. `f(x,y)` is a 2D distance, `h` half thickness. */
export function puff(f, h, box, soft = 0.3, z0 = 0) {
  return { d: (x, y, z) => smax(f(x, y), abs(z - z0) - h, soft), box: [box[0], box[1], z0 - h, box[2], box[3], z0 + h] };
}

/** 2D distance to a closed polygon, with rounded corners. */
export function poly(pts, round = 0) {
  return (x, y) => {
    let d = 1e9;
    let s = 1;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
      const qx = wx - ex * t, qy = wy - ey * t;
      d = min(d, qx * qx + qy * qy);
      const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * sqrt(d) - round;
  };
}

/* ---------- colour ---------- */

export function linear(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((c) => (c / 255) ** 2.2);
}
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ---------- assembling a character ---------- */

/** Expand mirrored shapes: `mirror: true` adds a twin at -x, and bone "arm" becomes armL / armR. */
function expand(list) {
  const out = [];
  for (const s of list) {
    if (!s.mirror) {
      out.push(s);
      continue;
    }
    const { shape } = s;
    const b = shape.box;
    out.push({ ...s, bone: s.bone && `${s.bone}R` });
    out.push({ ...s, bone: s.bone && `${s.bone}L`, shape: { d: (x, y, z) => shape.d(-x, y, z), box: [-b[3], b[1], b[2], -b[0], b[4], b[5]] } });
  }
  return out;
}

function field(shapes, warp) {
  const n = shapes.length;
  return (x, y, z) => {
    let d = shapes[0].shape.d(x, y, z);
    for (let i = 1; i < n; i++) {
      const s = shapes[i];
      const e = s.shape.d(x, y, z);
      const k = s.k ?? 0.14;
      if (s.cut) {
        const h = max(k - abs(d + e), 0) / k;
        d = max(d, -e) + h * h * k * 0.25;
      } else if (k <= 0) d = min(d, e);
      else {
        const h = max(k - abs(d - e), 0) / k;
        d = min(d, e) - h * h * k * 0.25;
      }
    }
    return warp ? warp(x, y, z, d) : d;
  };
}

/** Naive surface nets over a sparse grid, then each vertex is pulled exactly onto the surface. */
function polygonise(f, box, cell) {
  const pad = cell * 3 + 0.05;
  const o = [box[0] - pad, box[1] - pad, box[2] - pad];
  const B = 4;
  const nb = [0, 1, 2].map((i) => Math.ceil((box[i + 3] - box[i] + pad * 2) / cell / B));
  const [nx, ny, nz] = nb.map((b) => b * B + 1);
  const grid = new Float32Array(nx * ny * nz).fill(9);
  const at = (i, j, k) => i + nx * (j + ny * k);
  const reach = cell * B * 0.87 * 1.7 + cell;
  for (let c = 0; c < nb[2]; c++)
    for (let b = 0; b < nb[1]; b++)
      for (let a = 0; a < nb[0]; a++) {
        const mid = f(o[0] + (a + 0.5) * B * cell, o[1] + (b + 0.5) * B * cell, o[2] + (c + 0.5) * B * cell);
        const skip = abs(mid) > reach;
        for (let k = c * B; k <= c * B + B; k++)
          for (let j = b * B; j <= b * B + B; j++)
            for (let i = a * B; i <= a * B + B; i++) {
              const q = at(i, j, k);
              if (skip) {
                if (grid[q] === 9 && mid < 0) grid[q] = -8;
              } else if (abs(grid[q]) >= 8) grid[q] = f(o[0] + i * cell, o[1] + j * cell, o[2] + k * cell);
            }
      }
  const ids = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const idx = [];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0;
        for (let q = 0; q < 8; q++) {
          v[q] = grid[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
          if (v[q] < 0) mask |= 1 << q;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0, sy = 0, sz = 0, c = 0;
        for (let q = 0; q < 8; q++)
          for (let e = 0; e < 3; e++) {
            const r = q | (1 << e);
            if (r === q || v[q] < 0 === v[r] < 0) continue;
            const t = v[q] / (v[q] - v[r]);
            sx += (q & 1) + (e === 0 ? t : 0);
            sy += ((q >> 1) & 1) + (e === 1 ? t : 0);
            sz += (q >> 2) + (e === 2 ? t : 0);
            c++;
          }
        ids[at(i, j, k)] = pos.length / 3;
        pos.push(o[0] + (i + sx / c) * cell, o[1] + (j + sy / c) * cell, o[2] + (k + sz / c) * cell);
      }
  const quad = (a, b, c, d, flip) => (flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d));
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = grid[at(i, j, k)] < 0;
        if (s !== grid[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !s);
        if (s !== grid[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !s);
        if (s !== grid[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !s);
      }
  return { pos, idx };
}

function gradient(f, x, y, z, e = 0.004) {
  const gx = f(x + e, y, z) - f(x - e, y, z);
  const gy = f(x, y + e, z) - f(x, y - e, z);
  const gz = f(x, y, z + e) - f(x, y, z - e);
  const l = hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l, l / (2 * e)];
}

export const STRIDE = 17; // pos3 normal3 color3 ao1 gloss1 bone1 weight1 eye4

/** The cheap half: part names and the distance field, used on the main thread for touch. */
export function assemble(def) {
  const all = expand(def.shapes);
  const soft = all.filter((s) => !s.solo);
  const solo = all.filter((s) => s.solo);
  const groups = [soft, ...solo.map((s) => [s])].filter((g) => g.length);
  const bones = ['root'];
  for (const s of all) if (s.bone && !bones.includes(s.bone)) bones.push(s.bone);
  const fields = groups.map((g, i) => field(g, i === 0 && soft.length ? def.warp : g[0].warp));
  const full = (x, y, z) => {
    let d = 9;
    for (const f of fields) d = min(d, f(x, y, z));
    return d;
  };
  return { groups, bones, fields, full };
}

/**
 * The expensive half: build the mesh.
 * def: { shapes, bones, eyes, warp, paint, cell }
 */
export function sculpt(def) {
  const { groups, bones, fields, full } = assemble(def);
  const verts = [];
  const index = [];
  const cell = def.cell || 0.033;

  groups.forEach((g, gi) => {
    const f = fields[gi];
    const box = [9, 9, 9, -9, -9, -9];
    for (const s of g) {
      if (s.cut) continue;
      for (let i = 0; i < 3; i++) {
        box[i] = min(box[i], s.shape.box[i]);
        box[i + 3] = max(box[i + 3], s.shape.box[i + 3]);
      }
    }
    const span = max(box[3] - box[0], box[4] - box[1], box[5] - box[2]);
    const { pos, idx } = polygonise(f, box, min(cell, max(span / 14, 0.012), max(min(...[0, 1, 2].map((i) => box[i + 3] - box[i])) / 6, 0.016)));
    const cols = g.map((s) => linear(s.color || '#ffffff'));
    const base = verts.length / STRIDE;
    for (let i = 0; i < pos.length; i += 3) {
      let x = pos[i], y = pos[i + 1], z = pos[i + 2];
      let n;
      for (let q = 0; q < 2; q++) {
        n = gradient(f, x, y, z);
        const d = clamp(f(x, y, z) / max(n[3], 0.5), -cell * 0.6, cell * 0.6);
        x -= n[0] * d; y -= n[1] * d; z -= n[2] * d;
      }
      n = gradient(f, x, y, z);
      // Colours bleed softly where shapes meet, like airbrushed vinyl
      let col = [0, 0, 0];
      let wt = 0;
      let gloss = 0;
      const bw = {};
      let bt = 0;
      g.forEach((s, si) => {
        if (s.cut) return;
        const d = max(s.shape.d(x, y, z), -0.12);
        const w = exp(-d * (s.sharp || def.sharp || 34));
        col[0] += cols[si][0] * w; col[1] += cols[si][1] * w; col[2] += cols[si][2] * w;
        gloss += (s.gloss ?? def.gloss ?? 0.5) * w;
        wt += w;
        const b = exp(-d * 13);
        bt += b;
        if (s.bone) bw[s.bone] = (bw[s.bone] || 0) + b;
      });
      col = col.map((c) => c / wt);
      if (def.paint && gi === 0) {
        const p = def.paint(x, y, z, n);
        if (p) col = mix3(col, linear(p[0]), clamp(p[1]));
      }
      let bone = 0;
      let weight = 0;
      for (const k in bw) if (bw[k] / bt > weight) {
        weight = bw[k] / bt;
        bone = bones.indexOf(k);
      }
      weight = g[0].solo ? (g[0].bone ? 1 : 0) : smooth(0.12, 0.8, weight);
      let occ = 0;
      for (let q = 1; q <= 4; q++) {
        const h = 0.07 * q;
        occ += max(0, h - full(x + n[0] * h, y + n[1] * h, z + n[2] * h)) / h / (q + 0.6);
      }
      verts.push(x, y, z, n[0], n[1], n[2], col[0], col[1], col[2], clamp(1 - occ * 0.62), gloss / wt, bone, weight, 0, 0, 0, 0);
    }
    for (const i of idx) index.push(i + base);
  });

  // Eyes sit on the surface and carry their own coordinates so the shader can draw pupils and lids
  if (def.eyes) {
    const e = def.eyes;
    for (const side of e.one ? [0] : [-1, 1]) {
      const ex = (e.cx || 0) + side * e.x;
      let z = 2;
      const f = full;
      for (let i = 0; i < 80; i++) {
        const d = f(ex, e.y, z);
        if (d < 0.001) break;
        z -= d * 0.8;
      }
      const nr = gradient(f, ex, e.y, z);
      const flat = e.flat ?? 0.35;
      const N = [nr[0] * (1 - flat), nr[1] * (1 - flat), nr[2] * (1 - flat) + flat];
      const nl = hypot(...N);
      const Z = N.map((q) => q / nl);
      const xl = hypot(Z[2], Z[0]);
      const X = [Z[2] / xl, 0, -Z[0] / xl];
      const Y = [Z[1] * X[2], Z[2] * X[0] - Z[0] * X[2], -Z[1] * X[0]];
      const [rx, ry, rz] = e.r;
      const c = [ex, e.y, z];
      const bone = e.bone ? bones.indexOf(`${e.bone}${side > 0 ? 'R' : 'L'}`) : 0;
      const base = verts.length / STRIDE;
      const U = 26, V = 12;
      for (let v = 0; v <= V; v++)
        for (let u = 0; u <= U; u++) {
          const th = (v / V) * PI * 0.62;
          const ph = (u / U) * PI * 2;
          const l = [sin(th) * cos(ph), sin(th) * sin(ph), cos(th)];
          const p = [0, 1, 2].map((i) => c[i] + X[i] * l[0] * rx + Y[i] * l[1] * ry + Z[i] * l[2] * rz);
          let m = [0, 1, 2].map((i) => (X[i] * l[0]) / rx + (Y[i] * l[1]) / ry + (Z[i] * l[2]) / rz);
          const ml = hypot(...m);
          m = m.map((q) => q / ml);
          const vb = f(p[0], p[1], p[2]);
          verts.push(...p, ...m, 0, 0, 0, clamp(0.72 + vb * 4, 0.72, 1), 1, max(bone, 0), bone > 0 ? 1 : 0, l[0], l[1], l[2], side === 0 ? 1 : side > 0 ? 1 : 2);
        }
      for (let v = 0; v < V; v++)
        for (let u = 0; u < U; u++) {
          const a = base + v * (U + 1) + u;
          index.push(a, a + U + 1, a + 1, a + 1, a + U + 1, a + U + 2);
        }
    }
  }
  return { verts: new Float32Array(verts), index: new Uint32Array(index) };
}
