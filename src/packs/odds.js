/*
 * Odds & ends: a hand-drawn, curated set. Everyday things with a face and one trick each.
 * Unlike the generated packs these have names: `odds/mug`, `odds/kettle`…
 */
const INK = '#221c2b';

function eyes(x, y, gap, r, o = {}) {
  let idle = '';
  let happy = '';
  for (const s of o.one ? [0] : [-1, 1]) {
    const cx = x + s * gap;
    const p = r * 0.56;
    idle += `<g class="pp-eye pp-idle-only"><ellipse cx="${cx}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="#fff"/><g class="pp-pupil" data-m="${(r * 0.4).toFixed(2)}" data-ex="${s * gap}"><circle cx="${cx}" cy="${y}" r="${p.toFixed(2)}" fill="${INK}"/><circle cx="${(cx - p * 0.35).toFixed(2)}" cy="${(y - p * 0.4).toFixed(2)}" r="${(p * 0.32).toFixed(2)}" fill="#fff"/></g></g>`;
    happy += `<path d="M${cx - r * 0.9} ${y + 1.6}Q${cx} ${y - r * 1.3} ${cx + r * 0.9} ${y + 1.6}" fill="none" stroke="${o.ink || INK}" stroke-width="3" stroke-linecap="round"/>`;
  }
  return `${idle}<g class="pp-react-only">${happy}</g>`;
}

