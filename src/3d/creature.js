/*
 * A creature: a sculpted body plus a small nervous system. It breathes, blinks, watches, startles,
 * enjoys being stroked, sulks when poked too much, dozes off when ignored and catches yawns.
 */
import { CAST, MASCOTS } from './cast.js';
import { sculpt, linear } from './sculpt.js';
import { initGL, renderAll, ray, OVERSCAN, MAX_BONES, VIEW } from './gl.js';
import { injectStyles } from '../styles.js';
import { burst, playSound, haptic } from '../fx.js';

const { sin, cos, abs, min, max, PI, hypot, exp, random } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const bump = (u) => sin(clamp(u, 0, 1) * PI);
const ease = (u) => (u = clamp(u, 0, 1), u * u * (3 - 2 * u));
const pick = (a) => a[(random() * a.length) | 0];

/* ---------- moods: what the face and posture settle towards ---------- */

const CALM = { lidU: 0, lidL: 0, slant: 0, curve: 1, open: 0, width: 1, blush: 0.55, pupil: 1, droop: 0, breath: 1, rate: 1 };
const FACES = {
  calm: {},
  curious: { pupil: 1.12, lidU: -0.05, curve: 0.85 },
  happy: { lidL: 1, curve: 1.5, open: 1, blush: 1, width: 1.12, droop: -0.5 },
  bliss: { lidL: 0.95, curve: 1.35, blush: 1.15, droop: 0.15, rate: 0.7, breath: 1.5 },
  startled: { lidU: -0.12, pupil: 0.62, open: 0.75, curve: 0.15, width: 0.62, droop: -0.9, rate: 2.4 },
  grumpy: { lidU: 0.34, slant: 0.42, curve: -1.1, width: 0.85, blush: 0.8, droop: 0.3, rate: 1.5 },
  sleepy: { lidU: 0.52, curve: 0.4, droop: 0.7, blush: 0.6, rate: 0.7, breath: 1.4 },
  yawn: { lidU: 0.95, open: 2.3, curve: 0.2, width: 0.95, droop: -0.4, breath: 2.6 },
  asleep: { lidU: 1, curve: 0.55, width: 0.75, droop: 1, blush: 0.75, rate: 0.5, breath: 2.2 },
  dizzy: { lidU: 0.18, curve: -0.35, open: 0.5, width: 0.8, droop: 0.8, pupil: 0.8 },
};
export const MOODS = Object.keys(FACES);

/* ---------- moves: short performances. u runs 0..1; o is added to the pose ---------- */

const hopArc = (u) => (u < 0.18 ? 0 : u > 0.8 ? 0 : bump((u - 0.18) / 0.62));
const crouch = (u) => (u < 0.18 ? -bump(u / 0.18) * 0.2 : u > 0.8 ? -bump((u - 0.8) / 0.2) * 0.22 : bump((u - 0.18) / 0.62) * 0.1);
const MOVES = {
  hop: [0.7, (u, o) => { o.y += hopArc(u) * 0.38; o.sq += crouch(u); o.arm += hopArc(u) * 1.3; }],
  spin: [0.95, (u, o) => { o.y += hopArc(u) * 0.34; o.sq += crouch(u); o.yaw += ease((u - 0.12) / 0.7) * PI * 2; o.arm += hopArc(u) * 1.5; }],
  leap: [1.05, (u, o) => { o.sq += crouch(u) * 1.6; o.y += hopArc(u) * 0.62; o.pitch -= hopArc(u) * 0.35; }],
  vanish: [1.7, (u, o) => { const g = bump(u); o.alpha *= 1 - min(1, g * 1.35) * 0.93; o.y += g * 0.2; o.twist += sin(u * PI * 2) * 0.9; o.sq += g * 0.12; }],
  wave: [1.5, (u, o, t) => { const g = bump(u); o.leg += g; o.y += g * 0.1; o.roll += sin(t * 9) * 0.07 * g; o.sq += g * 0.08; }],
  flutter: [1.3, (u, o, t) => { const g = bump(u); o.gill += g; o.roll += sin(t * 11) * 0.09 * g; o.y += abs(sin(t * 11)) * 0.09 * g; o.arm += g * 0.9; }],
  flap: [1.3, (u, o, t) => { const g = bump(u); o.arm += g * (0.9 + sin(t * 34) * 0.7); o.y += g * 0.16; o.sq += g * 0.06; }],
  stretch: [1.7, (u, o) => { const g = bump(u); o.sq += g * 0.2 - bump(u * 2.4) * 0.12; o.pitch -= g * 0.18; o.tail += g * 0.8; o.ear -= g * 0.3; }],
  puff: [1.5, (u, o) => { const g = u < 0.6 ? ease(u / 0.6) : 1 - ease((u - 0.6) / 0.14); o.fat += g * 0.2; o.sq += g * 0.06; o.blush += g * 0.5; if (u > 0.6) o.sq -= bump((u - 0.6) / 0.4) * 0.16; }],
  bloom: [1.4, (u, o) => { const g = bump(u); o.flower += g; o.arm += g * 0.5; o.sq += g * 0.07 + bump(u * 3) * 0.04; o.roll += sin(u * PI * 4) * 0.06; }],
  rain: [1.8, (u, o, t) => { const g = bump(u); o.sq -= g * 0.1; o.fat += g * 0.07; o.x += sin(t * 42) * 0.014 * g; o.y += g * 0.08; }],
  stomp: [1.2, (u, o) => { const s = u * 4; o.roll += sin(s * PI) * 0.17 * (1 - u * 0.4); o.y += abs(sin(s * PI)) * 0.13; o.arm += 0.9 * bump(u); o.tail += sin(s * PI) * 0.6; }],
  buzz: [1.5, (u, o) => { const a = ease(u) * PI * 2; o.x += sin(a) * 0.3; o.y += (1 - cos(a)) * 0.16; o.roll -= cos(a) * bump(u) * 0.35; o.yaw += sin(a) * 0.5; }],
  roll: [1.1, (u, o) => { o.roll -= ease(u) * PI * 2; o.y += bump(u) * 0.12; }],
  jelly: [1.2, (u, o) => { const d = (1 - u) ** 1.6; o.sq += sin(u * PI * 7) * 0.2 * d; o.bend += sin(u * PI * 5) * 0.16 * d; }],
  pucker: [1.1, (u, o, t) => { const g = bump(u); o.fat -= g * 0.1; o.sq -= g * 0.06; o.roll += sin(t * 46) * 0.05 * g; o.pucker += g; }],
  swing: [1.4, (u, o) => { const d = 1 - u; o.roll += sin(u * PI * 5) * 0.28 * d; o.twin += sin(u * PI * 5 + 0.7) * 0.4 * d; }],
  shock: [0.8, (u, o) => { const g = 1 - u; o.x += (random() - 0.5) * 0.12 * g; o.roll += (random() - 0.5) * 0.2 * g; o.glow += g * 0.12; o.sq += g * 0.12; }],
  nod: [1.6, (u, o) => { o.roll += sin(u * PI * 3) * 0.26 * (1 - u); o.y += bump(u) * 0.08; }],
  tilt: [1.6, (u, o) => { o.roll += bump(u) * 0.16; }],
  peek: [1.3, (u, o) => { o.yaw += sin(u * PI * 2) * 0.4; }],
  shiver: [0.6, (u, o, t) => { o.x += sin(t * 60) * 0.018 * (1 - u); o.sq -= bump(u) * 0.06; }],
  sigh: [1.6, (u, o) => { o.fat += bump(u * 1.6) * 0.05; o.sq -= bump((u - 0.4) / 0.6) * 0.06; }],
};
export const MOVE_NAMES = Object.keys(MOVES);

