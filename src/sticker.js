import { buildSticker, backingMarkup, shadowMarkup, VIEWBOX } from './render.js';
import { injectStyles } from './styles.js';
import { burst, playSound, haptic } from './fx.js';
import { escapeXml } from './core/svg.js';

/* ------------------------------------------------------------------ */
/* Defaults                                                            */
/* ------------------------------------------------------------------ */

const BASE = {
  size: 96,
  pack: 'auto',
  palette: 'candy',
  interactive: true,
  draggable: false,
  motion: 'auto',
  tilt: 16,
  glare: true,
  sound: false,
  haptics: false,
  enter: true,
  delay: 0,
  injectStyles: true,
};
const defaults = { ...BASE };
const VISUAL = ['name', 'pack', 'sticker', 'palette', 'text', 'size', 'ink', 'glare', 'label'];

/* ------------------------------------------------------------------ */
/* Spring                                                              */
/* ------------------------------------------------------------------ */

class Spring {
  constructor(x, k = 260, c = 20) {
    this.x = x;
    this.t = x;
    this.v = 0;
    this.k = k;
    this.c = c;
  }
  step(h) {
    const a = -this.k * (this.x - this.t) - this.c * this.v;
    this.v += a * h;
    this.x += this.v * h;
  }
  rest() {
    return Math.abs(this.v) < 0.002 && Math.abs(this.x - this.t) < 0.0005;
  }
  tune(k, c) {
    this.k = k;
    this.c = c;
  }
}

/* ------------------------------------------------------------------ */
/* Shared state: one rAF loop and one pointer listener for every sticker */
/* ------------------------------------------------------------------ */

const instances = new Set();
const active = new Set();
const pointer = { x: 0, y: 0, last: 0, known: false };
let raf = 0;
let lastT = 0;
let dragging = null;
let zTop = 10;
let seq = 0;
let gazeQueued = false;
let bound = false;
let io = null;
const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const reduced = () => !!mq?.matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rubber = (v, min, max) => (v < min ? min - (min - v) * 0.3 : v > max ? max + (v - max) * 0.3 : v);

function bindGlobal() {
  if (bound || typeof window === 'undefined') return;
  bound = true;
  const track = (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.last = performance.now();
    pointer.known = true;
    queueGaze();
  };
  window.addEventListener('pointermove', track, { passive: true });
  window.addEventListener('pointerdown', track, { passive: true });
  window.addEventListener('scroll', queueGaze, { passive: true, capture: true });
  document.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget) pointer.known = false;
  });
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) e.target.__peelpop?.setVisible(e.isIntersecting);
    },
    { rootMargin: '60px' },
  );
  mq?.addEventListener?.('change', () => instances.forEach((i) => i.syncAlive()));
  setInterval(idleGlance, 1300);
}

function queueGaze() {
  if (gazeQueued) return;
  gazeQueued = true;
  requestAnimationFrame(() => {
    gazeQueued = false;
    for (const i of instances) i.updateGaze();
  });
}

function idleGlance() {
  const idle = !pointer.known || performance.now() - pointer.last > 3500;
  if (!idle || dragging) return;
  for (const i of instances) {
    if (!i.hasEyes || !i.visible || !i.isAlive() || Math.random() > 0.3) continue;
    i.gaze.tx = (Math.random() * 2 - 1) * 0.85;
    i.gaze.ty = (Math.random() * 2 - 1) * 0.6;
    i.close = 0;
    wake(i);
  }
}

function wake(inst) {
  active.add(inst);
  if (!raf) {
    lastT = performance.now();
    raf = requestAnimationFrame(loop);
  }
}

function loop(now) {
  const dt = clamp((now - lastT) / 1000, 0.001, 0.05);
  lastT = now;
  for (const i of active) if (!i.tick(dt)) active.delete(i);
  raf = active.size ? requestAnimationFrame(loop) : 0;
}

/* ------------------------------------------------------------------ */
/* Sticker                                                             */
/* ------------------------------------------------------------------ */

const clean = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v !== undefined));