function mouth(x, y, w = 5, o = {}) {
  const ink = o.ink || INK;
  const rest = {
    smile: `<path d="M${x - w} ${y}Q${x} ${y + w * 0.95} ${x + w} ${y}" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`,
    flat: `<path d="M${x - w} ${y + 1}H${x + w}" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`,
    smirk: `<path d="M${x - w} ${y + 1}Q${x + w * 0.3} ${y + w * 0.9} ${x + w} ${y - 1.5}" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`,
    oh: `<ellipse cx="${x}" cy="${y + 2}" rx="${w * 0.45}" ry="${w * 0.55}" fill="${ink}"/>`,
    frown: `<path d="M${x - w} ${y + 3}Q${x} ${y - w * 0.6} ${x + w} ${y + 3}" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`,
  }[o.type || 'smile'];
  const b = w * 1.25;
  return `<g class="pp-idle-only">${rest}</g><g class="pp-react-only"><path d="M${x - b} ${y - 1}H${x + b}Q${x + b * 0.9} ${y + b * 1.35} ${x} ${y + b * 1.35}T${x - b} ${y - 1}Z" fill="${ink}"/><ellipse cx="${x}" cy="${y + b * 0.98}" rx="${b * 0.5}" ry="${b * 0.3}" fill="#ff6f86"/></g>`;
}
const face = (x, y, gap, r, w, o = {}) => eyes(x, y, gap, r, o) + mouth(x, y + r + (o.drop ?? 4.5), w, o);
const act = (name, body, origin, extra = '') => `<g class="pp-act pp-act-${name}" style="transform-origin:${origin || '50% 50%'}${extra}">${body}</g>`;
const show = (name, body, origin) => `<g class="pp-react-only">${act(name, body, origin)}</g>`;
const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
const line = (d, c, w = 4, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const steam = (x, y, c = '#c9c4d6') => show('rise', line(`M${x - 9} ${y}q-4-5 0-9t0-9M${x} ${y - 3}q-4-5 0-9t0-9M${x + 9} ${y}q-4-5 0-9t0-9`, c, 3.4));

const ITEMS = {
  mug: {
    label: 'Mug', trait: 'Warm. Slightly chipped.', colors: ['#3f7bff', '#bcd3ff'], fx: ['dot'],
    sil: '<path d="M18 30H72V74Q72 90 56 90H34Q18 90 18 74Z"/><path d="M70 42Q90 40 90 57T70 74" fill="none"/>',
    art: () => line('M70 43Q88 41 88 57T70 73', '#2c5fd8', 8) + P('M18 30H72V74Q72 90 56 90H34Q18 90 18 74Z', '#3f7bff') + P('M60 30H72V74Q72 90 56 90H48Q60 88 60 74Z', '#2c5fd8') + P('M18 30H72V38H18Z', '#dbe7ff') + P('M24 30H66V34H24Z', '#7a4a2f') + face(42, 54, 10, 6.6, 5) + steam(45, 24),
    face: [42, 54],
  },
  toaster: {
    label: 'Toaster', trait: 'Lives for 7:45 am.', colors: ['#ff6a4d', '#ffc98a'], move: 'thud',
    sil: '<rect x="12" y="38" width="76" height="46" rx="15"/><rect x="28" y="24" width="44" height="24" rx="8"/>',
    art: () => act('pop', `${P('M28 34Q28 22 38 24Q50 18 62 24Q72 22 72 34V58H28Z', '#c9853f')}${P('M33 36Q33 28 41 29Q50 25 59 29Q67 28 67 36V58H33Z', '#f6cf94')}`) + '<rect x="20" y="82" width="12" height="7" rx="3" fill="#8c2f22"/><rect x="68" y="82" width="12" height="7" rx="3" fill="#8c2f22"/><rect x="12" y="38" width="76" height="47" rx="15" fill="#ff6a4d"/><path d="M12 68V70Q12 85 27 85H73Q88 85 88 70V68Q88 76 73 76H27Q12 76 12 68Z" fill="#e24d31"/><rect x="24" y="42" width="52" height="5" rx="2.5" fill="#a93a27"/>' + act('drop', '<rect x="84" y="50" width="10" height="7" rx="3" fill="#8c2f22"/>') + face(48, 58, 11, 6, 5),
    face: [48, 58],
  },
  clock: {
    label: 'Alarm clock', trait: 'Anxious about Monday.', colors: ['#ffcf33', '#ff8a5c'], fx: ['sparkle'],
    sil: '<circle cx="50" cy="54" r="33"/><circle cx="26" cy="24" r="10"/><circle cx="74" cy="24" r="10"/><path d="M28 80L22 90M72 80L78 90" fill="none"/>',
    art: () => line('M30 78L23 89M70 78L77 89', '#c98a14', 6) + act('ring', '<path d="M15 28A13 13 0 0 1 37 17Z" fill="#ff7a4d"/><path d="M85 28A13 13 0 0 0 63 17Z" fill="#ff7a4d"/><path d="M50 20V13" stroke="#c98a14" stroke-width="5" stroke-linecap="round"/>') + '<circle cx="50" cy="54" r="33" fill="#ffcf33"/><path d="M50 87A33 33 0 0 0 80 41A33 33 0 0 1 28 78A33 33 0 0 0 50 87Z" fill="#eeb012"/><circle cx="50" cy="54" r="25" fill="#fffaf0"/>' + '<path d="M50 32V35M50 73V76M28 54H31M69 54H72" stroke="#e2cfa4" stroke-width="3" stroke-linecap="round"/>' + face(50, 51, 9.5, 6.4, 5, { type: 'oh' }),
    face: [50, 51],
  },
  envelope: {
    label: 'Envelope', trait: 'Knows something you don’t.', colors: ['#ff8fb3', '#ff4d7e'], fx: ['heart'],
    sil: '<rect x="12" y="30" width="76" height="52" rx="8"/><path d="M16 34L50 12L84 34Z" class="pp-react-only"/>',
    art: () => show('letter', '<rect x="24" y="14" width="52" height="44" rx="4" fill="#fff"/><path d="M50 36s-9-5.6-9-11.6a5 5 0 0 1 9-3a5 5 0 0 1 9 3C59 30.400 50 36 50 36Z" fill="#ff4d7e"/>') + '<rect x="12" y="30" width="76" height="52" rx="8" fill="#ffa9c4"/>' + P('M12 74L44 52H56L88 74V74Q88 82 80 82H20Q12 82 12 74Z', '#ff8fb3') + `<g class="pp-idle-only">${P('M14 33Q16 30 20 30H80Q84 30 86 33L56 54Q50 58 44 54Z', '#ff6d9a')}</g>` + face(50, 62, 9, 5.6, 4.4, { type: 'smirk' }),
    face: [50, 62],
  },
  bulb: {
    label: 'Light bulb', trait: 'Has had one good idea.', colors: ['#ffe14d', '#fff3b0'], fx: ['sparkle'],
    sil: '<circle cx="50" cy="42" r="30"/><rect x="36" y="62" width="28" height="28" rx="7"/>',
    art: () => P('M50 12A30 30 0 0 0 32 66Q36 69 36 74H64Q64 69 68 66A30 30 0 0 0 50 12Z', '#d9ecf5') + `<g class="pp-react-only">${P('M50 12A30 30 0 0 0 32 66Q36 69 36 74H64Q64 69 68 66A30 30 0 0 0 50 12Z', '#ffe14d')}</g>` + '<path d="M30 34Q33 24 42 21" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>' + '<rect x="36" y="74" width="28" height="6" rx="3" fill="#8b90a3"/><rect x="38" y="81" width="24" height="5" rx="2.5" fill="#6f7488"/><rect x="43" y="87" width="14" height="4" rx="2" fill="#565a6c"/>' + show('burst', line('M50 4V-3M15 18L10 13M85 18L90 13M8 44H1M92 44H99', '#ffc21f', 5)) + face(50, 43, 10.5, 6.8, 5),
    face: [50, 43],
  },
  cassette: {
    label: 'Cassette', trait: 'Side B is better.', colors: ['#7b5cff', '#ffb52e'], fx: ['confetti'],
    sil: '<rect x="8" y="24" width="84" height="54" rx="9"/>',
    art: () => '<rect x="8" y="24" width="84" height="54" rx="9" fill="#7b5cff"/><path d="M8 66H92V69Q92 78 83 78H17Q8 78 8 69Z" fill="#6144dc"/><rect x="16" y="31" width="68" height="33" rx="6" fill="#fff3d8"/><rect x="16" y="31" width="68" height="6" rx="3" fill="#ffb52e"/><path d="M28 78L32 69H68L72 78Z" fill="#4d33bd"/>' + [32, 68].map((x) => act('reel', `<circle cx="${x}" cy="49" r="9" fill="#fff" stroke="${INK}" stroke-width="2.4"/><path d="M${x} 42V45M${x + 6} 52.500L${x + 3.4} 51M${x - 6} 52.500L${x - 3.4} 51" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`)).join('') + [32, 68].map((x) => `<g class="pp-pupil" data-m="2.600" data-ex="${x - 50}"><circle cx="${x}" cy="49" r="4" fill="${INK}"/><circle cx="${x - 1.4}" cy="47.500" r="1.300" fill="#fff"/></g>`).join('') + mouth(50, 53, 4.5),
    face: [50, 49],
  },
  kettle: {
    label: 'Kettle', trait: 'Short fuse, good heart.', colors: ['#18b7a0', '#ffd98a'], move: 'thud',
    sil: '<path d="M22 50Q22 30 48 30T74 50L78 78Q78 88 68 88H28Q18 88 18 78Z"/><path d="M74 60Q86 58 90 40" fill="none"/><path d="M30 34Q30 12 48 12T66 34" fill="none"/>',
    art: () => line('M30 36Q30 14 48 14T66 36', '#33303d', 6) + P('M68 66Q82 62 85 40L94 38Q93 70 74 80Z', '#0f9c88') + P('M22 50Q22 30 48 30T74 50L78 78Q78 88 68 88H28Q18 88 18 78Z', '#18b7a0') + P('M18 78L18.600 72Q48 84 77.400 72L78 78Q78 88 68 88H28Q18 88 18 78Z', '#0f9c88') + act('lid', '<path d="M32 34Q34 27 48 27T64 34Z" fill="#0f9c88"/><circle cx="48" cy="24" r="4.500" fill="#ffd98a"/>', '50% 100%') + face(47, 54, 11, 7, 5.5, { type: 'flat' }) + show('rise', line('M90 32q-4-5 0-9t0-9M99 33q-4-5 0-9t0-9', '#c9c4d6', 3.4)),
    face: [47, 54],
  },
  plug: {
    label: 'Plug', trait: 'Craves connection.', colors: ['#ffd400', '#5ac8ff'], fx: ['sparkle'],
    sil: '<rect x="20" y="34" width="60" height="42" rx="16"/><path d="M36 34V14M64 34V14" fill="none"/><path d="M50 76V84Q50 92 62 92H78" fill="none"/>',
    art: () => line('M50 74V83Q50 92 60 92H80', '#4a4556', 6) + '<rect x="31" y="10" width="10" height="28" rx="4" fill="#b7bccb"/><rect x="59" y="10" width="10" height="28" rx="4" fill="#b7bccb"/><rect x="20" y="33" width="60" height="44" rx="16" fill="#ff8a3d"/><path d="M20 58V61Q20 77 36 77H64Q80 77 80 61V58Q80 68 64 68H36Q20 68 20 58Z" fill="#e36c1f"/>' + face(50, 50, 11, 6.6, 5) + show('zap', P('M44 -4L54 -4L50 4H58L45 17L48 8H41Z', '#ffd400')),
    face: [50, 50],
  },
  sock: {
    label: 'Sock', trait: 'Looking for its twin.', colors: ['#ff5c7c', '#ffffff'], fx: ['heart', 'dot'],
    sil: '<path d="M34 10H68V54Q68 62 60 68L44 82Q32 92 21 81T20 60L34 46Z"/>',
    art: () => act('wiggle', P('M34 18H68V54Q68 62 60 68L44 82Q32 92 21 81T20 60L34 46Z', '#ff6f8c') + P('M21 81Q14 72 20 60L25 55Q35 60 36 74T32 87Q26 86 21 81Z', '#fff') + P('M58 18H68V54Q68 62 60 68L52 75Q60 64 58 50Z', '#e64d6d') + '<rect x="31" y="9" width="40" height="13" rx="5" fill="#fff"/><path d="M40 10V21M48 10V21M56 10V21M63 10V21" stroke="#ffd0da" stroke-width="2.600"/>' + face(50, 38, 8.5, 6.2, 4.6, { type: 'frown' }), '70% 10%'),
    face: [50, 38],
  },
  pencil: {
    label: 'Pencil', trait: 'Sharp, mostly.', colors: ['#ffc531', '#ff8fab'], fx: ['confetti'],
    sil: '<path d="M34 12H66V70L50 94L34 70Z"/>',
    art: () => act('scribble', P('M34 24H66V68H34Z', '#ffc531') + P('M56 24H66V68H56Z', '#eba80d') + P('M34 68H66L50 93Z', '#f7ddb4') + P('M44.600 84.600H55.400L50 93Z', INK) + P('M34 68Q39 73 44 68Q50 74 56 68Q61 73 66 68L66 66H34Z', '#ffc531') + '<rect x="33" y="18" width="34" height="8" fill="#b9bfce"/><path d="M34 18V14Q34 7 41 7H59Q66 7 66 14V18Z" fill="#ff8fab"/>' + face(50, 40, 7.6, 6.2, 4.4), '50% 100%') + show('burst', line('M22 94Q34 88 44 95M58 95Q70 88 80 94', '#ffc531', 4)),
    face: [50, 40],
  },
  umbrella: {
    label: 'Umbrella', trait: 'Pessimist. Usually right.', colors: ['#5a8dff', '#6db8ff'], fx: ['drop'],
    sil: '<path d="M8 54A42 42 0 0 1 92 54Z"/><path d="M50 54V82Q50 90 58 90T66 82" fill="none"/>',
    art: () => line('M50 50V81Q50 90 58 90T66 81', '#7a5133', 5.4) + '<path d="M50 12V7" stroke="#7a5133" stroke-width="5" stroke-linecap="round"/>' + act('open', P('M8 54A42 42 0 0 1 92 54Q85 47 78 54Q71 47 64 54Q50 45 36 54Q29 47 22 54Q15 47 8 54Z', '#5a8dff') + P('M50 12Q30 20 36 54Q50 45 64 54Q70 20 50 12Z', '#84abff') + P('M50 12A42 42 0 0 1 92 54Q85 47 78 54Q78 26 50 12Z', '#3f6fe0'), '50% 100%') + face(50, 34, 8.6, 6.2, 4.4, { type: 'flat' }),
    face: [50, 34],
  },
  cactus: {
    label: 'House plant', trait: 'Thriving on neglect.', colors: ['#3cbf6e', '#ff8f5c'], fx: ['heart'],
    sil: '<path d="M26 60H74L69 90H31Z"/><path d="M50 60Q20 56 16 30Q44 26 50 52Q52 14 80 12Q86 44 52 60Z"/>',
    art: () => act('grow', P('M50 62Q18 58 14 30Q44 26 52 54Z', '#2fa85d') + P('M48 62Q44 18 80 10Q90 46 54 62Z', '#3cbf6e') + P('M54 62Q90 46 80 10Q70 38 52 62Z', '#2a9a54') + line('M24 38Q40 46 48 60', '#7fe0a2', 2.6), '50% 100%') + P('M27 62H73L68.500 86Q68 90 64 90H36Q32 90 31.500 86Z', '#ff8f5c') + P('M62 62H73L68.500 86Q68 90 64 90H54Q61 80 62 62Z', '#e8713b') + '<rect x="23" y="56" width="54" height="10" rx="4" fill="#ffab80"/>' + face(48, 73, 8, 5, 3.8, { drop: 3.4 }),
    face: [48, 73],
  },
  plane: {
    label: 'Paper plane', trait: 'Never packs a bag.', colors: ['#5ac8ff', '#dff3ff'], fx: ['dot'], move: 'fly',
    sil: '<path d="M6 48L94 14L70 86L46 66L34 82L32 58Z"/>',
    art: () => P('M6 48L94 14L32 58Z', '#e9f6ff') + P('M32 58L94 14L34 82Z', '#7fc4ea') + P('M34 82L46 66L40 61Z', '#4d9ecb') + P('M40 61L94 14L70 86Z', '#fff') + P('M66 83L94 14L70 86L46 66Z', '#cfe9f8') + face(65, 50, 6.4, 5.2, 3.6),
    face: [65, 50],
  },
  jar: {
    label: 'Jam jar', trait: 'Keeps it all in.', colors: ['#d8345f', '#ffb3c6'], move: 'thud',
    sil: '<rect x="18" y="26" width="64" height="62" rx="14"/><rect x="22" y="12" width="56" height="18" rx="6"/>',
    art: () => '<rect x="18" y="26" width="64" height="62" rx="14" fill="#ffd9e3"/>' + act('slosh', P('M22 44Q36 38 50 44T78 44V74Q78 84 68 84H32Q22 84 22 74Z', '#e8456f') + P('M66 44Q72 41 78 44V74Q78 84 68 84H56Q68 80 66 44Z', '#c92c56')) + act('lid', '<rect x="22" y="12" width="56" height="17" rx="6" fill="#ffb52e"/><path d="M32 14V27M44 14V27M56 14V27M68 14V27" stroke="#e2920c" stroke-width="3"/>', '50% 100%') + face(49, 58, 10.5, 6.6, 5) + '<path d="M26 40V52" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>',
    face: [49, 58],
  },
  radio: {
    label: 'Radio', trait: 'Only plays the hits.', colors: ['#ff9f45', '#33b9a5'], fx: ['confetti', 'dot'],
    sil: '<rect x="8" y="34" width="84" height="52" rx="12"/><path d="M70 34L86 10" fill="none"/>',
    art: () => line('M68 36L84 12', '#8b90a3', 4) + '<circle cx="85" cy="11" r="4" fill="#8b90a3"/><rect x="8" y="34" width="84" height="52" rx="12" fill="#33b9a5"/><path d="M8 72V74Q8 86 20 86H80Q92 86 92 74V72Q92 79 80 79H20Q8 79 8 72Z" fill="#23988a"/>' + act('thump', '<circle cx="31" cy="59" r="16" fill="#1d7f73"/>') + act('thump', '<circle cx="69" cy="59" r="16" fill="#1d7f73"/>') + eyes(50, 59, 19, 9.5) + '<rect x="44" y="40" width="12" height="4" rx="2" fill="#ffcf5c"/>' + mouth(50, 68, 4.4, { type: 'smile' }) + show('burst', line('M2 50Q-3 59 2 68M98 50Q103 59 98 68', '#ff9f45', 4)),
    face: [50, 59],
  },
  snail: {
    label: 'Post snail', trait: 'It will get there.', colors: ['#ff9d5c', '#b98aff'], fx: ['heart'], move: 'inch',
    sil: '<circle cx="42" cy="50" r="28"/><path d="M12 84Q14 72 34 74H66Q72 74 72 62V44Q72 34 81 34T92 46Q92 84 66 86H16Q12 86 12 84Z"/><path d="M76 38L72 20M86 38L90 20" fill="none"/>',
    art: () => line('M76 40L72 22M86 40L90 22', '#e8a878', 4.4) + P('M10 86Q12 72 34 74H64Q72 74 72 62V46Q72 35 82 35T92 47Q92 84 66 87H12Q10 87 10 86Z', '#ffc79c') + P('M10 86Q40 80 66 80Q84 80 92 56Q90 85 66 87H12Q10 87 10 86Z', '#f0a874') + act('shell', '<circle cx="42" cy="50" r="28" fill="#a678f5"/><path d="M42 78A28 28 0 0 0 66 36A28 28 0 0 1 22 69A28 28 0 0 0 42 78Z" fill="#8655dc"/><path d="M42 50Q46 44 50 50T42 60T31 49T44 34T60 52" fill="none" stroke="#e3d0ff" stroke-width="5" stroke-linecap="round"/>') + eyes(81, 21, 9, 6.6) + mouth(83, 52, 4),
    face: [81, 21],
  },
};

export const ODDS = Object.keys(ITEMS);

export const odds = {
  id: 'odds',
  label: 'Odds & ends',
  description: 'Sixteen hand-drawn household things. Each one has a face and a trick.',
  names: ODDS,
  render(_rnd, { id }) {
    const name = ODDS[(((id - 1) % ODDS.length) + ODDS.length) % ODDS.length];
    const it = ITEMS[name];
    return {
      art: `<g class="pp-breathe">${it.art()}</g>`,
      silhouette: it.sil.replace(/<path [^>]*class="pp-react-only"\/>/, ''),
      face: it.face,
      colors: it.colors,
      label: it.label,
      trait: it.trait,
      fx: it.fx,
      move: it.move || 'bounce',
    };
  },
};
