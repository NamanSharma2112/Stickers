import test from 'node:test';
import assert from 'node:assert/strict';
import { CAST, MASCOTS, PUFFIES } from '../src/3d/cast.js';
import { sculpt, assemble, STRIDE } from '../src/3d/sculpt.js';
import { MAX_BONES } from '../src/3d/gl.js';
import { listStickers, buildSticker, renderStickerSvg, resolveSticker } from '../src/index.js';

test('every creature sculpts into a clean mesh with two eyes', () => {
  assert.equal(MASCOTS.length + PUFFIES.length, Object.keys(CAST).length);
  for (const id in CAST) {
    const { verts, index } = sculpt(CAST[id]);
    const n = verts.length / STRIDE;
    assert.ok(Number.isInteger(n) && n > 500, `${id}: vertex count`);
    assert.ok(verts.every(Number.isFinite), `${id}: finite`);
    assert.ok(index.every((i) => i < n), `${id}: indices in range`);
    const eyes = new Set();
    for (let i = 0; i < n; i++) eyes.add(verts[i * STRIDE + 16]);
    assert.deepEqual([...eyes].sort(), [0, 1, 2], `${id}: eyes`);
  }
});

test('named parts fit the shader and have pivots', () => {
  for (const id in CAST) {
    const { bones } = assemble(CAST[id]);
    assert.ok(bones.length <= MAX_BONES, `${id}: ${bones.length} parts`);
    for (const b of bones.slice(1)) assert.ok(CAST[id].bones?.[b] || CAST[id].bones?.[b.replace(/[LR]$/, '')], `${id}: pivot for ${b}`);
  }
});

test('odds have names and render as static SVG', () => {
  const keys = listStickers('odds', 99);
  assert.equal(keys.length, 16);
  for (const key of keys) {
    assert.equal(buildSticker({ sticker: key }).key, key);
    assert.match(renderStickerSvg({ sticker: key }), /^<svg/);
  }
});

test('auto still picks from the original packs, so names keep their sticker', () => {
  for (const name of ['Ada', 'Grace', 'Linus', 'Mei', 'Otis']) assert.notEqual(resolveSticker({ name }).pack, 'odds');
});