class Sticker {
  constructor(target, opts) {
    bindGlobal();
    this.target = target;
    this.user = clean(opts);
    this.o = { ...defaults, ...this.user };
    if (this.o.injectStyles) injectStyles(this.o.nonce);

    const root = document.createElement('span');
    root.className = 'pp';
    root.__peelpop = this;
    this.root = root;
    target.appendChild(root);

    this.sp = {
      s: new Spring(1, 320, 15),
      sx: new Spring(1, 420, 13),
      sy: new Spring(1, 420, 13),
      rx: new Spring(0, 210, 19),
      ry: new Spring(0, 210, 19),
      rot: new Spring(0, 190, 17),
      lift: new Spring(0, 240, 21),
      tx: new Spring(0, 1400, 75),
      ty: new Spring(0, 1400, 75),
    };
    this.gaze = { x: 0, y: 0, tx: 0, ty: 0 };
    this.close = 0;
    this.visible = false;
    this.hover = false;
    this.pressed = null;
    this.dragging = false;
    this.entered = false;
    this.foilKick = 0;
    this.timers = new Set();

    const rest = Number(this.o.rotate) || 0;
    this.sp.rot.x = rest;
    this.sp.rot.t = rest;
    this.render();
    if (this.o.enter && this.o.motion !== 'off' && !reduced()) {
      const sp = this.sp;
      sp.s.x = 1.32;
      sp.lift.x = 2.2;
      sp.rot.x = rest + (Math.random() - 0.5) * 26;
      this.apply();
    }
    this.bind();
    this.syncFlags();
    io.observe(root);
    instances.add(this);
  }

  /* ---------- rendering ---------- */

