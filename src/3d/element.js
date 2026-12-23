import { createPal } from './creature.js';

const STR = ['pal', 'motion', 'label', 'look'];
const BOOL = ['interactive', 'draggable', 'sound', 'haptics', 'enter', 'sleep'];

function read(el) {
  const o = {};
  for (const k of STR) if (el.hasAttribute(k)) o[k] = el.getAttribute(k);
  for (const k of BOOL) if (el.hasAttribute(k)) o[k] = !['false', '0'].includes(el.getAttribute(k));
  if (el.hasAttribute('size')) o.size = Number(el.getAttribute('size')) || 160;
  if (o.draggable && el.hasAttribute('bounds')) o.draggable = { bounds: el.getAttribute('bounds') === 'none' ? null : el.getAttribute('bounds') };
  return o;
}

/** Registers <peel-pal>. Safe to call more than once. */
export function definePalElement(tag = 'peel-pal') {
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;
  customElements.define(tag, class extends HTMLElement {
    static observedAttributes = [...STR, ...BOOL, 'size', 'bounds'];
    connectedCallback() { this.controller ||= createPal(this, read(this)); }
    disconnectedCallback() { this.controller?.destroy(); this.controller = null; }
    attributeChangedCallback() { this.controller?.update(read(this)); }
    react() { this.controller?.react(); }
  });
}
