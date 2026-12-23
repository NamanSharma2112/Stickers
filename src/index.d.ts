export type PackId = 'odds' | 'blob' | 'badge' | 'pixel' | 'doodle';
export type PaletteName = 'candy' | 'sorbet' | 'retro' | 'neon' | 'forest' | 'ocean' | 'mono';

export interface RenderOptions {
  /** Any string. The same name always gives the same sticker. */
  name?: string;
  /** Pack to draw from. Default "auto" lets the name decide. */
  pack?: PackId | 'auto';
  /** Pin one sticker, e.g. "blob/12". Overrides name and pack. */
  sticker?: `${PackId}/${number}` | string;
  /** Pixel size. Default 96. */
  size?: number;
  /** Palette name or a list of hex colours. Default "candy". */
  palette?: PaletteName | string[];
  /** Badge label (up to 8 characters). */
  text?: string;
  /** Outline colour. Default #1d1a24. */
  ink?: string;
  /** Accessible name. Defaults to name, then a description. */
  label?: string;
  title?: string;
}

export interface DraggableOptions {
  /** "parent" (default), "viewport", a CSS selector, an element, or null for no bounds. */
  bounds?: 'parent' | 'viewport' | string | Element | null;
  /** Keep gliding after a throw. Default true. */
  inertia?: boolean;
}

export interface StickerOptions extends RenderOptions {
  interactive?: boolean;
  draggable?: boolean | DraggableOptions;
  /** "auto" idles while visible, "hover" only while hovered, "off" never. Reduced motion is always respected. */
  motion?: 'auto' | 'hover' | 'off';
  /** Resting rotation in degrees. */
  rotate?: number;
  /** Max tilt in degrees. Default 16. */
  tilt?: number;
  glare?: boolean;
  sound?: boolean;
  haptics?: boolean;
  /** Slap-on entrance the first time the sticker scrolls into view. Default true. */
  enter?: boolean;
  /** Entrance delay in ms, for staggering. */
  delay?: number;
  injectStyles?: boolean;
  nonce?: string;
  onReact?: (e: { sticker: string; pack: PackId }) => void;
  onDrop?: (e: { sticker: string; x: number; y: number }) => void;
}

export interface StickerController {
  readonly el: HTMLElement;
  readonly sticker: string;
  readonly pack: PackId;
  readonly position: { x: number; y: number };
  react(): void;
  update(options: Partial<StickerOptions>, replace?: boolean): void;
  moveTo(x: number, y: number): void;
  reset(): void;
  destroy(): void;
}

export interface StickerParts {
  art: string;
  silhouette: string;
  face: [number, number] | null;
  colors: [string, string];
  label: string;
  foil?: boolean;
  pack: PackId;
  id: number;
  key: string;
}

export function createSticker(target: Element | string, options?: StickerOptions): StickerController;
export function configure(defaults: Partial<StickerOptions>): StickerOptions;
export function defineStickerElement(tagName?: string): void;
export function renderStickerSvg(options?: RenderOptions): string;
export function renderStickerDataUri(options?: RenderOptions): string;
export function buildSticker(options?: RenderOptions): StickerParts;
export function resolveSticker(options?: RenderOptions): { pack: PackId; id: number };
export function listStickers(pack: PackId, count?: number, start?: number): string[];
export function injectStyles(nonce?: string): void;
export function playSound(kind?: 'pop' | 'lift' | 'drop' | 'blip' | 'chime' | 'scribble', pitch?: number): void;
export function hashString(input: string): number;
export const stickerCss: string;
export const PALETTES: Record<PaletteName, string[]>;
export const PACK_IDS: PackId[];
export const PACKS: Record<PackId, { id: PackId; label: string; description: string }>;
