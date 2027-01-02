'use strict';
(() => {
const $ = i => document.getElementById(i), EX = 1.35, KX = (D.E-D.W)*111.320*Math.cos((D.N+D.S)/2*Math.PI/180), KZ = (D.N-D.S)*110.99;
const X = lon => ((lon-D.W)/(D.E-D.W)-.5)*KX, Z = lat => ((D.N-lat)/(D.N-D.S)-.5)*KZ;
const mix = (a,b,t) => a+(b-a)*t, cl = (x,a=0,b=1) => Math.min(b,Math.max(a,x)), sm = (a,b,x) => { x = cl((x-a)/(b-a)); return x*x*(3-2*x); };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let L = 'en'; try { L = localStorage.getItem('lookout-lang') || ((navigator.language||'').startsWith('pt') ? 'pt' : 'en'); } catch(e) { }
let C = COPY(L);

// ---- terrain
const img = b => new Promise((r,j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = 'data:image/png;base64,'+b; });
const px = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d',{willReadFrequently:true}); x.drawImage(i,0,0); return x.getImageData(0,0,i.width,i.height).data; };
let H; const nx = D.nx, ny = D.ny;
const ground = (x,z) => { const u = cl((x/KX+.5)*(nx-1),0,nx-1.001), v = cl((z/KZ+.5)*(ny-1),0,ny-1.001), i = u|0, j = v|0, a = u-i, b = v-j, k = j*nx+i;
  return mix(mix(H[k],H[k+1],a),mix(H[k+nx],H[k+nx+1],a),b)/1000*EX; };
const at = (lon,lat,up=0) => { const x = X(lon), z = Z(lat); return [x,ground(x,z)+up/1000*EX,z]; };

// ---- matrices
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], nrm = a => { const l = Math.hypot(...a)||1; return a.map(x=>x/l); };
function view(eye,tar,fov,asp,ox,oy,near) { const f = nrm(sub(tar,eye)), s = nrm(cross(f,[0,1,0])), u = cross(s,f), t = 1/Math.tan(fov/2), far = 60, px = t/Math.max(asp,.01), a = (far+near)/(near-far), b = 2*far*near/(near-far), V = [[s,-dot(s,eye)],[u,-dot(u,eye)],[f.map(x=>-x),dot(f,eye)]], m = new Float32Array(16);
  for (let c=0;c<4;c++) { const g = r => c<3 ? V[r][0][c] : V[r][1]; m[c*4] = px*g(0)-ox*g(2); m[c*4+1] = t*g(1)-oy*g(2); m[c*4+2] = a*g(2)+(c===3?b:0); m[c*4+3] = -g(2); }
  return {m,s,u,eye}; }
const proj = (M,p) => { const m = M.m, w = m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]; if (w < .01) return null; return [(.5+.5*(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w)*vw,(.5-.5*(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w)*vh,w]; };

// ---- gl
const cv = $('gl'), gl = cv.getContext('webgl2',{antialias:true,alpha:false}), ov = $('ov'), g2 = ov.getContext('2d');
let vw = 1, vh = 1, dpr = 1;
function size() { vw = innerWidth; vh = innerHeight; dpr = Math.min(2,devicePixelRatio||1); for (const c of [cv,ov]) { c.width = vw*dpr; c.height = vh*dpr; } if (gl) gl.viewport(0,0,cv.width,cv.height); }
const prog = (v,f) => { const p = gl.createProgram(); for (const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]) { const h = gl.createShader(t); gl.shaderSource(h,'#version 300 es\nprecision highp float;\n'+s); gl.compileShader(h); if (!gl.getShaderParameter(h,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p,h); } gl.linkProgram(p); const u = {}; for (let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++) { const n = gl.getActiveUniform(p,i).name; u[n] = gl.getUniformLocation(p,n); } return {p,u}; };
const tex = (src,unit,wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,unit===2?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE); };
let land, puff, landVAO, puffVAO, nIdx;
const LANDV = `layout(location=0) in vec3 p;layout(location=1) in vec3 n;uniform mat4 M;out vec3 w;out vec3 N;void main(){w=p;N=n;gl_Position=M*vec4(p,1.);}`;
const LANDF = `in vec3 w;in vec3 N;out vec4 o;uniform sampler2D uNeed,uFire,uInk;uniform vec2 K;uniform vec4 win;uniform vec3 eye,page;uniform float a,b,wa,wb,m,t,iso1,iso2,dark,isoA,route,fogk;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 uv=w.xz/K+.5;vec3 n=normalize(N);vec2 q=texture(uNeed,uv).rg*765.;float d=distance(eye,w);
float la=wa*(1.-smoothstep(a-9.,a+9.,q.x)),lb=wb*(1.-smoothstep(b-9.,b+9.,q.y)),lit=max(la,lb);
float sun=clamp(dot(n,normalize(vec3(-.55,.62,.5))),0.,1.),sh=.42+.78*sun;
float tr=smoothstep(.02,.42,-n.z+.25*n.x+.5*(ns(w.xz*9.)-.5)+.3*(ns(w.xz*34.)-.5));
vec3 gold=mix(vec3(.93,.71,.34),vec3(.98,.84,.52),clamp(w.y/1.7,0.,1.)),oak=vec3(.42,.46,.24),col=mix(gold,oak,tr*.8);
vec3 cool=mix(vec3(.45,.54,.62),vec3(.17,.22,.27),dark),cc=mix(cool,cool*.78,tr*.7);
col=mix(cc*(.5+.62*sun),col*sh,lit);
float e=w.y*1000./${EX.toFixed(2)}/50.,fw=fwidth(e),ln=(1.-smoothstep(fw*.6,fw*1.5,abs(fract(e-.5)-.5)))*(1.-smoothstep(.25,.6,fw));col*=1.-ln*.13;
vec3 ink=texture(uInk,uv).rgb;col=mix(col,mix(vec3(.96,.96,.95),vec3(.72,.77,.8),(1.-lit)*.7*(1.-dark)+dark*(1.-lit)),ink.r*.95);col=mix(col,vec3(.2,.2,.22),ink.g*.85);
vec2 f=(w.xz-win.xy)/win.zw;if(f.x>0.&&f.y>0.&&f.x<1.&&f.y<1.){float T=texture(uFire,f).r*127.5+(ns(w.xz*120.)-.5)*.8,x=m-T;
 if(x>0.&&m>.05){float hot=1.-smoothstep(0.,2.2+m*.05,x);vec3 bl=vec3(.13,.12,.12)*(.7+.5*sun);float fl=.8+.2*sin(t*5.+ns(w.xz*60.)*30.);col=mix(bl,mix(vec3(.86,.2,.04),vec3(1.,.72,.2),hot*fl),hot);}
 float w1=fwidth(T)*1.6;float i1=(1.-smoothstep(w1*.5,w1,abs(T-iso1)))*isoA,i2=(1.-smoothstep(w1*.5,w1,abs(T-iso2)))*isoA;
 if(isoA>0.){float in2=step(T,iso2)*isoA,in1=step(T,iso1)*isoA;col=mix(col,vec3(.86,.25,.06),in2*.45);col=mix(col,vec3(.12,.11,.11),in1*.8);col=mix(col,vec3(1.,.96,.9),max(i1,i2)*.9);}}
col=mix(col,vec3(.1,.12,.14),ink.b*route*.9);
float fog=1.-exp(-d*d*fogk);vec2 ed=smoothstep(vec2(.5),vec2(.455),abs(uv-.5));col=mix(page,col,(1.-fog)*ed.x*ed.y);o=vec4(col,1.);}`;
const PV = `layout(location=0) in vec2 c;layout(location=1) in vec4 s;uniform mat4 M;uniform vec3 R,U,src,wind;uniform float h,t,k;out vec2 v;out float al;out float y;
void main(){float ph=fract(s.x+t*.035*(.8+.4*s.y));float y0=ph;vec3 p=src+vec3(0,h*y0,0)+wind*h*pow(y0,1.35)+vec3(s.z-.5,0,s.w-.5)*h*(.06+.26*y0);float r=h*(.05+.17*y0)*(.7+.6*s.y);p+=(R*c.x+U*c.y)*r;v=c;y=y0;al=k*smoothstep(0.,.07,ph)*(1.-smoothstep(.55,1.,ph));gl_Position=M*vec4(p,1.);}`;
const PF = `in vec2 v;in float al;in float y;out vec4 o;uniform vec3 tint;void main(){float d=dot(v,v);float a=exp(-d*3.2)-.04;if(a<=0.)discard;vec3 c=mix(vec3(.5,.43,.39),tint,smoothstep(0.,.35,y))*(1.+.1*v.y-.08*v.x);o=vec4(c,a*al*.34);}`;

function build(dh,dn) {
  H = new Float32Array(nx*ny); for (let i=0;i<nx*ny;i++) H[i] = 200+(dh[i*4]*256+dh[i*4+1])/10;
}
function glInit(iNeed,iFire) {
  land = prog(LANDV,LANDF); puff = prog(PV,PF);
  const P = new Float32Array(nx*ny*6), cx = KX/(nx-1), cz = KZ/(ny-1);
  for (let j=0,k=0;j<ny;j++) for (let i=0;i<nx;i++,k++) { const l = H[k-(i>0?1:0)], r = H[k+(i<nx-1?1:0)], u = H[k-(j>0?nx:0)], d = H[k+(j<ny-1?nx:0)], n = nrm([-(r-l)/1000*EX/(2*cx),1,-(d-u)/1000*EX/(2*cz)]); P.set([(i/(nx-1)-.5)*KX,H[k]/1000*EX,(j/(ny-1)-.5)*KZ,n[0],n[1],n[2]],k*6); }
  const I = new Uint32Array((nx-1)*(ny-1)*6); let q = 0; for (let j=0;j<ny-1;j++) for (let i=0;i<nx-1;i++) { const a = j*nx+i; I[q++]=a;I[q++]=a+nx;I[q++]=a+1;I[q++]=a+1;I[q++]=a+nx;I[q++]=a+nx+1; } nIdx = q;
  landVAO = gl.createVertexArray(); gl.bindVertexArray(landVAO); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,P,gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
  puffVAO = gl.createVertexArray(); gl.bindVertexArray(puffVAO); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const S = new Float32Array(NP*4); let sd = 7; const rnd = () => (sd = (sd*16807)%2147483647)/2147483647; for (let i=0;i<NP*4;i++) S[i] = i%4 ? rnd() : (i/4)/NP; gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,S,gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,4,gl.FLOAT,false,0,0); gl.vertexAttribDivisor(1,1); gl.bindVertexArray(null);
  // roads (r), buildings (g), the walk down (b)
  const c = document.createElement('canvas'); c.width = 2048; c.height = 2048; const x = c.getContext('2d'), U = a => [(a[0]-D.W)/(D.E-D.W)*2048,(D.N-a[1])/(D.N-D.S)*2048]; x.fillStyle = '#000'; x.fillRect(0,0,2048,2048); x.globalCompositeOperation = 'lighter'; x.lineJoin = x.lineCap = 'round';
  const line = (p,s,w,dash=[]) => { x.strokeStyle = s; x.lineWidth = w; x.setLineDash(dash); x.beginPath(); p.forEach((a,i) => x[i?'lineTo':'moveTo'](...U(a))); x.stroke(); };
  line(D.road,'#f00',3.2); line(D.r0,'#00f',1.6,[3.4,3.2]); x.fillStyle = '#0f0'; for (const b of D.bld) { const q = U(b); x.fillRect(q[0]-1,q[1]-1,2,2); }
  tex(iNeed,0); tex(iFire,1); tex(c,2);
  gl.useProgram(land.p); gl.uniform1i(land.u.uNeed,0); gl.uniform1i(land.u.uFire,1); gl.uniform1i(land.u.uInk,2); gl.uniform2f(land.u.K,KX,KZ);
  const w = D.win, wx = (w.oj/(nx-1)-.5)*KX, wz = (w.oi/(ny-1)-.5)*KZ; gl.uniform4f(land.u.win,wx,wz,w.n*w.cs/30/(nx-1)*KX,w.n*w.cs/30/(ny-1)*KZ);
}
const NP = 130;