  render() {
    const o = this.o;
    const b = buildSticker(o);
    this.b = b;
    const id = `pp${++seq}`;
    const vb = VIEWBOX.join(' ');
    const root = this.root;
    root.style.setProperty('--pp-size', `${o.size}px`);
    root.style.setProperty('--pp-breath', `${(3 + Math.random() * 1.4).toFixed(2)}s`);
    root.style.setProperty('--pp-sway', `${(2 + Math.random() * 1.2).toFixed(2)}s`);
    root.dataset.ppPack = b.pack;
    root.dataset.ppSticker = b.key;

    let defs = '';
    let layers = '';
    if (o.glare) {
      const mask = `<mask id="${id}m" maskUnits="userSpaceOnUse" x="-8" y="-8" width="116" height="116"><g fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">${b.silhouette}</g></mask>`;
      const glare = `<radialGradient id="${id}g" cx="30%" cy="25%" r="55%"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
      const foil = b.foil
        ? `<linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="70" y2="40" spreadMethod="repeat"><stop offset="0" stop-color="#ff7ad9"/><stop offset=".2" stop-color="#ffe27a"/><stop offset=".4" stop-color="#7affc6"/><stop offset=".6" stop-color="#7ad0ff"/><stop offset=".8" stop-color="#c37aff"/><stop offset="1" stop-color="#ff7ad9"/></linearGradient>`
        : '';
      defs = `<defs>${mask}${glare}${foil}</defs>`;
      if (b.foil) layers += `<g class="pp-foil" mask="url(#${id}m)" opacity=".18"><rect x="-8" y="-8" width="116" height="116" fill="url(#${id}f)"/></g>`;
      layers += `<g class="pp-glare" mask="url(#${id}m)" opacity="0"><rect x="-8" y="-8" width="116" height="116" fill="url(#${id}g)"/></g>`;
    }

    root.innerHTML = `<span class="pp-shadow" aria-hidden="true"><svg viewBox="${vb}" focusable="false">${shadowMarkup(b.silhouette)}</svg></span><span class="pp-body" aria-hidden="true"><svg viewBox="${vb}" focusable="false">${defs}${backingMarkup(b.silhouette)}${b.art}${layers}</svg></span>`;

    this.body = root.querySelector('.pp-body');
    this.shadow = root.querySelector('.pp-shadow');
    this.glareEl = root.querySelector('.pp-glare');
    this.glareGrad = root.querySelector(`#${id}g`);
    this.foilEl = root.querySelector('.pp-foil');
    this.foilGrad = root.querySelector(`#${id}f`);
    this.pupils = [...root.querySelectorAll('.pp-pupil')].map((el) => ({
      el,
      m: Number(el.dataset.m) || 1,
      ex: Number(el.dataset.ex) || 0,
      snap: el.dataset.snap === '1',
    }));
    this.hasEyes = this.pupils.length > 0 && !!b.face;
    this.apply();
  }

  syncFlags() {
    const o = this.o;
    const root = this.root;
    const label = o.label ?? o.name ?? this.b.label;
    root.toggleAttribute('data-interactive', !!o.interactive);
    root.toggleAttribute('data-draggable', !!(o.interactive && o.draggable));
    if (o.interactive) {
      root.setAttribute('role', 'button');
      root.tabIndex = 0;
      root.setAttribute('aria-label', `${label}${o.draggable ? ', draggable sticker' : ' sticker'}`);
    } else {
      root.setAttribute('role', 'img');
      root.removeAttribute('tabindex');
      root.setAttribute('aria-label', `${label} sticker`);
    }
    this.syncAlive();
  }

  isAlive() {
    const o = this.o;
    return o.motion !== 'off' && !reduced() && this.visible && (o.motion !== 'hover' || this.hover || this.dragging);
  }

  syncAlive() {
    const alive = this.isAlive();
    this.root.classList.toggle('pp-alive', alive);
    if (alive && this.hasEyes) {
      if (!this.blinkT) this.scheduleBlink();
    } else if (this.blinkT) {
      clearTimeout(this.blinkT);
      this.timers.delete(this.blinkT);
      this.blinkT = 0;
    }
  }

  scheduleBlink() {
    this.blinkT = this.later(() => {
      this.blinkT = 0;
      if (!this.isAlive()) return;
      this.blink();
      if (Math.random() < 0.22) this.later(() => this.blink(), 320);
      this.scheduleBlink();
    }, 1600 + Math.random() * 4400);
  }

  blink() {
    const root = this.root;
    root.classList.add('pp-blink');
    this.later(() => root.classList.remove('pp-blink'), 210);
  }

  later(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  setVisible(v) {
    this.visible = v;
    if (v && !this.entered) {
      this.entered = true;
      const sp = this.sp;
      if (sp.s.x !== 1 || sp.lift.x !== 0) this.later(() => wake(this), this.o.delay || 0);
    }
    this.syncAlive();
    if (v) this.updateGaze();
  }

  /* ---------- per-frame ---------- */

  tick(dt) {
    const sp = this.sp;
    let moving = false;
    const snap = reduced();
    const steps = Math.max(1, Math.ceil(dt / 0.006));
    const h = dt / steps;
    for (const key in sp) {
      const s = sp[key];
      if (snap || s.rest()) {
        s.x = s.t;
        s.v = 0;
        continue;
      }
      for (let i = 0; i < steps; i++) s.step(h);
      moving = true;
    }
    if (!moving && Math.abs(sp.rot.t) >= 360) {
      sp.rot.t %= 360;
      sp.rot.x = sp.rot.t;
    }
    const g = this.gaze;
    const a = snap ? 1 : 1 - Math.exp(-dt * 15);
    g.x += (g.tx - g.x) * a;
    g.y += (g.ty - g.y) * a;
    if (Math.abs(g.tx - g.x) > 0.002 || Math.abs(g.ty - g.y) > 0.002) moving = true;
    if (this.foilKick > 0.01) {
      this.foilKick *= Math.exp(-dt * 2.2);
      moving = true;
    } else this.foilKick = 0;
    this.apply();
    return moving || this.dragging;
  }

  apply() {
    const { sp, o } = this;
    const size = o.size;
    const lift = Math.max(-0.2, sp.lift.x);
    const up = lift * size * 0.07;
    const sX = sp.s.x * sp.sx.x;
    const sY = sp.s.x * sp.sy.x;
    this.root.style.transform = sp.tx.x || sp.ty.x ? `translate3d(${sp.tx.x.toFixed(2)}px,${sp.ty.x.toFixed(2)}px,0)` : '';
    this.body.style.transform = `perspective(${size * 4}px) translate3d(0,${(-up).toFixed(2)}px,0) rotate(${sp.rot.x.toFixed(2)}deg) rotateX(${sp.rx.x.toFixed(2)}deg) rotateY(${sp.ry.x.toFixed(2)}deg) scale(${sX.toFixed(4)},${sY.toFixed(4)})`;
    const spread = 1 + Math.max(0, lift) * 0.07;
    this.shadow.style.transform = `translate3d(${(-sp.ry.x * size * 0.004).toFixed(2)}px,${(size * 0.035 + up * 0.6).toFixed(2)}px,0) rotate(${sp.rot.x.toFixed(2)}deg) scale(${(sX * spread).toFixed(4)},${(sY * spread * 0.97).toFixed(4)})`;
    this.shadow.style.opacity = Math.max(0.07, 0.2 - Math.max(0, lift) * 0.05).toFixed(3);

    const T = o.tilt || 1;
    const ix = clamp(-sp.ry.x / T, -1.5, 1.5);
    const iy = clamp(sp.rx.x / T, -1.5, 1.5);
    if (this.glareEl) {
      const strength = clamp((Math.abs(ix) + Math.abs(iy)) * 0.55 + (this.hover ? 0.25 : 0) + Math.max(0, lift) * 0.12, 0, 1);
      this.glareEl.setAttribute('opacity', strength.toFixed(3));
      this.glareGrad.setAttribute('cx', `${(50 + ix * 38).toFixed(1)}%`);
      this.glareGrad.setAttribute('cy', `${(50 + iy * 38).toFixed(1)}%`);
    }
    if (this.foilEl) {
      const k = this.foilKick;
      this.foilEl.setAttribute('opacity', clamp(0.16 + (Math.abs(ix) + Math.abs(iy)) * 0.22 + k * 0.35, 0, 0.6).toFixed(3));
      this.foilGrad.setAttribute('gradientTransform', `translate(${((ix - iy) * 35 + k * 90).toFixed(1)} 0)`);
    }

    const g = this.gaze;
    for (const p of this.pupils) {
      let x = g.x * p.m;
      const y = g.y * p.m;
      if (this.close) x -= Math.sign(p.ex) * p.m * 0.7 * this.close;
      if (p.snap) {
        const q = p.m / 2;
        p.el.style.transform = `translate(${Math.round(x / q) * q}px,${Math.round(y / q) * q}px)`;
      } else p.el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`;
    }
  }

  updateGaze() {
    if (!this.hasEyes || !this.visible) return;
    let px;
    let py;
    if (dragging && dragging !== this) {
      const r = dragging.root.getBoundingClientRect();
      px = r.left + r.width / 2;
      py = r.top + r.height / 2;
    } else if (pointer.known && performance.now() - pointer.last < 4000) {
      px = pointer.x;
      py = pointer.y;
    } else return;
    const r = this.root.getBoundingClientRect();
    const [fx, fy] = this.b.face;
    const cx = r.left + ((fx - VIEWBOX[0]) / VIEWBOX[2]) * r.width;
    const cy = r.top + ((fy - VIEWBOX[1]) / VIEWBOX[3]) * r.height;
    const dx = px - cx;
    const dy = py - cy;
    const d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, d / (this.o.size * 0.9));
    this.gaze.tx = (dx / d) * reach;
    this.gaze.ty = (dy / d) * reach;
    const near = this.o.size * 0.2;
    this.close = !dragging && d < near ? 1 - d / near : 0;
    wake(this);
  }

  /* ---------- input ---------- */

  bind() {
    const r = this.root;
    this.h = {
      pointerenter: (e) => this.onEnter(e),
      pointerleave: (e) => this.onLeave(e),
      pointermove: (e) => this.onMove(e),
      pointerdown: (e) => this.onDown(e),
      pointerup: (e) => this.onUp(e, false),
      pointercancel: (e) => this.onUp(e, true),
      keydown: (e) => this.onKey(e),
      dragstart: (e) => e.preventDefault(),
    };
    for (const [k, fn] of Object.entries(this.h)) r.addEventListener(k, fn);
  }

  tiltFrom(e, dir) {
    const r = this.root.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width, 0, 1);
    const py = clamp((e.clientY - r.top) / r.height, 0, 1);
    const T = this.o.tilt;
    this.sp.rx.t = (py - 0.5) * 2 * T * dir;
    this.sp.ry.t = -(px - 0.5) * 2 * T * dir;
  }

  onEnter(e) {
    if (e.pointerType === 'touch' || !this.o.interactive) return;
    this.hover = true;
    if (!this.dragging) {
      this.sp.s.t = 1.06;
      this.sp.lift.t = 0.45;
    }
    this.syncAlive();
    wake(this);
  }

  onLeave(e) {
    // A press that slides off a non-draggable sticker is cancelled
    if (this.pressed && !this.dragging) this.pressed = null;
    if (e.pointerType === 'touch') {
      this.rest();
      wake(this);
      return;
    }
    this.hover = false;
    if (!this.pressed) this.rest();
    this.syncAlive();
    wake(this);
  }

  rest() {
    const sp = this.sp;
    sp.s.t = this.hover ? 1.06 : 1;
    sp.lift.t = this.hover ? 0.45 : 0;
    sp.rx.t = 0;
    sp.ry.t = 0;
    sp.sx.t = 1;
    sp.sy.t = 1;
  }

  onMove(e) {
    if (!this.o.interactive) return;
    const p = this.pressed;
    if (p && p.id === e.pointerId) {
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      if (!this.dragging && this.o.draggable && Math.hypot(dx, dy) > 5) this.startDrag(p);
      if (this.dragging) {
        const now = performance.now();
        const dt = Math.max(8, now - p.lastT) / 1000;
        p.vx = p.vx * 0.6 + ((e.clientX - p.lastX) / dt) * 0.4;
        p.vy = p.vy * 0.6 + ((e.clientY - p.lastY) / dt) * 0.4;
        p.lastX = e.clientX;
        p.lastY = e.clientY;
        p.lastT = now;
        const b = this.bounds;
        const sp = this.sp;
        sp.tx.t = b ? rubber(p.baseX + dx, b.minX, b.maxX) : p.baseX + dx;
        sp.ty.t = b ? rubber(p.baseY + dy, b.minY, b.maxY) : p.baseY + dy;
        sp.rot.t = p.rot0 + clamp(p.vx * 0.012, -24, 24);
        sp.rx.t = clamp(p.vy * 0.012, -14, 14);
        sp.ry.t = clamp(-p.vx * 0.008, -14, 14);
        queueGaze();
      } else this.tiltFrom(e, -0.6);
      wake(this);
      return;
    }
    if (this.hover && !this.dragging) {
      this.tiltFrom(e, 1);
      wake(this);
    }
  }

  onDown(e) {
    if (!this.o.interactive || e.button > 0) return;
    const sp = this.sp;
    this.pressed = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, lastT: performance.now(), vx: 0, vy: 0, baseX: sp.tx.t, baseY: sp.ty.t, rot0: sp.rot.t };
    if (this.o.draggable) {
      e.preventDefault();
      try {
        this.root.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    sp.sx.t = 1.07;
    sp.sy.t = 0.92;
    sp.s.t = 0.96;
    sp.lift.t = -0.1;
    this.tiltFrom(e, -0.6);
    if (this.o.haptics) haptic(5);
    wake(this);
  }

  onUp(e, cancelled) {
    const p = this.pressed;
    if (!p || p.id !== e.pointerId) return;
    this.pressed = null;
    try {
      this.root.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (this.dragging) this.endDrag(p);
    else {
      this.rest();
      this.sp.s.v += 3.5;
      if (this.hover) this.tiltFrom(e, 1);
      if (!cancelled) this.react();
    }
    wake(this);
  }

  resolveBounds() {
    const d = this.o.draggable;
    const b = d && typeof d === 'object' ? d.bounds : 'parent';
    if (!b) return null;
    if (b === 'viewport' || b === window) return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    const el = b === 'parent' ? this.target.parentElement || this.target : typeof b === 'string' ? document.querySelector(b) : b;
    return el?.getBoundingClientRect() ?? null;
  }

  computeBounds() {
    const br = this.resolveBounds();
    if (!br) return null;
    const rr = this.root.getBoundingClientRect();
    const left = rr.left - this.sp.tx.x;
    const top = rr.top - this.sp.ty.x;
    const pad = this.o.size * 0.06;
    return {
      minX: br.left - left - pad,
      maxX: br.right - (left + rr.width) + pad,
      minY: br.top - top - pad,
      maxY: br.bottom - (top + rr.height) + pad,
    };
  }

  startDrag(p) {
    const sp = this.sp;
    this.dragging = true;
    dragging = this;
    this.bounds = this.computeBounds();
    this.root.classList.add('is-dragging');
    this.root.style.zIndex = String(++zTop);
    sp.tx.tune(1400, 75);
    sp.ty.tune(1400, 75);
    sp.s.t = 1.12;
    sp.lift.t = 1.5;
    sp.sx.t = 1;
    sp.sy.t = 1;
    p.lastT = performance.now();
    if (this.o.sound) playSound('lift', this.pitch());
    if (this.o.haptics) haptic(8);
    this.emit('dragstart');
    this.syncAlive();
  }

  endDrag(p) {
    const sp = this.sp;
    const o = this.o;
    this.dragging = false;
    dragging = null;
    this.root.classList.remove('is-dragging');
    const inertia = !(o.draggable && typeof o.draggable === 'object' && o.draggable.inertia === false);
    const fresh = performance.now() - p.lastT < 80;
    const vx = inertia && fresh ? p.vx : 0;
    const vy = inertia && fresh ? p.vy : 0;
    let tx = sp.tx.t + vx * 0.11;
    let ty = sp.ty.t + vy * 0.11;
    const b = this.bounds;
    if (b) {
      tx = clamp(tx, b.minX, b.maxX);
      ty = clamp(ty, b.minY, b.maxY);
    }
    sp.tx.tune(150, 21);
    sp.ty.tune(150, 21);
    sp.tx.t = tx;
    sp.ty.t = ty;
    // Land slightly askew, the way a real sticker does
    sp.rot.t = p.rot0 + clamp(vx * 0.004, -10, 10) + (Math.random() - 0.5) * 6;
    sp.rx.t = 0;
    sp.ry.t = 0;
    sp.s.t = this.hover ? 1.06 : 1;
    sp.lift.t = 0;
    this.later(() => {
      sp.sx.v += 2.6;
      sp.sy.v -= 2.6;
      if (o.sound) playSound('drop', this.pitch());
      if (o.haptics) haptic(12);
      wake(this);
    }, 140);
    this.emit('drop', { x: tx, y: ty });
    o.onDrop?.({ x: tx, y: ty, sticker: this.b.key });
    this.syncAlive();
    queueGaze();
  }

  onKey(e) {
    if (!this.o.interactive) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const sp = this.sp;
      sp.sx.x = 1.08;
      sp.sy.x = 0.9;
      this.react();
      return;
    }
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (this.o.draggable && dirs[e.key]) {
      e.preventDefault();
      const step = e.shiftKey ? 40 : 12;
      const b = this.computeBounds();
      const sp = this.sp;
      sp.tx.tune(320, 26);
      sp.ty.tune(320, 26);
      sp.tx.t = b ? clamp(sp.tx.t + dirs[e.key][0] * step, b.minX, b.maxX) : sp.tx.t + dirs[e.key][0] * step;
      sp.ty.t = b ? clamp(sp.ty.t + dirs[e.key][1] * step, b.minY, b.maxY) : sp.ty.t + dirs[e.key][1] * step;
      sp.rot.v += dirs[e.key][0] * 60;
      wake(this);
    }
  }

  /* ---------- reactions ---------- */

  pitch() {
    return clamp(1.25 - this.o.size / 400, 0.7, 1.3);
  }

  emit(type, detail = {}) {
    this.root.dispatchEvent(new CustomEvent(`peelpop:${type}`, { bubbles: true, detail: { sticker: this.b.key, pack: this.b.pack, ...detail } }));
  }

  react() {
    const now = performance.now();
    if (now - (this.lastReact || 0) < 140) return;
    this.lastReact = now;
    const { root, sp, o, b } = this;
    const calm = reduced() || o.motion === 'off';
    root.classList.add('is-react');
    clearTimeout(this.reactT);
    this.reactT = this.later(() => root.classList.remove('is-react'), 1100);
    const colors = [...b.colors, '#ffffff'];
    let sound = 'pop';
    let kind = ['dot', 'sparkle'];

    if (b.pack === 'odds') {
      kind = b.fx || ['sparkle'];
      sound = 'coo';
      if (b.move === 'fly') {
        sp.tx.v += 900;
        sp.ty.v -= 620;
        sp.rot.v -= 160;
        sp.lift.v += 18;
      } else if (b.move === 'inch') {
        sp.sx.x = 1.24;
        sp.sy.x = 0.9;
        sp.tx.v += 260;
      } else {
        sp.sx.x = b.move === 'thud' ? 0.9 : 1.14;
        sp.sy.x = b.move === 'thud' ? 1.14 : 0.86;
        sp.lift.v += 14;
      }
      root.classList.remove('is-act');
      void root.getBoundingClientRect();
      root.classList.add('is-act');
      clearTimeout(this.actT);
      this.actT = this.later(() => root.classList.remove('is-act'), 1100);
    } else if (b.pack === 'blob') {
      sp.sx.x = 1.2;
      sp.sy.x = 0.8;
      sp.lift.v += 16;
      kind = ['heart', 'dot', 'heart'];
    } else if (b.pack === 'badge') {
      if (!calm) sp.rot.t += 360;
      sp.s.v += 4;
      this.foilKick = 1;
      sound = 'chime';
      kind = ['sparkle'];
    } else if (b.pack === 'pixel') {
      sp.s.v += 2;
      sound = 'blip';
      kind = ['pixel'];
      if (!calm) this.explode();
    } else {
      sp.s.v += 3;
      sound = 'scribble';
      kind = ['confetti', 'sparkle'];
      root.classList.remove('is-redraw');
      // restart the draw animation on rapid clicks
      void root.getBoundingClientRect();
      root.classList.add('is-redraw');
      clearTimeout(this.drawT);
      this.drawT = this.later(() => root.classList.remove('is-redraw'), 900);
    }
    if (!calm) burst(root, { kind, colors, count: b.pack === 'odds' ? 7 : 9, size: o.size, clean: b.pack === 'odds' });
    if (o.sound) playSound(sound, this.pitch());
    if (o.haptics) haptic(10);
    this.emit('react');
    o.onReact?.({ sticker: b.key, pack: b.pack });
    wake(this);
  }

  explode() {
    const cells = this.root.querySelectorAll('.pp-px');
    cells.forEach((el, i) => {
      const rect = el.firstElementChild;
      const x = Number(rect.getAttribute('x')) + 4.4 - 50;
      const y = Number(rect.getAttribute('y')) + 4.4 - 50;
      const dx = x * 0.55 + (Math.random() - 0.5) * 10;
      const dy = y * 0.55 + (Math.random() - 0.5) * 10 - 6;
      el.animate(
        [
          { transform: 'translate(0,0)' },
          { transform: `translate(${dx}px,${dy}px) rotate(${(Math.random() - 0.5) * 90}deg) scale(.8)`, offset: 0.4 },
          { transform: 'translate(0,0)' },
        ],
        { duration: 760, delay: i * 3, easing: 'cubic-bezier(.3,.7,.25,1)' },
      );
    });
  }

  /* ---------- public ---------- */

  update(next = {}, replace = false) {
    const before = this.o;
    this.user = replace ? clean(next) : { ...this.user, ...clean(next) };
    this.o = { ...defaults, ...this.user };
    if (VISUAL.some((k) => before[k] !== this.o[k] && !(Array.isArray(before[k]) && String(before[k]) === String(this.o[k])))) this.render();
    this.syncFlags();
    wake(this);
  }

  refresh() {
    this.o = { ...defaults, ...this.user };
    this.syncFlags();
  }

  moveTo(x, y) {
    const sp = this.sp;
    sp.tx.tune(150, 21);
    sp.ty.tune(150, 21);
    sp.tx.t = x;
    sp.ty.t = y;
    wake(this);
  }

  reset() {
    this.moveTo(0, 0);
    this.sp.rot.t = Number(this.o.rotate) || 0;
  }

  destroy() {
    for (const [k, fn] of Object.entries(this.h)) this.root.removeEventListener(k, fn);
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    io?.unobserve(this.root);
    instances.delete(this);
    active.delete(this);
    if (dragging === this) dragging = null;
    this.root.remove();
  }
}

/**
 * Render an interactive sticker into `target` and return its controller.
 */
export function createSticker(target, opts = {}) {
  if (typeof document === 'undefined') throw new Error('createSticker needs a DOM. Use renderStickerSvg on the server.');
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) throw new Error(`peelpop: no element for ${target}`);
  const s = new Sticker(el, opts);
  return {
    el: s.root,
    get sticker() {
      return s.b.key;
    },
    get pack() {
      return s.b.pack;
    },
    get position() {
      return { x: s.sp.tx.t, y: s.sp.ty.t };
    },
    react: () => s.react(),
    update: (o, replace) => s.update(o, replace),
    moveTo: (x, y) => s.moveTo(x, y),
    reset: () => s.reset(),
    destroy: () => s.destroy(),
  };
}

/** Change defaults for every sticker, including ones already on the page. */
export function configure(opts = {}) {
  Object.assign(defaults, clean(opts));
  for (const i of instances) i.refresh();
  return { ...defaults };
}
