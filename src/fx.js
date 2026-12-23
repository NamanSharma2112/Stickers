/* Particles and sound: small, optional extras that make reactions land. */

const SHAPES = {
  heart: (c) => `<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="${c}" stroke="#1d1a24" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  sparkle: (c) => `<svg viewBox="0 0 24 24"><path d="M12 1.5Q13.4 10.6 22.5 12Q13.4 13.4 12 22.5Q10.6 13.4 1.5 12Q10.6 10.6 12 1.5Z" fill="${c}" stroke="#1d1a24" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  dot: (c) => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="${c}" stroke="#1d1a24" stroke-width="1.8"/></svg>`,
  pixel: (c) => `<svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" fill="${c}" stroke="#1d1a24" stroke-width="2"/></svg>`,
  confetti: (c) => `<svg viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="18" rx="2" fill="${c}" stroke="#1d1a24" stroke-width="1.6"/></svg>`,
  drop: () => `<svg viewBox="0 0 24 24"><path d="M12 3Q19 12 19 15.5A7 7 0 0 1 5 15.5Q5 12 12 3Z" fill="#6db8ff"/></svg>`,
  steam: () => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#dfe3ec"/></svg>`,
  zzz: () => `<svg viewBox="0 0 24 24"><path d="M6 5H18L6 19H18" fill="none" stroke="#8f8a9c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

/** Quiet particles that drift instead of bursting: rain falls, steam rises, z's float off. */
function drift(root, el, kind, i, count, size) {
  const spread = (i / Math.max(1, count - 1) - 0.5) * 2;
  const paths = {
    drop: [spread * size * 0.34, size * 0.12, spread * size * 0.36, size * 0.62, 620, i * 70 * Math.random() * 1.6],
    steam: [spread * size * 0.14, -size * 0.3, spread * size * 0.4, -size * 0.75, 1100, 500 + i * 60],
    zzz: [size * 0.24, -size * 0.24, size * 0.52, -size * 0.66, 2100, 0],
  }[kind];
  const [x0, y0, x1, y1, duration, delay] = paths;
  el.style.opacity = '0';
  el.animate(
    [
      { transform: `translate(-50%,-50%) translate(${x0}px,${y0}px) scale(.35)`, opacity: 0 },
      { opacity: 0.9, offset: 0.25 },
      { transform: `translate(-50%,-50%) translate(${x1}px,${y1}px) scale(${kind === 'steam' ? 1.5 : 0.9})`, opacity: 0 },
    ],
    { duration, delay, easing: kind === 'drop' ? 'ease-in' : 'ease-out' },
  ).onfinish = () => el.remove();
}

export function burst(root, { kind = 'sparkle', colors = ['#ffd23f'], count = 9, size = 96, clean = false } = {}) {
  if (typeof root.animate !== 'function') return;
  const kinds = Array.isArray(kind) ? kind : [kind];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'pp-particle';
    el.setAttribute('aria-hidden', 'true');
    const k = kinds[i % kinds.length];
    el.innerHTML = SHAPES[k](colors[i % colors.length]);
    if (clean) el.querySelectorAll('[stroke="#1d1a24"]').forEach((q) => q.removeAttribute('stroke'));
    root.appendChild(el);
    if (k === 'drop' || k === 'steam' || k === 'zzz') {
      drift(root, el, k, i, count, size);
      continue;
    }
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6 - Math.PI / 2;
    const dist = size * (0.5 + Math.random() * 0.4);
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;
    const spin = (Math.random() - 0.5) * 540;
    const scale = 0.7 + Math.random() * 0.6;
    el.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 },
        { transform: `translate(-50%,-50%) translate(${x * 0.85}px,${y * 0.85}px) rotate(${spin * 0.6}deg) scale(${scale})`, opacity: 1, offset: 0.55 },
        { transform: `translate(-50%,-50%) translate(${x}px,${y + size * 0.22}px) rotate(${spin}deg) scale(.3)`, opacity: 0 },
      ],
      { duration: 650 + Math.random() * 350, easing: 'cubic-bezier(.15,.7,.3,1)' },
    ).onfinish = () => el.remove();
  }
}

let ctx = null;

/** Tiny synthesized sounds; no audio files. Silently does nothing where audio is blocked. */
export function playSound(kind = 'pop', pitch = 1) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const note = (type, from, to, dur, vol, delay = 0) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from * pitch, t + delay);
      o.frequency.exponentialRampToValueAtTime(to * pitch, t + delay + dur * 0.7);
      g.gain.setValueAtTime(0.0001, t + delay);
      g.gain.exponentialRampToValueAtTime(vol, t + delay + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t + delay);
      o.stop(t + delay + dur + 0.02);
    };
    if (kind === 'pop') note('sine', 420, 980, 0.12, 0.16);
    else if (kind === 'lift') note('sine', 300, 520, 0.09, 0.07);
    else if (kind === 'drop') note('sine', 170, 70, 0.16, 0.22);
    else if (kind === 'blip') {
      note('square', 660, 660, 0.06, 0.05);
      note('square', 990, 990, 0.08, 0.05, 0.07);
    } else if (kind === 'chime') {
      note('triangle', 880, 900, 0.18, 0.09);
      note('triangle', 1320, 1340, 0.24, 0.07, 0.08);
    } else if (kind === 'coo') {
      note('sine', 520, 760, 0.11, 0.12);
      note('sine', 700, 1040, 0.16, 0.12, 0.09);
    } else if (kind === 'grump') {
      note('triangle', 210, 150, 0.16, 0.16);
      note('triangle', 180, 110, 0.22, 0.16, 0.14);
    } else if (kind === 'yawn') {
      note('sine', 330, 520, 0.4, 0.08);
      note('sine', 520, 240, 0.7, 0.08, 0.34);
    } else if (kind === 'purr') {
      for (let i = 0; i < 9; i++) note('triangle', 92, 78, 0.045, 0.1, i * 0.055);
    } else if (kind === 'scribble') note('sawtooth', 220, 340, 0.1, 0.03);
  } catch {
    /* audio unavailable */
  }
}

export function haptic(ms = 8) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* ignore */
  }
}