// ---- story: camera (centre, distance km, turn, tilt), minutes, light
let IG, scenes;
function stage() {
  IG = at(...D.ig); const mid = at(-121.6060,37.3555), lick = at(D.lick.lon,D.lick.lat), eng = at(-121.638,37.338), sens = at(-121.604,37.378);
  const over = [1,.6,1];
  scenes = [
    {c:over,d:19,az:.5,el:.52,m:[0,0]},
    {c:IG,d:4.2,az:.35,el:.5,m:[0,1]},
    {c:at(-121.620,37.3515),d:9.5,az:.6,el:.5,m:[1,1],wa:1,a:60,a0:2},
    {c:over,d:17,az:.45,el:.62,m:[1,1],wb:1,b:60,b0:2,net:1},
    {c:mid,d:3.4,az:-.15,el:.52,m:[1,1],wb:1,b:60,w:1},
    {c:at(-121.597,37.3565),d:5,az:-.35,el:.62,m:[2,2],wb:1,b:60,w:2},
    {c:at(-121.606,37.3535),d:6.6,az:-.1,el:.72,m:[6,6],wb:1,b:120,w:3},
    {c:at(-121.606,37.3545),d:5.6,az:.1,el:.95,m:[6,6],wb:1,b:160,w:3,top:40},
    {c:eng,d:12.5,az:.25,el:.72,m:[6.5,D.arrA],wb:1,b:400,w:5,eng:1},
    {c:at(-121.6062,37.3553),d:2.5,az:-.55,el:.6,m:[D.arrA,D.arrA+.5],wb:1,b:600,w:0,eng:1,route:1},
    {c:sens,d:8.6,az:.3,el:.72,m:[D.sensM,D.sensM+2.5],wb:1,b:600,eng:1,wind:1},
    {c:at(-121.606,37.3568),d:4.6,az:.1,el:.8,m:[31,34],wb:1,b:600,eng:1,w:5,top:30,wind:1},
    {c:at(-121.6055,37.3553),d:2.7,az:-.5,el:.62,m:[36,D.r0i[2]+1.5],wb:1,b:600,eng:1,route:1,turn:1,wind:1},
    {c:at(-121.6057,37.3557),d:2.1,az:0,el:1.25,m:[0,0],wb:1,b:600,iso:1},
    {c:over,d:19,az:.1,el:.55,m:[6,6],wb:1,b:500,net:1,top:3}
  ];
  for (const s of scenes) Object.assign(s,{a:s.a||60,b:s.b||60,wa:s.wa||0,wb:s.wb||0,w:s.w||0,net:s.net||0,eng:s.eng||0,route:s.route||0,wind:s.wind||0,turn:s.turn||0,iso:s.iso||0,top:s.top==null?53:s.top});
}
const KEYS = ['d','az','el','a','b','wa','wb','net','eng','route','turn','iso','top'];