const FX = {
  rain: ['drop'], bloom: ['heart', 'sparkle'], puff: ['steam'], shock: ['sparkle'], vanish: ['sparkle'], wave: ['dot'],
  flutter: ['heart'], pucker: ['drop'], spin: ['sparkle', 'heart'], default: ['heart', 'sparkle'],
};

/* ---------- springs ---------- */

class Spring {
  constructor(k, c, x = 0) { this.k = k; this.c = c; this.x = x; this.t = x; this.v = 0; }
  step(h) { this.v += (-this.k * (this.x - this.t) - this.c * this.v) * h; this.x += this.v * h; }
}

/* ---------- shared: one loop, one pointer, one renderer ---------- */

const all = new Set();
const queue = [];
const meshes = new Map();
const ptr = { x: 0, y: 0, t: -1e9, vx: 0, vy: 0, known: false, touch: false };
const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let raf = 0;
let last = 0;
let frame = 0;
let io = null;
let bound = false;
let held = null;
let scrollV = 0;
let scrollY0 = 0;

function bindGlobal() {
  if (bound) return;
  bound = true;
  const move = (e) => {
    const now = performance.now();
    const dt = max(8, now - ptr.t) / 1000;
    if (ptr.known && dt < 0.2) {
      ptr.vx = ptr.vx * 0.7 + ((e.clientX - ptr.x) / dt) * 0.3;
      ptr.vy = ptr.vy * 0.7 + ((e.clientY - ptr.y) / dt) * 0.3;
    } else ptr.vx = ptr.vy = 0;
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.t = now;
    ptr.known = true;
    ptr.touch = e.pointerType === 'touch';
    kick();
  };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) ptr.known = false; });
  scrollY0 = scrollY;
  addEventListener('scroll', () => {
    scrollV += clamp((scrollY - scrollY0) / innerHeight, -0.4, 0.4);
    scrollY0 = scrollY;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { last = 0; kick(); });
  io = new IntersectionObserver((es) => {
    for (const e of es) e.target.__pal?.setVisible(e.isIntersecting);
    kick();
  }, { rootMargin: '80px' });
}

function kick() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(loop);
}

function loop(now) {
  raf = 0;
  const dt = clamp((now - (last || now - 16)) / 1000, 0.001, 0.05);
  last = now;
  frame++;
  // Sculpt at most one new body per frame so the page never stalls
  const next = queue.findIndex((p) => p.visible);
  if (next >= 0) queue.splice(next, 1)[0].hatch();
  const draw = [];
  let alive = queue.some((p) => p.visible);
  let i = 0;
  for (const p of all) {
    i++;
    if (!p.visible || !p.mesh) continue;
    p.lag += dt;
    const calm = mq?.matches || p.o.motion === 'off';
    if (calm && !p.dirty) continue;
    alive = alive || !calm;
    // Resting creatures run at half rate, taking turns
    if (!calm && !p.busy() && (frame + i) % 2) continue;
    p.tick(min(p.lag, 0.05), now / 1000, calm);
    p.lag = 0;
    draw.push(p.item());
  }
  scrollV *= exp(-dt * 9);
  if (draw.length) renderAll(draw);
  if (alive) kick();
}

/* ---------- the creature ---------- */

const DEFAULTS = { pal: 'pop', size: 160, motion: 'auto', interactive: true, draggable: false, sound: false, haptics: false, enter: true, sleep: true, turn: 1, injectStyles: true };

