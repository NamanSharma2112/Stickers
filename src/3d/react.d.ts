import type { CSSProperties, ElementType, ReactElement } from 'react';
import type { PalOptions } from './index.js';

export function Pal(props: PalOptions & { className?: string; style?: CSSProperties; as?: ElementType }): ReactElement;
