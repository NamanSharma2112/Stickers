export type Mood = 'calm' | 'curious' | 'happy' | 'bliss' | 'startled' | 'grumpy' | 'sleepy' | 'yawn' | 'asleep' | 'dizzy';
export type PalId =
  | 'pop' | 'moss' | 'boo' | 'inky' | 'axel' | 'waddle' | 'miso' | 'bao' | 'spike' | 'nimbo' | 'fern' | 'bumble'
  | 'crush' | 'twink' | 'glaze' | 'sunny' | 'berry' | 'shroom' | 'zest' | 'duo' | 'guac' | 'petal' | 'bolt' | 'luna';

export interface PalOptions {
  pal?: PalId;
  size?: number;
  look?: 'free' | 'sticker';
  motion?: 'auto' | 'off';
  interactive?: boolean;
  draggable?: boolean | { bounds?: 'parent' | string | Element | null };
  sleep?: boolean;
  enter?: boolean;
  sound?: boolean;
  haptics?: boolean;
  label?: string;
  injectStyles?: boolean;
  nonce?: string;
  onReact?: (e: { sticker: string; pack: '3d'; mood: Mood }) => void;
  onDrop?: (e: { x: number; y: number; sticker: string }) => void;
}

export interface PalController {
  readonly el: HTMLElement;
  readonly pal: PalId;
  readonly mood: Mood;
  react(): void;
  do(move: string): void;
  /** Milliseconds, or Infinity to hold it until something else happens. */
  feel(mood: Mood, ms?: number): void;
  lookAt(point: { x: number; y: number } | null): void;
  moveTo(x: number, y: number): void;
  /** A transparent canvas, or null if the creature has not been drawn yet. */
  snapshot(px?: number): HTMLCanvasElement | null;
  update(options: PalOptions): void;
  destroy(): void;
}

export function createPal(target: Element | string, options?: PalOptions): PalController;
export function definePalElement(tag?: string): void;
export const MOODS: Mood[];
export const MOVES: string[];
export const MASCOTS: PalId[];
export const PUFFIES: PalId[];
export const CAST: Record<PalId, { name: string; kind: string; bio?: string; move: string; group: 'mascot' | 'puffy' }>;
