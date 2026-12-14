import { createElement, useEffect, useRef } from 'react';
import { createSticker } from './sticker.js';
import { renderStickerSvg } from './render.js';

const HOST = { display: 'inline-block', lineHeight: 0, verticalAlign: 'middle' };

/** Interactive sticker. Every createSticker option is a prop. */
export function Sticker({ className, style, as = 'span', ...options }) {
  const ref = useRef(null);
  const ctrl = useRef(null);
  useEffect(() => {
    ctrl.current = createSticker(ref.current, options);
    return () => {
      ctrl.current?.destroy();
      ctrl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    ctrl.current?.update(options, true);
  });
  return createElement(as, { ref, className, style: { ...HOST, ...style } });
}

/** Static sticker: plain SVG markup, safe in React Server Components (no client JS). */
export function StaticSticker({ className, style, ...options }) {
  return createElement('span', {
    className,
    style: { ...HOST, ...style },
    dangerouslySetInnerHTML: { __html: renderStickerSvg(options) },
  });
}