class Creature {
  constructor(target, opts) {
    bindGlobal();
    this.o = { ...DEFAULTS, ...opts };
    if (this.o.injectStyles) injectStyles(this.o.nonce);
    const root = (this.root = document.createElement('span'));
    root.className = 'pp pp-3d';
    root.__pal = this;
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d');
    root.appendChild(this.canvas);
    target.appendChild(root);

    this.sp = {
      sq: new Spring(230, 9), bx: new Spring(120, 7), bz: new Spring(120, 8), roll: new Spring(150, 11),
      yaw: new Spring(60, 12), pitch: new Spring(70, 13), dent: new Spring(420, 14), y: new Spring(130, 15),
      px: new Spring(210, 8), py: new Spring(210, 9), tx: new Spring(260, 26), ty: new Spring(260, 26), pop: new Spring(190, 13, 1),
    };
    this.face = { ...CALM, gx: 0, gy: 0, close: 0 };
    this.mood = 'calm';
    this.moodUntil = 0;
    this.phase = random() * 20;
    this.breathT = random() * 6;
    this.lag = 0;
    this.pokes = 0;
    this.stroke = 0;
    this.shake = 0;
    this.glance = { x: 0, y: 0, until: 0 };
    this.nextIdle = 2 + random() * 5;
    this.nextBlink = 1 + random() * 4;
    this.blinkT = -1;
    this.lastSeen = performance.now() / 1000;
    this.boneS = {};
    this.dentAt = [0, 0.8, 0.6];
    this.dentDir = [0, 0, -1];
    this.timers = new Set();
    this.S = { root: new Float32Array(16), bones: new Float32Array(16 * MAX_BONES), scale: [1, 1, 1], pull: [0, 0, 0], bend: [0, 0, 0, 0], mouth: [0, 0, 0, 0], mouth2: [0, 0, 0], lids: [0, 0, 0, 0], gaze: [0, 0, 0, 0], shadowBox: [0, 0, 0, 0], face: [0, 0] };
    this.cast();
    this.bind();
    all.add(this);
    io.observe(root);
  }

  /** Pick up a character definition. */
  cast() {
    const def = (this.def = CAST[this.o.pal] || CAST.pop);
    this.id = def.id;
    this.look = this.o.look || def.look;
    this.traits = def.traits;
    const { root, o, S } = this;
    root.style.setProperty('--pp-size', `${o.size}px`);
    root.dataset.ppPack = '3d';
    root.dataset.ppSticker = `3d/${def.id}`;
    root.toggleAttribute('data-interactive', !!o.interactive);
    root.toggleAttribute('data-draggable', !!(o.interactive && o.draggable));
    const label = o.label || `${def.name} the ${def.kind}`;
    root.setAttribute('aria-label', label);
    root.setAttribute('role', o.interactive ? 'button' : 'img');
    if (o.interactive) root.tabIndex = 0;
    else root.removeAttribute('tabindex');
    const dpr = min(2, globalThis.devicePixelRatio || 1);
    this.px = clamp(Math.round(o.size * OVERSCAN * dpr), 48, 1400);
    this.canvas.width = this.canvas.height = this.px;
    S.look = this.look;
    S.lidCol = linear(def.lid);
    S.cheekCol = linear(def.blush);
    S.cheek = def.cheeks ? [def.cheeks.x, def.cheeks.y, def.cheeks.r] : [0, 0, 0];
    S.sclera = linear(def.eyes.beady ? '#1b1621' : '#ffffff');
    S.iris = linear('#17121b');
    S.top = 1.5;
    S.face = [def.faceX || 0, 0];
    this.mesh = meshes.get(def.id) || null;
    this.boneS = {};
    if (!this.mesh) {
      if (!queue.includes(this)) queue.push(this);
    } else this.born();
    this.dirty = true;
    kick();
  }

  hatch() {
    if (!initGL()) {
      this.root.classList.add('pp-no3d');
      return;
    }
    if (!meshes.has(this.def.id)) meshes.set(this.def.id, sculpt(this.def));
    this.mesh = meshes.get(this.def.id);
    this.born();
  }

  born() {
    this.dirty = true;
    this.root.classList.add('is-ready');
    if (this.o.enter && !this.wasBorn && !mq?.matches && this.o.motion !== 'off') {
      this.sp.pop.x = 0.01;
      this.sp.sq.v = 5;
      this.sp.yaw.x = -1.4;
      this.later(() => this.feel('happy', 700), 260);
    }
    this.wasBorn = true;
  }

  later(fn, ms) {
    const id = setTimeout(() => { this.timers.delete(id); fn(); }, ms);
    this.timers.add(id);
  }

  setVisible(v) {
    this.visible = v;
    if (v) this.lastSeen = max(this.lastSeen, performance.now() / 1000 - 6);
  }

  busy() {
    return this.hover || this.pressed || this.act || this.sp.pop.x < 0.98 || abs(this.sp.sq.v) > 0.05 || performance.now() - ptr.t < 1500;
  }

  item() {
    return { key: this.def.id, mesh: this.mesh, state: this.S, ctx: this.ctx, px: this.px };
  }

  /* ---------- feelings ---------- */

  feel(mood, ms = 1400) {
    if (!FACES[mood]) return;
    if (mood !== this.mood) {
      this.mood = mood;
      this.root.dataset.ppMood = mood;
      this.emit('mood', { mood });
    }
    this.moodUntil = ms === Infinity ? Infinity : performance.now() / 1000 + ms / 1000;
    this.dirty = true;
    kick();
  }

  do(name) {
    if (!MOVES[name]) return;
    this.act = { name, u: 0 };
    this.dirty = true;
    kick();
  }

  emit(type, detail = {}) {
    this.root.dispatchEvent(new CustomEvent(`peelpop:${type}`, { bubbles: true, detail: { sticker: `3d/${this.id}`, pack: '3d', ...detail } }));
  }

  voice(kind) {
    if (this.o.sound) playSound(kind, clamp(1.35 - this.o.size / 700, 0.75, 1.3) * (0.94 + random() * 0.12) * (1 + (this.id.length % 4) * 0.08));
  }

  puff(kind, count = 7) {
    if (mq?.matches) return;
    burst(this.root, { kind, colors: [this.def.lid, '#ff6b8b', '#ffd447'], count, size: this.o.size, clean: true });
  }

