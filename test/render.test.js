import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderStickerSvg, resolveSticker, listStickers, PACK_IDS, buildSticker } from '../src/core.js';

const balanced = (svg) => {
  const open = (svg.match(/<(g|svg|defs|mask|text|title)[\s>]/g) || []).length;
  const close = (svg.match(/<\/(g|svg|defs|mask|text|title)>/g) || []).length;
  return open === close;
};

test('same name renders the same sticker', () => {
  assert.equal(renderStickerSvg({ name: 'Maria' }), renderStickerSvg({ name: 'Maria' }));
  assert.notEqual(renderStickerSvg({ name: 'Maria' }), renderStickerSvg({ name: 'Mario' }));
});

test('every pack renders well-formed markup across many seeds', () => {
  for (const pack of PACK_IDS) {
    for (const key of listStickers(pack, 60)) {
      const svg = renderStickerSvg({ sticker: key, text: key === 'badge/3' ? 'A<B&"' : undefined });
      assert.ok(svg.startsWith('<svg'), key);
      assert.ok(balanced(svg), `unbalanced tags in ${key}`);
      assert.ok(!svg.includes('NaN'), `NaN in ${key}`);
      assert.ok(!svg.includes('undefined'), `undefined in ${key}`);
    }
  }
});

test('pinned stickers win over name and pack', () => {
  assert.deepEqual(resolveSticker({ sticker: 'pixel/7', name: 'x', pack: 'blob' }), { pack: 'pixel', id: 7 });
  assert.equal(resolveSticker({ name: 'x', pack: 'doodle' }).pack, 'doodle');
});

test('badge text is escaped', () => {
  const svg = renderStickerSvg({ sticker: 'badge/1', text: '<b>&' });
  assert.ok(svg.includes('&lt;B&gt;&amp;'));
});

test('eyed packs expose a face for gaze tracking', () => {
  const s = buildSticker({ sticker: 'blob/1' });
  assert.equal(s.face.length, 2);
  assert.ok(s.art.includes('pp-pupil'));
});
