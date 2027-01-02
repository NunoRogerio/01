'use strict';
// The story: what each scene looks at, what the words say, and how scrolling turns into time.
(() => {
const $ = i => document.getElementById(i), story = $('story'), root = document.documentElement, body = document.body;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, FOV = .62, ids = i => C.sect[i].id;
let L = 'en'; try { L = localStorage.getItem('lookout-lang') || ((navigator.language||'').startsWith('pt') ? 'pt' : 'en'); } catch(e) { }
let C = COPY(L), stepN = 0, choice = -1, dose = 0, plan = 0, held = '', W = null;

// ---------------------------------------------------------------- the page
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" style="display:inline-block;vertical-align:-6px;margin-right:8px"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const par = (s,c='') => `<p${c?` class="${c}"`:''}>${tie(s)}</p>`, list = (a,c='') => `<ul class="rows${c}">${a.map(r => `<li>${r.length > 2 ? `<i>${r[0]}</i>` : ''}<strong>${tie(r[r.length-2])}</strong><span>${tie(r[r.length-1])}</span></li>`).join('')}</ul>`;
const seg = (id,label,a,k) => `<div class="seg" role="radiogroup" aria-label="${label}" data-seg="${id}" style="--n:${a.length};--k:${k}">${a.map((x,i) => `<button type="button" role="radio" aria-checked="${i===k}" data-i="${i}">${x}</button>`).join('')}</div>`;
const swap = (id,a,k,c='') => `<div class="swap ${c}" data-swap="${id}" aria-live="polite">${a.map((x,i) => x.replace(/^<(\w+)( class="([^"]*)")?/,(_,t,__,c2) => `<${t} class="${c2||''}${i===k?' on':''}"`)).join('')}</div>`;
const choose = s => `<div class="choose">${[s.no,s.yes].map((x,i) => `<button type="button" class="pill${i?' pri':''}${choice >= 0 && choice !== i ? ' gone' : ''}" data-choice="${i}">${choice === i ? CHECK+x[1] : x[0]}</button>`).join('')}</div>`;
const inner = s => ({
  title:() => `<div class="acts"><button type="button" class="pill pri" data-go="1">${s.start}</button></div>`,
  car:() => `<div class="sent"><canvas id="crop" width="192" height="192" aria-hidden="true"></canvas><div><strong>${s.sent[0]}</strong>${s.sent[1].join('<br>')}</div></div>${par(s.after,'gap small')}`,
  center:() => list(s.steps)+par(s.after,'gap'),
  alarm:() => swap('ask',[par(s.ask),par(s.no[2]),par(s.yes[2])],choice+1)+list(s.facts)+choose(s),
  team:() => seg('dose',s.dose,[1,2,3,4,5],dose)+swap('dose',s.out.map(x => par(x)),dose,'gap'),
  plans:() => seg('plan',s.h2,s.pick,plan)+swap('plan',s.plan.map(x => list(x)),plan)+par(s.after,'gap small'),
  stay:() => list(s.lces,' lead big'),
  order:() => `<div class="push" role="img" aria-label="${s.push.join('. ')}"><span>${s.push[0]}</span><strong class="t">${s.push[1]}</strong><span>${tie(s.push[2])}</span></div>`,
  cmp:() => s.bars.map(([t,a]) => { const mx = Math.max(...a.map(x => x[1])); return `<p class="sub">${t}</p><div class="bars">${a.map(x => `<div class="k${x[3]}"><span>${x[0]}</span><strong>${x[2]}</strong><i style="width:${(x[1]/mx*100).toFixed(1)}%"></i></div>`).join('')}</div>`; }).join(''),
  end:() => `<div class="acts"><button type="button" class="pill" data-go="0">${s.again}</button><button type="button" class="pill pri" data-free>${s.play}</button></div><h3>${s.chain[0]}</h3>${list(s.chain[1],' lead').replace('<ul','<ul style="--lead:56px"')}`+s.lists.map(([t,a]) => `<h3>${t}</h3><ul class="notes">${a.map(x => `<li><strong>${tie(x[0])}</strong>${tie(x[1])}</li>`).join('')}</ul>`).join('')+`<p class="src">${s.src}</p>`
}[s.id]||(() => ''))();
function page() {
  root.lang = L === 'pt' ? 'pt-PT' : 'en'; $('lang').textContent = C.lang; $('lang').setAttribute('aria-label',C.langA); for (const b of document.querySelectorAll('.x')) b.setAttribute('aria-label',C.close); $('free').querySelector('input').setAttribute('aria-label',C.time);
  story.innerHTML = C.sect.map(s => { const p = (s.p||[]).map(x => par(x)).join(''), x = inner(s), h = s.h1 ? `<h1>${tie(s.h1)}</h1>` : `<h2>${tie(s.h2)}</h2>`, eye = s.eye ? `<div class="acts"><button type="button" class="pill" data-eye="${s.eye}">${s.eyeT}</button></div>` : '';
    return `<section class="sc ${s.id}${s.tall?' tall':''}"${s.tall?'':` style="height:${LONG[s.id]||160}svh"`}><div class="in">${h}${s.id === 'order' ? x+p.replace('<p','<p class="gap"') : p+x}${eye}</div></section>`; }).join('');
  $('free').firstElementChild.innerHTML = ['lick',...D.eyes.map(e => e.k)].map(k => `<button type="button" class="pill" data-eye="${k}">${C.names[k]}</button>`).join('');
  stepN = 0; crop();
}
const LONG = {title:140,inside:200,all:180,car:200,center:240,alarm:200,team:300,plans:260,roll:240,gust:190,turn:300,cmp:180};

// ---------------------------------------------------------------- the scenes: where we look (c, r: what must fit, in km), when (m, minutes), and what shows
const A1 = D.arr, SM = D.sensM, step = (a,b) => q => sm(a,b,q);
const SCENE = {
  title:{c:[-121.6418,37.3420],r:.64,az:-1.3,el:.22,turn:.1,ghost:.08},
  inside:{c:[-121.640,37.346],r:5.2,az:-.75,el:.26,grid:1},
  start:{c:[-121.6065,37.3565],r:1.25,az:.35,el:.5,m:[0,.8],see:0,a:2},
  alone:{c:[-121.626,37.352],r:4.6,az:.5,el:.55,m:[.8,.8],see:0,wa:1,a:q => mix(2,60,sm(0,.6,q)),b:2},
  all:{c:[-121.640,37.352],r:6.2,az:.35,el:.6,m:[.8,.8],see:0,wb:1,b:q => mix(2,60,sm(0,.6,q)),net:1},
  car:{eye:'car',c:[-121.6065,37.3565],r:1,az:0,el:.4,m:[.9,1]},
  rider:{c:[-121.5965,37.3556],r:1.35,az:-.28,el:.62,m:[1.5,1.7]},
  center:{c:[-121.628,37.352],r:4.5,az:0,el:1.15,m:[3.5,5.9],ink:1,turn:0},
  alarm:{c:[-121.6025,37.3555],r:.95,az:-.1,el:.85,m:[6,6],i1:A1,i2:D.dec+60,iq:0,iso:1},
  team:{c:[-121.655,37.337],r:14.5,az:0,el:.95,m:[6,6.4],routes:1,turn:0},
  plans:{c:[-121.6205,37.3500],r:2.45,az:.05,el:.95,m:[6.4,6.9],i1:60,i2:120,iso:1,turn:.05},
  roll:{c:[-121.639,37.3375],r:3.9,az:.25,el:.66,m:[7,A1]},
  way:{c:[-121.6062,37.3550],r:.62,az:-.5,el:.6,m:[A1,A1+.5],walk:1},
  gust:{c:[-121.5850,37.3785],r:2.95,az:.25,el:.82,m:[SM,28.6],gust:1},
  stay:{c:[-121.6090,37.3510],r:2.05,az:-.05,el:.66,m:[28.7,29],gust:0},
  order:{c:[-121.6115,37.3516],r:.95,az:.1,el:.62,m:[29,34]},
  turn:{c:[-121.6085,37.3538],r:1.05,az:.25,el:.66,m:[36,57.5],walk:1,turn:.25},
  cmp:{c:[-121.6045,37.3566],r:.62,az:0,el:1.15,m:[0,0],i1:A1,i2:D.late,iq:1,iso:1,turn:0},
  end:{c:[-121.6415,37.3420],r:.95,az:1.42,el:.25,net:1,ghost:.08}
};
const ZERO = {ghost:.38,see:1,a:60,b:60,wa:0,wb:0,ink:0,grid:0,net:0,i1:60,i2:60,iq:0,iso:0,routes:0,walk:0,gust:0}, KEYS = Object.keys(ZERO);
const scn = C.sect.map(s => ({m:[0,0],turn:.12,...ZERO,...SCENE[s.id],id:s.id})), val = (s,k,q) => typeof s[k] === 'function' ? s[k](q) : s[k];

// ---------------------------------------------------------------- sizes
let secs = [], dim = [], col = 0, vw = 1, vh = 1, head = 88, wide = false, off = [], tops = [], dpr = 1, scale = 1;
const gcv = $('gl'), ocv = $('ov'), g2 = ocv.getContext('2d');
function size() { vw = innerWidth; vh = innerHeight; wide = vw >= 900 || vw >= 600 && vh <= 560; dpr = Math.min(2,devicePixelRatio||1); gcv.width = Math.round(vw*dpr*scale); gcv.height = Math.round(vh*dpr*scale); ocv.width = vw*dpr; ocv.height = vh*dpr; if (W) W.size(); dropPanes(); }
function measure() { off = [...story.children].map(e => ({top:e.offsetTop,h:e.offsetHeight,text:e.firstElementChild.firstElementChild.offsetTop})); secs = [...story.children].map(e => e.firstElementChild); col = wide ? secs[0].offsetWidth : 0; off.forEach((o,i) => { o.open = wide ? vh : o.text-8; if (tops[i] == null) tops[i] = o.open; }); }
const go = i => story.scrollTo({top:i ? off[i].top+vh*.12 : 0,behavior:calm?'auto':'smooth'});

// ---------------------------------------------------------------- scroll to state
function read(y) {
  const n = scn.length; let i = 0; while (i < n-1 && y >= off[i].top+off[i].h) i++;
  const o = off[i], last = i === n-1, p = (y-o.top)/o.h, dw = last ? 1 : Math.max(.05,(o.h-vh)/o.h), q = cl(last ? (y-o.top)/vh : p/dw), t = last ? 0 : sm(dw,dw+(1-dw)*.94,p), A = scn[i], B = scn[Math.min(n-1,i+1)], S = {A,B,t,q,u:last ? 0 : cl((p-dw)/(1-dw)),i:t < .5 ? i : i+1};
  for (const k of KEYS) S[k] = mix(val(A,k,q),val(B,k,0),t);
  S.m = mix(mix(A.m[0],A.m[1],q),B.m[0],t); S.id = ids(S.i); S.q = t < .5 ? q : 0; S.qa = q; S.frame = last ? Math.max(0,tops[i]-(y-o.top)) : mix(tops[i],tops[i+1],t);
  S.top = last || wide ? S.frame : mix(tops[i],Math.min(vh+96,tops[i+1]+(1-S.u)*vh),sm(.06,.5,S.u)); return S;          // between words the land opens; the next ones bring their own paper up
}

// ---------------------------------------------------------------- camera
const LENS = {lick:20,car:34,moto:26,drone:30,phone:24,plane:9,hiker:18};
const seat = k => { const e = eyeOf(k), x = W.X(e.lon), z = W.Z(e.lat); return [x,Math.max(e.z/1000*EX,W.ground(x,z)+.0016),z]; };
const shift = top => wide ? [col/vw,0] : [0,1-(head*.55+top)/vh];
function orbit(o,top) {                                    // step back until r fits in the part of the screen the words leave free
  const T = Math.tan(FOV/2), asp = vw/vh, open = wide ? .8 : Math.max(.12,(top-head*.5)/vh), d = Math.max(o.r/(T*asp*(wide ? (1-col/vw)*.92 : .94)),o.r*Math.sin(o.el)*1.05/(T*open)), c = o.c, eye = [c[0]+d*Math.cos(o.el)*Math.sin(o.az),c[1]+d*Math.sin(o.el),c[2]+d*Math.cos(o.el)*Math.cos(o.az)];
  eye[1] = Math.max(eye[1],W.ground(eye[0],eye[2])+.12); return {eye,tar:c,fov:FOV,near:.03};
}
const through = (k,tar) => ({eye:seat(k),tar:tar||[W.IG[0],W.IG[1]+.03,W.IG[2]],fov:LENS[k]*Math.PI/180*(vw < vh ? 1.25 : .8),near:.004});
const blend = (a,b,t) => { const e = sm(0,1,t), d = Math.hypot(...sub(a.eye,b.eye)), eye = mix3(a.eye,b.eye,e); eye[1] += Math.sin(Math.PI*e)*Math.min(.5,d*.12); return {eye,tar:mix3(a.tar,b.tar,sm(0,.9,t)),fov:Math.exp(mix(Math.log(a.fov),Math.log(b.fov),e)),near:e < .02 ? a.near : e > .98 ? b.near : Math.min(a.near,b.near)*1.5}; };
const spot = (s,q) => ({c:W.at(...s.c),r:s.r,az:s.az+(q-.5)*s.turn,el:s.el});
function view(S) {
  const {A,B,t} = S, a = spot(A,S.qa), b = spot(B,0);
  if (!A.eye && !B.eye || !t && !A.eye) { const far = Math.hypot(a.c[0]-b.c[0],a.c[2]-b.c[2])/(a.r+b.r); return orbit({c:mix3(a.c,b.c,t),r:Math.exp(mix(Math.log(a.r),Math.log(b.r),t))*(1+Math.sin(Math.PI*t)*Math.min(.9,far*.35)),az:mix(a.az,b.az,t),el:mix(a.el,b.el,t)},S.frame); }
  const ca = A.eye ? through(A.eye) : orbit(a,S.frame), cb = B.eye ? through(B.eye) : orbit(b,S.frame); return t ? blend(ca,cb,t) : ca;
}

// ---------------------------------------------------------------- four cameras, nothing to see: small windows in the first scene
const VIEWS = ['phone','car','drone','plane']; let panes = [], turnOf = 0;
const dropPanes = () => { panes.forEach(p => p.free()); panes = []; };
function paneBox(i,top) { const g = 16, x0 = wide ? col+32 : 16, x1 = vw-(wide ? 96 : 16), y0 = wide ? vh*.14 : head, y1 = wide ? vh*.86 : Math.max(head+80,top-24), w = (x1-x0-g)/2, h = (y1-y0-g)/2; return [x0+(i%2)*(w+g),y0+(i>>1)*(h+g),w,h]; }
function paneCam(k,now) {                                  // each from a real place, each doing what it was doing anyway
  const aim = (e,br,pitch,o) => { const a = br*Math.PI/180; return {eye:e,tar:[e[0]+Math.sin(a)*3,e[1]+Math.tan(pitch*Math.PI/180)*3,e[2]-Math.cos(a)*3],...o}; };
  if (k === 'phone') return aim(seat('phone'),62+1.5*Math.sin(now*.33),-4+.5*Math.sin(now*.51),{fov:.74,near:.004});
  if (k === 'car') { const f = CAR+(now*.0009)%.05, a = W.drive(f), b = W.drive(f+.0019); return {eye:[a[0],a[1]+.0023,a[2]],tar:[b[0],b[1]+.0026,b[2]],fov:.84,near:.0012}; }
  if (k === 'drone') return aim(seat('drone'),112+10*Math.sin(now*.11),-12,{fov:.9,near:.01});
  const e = W.at(-121.726+.0011*(now%30),37.327,0); e[1] = 2.6*EX; return aim(e,70,-15,{fov:.7,near:.05});
}
const CAR = .70;

// ---------------------------------------------------------------- what is drawn over the land
// colours of the land and of its marks: on the land, blue and red keep their strength in both themes
const css = () => { const c = getComputedStyle(root), v = n => c.getPropertyValue(n).trim(), rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255), o = {}; for (const n of ['page','ink','ink2','civil','surface','fire']) o[n] = v('--'+n); o.dark = c.colorScheme.includes('dark') ? 1 : 0; o.haze = rgb(o.page); o.sky = o.dark ? [.095,.145,.20] : [.60,.74,.86]; o.dayHaze = [.867,.894,.914]; o.daySky = [.60,.74,.86]; o.eyeHaze = o.dark ? [.40,.47,.54] : o.haze; o.eyeSky = o.dark ? [.19,.28,.38] : o.sky; o.civil = o.dark ? '#3BA3E0' : '#1279B8'; o.fire = o.dark ? '#E4481D' : '#C8340C'; o.ring = '#F6F8F9'; o.red = rgb(o.fire); return o; };
let T = css(); const retint = () => { T = css(); }; matchMedia('(prefers-color-scheme:dark)').addEventListener('change',retint); new MutationObserver(retint).observe(root,{attributes:true,attributeFilter:['data-theme']});
const mem = {}; let K, k60 = 1;
const fade = (k,on) => mem[k] = calm ? +on : (mem[k]||0)+((on?1:0)-(mem[k]||0))*k60;
const P = (p,up=0) => W.proj(K,up ? [p[0],p[1]+up/1000*EX,p[2]] : p,vw,vh);
function dot(p,r,fill,a,ring) { if (!p || a < .02) return; g2.globalAlpha = a; g2.beginPath(); g2.arc(p[0],p[1],r,0,7); g2.fillStyle = fill; g2.fill(); if (ring) { g2.lineWidth = 2; g2.strokeStyle = ring; g2.stroke(); } g2.globalAlpha = 1; }
function pulse(p,r,c,a,now) { if (!p || a < .02 || calm) return; const f = (now*.55)%1; g2.globalAlpha = a*(1-f); g2.lineWidth = 2; g2.strokeStyle = c; g2.beginPath(); g2.arc(p[0],p[1],r+f*16,0,7); g2.stroke(); g2.globalAlpha = 1; }
function track(a,b,c,w,al) { if (!a || !b || al < .02) return; g2.globalAlpha = al; g2.strokeStyle = c; g2.lineWidth = w; g2.beginPath(); g2.moveTo(a[0],a[1]); g2.lineTo(b[0],b[1]); g2.stroke(); g2.globalAlpha = 1; }
// names never sit on each other, on the clock or outside the picture; each keeps its side until it has to move
let tags = []; const tag = (key,p,text,a,o={}) => { if (p && a > .03) tags.push({key,p,text,a,gap:14,side:'t',...o}); };
function setTags(floor) {
  g2.font = '600 13px -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif'; g2.textBaseline = 'middle'; const used = [{x:0,y:0,w:wide?0:150,h:head},{x:vw-72,y:0,w:72,h:72}], hit = (a,b) => a.x < b.x+b.w+4 && b.x < a.x+a.w+4 && a.y < b.y+b.h+4 && b.y < a.y+a.h+4;
  for (const t of tags) { if (t.p[0] < (free || eyeK ? 0 : col)-4 || t.p[0] > vw+4 || t.p[1] < 4 || t.p[1] > floor+8) { t.a = 0; continue; } used.push({x:t.p[0]-6,y:t.p[1]-6,w:12,h:12,own:t}); }
  for (const t of tags) { if (!t.a) continue; const h = 24, m = mem['@'+t.key] = mem['@'+t.key]||{a:0}; let best = null, w = 0;
    for (const text of t.short ? [t.text,t.short] : [t.text]) { if (best) break; w = Math.ceil(g2.measureText(text).width)+16; t.text = text; for (const s of [m.side,t.side,'t','b','r','l']) { if (!s) continue; let x = s === 'r' ? t.p[0]+t.gap : s === 'l' ? t.p[0]-t.gap-w : t.p[0]-w/2; const y = s === 't' ? t.p[1]-t.gap-h : s === 'b' ? t.p[1]+t.gap : t.p[1]-h/2, x1 = cl(x,(free || eyeK ? 0 : col)+8,vw-w-8); if ((s === 'l' || s === 'r') && x1 !== x) continue; const b = {x:x1,y,w,h}; if (y < 8 || y+h > floor+4 || used.some(u => u.own !== t && hit(b,u))) continue; best = {b,s}; break; } }
    m.a = calm ? +!!best : m.a+((best?1:0)-m.a)*k60*1.4; if (best) { used.push(best.b); m.side = best.s; const dx = best.b.x-t.p[0], dy = best.b.y-t.p[1]; if (m.dx == null || m.a < .1) { m.dx = dx; m.dy = dy; } m.dx += (dx-m.dx)*Math.min(1,k60*1.6); m.dy += (dy-m.dy)*Math.min(1,k60*1.6); } else if (m.dx == null) continue;
    const x = t.p[0]+m.dx, y = t.p[1]+m.dy; g2.globalAlpha = t.a*m.a; g2.fillStyle = T.surface; g2.beginPath(); g2.roundRect(x,y,w,h,8); g2.fill(); g2.fillStyle = T.ink; g2.fillText(t.text,x+8,y+12.5); if (t.cut) { g2.strokeStyle = T.ink; g2.lineWidth = 1.5; g2.beginPath(); g2.moveTo(x+8,y+12); g2.lineTo(x+8+(w-16)*t.cut,y+12); g2.stroke(); } g2.globalAlpha = 1; }
  tags = [];
}
const LOT = .6254, back = m => m < 38 ? 1 : mix(1,LOT,cl((m-38)/8));                              // the engine waits by the road, then leaves west while it can
const ride = m => m < A1 ? cl((m-D.dec-1)/(A1-D.dec-1)) : back(m);
const WRONG = [[-121.6717,37.3670],[-121.6095,37.3782],[-121.6205,37.3265],[-121.6431,37.3409]];   // a ranch house, a ranch track, Mount Isabel, a car parked at the observatory
let gusts = [], engL, routeL = [], walkL, netPts, homeF;
function overlay(S,now) {
  g2.setTransform(dpr,0,0,dpr,0,0); g2.clearRect(0,0,vw,vh); const id = free ? 'free' : S.id, on = (...a) => a.includes(id), m = S.m, clear = 1-sm(0,.35,eyeT), show = (1-S.grid)*clear, floor = wide || free ? vh-40 : S.top-52, ig = W.IG, smoke = [ig[0],ig[1]+Math.min(.34,W.top(m)*.55),ig[2]];
  // through a camera: only the smoke, ringed
  const seen = eyeK && eyeT > .5 ? eyeK : id === 'car' && S.t === 0 ? 'car' : ''; if (seen) { const p = P([ig[0],ig[1]+W.top(S.mm)*.5,ig[2]]), a = eyeK ? sm(.6,1,eyeT) : sm(.16,.34,S.q), r = eyeK ? 44 : mix(64,26,sm(.16,.4,S.q)); if (p && a > .02) { g2.globalAlpha = a; g2.lineWidth = 2; g2.strokeStyle = T.dark ? '#EEF1F3' : '#FFFFFF'; g2.setLineDash(seen === 'lick' ? [5,6] : []); g2.beginPath(); g2.roundRect(p[0]-r,p[1]-r,r*2,r*2,8); g2.stroke(); g2.setLineDash([]); g2.globalAlpha = 1; if (!eyeK) tag('sm',[p[0],p[1]-r+6],C.lab.smoke,a,{gap:12}); } }
  if (show > .02) {
    // everyone else: cars on the real road, phones where people are, planes
    const na = fade('net',S.net > .5)*show; if (na > .02) { if (!netPts) { const r = dice(11); netPts = {cars:Array.from({length:26},(_,i) => [i/26,(i%2?1:-1)*(.0007+.0004*(i%5)/5)]),phones:Array.from({length:110},() => { const b = D.bld[(r()*D.bld.length)|0]; return W.at(b[0]+(r()-.5)*.012,b[1]+(r()-.5)*.012,5); })}; }
      for (const p of netPts.phones) dot(P(p),1.8,T.civil,na*.8); for (const [f,v] of netPts.cars) dot(P(W.road.at((((f+v*now)%1)+1)%1),3),3,T.civil,na); for (let i=0;i<3;i++) { const f = (now*.02+i*.37)%1; dot(P([mix(8,-8,f),3.6+i*.5,-5+i*4.2]),3,T.civil,na*Math.sin(Math.PI*f)); } }
    // lines of sight
    const who = {rider:['car','moto'],center:['car','moto','drone','phone'],stay:['moto','phone','plane','hiker','lick'],free:D.eyes.map(e => e.k)}[id]||[], fp = P(ig), sp = P(smoke);
    for (const e of [...D.eyes,{...D.lick,k:'lick',err:1}]) { const seenYet = id === 'center' ? S.q > .04+.05*who.indexOf(e.k) : m >= e.m-.2, a = fade('w'+e.k,who.includes(e.k) && seenYet && !(id === 'free' && m > 14))*show; if (a < .02) continue;
      const s = seat(e.k), p = P(s), dx = ig[0]-s[0], dz = ig[2]-s[2], er = Math.tan(e.err*Math.PI/180), q = x => P([ig[0]-dz*er*x+dx*.05,ig[1]+.02,ig[2]+dx*er*x+dz*.05]), e1 = q(1), e2 = q(-1), col = e.k === 'lick' ? T.ink : T.civil; if (!p) continue;
      if (e1 && e2 && id !== 'stay') { g2.globalAlpha = a*.24; g2.fillStyle = T.civil; g2.beginPath(); g2.moveTo(p[0],p[1]); g2.lineTo(mix(p[0],e1[0],a),mix(p[1],e1[1],a)); g2.lineTo(mix(p[0],e2[0],a),mix(p[1],e2[1],a)); g2.fill(); g2.globalAlpha = 1; }
      const end = id === 'stay' ? sp : fp; if (end) track(p,[mix(p[0],end[0],a),mix(p[1],end[1],a)],col,2,a*.9); dot(p,6,col,a,T.ring); if (id !== 'alarm') tag('w'+e.k,p,C.names[e.k],a); }
    // what each of them sends flies to the place named beside the hour
    const da = fade('fly',on('center'))*show*(1-sm(.62,.78,S.q)); if (da > .02) { const c = $('clock').getBoundingClientRect(), tx = c.right-14, ty = c.bottom-10; [...who.map(k => P(seat(k))),...WRONG.map(w => P(W.at(...w,4)))].forEach((p,i) => { if (!p) return; for (let j=0;j<4;j++) { const f = (now*.22+i*.137+j/4)%1, a = da*sm(.04+i*.03,.12+i*.03,S.q+.02)*Math.sin(Math.PI*f), e = f*f*(3-2*f), mx = mix(p[0],tx,.5), my = Math.min(p[1],ty)-18-i*5, x = (1-e)*(1-e)*p[0]+2*e*(1-e)*mx+e*e*tx, y = (1-e)*(1-e)*p[1]+2*e*(1-e)*my+e*e*ty; dot([x,y],2.6,T.civil,a); } }); }
    // what looked like smoke and was not
    const fa = fade('no',on('center'))*show; if (fa > .02) WRONG.forEach((w,i) => { const c = sm(.26+i*.07,.32+i*.07,S.q), a = fa*sm(.02+i*.02,.08+i*.02,S.q)*(1-sm(.36+i*.07,.44+i*.07,S.q)), p = P(W.at(...w,4)); dot(p,6,T.civil,a*(1-c*.5),T.ring); tag('no'+i,p,C.lab.no[i],a,{cut:c}); });
    // the fire, while it is too small to see
    const f0 = fade('f0',on('start','alone','all','rider','center') || id === 'free' && m < 9)*show; dot(fp,6,T.fire,f0,T.ring); if (on('start','alone','center')) { tag('fire',fp,C.lab.fire,f0,{side:'b'}); } if (on('start','rider','center')) pulse(fp,8,T.fire,f0,now);
    const la = fade('lk',on('alone'))*show, lp = P(seat('lick')); dot(lp,6,T.ink,la,T.ring); tag('lk',lp,C.names.lick,la);
    // who goes
    const ra = fade('rt',on('team'))*show; if (ra > .02) D.st.forEach((s,i) => { const go = mem['r'+i]||0, p = P(W.at(s.lon,s.lat,40)); dot(p,go > .05 ? 7 : 5,go > .05 ? T.fire : T.surface,ra,go > .05 ? T.ring : T.ink2); tag('st'+i,p,i <= dose ? s.k+', '+hm(s.m) : s.k,ra*(i <= dose ? 1 : .8),{short:s.k.replace('San José ',''),side:['b','t','r','t','b'][i]}); });
    const fb = fade('fb',on('team','gust'))*show; dot(fp,7,T.fire,fb,T.ring); pulse(fp,8,T.fire,fb,now); tag('fire2',fp,C.lab.fire,fb);
    const ea = fade('en',on('roll','way','gust','stay','order','turn') || id === 'free' && m > D.dec+1)*show; if (ea > .02) { const p = P(engL.at(ride(m)),4); if (on('roll')) { const s = P(W.at(D.st[0].lon,D.st[0].lat,6)); dot(s,5,T.ink,ea,T.ring); tag('st0b',s,D.st[0].k,ea*sm(8.5,10,m),{side:'b'}); } dot(p,8,T.fire,ea,T.ring); tag('en',p,C.lab.engine,ea,{side:on('turn','way') ? 'r' : 't'}); }
    const ha = fade('he',(on('roll','way') || id === 'free') && m > D.dec+5)*show; if (ha > .02) { const f = cl((m-D.dec-5)/(D.heli-D.dec-5)), a = W.at(...D.alma,700), b = [ig[0]+.45*Math.cos(now*.35),ig[1]+.42,ig[2]+.45*Math.sin(now*.35)], p = P(mix3([a[0],1.9,a[2]],b,sm(0,1,f))); dot(p,7,T.fire,ha,T.ring); tag('he',p,C.lab.heli,ha); }
    // the people on the hill
    const pa = fade('hm',on('plans','order','turn'))*show; if (pa > .02) { const red = on('plans') ? mem.plan||0 : on('order') ? 1 : 0; D.homes.forEach((h,i) => { const p = P(W.at(h[0],h[1],6)), lost = on('turn') && m > h[2]; dot(p,lost ? 5 : 6,lost ? '#1B1A1A' : red > .5 ? T.fire : T.surface,pa,lost ? T.fire : red > .5 ? T.ring : T.ink); if (red > .5 && !(i%2)) pulse(p,7,T.fire,pa*.8,now+i*.37); }); const h0 = D.homes[on('turn') ? 7 : 2]; tag('hm',P(W.at(h0[0],h0[1],6)),on('turn') ? C.lab.home : C.lab.homes,pa,{side:'t'}); if (on('plans')) { const o = P(W.at(-121.6405,37.3422,20)); dot(o,7,red > .5 ? T.fire : T.surface,pa,red > .5 ? T.ring : T.ink); tag('ob',o,C.lab.obs,pa); } }
    // and leaving, west
    const ga = fade('ev',on('order','turn'))*show; if (ga > .02) { if (!homeF) homeF = D.homes.map(h => { let b = 0, d = 9; for (let f=.5;f<.85;f+=.001) { const r = W.road.at(f), e = Math.hypot(r[0]-W.X(h[0]),r[2]-W.Z(h[1])); if (e < d) { d = e; b = f; } } return b; }); homeF.forEach((f,i) => { const go = (m-30.4-i*.55)*.667/29.3; if (go > 0) dot(P(W.road.at(f-go),4),4,T.civil,ga*sm(0,.004,go),T.ring); }); }
    // the walk nobody takes
    const ca = fade('cr',S.walk > .5)*show; if (ca > .02) { const w = D.walk, late = m > w.meet, p = P(W.at(...(on('turn') ? w.at : w.path[w.path.length-1]),3)); dot(p,7,T.surface,ca,on('turn') && late ? T.fire : T.ink); tag('cr',p,on('turn') ? C.lab.crew : C.lab.way,ca,{side:on('turn') ? 'r' : 'b'}); }
    // the gust, 10 metres a second from the sensor to the fire
    const wa = fade('gu',S.gust > .5 || id === 'free' && m > SM && m < 38)*show; if (wa > .02) { const s = W.at(D.sens[0],D.sens[1]), g = cl((m-SM)/(D.shift-SM),0,1.25), sp2 = P(s,10), dx = ig[0]-s[0], dz = ig[2]-s[2], nx = -dz/Math.hypot(dx,dz), nz = dx/Math.hypot(dx,dz); dot(sp2,7,T.civil,wa,T.ring); tag('gu',sp2,C.lab.wind,wa); g2.lineCap = g2.lineJoin = 'round'; if (!gusts.length) { const r = dice(5); gusts = Array.from({length:90},() => [r()*2-1,r(),.7+.6*r()]); }
      const len = Math.hypot(dx,dz), run = g+.06, up = .62, spot2 = (f,j) => { const x = s[0]+dx*f+nx*j, z = s[2]+dz*f+nz*j; return P([x,W.ground(x,z)+.05,z]); }, stroke = (pts,al) => { const q = pts.filter(Boolean); if (q.length < 2) return; for (const [c,w,o] of [['#1B2026',4.5,.28],['#FFFFFF',2.2,.95]]) { g2.globalAlpha = al*o; g2.strokeStyle = c; g2.lineWidth = w; g2.beginPath(); q.forEach((p,i) => g2[i?'lineTo':'moveTo'](p[0],p[1])); g2.stroke(); } };
      for (const [j,f0,v] of gusts) { const u = ((now*.13*v+f0)%1)*(run+up)-up, w = .6/len; stroke([0,1,2,3,4,5].map(i => spot2(u-w*(1-i/5),j*2.1)),wa*sm(-up,-up+.2,u)*(1-sm(run-.1,run,u))*.9); }
      for (let j=-2;j<=2;j++) { const a = spot2(run-.05,j*.55), b = spot2(run,j*.55); if (!a || !b) continue; const an = Math.atan2(b[1]-a[1],b[0]-a[0]); stroke([[b[0]-11*Math.cos(an-.55),b[1]-11*Math.sin(an-.55)],b,[b[0]-11*Math.cos(an+.55),b[1]-11*Math.sin(an+.55)]],wa); }
      if (on('gust')) { g2.setLineDash([2,8]); stroke(Array.from({length:14},(_,i) => spot2(mix(run+.05,.96,i/13),0)),wa); g2.setLineDash([]); tag('soon',spot2(mix(run,1,.5),0),C.lab.soon,wa,{gap:-12}); } g2.globalAlpha = 1; }
    // the hour each outline stands for
    for (const [k,id2,ms] of [['alarm','alarm',[D.arr,D.dec+60]],['wind','plans',[60,120]],['turn','plans',[60,120]],['cmp','cmp',[D.arr,D.late]]]) { const a = fade('tip'+k,on(id2) && (id2 !== 'plans' || (k === 'turn') === (plan === 1)))*show; if (a > .02) D.tips[k].forEach((q,i) => tag('tip'+k+i,P(W.at(...q,3)),hm(ms[i]),a,{gap:4,side:k === 'turn' || k === 'cmp' && i ? 'b' : i ? 'r' : 't'})); }
  }
  const gr = S.grid*clear; if (gr > .5) VIEWS.forEach((k,i) => { const b = paneBox(i,S.frame), w = (g2.font = '600 13px -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif',Math.ceil(g2.measureText(C.names[k]).width))+16, a = sm(.5,1,gr); g2.globalAlpha = a; g2.fillStyle = T.surface; g2.beginPath(); g2.roundRect(b[0]+8,b[1]+b[3]-32,w,24,8); g2.fill(); g2.fillStyle = T.ink; g2.textBaseline = 'middle'; g2.fillText(C.names[k],b[0]+16,b[1]+b[3]-19.5); g2.globalAlpha = 1; });
  setTags(floor);
}

// ---------------------------------------------------------------- every frame
let ys = 0, t0 = performance.now(), tl = t0, eyeK = null, eyeT = 0, leaving = false, free = false, orb = {az:.1,el:.8,z:1}, freeM = 12, slow = 0, lastTop = '', lastClock = null, lastVeil = -1, keys = false, moved = 0, lastY = -1, skip = false, S;
function frame(ts) {
  requestAnimationFrame(frame); if (!off.length) return; if (ts-moved > 1500 && (skip = !skip)) return; const dt = Math.min(80,ts-tl); tl = ts; const now = calm ? 4 : (ts-t0)/1000, y = story.scrollTop, kf = ms => calm ? 1 : 1-Math.exp(-dt/ms); k60 = kf(150);
  ys += (y-ys)*kf(85); if (Math.abs(y-ys) < .3) ys = y; off.forEach((o,i) => { tops[i] += (o.open-tops[i])*kf(120); });
  if (y !== lastY || eyeK || free || tops.some((v,i) => Math.abs(v-off[i].open) > 1)) { moved = ts; lastY = y; }
  S = read(ys); drive(S); const tw = fade('plan',plan === 1); if (S.A.id === 'plans' && S.t < .5 || S.id === 'plans') S.iq = tw; const top = Math.round(S.top)+'px'; if (top !== lastTop) { $('veil').style.setProperty('--t',top); $('cap').style.opacity = wide ? 0 : 1-sm(24,120,S.top); lastTop = top; }
  { const ia = scn.indexOf(S.A); secs.forEach((e,i) => { const v = i === ia ? 1-sm(.02,.30,S.u) : i === ia+1 ? sm(.45,.90,S.u) : 1, r = Math.round(v*50)/50; if (dim[i] !== r) { e.style.opacity = r; dim[i] = r; } }); } const gv = body.classList.contains('away') ? 0 : +(1-S.grid).toFixed(2); if (gv !== lastVeil) { $('veil').style.opacity = gv; lastVeil = gv; }
  eyeT += ((eyeK && !leaving?1:0)-eyeT)*kf(260); if (leaving && eyeT < .015) { eyeK = null; leaving = false; eyeT = 0; }
  if (free) S = {...S,...ZERO,id:'free',m:freeM,t:0,q:0,top:vh-150,frame:vh-150};
  S.mm = eyeK ? mix(S.m,Math.max(eyeK === 'lick' ? 6 : eyeOf(eyeK).m+2.5,S.m),sm(0,1,eyeT)) : S.m;
  const where = C.sect[S.i].at, ck = free || eyeK ? hm(S.mm) : where ? hm(S.m)+'|'+where : ''; if (ck !== lastClock) { const c = $('clock'); if (ck) { const [a,b] = ck.split('|'); c.firstElementChild.textContent = a; c.lastElementChild.textContent = b||''; c.lastElementChild.hidden = !b; } c.classList.toggle('on',!!ck); $('name').classList.toggle('on',!ck); lastClock = ck; }
  if (!W || S.top < 2 && !eyeK && !free) return;
  let c = free ? orbit({c:W.at(-121.6070,37.3540),r:1.35*orb.z,az:orb.az,el:orb.el},vh-120) : view(S), [ox,oy] = free ? [0,.08] : shift(S.frame); const e = sm(0,1,eyeT); if (eyeK) { c = blend(c,through(eyeK),eyeT); ox = mix(ox,0,e); oy = mix(oy,0,e); }
  const inEye = !free && (S.A.eye || S.B.eye && S.t > .5) || e > .5; if (!inEye) c.eye[1] = Math.max(c.eye[1],W.ground(c.eye[0],c.eye[2])+.05);
  K = W.camera({...c,asp:vw/vh,ox,oy}); const lines = [], red = T.red;
  D.st.forEach((s,i) => { const g = mem['r'+i] = calm ? +(S.routes > .5 && i <= dose) : (mem['r'+i]||0)+(((S.routes > .5 && i <= dose)?1:0)-(mem['r'+i]||0))*kf(260); if (g > .01) lines.push({L:routeL[i],c:red,w:3.4,a:Math.min(1,g*3)*S.routes,r:[-1,routeL[i].len*g]}); });
  if (S.walk > .02) lines.push({L:walkL,c:T.dark?[.95,.96,.97]:[1,1,1],w:3,a:S.walk*.95,dash:[.022,.55,0]});
  const near1 = Math.max(e,free ? 0 : (S.A.eye ? 1-S.t : 0)+(S.B.eye ? S.t : 0));
  const st = {see:S.see,a:S.a,b:S.b,wa:S.wa*(1-e),wb:mix(S.wb,1,0),m:S.iso > .5 && S.id === 'cmp' ? 0 : S.mm,ink:S.ink*(1-e),iso:[S.i1,S.i2,S.iq,S.iso*(1-e)],fogk:inEye ? .035 : Math.min(.034,.30/(K.d+6)),haze:mix3(T.haze,T.eyeHaze,near1),sky:mix3(T.sky,T.eyeSky,near1),dark:T.dark,cssH:vh,lines,low:inEye,smoke:1,roadW:S.ink > .5 ? 2 : 2.4,ghost:S.ghost}; if (eyeK) st.see = Math.max(st.see,e);
  const gr = S.grid*(1-e); if (gr < .995) W.draw(K,st,now,gcv.width,gcv.height);
  if (gr > .01) { W.hang(0,0,vw,vh,vw,vh,{c:T.haze,a:gr < .995 ? sm(0,.8,gr) : 1}); const px = dpr*scale; VIEWS.forEach((k,i) => { const b = paneBox(i,S.frame), w = Math.round(b[2]*px), h = Math.round(Math.max(40,off[1].open-head-40)/2*px), ph = wide ? Math.round(b[3]*px) : h; if (!panes[i]) panes[i] = W.pane(w,ph); });
    const n = panes.some(p => !p.done) ? 4 : 1; for (let j=0;j<n;j++) { const i = turnOf = (turnOf+1)%4, p = panes[i]; p.paint(W.camera({...paneCam(VIEWS[i],now),asp:p.W/p.H}),{...ZERO,see:1,m:0,fogk:VIEWS[i] === 'plane' ? .03 : .035,haze:T.dayHaze,sky:T.daySky,dark:0,cssH:p.H/px,low:1,wood:1,deck:VIEWS[i] === 'car',roadW:2},now); p.done = 1; }
    panes.forEach((p,i) => { const b = paneBox(i,S.frame); W.hang(b[0],b[1],b[2],wide ? b[3] : p.H/px,vw,vh,{t:p.t,a:sm(.35,1,gr),rad:16}); }); }
  overlay(S,now);
  if (!window.__still) { slow = slow*.95+(ts-moved > 1500 ? dt/2 : dt)*.05; if (slow > 30 && scale > .55 && ts-t0 > 4000) { scale *= .85; slow = 16; size(); } }          // older phones: fewer pixels, same story
}
// scrolling also moves the two controls, until a finger does
function drive(S) {
  const here = S.id; if (held && held !== here) held = ''; if (held === here) return;
  if (here === 'center') { const n = S.q < .24 ? 1 : S.q < .6 ? 2 : 3; if (n !== stepN) { stepN = n; [...story.querySelector('.center .rows').children].forEach((e,i) => e.classList.toggle('off',i >= n)); } }
  if (here === 'team') pick('dose',Math.min(4,Math.floor(cl((S.q-.06)/.8)*4.99)),false); if (here === 'plans') pick('plan',S.q > .5 ? 1 : 0,false);
}
function pick(w,i,hand) {
  if (hand) held = w === 'dose' ? 'team' : 'plans'; if ((w === 'dose' ? dose : plan) === i) return; if (w === 'dose') dose = i; else plan = i;
  const s = story.querySelector(`[data-seg=${w}]`), p = story.querySelector(`[data-swap=${w}]`); if (!s) return; s.style.setProperty('--k',i); [...s.children].forEach((b,j) => b.setAttribute('aria-checked',j===i)); [...p.children].forEach((b,j) => b.classList.toggle('on',j===i));
}
function decide(i) { choice = choice === i ? -1 : i; const s = C.sect.find(x => x.id === 'alarm'), b = story.querySelectorAll('[data-choice]'); b.forEach((x,j) => { x.classList.toggle('gone',choice >= 0 && choice !== j); x.innerHTML = choice === j ? CHECK+[s.no,s.yes][j][1] : [s.no,s.yes][j][0]; }); [...story.querySelector('[data-swap=ask]').children].forEach((p,j) => p.classList.toggle('on',j === choice+1)); }
function look(k) { if (!W) return; eyeK = k; leaving = false; const t = C.eye(k,eyeOf(k)), e = $('eye'); e.querySelector('b').textContent = t[0]; e.querySelector('p span').textContent = t[1]; body.classList.add('away'); $('free').hidden = true; e.hidden = false; if (keys) e.querySelector('.x').focus({preventScroll:true}); }
function unlook() { leaving = true; $('eye').hidden = true; if (free) $('free').hidden = false; else { body.classList.remove('away'); story.focus({preventScroll:true}); } }
function roam(v) { if (v && !W) return; free = v; body.classList.toggle('away',v); $('free').hidden = !v; if (v) { orb = {az:.1,el:.8,z:1}; $('free').querySelector('input').value = freeM; } else story.focus({preventScroll:true}); }

// what really leaves the car: the smoke, cut out of its own picture
function crop() { const c = $('crop'); if (!c || !W) return; const p = W.pane(192,192), ig = W.IG, K2 = W.camera({eye:seat('car'),tar:[ig[0],ig[1]+W.top(1)*.62,ig[2]],fov:.052,asp:1,near:.02}); p.paint(K2,{...ZERO,see:1,m:1.05,fogk:.02,haze:T.dayHaze,sky:T.daySky,dark:0,low:1,wood:1,cssH:192},6.5); c.getContext('2d').putImageData(p.read(),0,0); p.free(); }

// ---------------------------------------------------------------- hands
addEventListener('keydown',() => { keys = true; },true); addEventListener('pointerdown',() => { keys = false; },true);
document.addEventListener('click',e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.go) go(+d.go); else if (d.eye) look(d.eye); else if (d.choice) decide(+d.choice); else if ('free' in d) roam(true); else if (b.parentNode.dataset.seg) pick(b.parentNode.dataset.seg,+d.i,true); else if (b.classList.contains('x')) b.parentNode.id === 'eye' ? unlook() : roam(false); });
addEventListener('keydown',e => { if (e.key === 'Escape') { if (eyeK) unlook(); else if (free) roam(false); } const r = e.target.closest && e.target.closest('.seg'); if (r && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const n = r.children.length, i = ((r.dataset.seg === 'dose' ? dose : plan)+(e.key === 'ArrowRight'?1:n-1))%n; pick(r.dataset.seg,i,true); r.children[i].focus(); } });
$('free').querySelector('input').oninput = e => { freeM = +e.target.value; };
const keep = f => { dim = []; const i = S ? S.A ? scn.indexOf(S.A) : 0 : 0, o = off[i], r = o ? (story.scrollTop-o.top)/o.h : 0; f(); measure(); story.scrollTop = ys = off[i].top+r*off[i].h; lastClock = null; lastTop = ''; };
$('lang').onclick = () => { L = L === 'pt' ? 'en' : 'pt'; try { localStorage.setItem('lookout-lang',L); } catch(e) { } C = COPY(L); keep(page); for (const k in mem) if (k[0] === '@') delete mem[k]; if (eyeK) { const t = C.eye(eyeK,eyeOf(eyeK)); $('eye').querySelector('b').textContent = t[0]; $('eye').querySelector('p span').textContent = t[1]; } };
addEventListener('resize',() => keep(size)); if (document.fonts) document.fonts.ready.then(measure);
const pts = new Map(); let pin = 0;
gcv.addEventListener('pointerdown',e => { if (!free || eyeK) return; pts.set(e.pointerId,[e.clientX,e.clientY]); gcv.setPointerCapture(e.pointerId); pin = 0; });
gcv.addEventListener('pointermove',e => { const a = pts.get(e.pointerId); if (!a) return; if (pts.size === 1) { orb.az -= (e.clientX-a[0])*.006; orb.el = cl(orb.el+(e.clientY-a[1])*.005,.15,1.45); } pts.set(e.pointerId,[e.clientX,e.clientY]); if (pts.size === 2) { const [p,q] = [...pts.values()], d = Math.hypot(p[0]-q[0],p[1]-q[1]); if (pin) orb.z = cl(orb.z*pin/d,.35,5); pin = d; } });
for (const n of ['pointerup','pointercancel']) gcv.addEventListener(n,e => { pts.delete(e.pointerId); pin = 0; });
gcv.addEventListener('wheel',e => { if (free) orb.z = cl(orb.z*Math.exp(e.deltaY*.001),.35,5); },{passive:true});