  /** Someone tapped it. Pleased at first; less so the sixth time. */
  react() {
    const now = performance.now() / 1000;
    this.pokes = now - (this.lastPoke || 0) < 1.1 ? this.pokes + 1 : 1;
    this.lastPoke = now;
    this.lastSeen = now;
    if (this.mood === 'asleep') return this.wake(true);
    if (this.mood === 'grumpy') {
      this.do('shiver');
      this.feel('grumpy', 2600);
      this.voice('grump');
    } else if (this.pokes >= 6) {
      this.feel('grumpy', 3600);
      this.do('stomp');
      this.voice('grump');
      this.pokes = 0;
    } else {
      const move = this.pokes % 3 === 2 ? 'jelly' : this.def.move;
      this.do(move);
      this.feel(move === 'pucker' ? 'startled' : 'happy', 1500);
      this.voice('coo');
      if (this.pokes !== 2) this.puff(FX[move] || FX.default, move === 'rain' ? 12 : 7);
    }
    if (this.o.haptics) haptic(8);
    this.emit('react', { mood: this.mood });
    this.o.onReact?.({ sticker: `3d/${this.id}`, pack: '3d', mood: this.mood });
  }

  wake(rude) {
    this.feel('startled', rude ? 900 : 500);
    this.do('hop');
    this.voice('pop');
    this.lastSeen = performance.now() / 1000;
    this.later(() => this.mood !== 'grumpy' && this.feel(rude ? 'curious' : 'happy', 900), rude ? 900 : 520);
  }

  yawn() {
    this.feel('yawn', 1500);
    this.do('sigh');
    this.voice('yawn');
    // Yawns are contagious
    for (const p of all) if (p !== this && p.visible && p.mesh && (p.mood === 'calm' || p.mood === 'sleepy') && random() < 0.35) p.later(() => p.mood !== 'yawn' && p.mood !== 'asleep' && p.quietYawn(), 700 + random() * 1600);
  }

  quietYawn() {
    this.feel('yawn', 1300);
    this.do('sigh');
  }

  /** Decide what to do when nobody is asking for anything. */
  live(now, dt) {
    if (now > this.moodUntil) {
      if (this.mood === 'yawn') this.feel(now - this.lastSeen > 16 ? 'sleepy' : 'calm', 5000);
      else if (this.mood === 'sleepy') this.feel(now - this.lastSeen > 16 ? 'asleep' : 'calm', now - this.lastSeen > 16 ? Infinity : 0);
      else if (this.mood !== 'calm') this.feel('calm', Infinity);
    }
    if (this.mood === 'asleep') {
      this.zzz = (this.zzz || 0) + dt;
      if (this.zzz > 1.9) {
        this.zzz = 0;
        this.puff('zzz', 1);
      }
    }
    const lonely = now - this.lastSeen;
    if (this.o.sleep && this.mood === 'calm' && lonely > 18 + this.traits.energy * 16) {
      this.yawn();
      return;
    }
    this.nextIdle -= dt;
    if (this.nextIdle > 0 || this.act || this.mood !== 'calm') return;
    this.nextIdle = 2.2 + random() * 5 / (0.4 + this.traits.energy);
    const r = random();
    if (r < 0.42) {
      const mates = [...all].filter((p) => p !== this && p.visible && p.mesh);
      const m = random() < 0.4 && mates.length ? pick(mates) : null;
      if (m) {
        const a = this.root.getBoundingClientRect(), b = m.root.getBoundingClientRect();
        this.glance = { x: clamp((b.x - a.x) / 260, -1, 1), y: clamp((b.y - a.y) / 260, -1, 1), until: now + 1.6 };
        if (random() < 0.4) m.glance = { x: -this.glance.x, y: -this.glance.y, until: now + 2 };
      } else this.glance = { x: random() * 2 - 1, y: random() * 1.2 - 0.6, until: now + 0.8 + random() * 1.4 };
    } else if (r < 0.58) this.do('tilt');
    else if (r < 0.7) this.twitch = 1;
    else if (r < 0.7 + this.traits.energy * 0.16) this.do('hop');
    else if (r < 0.93) this.do('sigh');
    else this.do(this.def.move === 'vanish' ? 'tilt' : 'peek');
  }

  /* ---------- per frame ---------- */

