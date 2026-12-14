export const stickerCss = `
peel-sticker{display:inline-block;line-height:0;vertical-align:middle}
.pp{--pp-size:96px;--pp-shadow:#1b1530;position:relative;display:inline-block;width:var(--pp-size);height:var(--pp-size);vertical-align:middle;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;outline:none;touch-action:manipulation;will-change:transform}
.pp[data-interactive]{cursor:pointer}
.pp[data-draggable]{cursor:grab;touch-action:none}
.pp.is-dragging{cursor:grabbing}
.pp-body,.pp-shadow{position:absolute;inset:0;display:block;will-change:transform;pointer-events:none}
.pp-shadow{color:var(--pp-shadow);opacity:.2}
.pp svg{display:block;width:100%;height:100%;overflow:visible}
.pp :is(.pp-eye,.pp-breathe,.pp-sway,.pp-wobble,.pp-bob,.pp-spin,.pp-px){transform-box:fill-box;transform-origin:center}
.pp:focus-visible::after{content:"";position:absolute;inset:-6px;border-radius:30%;border:2px dashed currentColor;opacity:.6;pointer-events:none}
.pp .pp-react-only,.pp .pp-happy{display:none}
.pp.is-react .pp-react-only,.pp.is-react .pp-happy{display:inline}
.pp.is-react .pp-idle-only{display:none}
.pp.pp-blink .pp-eye{animation:pp-blink .2s ease-in-out}
.pp .pp-boil>g:not(:first-child){opacity:0}
.pp .pp-breathe{transform-origin:50% 92%}
.pp .pp-sway{transform-origin:50% 100%}
.pp-alive .pp-breathe{animation:pp-breathe var(--pp-breath,3.4s) ease-in-out infinite}
.pp-alive .pp-sway{animation:pp-sway var(--pp-sway,2.4s) ease-in-out infinite alternate}
.pp-alive .pp-wobble{animation:pp-wobble 5s ease-in-out infinite}
.pp-alive .pp-bob{animation:pp-bob 1.2s linear infinite}
.pp-alive .pp-spin{animation:pp-spin 14s linear infinite}
.pp-alive .pp-boil>g{animation:pp-boil .5s step-end infinite}
.pp-alive .pp-boil>g:nth-child(2){animation-delay:-.333s}
.pp-alive .pp-boil>g:nth-child(3){animation-delay:-.1667s}
.pp.is-redraw .pp-ink{stroke-dasharray:1 1;animation:pp-draw .8s cubic-bezier(.6,0,.3,1) both}
.pp-particle{position:absolute;left:50%;top:46%;width:calc(var(--pp-size)*.16);height:calc(var(--pp-size)*.16);pointer-events:none;z-index:2}
.pp-particle svg{width:100%;height:100%}
@keyframes pp-blink{40%,60%{transform:scaleY(.1)}}
@keyframes pp-breathe{50%{transform:scale(1.03,.965)}}
@keyframes pp-sway{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}
@keyframes pp-wobble{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
@keyframes pp-bob{0%,49.9%{transform:translateY(0)}50%,100%{transform:translateY(-2.5px)}}
@keyframes pp-spin{to{transform:rotate(360deg)}}
@keyframes pp-boil{0%{opacity:1}33.33%,100%{opacity:0}}
@keyframes pp-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.pp *,.pp{animation:none!important}}
`;

let injected = false;

/** Adds the stylesheet once. Pass a nonce for strict CSP, or import styles.css instead. */
export function injectStyles(nonce) {
  if (injected || typeof document === 'undefined') return;
  injected = true;
  if (document.getElementById('peelpop-styles')) return;
  const style = document.createElement('style');
  style.id = 'peelpop-styles';
  if (nonce) style.nonce = nonce;
  style.textContent = stickerCss;
  document.head.appendChild(style);
}
