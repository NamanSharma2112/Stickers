/*
 * One hidden WebGL2 canvas draws every creature on the page into an atlas, then each creature
 * copies its tile into its own 2D canvas. Browsers cap live WebGL contexts at about 16; this uses one.
 */
import { STRIDE } from './sculpt.js';

export const MAX_BONES = 12;
/** World units covered by the canvas height, and how much bigger the canvas is than the box. */
export const VIEW = 3.3;
export const OVERSCAN = 1.5;
const DIST = 9;
const AIM = 0.92;
const ELEV = 0.13;

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol;
layout(location=3) in vec2 aSurf; layout(location=4) in vec2 aBone; layout(location=5) in vec4 aEye;
uniform mat4 uView, uProj, uRoot; uniform mat4 uBones[${MAX_BONES}];
uniform vec3 uScale, uDentAt, uDentDir, uPull; uniform vec4 uBend; uniform float uDent, uBreath, uHull, uTwist, uTop; uniform vec2 uPx, uShift;
out vec3 vPos, vNor, vCol, vRest, vWorld; out vec2 vSurf; out vec4 vEye;
void main(){
  vec3 p=aPos, n=aNor; vRest=aPos;
  int b=int(aBone.x+.5);
  if(b>0){ vec3 q=(uBones[b]*vec4(p,1.)).xyz; vec3 m=mat3(uBones[b])*n; p=mix(p,q,aBone.y); n=normalize(mix(n,m,aBone.y)); }
  // soft dent where it is touched, with a small bulge around it
  vec3 r=aPos-uDentAt; float g=exp(-dot(r,r)*9.); float w=exp(-dot(r,r)*3.2)-g;
  p+=uDentDir*uDent*g-uDentDir*uDent*w*.28;
  n=normalize(n+uDent*(18.*g*r)*dot(uDentDir,n));
  float h=clamp(p.y/uTop,0.,1.3), belly=sin(clamp(h,0.,1.)*3.14159);
  p.xz*=1.+uBreath*belly; p.y*=1.+uBreath*.25;
  p*=uScale; n=normalize(n/uScale);
  float a=uTwist*h, c=cos(a), s=sin(a);
  p.xz=mat2(c,-s,s,c)*p.xz; n.xz=mat2(c,-s,s,c)*n.xz;
  p.x+=uBend.x*h*h; p.z+=uBend.y*h*h; p.y-=dot(uBend.xy,uBend.xy)*h*.25;
  n=normalize(n-vec3(0.,1.,0.)*dot(uBend.xy,n.xz)*2.*h/uTop);
  p+=uPull*h*h;
  vec4 wp=uRoot*vec4(p,1.); vec3 wn=mat3(uRoot)*n; vWorld=wp.xyz;
  vPos=(uView*wp).xyz; vNor=mat3(uView)*wn; vCol=aCol; vSurf=aSurf; vEye=aEye;
  gl_Position=uProj*vec4(vPos,1.);
  if(uHull>0.){ vec2 d=vNor.xy; float l=max(length(d),.2); gl_Position.xy+=(d/l*uHull*uPx+uShift*uPx)*gl_Position.w; }
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vPos, vNor, vCol, vRest, vWorld; in vec2 vSurf; in vec4 vEye;
uniform vec4 uFlat; uniform float uAlpha, uGlow;
uniform vec4 uMouth, uLids; uniform vec3 uMouth2, uCheek, uCheekCol, uLidCol, uSclera, uIris; uniform vec4 uGaze; uniform vec2 uFace;
out vec4 o;
const vec3 INK=vec3(.012,.009,.016);
float aa(float d){ float w=max(fwidth(d),1e-4); return clamp(.5-d/w,0.,1.); }
vec3 shade(vec3 col, vec3 n, float ao, float gloss){
  vec3 v=normalize(-vPos), L=normalize(vec3(-.5,.78,.62));
  float nl=dot(n,L);
  float wrap=clamp((nl+.42)/1.42,0.,1.); wrap*=wrap*(3.-2.*wrap)*.35+.65;
  // light travels through soft skin: shadows stay saturated instead of going grey
  vec3 deep=col*(col*.62+.2);
  vec3 lit=mix(deep,col*1.06,wrap);
  float up=n.y*.5+.5;
  lit*=mix(vec3(.80,.74,.86),vec3(1.07,1.06,1.05),up);
  lit*=mix(vec3(.50,.40,.46),vec3(1.),ao);
  float fr=pow(1.-clamp(dot(n,v),0.,1.),3.2);
  lit+=(col*.5+.35)*fr*.34*(.35+.65*up);
  vec3 r=reflect(-v,n);
  vec3 H=normalize(L+v); float nh=clamp(dot(n,H),0.,1.);
  lit+=gloss*(pow(nh,70.)*.55+pow(nh,14.)*.09)*ao;
  vec2 win=abs(vec2(r.x+.52,r.y-.62))-vec2(.13,.16);
  lit+=gloss*.16*smoothstep(.09,-.05,length(max(win,0.))+min(max(win.x,win.y),0.))*step(0.,r.z);
  return lit;
}
void main(){
  if(uFlat.a>0.){ o=uFlat; return; }
  vec3 n=normalize(vNor); float ao=vSurf.x, gloss=vSurf.y; vec3 col=vCol;
  if(vEye.w>.5){
    vec2 e=vEye.xy; float side=vEye.w>1.5?-1.:1.;
    vec2 g=uGaze.xy; float pr=uGaze.z;
    vec2 c=g*(.82-pr*.72); c.x-=uGaze.w*side*.3;
    float beady=step(1.5,uSclera.r+uSclera.g+uSclera.b)<.5?1.:0.;
    float dp=length(e-c)-pr;
    vec3 k=mix(uSclera,uIris,aa(dp));
    vec2 hc=beady>.5?vec2(-.28,.36)+g*.14:c+vec2(-.36,.4)*pr;
    float hr=beady>.5?.25:pr*.34;
    float hi=aa(length(e-hc)-hr); float hi2=aa(length(e-(beady>.5?vec2(.26,-.3)+g*.12:c+vec2(.34,-.38)*pr))-hr*.45);
    // lids: x = upper 0..1, y = lower 0..1, z = slant
    float up=mix(1.15,-.42,uLids.x)+e.x*side*uLids.z-(1.-uLids.x)*e.x*e.x*.12+uLids.x*e.x*e.x*.42;
    float lo=mix(-1.2,.36,uLids.y)-e.x*e.x*.62*uLids.y;
    float lidU=aa(up-e.y), lidL=aa(e.y-lo); float lid=max(max(lidU,lidL),smoothstep(.78,.97,uLids.x));
    vec3 eye=shade(k,n,1.,.5); eye=mix(eye,vec3(1.),max(hi,hi2*.55));
    eye*=mix(.72,1.,smoothstep(-.02,.42,up-e.y)); eye*=mix(1.,.94,smoothstep(.6,1.,length(e))*(1.-beady));
    vec3 skin=shade(uLidCol,n,mix(ao,1.,.4),.3);
    float seam=max(aa(abs(e.y-up)-.085)*step(.55,uLids.x),aa(abs(e.y-lo)-.075)*step(.7,uLids.y)*uLids.w);
    vec3 k2=mix(eye,skin,lid); k2=mix(k2,INK+uLidCol*.12,seam*step(length(e),.97));
    o=vec4(pow(max(k2,0.),vec3(1./2.2)),1.)*uAlpha; return;
  }
  vec2 f=vRest.xy; float front=smoothstep(-.02,.1,vRest.z-uFace.y);
  if(uCheek.z>0.){ vec2 q=vec2(abs(f.x-uFace.x)-uCheek.x,f.y-uCheek.y); q.y*=1.35; float b=smoothstep(uCheek.z,uCheek.z*.25,length(q)); col=mix(col,uCheekCol,b*uMouth2.y*front); }
  if(uMouth.z>0.){
    float x=(f.x-uFace.x-uMouth.x)/uMouth.z, y=f.y-uMouth.y, cu=uMouth.w, op=uMouth2.x;
    float xx=uMouth2.z>.5?abs(x)*2.-1.:x; float sc=uMouth2.z>.5?.55:1.;
    float t=clamp(1.-xx*xx,0.,1.);
    float yu=-cu*sc*t, sl=2.*cu*sc*xx/uMouth.z*(uMouth2.z>.5?2.:1.);
    float inv=1./sqrt(1.+sl*sl);
    float th=.0215*sqrt(max(1.-x*x*.75,0.));
    float line=max(abs(y-yu)*inv-th,(abs(x)-1.)*uMouth.z);
    float ct=clamp(1.-x*x,0.,1.), yb=yu-op*sqrt(ct);
    float hole=max(max(y-yu,yb-y)*.8,(abs(x)-1.)*uMouth.z);
    float m=max(aa(line),op>.004?aa(hole-.012):0.)*front;
    vec2 tq=vec2(x*uMouth.z,y-(yu-op*1.02)); tq.y*=.9+.3*step(0.,op);
    float tongue=op>.03?aa(length(tq/vec2(uMouth.z*.62,op*.52))-1.)*aa(hole):0.;
    vec3 k=mix(vec3(.045,.008,.018),vec3(.86,.13,.17),tongue);
    vec3 base=shade(col,n,ao,gloss); vec3 mo=shade(k,n,1.,.05);
    o=vec4(pow(max(mix(base,mo,m),0.)+uGlow,vec3(1./2.2)),1.)*uAlpha; return;
  }
  o=vec4(pow(max(shade(col,n,ao,gloss),0.)+uGlow,vec3(1./2.2)),1.)*uAlpha;
}`;

const SVERT = `#version 300 es
layout(location=0) in vec2 a; uniform mat4 uVP; uniform vec4 uS; out vec2 v;
void main(){ v=a; gl_Position=uVP*vec4(a.x*uS.z+uS.x,0.,a.y*uS.w+uS.y,1.); }`;
const SFRAG = `#version 300 es
precision highp float; in vec2 v; uniform float uK; out vec4 o;
void main(){ float d=length(v); float a=(exp(-d*d*5.5)*.55+exp(-d*d*22.)*.4)*uK*smoothstep(1.,.75,d); o=vec4(vec3(.11,.08,.17)*a,a); }`;

let gl = null;
let canvas = null;
let main = null;
let ground = null;
let dead = false;
let limit = 2048;
const meshes = new Map();

function program(v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const sh = gl.createShader(t);
    gl.shaderSource(sh, s);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(`peelpop/3d shader: ${gl.getShaderInfoLog(sh)}`);
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const { name } = gl.getActiveUniform(p, i);
    u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

function setup() {
  main = program(VERT, FRAG);
  ground = program(SVERT, SFRAG);
  const vb = gl.createBuffer();
  ground.vao = gl.createVertexArray();
  gl.bindVertexArray(ground.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  gl.enable(gl.SCISSOR_TEST);
  gl.clearColor(0, 0, 0, 0);
}

/** Returns true when WebGL2 is available. */
export function initGL() {
  if (gl) return true;
  if (dead || typeof document === 'undefined') return false;
  canvas = document.createElement('canvas');
  gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) {
    dead = true;
    return false;
  }
  limit = Math.min(2048, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  setup();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    meshes.clear();
    setup();
  });
  return true;
}

function upload(key, m) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, m.verts, gl.STATIC_DRAW);
  let off = 0;
  [3, 3, 3, 2, 2, 4].forEach((s, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, s, gl.FLOAT, false, STRIDE * 4, off * 4);
    off += s;
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  const g = { vao, count: m.index.length };
  meshes.set(key, g);
  return g;
}

/* ---------- camera ---------- */

const f = DIST / (VIEW / 2);
const PROJ = new Float32Array([f, 0, 0, 0, 0, f, 0, 0, 0, 0, -(DIST * 2 + 2) / (DIST * 2 - 2), -1, 0, 0, (-2 * DIST * 2 * 2) / (DIST * 2 - 2), 0]);
const ce = Math.cos(ELEV), se = Math.sin(ELEV);
export const VIEWM = new Float32Array([1, 0, 0, 0, 0, ce, se, 0, 0, -se, ce, 0, 0, -AIM * ce, -AIM * se - DIST, 1]);
const VP = new Float32Array(16);
for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) VP[c * 4 + r] += PROJ[k * 4 + r] * VIEWM[c * 4 + k];

/** Ray through a point given in canvas space (-1..1, y up), in world space. */
export function ray(nx, ny) {
  const d = [nx / f, ny / f, -1];
  const l = Math.hypot(...d);
  const v = [d[0] / l, d[1] / l, d[2] / l];
  return {
    o: [0, AIM + DIST * se, DIST * ce],
    d: [v[0], v[1] * ce + v[2] * se, -v[1] * se + v[2] * ce],
  };
}

/* ---------- drawing ---------- */

function drawOne(it, x, y, px) {
  const s = it.state;
  gl.viewport(x, y, px, px);
  gl.scissor(x, y, px, px);
  if (s.look !== 'sticker' && s.shadow > 0) {
    gl.useProgram(ground.p);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(ground.u.uVP, false, VP);
    gl.uniform4fv(ground.u.uS, s.shadowBox);
    gl.uniform1f(ground.u.uK, s.shadow);
    gl.bindVertexArray(ground.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND);
  }
  const m = meshes.get(it.key) || upload(it.key, it.mesh);
  const { u } = main;
  gl.useProgram(main.p);
  gl.bindVertexArray(m.vao);
  gl.uniformMatrix4fv(u.uView, false, VIEWM);
  gl.uniformMatrix4fv(u.uProj, false, PROJ);
  gl.uniformMatrix4fv(u.uRoot, false, s.root);
  gl.uniformMatrix4fv(u.uBones, false, s.bones);
  gl.uniform3fv(u.uScale, s.scale);
  gl.uniform3fv(u.uDentAt, s.dentAt);
  gl.uniform3fv(u.uDentDir, s.dentDir);
  gl.uniform3fv(u.uPull, s.pull);
  gl.uniform4fv(u.uBend, s.bend);
  gl.uniform1f(u.uDent, s.dent);
  gl.uniform1f(u.uBreath, s.breath);
  gl.uniform1f(u.uTwist, s.twist);
  gl.uniform1f(u.uTop, s.top);
  gl.uniform1f(u.uAlpha, s.alpha);
  gl.uniform1f(u.uGlow, s.glow);
  gl.uniform4fv(u.uMouth, s.mouth);
  gl.uniform3fv(u.uMouth2, s.mouth2);
  gl.uniform3fv(u.uCheek, s.cheek);
  gl.uniform3fv(u.uCheekCol, s.cheekCol);
  gl.uniform4fv(u.uLids, s.lids);
  gl.uniform3fv(u.uLidCol, s.lidCol);
  gl.uniform3fv(u.uSclera, s.sclera);
  gl.uniform3fv(u.uIris, s.iris);
  gl.uniform4fv(u.uGaze, s.gaze);
  gl.uniform2fv(u.uFace, s.face);
  gl.uniform2f(u.uPx, 2 / px, 2 / px);
  if (s.look === 'sticker') {
    // Die-cut border and soft shadow: the same mesh pushed outwards, painted flat
    gl.disable(gl.DEPTH_TEST);
    const cut = px * 0.0165;
    const hull = (size, dy, c) => {
      gl.uniform1f(u.uHull, size);
      gl.uniform2f(u.uShift, 0, dy);
      gl.uniform4fv(u.uFlat, c);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0);
    };
    const lift = 1 + s.lift;
    for (let i = 6; i > 0; i--) {
      const a = (0.026 * (7 - i)) / (0.7 + lift * 0.3);
      hull(cut * (1 + i * 0.16 * lift), -cut * (0.55 + 0.5 * lift), [0.11 * a, 0.08 * a, 0.17 * a, a]);
    }
    hull(cut, 0, [1, 1, 1, 1]);
  }
  gl.uniform1f(u.uHull, 0);
  gl.uniform2f(u.uShift, 0, 0);
  gl.uniform4f(u.uFlat, 0, 0, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0);
}

/** items: [{ key, mesh, state, ctx, px }] */
export function renderAll(items) {
  if (!gl || gl.isContextLost() || !items.length) return;
  const list = [...items].sort((a, b) => b.px - a.px);
  while (list.length) {
    // Shelf-pack as many tiles as fit, draw them, then copy them all out
    const batch = [];
    const W = Math.max(Math.min(limit, 1536), list[0].px);
    let x = 0, y = 0, row = 0;
    while (list.length) {
      const it = list[0];
      if (x + it.px > W) {
        x = 0;
        y += row;
        row = 0;
      }
      if (y + it.px > Math.max(limit, it.px)) break;
      batch.push([it, x, y]);
      x += it.px;
      row = Math.max(row, it.px);
      list.shift();
    }
    const H = y + row;
    if (canvas.width < W || canvas.height < H) {
      canvas.width = Math.max(W, canvas.width);
      canvas.height = Math.max(H, canvas.height);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.scissor(0, 0, canvas.width, H);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const [it, tx, ty] of batch) drawOne(it, tx, ty, it.px);
    for (const [it, tx, ty] of batch) {
      it.ctx.clearRect(0, 0, it.px, it.px);
      it.ctx.drawImage(canvas, tx, canvas.height - ty - it.px, it.px, it.px, 0, 0, it.px, it.px);
    }
  }
}