  tick(dt, now, calm) {
    const { sp, S, def, face, o } = this;
    this.dirty = false;
    const size = o.size;
    if (!calm) this.live(now, dt);
    else if (now > this.moodUntil && this.mood !== 'calm') this.mood = 'calm';

    // Where is everybody looking?
    const r = this.root.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.45;
    const dx = ptr.x - cx, dy = ptr.y - cy;
    const dist = hypot(dx, dy);
    const seen = ptr.known && performance.now() - ptr.t < 3500;
    let gx = 0, gy = 0, attention = 0;
    const F = { ...CALM, ...FACES[this.mood] };
    const awake = this.mood !== 'asleep' && this.mood !== 'yawn';
    if (held && held !== this) {
      const q = held.root.getBoundingClientRect();
      gx = clamp((q.x + q.width / 2 - cx) / size, -1, 1);
      gy = clamp((q.y + q.height / 2 - cy) / size, -1, 1);
      attention = 1;
    } else if (this.target) {
      gx = clamp((this.target.x - cx) / (size * 0.9), -1, 1);
      gy = clamp((this.target.y - cy) / (size * 0.9), -1, 1);
      attention = 1;
    } else if (now < this.glance.until && (!seen || dist > size * 2.5)) {
      gx = this.glance.x;
      gy = this.glance.y;
      attention = 0.7;
    } else if (seen) {
      const d = dist || 1;
      const reach = min(1, d / (size * 0.75));
      gx = (dx / d) * reach;
      gy = (dy / d) * reach;
      attention = clamp(1.5 - dist / (size * 7), 0.55, 1);
    }
    if (seen && dist < size * 1.3) {
      this.lastSeen = now;
      const speed = hypot(ptr.vx, ptr.vy);
      if (this.mood === 'asleep' && dist < size * 0.5) this.wake(false);
      else if (this.mood === 'calm') {
        if (speed > 2600 && now - (this.lastFright || 0) > 4 && random() < 0.25 + this.traits.shy) {
          this.lastFright = now;
          this.feel('startled', 650);
          sp.bx.v -= Math.sign(dx) * 2.2;
          sp.sq.v += 1.6;
        } else if (dist < size * 0.9) this.feel('curious', 700);
      }
    } else if (seen && performance.now() - ptr.t < 400 && this.mood !== 'asleep') this.lastSeen = max(this.lastSeen, now - 9);
    if (this.mood === 'dizzy') {
      gx = cos(now * 11) * 0.8;
      gy = sin(now * 11) * 0.8;
    }
    if (!awake) gx = gy = 0;

    // Eyes dart, the body follows
    const e1 = 1 - exp(-dt * 16);
    const e2 = 1 - exp(-dt * 9);
    face.gx += (gx - face.gx) * e1;
    face.gy += (gy - face.gy) * e1;
    face.close += ((seen && dist < size * 0.16 ? 1 : 0) - face.close) * e2;
    const g = attention * o.turn;
    const grumpy = this.mood === 'grumpy';
    const free = this.look === 'free';
    sp.yaw.t = grumpy ? (free ? PI * 0.94 : 0.75) : gx * (free ? 0.62 : 0.5) * g;
    sp.pitch.t = grumpy ? 0.05 : gy * (free ? 0.2 : 0.34) * g + F.droop * 0.05;

    // Pose for this moment
    const p = { x: 0, y: 0, sq: 0, fat: 0, yaw: 0, pitch: 0, roll: 0, bend: 0, twist: 0, arm: 0, leg: 0, gill: 0, tail: 0, ear: 0, flower: 0, twin: 0, alpha: 1, glow: 0, blush: 0, pucker: 0 };
    if (this.act) {
      const [dur, fn] = MOVES[this.act.name];
      this.act.u += dt / dur;
      if (this.act.u >= 1) {
        this.act = null;
        sp.sq.v -= 1.1 * this.traits.bounce;
      } else if (!calm) fn(this.act.u, p, now, this);
      if (calm) this.dirty = !!this.act;
    }

    // Skin: lean into a stroke, dent where touched
    this.touchBody(now, dt, calm);
    if (this.stroke > 0.6 && this.mood !== 'grumpy' && this.mood !== 'dizzy') {
      this.feel('bliss', 1100);
      if (this.stroke > 2.4) {
        this.stroke = 1;
        this.puff('heart', 2);
        this.voice('purr');
      }
      if (!calm) p.x += sin(now * 70) * 0.005;
    }
    this.stroke = max(0, this.stroke - dt * 0.7);

    if (!calm) {
      sp.bx.v += scrollV * -0;
      sp.sq.v += scrollV * dt * 60 * 0.35;
      sp.bz.v += scrollV * dt * 60 * 0.3;
    }
    sp.y.t = def.float ? def.float * (this.mood === 'asleep' ? 0.3 : 1) : 0;
    const steps = max(1, Math.ceil(dt / 0.008));
    for (const k in sp) {
      const s = sp[k];
      if (calm) { s.x = s.t; s.v = 0; } else for (let i = 0; i < steps; i++) s.step(dt / steps);
    }
    sp.dent.x = clamp(sp.dent.x, -0.12, 0.34);

    // Breathing
    this.breathT += dt * F.rate * (1.5 + this.traits.energy * 0.5);
    const b = sin(this.breathT);
    const breath = calm ? 0 : (b * 0.5 + b * abs(b) * 0.5) * 0.016 * F.breath;

    // Blinking
    if (!calm && awake && (this.nextBlink -= dt) < 0) {
      this.blinkT = 0;
      this.nextBlink = random() < 0.2 ? 0.28 : 1.6 + random() * 4.6;
    }
    let blink = 0;
    if (this.blinkT >= 0) {
      this.blinkT += dt / 0.17;
      blink = bump(this.blinkT);
      if (this.blinkT >= 1) this.blinkT = -1;
    }
    for (const k in CALM) face[k] += (F[k] - face[k]) * (calm ? 1 : 1 - exp(-dt * (k === 'lidU' && F.lidU < 0 ? 26 : 12)));

    // Compose
    const sq = 1 + clamp(sp.sq.x + p.sq + face.droop * -0.035, -0.45, 0.5);
    const fat = 1 / Math.sqrt(max(sq, 0.4)) + p.fat;
    const pop = max(sp.pop.x, 0.01);
    S.scale = [fat * pop, (sq + p.fat * 0.6) * pop, fat * pop];
    S.breath = breath;
    const lean = this.pressed && this.dragging && o.draggable ? 0 : 1;
    S.bend = [sp.bx.x + p.bend + gx * 0.05 * g * lean, sp.bz.x + (grumpy ? 0 : -face.droop * -0.05), 0, 0];
    S.pull = [sp.px.x, sp.py.x, 0];
    S.twist = p.twist + (sp.yaw.t - sp.yaw.x) * 0.22;
    const hover = def.float && !calm ? sin(now * 1.7 + this.phase) * 0.05 : 0;
    const Y = sp.y.x + p.y + hover;
    this.compose(p, Y);
    const br = hypot(...this.mesh.verts.length ? [1] : [1]);
    S.dent = sp.dent.x * br;
    S.dentAt = this.dentAt;
    S.dentDir = this.dentDir;
    S.alpha = p.alpha * min(1, pop * 3);
    S.glow = p.glow;
    S.lift = clamp(Y * 2 + (this.dragging ? 1.2 : 0) + (this.hover ? 0.25 : 0), 0, 3);
    const w = def.shadow || 0.95;
    S.shadow = clamp(1 - Y * 1.05 - (this.dragging && o.draggable ? 0.5 : 0), 0.18, 1) * p.alpha * min(1, pop) * 0.92;
    S.shadowBox = [p.x, 0.02, w * fat * (1 + Y * 0.35), w * 0.78 * fat * (1 + Y * 0.35)];

    const M = def.mouth;
    if (M) {
      const pk = 1 - p.pucker * 0.6;
      S.mouth = [0, M.y + max(0, face.curve) * M.curve * 0.35, M.w * face.width * pk, (face.curve * M.curve) + (p.pucker ? -p.pucker * 0.05 : 0)];
      const op = max((M.open || 0), 0) * (1 - face.lidU * 0.4) + face.open * min(0.085, M.w * 0.62);
      S.mouth2 = [max(0, op), clamp(face.blush + p.blush + (this.hover ? 0.12 : 0), 0, 1.1) * 0.62, M.cat ? 1 : 0];
    } else S.mouth2 = [0, clamp(face.blush + p.blush, 0, 1.1) * 0.62, 0];
    const squeeze = p.pucker;
    S.lids = [clamp(max(face.lidU, blink, squeeze * 0.95), -0.15, 1), clamp(face.lidL * (1 - blink), 0, 1), face.slant, 1];
    S.gaze = [face.gx, -face.gy, (def.eyes.pupil || 0.001) * face.pupil, awake ? face.close : 0];

    this.root.style.transform = abs(sp.tx.x) > 0.05 || abs(sp.ty.x) > 0.05 ? `translate3d(${sp.tx.x.toFixed(1)}px,${sp.ty.x.toFixed(1)}px,0)` : '';
    if (calm && (now < this.moodUntil && this.moodUntil !== Infinity)) this.later(() => { this.dirty = true; kick(); }, 300);
  }

