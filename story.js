'use strict';
// The story: what each scene looks at, what the words say, and how scrolling turns into time.
(() => {
const $ = i => document.getElementById(i), story = $('story'), root = document.documentElement, body = document.body;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, FOV = .62, ids = i => C.sect[i].id;
let L = 'en'; try { L = localStorage.getItem('lookout-lang') || ((navigator.language||'').startsWith('pt') ? 'pt' : 'en'); } catch(e) { }
let C = COPY(L), stepN = 0, choice = -1, dose = 0, plan = 0, step = 0, mode = 0, crowd = 0, place = 0, kind = 0, fireN = 0, told = false, day = -1, held = '', W = null, V = null; const own = {car:true,phone:true,helmet:true}, at_ = id => C.sect.findIndex(s => s.id === id);

// ---------------------------------------------------------------- the page
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" style="display:inline-block;vertical-align:-6px;margin-right:8px"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const par = (s,c='') => `<p${c?` class="${c}"`:''}>${tie(s)}</p>`, list = (a,c='') => `<ul class="rows${c}">${a.map(r => `<li>${r.length > 2 ? `<i>${r[0]}</i>` : ''}<strong>${tie(r[r.length-2])}</strong><span>${tie(r[r.length-1])}</span></li>`).join('')}</ul>`;
const seg = (id,label,a,k) => `<div class="seg" role="radiogroup" aria-label="${label}" data-seg="${id}" style="--n:${a.length};--k:${k}">${a.map((x,i) => `<button type="button" role="radio" aria-checked="${i===k}" data-i="${i}">${x}</button>`).join('')}</div>`;
const swap = (id,a,k,c='',live=' aria-live="polite"') => `<div class="swap ${c}" data-swap="${id}"${live}>${a.map((x,i) => x.replace(/^<(\w+)( class="([^"]*)")?/,(_,t,__,c2) => `<${t} class="${c2||''}${i===k?' on':''}"`)).join('')}</div>`;
const tab = (id,label,a,k) => `<div class="chips" role="radiogroup" aria-label="${label}" data-seg="${id}">${a.map((x,i) => `<button type="button" role="radio" class="pill" aria-checked="${i===k}" data-i="${i}">${x}</button>`).join('')}</div>`;
const push = (x,go) => `<${go ? `button type="button" data-go="${go}"` : `div role="img" aria-label="${x.join('. ')}"`} class="push"><span>${x[0]}</span><strong class="t">${x[1]}</strong><span>${tie(x[2])}</span></${go ? 'button' : 'div'}>`;
const bars = a => { const mx = Math.max(...a.map(x => x[1])); return `<div class="bars">${a.map(x => `<div class="k${x[3]}"><span>${x[0]}</span><strong>${x[2]}</strong><i style="width:${(x[1]/mx*100).toFixed(1)}%"></i></div>`).join('')}</div>`; };
const choose = s => `<div class="choose">${[s.no,s.yes].map((x,i) => `<button type="button" class="pill${i?' pri':''}${choice >= 0 && choice !== i ? ' gone' : ''}" data-choice="${i}">${choice === i ? CHECK+x[1] : x[0]}</button>`).join('')}</div>`;
const inner = s => ({
  title:() => `<div class="acts"><button type="button" class="pill" data-go="net">${s.sum}</button><button type="button" class="pill pri" data-go="inside">${s.start}</button></div>`,
  car:() => `<div class="sent"><canvas id="crop" width="192" height="192" aria-hidden="true"></canvas><div><strong>${s.sent[0]}</strong>${s.sent[1].join('<br>')}</div></div>${par(s.after,'gap small')}`,
  same:() => tab('kind',s.label,s.kinds.map(x => x[1]),kind)+`<div class="sent msg">${swap('kind',s.kinds.map(x => `<canvas class="" data-crop="${x[0]}" width="192" height="192" aria-hidden="true"></canvas>`),kind,'','')}<dl>${s.field.map((f,i) => `<div><dt>${f}</dt>${swap('kind',s.kinds.map(x => `<dd class="">${x[2+i]}</dd>`),kind)}</div>`).join('')}</dl></div>${par(s.after,'gap small')}`,
  center:() => list(s.steps)+par(s.after,'gap'),
  alarm:() => swap('ask',[par(s.ask),par(s.no[2]),par(s.yes[2])],choice+1)+list(s.facts)+choose(s),
  team:() => seg('dose',s.dose,[1,2,3,4,5],dose)+swap('dose',s.out.map(x => par(x)),dose,'gap'),
  plans:() => seg('plan',s.h2,s.pick,plan)+swap('plan',s.plan.map(x => list(x)),plan)+par(s.after,'gap small'),
  stay:() => list(s.lces,' lead big'),
  order:() => push(s.push),
  cmp:() => race(s)+`<div class="table" role="table"><div role="row"><span></span><b role="columnheader">${s.now}</b><b role="columnheader">${s.with}</b></div>${s.table.map(r => `<div role="row"><span role="rowheader">${r[0]}</span><span role="cell">${r[1]}</span><strong role="cell">${r[2]}</strong></div>`).join('')}</div>`,
  note:() => push(s.push,'me'),
  me:() => app(s),
  net:() => seg('step',s.label,s.steps,step)+swap('step',s.out.map(x => par(x)),step,'gap'),
  year:() => `<div class="tally"><div><strong data-sum>0</strong><span>${s.k[0]}</span></div><div><strong data-alarms>0</strong><span>${s.k[1]}</span></div></div><div class="skyline" role="slider" tabindex="0" aria-label="${s.label}" aria-valuemin="1" aria-valuemax="${D.w.year.fires.length}"><canvas aria-hidden="true"></canvas></div><p class="one"><strong></strong><span></span><span></span></p>`,
  state:() => seg('crowd',s.label,s.bars.map(x => `<b>0</b><span>${x[0]}</span>`),crowd).replace('class="seg"','class="seg kpis"')+swap('crowd',s.bars.map(x => par(x[2])),crowd,'gap'),
  planet:() => swap('earth',[...s.out,...s.place.slice(1).map(x => x[2])].map(x => par(x)),told && place ? 3+place : mode)+seg('mode',s.label,s.mode,mode)+tab('place',s.where,s.place.map(x => x[1]),place),
  end:() => `<div class="acts"><button type="button" class="pill" data-go="title">${s.again}</button><button type="button" class="pill pri" data-free>${s.play}</button></div><h3>${s.chain[0]}</h3>${list(s.chain[1],' lead').replace('<ul','<ul style="--lead:56px"')}`+s.lists.map(([t,a]) => `<h3>${t}</h3><ul class="notes">${a.map(x => `<li><strong>${tie(x[0])}</strong>${tie(x[1])}</li>`).join('')}</ul>`).join('')+`<p class="src">${s.src}</p>`
}[s.id]||(() => ''))();
// one fire, growing; two engines that reach it. The line is the fire's size, from facts.js
const SPAN = 56;
function race(s) {
  const top = D.ac[SPAN]*1.04, x = m => (m/SPAN*100).toFixed(2), y = a => (100-a/top*100).toFixed(2), home = Math.min(...D.homes.map(h => h[2])), line = Array.from({length:SPAN+1},(_,m) => `${m ? 'L' : 'M'}${x(m)} ${y(D.ac[m])}`).join(''), at = (m,c,t) => `<i class="${c}" style="left:${x(m)}%;top:${y(along(D.ac,m))}%"></i><span class="${c}" style="left:${x(m)}%;top:${y(along(D.ac,m))}%">${t}</span>`;
  return `<div class="race" aria-hidden="true"><div><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${line}"/></svg><svg class="done" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${line}"/></svg>${at(D.arr,'with',s.with)}${at(D.late,'now',s.now)}<em style="left:${x(home)}%">${s.home}</em></div></div>`;
}
// ---------------------------------------------------------------- what the driver sees: one screen of an app, laid over the land like a sheet, with a window onto the land he watched
function app(s) {
  const k = s.kpi.map(x => `<div class="card kpi"><span>${x[0]}</span><strong>${x[1]}</strong><span>${x[2]}</span></div>`).join('');
  return `<div class="sheet"><p>Lookout</p><h2>${tie(s.h2)}</h2><p class="small">${tie(s.sub)}</p><div class="card hero"><span>${s.hero[0]}</span><strong>${s.hero[1]}</strong>${bars(s.hero[2])}<p class="small">${tie(s.hero[3])}</p></div><div class="two">${k}</div>
<h3>${s.did}</h3><div class="card log"><div class="sent"><canvas id="crop2" width="192" height="192" aria-hidden="true"></canvas><div><strong>${s.crop[0]}</strong>${tie(s.crop[1])}</div></div>${list(s.log,' lead').replace('<ul','<ul style="--lead:56px"')}</div>
<h3>${s.cams}</h3><div class="card"><ul class="rows own">${s.own.map(x => `<li><strong id="own-${x[0]}">${x[1]}</strong><span>${tie(x[2])}</span><button type="button" role="switch" class="switch" aria-checked="${own[x[0]]}" aria-labelledby="own-${x[0]}" data-own="${x[0]}"></button></li>`).join('')}</ul></div><p class="small gap">${tie(s.keep)}</p>
<h3>${s.land}</h3><div class="card land"><span data-when></span><div class="two"><div><strong data-km></strong><span>${s.seen}</span></div><div><strong data-only></strong><span>${s.only}</span></div></div><div class="week" role="radiogroup" aria-label="${s.land}">${s.ini.map((x,i) => `<button type="button" role="radio" data-day="${i}" aria-label="${s.days[i]}"><i><b></b></i><span>${x}</span></button>`).join('')}</div></div><p class="small gap"><span data-fires></span><br>${tie(s.demo)}</p></div><div class="hole" id="hole"></div>`;
}
const OWN = [[7,'phone',0],[8,'helmet',3]], combo = () => ['car','phone','helmet'].filter(k => own[k]).map(k => k[0]).join(''), shown = i => { const o = OWN.find(x => x[0] === i); return o ? own[o[1]] && (day < 0 || day === o[2]) : own.car && (day < 0 || day === i); };      // layers 0 to 6 are the car, day by day; then a walk on Sunday and a ride on Wednesday
function mine() {
  const e = story.querySelector('.me'), s = C.sect[at_('me')]; if (!e) return; const Y = D.w.you.you[combo()]||{days:Array(7).fill([0,0]),week:[0,0]}, v = day < 0 ? Y.week : Y.days[day], mx = Math.max(...D.w.you.you.cph.days.map(x => x[0])), q = n => e.querySelector(n); let m = 0; for (let i=0;i<9;i++) if (shown(i)) m |= 1<<i;
  q('[data-when]').textContent = day < 0 ? s.week : s.days[day]; q('[data-km]').textContent = s.km2(v[0]); q('[data-only]').textContent = s.km2(v[1]);
  [...q('.week').children].forEach((b,i) => { b.setAttribute('aria-checked',day === i); b.classList.toggle('dim',day >= 0 && day !== i); b.firstElementChild.style.setProperty('--h',Y.days[i][0]/mx); b.firstElementChild.style.setProperty('--o',Y.days[i][0] ? Y.days[i][1]/Y.days[i][0] : 0); });
  const n = V ? D.region.pts.filter(p => p[2]&m).length : -1; q('[data-fires]').innerHTML = m ? n < 0 ? '' : tie(s.fires(n)) : s.none; for (const b of e.querySelectorAll('[data-own]')) b.setAttribute('aria-checked',own[b.dataset.own]);
}
function page() {
  root.lang = L === 'pt' ? 'pt-PT' : 'en'; $('lang').textContent = C.lang; $('lang').setAttribute('aria-label',C.langA); for (const b of document.querySelectorAll('.x')) b.setAttribute('aria-label',C.close); $('free').querySelector('input').setAttribute('aria-label',C.time);
  story.innerHTML = C.sect.map(s => { const p = (s.p||[]).map(x => par(x)).join(''), x = inner(s), h = s.id === 'me' ? '' : s.h1 ? `<h1>${tie(s.h1)}</h1>` : `<h2>${tie(s.h2)}</h2>`, eye = s.eye ? `<div class="acts"><button type="button" class="pill" data-eye="${s.eye}">${s.eyeT}</button></div>` : '';
    return `<section class="sc ${s.id}${s.tall?' tall':''}"${s.tall?'':` style="height:${LONG[s.id]||160}svh"`}><div class="in">${h}${s.id === 'order' || s.id === 'note' ? x+p.replace('<p','<p class="gap"') : p+x}${eye}</div></section>`; }).join('');
  $('here').setAttribute('aria-label',C.menu); $('hand').setAttribute('aria-label',C.globe); $('nav').firstElementChild.innerHTML = C.nav.map(([k,t]) => `<li><button type="button" data-go="${k}">${t}</button></li>`).join('');
  $('free').firstElementChild.innerHTML = ['lick',...D.eyes.map(e => e.k)].map(k => `<button type="button" class="pill" data-eye="${k}">${C.names[k]}</button>`).join('');
  stepN = 0; lastBars = ''; lastFire = -1; crop(); mine(); tell();
}
let lastBars = '', lastPlay = -1, lastApp = false, lastFire = -1, heldY = 0, hereW = 150;
const LONG = {title:140,inside:200,all:180,car:200,same:320,center:240,alarm:200,team:300,plans:260,roll:260,gust:190,turn:300,cmp:320,note:150,net:420,year:440,state:280,planet:380};

// ---------------------------------------------------------------- the scenes: where we look (c, r: what must fit, in km), when (m, minutes), and what shows
const A1 = D.arr, SM = D.sensM;
const SCENE = {
  title:{c:[-121.6418,37.3420],r:.64,az:-1.3,el:.22,turn:.1,ghost:.08},
  inside:{c:[-121.640,37.346],r:5.2,az:-.75,el:.26,grid:1},
  start:{c:[-121.6065,37.3565],r:1.25,az:.35,el:.5,m:[0,.8],see:0,a:2},
  alone:{c:[-121.626,37.352],r:4.6,az:.5,el:.55,m:[.8,.8],see:0,wa:1,a:q => mix(2,60,sm(0,.6,q)),b:2},
  all:{c:[-121.640,37.352],r:6.2,az:.35,el:.6,m:[.8,.8],see:0,wb:1,b:q => mix(2,60,sm(0,.6,q)),net:1},
  car:{eye:'car',c:[-121.6065,37.3565],r:1,az:0,el:.4,m:[.9,1]},
  rider:{c:[-121.5965,37.3556],r:1.35,az:-.28,el:.62,m:[1.5,1.7]},
  same:{c:[-121.648,37.3435],r:6.2,az:0,el:.86,m:[3.4,3.5],turn:.05},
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
  cmp:{c:[-121.6385,37.3385],r:4.0,az:.25,el:.74,m:[0,SPAN],turn:0},
  note:{c:[-121.690,37.325],r:23,az:-.1,el:.92,you:1,see:0,turn:.1},
  me:{c:[-121.690,37.335],r:21,az:0,el:.98,you:1,see:0,turn:0},
  net:{under:.7,c:[-121.705,37.360],wc:[-121.790,37.360],r:32,az:0,el:.98,wide:1,see:0,turn:0},
  year:{under:.25,c:[-121.705,37.329],wc:[-121.790,37.355],r:31,az:0,el:.98,wide:1,full:1,see:0,turn:0},
  state:{under:1,c:[-119.35,37.22],r:520,az:0,el:1.22,wide:1,see:0,mins:q => mix(.5,5,sm(0,.3,q)),embers:1,turn:0},
  planet:{key:30,under:.45,earth:1,c:[0,0],r:GLOBAL,az:0,el:1.5,wide:1,see:0,globe:1,turn:0},
  end:{c:[-121.6415,37.3420],r:.95,az:1.42,el:.25,net:1,ghost:.08}
};
const ZERO = {full:0,ghost:.38,see:1,a:60,b:60,wa:0,wb:0,ink:0,grid:0,net:0,i1:60,i2:60,iq:0,iso:0,routes:0,walk:0,gust:0,wide:0,you:0,mins:5,embers:0,globe:0}, KEYS = Object.keys(ZERO);
const scn = C.sect.map(s => ({m:[0,0],turn:.12,...ZERO,...SCENE[s.id],id:s.id})), val = (s,k,q) => typeof s[k] === 'function' ? s[k](q) : s[k];

// ---------------------------------------------------------------- sizes
let secs = [], dim = [], col = 0, vw = 1, vh = 1, head = 88, wide = false, off = [], tops = [], dpr = 1, scale = 1, hole = null;
const gcv = $('gl'), ocv = $('ov'), g2 = ocv.getContext('2d');
function size() { vw = innerWidth; vh = innerHeight; wide = vw >= 900 || vw >= 600 && vh <= 560; dpr = Math.min(2,devicePixelRatio||1); gcv.width = Math.round(vw*dpr*scale); gcv.height = Math.round(vh*dpr*scale); ocv.width = vw*dpr; ocv.height = vh*dpr; if (W) W.size(); dropPanes(); }
function measure() { off = [...story.children].map((e,i) => ({top:e.offsetTop,h:e.offsetHeight,text:e.firstElementChild.firstElementChild.offsetTop,me:ids(i) === 'me'})); const ho = $('hole'); hole = ho && ho.offsetHeight ? {y:ho.offsetTop,h:ho.offsetHeight-16,w:ho.offsetWidth-32,x:ho.getBoundingClientRect().left+ho.offsetWidth/2} : null; secs = [...story.children].map(e => e.firstElementChild); col = wide ? secs[0].offsetWidth : 0; off.forEach((o,i) => { o.open = wide ? vh : o.me ? vh+96 : o.text-8; if (tops[i] == null) tops[i] = o.open; }); }
const go = id => { const i = at_(id), far = Math.abs(off[i].top-story.scrollTop) > vh*6; story.scrollTo({top:!i ? 0 : off[i].me ? off[i].top+off[i].text-(wide ? 120 : vh*.2) : off[i].top+vh*.12,behavior:calm || far ? 'auto' : 'smooth'}); };
// the part of the screen the words leave to the land; in the driver's app, the land above the sheet and then the window in it
const open = (top,under=0) => { top -= under*40; return wide ? {x:(col+vw)/2,y:vh/2,w:(vw-col)*.979,h:.8*vh} : {x:vw/2,y:(mix(head*.55,head,under)+top)/2,w:vw,h:Math.max(.12*vh,top-mix(head*.5,head,under))}; };
function openAt(i,y,top) { const o = off[i]; if (!o.me || wide) return open(top-(wide ? 0 : scn[i].key||0),scn[i].under); const t = o.top+o.text-y; if (t > head || !hole) return open(Math.max(head+60,Math.min(t-16,vh*.8))); return {x:hole.x,y:o.top+hole.y+hole.h/2-y,w:hole.w,h:hole.h}; }

// ---------------------------------------------------------------- scroll to state
function read(y) {
  const n = scn.length; let i = 0; while (i < n-1 && y >= off[i].top+off[i].h) i++;
  const o = off[i], last = i === n-1, p = (y-o.top)/o.h, dw = last ? 1 : Math.max(.05,(o.h-vh)/o.h), q = cl(last ? (y-o.top)/vh : p/dw), t = last ? 0 : sm(dw,dw+(1-dw)*.94,p), A = scn[i], B = scn[Math.min(n-1,i+1)], S = {A,B,t,q,u:last ? 0 : cl((p-dw)/(1-dw)),i:t < .5 ? i : i+1};
  for (const k of KEYS) S[k] = mix(val(A,k,q),val(B,k,0),t); const Ra = openAt(i,y,last ? Math.max(0,tops[i]-(y-o.top)) : tops[i]), Rb = openAt(Math.min(n-1,i+1),y,tops[Math.min(n-1,i+1)]); S.R = {}; for (const k in Ra) S.R[k] = mix(Ra[k],Rb[k],t);
  S.cover = (o.me || last && wide) && o.top+o.text-y < (wide ? 96 : head-8) && (last || o.top+o.h-y > head); S.blind = o.me && !wide && o.top+o.text-y < 0 && !(hole && o.top+hole.y-y < vh);
  S.m = mix(mix(A.m[0],A.m[1],q),B.m[0],t); S.id = ids(S.i); S.q = t < .5 ? q : 0; S.qa = q; S.frame = last ? Math.max(0,tops[i]-(y-o.top)) : mix(tops[i],tops[i+1],t);
  S.top = last || wide ? S.frame : mix(tops[i],Math.min(vh+96,tops[i+1]+(1-S.u)*vh),sm(.06,.5,S.u)); return S;          // between words the land opens; the next ones bring their own paper up
}

// ---------------------------------------------------------------- camera
const LENS = {lick:20,car:34,moto:26,drone:30,phone:24,plane:9,hiker:18};
const seat = k => { const e = eyeOf(k), x = W.X(e.lon), z = W.Z(e.lat); return [x,Math.max(e.z/1000*EX,W.ground(x,z)+.0016),z]; };
const shift = R => [2*R.x/vw-1,1-2*R.y/vh];
function orbit(o,R) {                                      // step back until r fits in the part of the screen the words leave free
  const T = Math.tan(FOV/2), asp = vw/vh, d = Math.max(o.r/(T*asp*R.w/vw*.94),o.r*Math.sin(o.el)*1.05/(T*R.h/vh)), c = o.c, eye = [c[0]+d*Math.cos(o.el)*Math.sin(o.az),c[1]+d*Math.sin(o.el),c[2]+d*Math.cos(o.el)*Math.cos(o.az)];
  eye[1] = Math.max(eye[1],W.ground(eye[0],eye[2])+.12); return {eye,tar:c,fov:FOV,near:Math.max(.03,d*.004)};
}
const through = (k,tar) => ({eye:seat(k),tar:tar||[W.IG[0],W.IG[1]+.03,W.IG[2]],fov:LENS[k]*Math.PI/180*(vw < vh ? 1.25 : .8),near:.004});
const blend = (a,b,t) => { const e = sm(0,1,t), d = Math.hypot(...sub(a.eye,b.eye)), eye = mix3(a.eye,b.eye,e); eye[1] += Math.sin(Math.PI*e)*Math.min(.5,d*.12); return {eye,tar:mix3(a.tar,b.tar,sm(0,.9,t)),fov:Math.exp(mix(Math.log(a.fov),Math.log(b.fov),e)),near:e < .02 ? a.near : e > .98 ? b.near : Math.min(a.near,b.near)*1.5}; };
const spot = (s,q) => { if (!s.earth) return {c:W.at(...(wide && s.wc || s.c)),r:s.r,r0:s.r,az:s.az+(q-.5)*s.turn+yaw,el:s.el}; const r = Math.exp(mix(Math.log(E.r),Math.log(GLOBAL),E.out)); return {c:[0,-RE*(r/GLOBAL)**2,0],r,r0:s.r,az:s.az,el:s.el}; };
function view(S) {
  const {A,B,t} = S; E.out = A.earth ? sm(0,.25,t) : B.earth ? 1-sm(.7,1,t) : 1; const a = spot(A,S.qa), b = spot(B,0);
  if (!A.eye && !B.eye || !t && !A.eye) { const far = Math.hypot(a.c[0]-b.c[0],a.c[2]-b.c[2])/(a.r+b.r), r = Math.exp(mix(Math.log(a.r),Math.log(b.r),t)), big = Math.max(a.r/b.r,b.r/a.r) > 4; S.rad = Math.exp(mix(Math.log(a.r0),Math.log(b.r0),t)); const u = big ? (r-a.r)/(b.r-a.r) : t; return orbit({c:mix3(a.c,b.c,u),r:big ? r : r*(1+Math.sin(Math.PI*t)*Math.min(.9,far*.35)),az:mix(a.az,b.az,t),el:mix(a.el,b.el,t)},S.R); }      // from a hillside to the planet: size changes by steps of ten, place follows size
  const ca = A.eye ? through(A.eye) : orbit(a,S.R), cb = B.eye ? through(B.eye) : orbit(b,S.R); return t ? blend(ca,cb,t) : ca;
}

// ---------------------------------------------------------------- nine cameras, nothing to see: small windows in the first scene, from orbit down to the ground
const VIEWS = ['sat','plane','heli','drone','phone','hiker','car','helmet','trail'], ROWS = 3, COLS = 3; let panes = [], turnOf = 0;
const dropPanes = () => { panes.forEach(p => p.free()); panes = []; };
function paneBox(i,top) { const g = 16, low = vh <= 560, x0 = wide ? col+(low ? 16 : 32) : 16, x1 = vw-(wide && !low ? 96 : 16), y0 = wide ? (low ? 72 : vh*.14) : head, y1 = wide ? vh*(low ? .94 : .86) : Math.max(head+80,top-24), w = (x1-x0-g*(COLS-1))/COLS, h = (y1-y0-g*(ROWS-1))/ROWS; return [x0+(i%COLS)*(w+g),y0+((i/COLS)|0)*(h+g),w,h]; }
function paneCam(k,now) {                                  // each from a real place, each doing what it was doing anyway
  const aim = (e,br,pitch,o) => { const a = br*Math.PI/180; return {eye:e,tar:[e[0]+Math.sin(a)*3,e[1]+Math.tan(pitch*Math.PI/180)*3,e[2]-Math.cos(a)*3],...o}; };
  if (k === 'phone') return aim(seat('phone'),62+1.5*Math.sin(now*.33),-4+.5*Math.sin(now*.51),{fov:.74,near:.004});
  if (k === 'car') { const f = CAR+(now*.0009)%.05, a = W.drive(f), b = W.drive(f+.0019); return {eye:[a[0],a[1]+.0023,a[2]],tar:[b[0],b[1]+.0026,b[2]],fov:.84,near:.0012}; }
  if (k === 'hiker') return aim(seat('hiker'),330+16*Math.sin(now*.17),-3+2*Math.sin(now*.23),{fov:.86,near:.004});
  if (k === 'helmet') { const f = .745+(now*.00035)%.03, a = W.drive(f), b = W.drive(f+.0016); return {eye:[a[0],a[1]+.0021+.0001*Math.sin(now*3.1),a[2]],tar:[b[0],b[1]+.0024,b[2]],fov:1.05,near:.001,roll:.09*Math.sin(now*.6)}; }
  if (k === 'trail') { const e = W.at(-121.6312,37.3487,1.1); return aim(e,38,3,{fov:.8,near:.001}); }
  if (k === 'drone') return aim(seat('drone'),112+10*Math.sin(now*.11),-12,{fov:.9,near:.01});
  if (k === 'heli') { const a = now*.05, e = W.at(-121.655+.006*Math.cos(a),37.330+.004*Math.sin(a),260); return aim(e,38+12*Math.sin(now*.09),-20,{fov:.95,near:.01}); }
  if (k === 'sat') { const p = W.at(-121.655+.0008*(now%60),37.352,0); return {eye:[p[0],70,p[2]+6],tar:p,fov:.085,near:20}; }
  const e = W.at(-121.726+.0011*(now%30),37.327,0); e[1] = 2.6*EX; return aim(e,70,-15,{fov:.7,near:.05});
}
const CAR = .70;

// ---------------------------------------------------------------- what is drawn over the land
// colours of the land and of its marks: on the land, blue and red keep their strength in both themes
const css = () => { const c = getComputedStyle(root), v = n => c.getPropertyValue(n).trim(), rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255), o = {}; for (const n of ['page','ink','ink2','civil','surface','fire']) o[n] = v('--'+n); o.dark = c.colorScheme.includes('dark') ? 1 : 0; o.haze = rgb(o.page); o.sky = o.dark ? [.095,.145,.20] : [.60,.74,.86]; o.dayHaze = [.867,.894,.914]; o.daySky = [.60,.74,.86]; o.eyeHaze = o.dark ? [.40,.47,.54] : o.haze; o.eyeSky = o.dark ? [.19,.28,.38] : o.sky; o.civil = o.dark ? '#3BA3E0' : '#1279B8'; o.fire = o.dark ? '#E4481D' : '#C8340C'; o.ring = '#F6F8F9'; o.beam = o.dark ? '#8CD0FF' : '#FFFFFF'; o.lamp = rgb(o.dark ? '#A6DAFF' : '#0F6DA8'); o.watch = o.dark ? '#FFEFC4' : '#FFFFFF'; o.red = rgb(o.fire); o.hot = rgb(o.dark ? '#FF6A33' : '#D8400F'); return o; };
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
  g2.font = '600 13px -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif'; g2.textBaseline = 'middle'; const used = [{x:0,y:0,w:wide?0:hereW+24,h:head},{x:vw-72,y:0,w:72,h:72}], hit = (a,b) => a.x < b.x+b.w+4 && b.x < a.x+a.w+4 && a.y < b.y+b.h+4 && b.y < a.y+a.h+4;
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
let gusts = [], engL, routeL = [], walkL, netPts, homeF, NW = null, Qn = null, yaw = 0, yawV = 0;
// the globe: where it is turned to, how close, and whose hand is on it
const E = {lon:0,lat:0,vx:0,vy:0,r:GLOBAL,want:GLOBAL,hand:false,free:false,drift:0,key:'',z:0,on:0,out:1,named:null};
const beam = (p,a,b,al) => { if (!p || !a || !b || al < .02) return; const g = g2.createLinearGradient(p[0],p[1],(a[0]+b[0])/2,(a[1]+b[1])/2); g.addColorStop(0,T.beam+'E6'); g.addColorStop(1,T.beam+'40'); g2.globalAlpha = al; g2.fillStyle = g; g2.beginPath(); g2.moveTo(p[0],p[1]); g2.lineTo(a[0],a[1]); g2.lineTo(b[0],b[1]); g2.fill(); g2.globalAlpha = 1; };
// a satellite: a body and two wings
const craft = (p,al,k=1) => { if (!p || al < .02) return; g2.save(); g2.translate(p[0],p[1]); g2.rotate(-.5); g2.globalAlpha = al; for (const [c,w] of [[T.ring,3],[T.civil,0]]) { g2.fillStyle = g2.strokeStyle = c; g2.lineWidth = w; for (const [x,y,a,b] of [[-3*k,-3*k,6*k,6*k],[-12*k,-2*k,7*k,4*k],[5*k,-2*k,7*k,4*k]]) { if (w) g2.strokeRect(x,y,a,b); else g2.fillRect(x,y,a,b); } } g2.restore(); g2.globalAlpha = 1; };
// everyone who can see, what they send, and who goes. Santa Clara and Morgan Hill are real places; the data center is imagined
function network(S,now,on,show,ig,fp) {
  const n0 = fade('nw',on('net'))*show, yr = fade('yr',on('year'))*show, R = D.region; if (!NW) { const r = dice(9); NW = {eyes:R.eyes.filter(e => e[1] < 37.665 && e[1] > 37.075 && e[0] > -122.10 && e[0] < -121.34).map(e => ({p:W.at(e[0],e[1],40),car:e[2] === 'c',f:r(),v:.10+.07*r(),h:3+5*r()})),cams:R.cams.map(c => W.at(c[0],c[1],40)),pts:R.pts.map(p => W.at(p[0],p[1],40)),dc:W.at(-121.955,37.372,60),disp:W.at(-121.6545,37.1305,60),oso:W.at(D.first.lon,D.first.lat,40)}; }
  const arc = (a,b,f,h) => P([mix(a[0],b[0],f),mix(a[1],b[1],f)+Math.sin(Math.PI*f)*h,mix(a[2],b[2],f)]), curve = (a,b,h,c,w,al,to=1) => { if (al < .02 || to < .01) return; g2.globalAlpha = al; g2.strokeStyle = c; g2.lineWidth = w; g2.lineCap = 'round'; g2.beginPath(); for (let i=0;i<=24;i++) { const p = arc(a,b,i/24*to,h); if (p) g2[i?'lineTo':'moveTo'](p[0],p[1]); } g2.stroke(); g2.globalAlpha = 1; };
  if (n0 > .02 || yr > .02) { const k0 = fade('k0',step === 0)*n0, k1 = fade('k1',step >= 1)*n0, k2 = fade('k2',step >= 2)*n0, slow = (k,on) => mem[k] = calm ? +on : (mem[k]||0)+((on?1:0)-(mem[k]||0))*k60*.35, k3 = slow('k3',step >= 3), k4 = slow('k4',step === 4), a3 = k3*n0, a4 = k4*n0;
    for (const c of NW.cams) dot(P(c),3.4,T.ink,n0*mix(.35,1,step === 0 ? k0 : 0),T.ring);
    // today: one mountain away, one line of sight
    if (k0 > .02) { track(P(NW.oso),fp,T.ink,2,k0*.8); tag('oso',P(NW.oso),C.lab.oso,k0); curve(NW.oso,NW.disp,7,T.ink,2,k0*.45); }
    // with everyone: satellites pass over, and everything runs to one place
    if (k1 > .02) for (let i=0;i<3;i++) { const f = ((now*.045+i*.34)%1)*2-1, x = -22+i*20+f*4, q = [x,24,f*-46+W.Z(37.36)], e = Math.cos(f*1.5), g = [x-1,.3,q[2]-3]; beam(P(q),P([g[0]-9,g[1],g[2]]),P([g[0]+9,g[1],g[2]]),k1*e*.75); craft(P(q),k1*sm(0,.35,e)); if (i === 1) tag('sat',P(q),C.lab.sat,k1*sm(.3,.7,e),{side:'r'}); if (k2 > .02) for (let j=0;j<3;j++) { const u = (now*.35+j/3)%1, p = P(mix3(q,NW.dc,u)); dot(p,2.4,T.civil,k2*e*Math.sin(Math.PI*u)*.9); } }
    for (const e of NW.eyes) fan(e.p,e.f*6.283+1.1*Math.sin(now*(.3+e.v*2)+e.f*40),.42,e.car ? 4.2 : 3.2,Math.max(k1*.85,yr*.32));
    for (const e of NW.eyes) { dot(P(e.p),e.car ? 2.6 : 2.1,T.civil,Math.max(k1*.95,yr*.55)); if (k2 > .02) for (const o of [0,.035]) { const f = ((now*e.v*1.6+e.f-o)%1+1)%1, u = f*f*(3-2*f); dot(arc(e.p,NW.dc,u,e.h),o ? 1.3 : 2,T.civil,k2*mix(1,.5,a3)*Math.sin(Math.PI*f)*(o ? .5 : .95)); } }
    { const a = Math.max(k2,yr), p = P(NW.dc); if (yr > .02) year(S,now,yr,arc,curve); pulse(p,11,T.civil,a,now*1.3); dot(p,10,T.civil,a,T.ring); tag('dc',p,C.lab.data,a,{gap:16,side:'t'}); if (yr > .02) { const q = P(NW.disp), u = Math.max(yr,a3); dot(q,10,T.fire,u,T.ring); tag('disp',q,C.lab.disp,yr,{gap:16,side:'b',short:C.lab.disp2}); } }
    // one alarm, one decision, and the stations it picks; then they roll, by the roads they would really take
    if (a3 > .02) { const g1 = sm(0,.35,k3), g3 = sm(.4,.8,k3), u = (now*.5)%1, dim = mix(1,.35,k4); curve(NW.dc,NW.disp,5,T.fire,4,a3*dim,g1); dot(arc(NW.dc,NW.disp,u,5),5,T.fire,a3*g1*dim*Math.sin(Math.PI*u),T.ring);
      D.st.forEach((s,i) => { const q = W.at(s.lon,s.lat,50); curve(NW.disp,q,4,T.fire,1.6,a3*g3*.8*mix(1,.25,k4),sm(.4+i*.05,.7+i*.05,k3)); dot(P(q),5.5,T.fire,a3*g3,T.ring); tag('ns'+i,P(q),s.k,a3*g3*(i < 2 ? 1 : 1-k4),{short:s.k.replace('San José ',''),side:['l','r','t','l','b'][i]}); });
      const p = P(NW.disp), on2 = sm(.15,.4,k3); dot(p,10,T.fire,a3*on2,T.ring); tag('disp',p,C.lab.disp,a3*on2,{gap:16,side:'b',short:C.lab.disp2});
      if (a4 > .02) { D.st.forEach((s,i) => { const f = (now*.055+i*.13)%1; dot(P(routeL[i].at(f),30),4.5,T.ring,a4*sm(0,.05,f)*sm(1,.95,f),T.fire); }); const f = (now*.09)%1, al = W.at(...D.alma,60), h = arc(al,ig,f,4); dot(h,6,T.fire,a4*Math.sin(Math.PI*f),T.ring); tag('nh',h,C.lab.heli,a4*sm(0,.2,f)*sm(1,.8,f)); } }
    if (n0 > .02) { dot(fp,7,T.fire,n0,T.ring); pulse(fp,8,T.fire,n0,now); tag('fire3',fp,C.lab.fire,n0,{side:'r'}); } }
  // the land one driver watched, and the real fires that began there
  const y0 = fade('yo',on('note','me'))*show; if (y0 > .02) { let mk = 0; for (let i=0;i<9;i++) if (on('note') ? i === 6 : shown(i)) mk |= 1<<i; NW.pts.forEach((p,i) => { const h = D.region.pts[i][2]&mk; if (!on('note')) dot(P(p),h ? 5.5 : 2.6,h ? T.fire : T.ink,y0*(h ? 1 : .38),h ? T.ring : ''); }); if (on('note')) { dot(fp,7,T.fire,y0,T.ring); tag('yf',fp,'Isabel Creek',y0); } }
  const e0 = fade('pl',on('planet'))*show; if (e0 > .02 && Qn) earth(S,now,e0);
}
// ---- the planet. Where data centers stand is imagined; the cities are real. Each country keeps its own firefighters
const HUBS = [[-121.955,37.372],[-96.8,32.8],[-77.5,39],[-60,-3.1],[-46.6,-23.5],[-8.87,37.95],[8.7,50.1],[3.4,6.6],[36.8,-1.3],[28.05,-26.2],[82.9,55],[129.7,62],[78.5,17.4],[103.8,1.35],[139.7,35.7],[151.2,-33.9]];
const CREWS = [[-121.49,38.58],[-116.2,43.6],[-113.5,53.5],[-97.1,49.9],[-103.4,20.7],[-74.1,4.7],[-63.2,-17.8],[-47.9,-15.8],[-54.7,-2.4],[-70.6,-33.4],[-64.2,-31.4],[-9.24,38.73],[-3.7,40.4],[5.4,43.3],[23.7,38],[-17.4,14.7],[-.2,5.6],[7.5,9.1],[18.6,4.4],[31.6,4.9],[15.3,-4.3],[13.2,-8.8],[28.3,-15.4],[35.7,-6.2],[32.6,-25.9],[47.5,-18.9],[92.9,56],[129.7,58.6],[135.1,48.5],[71.4,51.1],[77.2,28.6],[100.5,13.8],[104.9,11.6],[106.8,-6.2],[121,14.6],[116.4,39.9],[132.3,-14.5],[115.9,-31.9],[145,-37.8]];
const NODE = {ca:[0,0],pt:[5,11],am:[3,7],af:[8,22],au:[15,36],si:[10,26]};      // in each place, which data center and which firefighters get a name
const TOWNS = [[-84.4,33.7],[-79.5,38],[-120,37],[-99.2,19.4],[-46.6,-22.5],[-39,-8],[-8.3,40.6],[2.5,48.5],[10,50],[7.5,9],[31,0],[29,-26],[78,26],[113,31],[108,-7.2],[138.5,36],[147,-36]];      // where many people live
let hubs, crews, towns;
const slerp = (a,b,u) => { const w = Math.acos(cl(dot3(a,b),-1,1)), n = Math.sin(w)||1; return w < 1e-4 ? b : a.map((v,i) => (Math.sin((1-u)*w)*v+Math.sin(u*w)*b[i])/n); };
const over = (g,up=1) => { const p = V.stand(g,Qn,K.eye,up); return p && P(p); }, nearest = (g,L) => L.reduce((b,x,i) => dot3(g,x) > dot3(g,L[b]) ? i : b,0);
const SLOW = 3.6;
// which data center is nearest to each fire, and which fires send a ping: never more than a few at a time to each one, or nobody could follow them
function sort(F,life,most) {
  const d = F.d, B = 48, H = hubs.map(() => new Float32Array(B)), seen = hubs.map(() => 0); F.hub = new Uint8Array(F.n).fill(255); F.go = new Uint8Array(F.n);
  for (let i=0;i<F.n;i++) if (d[i*5+4]) { const h = F.hub[i] = nearest([d[i*5],d[i*5+1],d[i*5+2]],hubs); H[h][Math.floor(d[i*5+3]*B)%B]++; }
  const w = Math.max(1,Math.round(life*B)), every = H.map(a => { let m = 0; for (let b=0;b<B;b++) { let t = 0; for (let j=0;j<w;j++) t += a[(b+j)%B]; m = Math.max(m,t); } return Math.max(1,Math.ceil(m/most)); });
  for (let i=0;i<F.n;i++) { const h = F.hub[i]; if (h < 255 && seen[h]++%every[h] === 0) F.go[i] = 1; }
}
function ping(p0,g,b,u,al,z) {
  const far = Math.acos(cl(dot3(g,b),-1,1)), up = Math.min(.16,far*.32), pt = v => over(slerp(g,b,v),1+up*Math.sin(Math.PI*v)), e = sm(.16,1,u);
  if (u < .5) { g2.globalAlpha = al*(1-u/.5); g2.lineWidth = 1.6; g2.strokeStyle = T.civil; g2.beginPath(); g2.arc(p0[0],p0[1],3+u*mix(16,26,z),0,7); g2.stroke(); g2.globalAlpha = 1; } if (e <= 0) return p0;
  let q = pt(Math.max(0,e-.34)); for (let n=1;n<=7;n++) { const r = pt(Math.max(0,e-.34*(1-n/7))); if (q && r) track(q,r,T.civil,mix(1.7,2,z),al*n/7*(1-sm(.92,1,e))); q = r; } dot(q,mix(2.3,3,z),T.civil,al*(1-sm(.94,1,e)),z > .5 ? T.ring : ''); return q;
}
function earth(S,now,a) {
  if (!hubs) { hubs = HUBS.map(x => V.ball(...x)); crews = CREWS.map(x => { const g = V.ball(...x); return {g,h:nearest(g,hubs)}; }); }
  const lit = sm(.5,1,E.on), join = fade('ej',mode >= 2)*a*lit, call = fade('ec',mode >= 3)*a*lit, z = E.z, pl = z > .5 && V.place(E.key), F = pl ? pl.fires : V.world.fires, d = F.d, inside = p => p && p[1] < S.top+20;
  // satellites: the same few with or without Lookout
  for (let i=0;i<SATS;i++) { const w = V.perch(i,Qn,K.eye), p = w && P(w), al = a*(1-sm(.1,.6,z)); if (!p || al < .02) continue; craft(p,al,.8); tag('ps'+i,p,C.lab.sat,mode ? 0 : al*sm(.46,.34,Math.hypot(p[0]-S.R.x,p[1]-S.R.y)/Math.min(S.R.w,S.R.h)),{gap:12}); if (join > .02) { const g = [dot3(w,[1,0,0]),w[1]+RE,w[2]].map(v => v/RE/1.094), hp = nearest(g,hubs.map(h => [dot3(h,Qn.e),dot3(h,Qn.u),dot3(h,Qn.s)])), q = over(hubs[hp]); if (q) for (let j=0;j<2;j++) { const u = (now*.4+j/2+i*.3)%1; dot([mix(p[0],q[0],u),mix(p[1],q[1],u)],2,T.civil,join*(1-z)*Math.sin(Math.PI*u)*.9); } } }
  // each alarm goes to that country's own firefighters
  if (call > .02) crews.forEach((c,i) => { const A = hubs[c.h], far = Math.acos(cl(dot3(A,c.g),-1,1)), h = 1+Math.min(.16,far*.22), pt = u => over(slerp(A,c.g,u),1+(h-1)*Math.sin(Math.PI*u)); g2.globalAlpha = call*.5; g2.strokeStyle = T.fire; g2.lineWidth = mix(1.2,2.2,z); g2.beginPath(); let on = 0; for (let k=0;k<=12;k++) { const p = pt(k/12); if (p) { g2[on?'lineTo':'moveTo'](p[0],p[1]); on = 1; } else on = 0; } g2.stroke(); const u = (now*.42+i*.37)%1, p = pt(u); dot(p,mix(2,3.4,z),T.fire,call*Math.sin(Math.PI*u),z > .5 ? T.ring : ''); dot(over(c.g),mix(3,6,z),T.fire,call,T.ring); });
  // a camera that sees smoke pings the nearest data center: one candidate for each fire with people close by
  if (join > .02) { const slow = pl && F.n < 600 ? 2 : 1, life = .060*slow, sea = S.season; if (!F.hub) sort(F,life,pl ? 9 : 6);
    for (let i=0;i<F.n;i++) { if (!F.go[i]) continue; const age = ((sea-d[i*5+3])%1+1)%1; if (age > life) continue; const g = [d[i*5],d[i*5+1],d[i*5+2]], p0 = over(g,1.001); if (inside(p0)) ping(p0,g,hubs[F.hub[i]],age/life,join,z); }
    // one at a time goes slowly and wears its name, so that the journey can be read
    let c = E.cand; if (c && (c.F !== F || !(mode === 2 || pl) || (now-c.t)/SLOW >= 1)) c = E.cand = null;
    if (!c && (mode === 2 || pl) && join > .6 && now > (E.seek||0)) { E.seek = now+.4; const only = NODE[E.key]; let best = 1e9; for (let i=0;i<F.n;i++) { if (!d[i*5+4] || ((sea-d[i*5+3])%1+1)%1 > life) continue; const g = [d[i*5],d[i*5+1],d[i*5+2]], h = F.hub[i]; if (only && h !== only[0]) continue; const p = over(g,1.001), q = over(hubs[h]); if (!inside(p) || !inside(q) || p[1] < head+40) continue; const w = Math.hypot(p[0]-q[0],p[1]-q[1]), s = Math.abs(w-vw*.4)+Math.hypot(p[0]-S.R.x,p[1]-S.R.y)*.5; if (w > 44 && s < best) { best = s; c = E.cand = {F,g,h,t:now}; } } }
    if (c) { const u = calm ? .55 : (now-c.t)/SLOW, p0 = over(c.g,1.001), q = p0 && ping(p0,c.g,hubs[c.h],u,join,1); if (q) tag('cand',q,C.lab.cand,join*sm(.02,.14,u)*(1-sm(.8,.94,u)),{side:'r'}); if (!p0) E.cand = null; }
    hubs.forEach((h,i) => { const p = over(h); if (!p) return; pulse(p,mix(5,10,z),T.civil,join,now*1.2+i*.3); dot(p,mix(5,9,z),T.civil,join,T.ring); }); }
  // names: one of each, where the place is known
  const m = NODE[E.key]; if (m && z > .6) { const h = hubs[m[0]], c = crews[m[1]].g; tag('eh'+m[0],over(h),C.lab.data,join*sm(.6,.9,z),{gap:16,side:'b'}); tag('ec'+m[1],over(c),C.lab.crew2[E.key]||C.lab.crew2.all,call*sm(.6,.9,z),{gap:14,side:'t'}); }
  else if (!m) {
    const off = p => p && inside(p) ? Math.hypot(p[0]-S.R.x,p[1]-S.R.y) : 1e9, near = L => L.reduce((b,x,i) => { const v = off(over(x)); return v < b[1] ? [i,v] : b; },[-1,1e9])[0];
    if (E.cand && mode === 2) E.named = E.cand.h; else if (!hubs[E.named] || off(over(hubs[E.named])) > S.R.w*.34) E.named = near(hubs); const mine = crews.map((c,i) => [i,c.h === E.named ? off(over(c.g)) : 1e9]).sort((x,y) => x[1]-y[1])[0];
    hubs.forEach((h,i) => { const v = fade('hn'+i,i === E.named); if (v > .03) tag('eh'+i,over(h),C.lab.data,join*v,{gap:12,side:'b'}); }); crews.forEach((c,i) => { const v = fade('cn'+i,i === mine[0] && mine[1] < 1e9); if (v > .03) tag('ec'+i,over(c.g),C.lab.crew2.all,call*v,{gap:12,side:'t'}); });
  }
  const see = fade('es',mode === 1)*a*lit; if (see > .02) { towns = towns||TOWNS.map(x => V.ball(...x)); const q = p => p && inside(p) && p[1] > head+48 && p[0] > 24+(wide?col:0) && p[0] < vw-24 ? Math.hypot(p[0]-S.R.x,p[1]-S.R.y) : 1e9; if (E.town == null || q(over(towns[E.town])) > S.R.w*.42) { E.town = towns.map((g,i) => [i,q(over(g))]).sort((x,y) => x[1]-y[1])[0][0]; } towns.forEach((g,i) => { const v = fade('tn'+i,i === E.town); if (v > .03 && q(over(g)) < 1e9) tag('et'+i,over(g),C.lab.cams,see*v,{gap:8,side:'t'}); }); }
}
// what a camera on the ground keeps watch over: a fan that sweeps the land, and never stops
const fan = (p,dir,half,len,al) => { const a = P(p); if (!a || al < .02 || a[0] < -40 || a[0] > vw+40 || a[1] < -40 || a[1] > vh) return; const e = []; let far = 1; for (let i=0;i<=4;i++) { const t = dir+half*(i/2-1), x = p[0]+Math.sin(t)*len, zz = p[2]-Math.cos(t)*len, q = P([x,W.ground(x,zz)+.02,zz]); if (q) { e.push(q); far = Math.max(far,Math.hypot(q[0]-a[0],q[1]-a[1])); } } const g = g2.createRadialGradient(a[0],a[1],0,a[0],a[1],far); g.addColorStop(0,T.watch+'FF'); g.addColorStop(.45,T.watch+'99'); g.addColorStop(1,T.watch+'00'); g2.globalAlpha = al; g2.fillStyle = g; g2.beginPath(); g2.moveTo(a[0],a[1]); for (const q of e) g2.lineTo(q[0],q[1]); g2.fill(); g2.globalAlpha = 1; };
// every fire of the year in its turn: who has it in sight, what runs to the data center, and the one alarm that leaves
function year(S,now,a,arc,curve) {
  const F = D.w.year.fires; if (!NW.year) NW.year = F.map(f => { const p = W.at(f[0],f[1],40), n = Math.round(mix(1,9,cl(Math.log10(Math.max(1,f[5]))/3.2))); return {p,eyes:NW.eyes.map(e => [Math.hypot(e.p[0]-p[0],e.p[2]-p[2]),e]).sort((x,y) => x[0]-y[0]).slice(0,n).map(x => x[1])}; });
  NW.year.forEach((y,i) => { const on = fade('y'+i,i === fireN), past = i < fireN, p = P(y.p); if (past || on > .02) dot(p,mix(2.6,7,on),T.fire,a*mix(.85,1,on),on > .3 ? T.ring : ''); if (on < .02) return;
    for (const e of y.eyes) { track(P(e.p),p,T.civil,1.5,a*on*.8); curve(e.p,NW.dc,e.h,T.civil,1,a*on*.35); const u = (now*.55+e.f)%1; dot(arc(e.p,NW.dc,u,e.h),2,T.civil,a*on*Math.sin(Math.PI*u)); }
    curve(NW.dc,NW.disp,5,T.fire,3.5,a*on); const u = (now*.7)%1; dot(arc(NW.dc,NW.disp,u,5),5,T.fire,a*on*Math.sin(Math.PI*u),T.ring); pulse(p,8,T.fire,a*on,now); tag('yn'+i,p,F[i][2],a*on,{side:'r'}); });
}
function overlay(S,now) {
  g2.setTransform(dpr,0,0,dpr,0,0); g2.clearRect(0,0,vw,vh); const id = free ? 'free' : S.id, on = (...a) => a.includes(id), m = S.m, clear = 1-sm(0,.35,eyeT), show = (1-S.grid)*clear, floor = wide || free ? vh-40 : S.top-52, ig = W.IG, smoke = [ig[0],ig[1]+Math.min(.34,W.top(m)*.55),ig[2]];
  // through a camera: only the smoke, ringed
  const seen = eyeK && eyeT > .5 ? eyeK : id === 'car' && S.t === 0 ? 'car' : ''; if (seen) { const p = P([ig[0],ig[1]+W.top(S.mm)*.5,ig[2]]), a = eyeK ? sm(.6,1,eyeT) : sm(.16,.34,S.q), r = eyeK ? 44 : mix(64,26,sm(.16,.4,S.q)); if (p && a > .02) { g2.globalAlpha = a; g2.lineWidth = 2; g2.strokeStyle = T.dark ? '#EEF1F3' : '#FFFFFF'; g2.setLineDash(seen === 'lick' ? [5,6] : []); g2.beginPath(); g2.roundRect(p[0]-r,p[1]-r,r*2,r*2,8); g2.stroke(); g2.setLineDash([]); g2.globalAlpha = 1; if (!eyeK) tag('sm',[p[0],p[1]-r+6],C.lab.smoke,a,{gap:12}); } }
  if (show > .02) {
    // everyone else: cars on the real road, phones where people are, planes
    const na = fade('net',S.net > .5)*show; if (na > .02) { if (!netPts) { const r = dice(11); netPts = {cars:Array.from({length:26},(_,i) => [i/26,(i%2?1:-1)*(.0007+.0004*(i%5)/5)]),phones:Array.from({length:110},() => { const b = D.bld[(r()*D.bld.length)|0]; return W.at(b[0]+(r()-.5)*.012,b[1]+(r()-.5)*.012,5); })}; }
      netPts.phones.forEach((p,i) => { if (i%3 === 0) fan(p,i*2.4+.9*Math.sin(now*(.35+i%5*.06)+i),.34,1,na*.75); }); netPts.cars.forEach(([f,v],i) => { const u = (((f+v*now)%1)+1)%1, a = W.road.at(u), b = W.road.at((u+(v > 0 ? .0012 : -.0012)+1)%1); fan([a[0],a[1]+.003,a[2]],Math.atan2(b[0]-a[0],-(b[2]-a[2])),.38,2,na); });
      for (const p of netPts.phones) dot(P(p),1.8,T.civil,na*.8); for (const [f,v] of netPts.cars) dot(P(W.road.at((((f+v*now)%1)+1)%1),3),3,T.civil,na); for (let i=0;i<3;i++) { const f = (now*.02+i*.37)%1; dot(P([mix(8,-8,f),3.6+i*.5,-5+i*4.2]),3,T.civil,na*Math.sin(Math.PI*f)); } }
    // lines of sight
    const who = {rider:['car','moto'],same:[KINDS[kind]],center:['car','moto','drone','phone'],stay:['moto','phone','plane','hiker','lick'],free:D.eyes.map(e => e.k)}[id]||[], fp = P(ig), sp = P(smoke);
    for (const e of [...D.eyes,{...D.lick,k:'lick',err:1}]) { const seenYet = id === 'same' || (id === 'center' ? S.q > .04+.05*who.indexOf(e.k) : m >= e.m-.2), a = fade('w'+e.k,who.includes(e.k) && seenYet && !(id === 'free' && m > 14))*show; if (a < .02) continue;
      const s = seat(e.k), p = P(s), dx = ig[0]-s[0], dz = ig[2]-s[2], er = Math.tan(e.err*Math.PI/180), q = x => P([ig[0]-dz*er*x+dx*.05,ig[1]+.02,ig[2]+dx*er*x+dz*.05]), e1 = q(1), e2 = q(-1), col = e.k === 'lick' ? T.ink : T.civil; if (!p) continue;
      if (e1 && e2 && id !== 'stay') { g2.globalAlpha = a*.24; g2.fillStyle = T.civil; g2.beginPath(); g2.moveTo(p[0],p[1]); g2.lineTo(mix(p[0],e1[0],a),mix(p[1],e1[1],a)); g2.lineTo(mix(p[0],e2[0],a),mix(p[1],e2[1],a)); g2.fill(); g2.globalAlpha = 1; }
      const end = id === 'stay' ? sp : fp; if (end) track(p,[mix(p[0],end[0],a),mix(p[1],end[1],a)],col,2,a*.9); dot(p,6,col,a,T.ring); if (id !== 'alarm') tag('w'+e.k,p,C.names[e.k],a); }
    { const o = fade('kin',on('same'))*show; if (o > .02) for (const k of KINDS) if (k !== 'sat' && k !== KINDS[kind]) dot(P(seat(k)),3.5,T.civil,o*.75,T.ring); }
    { const o = fade('orbit',on('same') && KINDS[kind] === 'sat')*show; if (o > .02) { const q = P([ig[0]-3.1,ig[1]+3.4,ig[2]-1.6]); beam(q,P([ig[0]-.34,ig[1],ig[2]]),P([ig[0]+.34,ig[1],ig[2]]),o); craft(q,o); tag('orb',q,C.lab.sat,o,{side:'r'}); } }
    // what each of them sends flies to the place named beside the hour
    const da = fade('fly',on('center'))*show*(1-sm(.62,.78,S.q)); if (da > .02) { const c = $('clock').getBoundingClientRect(), tx = c.right-14, ty = c.bottom-10; [...who.map(k => P(seat(k))),...WRONG.map(w => P(W.at(...w,4)))].forEach((p,i) => { if (!p) return; for (let j=0;j<4;j++) { const f = (now*.22+i*.137+j/4)%1, a = da*sm(.04+i*.03,.12+i*.03,S.q+.02)*Math.sin(Math.PI*f), e = f*f*(3-2*f), mx = mix(p[0],tx,.5), my = Math.min(p[1],ty)-18-i*5, x = (1-e)*(1-e)*p[0]+2*e*(1-e)*mx+e*e*tx, y = (1-e)*(1-e)*p[1]+2*e*(1-e)*my+e*e*ty; dot([x,y],2.6,T.civil,a); } }); }
    // what looked like smoke and was not
    const fa = fade('no',on('center'))*show; if (fa > .02) WRONG.forEach((w,i) => { const c = sm(.26+i*.07,.32+i*.07,S.q), a = fa*sm(.02+i*.02,.08+i*.02,S.q)*(1-sm(.36+i*.07,.44+i*.07,S.q)), p = P(W.at(...w,4)); dot(p,6,T.civil,a*(1-c*.5),T.ring); tag('no'+i,p,C.lab.no[i],a,{cut:c}); });
    // the fire, while it is too small to see
    const f0 = fade('f0',on('start','alone','all','rider','same','center') || id === 'free' && m < 9)*show; dot(fp,6,T.fire,f0,T.ring); if (on('start','alone','same','center')) { tag('fire',fp,C.lab.fire,f0,{side:'b'}); } if (on('start','rider','same','center')) pulse(fp,8,T.fire,f0,now);
    const la = fade('lk',on('alone'))*show, lp = P(seat('lick')); dot(lp,6,T.ink,la,T.ring); tag('lk',lp,C.names.lick,la);
    // who goes
    const ra = fade('rt',on('team'))*show; if (ra > .02) D.st.forEach((s,i) => { const go = mem['r'+i]||0, p = P(W.at(s.lon,s.lat,40)); dot(p,go > .05 ? 7 : 5,go > .05 ? T.fire : T.surface,ra,go > .05 ? T.ring : T.ink2); tag('st'+i,p,i <= dose ? s.k+', '+hm(s.m) : s.k,ra*(i <= dose ? 1 : .8),{short:s.k.replace('San José ',''),side:['b','t','r','t','b'][i]}); });
    const fb = fade('fb',on('team','gust'))*show; dot(fp,7,T.fire,fb,T.ring); pulse(fp,8,T.fire,fb,now); tag('fire2',fp,C.lab.fire,fb);
    const ea = fade('en',on('roll','way','gust','stay','order','turn') || id === 'free' && m > D.dec+1)*show; if (ea > .02) { const p = P(engL.at(ride(m)),4); if (on('roll')) { const s = P(W.at(D.st[0].lon,D.st[0].lat,6)); dot(s,5,T.ink,ea,T.ring); tag('st0b',s,D.st[0].k,ea*sm(8.5,10,m),{side:'b'}); } dot(p,8,T.fire,ea,T.ring); tag('en',p,C.lab.engine,ea,{side:on('turn','way') ? 'r' : 't'}); }
    const ha = fade('he',(on('roll','way') || id === 'free') && m > D.dec+5)*show; if (ha > .02) { const f = cl((m-D.dec-5)/(D.heli-D.dec-5)), a = W.at(...D.alma,700), b = [ig[0]+.45*Math.cos(now*.35),ig[1]+.42,ig[2]+.45*Math.sin(now*.35)], p = P(mix3([a[0],1.9,a[2]],b,sm(0,1,f))); dot(p,7,T.fire,ha,T.ring); tag('he',p,C.lab.heli,ha); }
    // a satellite goes over while the engine is on the road
    const sa = fade('sky',on('roll') && m > 14.5 && m < 22)*show; if (sa > .02) { const f = (m-SKY)/4, p = [ig[0]-2.1+f*1.2,ig[1]+3.3,ig[2]-f*6]; beam(P(p),P([ig[0]-.28,ig[1],ig[2]]),P([ig[0]+.28,ig[1],ig[2]]),sa*sm(1,.2,Math.abs(f))); const q = P(p); craft(q,sa); tag('sky',q,C.lab.sat,sa,{side:'r'}); }
    // the same road twice: who was told first
    const ra2 = fade('race',on('cmp'))*show; if (ra2 > .02) { const go = (a,b) => cl((m-a-1)/(b-a-1)), f1 = go(D.dec,D.arr), f2 = go(D.first.a,D.late), s0 = P(W.at(D.st[0].lon,D.st[0].lat,6)); dot(s0,5,T.ink,ra2,T.ring); tag('st0c',s0,D.st[0].k,ra2*(f1 < .25 ? 1 : 0),{side:'b'}); const p2 = P(engL.at(f2),4), p1 = P(engL.at(f1),4); dot(p2,8,T.ink2,ra2,T.ring); tag('r2',p2,C.lab.now,ra2,{side:'b'}); dot(p1,8,T.fire,ra2,T.ring); tag('r1',p1,C.lab.with,ra2,{side:'t'}); if (m < 8) { dot(fp,6,T.fire,ra2,T.ring); pulse(fp,8,T.fire,ra2,now); } }
    if (V) network(S,now,on,show,ig,fp);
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
    for (const [k,id2,ms] of [['alarm','alarm',[D.arr,D.dec+60]],['wind','plans',[60,120]],['turn','plans',[60,120]]]) { const a = fade('tip'+k,on(id2) && (id2 !== 'plans' || (k === 'turn') === (plan === 1)))*show; if (a > .02) D.tips[k].forEach((q,i) => tag('tip'+k+i,P(W.at(...q,3)),hm(ms[i]),a,{gap:4,side:k === 'turn' ? 'b' : i ? 'r' : 't'})); }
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
  S = read(ys); drive(S); if (!yo || !yo.on) { yaw += yawV*dt; yawV *= Math.exp(-dt/200); if (Math.abs(ys-yawY) > 24) yaw *= 1-kf(420); if (yaw && Math.abs(yaw) < .0005) yaw = 0; if (Math.abs(yaw) > Math.PI) yaw -= Math.sign(yaw)*2*Math.PI; } mem.crowd = calm ? crowd : (mem.crowd||0)+(crowd-(mem.crowd||0))*k60; S.mode = mix(mix((mem.stp||0)*2,2,S.full),mem.crowd,Math.min(1,S.embers+S.globe)); fade('ring',mode >= 3); fade('stp',step >= 1); const tw = fade('plan',plan === 1); if (S.A.id === 'plans' && S.t < .5 || S.id === 'plans') S.iq = tw; const top = Math.round(S.top)+'px'; if (top !== lastTop) { $('veil').style.setProperty('--t',top); $('cap').style.opacity = wide ? 0 : 1-sm(24,120,S.top); lastTop = top; }
  { const ia = scn.indexOf(S.A); secs.forEach((e,i) => { const v = i === ia ? 1-sm(.02,.30,S.u) : i === ia+1 ? off[i].me ? 1 : sm(.45,.90,S.u) : 1, r = Math.round(v*50)/50; if (dim[i] !== r) { e.style.opacity = r; dim[i] = r; } }); } const gv = body.classList.contains('away') ? 0 : +(1-S.grid).toFixed(2); if (gv !== lastVeil) { $('veil').style.opacity = gv; lastVeil = gv; }
  eyeT += ((eyeK && !leaving?1:0)-eyeT)*kf(260); if (leaving && eyeT < .015) { eyeK = null; leaving = false; eyeT = 0; }
  if (free) S = {...S,...ZERO,id:'free',m:freeM,t:0,q:0,top:vh-150,frame:vh-150};
  S.mm = eyeK ? mix(S.m,Math.max(eyeK === 'lick' ? 6 : eyeOf(eyeK).m+2.5,S.m),sm(0,1,eyeT)) : S.m;
  const sc = C.sect[S.i], where = sc.at, tc = sc.clock, season = S.season = calm ? .62 : (now*.045+.5)%1, month = Math.floor(season*12), ck = free || eyeK ? hm(S.mm) : tc ? (typeof tc[0] === 'function' ? tc[0](sc.id === 'year' ? fireN : Math.max(1,Math.round(S.mins)),month) : tc[0])+'|'+tc[1] : where ? hm(S.m)+'|'+where : ''; if (ck !== lastClock) { const c = $('clock'); if (ck) { const [a,b] = ck.split('|'); c.children[0].textContent = a; c.children[1].textContent = b||''; c.children[1].hidden = !b; } c.classList.toggle('on',!!ck); $('name').classList.toggle('on',!ck); hereW = $(ck ? 'clock' : 'name').offsetWidth; lastClock = ck; } const inApp = !!S.cover; if (inApp !== lastApp) { body.classList.toggle('inapp',inApp); lastApp = inApp; }
  live(S); hold(S); legend(S); if (!W || (S.top < 2 || S.blind) && !eyeK && !free) return;
  let c = free ? orbit({c:W.at(-121.6070,37.3540),r:1.35*orb.z,az:orb.az,el:orb.el},open(vh-120)) : view(S), [ox,oy] = free ? [0,.08] : shift(S.R); const e = sm(0,1,eyeT); if (eyeK) { c = blend(c,through(eyeK),eyeT); ox = mix(ox,0,e); oy = mix(oy,0,e); }
  const inEye = !free && (S.A.eye || S.B.eye && S.t > .5) || e > .5; if (!inEye) c.eye[1] = Math.max(c.eye[1],W.ground(c.eye[0],c.eye[2])+.05);
  K = W.camera({...c,asp:vw/vh,ox,oy}); const lines = [], red = T.red, rad = free || eyeK ? 0 : S.rad||0, far = V ? sm(42,120,rad)*(1-sm(1500,3600,rad)) : 0, gw = V ? sm(800,2200,rad) : 0, sent = S.id === 'net' && step === 4 ? sm(.05,.8,mem.k4||0) : 0;
  D.st.forEach((s,i) => { const g = mem['r'+i] = calm ? +(S.routes > .5 && i <= dose) : (mem['r'+i]||0)+(((S.routes > .5 && i <= dose)?1:0)-(mem['r'+i]||0))*kf(260); if (g > .01) lines.push({L:routeL[i],c:red,w:3.4,a:Math.min(1,g*3)*S.routes,r:[-1,routeL[i].len*g]}); if (sent > .01) lines.push({L:routeL[i],c:red,w:3.4,a:Math.min(1,sent*3),r:[-1,routeL[i].len*sent]}); });
  if (S.walk > .02) lines.push({L:walkL,c:T.dark?[.95,.96,.97]:[1,1,1],w:3,a:S.walk*.95,dash:[.022,.55,0]});
  const near1 = Math.max(e,free ? 0 : (S.A.eye ? 1-S.t : 0)+(S.B.eye ? S.t : 0));
  const st = {see:S.see,a:S.a,b:S.b,wa:S.wa*(1-e),wb:mix(S.wb,1,0),m:S.mm,wide:S.wide,mode:S.mode,mins:S.mins,you:S.you,yw:week(S),stw:far,gw,embers:S.embers,hot:T.hot,season,ink:S.ink*(1-e),iso:[S.i1,S.i2,S.iq,S.iso*(1-e)],fogk:inEye ? .035 : Math.min(.034,.30/(K.d+6)),haze:mix3(T.haze,T.eyeHaze,near1),sky:mix3(T.sky,T.eyeSky,near1),dark:T.dark,cssH:vh,lines,low:inEye,smoke:1,roadW:S.ink > .5 ? 2 : 2.4,ghost:S.ghost}; if (eyeK) st.see = Math.max(st.see,e);
  if (gw > .001) { spin(S,dt,kf); Object.assign(st,{Q:Qn,rev:3.4*sm(0,1,E.on),ring:(mem.ring||0)*E.z,near:E.z,place:E.key,reach:Math.exp(mix(Math.log(E.r),Math.log(GLOBAL),E.out)),lamp:T.lamp}); V.sats(now*1.5); }
  cut(); const gr = S.grid*(1-e); if (gr < .995) W.draw(K,st,now,gcv.width,gcv.height);
  if (gr > .01) { W.hang(0,0,vw,vh,vw,vh,{c:T.haze,a:gr < .995 ? sm(0,.8,gr) : 1}); const px = dpr*scale; VIEWS.forEach((k,i) => { const b = paneBox(i,S.frame), w = Math.round(b[2]*px), h = Math.round(Math.max(40,(off[1].open-head-24-16*(ROWS-1))/ROWS)*px), ph = wide ? Math.round(b[3]*px) : h; if (!panes[i]) panes[i] = W.pane(w,ph); });
    const n = panes.some(p => !p.done) ? VIEWS.length : 1; for (let j=0;j<n;j++) { const i = turnOf = (turnOf+1)%VIEWS.length, p = panes[i]; p.paint(W.camera({...paneCam(VIEWS[i],now),asp:p.W/p.H}),{...ZERO,see:1,m:0,fogk:VIEWS[i] === 'sat' ? .0012 : VIEWS[i] === 'plane' ? .03 : .035,haze:T.dayHaze,sky:T.daySky,dark:0,cssH:p.H/px,low:1,wood:1,deck:VIEWS[i] === 'car' || VIEWS[i] === 'helmet',roadW:2},now); p.done = 1; }
    panes.forEach((p,i) => { const b = paneBox(i,S.frame); W.hang(b[0],b[1],b[2],wide ? b[3] : p.H/px,vw,vh,{t:p.t,a:sm(.35,1,gr),rad:16}); }); }
  overlay(S,now);
  if (!window.__still) { slow = slow*.95+(ts-moved > 1500 ? dt/2 : dt)*.05; if (slow > 30 && scale > .55 && ts-t0 > 4000) { scale *= .85; slow = 16; size(); } }          // older phones: fewer pixels, same story
}
// the globe turns to the place that was asked for, high while it is far and low as it arrives; once a finger takes it, it stays where the finger leaves it
function spin(S,dt,kf) {
  const key = C.sect[at_('planet')].place[place][0], p = D.places[key], on = S.id === 'planet' && S.t < .5, k = S.globe*S.globe, t0 = p ? p.c[0] : AIM[mode][0], la = p ? p.c[1] : AIM[mode][1]; let far = 0;
  if (!calm && on && !p && !E.free && !E.hand) E.drift += dt*.0035; if (p) E.drift = 0;
  if (E.free) { if (!E.hand) { E.lon += E.vx*dt; E.lat += E.vy*dt; const f = calm ? 0 : Math.exp(-dt/220); E.vx *= f; E.vy *= f; } }
  else { const dl = (((t0+E.drift-W.lon0-E.lon)%360)+540)%360-180, dp = la-W.lat0-E.lat; E.lon += dl*kf(560); E.lat += dp*kf(560); far = Math.hypot(dl*Math.cos(la*Math.PI/180),dp)*111; }
  E.lat = cl(E.lat,-78-W.lat0,82-W.lat0); E.want = cl(E.want,240,GLOBAL); E.r = Math.exp(mix(Math.log(E.r),Math.log(Math.max(E.want,Math.min(GLOBAL,far*.6))),kf(480)));
  const close = p ? sm(Math.min(GLOBAL*.95,p.r*3.2),p.r*1.3,E.r) : 0; if (E.key !== key) { E.z += (0-E.z)*kf(140); if (E.z < .02) { E.key = key; E.z = 0; } } else E.z += (close-E.z)*kf(220);
  E.on = calm ? +(mode >= 1) : cl(E.on+(mode >= 1 ? dt/1900 : -dt/800)); Qn = V.frame(W.lon0+E.lon*k,W.lat0+E.lat*k);
}
// the part of the screen where a finger holds the globe: the disc itself, or all the land when it is close
const AIM = [[-82,14],[-38,20],[10,16],[24,10]];      // each step turns the Earth a little further, from the Americas to where most fires burn
let held2 = '';
// the key to the colours of the land, for the scenes where they say who keeps watch
const KEYED = {alone:() => 'off',all:() => 'own',net:() => step ? 'own' : 'off',state:() => crowd ? 'own' : 'off',planet:() => mode ? 'own' : ''}; let keyAt = '';
function legend(S) {
  const e = $('key'), f = S.t < .3 && !free && !eyeK && $('nav').hidden && KEYED[S.id], now = f ? f() : ''; if (!e.firstChild || e.lang !== L) { const t = (k,c,g,o) => `<span data-k="${k}" style="--c:var(--${c});--g:${g}"><i${o ? ' class="o"' : ''}></i>${C.key[k]}</span>`; e.lang = L; keyAt = ''; e.innerHTML = `<div>${t('none','w-none2','1/1')+t('off','w-own','1/2')+t('own','w-own','1/2')}</div><div>${t('none','w-none','1/1')+t('fire','fire','1/2',1)+t('sat','w-sat','2/1')+t('own','w-own','2/2')}</div>`; }
  const y = Math.round(wide ? vh-24 : S.top-16), k = [S.id in KEYED && f ? S.id : '',now,y,col].join(); if (k === keyAt) return; keyAt = k; e.style.transform = `translate(${wide ? col+8 : 0}px,${y}px)`; const g = S.id === 'planet';
  [...e.children].forEach((d,i) => { const on = !!f && g === !!i; d.classList.toggle('on',on); if (on) for (const s of d.children) s.classList.toggle('off',(s.dataset.k === 'own' || s.dataset.k === 'off') && s.dataset.k !== now); });
}
function hold(S) {
  const h = $('hand'), on = S.id === 'planet' && S.t < .3 && !free && !eyeK && V && K && $('nav').hidden; if (h.hidden === on) h.hidden = !on; if (!on) return;
  const full = E.r < GLOBAL*.62, rad = full ? 0 : Math.tan(Math.asin(Math.min(.98,RE/Math.hypot(K.eye[0],K.eye[1]+RE,K.eye[2]))))/Math.tan(FOV/2)*vh/2*1.06, x0 = wide ? col : 0, y1 = wide ? vh : S.top-16, b = full ? [x0,0,vw-x0,y1] : [Math.max(x0,S.R.x-rad),S.R.y-rad,0,0]; if (!full) { b[2] = Math.min(vw,S.R.x+rad)-b[0]; b[3] = Math.min(y1,S.R.y+rad)-b[1]; } const key = b.map(Math.round).join()+full; if (key === held2) return; held2 = key; Object.assign(h.style,{left:b[0]+'px',top:b[1]+'px',width:b[2]+'px',height:b[3]+'px',borderRadius:full ? 0 : rad+'px'});
}
const ywv = new Float32Array(10); let lastNow = 0;
const week = S => { const only = S.id === 'note'; for (let i=0;i<9;i++) { const g = only ? i === 6 : shown(i); ywv[i] = calm ? +g : ywv[i]+((g?1:0)-ywv[i])*k60*.7; } return ywv; };
// numbers that follow the scroll: the two engines on the curve, and how many fires are in sight by now
function live(S) {
  if (S.id === 'cmp') { const t = Math.round(S.m/SPAN*400)/4; if (t !== lastPlay) { const e = story.querySelector('.race'); e.style.setProperty('--t',t+'%'); e.classList.toggle('a',S.m >= D.arr); e.classList.toggle('b',S.m >= D.late); lastPlay = t; } }
  if (S.A.id === 'year' || S.B.id === 'year') skyline();
  if (S.id === 'state') { const a = C.sect[S.i].bars.map(x => Math.round(along(x[1],cl(S.mins,0,29)))), k = a.join(); if (k !== lastBars) { story.querySelectorAll('.kpis b').forEach((e,i) => { e.textContent = a[i]; }); lastBars = k; } }
}
// one blue bar for each fire, as tall as the cameras that had it in sight; one red dot for the alarm it became
let skyW = 0;
function skyline() {
  const e = story.querySelector('.skyline'), c = e.firstElementChild, w = e.clientWidth, h = e.clientHeight, F = D.w.year.fires, n = F.length, g = w/n, k = 'skl', v = mem[k] = calm || mem[k] == null ? fireN : mem[k]+(fireN-mem[k])*k60*1.6; if (!w) return;
  if (c.width !== Math.round(w*dpr)) { c.width = Math.round(w*dpr); c.height = Math.round(h*dpr); skyW = 0; } const key = v.toFixed(2)+T.civil+T.page; if (key === skyW) return; skyW = key;
  const x = c.getContext('2d'), base = h-20, top = D.w.year.most, px = v => Math.round(v*dpr)/dpr; x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,w,h);
  F.forEach((f,i) => { const d = Math.abs(i-v), on = cl(1-d), l = px(i*g), r = Math.max(l+1/dpr,px((i+1)*g-Math.min(1,g*.34))), y = Math.max(2,f[5]/top*(base-4)); x.globalAlpha = i <= v+.5 ? mix(.62,1,on) : .2; x.fillStyle = T.civil; x.beginPath(); x.roundRect(l-on*1.2,base-y,r-l+on*2.4,y,[Math.min(2,(r-l)/2),Math.min(2,(r-l)/2),0,0]); x.fill(); x.globalAlpha = i <= v+.5 ? 1 : .2; x.fillStyle = T.fire; x.beginPath(); x.arc((l+r)/2,base+10,mix(Math.min(1.5,g*.42),4.5,on),0,7); x.fill(); });
}
function tell() {                                             // the numbers and the name beside the chart
  const e = story.querySelector('.year'), s = C.sect[at_('year')], F = D.w.year.fires; if (!e || lastFire === fireN) return; lastFire = fireN; let t = 0; for (let i=0;i<=fireN;i++) t += F[i][5];
  const o = s.one(F[fireN]), q = e.querySelector('.one').children; e.querySelector('[data-sum]').textContent = s.big(t); e.querySelector('[data-alarms]').textContent = fireN+1; q[0].textContent = o[0]; q[1].textContent = o[1]; q[2].textContent = o[2]; e.querySelector('[data-alarms]').nextElementSibling.textContent = s.k[fireN ? 1 : 2];
  const k = e.querySelector('.skyline'); k.setAttribute('aria-valuenow',fireN+1); k.setAttribute('aria-valuetext',[o[0],s.clock[0](fireN),o[1],o[2]].filter(Boolean).join(', '));
}
// scrolling also moves the controls, until a finger does
function drive(S) {
  const here = S.id; if (here !== 'planet') E.free = false; if (held && held !== here || held === 'year' && !sky && Math.abs(story.scrollTop-heldY) > 40) held = ''; if (held === here) return;
  if (here === 'year') { const d = cl((S.q-.03)/.9)*365, F = D.w.year.fires; let i = 0; while (i < F.length-1 && F[i+1][4] <= d) i++; fireN = i; tell(); }
  if (here === 'same') pick('kind',Math.min(KINDS.length-1,Math.floor(cl((S.q-.04)/.88)*(KINDS.length-.01))),false);
  if (here === 'center') { const n = S.q < .24 ? 1 : S.q < .6 ? 2 : 3; if (n !== stepN) { stepN = n; [...story.querySelector('.center .rows').children].forEach((e,i) => e.classList.toggle('off',i >= n)); } }
  if (here === 'team') pick('dose',Math.min(4,Math.floor(cl((S.q-.06)/.8)*4.99)),false); if (here === 'plans') pick('plan',S.q > .5 ? 1 : 0,false); if (here === 'net') pick('step',Math.min(4,Math.floor(cl((S.q-.04)/.9)*4.99)),false); if (here === 'state') pick('crowd',S.q > .70 ? 2 : S.q > .42 ? 1 : 0,false); if (here === 'planet' && !place) pick('mode',S.q < .14 ? 0 : S.q < .40 ? 1 : S.q < .68 ? 2 : 3,false);
}
const say = () => [...story.querySelector('[data-swap=earth]').children].forEach((b,j) => b.classList.toggle('on',j === (told && place ? 3+place : mode)));
function pick(w,i,hand) {
  if (hand) held = S.id; const was = {dose,plan,step,mode,crowd,place,kind}[w]; if (w === 'place') told = i > 0; else if (w === 'mode' && hand) told = false; if (w === 'place') { E.free = false; E.vx = E.vy = 0; E.want = i ? D.places[C.sect[at_('planet')].place[i][0]].r : GLOBAL; } if (was === i) { if (hand && (w === 'mode' || w === 'place')) say(); return; } if (w === 'dose') dose = i; else if (w === 'kind') kind = i; else if (w === 'plan') plan = i; else if (w === 'step') step = i; else if (w === 'mode') mode = i; else if (w === 'crowd') crowd = i; else { place = i; if (i && mode < 3) pick('mode',3,false); }
  for (const e of story.querySelectorAll(`[data-seg=${w}]`)) { e.style.setProperty('--k',i); [...e.children].forEach((b,j) => b.setAttribute('aria-checked',j===i)); if (w === 'place' || w === 'kind') e.scrollTo({left:e.children[i].offsetLeft-e.offsetWidth/2+e.children[i].offsetWidth/2,behavior:calm?'auto':'smooth'}); }
  if (w === 'mode' || w === 'place') say();
  for (const p of story.querySelectorAll(`[data-swap=${w}]`)) [...p.children].forEach((b,j) => b.classList.toggle('on',j===i));
}
function decide(i) { choice = choice === i ? -1 : i; const s = C.sect.find(x => x.id === 'alarm'), b = story.querySelectorAll('[data-choice]'); b.forEach((x,j) => { x.classList.toggle('gone',choice >= 0 && choice !== j); x.innerHTML = choice === j ? CHECK+[s.no,s.yes][j][1] : [s.no,s.yes][j][0]; }); [...story.querySelector('[data-swap=ask]').children].forEach((p,j) => p.classList.toggle('on',j === choice+1)); }
// the corner opens into a list of places to go
function menu(v) { const n = $('nav'); if (n.hidden === !v) return; n.hidden = !v; $('here').setAttribute('aria-expanded',v); if (v) { let k = 0; C.nav.forEach(([id],i) => { if (at_(id) <= S.i) k = i; }); [...n.querySelectorAll('li button')].forEach((b,i) => i === k ? b.setAttribute('aria-current','true') : b.removeAttribute('aria-current')); if (keys) n.querySelector('button').focus({preventScroll:true}); } else if (keys) $('here').focus({preventScroll:true}); }
function look(k) { if (!W) return; eyeK = k; leaving = false; const t = C.eye(k,eyeOf(k)), e = $('eye'); e.querySelector('b').textContent = t[0]; e.querySelector('p span').textContent = t[1]; body.classList.add('away'); $('free').hidden = true; e.hidden = false; if (keys) e.querySelector('.x').focus({preventScroll:true}); }
function unlook() { leaving = true; $('eye').hidden = true; if (free) $('free').hidden = false; else { body.classList.remove('away'); story.focus({preventScroll:true}); } }
function roam(v) { if (v && !W) return; free = v; body.classList.toggle('away',v); $('free').hidden = !v; if (v) { orb = {az:.1,el:.8,z:1}; $('free').querySelector('input').value = freeM; } else story.focus({preventScroll:true}); }

// what really leaves the car: the smoke, cut out of its own picture
function crop() { const c = $('crop'), c2 = $('crop2'); if (!c || !W) return; const p = W.pane(192,192), ig = W.IG, K2 = W.camera({eye:seat('car'),tar:[ig[0],ig[1]+W.top(1)*.62,ig[2]],fov:.052,asp:1,near:.02}); p.paint(K2,{...ZERO,see:1,m:1.05,fogk:.02,haze:T.dayHaze,sky:T.daySky,dark:0,low:1,wood:1,cssH:192},6.5); const o = p.read(); for (const x of [c,c2]) if (x) x.getContext('2d').putImageData(o,0,0);  p.free(); KINDS.forEach(paste); }
const cuts = {}, paste = k => { const e = story.querySelector(`[data-crop=${k}]`); if (e && cuts[k]) e.getContext('2d').putImageData(cuts[k],0,0); };
// one picture a frame, once the scene that shows them is near
function cut() { const k = Math.abs(S.i-at_('same')) < 4 && KINDS.find(k => !cuts[k]); if (!k) return; const p = W.pane(192,192), ig = W.IG, sat = k === 'sat', v = sat ? null : eyeOf(k), m = sat ? SKY : v.m+.35, H = W.top(m), low = sat ? 0 : Math.min(H*.8,v.need/1000*EX), u = low/H, y = ig[1]+mix(low,H,.5-.34*u); p.paint(W.camera(sat ? {eye:[ig[0]-.02,60,ig[2]+5],tar:[ig[0]+.05,ig[1]+.04,ig[2]-.02],fov:.0062,asp:1,near:12} : {eye:seat(k),tar:[ig[0]+H*.10,y,ig[2]],fov:Math.max(.03,(H-low)*(1.5+1.1*u)/Math.hypot(...sub(seat(k),ig))),asp:1,near:.02}),{...ZERO,see:1,m,fogk:sat ? .001 : .02,haze:T.dayHaze,sky:T.daySky,dark:0,low:1,wood:1,cssH:192},6.5); cuts[k] = p.read(); p.free(); paste(k); }

// ---------------------------------------------------------------- hands
addEventListener('keydown',() => { keys = true; },true); addEventListener('pointerdown',() => { keys = false; },true);
document.addEventListener('click',e => { const b = e.target.closest('button'), n = $('nav'); if (b && b.id === 'here') return menu(n.hidden); if (!n.hidden && (!n.contains(e.target) || b)) { menu(false); if (!b || b.classList.contains('x')) return; } if (!b) return; const d = b.dataset; if (d.go) go(d.go); else if (d.own) { own[d.own] = !own[d.own]; mine(); } else if (d.day) { day = day === +d.day ? -1 : +d.day; mine(); } else if (d.eye) look(d.eye); else if (d.choice) decide(+d.choice); else if ('free' in d) roam(true); else if (b.parentNode.dataset.seg) pick(b.parentNode.dataset.seg,+d.i,true); else if (b.classList.contains('x')) b.parentNode.id === 'eye' ? unlook() : roam(false); });
addEventListener('keydown',e => { if (e.key === 'Escape') { if (!$('nav').hidden) menu(false); else if (eyeK) unlook(); else if (free) roam(false); } const r = e.target.closest && e.target.closest('[data-seg]'); if (r && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const n = r.children.length, i = ({dose,plan,step,mode,crowd,place,kind}[r.dataset.seg]+(e.key === 'ArrowRight'?1:n-1))%n; pick(r.dataset.seg,i,true); r.children[i].focus(); } });
$('free').querySelector('input').oninput = e => { freeM = +e.target.value; };
const keep = f => { dim = []; const i = S ? S.A ? scn.indexOf(S.A) : 0 : 0, o = off[i], r = o ? (story.scrollTop-o.top)/o.h : 0; f(); measure(); story.scrollTop = ys = off[i].top+r*off[i].h; lastClock = null; lastTop = ''; };
$('lang').onclick = () => { L = L === 'pt' ? 'en' : 'pt'; try { localStorage.setItem('lookout-lang',L); } catch(e) { } C = COPY(L); keep(page); for (const k in mem) if (k[0] === '@') delete mem[k]; if (eyeK) { const t = C.eye(eyeK,eyeOf(eyeK)); $('eye').querySelector('b').textContent = t[0]; $('eye').querySelector('p span').textContent = t[1]; } };
addEventListener('resize',() => keep(size)); if (document.fonts) document.fonts.ready.then(measure);
const along2 = e => { const k = story.querySelector('.skyline'), r = k.getBoundingClientRect(); held = 'year'; heldY = story.scrollTop; const i = Math.round(cl((e.clientX-r.left)/r.width)*(D.w.year.fires.length-1)); if (i !== fireN) { fireN = i; tell(); try { navigator.vibrate(3); } catch(x) { } } }; let sky = null;
story.addEventListener('pointerdown',e => { sky = e.target.closest('.skyline') && S.id === 'year' ? {x:e.clientX,on:false} : null; }); story.addEventListener('pointermove',e => { if (!sky || !(e.buttons || e.pointerType === 'touch')) return; if (Math.abs(e.clientX-sky.x) > 6) sky.on = true; if (sky.on) along2(e); }); story.addEventListener('pointerup',e => { if (sky) along2(e); sky = null; }); story.addEventListener('pointercancel',() => { sky = null; });
addEventListener('keydown',e => { const d = {ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key]; if (!d || !e.target.classList || !e.target.classList.contains('skyline')) return; e.preventDefault(); held = 'year'; heldY = story.scrollTop; fireN = cl(fireN+d,0,D.w.year.fires.length-1); tell(); });
// the globe under one finger turns any way; two fingers bring it closer. It goes on a little when let go, and stops
const hand = $('hand'), fing = new Map(); let gap = 0;
const grip = () => { const r = Math.exp(mix(Math.log(E.r),Math.log(GLOBAL),E.out)), d = Math.hypot(K.eye[0],K.eye[1]+RE,K.eye[2])-RE; return d*Math.tan(FOV/2)*2/vh/RE*180/Math.PI; };      // degrees of Earth under one pixel, in the middle
hand.addEventListener('pointerdown',e => { fing.set(e.pointerId,[e.clientX,e.clientY,e.timeStamp]); hand.setPointerCapture(e.pointerId); E.hand = true; E.vx = E.vy = 0; gap = 0; });
hand.addEventListener('pointermove',e => { const a = fing.get(e.pointerId); if (!a) return; const dx = e.clientX-a[0], dy = e.clientY-a[1], dt = Math.max(8,e.timeStamp-a[2]);
  if (fing.size === 1) { if (!dx && !dy) return; E.free = true; moved = performance.now(); const g = grip(), la = (W.lat0+E.lat)*Math.PI/180, x = -dx*g/Math.max(.25,Math.cos(la)), y = dy*g; E.lon += x; E.lat += y; E.vx = mix(E.vx,x/dt,.5); E.vy = mix(E.vy,y/dt,.5); }
  fing.set(e.pointerId,[e.clientX,e.clientY,e.timeStamp]); if (fing.size === 2) { const [p,q] = [...fing.values()], d = Math.hypot(p[0]-q[0],p[1]-q[1]); if (gap) { E.free = true; moved = performance.now(); E.want = cl(E.want*gap/d,240,GLOBAL); E.r = cl(E.r*gap/d,240,GLOBAL); } gap = d; } });
for (const n of ['pointerup','pointercancel']) hand.addEventListener(n,e => { const a = fing.get(e.pointerId); fing.delete(e.pointerId); gap = 0; if (!fing.size) { E.hand = false; if (a && e.timeStamp-a[2] > 80) E.vx = E.vy = 0; } });
hand.addEventListener('wheel',e => { if (e.ctrlKey) { e.preventDefault(); E.free = true; moved = performance.now(); E.want = cl(E.want*Math.exp(e.deltaY*.01),240,GLOBAL); } else story.scrollTop += e.deltaY; },{passive:false});
hand.addEventListener('keydown',e => { const d = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]; if (!d) return; e.preventDefault(); E.free = true; moved = performance.now(); const g = Math.min(12,grip()*60); E.lon += d[0]*g; E.lat += d[1]*g; });
addEventListener('gesturestart',e => { if (!hand.hidden) e.preventDefault(); },{passive:false});
// any other map turns when it is dragged sideways; scrolling on brings it back
let yo = null, yawY = 0; const turns = () => !S.A.eye && !S.A.earth && S.grid < .1 && !S.cover && S.t < .4 && W;
story.addEventListener('pointerdown',e => { yo = turns() && (wide ? e.clientX > col : e.clientY < S.top-8) && !e.target.closest('button,a,.chips,.skyline') ? {x:e.clientX,l:e.clientX,t:e.timeStamp,on:false} : null; if (yo) yawV = 0; });
story.addEventListener('pointermove',e => { if (!yo || !(e.buttons || e.pointerType === 'touch')) return; if (!yo.on && Math.abs(e.clientX-yo.x) > 6) { yo.on = true; yo.l = e.clientX; } if (!yo.on) return; const d = -(e.clientX-yo.l)*Math.PI/vw*1.1; yaw += d; yawV = mix(yawV,d/Math.max(8,e.timeStamp-yo.t),.5); yo.l = e.clientX; yo.t = e.timeStamp; yawY = story.scrollTop; moved = performance.now(); });
story.addEventListener('pointerup',e => { if (yo && e.timeStamp-yo.t > 80) yawV = 0; yo = null; }); story.addEventListener('pointercancel',() => { yo = null; yawV = 0; });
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
const g = document.createElement('script'); g.src = 'ground.js'; g.onload = async () => { const w = await World(gcv); if (!w) { const p = document.createElement('p'); p.className = 'gap small'; p.textContent = C.flat; secs[0].querySelector('p').after(p); measure(); window.__ready = -1; return; } engL = w.line(D.eng,2); routeL = D.st.map(s => w.line(s.r,4)); walkL = w.line(D.walk.path,3); W = w; W.size(); root.classList.add('ready'); crop(); window.__ready = 1; const g3 = document.createElement('script'); g3.src = 'earth.js'; g3.onload = async () => { V = await Wide(W); mine(); window.__ready = 2; }; body.append(g3); }; body.append(g);
window.__L = {E,get yaw() { return yaw; },go,at:at_,look,unlook,roam,pick,decide,get S() { return S; },get off() { return off; },set scale(v) { scale = v; size(); },story};
})();
