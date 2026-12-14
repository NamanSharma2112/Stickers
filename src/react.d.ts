import type { CSSProperties, ElementType, JSX } from 'react';
import type { StickerOptions, RenderOptions } from './index.js';

interface HostProps {
  className?: string;
  style?: CSSProperties;
}
export function Sticker(props: StickerOptions & HostProps & { as?: ElementType }): JSX.Element;
export function StaticSticker(props: RenderOptions & HostProps): JSX.Element;