// leaving and coming back lands on the same scene
const save = () => { try { sessionStorage.setItem('lookout-at',JSON.stringify([S ? scn.indexOf(S.A) : 0,S ? (story.scrollTop-off[scn.indexOf(S.A)].top)/off[scn.indexOf(S.A)].h : 0])); } catch(e) { } };
addEventListener('pagehide',save); document.addEventListener('visibilitychange',() => { if (document.hidden) save(); });
gcv.addEventListener('webglcontextlost',e => { e.preventDefault(); save(); }); gcv.addEventListener('webglcontextrestored',() => location.reload());

// ---------------------------------------------------------------- start: the words first, the land as soon as it arrives
page(); size(); measure(); try { const [i,r] = JSON.parse(sessionStorage.getItem('lookout-at'))||[0,0]; if (off[i]) story.scrollTop = ys = off[i].top+r*off[i].h; } catch(e) { } requestAnimationFrame(frame); story.focus({preventScroll:true});
const g = document.createElement('script'); g.src = 'ground.js'; g.onload = async () => { const w = await World(gcv); if (!w) { const p = document.createElement('p'); p.className = 'gap small'; p.textContent = C.flat; secs[0].querySelector('p').after(p); measure(); window.__ready = -1; return; } engL = w.line(D.eng,2); routeL = D.st.map(s => w.line(s.r,4)); walkL = w.line(D.walk.path,3); W = w; W.size(); root.classList.add('ready'); crop(); window.__ready = 1; }; body.append(g);
window.__L = {go,look,unlook,roam,pick,decide,get S() { return S; },get off() { return off; },set scale(v) { scale = v; size(); },story};
})();