  /** Root matrix plus one matrix per swinging part. */
  compose(p, Y) {
    const { sp, S, def, mesh } = this;
    const yaw = sp.yaw.x + p.yaw, pitch = sp.pitch.x + p.pitch, roll = sp.roll.x + p.roll;
    const piv = this.look === 'sticker' || def.float ? 0.88 : 0.04;
    const c1 = cos(yaw), s1 = sin(yaw), c2 = cos(pitch), s2 = sin(pitch), c3 = cos(-roll), s3 = sin(-roll);
    // R = Rz * Rx * Ry
    const m = [
      [c3 * c1 - s3 * s2 * s1, -s3 * c2, c3 * s1 + s3 * s2 * c1],
      [s3 * c1 + c3 * s2 * s1, c3 * c2, s3 * s1 - c3 * s2 * c1],
      [-c2 * s1, s2, c2 * c1],
    ];
    const T = [p.x - m[0][1] * piv, Y + piv - m[1][1] * piv, -m[2][1] * piv];
    S.root.set([m[0][0], m[1][0], m[2][0], 0, m[0][1], m[1][1], m[2][1], 0, m[0][2], m[1][2], m[2][2], 0, T[0], T[1], T[2], 1]);
    this.R = m;
    this.T = T;

    // Loose parts lag behind the body
    const t = performance.now() / 1000 + this.phase;
    const dt = 1 / 60;
    const vx = sp.bx.v * 0.5 + sp.px.v * 0.6 + roll * 0;
    const drive = clamp(vx * 0.35 + (sp.yaw.v || 0) * 0.12, -2, 2);
    const lift = clamp(-sp.sq.v * 0.16 + (Y - (this.lastY ?? Y)) * -7, -1.4, 1.4);
    this.lastY = Y;
    const { droop } = this.face;
    const up = this.face.open > 0.3 && this.mood === 'happy' ? 1 : 0;
    this.twitch = max(0, (this.twitch || 0) - dt * 2.4);
    const calm = mq?.matches || this.o.motion === 'off';
    const life = calm ? 0 : 1;
    mesh.bones.forEach((name, i) => {
      if (i === 0 || i >= MAX_BONES) return;
      const side = /L$/.test(name) ? -1 : 1;
      const base = name.replace(/[LR]$/, '');
      let [ax, ay, az] = [0, 0, 0];
      let sc = 1;
      let k = 120, c = 9;
      const tw = sin(t * 28) * this.twitch;
      if (base === 'arm') {
        az = 0.1 + sin(t * 1.6 + side) * 0.07 * life + p.arm + up * 0.7 - droop * 0.22 + lift * 0.5;
        ax = sin(t * 1.3 + side * 2) * 0.08 * life;
      } else if (base === 'ear') {
        az = -droop * 0.3 - p.ear + (side > 0 ? tw * 0.35 : 0) + lift * 0.3;
        ax = droop * 0.12;
      } else if (base === 'tail') {
        ay = sin(t * (this.hover ? 6 : 1.7)) * (this.hover ? 0.42 : 0.22) * life + p.tail;
        k = 60; c = 6;
      } else if (base === 'tuft') {
        az = sin(t * 1.9) * 0.06 * life; ax = -lift * 0.6 + tw * 0.2;
        k = 90; c = 4;
      } else if (base === 'flower') {
        ay = t * 0.2 * life; sc = 1 + p.flower * 0.6; az = sin(t * 1.7) * 0.05 * life; ay += p.flower * 3;
        k = 90; c = 5;
      } else if (base.startsWith('gill')) {
        const n = +base[4];
        az = sin(t * 2.1 - n * 0.7) * 0.1 * life + p.gill * sin(t * 26 - n) * 0.35 + lift * 0.4 - droop * 0.25;
        ax = sin(t * 1.7 - n) * 0.08 * life;
        k = 80; c = 5;
      } else if (base.startsWith('leg')) {
        const n = +base[3], a = ((n + 0.5) / 6) * PI * 2;
        const w = sin(t * 1.8 + n * 1.3) * 0.09 * life + p.leg * (0.75 + sin(t * 10 + n) * 0.35) + max(0, lift) * 0.5 - droop * 0.05;
        ax = -cos(a) * w; az = sin(a) * w;
      } else if (base === 'wing') {
        const fl = calm ? 0 : sin(t * (this.mood === 'asleep' ? 3 : 58));
        az = 0.12 + fl * 0.42; ay = fl * 0.2;
        k = 9000; c = 100;
      } else if (base.startsWith('hem')) {
        ax = sin(t * 2.2 + (base === 'hemA' ? 0 : 2)) * 0.12 * life; az = cos(t * 1.9 + (base === 'hemA' ? 1 : 0)) * 0.1 * life;
      } else if (base === 'puff') sc = 1 + sin(t * 1.4 + side) * 0.05 * life;
      else if (base === 'twin') { az = p.twin + sin(t * 1.5) * 0.05 * life; k = 70; c = 4; }
      else if (base === 'cap') { az = sin(t * 1.2) * 0.02 * life; ax = droop * 0.1; k = 90; c = 5; }
      else if (base === 'leaf') { az = sin(t * 1.8) * 0.12 * life + tw * 0.3; k = 80; c = 5; }
      else if (base === 'ring') az = t * 0.25 * life;
      const st = (this.boneS[name] ||= [new Spring(k, c, ax), new Spring(k, c, ay), new Spring(k, c, az * side)]);
      const tg = [ax, ay, base === 'ring' ? az : az * side];
      const loose = base === 'wing' || base === 'ring' ? 0 : k < 100 ? 1.7 : 1;
      st.forEach((s, j) => {
        s.t = tg[j];
        if (calm || base === 'wing' || base === 'ring') { s.x = s.t; return; }
        if (j === 2) s.v += drive * loose;
        if (j === 1) s.v += clamp(-sp.yaw.v * 0.06, -0.5, 0.5) * loose;
        for (let q = 0; q < 2; q++) s.step(dt);
        s.x = clamp(s.x, s.t - 1.3, s.t + 1.3);
      });
      const [rx, ry, rz] = st.map((s) => s.x);
      let pv = def.bones?.[name] || def.bones?.[base] || [0, 0.8, 0];
      if (side < 0 && !def.bones?.[name]) pv = [-pv[0], pv[1], pv[2]];
      const a = cos(rx), b = sin(rx), d = cos(ry), e = sin(ry), f = cos(rz), g = sin(rz);
      const q = [[f * d, f * e * b - g * a, f * e * a + g * b], [g * d, g * e * b + f * a, g * e * a - f * b], [-e, d * b, d * a]].map((row) => row.map((v) => v * sc));
      const o = [0, 1, 2].map((j) => pv[j] - (q[j][0] * pv[0] + q[j][1] * pv[1] + q[j][2] * pv[2]));
      S.bones.set([q[0][0], q[1][0], q[2][0], 0, q[0][1], q[1][1], q[2][1], 0, q[0][2], q[1][2], q[2][2], 0, o[0], o[1], o[2], 1], i * 16);
    });
  }

