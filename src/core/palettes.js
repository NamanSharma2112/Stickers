export const INK = '#1d1a24';

export const PALETTES = {
  candy: ['#ff5c8a', '#ffd23f', '#3ddc97', '#4d7cff', '#ff8a3d', '#b46bff'],
  sorbet: ['#ffa8c0', '#ffe08a', '#9fe3c4', '#a9c4ff', '#ffc49e', '#d6b6ff'],
  retro: ['#e84a3a', '#f2a541', '#2a9d8f', '#3a5ba0', '#f4d58d', '#d16ba5'],
  neon: ['#ff2e88', '#00d9ff', '#c6ff00', '#ff8a00', '#8c52ff', '#00f5a0'],
  forest: ['#2f9e44', '#94d82d', '#f08c00', '#b5651d', '#ffd43b', '#5c940d'],
  ocean: ['#1c7ed6', '#22b8cf', '#38d9a9', '#4263eb', '#99e9f2', '#ffb38a'],
  mono: ['#34323d', '#5d5b68', '#8d8b98', '#c9c7d1', '#ecebf0', '#ff4f6d'],
};

export function resolvePalette(palette) {
  if (Array.isArray(palette) && palette.length >= 2) return palette;
  return PALETTES[palette] || PALETTES.candy;
}

/** Pick two different colours from a palette. */
export function pickPair(rnd, colors) {
  const a = rnd.int(0, colors.length - 1);
  let b = rnd.int(0, colors.length - 2);
  if (b >= a) b += 1;
  return [colors[a], colors[b]];
}
