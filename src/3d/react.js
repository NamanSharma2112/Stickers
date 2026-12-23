import { createElement, useEffect, useRef } from 'react';
import { createPal } from './creature.js';

/** A living 3D creature. Every createPal option is a prop. */
export function Pal({ className, style, as = 'span', ...options }) {
  const ref = useRef(null);
  const ctrl = useRef(null);
  useEffect(() => {
    ctrl.current = createPal(ref.current, options);
    return () => {
      ctrl.current?.destroy();
      ctrl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    ctrl.current?.update(options);
  });
  return createElement(as, { ref, className, style: { display: 'inline-block', lineHeight: 0, verticalAlign: 'middle', ...style } });
}