  /* ---------- touch ---------- */

  /** Trace the pointer onto the body itself, so a poke lands where it lands. */
  hit(x, y) {
    if (!this.mesh || !this.R) return null;
    const r = this.root.getBoundingClientRect();
    const half = (this.o.size * OVERSCAN) / 2;
    const q = ray((x - r.left - r.width / 2) / half, -(y - r.top - r.height / 2) / half);
    const { R, T, S } = this;
    const inv = (v) => [R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2], R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2], R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
    const o = inv([q.o[0] - T[0], q.o[1] - T[1], q.o[2] - T[2]]).map((v, i) => v / S.scale[i]);
    const d = inv(q.d);
    const f = this.mesh.field;
    let t = 6.5;
    for (let i = 0; i < 48 && t < 12; i++) {
      const w = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
      if (w < 0.01) {
        const at = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
        const e = 0.02;
        const n = [0, 1, 2].map((k) => f(at[0] + (k === 0 ? e : 0), at[1] + (k === 1 ? e : 0), at[2] + (k === 2 ? e : 0)) - w);
        const l = hypot(...n) || 1;
        return { at, dir: n.map((v) => -v / l) };
      }
      t += max(w * 0.85, 0.01);
    }
    return null;
  }

  touchBody(now, dt, calm) {
    const { sp } = this;
    const near = (this.hover || this.pressed) && this.o.interactive && !calm;
    const h = near && !this.dragging ? this.hit(ptr.x, ptr.y) : null;
    this.onSkin = !!h;
    if (h) {
      const a = 1 - exp(-dt * (sp.dent.t > 0 ? 18 : 60));
      this.dentAt = this.dentAt.map((v, i) => v + (h.at[i] - v) * a);
      this.dentDir = this.dentDir.map((v, i) => v + (h.dir[i] - v) * a);
      sp.dent.t = this.pressed ? 0.24 : 0.05;
      if (!this.pressed) {
        const speed = hypot(ptr.vx, ptr.vy);
        if (performance.now() - ptr.t < 60 && speed > 60 && speed < 2600) {
          this.stroke += dt * 1.9;
          sp.bx.v += clamp(ptr.vx * 0.0006, -0.9, 0.9) * dt * 30;
        }
      }
    } else sp.dent.t = 0;
  }

  bind() {
    const r = this.root;
    const on = (t, f) => r.addEventListener(t, f);
    on('pointerenter', (e) => {
      if (!this.o.interactive || e.pointerType === 'touch') return;
      this.hover = true;
      this.sp.sq.v += 0.5;
      kick();
    });
    on('pointerleave', () => { this.hover = false; });
    on('pointerdown', (e) => {
      if (!this.o.interactive || e.button > 0) return;
      this.pressed = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), bx: this.sp.tx.t, by: this.sp.ty.t, turns: 0, dir: 0 };
      try { r.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      this.sp.sq.t = -0.09;
      const h = this.hit(e.clientX, e.clientY);
      if (h) { this.dentAt = h.at; this.dentDir = h.dir; }
      kick();
    });
    on('pointermove', (e) => {
      const p = this.pressed;
      if (!p || p.id !== e.pointerId) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!this.dragging && hypot(dx, dy) > 7) {
        this.dragging = true;
        this.sp.sq.t = 0;
        this.root.classList.add('is-dragging');
        if (this.o.draggable) {
          held = this;
          this.root.style.zIndex = '40';
          this.emit('dragstart');
          this.voice('lift');
        }
        if (this.mood !== 'grumpy') this.feel('startled', 700);
      }
      if (!this.dragging) return;
      const { sp } = this;
      const dir = Math.sign(ptr.vx);
      if (dir && dir !== p.dir && abs(ptr.vx) > 500) { p.dir = dir; if (++p.turns === 7) this.dizzy(); }
      if (this.o.draggable) {
        let x = p.bx + dx, y = p.by + dy;
        const b = this.bounds();
        if (b) { x = clamp(x, b[0], b[2]); y = clamp(y, b[1], b[3]); }
        sp.tx.t = x;
        sp.ty.t = y;
        sp.roll.t = clamp(ptr.vx * -0.0006, -0.5, 0.5);
        sp.sq.t = 0.1;
      } else {
        // Rooted to the spot: the body stretches towards the hand like taffy
        const u = VIEW / (this.o.size * OVERSCAN);
        const l = hypot(dx, dy) * u;
        const s = l ? (1 - exp(-l * 1.1)) * 0.75 / l : 0;
        sp.px.t = dx * u * s;
        sp.py.t = -dy * u * s;
      }
      kick();
    });
    const up = (e, cancelled) => {
      const p = this.pressed;
      if (!p || p.id !== e.pointerId) return;
      const { sp } = this;
      this.pressed = null;
      sp.sq.t = 0;
      sp.dent.t = 0;
      if (this.dragging) {
        this.dragging = false;
        held = null;
        this.root.classList.remove('is-dragging');
        this.root.style.zIndex = '';
        sp.px.t = sp.py.t = sp.roll.t = 0;
        sp.sq.v -= 3.4 * this.traits.bounce;
        this.voice('drop');
        if (this.mood !== 'dizzy' && this.mood !== 'grumpy') this.feel('happy', 900);
        if (this.o.draggable) {
          this.emit('drop', { x: sp.tx.t, y: sp.ty.t });
          this.o.onDrop?.({ x: sp.tx.t, y: sp.ty.t, sticker: `3d/${this.id}` });
        }
      } else if (!cancelled) this.react();
      kick();
    };
    on('pointerup', (e) => up(e, false));
    on('pointercancel', (e) => up(e, true));
    on('dragstart', (e) => e.preventDefault());
    on('keydown', (e) => {
      if (!this.o.interactive) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.react();
      }
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d && this.o.draggable) {
        e.preventDefault();
        const b = this.bounds();
        const s = e.shiftKey ? 40 : 12;
        this.sp.tx.t += d[0] * s;
        this.sp.ty.t += d[1] * s;
        if (b) { this.sp.tx.t = clamp(this.sp.tx.t, b[0], b[2]); this.sp.ty.t = clamp(this.sp.ty.t, b[1], b[3]); }
        this.sp.roll.v -= d[0];
        kick();
      }
    });
  }

  dizzy() {
    this.feel('dizzy', 2600);
    this.voice('yawn');
  }

  bounds() {
    const d = this.o.draggable;
    const b = d && typeof d === 'object' ? d.bounds : 'parent';
    if (!b) return null;
    const el = b === 'parent' ? this.root.parentElement?.parentElement : typeof b === 'string' ? document.querySelector(b) : b;
    const q = el?.getBoundingClientRect();
    if (!q) return null;
    const r = this.root.getBoundingClientRect();
    const l = r.left - this.sp.tx.x, t = r.top - this.sp.ty.x;
    return [q.left - l, q.top - t, q.right - l - r.width, q.bottom - t - r.height];
  }

  /** A transparent PNG of this exact moment. */
  snapshot(px = 1024) {
    if (!this.mesh) return null;
    const c = document.createElement('canvas');
    c.width = c.height = px;
    renderAll([{ ...this.item(), ctx: c.getContext('2d'), px }]);
    return c;
  }

  update(next) {
    this.o = { ...this.o, ...next };
    this.cast();
  }

  destroy() {
    for (const t of this.timers) clearTimeout(t);
    io?.unobserve(this.root);
    all.delete(this);
    const q = queue.indexOf(this);
    if (q >= 0) queue.splice(q, 1);
    if (held === this) held = null;
    this.root.remove();
  }
}

/** Put a living 3D creature into `target` and return its controller. */
export function createPal(target, opts = {}) {
  if (typeof document === 'undefined') throw new Error('createPal needs a DOM.');
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) throw new Error(`peelpop: no element for ${target}`);
  const p = new Creature(el, Object.fromEntries(Object.entries(opts).filter(([, v]) => v !== undefined)));
  return {
    el: p.root,
    get pal() { return p.id; },
    get mood() { return p.mood; },
    react: () => p.react(),
    do: (move) => p.do(move),
    feel: (mood, ms) => p.feel(mood, ms),
    lookAt: (pt) => { p.target = pt || null; p.dirty = true; kick(); },
    moveTo: (x, y) => { p.sp.tx.t = x; p.sp.ty.t = y; kick(); },
    snapshot: (px) => p.snapshot(px),
    update: (o) => p.update(o),
    destroy: () => p.destroy(),
  };
}

export { MASCOTS };