// ---- page
const esc = s => s, story = $('story');
let decided = -1;
function page() {
  document.documentElement.lang = L === 'pt' ? 'pt-PT' : 'en'; $('lang').textContent = C.lang; $('lang').setAttribute('aria-label',C.langA); $('ex').setAttribute('aria-label',C.close); $('fx').setAttribute('aria-label',C.close); $('tm').setAttribute('aria-label',C.time);
  const IC = ['<path d="M6 6l12 12M18 6L6 18"/>','<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>','<path d="M3 16.5V7h10v9.5M13 10h4.5l3.5 3.5v3H3"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>'];
  story.innerHTML = C.s.map((s,i) => { let h = `<h${i?2:1}>${s.h1||s.h2}</h${i?2:1}>` + s.p.map(p=>`<p>${p}</p>`).join('');
    if (s.start) h += `<div class="acts"><button class="pill pri" data-go="1">${s.start}</button></div>`;
    if (s.eye) h += `<div class="acts"><button class="pill" data-eye="${s.eye}">${s.eyeT}</button></div>`;
    if (s.trio) h += `<div class="trio">${s.trio.map((t,k)=>`<button data-k="${k}" aria-pressed="${decided===k}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${t[0]}</button>`).join('')}</div><div class="out${decided>=0?' on':''}" aria-live="polite"><p>${decided>=0?s.trio[decided][1]:''}</p></div>`;
    if (s.lces) h += `<dl>${s.lces.map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd><dd>${r[2]}</dd></div>`).join('')}</dl>`;
    if (s.cmp) { const A = area(D.arrA), B = area(D.arrB), r = (c,l,v,x) => `<div class="${c}"><span>${l}</span><strong>${v}</strong><i style="width:${(x/B*100).toFixed(1)}%"></i></div>`; h += `<div class="cmp">${r('',C.cmp.now+', '+hm(D.arrA),C.ac(D.arrA),A)}${r('goal',C.cmp.goal,C.cmp.goalV,10)}${r('',C.cmp.today+', '+hm(D.arrB),C.ac(D.arrB),B)}</div>`; }
    if (s.lists) h += `<div class="acts"><button class="pill pri" data-free>${s.play}</button><button class="pill" data-go="0">${s.again}</button></div>` + s.lists.map(([t,a])=>`<h3>${t}</h3><ul>${a.map(x=>`<li><b>${x[0]}</b>${x[1]}</li>`).join('')}</ul>`).join('') + `<p class="src">${s.src}</p>`;
    return `<section class="sc${s.tall?' tall':''}" style="${s.tall?'':`height:${s.long?280:i?165:140}svh`}"><div class="in">${h}</div></section>`; }).join('');
  $('fw').innerHTML = ['lick',...D.wit.map(w=>w.k)].map(k=>`<button class="pill" data-eye="${k}">${C.names[k]}</button>`).join('');
}
let off = [];
const measure = () => { off = [...story.children].map(e => [e.offsetTop,e.offsetHeight]); };
function go(i) { story.scrollTo({top:i ? off[i][0]+vh*.2 : 0,behavior:calm?'auto':'smooth'}); }

// ---- state at a scroll position
function state(y) {
  const n = scenes.length; let i = 0; while (i < n-1 && y >= off[i][0]+off[i][1]-vh*0) i++;
  const h = off[i][1], p = (y-off[i][0])/h, last = i === n-1, dw = last ? 1 : (h-vh)/h, q = cl(p/dw), A = scenes[i], B = scenes[Math.min(n-1,i+1)], t = last ? 0 : sm(dw*.96,1,p), o = {};
  for (const k of KEYS) o[k] = mix(A[k],B[k],t);
  o.c = [0,1,2].map(k => mix(A.c[k],B.c[k],t)); o.d = mix(A.d,B.d,t)+Math.sin(Math.PI*t)*Math.min(4,Math.hypot(...sub(A.c,B.c))*.45); o.az += (q-.5)*.14*(1-t);
  if (A.a0) o.a = mix(mix(A.a0,A.a,sm(0,.6,q)),B.a,t); if (A.b0) o.b = mix(mix(A.b0,A.b,sm(0,.6,q)),B.b,t); if (B.a0) o.a = mix(o.a,B.a0,t); if (B.b0) o.b = mix(o.b,B.b0,t);
  const mA = mix(A.m[0],A.m[1],q); o.m = mix(mA,B.m[0],t); o.w = t < .5 ? A.w : B.w; o.wi = Math.max(A.wind*(1-t),B.wind*t); o.i = t < .5 ? i : i+1; o.clock = o.i > 0 && o.i < 13 && o.i !== 2 && o.i !== 3;
  return o;
}
let S = null, eyeK = null, eyeT = 0, free = false, orb = {az:0,el:0,z:1}, freeM = 12, seen = {};

// ---- overlay
const css = () => { const c = getComputedStyle(document.documentElement), v = n => c.getPropertyValue(n).trim(); return {page:v('--page'),ink:v('--ink'),civil:v('--civil'),surface:v('--surface'),fire:v('--fire'),dark:c.colorScheme.includes('dark')?1:0}; };
let T = css(); const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',() => { T = css(); });
new MutationObserver(() => { T = css(); }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
const ease = (k,on) => { const v = seen[k]||0; return seen[k] = calm ? +on : v+((on?1:0)-v)*.09; };
function label(p,s,a,dy=-16,al='center') { if (!p || a < .03 || p[0] < -6 || p[0] > vw+6 || p[1] < 0) return; g2.globalAlpha = a; g2.font = '600 14px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif'; const w = g2.measureText(s).width+16; let x = al === 'left' ? p[0]+12 : p[0]-w/2; x = cl(x,8,vw-w-8); const y = p[1]+dy-24; g2.fillStyle = T.surface; g2.beginPath(); g2.roundRect(x,y,w,24,8); g2.fill(); g2.fillStyle = T.ink; g2.textBaseline = 'middle'; g2.fillText(s,x+8,y+12.5); g2.globalAlpha = 1; }
function dot2(p,r,c,a,ring) { if (!p || a < .03) return; g2.globalAlpha = a; g2.beginPath(); g2.arc(p[0],p[1],r,0,7); g2.fillStyle = c; g2.fill(); if (ring) { g2.lineWidth = 2; g2.strokeStyle = ring; g2.stroke(); } g2.globalAlpha = 1; }
const wpos = w => [X(w.lon),w.z/1000*EX,Z(w.lat)];
let EP; const along = f => { if (!EP) { EP = D.eng.map(a => at(a[0],a[1],8)); let l = 0; EP.forEach((p,i) => { if (i) l += Math.hypot(...sub(p,EP[i-1])); p.l = l; }); } const e = EP[EP.length-1].l*cl(f); let i = 1; while (i < EP.length-1 && EP[i].l < e) i++; const a = EP[i-1], b = EP[i], t = cl((e-a.l)/(b.l-a.l||1)); return [0,1,2].map(k => mix(a[k],b[k],t)); };
let net;
function overlay(M,o,now) {
  g2.setTransform(dpr,0,0,dpr,0,0); g2.clearRect(0,0,vw,vh); const eye = eyeK && eyeT > .5; if (eye) { const p = proj(M,[IG[0],IG[1]+Math.min(.5,.02*o.m)*EX*.55,IG[2]]); if (p) { g2.strokeStyle = eyeK === 'lick' ? T.surface : T.surface; g2.lineWidth = 2; g2.setLineDash(eyeK === 'lick' ? [5,6] : []); g2.globalAlpha = sm(.6,1,eyeT)*.9; g2.beginPath(); g2.arc(p[0],p[1],44,0,7); g2.stroke(); g2.setLineDash([]); g2.globalAlpha = 1; } return; }
  const fade = 1-sm(0,.4,eyeT), fp = proj(M,IG);
  // everyone else: cars on the real road, and a scatter of phones
  const na = ease('net',o.net > .5)*fade; if (na > .03) { if (!net) { net = []; for (let i=0;i<26;i++) net.push({r:i/26,v:(i%2?1:-1)*(.006+.003*(i%5)/5)}); let sd = 11; const rnd = () => (sd = (sd*16807)%2147483647)/2147483647; for (let i=0;i<90;i++) { const b = D.bld[(rnd()*D.bld.length)|0]; net.push({p:at(b[0]+(rnd()-.5)*.01,b[1]+(rnd()-.5)*.01,5)}); } net.road = D.road.map(a => at(a[0],a[1],8)); }
    for (const q of net) { let p = q.p; if (!p) { const f = (((q.r+q.v*now*.12)%1)+1)%1*(net.road.length-1), i = f|0; p = [0,1,2].map(k => mix(net.road[i][k],net.road[Math.min(i+1,net.road.length-1)][k],f-i)); } dot2(proj(M,p),q.p?1.8:3,T.civil,na*(q.p?.75:1)); }
    for (let i=0;i<3;i++) { const f = ((now*.02+i*.37)%1), p = proj(M,[mix(8,-8,f),3.6+i*.5,-5+i*4.2]); if (p) { dot2(p,3,T.civil,na*Math.sin(Math.PI*f)); } } }
  // lines of sight
  D.wit.forEach((w,i) => { const on = ease('w'+i,free ? o.m >= w.m : i < o.w && o.m >= w.m-.3)*fade; if (on < .03) return; const a = proj(M,wpos(w)); if (!a || !fp) return;
    const dx = IG[0]-X(w.lon), dz = IG[2]-Z(w.lat), er = Math.tan(w.err*Math.PI/180), q = s => proj(M,[IG[0]-dz*er*s+dx*.06,IG[1]+.03,IG[2]+dx*er*s+dz*.06]), e1 = q(1), e2 = q(-1);
    if (e1 && e2) { g2.globalAlpha = on*.26; g2.fillStyle = T.civil; g2.beginPath(); g2.moveTo(a[0],a[1]); g2.lineTo(mix(a[0],e1[0],on),mix(a[1],e1[1],on)); g2.lineTo(mix(a[0],e2[0],on),mix(a[1],e2[1],on)); g2.fill(); }
    g2.globalAlpha = on; g2.strokeStyle = T.civil; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(a[0],a[1]); g2.lineTo(mix(a[0],fp[0],on),mix(a[1],fp[1],on)); g2.stroke(); g2.globalAlpha = 1;
    dot2(a,7,T.civil,on,T.surface); if (!(w.k === 'car' && o.m > D.arrA-3)) label(a,C.names[w.k],on); });
  const fa = ease('fire',free ? o.m < 9 : o.i > 0 && o.i < 8)*fade; dot2(fp,6,T.fire,fa,T.surface); if (o.i < 4 && !free) label(fp,C.lab.fire,fa,42);
  // camera on the mountain
  const la = ease('lick',o.wa > .5)*fade, lp = proj(M,at(D.lick.lon,D.lick.lat,18)); dot2(lp,7,T.ink,la,T.surface); label(lp,C.names.lick,la);
  // engine
  const ea = ease('eng',o.eng > .5)*fade; if (ea > .03) { const f = (o.m-D.dec-1)/(D.drive-1), p = proj(M,along(f)), st = proj(M,at(...D.st)); if (f < .9) { dot2(st,5,T.ink,ea,T.surface); if (f > .12) label(st,C.lab.st,ea*sm(.12,.2,f),42); } dot2(p,9,T.fire,ea,T.surface); label(p,C.lab.eng,ea,o.turn > .5 ? 42 : -16); }
  // where the crew would be working
  const ta = ease('turn',o.turn > .5 || o.route > .5)*fade; if (ta > .03) { const h = at(...D.r0[0]), p = proj(M,h), gone = o.m > D.r0i[2]; dot2(p,8,T.surface,ta,gone ? T.fire : T.ink); label(p,o.turn > .5 ? C.lab.turn : C.lab.way,ta,o.turn > .5 ? -16 : 40); }
  // the gust front, 10 m/s, from the sensor
  const wa = ease('wind',o.wi > .5)*fade; if (wa > .03) { const s = at(D.sens[0],D.sens[1]), g = cl((o.m-D.sensM)/(36-D.sensM),0,1.25), sp = proj(M,s); dot2(sp,7,T.civil,wa,T.surface); label(sp,C.lab.wind,wa); const dx = IG[0]-s[0], dz = IG[2]-s[2]; g2.strokeStyle = T.ink; g2.lineCap = 'round'; g2.lineWidth = 3;
    for (let r=0;r<4;r++) for (let k=-3;k<=3;k++) { const f = g-r*.1-((k&1)?.05:0); if (f < 0 || f > 1.15) continue; const bx = s[0]+dx*f+k*.42, bz = s[2]+dz*f, a = [bx,ground(bx,bz)+.08,bz], e = [bx+dx*.06,0,bz+dz*.06]; e[1] = ground(e[0],e[2])+.08; const u = proj(M,a), v = proj(M,e); if (!u || !v) continue; g2.globalAlpha = wa*(1-r*.22)*sm(0,.06,f)*.9; const an = Math.atan2(v[1]-u[1],v[0]-u[0]); g2.beginPath(); g2.moveTo(u[0],u[1]); g2.lineTo(v[0],v[1]); g2.moveTo(v[0]-8*Math.cos(an-.6),v[1]-8*Math.sin(an-.6)); g2.lineTo(v[0],v[1]); g2.lineTo(v[0]-8*Math.cos(an+.6),v[1]-8*Math.sin(an+.6)); g2.stroke(); } g2.globalAlpha = 1; }
  const ia = ease('iso',o.iso > .5)*fade; if (ia > .03) { label(proj(M,at(-121.6052,37.3579)),hm(D.arrA),ia,12); label(proj(M,at(-121.6054,37.3561)),hm(D.arrB),ia,12); }
}

// ---- frame
let cur = null, lastKey = '', t0 = performance.now(), dirty = 3;
function frame(ts) {
  requestAnimationFrame(frame); if (!off.length) return; const now = calm ? 4 : (ts-t0)/1000;
  S = state(story.scrollTop); if (free) { S = {...scenes[7],c:at(-121.606,37.3545),d:5.6*orb.z,az:orb.az,el:orb.el,m:freeM,a:60,b:Math.max(60,20*freeM),wa:0,wb:1,w:5,net:0,eng:freeM>D.dec?1:0,route:0,turn:0,wi:freeM>D.sensM&&freeM<40?1:0,iso:0,top:46,clock:true,i:-1}; }
  if (!cur) cur = {...S,c:[...S.c]}; const k = calm ? 1 : .14; for (const n of KEYS) cur[n] += (S[n]-cur[n])*k; cur.m += (S.m-cur.m)*k; cur.c = cur.c.map((v,i) => v+(S.c[i]-v)*k); cur.w = S.w; cur.wi = S.wi; cur.i = S.i;
  eyeT += ((eyeK && !leaving?1:0)-eyeT)*(calm?1:.07); if (leaving && eyeT < .02) { eyeK = null; leaving = false; eyeT = 0; }
  const wide = vw >= 900, top = document.body.classList.contains('free') ? 88 : Math.max(8,cur.top), e = sm(0,1,eyeT), oy = wide ? 0 : mix(1-top/100*1.12,0,e)*.95, ox = wide ? mix(free?0:.3,0,e) : 0, asp = vw/vh, fov = .62;
  const dd = cur.d*(wide ? .8 : Math.max(1,.62/asp)), cam = [cur.c[0]+dd*Math.cos(cur.el)*Math.sin(cur.az),cur.c[1]+dd*Math.sin(cur.el),cur.c[2]+dd*Math.cos(cur.el)*Math.cos(cur.az)]; cam[1] = Math.max(cam[1],ground(cam[0],cam[2])+.15);
  let eye = cam, tar = cur.c, fv = fov, m = cur.m;
  if (eyeK) { const o = eyeK === 'lick' ? {...D.lick} : wit(eyeK), q = wpos(o), sx = [IG[0],IG[1]+.05*EX,IG[2]], me = Math.max(eyeK === 'lick' ? 6 : o.m+2.5,cur.m); eye = cam.map((v,i) => mix(v,q[i],e)); eye[1] += Math.sin(Math.PI*e)*.5; eye[1] = Math.max(eye[1],ground(eye[0],eye[2])+mix(.15,.0015,e)); tar = cur.c.map((v,i) => mix(v,sx[i],e)); const dist = Math.hypot(...sub(q,sx)); fv = mix(fov,cl(1.15/Math.pow(dist,.55)*(asp<1?1:.6),.16,.95),e); m = mix(cur.m,me,e); }
  const M = view(eye,tar,fv,asp,ox,oy,mix(.06,.004,e)); cur.mm = m;
  const pg = rgb(T.page), sky = [0,1,2].map(i => mix(pg[i],(T.dark?[.2,.27,.33]:[.66,.77,.85])[i],e)); gl.clearColor(...sky,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.useProgram(land.p); const u = land.u; gl.uniformMatrix4fv(u.M,false,M.m); gl.uniform3f(u.eye,...eye); gl.uniform3f(u.page,...sky); gl.uniform1f(u.a,cur.a); gl.uniform1f(u.b,cur.b); gl.uniform1f(u.wa,mix(cur.wa,0,e)); gl.uniform1f(u.wb,mix(cur.wb,1,e)); gl.uniform1f(u.m,cur.iso>.5?0:m); gl.uniform1f(u.t,now); gl.uniform1f(u.iso1,D.arrA); gl.uniform1f(u.iso2,D.arrB); gl.uniform1f(u.isoA,cur.iso); gl.uniform1f(u.route,cur.route); gl.uniform1f(u.dark,T.dark); gl.uniform1f(u.fogk,mix(.0005,.005,e));
  gl.bindVertexArray(landVAO); gl.drawElements(gl.TRIANGLES,nIdx,gl.UNSIGNED_INT,0);
  const sh = Math.min(.9,.02*m)*EX; if (sh > .004 && cur.iso < .5) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(puff.p); const p = puff.u, tw = sm(35,39,m), gr = sm(36,55,m); gl.uniformMatrix4fv(p.M,false,M.m); gl.uniform3f(p.R,...M.s); gl.uniform3f(p.U,...M.u); gl.uniform3f(p.src,IG[0]+.06*sm(8,30,m),IG[1],IG[2]+.28*gr); gl.uniform3f(p.wind,mix(.35,.12,tw),0,mix(.06,.9,tw)); gl.uniform1f(p.h,sh); gl.uniform1f(p.t,now); gl.uniform1f(p.k,mix(.95,.6,sm(12,45,m))*(1-cur.iso*2)); const ti = T.dark?[.72,.74,.76]:[.9,.9,.91]; gl.uniform3f(p.tint,...ti); gl.bindVertexArray(puffVAO); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,NP); gl.depthMask(true); }
  overlay(M,cur,now);
  const tp = Math.round(Math.max(-20,cur.top-(cur.top > 20 ? cl((720-vh)/6,0,14) : 0))*2)/2+'%'; if (lastKey !== tp) { story.style.setProperty('--t',tp); $('veil').style.setProperty('--t',tp); lastKey = tp; }
  const ck = hm(m), ce = $('ck'); if (ce.textContent !== ck) { ce.textContent = ck; $('cs').textContent = C.since(m); } $('clock').classList.toggle('on',!!S.clock || !!eyeK);
}
let leaving = false;
function look(k) { eyeK = k; leaving = false; const o = k === 'lick' ? D.lick : wit(k), t = C.eye(k,o); $('et').textContent = t[0]; $('es').textContent = t[1]; document.body.classList.add('look'); $('free').hidden = true; $('eye').hidden = false; $('ex').focus({preventScroll:true}); }
function unlook() { leaving = true; document.body.classList.remove('look'); $('eye').hidden = true; if (free) $('free').hidden = false; }
function setFree(v) { free = v; document.body.classList.toggle('free',v); $('free').hidden = !v; if (v) { orb = {az:.1,el:.8,z:1}; $('tm').value = freeM; } }

// ---- input
document.addEventListener('click',e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) go(+b.dataset.go); else if (b.dataset.eye) look(b.dataset.eye); else if (b.dataset.k) { decided = +b.dataset.k; b.parentNode.querySelectorAll('button').forEach((x,i) => x.setAttribute('aria-pressed',i===decided)); const o = b.parentNode.nextElementSibling; o.firstElementChild.textContent = C.s[7].trio[decided][1]; o.classList.add('on'); } else if ('free' in b.dataset) setFree(true); });
$('ex').onclick = unlook; $('fx').onclick = () => setFree(false);
$('tm').oninput = e => { freeM = +e.target.value; };
addEventListener('keydown',e => { if (e.key === 'Escape') { if (eyeK) unlook(); else if (free) setFree(false); } });
$('lang').onclick = () => { const y = story.scrollTop, i = S ? Math.max(0,S.i) : 0, r = (y-off[i][0])/off[i][1]; L = L === 'pt' ? 'en' : 'pt'; try { localStorage.setItem('lookout-lang',L); } catch(e) { } C = COPY(L); page(); measure(); story.scrollTop = off[i][0]+r*off[i][1]; $('ck').textContent = ''; if (eyeK) { const t = C.eye(eyeK,eyeK === 'lick' ? D.lick : wit(eyeK)); $('et').textContent = t[0]; $('es').textContent = t[1]; } };
const pts = new Map(); let pin = 0;
cv.addEventListener('pointerdown',e => { if (!free || eyeK) return; pts.set(e.pointerId,[e.clientX,e.clientY]); cv.setPointerCapture(e.pointerId); pin = 0; });
cv.addEventListener('pointermove',e => { const a = pts.get(e.pointerId); if (!a) return; if (pts.size === 1) { orb.az -= (e.clientX-a[0])*.006; orb.el = cl(orb.el+(e.clientY-a[1])*.005,.18,1.45); } pts.set(e.pointerId,[e.clientX,e.clientY]); if (pts.size === 2) { const [p,q] = [...pts.values()], d = Math.hypot(p[0]-q[0],p[1]-q[1]); if (pin) orb.z = cl(orb.z*pin/d,.4,3); pin = d; } });
for (const n of ['pointerup','pointercancel']) cv.addEventListener(n,e => { pts.delete(e.pointerId); pin = 0; });
cv.addEventListener('wheel',e => { if (free) orb.z = cl(orb.z*Math.exp(e.deltaY*.001),.4,3); },{passive:true});
cv.style.touchAction = 'none';
addEventListener('resize',() => { const i = S && S.i > 0 ? S.i : 0, r = off[i] ? (story.scrollTop-off[i][0])/off[i][1] : 0; size(); measure(); story.scrollTop = off[i][0]+r*off[i][1]; });

page(); size();
if (!gl) { document.body.style.setProperty('--t','0%'); measure(); return; }
Promise.all([D.h,D.need,D.fire].map(img)).then(([a,b,c]) => { build(px(a)); glInit(b,c); stage(); measure(); requestAnimationFrame(frame); window.__ready = 1; });
window.__L = {go,look,unlook,setFree,get S(){return S},get off(){return off},story};
})();
