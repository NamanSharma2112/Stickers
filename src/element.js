import { createSticker } from './sticker.js';

const STRINGS = ['name', 'pack', 'sticker', 'text', 'motion', 'label', 'ink'];
const NUMBERS = ['size', 'tilt', 'delay', 'rotate'];
const FLAGS = { interactive: true, glare: true, enter: true, sound: false, haptics: false };
const ATTRS = [...STRINGS, ...NUMBERS, ...Object.keys(FLAGS), 'palette', 'draggable', 'bounds'];

function flag(el, name, fallback) {
  if (!el.hasAttribute(name)) return fallback;
  const v = el.getAttribute(name);
  return v !== 'false' && v !== '0';
}

function readOptions(el) {
  const o = {};
  for (const k of STRINGS) if (el.hasAttribute(k)) o[k] = el.getAttribute(k);
  for (const k of NUMBERS) if (el.hasAttribute(k)) o[k] = Number(el.getAttribute(k));
  for (const [k, d] of Object.entries(FLAGS)) o[k] = flag(el, k, d);
  if (el.hasAttribute('palette')) {
    const p = el.getAttribute('palette');
    o.palette = p.includes(',') ? p.split(',').map((s) => s.trim()) : p;
  }
  if (flag(el, 'draggable', false)) {
    o.draggable = el.hasAttribute('bounds') ? { bounds: el.getAttribute('bounds') === 'none' ? null : el.getAttribute('bounds') } : true;
  } else o.draggable = false;
  return o;
}

/** Registers <peel-sticker>. Safe to call more than once. */
export function defineStickerElement(tag = 'peel-sticker') {
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;
  customElements.define(
    tag,
    class PeelSticker extends HTMLElement {
      static observedAttributes = ATTRS;
      connectedCallback() {
        if (this.ctrl) return;
        this.ctrl = createSticker(this, readOptions(this));
      }
      disconnectedCallback() {
        this.ctrl?.destroy();
        this.ctrl = null;
      }
      attributeChangedCallback() {
        this.ctrl?.update(readOptions(this), true);
      }
      react() {
        this.ctrl?.react();
      }
      reset() {
        this.ctrl?.reset();
      }
      get controller() {
        return this.ctrl;
      }
    },
  );
}
