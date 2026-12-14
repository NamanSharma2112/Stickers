/* Particles and sound: small, optional extras that make reactions land. */

const SHAPES = {
  heart: (c) => `<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="${c}" stroke="#1d1a24" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  sparkle: (c) => `<svg viewBox="0 0 24 24"><path d="M12 1.5Q13.4 10.6 22.5 12Q13.4 13.4 12 22.5Q10.6 13.4 1.5 12Q10.6 10.6 12 1.5Z" fill="${c}" stroke="#1d1a24" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  dot: (c) => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="${c}" stroke="#1d1a24" stroke-width="1.8"/></svg>`,
  pixel: (c) => `<svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" fill="${c}" stroke="#1d1a24" stroke-width="2"/></svg>`,
  confetti: (c) => `<svg viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="18" rx="2" fill="${c}" stroke="#1d1a24" stroke-width="1.6"/></svg>`,
};

export function burst(root, { kind = 'sparkle', colors = ['#ffd23f'], count = 9, size = 96 } = {}) {
  if (typeof root.animate !== 'function') return;
  const kinds = Array.isArray(kind) ? kind : [kind];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'pp-particle';
    el.setAttribute('aria-hidden', 'true');
    const k = kinds[i % kinds.length];
    el.innerHTML = SHAPES[k](colors[i % colors.length]);
    root.appendChild(el);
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
