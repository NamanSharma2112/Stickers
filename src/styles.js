export const stickerCss = `
peel-sticker,peel-pal{display:inline-block;line-height:0;vertical-align:middle}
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
.pp .pp-act{transform-box:fill-box}
.pp.is-act .pp-act-pop{animation:pp-a-pop .9s cubic-bezier(.3,.7,.3,1)}
.pp.is-act .pp-act-drop{animation:pp-a-drop .9s ease-out}
.pp.is-act .pp-act-ring{animation:pp-a-ring .09s linear 10 alternate}
.pp.is-act .pp-act-reel{animation:pp-spin 1s cubic-bezier(.3,.6,.3,1)}
.pp.is-act .pp-act-lid{animation:pp-a-lid .24s ease-in-out 4}
.pp.is-act .pp-act-letter{animation:pp-a-letter .45s cubic-bezier(.3,1.6,.5,1) both}
.pp.is-act .pp-act-rise{animation:pp-a-rise 1s ease-out both}
.pp.is-act .pp-act-burst{animation:pp-a-burst .5s cubic-bezier(.3,1.6,.5,1) both}
.pp.is-act .pp-act-zap{animation:pp-a-zap .18s step-end 6}
.pp.is-act .pp-act-wiggle{animation:pp-a-wiggle .9s ease-in-out}
.pp.is-act .pp-act-scribble{animation:pp-a-scribble .3s ease-in-out 3}
.pp.is-act .pp-act-open{animation:pp-a-open .8s cubic-bezier(.4,0,.3,1)}
.pp.is-act .pp-act-grow{animation:pp-a-grow .9s cubic-bezier(.3,1.5,.5,1)}
.pp.is-act .pp-act-slosh{animation:pp-a-wiggle .5s ease-in-out 2}
.pp.is-act .pp-act-thump{animation:pp-a-thump .24s ease-out 4}
.pp.is-act .pp-act-shell{animation:pp-a-back 1s cubic-bezier(.4,0,.3,1)}
.pp-particle{position:absolute;left:50%;top:46%;width:calc(var(--pp-size)*.16);height:calc(var(--pp-size)*.16);pointer-events:none;z-index:2}
.pp-particle svg{width:100%;height:100%}
.pp-3d>canvas{position:absolute;left:50%;top:50%;width:150%;height:150%;transform:translate(-50%,-50%);pointer-events:none}
.pp-3d{will-change:auto;touch-action:pan-y}
.pp-3d[data-draggable]{touch-action:none}
.pp-3d.pp-no3d::before{content:"";position:absolute;inset:18%;border-radius:50%;background:#ff6a3d}
@keyframes pp-blink{40%,60%{transform:scaleY(.1)}}
@keyframes pp-breathe{50%{transform:scale(1.03,.965)}}
@keyframes pp-sway{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}
@keyframes pp-wobble{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
@keyframes pp-bob{0%,49.9%{transform:translateY(0)}50%,100%{transform:translateY(-2.5px)}}
@keyframes pp-a-pop{0%{transform:translateY(10px)}30%{transform:translateY(-17px)}60%,100%{transform:none}}
@keyframes pp-a-drop{0%{transform:translateY(16px)}25%{transform:none}}
@keyframes pp-a-ring{from{transform:translateX(-2.5px) rotate(-5deg)}to{transform:translateX(2.5px) rotate(5deg)}}
@keyframes pp-a-lid{50%{transform:translateY(-6px) rotate(6deg)}}
@keyframes pp-a-letter{from{transform:translateY(30px)}}
@keyframes pp-a-rise{0%{transform:translateY(9px);opacity:0}30%{opacity:1}100%{transform:translateY(-9px);opacity:0}}
@keyframes pp-a-burst{from{transform:scale(.6);opacity:0}}
@keyframes pp-a-zap{0%{opacity:1}50%{opacity:0}}
@keyframes pp-a-wiggle{20%{transform:rotate(9deg)}45%{transform:rotate(-7deg)}70%{transform:rotate(4deg)}}
@keyframes pp-a-scribble{25%{transform:translateX(-7px) rotate(-7deg)}75%{transform:translateX(7px) rotate(7deg)}}
@keyframes pp-a-open{30%{transform:scale(.4,1.15)}60%{transform:scale(1.08,.95)}}
@keyframes pp-a-grow{0%{transform:scale(.7)}55%{transform:scale(1.12)}}
@keyframes pp-a-thump{40%{transform:scale(1.16)}}
@keyframes pp-a-back{45%{transform:rotate(-24deg)}70%{transform:rotate(8deg)}}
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
