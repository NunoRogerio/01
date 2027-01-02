'use strict';
// The story: what each scene looks at, what the words say, and how scrolling turns into time.
(() => {
const $ = i => document.getElementById(i), story = $('story'), root = document.documentElement, body = document.body;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, FOV = .62, ids = i => C.sect[i].id;
let L = 'en'; try { L = localStorage.getItem('lookout-lang') || ((navigator.language||'').startsWith('pt') ? 'pt' : 'en'); } catch(e) { }
let C = COPY(L), stepN = 0, choice = -1, dose = 0, plan = 0, step = 0, mode = 0, crowd = 0, place = 0, kind = 0, fireN = 0, told = false, tier = 2, part = 0, day = -1, held = '', W = null, V = null; const own = {car:true,phone:true,helmet:true}, at_ = id => C.sect.findIndex(s => s.id === id);

// ---------------------------------------------------------------- the page
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" style="display:inline-block;vertical-align:-6px;margin-right:8px"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const par = (s,c='') => `<p${c?` class="${c}"`:''}>${tie(s)}</p>`, list = (a,c='') => `<ul class="rows${c}">${a.map(r => `<li>${r.length > 2 ? `<i>${r[0]}</i>` : ''}<strong>${tie(r[r.length-2])}</strong><span>${tie(r[r.length-1])}</span></li>`).join('')}</ul>`;
const seg = (id,label,a,k) => `<div class="seg" role="radiogroup" aria-label="${label}" data-seg="${id}" style="--n:${a.length};--k:${k}">${a.map((x,i) => `<button type="button" role="radio" aria-checked="${i===k}" data-i="${i}">${x}</button>`).join('')}</div>`;
const swap = (id,a,k,c='',live=' aria-live="polite"') => `<div class="swap ${c}" data-swap="${id}"${live}>${a.map((x,i) => x.replace(/^<(\w+)( class="([^"]*)")?/,(_,t,__,c2) => `<${t} class="${c2||''}${i===k?' on':''}"`)).join('')}</div>`;
const tab = (id,label,a,k) => `<div class="chips" role="radiogroup" aria-label="${label}" data-seg="${id}">${a.map((x,i) => `<button type="button" role="radio" class="pill" aria-checked="${i===k}" data-i="${i}">${x}</button>`).join('')}</div>`;
const push = (x,go) => `<${go ? `button type="button" data-go="${go}"` : `div role="img" aria-label="${x.join('. ')}"`} class="push"><span>${x[0]}</span><strong class="t">${x[1]}</strong><span>${tie(x[2])}</span></${go ? 'button' : 'div'}>`;
const bars = a => { const mx = Math.max(...a.map(x => x[1])); return `<div class="bars">${a.map(x => `<div class="k${x[3]}"><span>${x[0]}</span><strong>${x[2]}</strong><i style="width:${(x[1]/mx*100).toFixed(1)}%"></i></div>`).join('')}</div>`; };
const choose = s => `<div class="choose">${[s.no,s.yes].map((x,i) => `<button type="button" class="pill${i?' pri':''}${choice >= 0 && choice !== i ? ' gone' : ''}" data-choice="${i}">${choice === i ? CHECK+x[1] : x[0]}</button>`).join('')}</div>`;
const say2 = s => swap('at_'+s.id,s.out.map(x => par(x)),0);
// the minutes: one hour of this fire, then columns from real ones, then the goal
function minutes(s) {
  const K = D.yr.k.portugal, H = m => (m/60*100).toFixed(2), cols = s.bins[1].map(() => `<div><span><i class="a"><b></b></i><i class="b"><b></b></i></span><em></em></div>`).join('');
  return `<div class="swap min" data-min><div class="hour"><p class="small">${s.line[3]}</p><div><i style="width:0"></i>${[[D.arr,s.line[0],'with'],[D.late,s.line[1],'late'],[ten(),s.line[2],'mark']].map(x => `<span class="${x[2]}" style="left:${H(x[0])}%"><b>${Math.round(x[0])}</b>${x[1]}</span>`).join('')}</div></div><div class="colm"><p class="small" data-y>${s.y[0]}</p><div class="cols">${cols}</div><p class="small" data-x></p><p class="small ab"><span><i class="a"></i>${s.kind[0]}</span><span><i class="b"></i>${s.kind[1]}</span></p></div><div class="goal">${s.goal.map(g => `<p class="small">${g[0]}</p><div class="bars">${g[1].slice(0,2).map((x,i) => `<div class="k${i}"><span>${[s.now,s.with][i]}</span><strong>${x[1]}</strong><i style="width:${x[0].toFixed(1)}%"></i></div>`).join('')}</div>`).join('')}</div></div>`;
}
// where the minutes of a typical fire go: the same bar twice, and the one part that Lookout takes out
function phases(s) {
  const P = D.yr.m.phase, all = P.alert[0]+P.roll+P.drive, w = x => (x/all*100).toFixed(2)+'%', box = (c,x,t,n) => `<i class="${c}" style="--w:${w(x)}"><span>${t}</span><b>${n} min</b></i>`, rest = box('go',P.roll,s.part[1],Math.round(P.roll))+box('ro',P.drive,s.part[2],Math.round(P.drive)), row = (c,t,n,h) => `<div class="${c}"><p><span>${t}</span><b>${Math.round(n)} min</b></p><div>${h}</div></div>`;
  return `<div class="phase">${row('now',s.now,all,box('un',P.alert[0],s.part[0],Math.round(P.alert[0]))+rest)}${row('with',s.with,P.alert[1]+P.roll+P.drive,`<i class="al" style="--w:${w(P.alert[1])};--w0:${w(P.alert[0])}"></i>`+rest+`<i class="won" style="--w:${w(P.alert[0]-P.alert[1])}"><b>${Math.round(P.alert[0]-P.alert[1])} min</b><span>${s.won}</span></i>`)}<p class="small">${s.alert}</p></div>`;
}
// how many fires burn far from people in each place, and how many of those an airliner would have passed
const far = s => `<div class="far"><p class="small">${s.of}</p>${s.rows.map(([n,a,b]) => `<div><span>${n}</span><i style="--a:${a}%;--b:${b}%"><i></i></i><b><em>${b} ${s.word} </em>${a}</b></div>`).join('')}<p class="small ab"><span><i></i>${s.kind[0]}</span><span><i class="w"></i>${s.kind[1]}</span></p></div><p class="small gap">${s.note}</p>`;
const ten = () => { let m = 0; while (along(D.ac,m) < 10) m += .1; return m; };
function measureUp() {                                        // what the columns say in each step
  const e = story.querySelector('[data-min]'); if (!e) return; const s = C.sect[at_('first')], K = D.yr.k.portugal, k = part === 0 ? 0 : part === 4 ? 2 : 1; [...e.children].forEach((x,i) => x.classList.toggle('on',i === k)); if (k !== 1) return;
  const f = part === 3 ? 'h6' : 'ha10', two = part > 1, A = two ? K.mild[f] : D.yr.k.found.ac10, B = two ? K.extreme[f] : [], top = Math.max(...A,...B)*1.18, q = x => C.num1(x); e.querySelector('[data-y]').textContent = s.y[part-1]; e.querySelector('[data-x]').textContent = s.x[+two]; e.querySelector('.colm').classList.toggle('two',two);
  [...e.querySelectorAll('.cols>div')].forEach((c,i) => { const [a,b] = c.querySelectorAll('span>i'), has = i < A.length; c.classList.toggle('none',!has); a.style.height = (has ? A[i] : 0)/top*100+'%'; b.style.height = (two ? B[i] : 0)/top*100+'%'; if (has) a.firstChild.textContent = q(A[i]); if (two) b.firstChild.textContent = q(B[i]); c.lastChild.textContent = s.bins[+two][i]||''; });
}
// a year, month by month: what burned, and what would have
function months(s) {
  const M = D.yr.m, top = Math.max(...M.km), h = a => (a/top*100).toFixed(1);
  return timeline('months',s,s.ini.map((x,i) => `<b><i style="height:${h(M.km[i])}%"></i><i class="w" style="height:${h(M.w.near.km[i])}%"></i></b>`))+`<div class="table three" role="table"><div role="row"><span></span><b role="columnheader"><i class="sw"></i>${s.now}</b><b role="columnheader">${s.with}</b><b role="columnheader"><i class="sw w"></i>${s.near}</b></div>${s.rows.map(r => `<div role="row"><span role="rowheader">${r}</span><span role="cell"></span><strong role="cell"></strong><strong role="cell"></strong></div>`).join('')}</div><p class="gap small" data-say></p>`;
}
const MD = [0,31,59,90,120,151,181,212,243,273,304,334,365], monthDays = () => { const Y = YEAR.months, m = YM.on, u = Y.t-Math.floor(Y.t); return m > 11 ? [0,366,400] : [MD[m]-.3,MD[m+1]-.7,Y.on && !grab ? MD[m]+u*1.35*(MD[m+1]-MD[m]+2) : 400]; };      // the fires of a month light up day by day
function setMonth(i) {
  YM.on = i; const e = story.querySelector('.months'); if (!e) return; const s = C.sect[at_('months')], V3 = [0,1,2].map(k => s.val(i,k)); [...e.querySelectorAll('.table>div')].slice(1).forEach((r,j) => [...r.children].slice(1).forEach((c,k) => { c.textContent = V3[k][j]; })); e.querySelector('[data-say]').innerHTML = tie(s.say(i));
}
// a year to move through, the same piece for California and for the planet: it goes by itself, round and round, until it is paused or a finger takes it
const YEAR = {months:{n:13,t:0,on:true},planet:{n:12,t:6,on:true}}; let grab = null;
const timeline = (id,s,bars) => `<div class="time" data-time="${id}"><button type="button" class="round" data-play="${id}"><svg class="pa" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg><svg class="pl" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6v12L18 12z"/></svg></button><div class="rail" role="slider" tabindex="0" aria-label="${s.label}" aria-valuemin="1" aria-valuemax="${YEAR[id].n}"><em><i></i></em>${[...s.ini,...(YEAR[id].n > 12 ? [s.all] : [])].map((x,i) => `<span>${bars ? bars[i]||'<b></b>' : ''}<u>${x}</u></span>`).join('')}<i class="knob"></i></div></div>`;
function years(id,dt,kf) {
  const Y = YEAR[id], mine = grab && grab.id === id && grab.on, e = Y.e||(Y.e = story.querySelector(`[data-time=${id}]`)); if (!e) return; const r = e.lastElementChild;
  if (Y.on && !mine) Y.t = (Y.t+dt/(Y.t >= 12 ? 7000 : 2100))%Y.n; const i = Math.floor(Y.t);
  if (!Y.x) { const c = [...r.querySelectorAll('span')]; Y.w = r.offsetWidth; Y.x = [...c.map(x => x.offsetLeft),c.at(-1).offsetLeft+c.at(-1).offsetWidth]; if (!Y.w) { Y.x = null; return; } Y.p = null; }
  const to = i > 11 ? (Y.x[12]+Y.x[13])/2 : mix(Y.x[i],Y.x[i+1],Y.t-i); Y.p = Y.p == null ? to : Y.p+(to-Y.p)*(mine ? 1 : kf(110)); const k = Y.p.toFixed(1); if (k !== Y.k) { Y.k = k; r.lastElementChild.style.transform = `translateX(${k}px)`; r.firstElementChild.firstElementChild.style.transform = `scaleX(${(Y.p/Y.w).toFixed(4)})`; }
  if (i !== Y.i) { Y.i = i; r.querySelectorAll('span').forEach((x,j) => x.classList.toggle('on',j === i)); r.setAttribute('aria-valuenow',i+1); r.setAttribute('aria-valuetext',C.sect[at_('months')].mon[i]||'2026'); if (id === 'months') setMonth(i); if (mine) haptic(); }
  if (Y.was !== Y.on) { Y.was = Y.on; const b = e.firstElementChild; b.classList.toggle('on',Y.on); b.setAttribute('aria-label',C.lab.play[+!Y.on]); }
}
const scrub = (id,x) => { const Y = YEAR[id]; if (!Y.x) return; const q = x-Y.e.lastElementChild.getBoundingClientRect().left, i = Math.max(0,Y.x.findLastIndex(v => v <= q)), k = Math.min(Y.n-1,i); Y.on = false; Y.t = k+cl((q-Y.x[k])/(Y.x[k+1]-Y.x[k]),0,.999); };
const inner = s => ({
  title:() => `<div class="acts"><button type="button" class="pill" data-go="gap">${s.sum}</button><button type="button" class="pill pri" data-go="inside">${s.start}</button></div>`,
  inside:() => `<p class="alt">${s.alt}</p>`,
  level:() => swap('tier',s.push.map(x => `<div class="">${push(x)}</div>`),tier)+seg('tier',s.label,s.steps.map((x,i) => `<i class="l${i}"></i>${x}`),tier)+swap('tier',s.out.map(x => par(x)),tier,'gap'),
  rider:() => say2(s),
  turn:() => say2(s),
  gap:() => say2(s)+phases(s),
  fly:() => say2(s)+far(s),
  car:() => say2(s)+`<div class="sent"><canvas id="crop" width="192" height="192" aria-hidden="true"></canvas><div><strong>${s.sent[0]}</strong>${s.sent[1].join('<br>')}</div></div>${par(s.after,'gap small')}`,
  same:() => tab('kind',s.label,s.kinds.map(x => x[1]),kind)+`<div class="sent msg">${swap('kind',s.kinds.map(x => `<canvas class="" data-crop="${x[0]}" width="192" height="192" aria-hidden="true"></canvas>`),kind,'','')}<dl>${s.field.map((f,i) => `<div><dt>${f}</dt>${swap('kind',s.kinds.map(x => `<dd class="">${x[2+i]}</dd>`),kind)}</div>`).join('')}</dl></div>`,
  center:() => list(s.steps)+par(s.after,'gap'),
  alarm:() => swap('ask',[par(s.ask),par(s.no[2]),par(s.yes[2])],choice+1)+list(s.facts)+choose(s),
  team:() => seg('dose',s.dose,[1,2,3,4,5],dose)+swap('dose',s.out.map(x => par(x)),dose,'gap'),
  plans:() => seg('plan',s.h2,s.pick,plan)+swap('plan',s.plan.map(x => list(x)),plan)+par(s.after,'gap small'),
  stay:() => list(s.lces,' lead big'),
  order:() => push(s.push),
  cmp:() => say2(s)+race(s)+`<div class="table" role="table"><div role="row"><span></span><b role="columnheader">${s.now}</b><b role="columnheader">${s.with}</b></div>${s.table.map(r => `<div role="row"><span role="rowheader">${r[0]}</span><span role="cell">${r[1]}</span><strong role="cell">${r[2]}</strong></div>`).join('')}</div>`,
  note:() => push(s.push,'me'),
  me:() => app(s),
  net:() => seg('step',s.label,s.steps,step)+swap('step',s.out.map(x => par(x)),step,'gap'),
first:() => swap('part',s.out.map(x => par(x)),part)+minutes(s)+seg('part',s.label,s.steps,part),
  months:() => months(s),
  state:() => seg('crowd',s.label,s.bars.map(x => `<b>0</b><span>${x[0]}</span>`),crowd).replace('class="seg"','class="seg kpis"')+swap('crowd',s.bars.map(x => par(x[2])),crowd,'gap'),
  planet:() => swap('earth',[...s.out,...s.place.slice(1).map(x => x[2])].map(x => par(x)),told && place ? 3+place : mode)+timeline('planet',C.sect[at_('months')])+seg('mode',s.label,s.mode,mode)+tab('place',s.where,s.place.map(x => x[1]),place),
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
  return `<div class="sheet"><p>Lookout</p><h2>${tie(s.h2)}</h2><p class="small">${tie(s.sub)}</p><div class="card risk"><i class="l1"></i><div><strong>${s.risk[0]}</strong><span>${tie(s.risk[1])}</span></div></div><div class="card hero"><span>${s.hero[0]}</span><strong>${s.hero[1]}</strong>${bars(s.hero[2])}<p class="small">${tie(s.hero[3])}</p></div><div class="two">${k}</div>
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
  story.innerHTML = C.sect.map(s => { const p = (s.p||[]).map(x => par(x)).join(''), x = inner(s), h = s.id === 'me' ? '' : s.h1 ? `<h1>${tie(s.h1)}</h1>` : `<h2>${tie(s.h2)}${s.tag ? ` <span class="tag">${s.tag}</span>` : ''}</h2>`, eye = s.eye ? `<div class="acts"><button type="button" class="pill" data-eye="${s.eye}">${s.eyeT}</button></div>` : '';
    return `<section class="sc ${s.id}${s.tall?' tall':''}"${s.tall?'':` style="height:${n_(s.id)*100}svh"`}><div class="in">${h}${s.id === 'order' || s.id === 'note' ? x+p.replace('<p','<p class="gap"') : p+x}${eye}</div>${s.tall ? '' : Array.from({length:n_(s.id)},(_,k) => `<i class="stop" style="top:${k*100}svh"></i>`).join('')}</section>`; }).join('');
  $('here').setAttribute('aria-label',C.menu); $('hand').setAttribute('aria-label',C.globe); $('nav').firstElementChild.innerHTML = C.nav.map(([k,t]) => `<li><button type="button" data-go="${k}">${t}</button></li>`).join('');
  $('free').firstElementChild.innerHTML = ['lick',...D.eyes.map(e => e.k)].map(k => `<button type="button" class="pill" data-eye="${k}">${C.names[k]}</button>`).join('');
  stepN = 0; lastBars = ''; crop(); mine(); measureUp(); for (const Y of Object.values(YEAR)) { Y.e = Y.x = Y.k = Y.was = null; Y.i = -1; } $('bar').innerHTML = PARTS.map(a => `<i style="flex:${a.reduce((n,k) => n+n_(k),0)}"><b></b></i>`).join('');
}
let lastBars = '', lastPlay = -1, lastApp = false, heldY = 0, hereW = 150;
// how many steps each scene has; one gesture is one step. Scenes of one step play by themselves, once, when they are reached (PLAY, in seconds)
const STEPS = {fly:2,gap:2,car:2,rider:2,center:3,plans:2,roll:2,turn:3,cmp:2,first:5,net:5,state:3,planet:4,level:1}, n_ = id => STEPS[id]||1, PLAY = {start:2.4,alone:3.2,all:3.2,order:4,way:1.5,stay:1.5,months:1}, FILM = {roll:3,turn:2.4,cmp:3,way:2.6};
const PARTS = [['title','inside','level'],['start','alone','all'],['car','rider','same'],['center','alarm','team','plans'],['roll','way','gust','stay','order','turn'],['note','me'],['gap','cmp','first'],['net','state','months','planet','fly','end']];

// ---------------------------------------------------------------- the scenes: where we look (c, r: what must fit, in km), when (m, minutes), and what shows
const A1 = D.arr, SM = D.sensM;
const SCENE = {
  title:{c:[-121.6418,37.3420],r:.64,az:-1.3,el:.22,turn:.1,ghost:.08},
  inside:{c:[-121.640,37.346],r:5.2,az:-.75,el:.26,grid:1},
  level:{under:1,c:[-119.35,37.22],r:475,az:0,el:1.22,wide:1,see:0,warn:1,turn:0},
  start:{c:[-121.6065,37.3565],r:1.25,az:.35,el:.5,m:[0,.8],see:0,a:2},
  alone:{c:[-121.626,37.352],r:4.6,az:.5,el:.55,m:[.8,.8],see:0,wa:1,a:q => mix(2,60,sm(0,.9,q)),b:2},
  all:{c:[-121.640,37.352],r:6.2,az:.35,el:.6,m:[.8,.8],see:0,wb:1,b:q => mix(2,60,sm(0,.9,q)),net:1},
  car:{c:[-121.6065,37.3565],r:1,az:0,el:.4,m:[.9,1]},
  rider:{c:[-121.5965,37.3556],r:1.35,az:-.28,el:.62,m:[1.5,1.7]},
  same:{c:[-121.648,37.3435],r:6.2,az:0,el:.86,m:[3.4,3.5],turn:0},
  center:{c:[-121.628,37.352],r:4.5,az:0,el:1.15,m:[3.5,5.9],ink:1,turn:0},
  alarm:{c:[-121.6025,37.3555],r:.95,az:-.1,el:.85,m:[6,6],i1:A1,i2:D.dec+60,iq:0,iso:1},
  team:{c:[-121.655,37.337],r:14.5,az:0,el:.95,m:[6,6.4],routes:1,turn:0},
  plans:{c:[-121.6205,37.3500],r:2.45,az:.05,el:.95,m:[6.4,6.9],i1:60,i2:120,iso:1,turn:.05},
  roll:{c:[-121.639,37.3375],r:3.9,az:.25,el:.66,m:[7,20.4]},
  way:{c:[-121.6062,37.3550],r:.62,az:-.5,el:.6,m:[A1,A1+.5],walk:1},
  gust:{c:[-121.5850,37.3785],r:2.95,az:.25,el:.82,m:[SM,28.6],gust:1},
  stay:{c:[-121.6090,37.3510],r:2.05,az:-.05,el:.66,m:[28.7,29],gust:0},
  order:{c:[-121.6115,37.3516],r:.95,az:.1,el:.62,m:[29,34]},
  turn:{c:[-121.6085,37.3538],r:1.05,az:.25,el:.66,m:[D.walk.meet,57.4],walk:1,turn:.25},
  gap:{c:[-121.620,37.352],r:3.1,az:.35,el:.6,m:[1.4,1.4],see:0,wb:q => q,b:q => mix(2,60,sm(.3,1,q)),net:q => q,turn:.1},
  cmp:{c:[-121.6385,37.3385],r:4.0,az:.25,el:.74,m:[A1,D.late],turn:0},
  first:{c:[-121.6050,37.3585],r:.50,az:.2,el:.95,m:[0,0],when:(q,p) => mix(0,D.late,sm(0,1,p))+mix(0,8,sm(0,.25,q)),iso:(q,p) => sm(.5,.8,p),i1:ten(),i2:ten(),turn:0},
  note:{c:[-121.690,37.325],r:23,az:-.1,el:.92,you:1,see:0,turn:.1},
  me:{c:[-121.690,37.335],r:21,az:0,el:.98,you:1,see:0,turn:0},
  net:{under:.7,c:[-121.705,37.360],wc:[-121.790,37.360],r:32,az:0,el:.98,wide:1,see:0,turn:0},
  months:{under:1,c:[-119.35,37.22],r:475,az:0,el:1.22,wide:1,see:0,embers:1,year:1,turn:0},
  state:{under:1,c:[-119.35,37.22],r:475,az:0,el:1.22,wide:1,see:0,mins:(q,p) => mix(.5,5,sm(0,1,p)),embers:1,turn:0},
  planet:{key:30,under:.45,earth:1,c:[0,0],r:GLOBAL,az:0,el:1.5,wide:1,see:0,globe:1,turn:0},
  fly:{key:30,under:.45,earth:1,c:[0,0],r:GLOBAL,az:0,el:1.5,wide:1,see:0,globe:1,turn:0},
  end:{c:[-121.6415,37.3420],r:.95,az:1.42,el:.25,net:1,ghost:.08}
};
const ZERO = {full:0,ghost:.38,see:1,a:60,b:60,wa:0,wb:0,ink:0,grid:0,net:0,i1:60,i2:60,iq:0,iso:0,routes:0,walk:0,gust:0,wide:0,you:0,mins:5,embers:0,globe:0,warn:0,year:0}, KEYS = Object.keys(ZERO);
const scn = C.sect.map(s => ({m:[0,0],turn:.12,...ZERO,...SCENE[s.id],id:s.id})), val = (s,k,q,p=0) => typeof s[k] === 'function' ? s[k](q,p) : s[k];
const played = scn.map(() => 0);                                 // how far each scene has played by itself

// ---------------------------------------------------------------- sizes
let secs = [], dim = [], col = 0, vw = 1, vh = 1, head = 88, wide = false, off = [], tops = [], dpr = 1, scale = 1, hole = null;
const gcv = $('gl'), ocv = $('ov'), g2 = ocv.getContext('2d');
function size() { vw = innerWidth; vh = innerHeight; wide = vw >= 900 || vw >= 600 && vh <= 560; dpr = Math.min(2,devicePixelRatio||1); gcv.width = Math.round(vw*dpr*scale); gcv.height = Math.round(vh*dpr*scale); ocv.width = vw*dpr; ocv.height = vh*dpr; if (W) W.size(); dropPanes(); }
function measure() { off = [...story.children].map((e,i) => ({top:e.offsetTop,h:e.offsetHeight,text:e.firstElementChild.firstElementChild.offsetTop,me:ids(i) === 'me'})); const ho = $('hole'); hole = ho && ho.offsetHeight ? {y:ho.offsetTop,h:ho.offsetHeight-16,w:ho.offsetWidth-32,x:ho.getBoundingClientRect().left+ho.offsetWidth/2} : null; secs = [...story.children].map(e => e.firstElementChild); col = wide ? secs[0].offsetWidth : 0; off.forEach((o,i) => { o.open = wide ? vh : o.me ? vh+96 : o.text-8; if (tops[i] == null) tops[i] = o.open; }); }
const go = id => { const i = at_(id), y = off[i].me ? off[i].top+Math.max(0,off[i].text-(wide ? 120 : vh*.2)) : off[i].top, far = Math.abs(y-story.scrollTop) > vh*3; if (!far || calm) return story.scrollTo({top:y,behavior:calm ? 'auto' : 'smooth'}); body.classList.add('cut'); setTimeout(() => { story.scrollTo({top:y,behavior:'auto'}); ys = yf = y; vs = 0; setTimeout(() => body.classList.remove('cut'),90); },240); };      // near: the film runs there. Far: it dissolves
// the part of the screen the words leave to the land; in the driver's app, the land above the sheet and then the window in it
const open = (top,under=0) => { top -= under*40; return wide ? {x:(col+vw)/2,y:vh/2,w:(vw-col)*.979,h:.8*vh} : {x:vw/2,y:(mix(head*.55,head,under)+top)/2,w:vw,h:Math.max(.12*vh,top-mix(head*.5,head,under))}; };
function openAt(i,y,top) { const o = off[i]; if (!o.me || wide) return open(top-(wide ? 0 : scn[i].key||0),scn[i].under); const t = o.top+o.text-y; if (t > head || !hole) return open(Math.max(head+60,Math.min(t-16,vh*.8))); return {x:hole.x,y:o.top+hole.y+hole.h/2-y,w:hole.w,h:hole.h}; }

// ---------------------------------------------------------------- scroll to state
function read(y) {
  const n = scn.length; let i = 0; while (i < n-1 && y >= off[i].top+off[i].h) i++;
  const o = off[i], last = i === n-1, p = (y-o.top)/o.h, dw = last ? 1 : Math.max(.05,(o.h-vh)/o.h), q = cl(last ? (y-o.top)/vh : p/dw), t = last ? 0 : sm(dw,dw+(1-dw)*.94,p), A = scn[i], B = scn[Math.min(n-1,i+1)], one = n_(A.id) === 1 && !o.me && !last, pl = played[i], Q = one ? pl : q, S = {A,B,t,q,p:pl,at:i,u:last ? 0 : cl((p-dw)/(1-dw)),i:t < .5 ? i : i+1};
  for (const k of KEYS) S[k] = mix(val(A,k,Q,pl),val(B,k,0,0),t); const Ra = openAt(i,y,last ? Math.max(0,tops[i]-(y-o.top)) : tops[i]), Rb = openAt(Math.min(n-1,i+1),y,tops[Math.min(n-1,i+1)]); S.R = {}; for (const k in Ra) S.R[k] = mix(Ra[k],Rb[k],t);
  S.cover = (o.me || last && wide) && o.top+o.text-y < (wide ? 96 : head-8) && (last || o.top+o.h-y > head); S.blind = o.me && !wide && o.top+o.text-y < 0 && !(hole && o.top+hole.y-y < vh);
  S.m = mix(A.when ? A.when(Q,pl) : mix(A.m[0],A.m[1],Q),B.m[0],t); S.id = ids(S.i); S.q = t < .5 ? Q : 0; S.qa = Q; S.frame = last ? Math.max(0,tops[i]-(y-o.top)) : mix(tops[i],tops[i+1],t);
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
const ASIDE = {car:[.5,.16],moto:[.78,.3],phone:[-.62,.16],hiker:[-.72,.1],drone:[-.5,-.22],plane:[-.25,-.34]};      // while the thing stands in front, the smoke moves to the side its lens is on: parts of half the picture, across and up
const through = (k,tar,back=0) => { if (k === 'sat') return {eye:[W.IG[0]-1.6,9.5,W.IG[2]+5.2],tar:[W.IG[0],W.IG[1],W.IG[2]-.9],fov:.62,near:.2}; const e = seat(k), t = tar||[W.IG[0],W.IG[1]+.03,W.IG[2]], v = sub(t,e), d = Math.hypot(v[0],v[2]), q = ASIDE[k]||[0,0], f = LENS[k]*Math.PI/180*(vw < vh ? 1.25 : .8)*mix(1,1.35,back), hw = Math.atan(Math.tan(f/2)*(wide ? (vw-col)/vh : vw/vh)), a = Math.atan2(v[0],-v[2])+q[0]*back*hw, u = Math.atan2(v[1],d)-q[1]*back*f/2; return {eye:e,tar:[e[0]+Math.sin(a)*d,e[1]+Math.tan(u)*d,e[2]-Math.cos(a)*d],fov:f,near:.004}; };
// which camera a scene looks through, how much (0 is the land from above), and how far back from the glass
const glass = (s,q) => s.id === 'car' ? {k:'car',w:1,back:1-sm(.05,.95,q)} : s.id === 'rider' ? {k:'moto',w:1-sm(.1,1,q),back:1} : s.id === 'same' ? {k:KINDS[kind],w:1,back:1,was:KINDS[was],f:turned} : null;
let was = 0, turned = 1;
const blend = (a,b,t) => { const e = sm(0,1,t), d = Math.hypot(...sub(a.eye,b.eye)), eye = mix3(a.eye,b.eye,e); eye[1] += Math.sin(Math.PI*e)*Math.min(.5,d*.12); return {eye,tar:mix3(a.tar,b.tar,sm(0,.9,t)),fov:Math.exp(mix(Math.log(a.fov),Math.log(b.fov),e)),near:e < .02 ? a.near : e > .98 ? b.near : Math.min(a.near,b.near)*1.5}; };
const spot = (s,q) => { if (!s.earth) return {c:W.at(...(wide && s.wc || s.c)),r:s.r,r0:s.r,az:s.az+(q-.5)*s.turn+yaw,el:s.el}; const r = Math.exp(mix(Math.log(E.r),Math.log(GLOBAL),E.out)); return {c:[0,-RE*(r/GLOBAL)**2,0],r,r0:s.r,az:s.az,el:s.el}; };
function view(S) {
  const {A,B,t} = S; E.out = A.earth ? sm(0,.25,t) : B.earth ? 1-sm(.7,1,t) : 1; const a = spot(A,S.qa), b = spot(B,0);
  const ga = glass(A,S.qa), gb = glass(B,0); S.glass = mix(ga ? ga.w : 0,gb ? gb.w : 0,t); if (!ga && !gb || !t && !ga) { const far = Math.hypot(a.c[0]-b.c[0],a.c[2]-b.c[2])/(a.r+b.r), r = Math.exp(mix(Math.log(a.r),Math.log(b.r),t)), big = Math.max(a.r/b.r,b.r/a.r) > 4; S.rad = Math.exp(mix(Math.log(a.r0),Math.log(b.r0),t)); const u = big ? (r-a.r)/(b.r-a.r) : t; return orbit({c:mix3(a.c,b.c,u),r:big ? r : r*(1+Math.sin(Math.PI*t)*Math.min(.9,far*.35)),az:mix(a.az,b.az,t),el:mix(a.el,b.el,t)},S.R); }      // from a hillside to the planet: size changes by steps of ten, place follows size
  const one = (g,o) => { if (!g) return orbit(o,S.R); const v = g.f < 1 ? blend(through(g.was,null,g.back),through(g.k,null,g.back),sm(0,1,g.f)) : through(g.k,null,g.back); return g.w > .999 ? v : blend(orbit(o,S.R),v,g.w); }, ca = one(ga,a); return t ? blend(ca,one(gb,b),t) : ca;
}

// ---------------------------------------------------------------- seven things with a camera, each over what it sees: small windows in the second scene
const VIEWS = KINDS; let panes = [], turnOf = 0;
const dropPanes = () => { panes.forEach(p => p.free()); panes = []; };
// the car takes two places, the others one
function paneBox(i,top) { const g = 16, low = vh <= 560, n = wide ? 4 : 2, rows = wide ? 2 : 4, x0 = wide ? col+(low ? 16 : 32) : 16, x1 = vw-(wide && !low ? 96 : 16), y0 = wide ? (low ? 72 : vh*.14) : head, y1 = wide ? vh*(low ? .94 : .86) : Math.max(head+80,top-24), w = (x1-x0-g*(n-1))/n, h = (y1-y0-g*(rows-1))/rows, k = i ? i+1 : 0; return [x0+(k%n)*(w+g),y0+((k/n)|0)*(h+g),i ? w : w*2+g,h]; }
const paneCam = (k,now) => { const c = through(k,null,1); return {...c,fov:k === 'sat' ? .5 : Math.min(.9,c.fov*1.5)}; };
function cast(S,gr) { const e = $('cast0'); if (!THINGS || !e) return; const on = gr > .02; if (e.hidden === on) e.hidden = !on; if (!on) return; e.style.opacity = sm(.35,1,gr); VIEWS.forEach((k,i) => { const d = e.children[i], b = paneBox(i,S.frame), q = THINGS[k], c = THING[k], air = c.on === 'air', w = Math.min(b[2]*.92,b[3]*(air ? .84 : c.on === 'foot' ? 1.02 : .94)/q.h), h = w*q.h, key = b.map(Math.round).join(); if (d.dataset.at === key) return; d.dataset.at = key; Object.assign(d.style,{left:b[0]+'px',top:b[1]+'px',width:b[2]+'px',height:b[3]+'px'}); Object.assign(d.firstChild.style,{width:w+'px',left:(b[2]-w)/2+'px',top:(air ? (b[3]-h)/2 : b[3]-h+(c.on === 'foot' ? 2 : -b[3]*.02))+'px'}); Object.assign(d.lastChild.style,{left:(b[2]-w)/2+q.lens[0]*w+'px',top:(air ? (b[3]-h)/2 : b[3]-h)+q.lens[1]*h+'px'}); }); }

// ---------------------------------------------------------------- what is drawn over the land
// colours of the land and of its marks: on the land, blue and red keep their strength in both themes
const css = () => { const c = getComputedStyle(root), v = n => c.getPropertyValue(n).trim(), rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255), o = {}; for (const n of ['page','ink','ink2','civil','surface','fire']) o[n] = v('--'+n); o.dark = c.colorScheme.includes('dark') ? 1 : 0; o.haze = rgb(o.page); o.sky = o.dark ? [.095,.145,.20] : [.60,.74,.86]; o.dayHaze = [.867,.894,.914]; o.daySky = [.60,.74,.86]; o.eyeHaze = o.dark ? [.40,.47,.54] : o.haze; o.eyeSky = o.dark ? [.19,.28,.38] : o.sky; o.civil = o.dark ? '#3BA3E0' : '#1279B8'; o.fire = o.dark ? '#E4481D' : '#C8340C'; o.ring = '#F6F8F9'; o.beam = o.dark ? '#8CD0FF' : '#FFFFFF'; o.lamp = rgb(o.dark ? '#A6DAFF' : '#0F6DA8'); o.rim = o.dark ? [.06,.09,.12] : [1,1,1]; o.watch = o.dark ? '#FFEFC4' : '#FFFFFF'; o.red = rgb(o.fire); o.hot = rgb(o.dark ? '#FF6A33' : '#D8400F'); return o; };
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
  const n0 = fade('nw',on('net'))*show, R = D.region; if (!NW) { const r = dice(9); NW = {eyes:R.eyes.filter(e => e[1] < 37.665 && e[1] > 37.075 && e[0] > -122.10 && e[0] < -121.34).map(e => ({p:W.at(e[0],e[1],40),car:e[2] === 'c',f:r(),v:.10+.07*r(),h:3+5*r()})),cams:R.cams.map(c => W.at(c[0],c[1],40)),pts:R.pts.map(p => W.at(p[0],p[1],40)),dc:W.at(-121.955,37.372,60),disp:W.at(-121.6545,37.1305,60),oso:W.at(D.first.lon,D.first.lat,40)}; }
  const arc = (a,b,f,h) => P([mix(a[0],b[0],f),mix(a[1],b[1],f)+Math.sin(Math.PI*f)*h,mix(a[2],b[2],f)]), curve = (a,b,h,c,w,al,to=1) => { if (al < .02 || to < .01) return; g2.globalAlpha = al; g2.strokeStyle = c; g2.lineWidth = w; g2.lineCap = 'round'; g2.beginPath(); for (let i=0;i<=24;i++) { const p = arc(a,b,i/24*to,h); if (p) g2[i?'lineTo':'moveTo'](p[0],p[1]); } g2.stroke(); g2.globalAlpha = 1; };
  if (n0 > .02) { const k0 = fade('k0',step === 0)*n0, k1 = fade('k1',step >= 1)*n0, k2 = fade('k2',step >= 2)*n0, slow = (k,on) => mem[k] = calm ? +on : (mem[k]||0)+((on?1:0)-(mem[k]||0))*k60*.35, k3 = slow('k3',step >= 3), k4 = slow('k4',step === 4), a3 = k3*n0, a4 = k4*n0;
    for (const c of NW.cams) dot(P(c),3.4,T.ink,n0*mix(.35,1,step === 0 ? k0 : 0),T.ring);
    // today: one mountain away, one line of sight
    if (k0 > .02) { track(P(NW.oso),fp,T.ink,2,k0*.8); tag('oso',P(NW.oso),C.lab.oso,k0); curve(NW.oso,NW.disp,7,T.ink,2,k0*.45); }
    // with everyone: satellites pass over, and everything runs to one place
    if (k1 > .02) for (let i=0;i<3;i++) { const f = ((now*.045+i*.34)%1)*2-1, x = -22+i*20+f*4, q = [x,24,f*-46+W.Z(37.36)], e = Math.cos(f*1.5), g = [x-1,.3,q[2]-3]; beam(P(q),P([g[0]-9,g[1],g[2]]),P([g[0]+9,g[1],g[2]]),k1*e*.75); craft(P(q),k1*sm(0,.35,e)); if (i === 1) tag('sat',P(q),C.lab.sat,k1*sm(.3,.7,e),{side:'r'}); if (k2 > .02) for (let j=0;j<3;j++) { const u = (now*.35+j/3)%1, p = P(mix3(q,NW.dc,u)); dot(p,2.4,T.civil,k2*e*Math.sin(Math.PI*u)*.9); } }
    for (const e of NW.eyes) fan(e.p,e.f*6.283+1.1*Math.sin(now*(.3+e.v*2)+e.f*40),.42,e.car ? 4.2 : 3.2,k1*.85);
    for (const e of NW.eyes) { dot(P(e.p),e.car ? 2.6 : 2.1,T.civil,k1*.95); if (k2 > .02) for (const o of [0,.035]) { const f = ((now*e.v*1.6+e.f-o)%1+1)%1, u = f*f*(3-2*f); dot(arc(e.p,NW.dc,u,e.h),o ? 1.3 : 2,T.civil,k2*mix(1,.5,a3)*Math.sin(Math.PI*f)*(o ? .5 : .95)); } }
    { const a = k2, p = P(NW.dc); pulse(p,11,T.civil,a,now*1.3); dot(p,10,T.civil,a,T.ring); tag('dc',p,C.lab.data,a,{gap:16,side:'t'}); }
    // one alarm, one decision, and the stations it picks; then they roll, by the roads they would really take
    if (a3 > .02) { const g1 = sm(0,.35,k3), g3 = sm(.4,.8,k3), u = (now*.5)%1, dim = mix(1,.35,k4); curve(NW.dc,NW.disp,5,T.fire,4,a3*dim,g1); dot(arc(NW.dc,NW.disp,u,5),5,T.fire,a3*g1*dim*Math.sin(Math.PI*u),T.ring);
      D.st.forEach((s,i) => { const q = W.at(s.lon,s.lat,50); curve(NW.disp,q,4,T.fire,1.6,a3*g3*.8*mix(1,.25,k4),sm(.4+i*.05,.7+i*.05,k3)); dot(P(q),5.5,T.fire,a3*g3,T.ring); tag('ns'+i,P(q),s.k,a3*g3*(i < 2 ? 1 : 1-k4),{short:s.k.replace('San José ',''),side:['l','r','t','l','b'][i]}); });
      const p = P(NW.disp), on2 = sm(.15,.4,k3); dot(p,10,T.fire,a3*on2,T.ring); tag('disp',p,C.lab.disp,a3*on2,{gap:16,side:'b',short:C.lab.disp2});
      if (a4 > .02) { D.st.forEach((s,i) => { const f = (now*.055+i*.13)%1; dot(P(routeL[i].at(f),30),4.5,T.ring,a4*sm(0,.05,f)*sm(1,.95,f),T.fire); }); const f = (now*.09)%1, al = W.at(...D.alma,60), h = arc(al,ig,f,4); dot(h,6,T.fire,a4*Math.sin(Math.PI*f),T.ring); tag('nh',h,C.lab.heli,a4*sm(0,.2,f)*sm(1,.8,f)); } }
    if (n0 > .02) { dot(fp,7,T.fire,n0,T.ring); pulse(fp,8,T.fire,n0,now); tag('fire3',fp,C.lab.fire,n0,{side:'r'}); } }
  // the land one driver watched, and the real fires that began there
  const y0 = fade('yo',on('note','me'))*show; if (y0 > .02) { let mk = 0; for (let i=0;i<9;i++) if (on('note') ? i === 6 : shown(i)) mk |= 1<<i; NW.pts.forEach((p,i) => { const h = D.region.pts[i][2]&mk; if (!on('note')) dot(P(p),h ? 5.5 : 2.6,h ? T.fire : T.ink,y0*(h ? 1 : .38),h ? T.ring : ''); }); if (on('note')) { dot(fp,7,T.fire,y0,T.ring); tag('yf',fp,'Isabel Creek',y0); } }
  const e0 = fade('pl',on('planet','fly'))*show; if (e0 > .02 && Qn) earth(S,now,e0);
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
  const own = S.id === 'planet', lit = sm(.5,1,E.on), join = fade('ej',own && mode >= 2)*a*lit, call = fade('ec',own && mode >= 3)*a*lit, z = E.z, pl = z > .5 && V.place(E.key), F = pl ? pl.fires : V.world.fires, d = F.d, inside = p => p && p[1] < S.top+20;
  // satellites: the same few with or without Lookout
  for (let i=0;i<SATS;i++) { const w = V.perch(i,Qn,K.eye), p = w && P(w), al = a*(1-sm(.1,.6,z))*(p && !wide && S.globe > .5 ? 1-sm(S.top-92,S.top-72,p[1]) : 1); if (!p || al < .02) continue; craft(p,al,.8); tag('ps'+i,p,C.lab.sat,mode || !own ? 0 : al*sm(.46,.34,Math.hypot(p[0]-S.R.x,p[1]-S.R.y)/Math.min(S.R.w,S.R.h)),{gap:12}); if (join > .02) { const g = [dot3(w,[1,0,0]),w[1]+RE,w[2]].map(v => v/RE/1.094), hp = nearest(g,hubs.map(h => [dot3(h,Qn.e),dot3(h,Qn.u),dot3(h,Qn.s)])), q = over(hubs[hp]); if (q) for (let j=0;j<2;j++) { const u = (now*.4+j/2+i*.3)%1; dot([mix(p[0],q[0],u),mix(p[1],q[1],u)],2,T.civil,join*(1-z)*Math.sin(Math.PI*u)*.9); } } }
  // each alarm goes to that country's own firefighters
  if (call > .02) crews.forEach((c,i) => { const A = hubs[c.h], far = Math.acos(cl(dot3(A,c.g),-1,1)), h = 1+Math.min(.16,far*.22), pt = u => over(slerp(A,c.g,u),1+(h-1)*Math.sin(Math.PI*u)); g2.globalAlpha = call*.5; g2.strokeStyle = T.fire; g2.lineWidth = mix(1.2,2.2,z); g2.beginPath(); let on = 0; for (let k=0;k<=12;k++) { const p = pt(k/12); if (p) { g2[on?'lineTo':'moveTo'](p[0],p[1]); on = 1; } else on = 0; } g2.stroke(); const u = (now*.42+i*.37)%1, p = pt(u); dot(p,mix(2,3.4,z),T.fire,call*Math.sin(Math.PI*u),z > .5 ? T.ring : ''); dot(over(c.g),mix(3,6,z),T.fire,call,T.ring); });
  // a camera that sees smoke pings the nearest data center: one candidate for each fire with people close by
  if (join > .02) { const slow = pl && F.n < 600 ? 2 : 1, life = .060*slow, Y = YEAR.planet, sea = Y.on ? S.season : (Math.floor(Y.t)/12+now*.045%(1/12+life))%1; if (!F.hub) sort(F,life,pl ? 9 : 6);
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
  if (S.fly > .5) airliner(S,now,a*sm(.5,1,S.fly));
  const see = fade('es',own && mode === 1)*a*lit; if (see > .02) { towns = towns||TOWNS.map(x => V.ball(...x)); const q = p => p && inside(p) && p[1] > head+48 && p[0] > 24+(wide?col:0) && p[0] < vw-24 ? Math.hypot(p[0]-S.R.x,p[1]-S.R.y) : 1e9; if (E.town == null || q(over(towns[E.town])) > S.R.w*.42) { E.town = towns.map((g,i) => [i,q(over(g))]).sort((x,y) => x[1]-y[1])[0][0]; } towns.forEach((g,i) => { const v = fade('tn'+i,i === E.town); if (v > .03 && q(over(g)) < 1e9) tag('et'+i,over(g),C.lab.cams,see*v,{gap:8,side:'t'}); }); }
}
// one airliner at a time wears its name: the one nearest to the middle that still has a way to go
function airliner(S,now,a) {
  const A = V.air, d = A.d, t = D.dayNow, pos = i => { const u = (t-d[i+6])/(d[i+7]-d[i+6]), g = [0,1,2].map(k => mix(d[i+k],d[i+3+k],u)), l = Math.hypot(...g); return over(g.map(v => v/l),1.003); }; let c = E.jet; if (c && (t < c.t || t > c.to)) c = E.jet = null;
  if (c) { while (t >= d[c.i+7] && d[c.i+9] === c.to) c.i += 10; const p = pos(c.i); if (p && p[1] < S.top-64 && p[1] > head+32) return tag('jet',p,C.sect[S.i].plane,a*sm(0,.5,now-c.at)*sm(c.to,c.to-.012,t),{gap:12,side:'t'}); c = E.jet = null; }
  if (now < (E.look||0)) return; E.look = now+.6; let best = 1e9; for (let i=0;i<d.length;i+=10) { if (t < d[i+6] || t >= d[i+7] || d[i+9]-t < .07) continue; const p = pos(i); if (!p || p[1] > S.top-90 || p[1] < head+60) continue; const q = Math.hypot(p[0]-S.R.x,p[1]-S.R.y); if (q < best) { best = q; c = {i,t,to:d[i+9],at:now}; } } if (c && best < S.R.w*.4) E.jet = c;
}
// what a camera on the ground keeps watch over: a fan that sweeps the land, and never stops
const fan = (p,dir,half,len,al) => { const a = P(p); if (!a || al < .02 || a[0] < -40 || a[0] > vw+40 || a[1] < -40 || a[1] > vh) return; const e = []; let far = 1; for (let i=0;i<=4;i++) { const t = dir+half*(i/2-1), x = p[0]+Math.sin(t)*len, zz = p[2]-Math.cos(t)*len, q = P([x,W.ground(x,zz)+.02,zz]); if (q) { e.push(q); far = Math.max(far,Math.hypot(q[0]-a[0],q[1]-a[1])); } } const g = g2.createRadialGradient(a[0],a[1],0,a[0],a[1],far); g.addColorStop(0,T.watch+'FF'); g.addColorStop(.45,T.watch+'99'); g.addColorStop(1,T.watch+'00'); g2.globalAlpha = al; g2.fillStyle = g; g2.beginPath(); g2.moveTo(a[0],a[1]); for (const q of e) g2.lineTo(q[0],q[1]); g2.fill(); g2.globalAlpha = 1; };
// the things themselves: pictures, with the place of the lens in each. How wide (of the open land), where they stand, and how they come in
const THING = {car:{w:.96,on:'ground',dy:34,from:[.5,.02]},moto:{w:.78,on:'ground',dy:30,from:[.4,.04]},phone:{w:.92,on:'foot',dy:-10,from:[0,.10]},hiker:{w:.84,on:'foot',dy:-10,from:[0,.10]},drone:{w:.72,on:'air',y:.46,from:[-.3,-.3]},plane:{w:.86,on:'air',y:.46,from:[-.9,.12]},sat:{w:.94,on:'air',y:.40,from:[-.6,-.1]},jet:{w:1,on:'air',y:.46,from:[-.8,.3],out:[.34,-.5]}}, seenAt = {};
function things(S,now) {
  const e = $('props'), id = S.id, R = S.R, full = Math.min(R.w,wide ? 620 : 560), want = free || eyeK ? '' : id === 'same' ? KINDS[kind] : (id === 'car' || id === 'rider') && S.t < .5 ? {car:'car',rider:'moto'}[id] : id === 'fly' && S.t < .5 && !shownAt.fly ? 'jet' : '', into = id === 'car' ? sm(.05,1,S.q) : id === 'rider' ? sm(.05,.8,S.q) : 0; let lens = null;
  if (!THINGS || !e) return null; for (const im of e.children) { const k = im.dataset.k, c = THING[k], q = THINGS[k], on = k === want && (S.glass > .35 || k === 'jet' && S.globe > .8), v = seenAt[k] = calm ? +on : cl((seenAt[k]||0)+(on ? 1 : -1.6)*tick/620), a = sm(0,1,v)*(1-sm(.45,.95,k === want ? into : 0)); if (a < .01) { if (!im.hidden) im.hidden = true; continue; } im.hidden = false;
    const w = Math.min(full*c.w,(c.on === 'air' ? R.h*.9 : (wide ? vh*.66 : S.top-head+24))/q.h), h = w*q.h, bob = calm ? 0 : c.on === 'air' ? Math.sin(now*(k === 'drone' ? 1.3 : .8))*(k === 'drone' ? 4 : 3) : 0, go = (1-sm(0,1,v)), to = k !== want && c.out||c.from, x = R.x-w/2+to[0]*w*go, y = (c.on === 'air' ? R.y-R.h/2+R.h*c.y-h/2 : (wide ? vh*.86 : S.top)-c.dy-h)+to[1]*h*go+bob, z = k !== want && c.out ? 1-.86*go : Math.exp(Math.log(9)*(k === want ? into : 0)), lx = q.lens[0]*w, ly = q.lens[1]*h;
    im.style.width = w+'px'; im.style.opacity = a; im.style.transformOrigin = lx+'px '+ly+'px'; im.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${z.toFixed(3)})`; if (k === want) lens = {p:[x+lx,y+ly],a:a*sm(.6,1,v)*(1-sm(.05,.35,into)),k}; }
  return lens;
}
let THINGS = null, tick = 16, was0 = 0;
function overlay(S,now) {
  g2.setTransform(dpr,0,0,dpr,0,0); g2.clearRect(0,0,vw,vh); const id = free ? 'free' : S.id, on = (...a) => a.includes(id), m = S.m, clear = 1-sm(0,.35,eyeT), show = (1-S.grid)*clear, floor = wide || free ? vh-40 : S.top-52, ig = W.IG, smoke = [ig[0],ig[1]+Math.min(.34,W.top(m)*.55),ig[2]];
  // through a camera: only the smoke, ringed
  const seen = eyeK && eyeT > .5 ? eyeK : id === 'car' && S.t < .02 ? 'car' : ''; if (seen) { const p = P([ig[0],ig[1]+W.top(S.mm)*.5,ig[2]]), a = eyeK ? sm(.6,1,eyeT) : sm(.82,.97,S.q), r = eyeK ? 44 : mix(64,30,sm(.82,1,S.q)); if (p && a > .02) { g2.globalAlpha = a; g2.lineWidth = 2; g2.strokeStyle = T.dark ? '#EEF1F3' : '#FFFFFF'; g2.setLineDash(seen === 'lick' ? [5,6] : []); g2.beginPath(); g2.roundRect(p[0]-r,p[1]-r,r*2,r*2,8); g2.stroke(); g2.setLineDash([]); g2.globalAlpha = 1; if (!eyeK) tag('sm',[p[0],p[1]-r+6],C.lab.smoke,a,{gap:12}); } }
  const lens = things(S,now); if (lens && lens.a > .02) { const s = C.sect[S.i], p = lens.p, q = lens.k === 'jet' ? null : P(smoke); if (lens.k === 'jet') { const h = S.R.h*.46, g = g2.createLinearGradient(0,p[1],0,p[1]+h); g.addColorStop(0,T.watch+'E6'); g.addColorStop(1,T.watch+'00'); g2.globalAlpha = lens.a; g2.fillStyle = g; g2.beginPath(); g2.moveTo(p[0],p[1]); g2.lineTo(p[0]-h*.62,p[1]+h); g2.lineTo(p[0]+h*.46,p[1]+h); g2.fill(); g2.globalAlpha = 1; } if (q) { g2.globalAlpha = lens.a*.28; g2.fillStyle = T.civil; g2.beginPath(); g2.moveTo(p[0],p[1]); g2.lineTo(q[0]-9,q[1]-12); g2.lineTo(q[0]+9,q[1]+12); g2.fill(); g2.globalAlpha = 1; track(p,q,T.civil,1.5,lens.a*.8); } pulse(p,7,T.civil,lens.a,now*1.2); dot(p,6,T.civil,lens.a,T.ring); tag('part',p,S.id === 'same' ? s.parts[kind] : s.part,lens.a,{gap:16,side:lens.k === 'jet' ? 'r' : 't'}); }
  if (show > .02) {
    // everyone else: cars on the real road, phones where people are, planes
    const na = fade('net',S.net > .5)*show; if (na > .02) { if (!netPts) { const r = dice(11); netPts = {cars:Array.from({length:26},(_,i) => [i/26,(i%2?1:-1)*(.0007+.0004*(i%5)/5)]),phones:Array.from({length:110},() => { const b = D.bld[(r()*D.bld.length)|0]; return W.at(b[0]+(r()-.5)*.012,b[1]+(r()-.5)*.012,5); })}; }
      netPts.phones.forEach((p,i) => { if (i%3 === 0) fan(p,i*2.4+.9*Math.sin(now*(.35+i%5*.06)+i),.34,1,na*.75); }); netPts.cars.forEach(([f,v],i) => { const u = (((f+v*now)%1)+1)%1, a = W.road.at(u), b = W.road.at((u+(v > 0 ? .0012 : -.0012)+1)%1); fan([a[0],a[1]+.003,a[2]],Math.atan2(b[0]-a[0],-(b[2]-a[2])),.38,2,na); });
      for (const p of netPts.phones) dot(P(p),1.8,T.civil,na*.8); for (const [f,v] of netPts.cars) dot(P(W.road.at((((f+v*now)%1)+1)%1),3),3,T.civil,na); for (let i=0;i<3;i++) { const f = (now*.02+i*.37)%1; dot(P([mix(8,-8,f),3.6+i*.5,-5+i*4.2]),3,T.civil,na*Math.sin(Math.PI*f)); } }
    // lines of sight
    const who = {rider:S.q > .55 ? ['car','moto'] : [],center:['car','moto','drone','phone'],stay:['moto','phone','plane','hiker','lick'],free:D.eyes.map(e => e.k)}[id]||[], fp = P(ig), sp = P(smoke);
    for (const e of [...D.eyes,{...D.lick,k:'lick',err:1}]) { const seenYet = (id === 'center' ? true : m >= e.m-.2), a = fade('w'+e.k,who.includes(e.k) && seenYet && !(id === 'free' && m > 14))*show; if (a < .02) continue;
      const s = seat(e.k), p = P(s), dx = ig[0]-s[0], dz = ig[2]-s[2], er = Math.tan(e.err*Math.PI/180), q = x => P([ig[0]-dz*er*x+dx*.05,ig[1]+.02,ig[2]+dx*er*x+dz*.05]), e1 = q(1), e2 = q(-1), col = e.k === 'lick' ? T.ink : T.civil; if (!p) continue;
      if (e1 && e2 && id !== 'stay') { g2.globalAlpha = a*.24; g2.fillStyle = T.civil; g2.beginPath(); g2.moveTo(p[0],p[1]); g2.lineTo(mix(p[0],e1[0],a),mix(p[1],e1[1],a)); g2.lineTo(mix(p[0],e2[0],a),mix(p[1],e2[1],a)); g2.fill(); g2.globalAlpha = 1; }
      const end = id === 'stay' ? sp : fp; if (end) track(p,[mix(p[0],end[0],a),mix(p[1],end[1],a)],col,2,a*.9); dot(p,6,col,a,T.ring); if (id !== 'alarm') tag('w'+e.k,p,C.names[e.k],a); }
    // what each of them sends flies to the place named beside the hour
    const da = fade('fly',on('center'))*show*(1-sm(.55,.9,S.q)); if (da > .02) { const c = $('clock').getBoundingClientRect(), tx = c.right-14, ty = c.bottom-10; [...who.map(k => P(seat(k))),...WRONG.map(w => P(W.at(...w,4)))].forEach((p,i) => { if (!p) return; for (let j=0;j<4;j++) { const f = (now*.22+i*.137+j/4)%1, a = da*Math.sin(Math.PI*f), e = f*f*(3-2*f), mx = mix(p[0],tx,.5), my = Math.min(p[1],ty)-18-i*5, x = (1-e)*(1-e)*p[0]+2*e*(1-e)*mx+e*e*tx, y = (1-e)*(1-e)*p[1]+2*e*(1-e)*my+e*e*ty; dot([x,y],2.6,T.civil,a); } }); }
    // what looked like smoke and was not
    const fa = fade('no',on('center') && S.q > .25 && S.q < .75)*show; mem.noT = fa > .02 ? Math.min(1,(mem.noT||0)+k60*.055) : 0; if (calm) mem.noT = .8; if (fa > .02) WRONG.forEach((w,i) => { const c = sm(.25+i*.14,.45+i*.14,mem.noT), a = fa*mix(1,.5,c), p = P(W.at(...w,4)); dot(p,6,T.civil,a*(1-c*.5),T.ring); tag('no'+i,p,C.lab.no[i],a,{cut:c}); });
    // the fire, while it is too small to see
    const f0 = fade('f0',(on('start','alone','all','center') || id === 'rider' && S.q > .5) || id === 'free' && m < 9)*show; dot(fp,6,T.fire,f0,T.ring); if (on('start','alone','center')) { tag('fire',fp,C.lab.fire,f0,{side:'b'}); } if (on('start','rider','center')) pulse(fp,8,T.fire,f0,now);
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
    { const a = fade('ten',on('first') && S.iso > .5)*show; if (a > .02) { const k = Math.round(ten()/3), th = 5/48*2*Math.PI, d = D.front[k][5]/1000, q = [ig[0]+Math.sin(th)*d,0,ig[2]-Math.cos(th)*d]; q[1] = W.ground(q[0],q[2])+.003; tag('ten',P(q),C.ha(10),a,{gap:6,side:'t'}); } }
    for (const [k,id2,ms] of [['alarm','alarm',[D.arr,D.dec+60]],['wind','plans',[60,120]],['turn','plans',[60,120]]]) { const a = fade('tip'+k,on(id2) && (id2 !== 'plans' || (k === 'turn') === (plan === 1)))*show; if (a > .02) D.tips[k].forEach((q,i) => tag('tip'+k+i,P(W.at(...q,3)),hm(ms[i]),a,{gap:4,side:k === 'turn' ? 'b' : i ? 'r' : 't'})); }
  }
  cast(S,S.grid*clear);
  setTags(floor);
}

// ---------------------------------------------------------------- every frame
let ys = 0, yf = 0, vs = 0, down = false, t0 = performance.now(), tl = t0, eyeK = null, eyeT = 0, leaving = false, free = false, orb = {az:.1,el:.8,z:1}, freeM = 12, slow = 0, lastTop = '', lastClock = null, lastVeil = -1, keys = false, moved = 0, lastY = -1, skip = false, S;
let again = false;
function frame(ts) {
  requestAnimationFrame(frame); if (!off.length) return; if (ts-moved > 1500 && (skip = !skip)) return; if (again) { again = false; size(); }      // a new size empties the picture, so it is painted in the same frame: nothing blinks
  const dt = Math.min(80,ts-tl); tl = ts; const now = calm ? 4 : (ts-t0)/1000, y = story.scrollTop, kf = ms => calm ? 1 : 1-Math.exp(-dt/ms); k60 = kf(150); tick = Math.min(400,ts-was0); was0 = ts;
  yf += (y-yf)*kf(60); if (Math.abs(y-yf) > vh*3.2) yf = y; if (Math.abs(y-yf) < .3) yf = y; const F = read(yf), w = calm ? 0 : down && Math.abs(y-ys) < vh*.8 ? 16 : 7.5/(FILM[F.id]||1); if (calm || Math.abs(y-ys) > vh*3.2) { ys = y; vs = 0; } else for (let k=0;k<2;k++) { const h = dt/2000; vs += (w*w*(y-ys)-2*w*vs)*h; ys += vs*h; } if (Math.abs(y-ys) < .4 && Math.abs(vs) < 4) { ys = y; vs = 0; } off.forEach((o,i) => { tops[i] += (o.open-tops[i])*kf(120); });
  if (y !== lastY || eyeK || free || tops.some((v,i) => Math.abs(v-off[i].open) > 1)) { moved = ts; lastY = y; }
  played.forEach((v,i) => { played[i] = i < F.i ? 1 : i > F.i ? 0 : calm ? 1 : Math.min(1,v+(F.t < .2 ? dt/1000/(PLAY[ids(i)]||(ids(i) === 'first' ? 5.5 : 2)) : 0)); }); if (played[F.i] < 1) moved = ts;
  S = read(ys); for (const k of ['top','frame','cover','blind','R']) S[k] = F[k]; S.ui = F; drive(F,dt); if (!yo || !yo.on) { yaw += yawV*dt; yawV *= Math.exp(-dt/200); if (Math.abs(ys-yawY) > 24) yaw *= 1-kf(420); if (yaw && Math.abs(yaw) < .0005) yaw = 0; if (Math.abs(yaw) > Math.PI) yaw -= Math.sign(yaw)*2*Math.PI; } mem.crowd = calm ? crowd : (mem.crowd||0)+(crowd-(mem.crowd||0))*k60; S.mode = mix(mix((mem.stp||0)*2,2,S.full),mem.crowd,Math.min(1,S.embers+S.globe)); fade('ring',mode >= 3); fade('stp',step >= 1); const tw = fade('plan',plan === 1); if (S.A.id === 'plans' && S.t < .5 || S.id === 'plans') S.iq = tw; const top = Math.round(S.top)+'px'; if (top !== lastTop) { $('veil').style.setProperty('--t',top); $('cap').style.opacity = wide ? 0 : 1-sm(24,120,S.top); lastTop = top; }
  { const ia = F.at; secs.forEach((e,i) => { const v = i === ia ? 1-sm(.02,.30,F.u) : i === ia+1 ? off[i].me ? 1 : sm(.45,.90,F.u) : 1, r = Math.round(v*50)/50; if (dim[i] !== r) { e.style.opacity = r; dim[i] = r; } }); } const gv = body.classList.contains('away') ? 0 : +(1-S.grid).toFixed(2); if (gv !== lastVeil) { $('veil').style.opacity = gv; lastVeil = gv; }
  eyeT += ((eyeK && !leaving?1:0)-eyeT)*kf(260); if (leaving && eyeT < .015) { eyeK = null; leaving = false; eyeT = 0; }
  if (free) S = {...S,...ZERO,id:'free',m:freeM,t:0,q:0,top:vh-150,frame:vh-150};
  S.mm = eyeK ? mix(S.m,Math.max(eyeK === 'lick' ? 6 : eyeOf(eyeK).m+2.5,S.m),sm(0,1,eyeT)) : S.m;
  years('planet',S.globe > .01 ? dt : 0,kf); S.fly = fade('fl',S.id === 'fly' && shownAt.fly > 0); fade('lone',S.id === 'fly'); D.dayNow = calm ? .625 : (now/48+.55)%1; if (Math.abs(S.i-at_('months')) < 2) years('months',S.id === 'months' && S.t < .1 ? dt : 0,kf);
  const sc = C.sect[S.i], where = sc.at, tc = sc.clock, season = S.season = ((YEAR.planet.t+.5)/12)%1, month = Math.floor(YEAR.planet.t), ck = free || eyeK ? hm(S.mm) : tc ? (typeof tc[0] === 'function' ? tc[0](Math.max(1,Math.round(S.mins)),month) : tc[0])+'|'+(typeof tc[1] === 'function' ? tc[1]() : tc[1]) : where ? hm(S.m)+'|'+where : ''; if (ck !== lastClock) { const c = $('clock'); if (ck) { const [a,b] = ck.split('|'); c.children[0].textContent = a; c.children[1].textContent = b||''; c.children[1].hidden = !b; } c.classList.toggle('on',!!ck); $('name').classList.toggle('on',!ck); hereW = $(ck ? 'clock' : 'name').offsetWidth; lastClock = ck; } const inApp = !!S.cover; if (inApp !== lastApp) { body.classList.toggle('inapp',inApp); lastApp = inApp; }
  live(S); hold(F); legend(F); progress(F); if (!W || (S.top < 2 || S.blind) && !eyeK && !free) return;
  let c = free ? orbit({c:W.at(-121.6070,37.3540),r:1.35*orb.z,az:orb.az,el:orb.el},open(vh-120)) : view(S), [ox,oy] = free ? [0,.08] : shift(S.R); const e = sm(0,1,eyeT); if (eyeK) { c = blend(c,through(eyeK),eyeT); ox = mix(ox,0,e); oy = mix(oy,0,e); }
  const inEye = !free && S.glass > .5 || e > .5; if (!inEye) c.eye[1] = Math.max(c.eye[1],W.ground(c.eye[0],c.eye[2])+.05);
  K = W.camera({...c,asp:vw/vh,ox,oy}); const lines = [], red = T.red, rad = free || eyeK ? 0 : S.rad||0, far = V ? sm(42,120,rad)*(1-sm(1500,3600,rad)) : 0, gw = V ? sm(800,2200,rad) : 0, sent = S.id === 'net' && step === 4 ? sm(.05,.8,mem.k4||0) : 0;
  D.st.forEach((s,i) => { const g = mem['r'+i] = calm ? +(S.routes > .5 && i <= dose) : (mem['r'+i]||0)+(((S.routes > .5 && i <= dose)?1:0)-(mem['r'+i]||0))*kf(260); if (g > .01) lines.push({L:routeL[i],c:red,w:3.4,a:Math.min(1,g*3)*S.routes,r:[-1,routeL[i].len*g]}); if (sent > .01) lines.push({L:routeL[i],c:red,w:3.4,a:Math.min(1,sent*3),r:[-1,routeL[i].len*sent]}); });
  if (S.walk > .02) lines.push({L:walkL,c:T.dark?[.95,.96,.97]:[1,1,1],w:3,a:S.walk*.95,dash:[.022,.55,0]});
  const near1 = Math.max(e,free ? 0 : S.glass||0);
  const st = {see:S.see,a:S.a,b:S.b,wa:S.wa*(1-e),wb:mix(S.wb,1,0),m:S.mm,wide:S.wide,mode:S.mode,mins:S.mins,you:S.you,yw:week(S),stw:far,gw,embers:S.embers,warn:S.warn*(1-e),year:S.year,days:monthDays(),hot:T.hot,season,ink:S.ink*(1-e),iso:[S.i1,S.i2,S.iq,S.iso*(1-e)],fogk:inEye ? .035 : Math.min(.034,.30/(K.d+6)),haze:mix3(T.haze,T.eyeHaze,near1),sky:mix3(T.sky,T.eyeSky,near1),dark:T.dark,cssH:vh,lines,low:inEye,smoke:1,roadW:S.ink > .5 ? 2 : 2.4,ghost:S.ghost}; if (eyeK) st.see = Math.max(st.see,e);
  if (gw > .001) { spin(S,dt,kf); Object.assign(st,{Q:Qn,rev:3.4*sm(0,1,E.on),ring:(mem.ring||0)*E.z,near:E.z,place:E.key,fly:S.fly,lone:mem.lone||0,day:D.dayNow,rim:T.rim,disc:Math.tan(Math.asin(Math.min(.98,RE/Math.hypot(K.eye[0],K.eye[1]+RE,K.eye[2]))))/Math.tan(FOV/2)*vh/2,reach:Math.exp(mix(Math.log(E.r),Math.log(GLOBAL),E.out)),lamp:T.lamp}); V.sats(now*1.5); }
  cut(); const gr = S.grid*(1-e); if (gr < .995) W.draw(K,st,now,gcv.width,gcv.height);
  if (gr > .01) { W.hang(0,0,vw,vh,vw,vh,{c:T.haze,a:gr < .995 ? sm(0,.8,gr) : 1}); const px = dpr*scale; VIEWS.forEach((k,i) => { const b = paneBox(i,S.frame), w = Math.round(b[2]*px), h = Math.round(Math.max(40,(off[1].open-head-24-48)/4)*px), ph = wide ? Math.round(b[3]*px) : h; if (!panes[i]) panes[i] = W.pane(w,ph); });
    const n = panes.some(p => !p.done) ? VIEWS.length : 1; for (let j=0;j<n;j++) { const i = turnOf = (turnOf+1)%VIEWS.length, p = panes[i]; p.paint(W.camera({...paneCam(VIEWS[i],now),asp:p.W/p.H}),{...ZERO,see:1,m:0,fogk:VIEWS[i] === 'sat' ? .004 : VIEWS[i] === 'plane' ? .03 : .035,haze:T.dayHaze,sky:T.daySky,dark:0,cssH:p.H/px,low:VIEWS[i] === 'sat' ? 0 : 1,wood:1,roadW:2},now); p.done = 1; }
    panes.forEach((p,i) => { const b = paneBox(i,S.frame); W.hang(b[0],b[1],b[2],wide ? b[3] : p.H/px,vw,vh,{t:p.t,a:sm(.35,1,gr),rad:16}); }); }
  overlay(S,now);
  if (!window.__still) { slow = slow*.95+(ts-moved > 1500 ? dt/2 : dt)*.05; if (slow > 30 && scale > .55 && ts-t0 > 4000) { scale *= .85; slow = 16; again = true; } }          // older phones: fewer pixels, same story
}
// the globe turns to the place that was asked for, high while it is far and low as it arrives; once a finger takes it, it stays where the finger leaves it
function spin(S,dt,kf) {
  const fly = S.id === 'fly' ? 1+(shownAt.fly||0) : 0, key = fly ? 'all' : C.sect[at_('planet')].place[place][0], p = D.places[key], on = (fly || S.id === 'planet') && S.t < .5, k = S.globe*S.globe, t0 = p ? p.c[0] : fly ? OVER[fly-1][0] : AIM[mode][0], la = p ? p.c[1] : fly ? OVER[fly-1][1] : AIM[mode][1]; let far = 0;
  if (fly !== E.fly) { if (!E.free || !fly) { E.want = fly === 1 ? 3600 : p ? p.r : GLOBAL; E.drift = 0; } E.fly = fly; }
  if (!calm && on && !p && !E.free && !E.hand) E.drift += dt*.0035; if (p) E.drift = 0;
  if (E.free) { if (!E.hand) { E.lon += E.vx*dt; E.lat += E.vy*dt; const f = calm ? 0 : Math.exp(-dt/220); E.vx *= f; E.vy *= f; } }
  else { const dl = (((t0+E.drift-W.lon0-E.lon)%360)+540)%360-180, dp = la-W.lat0-E.lat; E.lon += dl*kf(560); E.lat += dp*kf(560); far = Math.hypot(dl*Math.cos(la*Math.PI/180),dp)*111; }
  E.lat = cl(E.lat,-78-W.lat0,82-W.lat0); E.want = cl(E.want,240,GLOBAL); E.r = Math.exp(mix(Math.log(E.r),Math.log(Math.max(E.want,Math.min(GLOBAL,far*.6))),kf(480)));
  const close = p ? sm(Math.min(GLOBAL*.95,p.r*3.2),p.r*1.3,E.r) : 0; if (E.key !== key) { E.z += (0-E.z)*kf(140); if (E.z < .02) { E.key = key; E.z = 0; } } else E.z += (close-E.z)*kf(220);
  E.on = calm ? +(fly || mode >= 1) : cl(E.on+(fly || mode >= 1 ? dt/1900 : -dt/800)); Qn = V.frame(W.lon0+E.lon*k,W.lat0+E.lat*k);
}
// the part of the screen where a finger holds the globe: the disc itself, or all the land when it is close
const OVER = [[-98,56],[-78,38]];
const AIM = [[-82,14],[-38,20],[10,16],[24,10]];      // each step turns the Earth a little further, from the Americas to where most fires burn
// where we are: one line for each chapter, filled a step at a time
let barK = '';
function progress(F) { const g = F.at, n = n_(F.A.id); let pos = (F.A.id === 'me' || g === scn.length-1 ? 0 : n > 1 ? cl((yf-off[g].top)/vh,0,n-1) : 0)+F.t, before = 0; for (let i=0;i<g;i++) before += n_(ids(i)); pos += before+1; const hide = free || eyeK || F.cover, key = (hide ? 'x' : '')+pos.toFixed(2); if (key === barK) return; barK = key; const e = $('bar'); e.style.opacity = hide ? 0 : 1; let at = 0; [...e.children].forEach((c,i) => { const m = PARTS[i].reduce((a,k) => a+n_(k),0); c.firstChild.style.transform = `scaleX(${cl((pos-at)/m)})`; at += m; }); }
let held2 = '';
// the key to the colours of the land, for the scenes where they say who keeps watch
const KEYED = {alone:() => 'off',all:() => 'own',gap:() => shownAt.gap ? 'own' : '',net:() => step ? 'own' : 'off',state:() => crowd ? 'own' : 'off',planet:() => mode ? 'own' : '',fly:() => 'own'}; let keyAt = '';
function legend(S) {
  const e = $('key'), f = S.t < .3 && !free && !eyeK && $('nav').hidden && KEYED[S.id], now = f ? f() : ''; if (!e.firstChild || e.lang !== L) { const t = (k,c,g,o) => `<span data-k="${k}" style="--c:var(--${c});--g:${g}"><i${o ? ' class="o"' : ''}></i>${C.key[k]}</span>`; e.lang = L; keyAt = ''; e.innerHTML = `<div>${t('none','w-none2','1/1')+t('off','w-own','1/2')+t('own','w-own','1/2')}</div><div>${t('none','w-none','1/1')+t('fire','fire','1/2',1)+t('sat','w-sat','2/1')+t('own','w-own','2/2')}</div>`; }
  const y = Math.round(wide ? vh-24 : S.top-16), k = [S.id in KEYED && f ? S.id : '',now,y,col].join(); if (k === keyAt) return; keyAt = k; e.style.transform = `translate(${wide ? col+8 : 0}px,${y}px)`; const g = S.id === 'planet' || S.id === 'fly';
  [...e.children].forEach((d,i) => { const on = !!f && g === !!i; d.classList.toggle('on',on); if (on) for (const s of d.children) s.classList.toggle('off',(s.dataset.k === 'own' || s.dataset.k === 'off') && s.dataset.k !== now); });
}
function hold(S) {
  const h = $('hand'), on = (S.id === 'planet' || S.id === 'fly') && S.t < .3 && !free && !eyeK && V && K && $('nav').hidden; if (h.hidden === on) h.hidden = !on; if (!on) return;
  const full = E.r < GLOBAL*.62, rad = full ? 0 : Math.tan(Math.asin(Math.min(.98,RE/Math.hypot(K.eye[0],K.eye[1]+RE,K.eye[2]))))/Math.tan(FOV/2)*vh/2*1.06, x0 = wide ? col : 0, y1 = wide ? vh : S.top-16, b = full ? [x0,0,vw-x0,y1] : [Math.max(x0,S.R.x-rad),S.R.y-rad,0,0]; if (!full) { b[2] = Math.min(vw,S.R.x+rad)-b[0]; b[3] = Math.min(y1,S.R.y+rad)-b[1]; } const key = b.map(Math.round).join()+full; if (key === held2) return; held2 = key; Object.assign(h.style,{left:b[0]+'px',top:b[1]+'px',width:b[2]+'px',height:b[3]+'px',borderRadius:full ? 0 : rad+'px'});
}
const ywv = new Float32Array(10); let lastNow = 0;
const week = S => { const only = S.id === 'note'; for (let i=0;i<9;i++) { const g = only ? i === 6 : shown(i); ywv[i] = calm ? +g : ywv[i]+((g?1:0)-ywv[i])*k60*.7; } return ywv; };
// numbers that follow the scroll: the two engines on the curve, and how many fires are in sight by now
function live(S) {
  if (S.id === 'first' && part === 0) { const e = story.querySelector('.hour>div>i'), t = (Math.min(D.late,S.m)/60*100).toFixed(1)+'%'; if (e && e.style.width !== t) e.style.width = t; }
  if (S.id === 'cmp') { const t = Math.round(S.m/SPAN*400)/4; if (t !== lastPlay) { const e = story.querySelector('.race'); e.style.setProperty('--t',t+'%'); e.classList.toggle('a',S.m >= D.arr); e.classList.toggle('b',S.m >= D.late); lastPlay = t; } }
  if (S.id === 'state') { const a = C.sect[S.i].bars.map(x => Math.round(along(x[1],cl(S.mins,0,29)))), k = a.join(); if (k !== lastBars) { story.querySelectorAll('.kpis b').forEach((e,i) => { e.textContent = a[i]; }); lastBars = k; } }
}
// each step moves its own controls, until a finger does. What has many items on one step goes through them by itself
let beat = 0; const stepAt = F => Math.round(F.q*(n_(F.id)-1)), shownAt = {};
function drive(F,dt) {
  const here = F.id, k = stepAt(F); if (here !== 'planet' && here !== 'fly') E.free = false; if (held && held !== here) held = ''; if (drive.was !== here) { drive.was = here; beat = 0; if (here === 'months') Object.assign(YEAR.months,{t:calm ? 12.5 : 0,on:!calm,p:null}); if (here === 'planet') YEAR.planet.on = !calm; if (here === 'same') pick('kind',0,false); if (here === 'team') pick('dose',calm ? 4 : 0,false); if (here === 'level') pick('tier',0,false); }
  turned = calm ? 1 : Math.min(1,turned+dt/1100);
  for (const id of ['car','rider','turn','gap','cmp','fly']) { const v = id === here ? k : F.A.id === id && F.t > 0 ? shownAt[id] : id === here ? 0 : shownAt[id]; if (v != null && shownAt[id] !== v) { shownAt[id] = v; const e = story.querySelector(`[data-swap=at_${id}]`); if (e) { [...e.children].forEach((x,j) => x.classList.toggle('on',j === v)); if (id === 'gap' || id === 'fly') e.parentNode.querySelector('.phase,.far').classList.toggle('two',v > 0); } } }
  if (held === here) return; if (F.t < .1) beat += dt;
  if (here === 'center') { const n = k+1; if (n !== stepN) { stepN = n; [...story.querySelector('.center .rows').children].forEach((e,i) => e.classList.toggle('off',i >= n)); } }
  if (here === 'plans') pick('plan',k,false); if (here === 'net') pick('step',k,false); if (here === 'state') pick('crowd',k,false); if (here === 'first') pick('part',k,false); if (here === 'planet' && !place) pick('mode',k,false);
  if (calm) return;
  if (here === 'same' && beat > 3600) { beat = 0; pick('kind',(kind+1)%KINDS.length,false); } if (here === 'team' && dose < 4 && beat > 1900) { beat = 0; pick('dose',dose+1,false); } if (here === 'level' && tier < 2 && beat > 4200) { beat = 0; pick('tier',tier+1,false); }
}
const say = () => [...story.querySelector('[data-swap=earth]').children].forEach((b,j) => b.classList.toggle('on',j === (told && place ? 3+place : mode)));
function pick(w,i,hand) {
  if (hand) held = S.id; const old = {dose,plan,step,mode,crowd,place,kind,tier,part}[w]; if (w === 'place') told = i > 0; else if (w === 'mode' && hand) told = false; if (w === 'place') { E.free = false; E.vx = E.vy = 0; E.want = i ? D.places[C.sect[at_('planet')].place[i][0]].r : GLOBAL; } if (old === i) { if (hand && (w === 'mode' || w === 'place')) say(); return; } if (w === 'dose') dose = i; else if (w === 'kind') { was = kind; turned = 0; kind = i; } else if (w === 'tier') tier = i; else if (w === 'part') { part = i; measureUp(); } else if (w === 'plan') plan = i; else if (w === 'step') step = i; else if (w === 'mode') mode = i; else if (w === 'crowd') crowd = i; else { place = i; if (i && mode < 3) pick('mode',3,false); }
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
// the same tap as in the firefighters' app: Android vibrates; on iPhone a web page can only reach the system's own switch
function haptic() {
  try { if (navigator.vibrate && navigator.vibrate(8)) return; } catch(e) { }
  try { const l = document.createElement('label'), c = document.createElement('input'); l.setAttribute('aria-hidden','true'); l.style.display = 'none'; c.type = 'checkbox'; c.setAttribute('switch',''); c.tabIndex = -1; l.appendChild(c); document.head.appendChild(l); l.click(); l.remove(); } catch(e) { }
}
// a finger on the months: sideways it chooses, up and down the story still scrolls
story.addEventListener('pointerdown',e => { const r = e.target.closest('.rail'); if (r && e.isPrimary) grab = {id:r.parentNode.dataset.time,x:e.clientX,on:false,r}; });
addEventListener('pointermove',e => { if (!grab || !e.isPrimary) return; if (!grab.on && Math.abs(e.clientX-grab.x) > 4) { grab.on = true; grab.r.setPointerCapture(e.pointerId); } if (grab.on) scrub(grab.id,e.clientX); });
for (const n of ['pointerup','pointercancel']) addEventListener(n,e => { const g = grab; if (!g || !e.isPrimary) return; if (n === 'pointerup' || g.on) { if (n === 'pointerup') scrub(g.id,e.clientX); const Y = YEAR[g.id]; Y.t = Math.floor(Y.t)+.5; if (!g.on) haptic(); } grab = null; });
story.addEventListener('keydown',e => { const r = e.target.closest('.rail'); if (!r) return; const Y = YEAR[r.parentNode.dataset.time], i = Math.floor(Y.t), k = {ArrowRight:(i+1)%Y.n,ArrowUp:(i+1)%Y.n,ArrowLeft:(i+Y.n-1)%Y.n,ArrowDown:(i+Y.n-1)%Y.n,Home:0,End:Y.n-1}[e.key]; if (e.key === ' ') { e.preventDefault(); Y.on = !Y.on; return; } if (k == null) return; e.preventDefault(); e.stopPropagation(); Y.on = false; Y.t = k+.5; });
addEventListener('keydown',() => { keys = true; },true); addEventListener('pointerdown',() => { keys = false; },true);
document.addEventListener('click',e => { const b = e.target.closest('button'), n = $('nav'); if (b && b.id === 'here') return menu(n.hidden); if (!n.hidden && (!n.contains(e.target) || b)) { menu(false); if (!b || b.classList.contains('x')) return; } if (!b) return; const d = b.dataset; if (d.go) go(d.go); else if (d.own) { own[d.own] = !own[d.own]; mine(); } else if (d.play) { const Y = YEAR[d.play]; Y.on = !Y.on; if (Y.on && Y.t >= 12) Y.t = 0; haptic(); } else if (d.day) { day = day === +d.day ? -1 : +d.day; mine(); } else if (d.eye) look(d.eye); else if (d.choice) decide(+d.choice); else if ('free' in d) roam(true); else if (b.parentNode.dataset.seg) pick(b.parentNode.dataset.seg,+d.i,true); else if (b.classList.contains('x')) b.parentNode.id === 'eye' ? unlook() : roam(false); });
addEventListener('keydown',e => { if (e.key === 'Escape') { if (!$('nav').hidden) menu(false); else if (eyeK) unlook(); else if (free) roam(false); } const r = e.target.closest && e.target.closest('[data-seg]'); if (r && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const n = r.children.length, i = ({dose,plan,step,mode,crowd,place,kind,tier,part}[r.dataset.seg]+(e.key === 'ArrowRight'?1:n-1))%n; pick(r.dataset.seg,i,true); r.children[i].focus(); } });
$('free').querySelector('input').oninput = e => { freeM = +e.target.value; };
const keep = f => { dim = []; const i = S ? S.A ? scn.indexOf(S.A) : 0 : 0, o = off[i], r = o ? (story.scrollTop-o.top)/o.h : 0; f(); measure(); story.scrollTop = ys = off[i].top+r*off[i].h; lastClock = null; lastTop = ''; };
$('lang').onclick = () => { L = L === 'pt' ? 'en' : 'pt'; try { localStorage.setItem('lookout-lang',L); } catch(e) { } C = COPY(L); keep(page); for (const k in mem) if (k[0] === '@') delete mem[k]; if (eyeK) { const t = C.eye(eyeK,eyeOf(eyeK)); $('eye').querySelector('b').textContent = t[0]; $('eye').querySelector('p span').textContent = t[1]; } };
addEventListener('resize',() => { keep(size); moved = performance.now(); }); if (document.fonts) document.fonts.ready.then(measure);
// the globe under one finger turns any way; two fingers bring it closer. It goes on a little when let go, and stops
const hand = $('hand'), fing = new Map(); let gap = 0;
// a short swipe is still a step: where the browser would fall back to the same place, the story goes on to the next one
let sw = null; const stops = () => off.flatMap((o,i) => o.me || i === off.length-1 ? [{y:o.top,tall:1}] : Array.from({length:n_(ids(i))},(_,k) => ({y:o.top+k*o.h/n_(ids(i))})));
story.addEventListener('touchstart',e => { down = true; const t = e.touches[0], y = story.scrollTop, L = stops(); let k = 0; L.forEach((q,i) => { if (Math.abs(q.y-y) < Math.abs(L[k].y-y)) k = i; }); sw = e.touches.length > 1 || e.target.closest('.chips,input') ? null : {x:t.clientX,y:t.clientY,ly:t.clientY,lx:t.clientX,k,L,free:Math.abs(L[k].y-y) > 8}; },{passive:true});
story.addEventListener('touchmove',e => { if (!sw) return; const t = e.touches[0]; sw.ly = t.clientY; sw.lx = t.clientX; },{passive:true});
for (const n of ['touchend','touchcancel']) story.addEventListener(n,e => { down = !!e.touches.length; const g = sw; sw = null; if (!g || down || n === 'touchcancel' || g.free) return; const dy = g.y-g.ly, to = g.L[g.k+Math.sign(dy)]; if (Math.abs(dy) < 32 || Math.abs(dy) < Math.abs(g.x-g.lx)*1.2 || !to || g.L[g.k].tall && dy > 0) return; const y = story.scrollTop; setTimeout(() => { if (!down && (story.scrollTop-y)*Math.sign(dy) < 2) story.scrollTo({top:to.y,behavior:calm ? 'auto' : 'smooth'}); },90); },{passive:true});
// turned well away from the place that was asked for: it is not the chosen one any more
const leave = () => { if (!place) return; const p = D.places[C.sect[at_('planet')].place[place][0]], g = Math.PI/180, a = (W.lat0+E.lat)*g, b = p.c[1]*g; if (Math.acos(cl(Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos((W.lon0+E.lon-p.c[0])*g),-1,1))*RE < p.r*1.3) return; place = 0; told = false; const e = story.querySelector('[data-seg=place]'); [...e.children].forEach((c,j) => c.setAttribute('aria-checked',!j)); e.scrollTo({left:0,behavior:calm ? 'auto' : 'smooth'}); say(); };
const grip = () => { const r = Math.exp(mix(Math.log(E.r),Math.log(GLOBAL),E.out)), d = Math.hypot(K.eye[0],K.eye[1]+RE,K.eye[2])-RE; return d*Math.tan(FOV/2)*2/vh/RE*180/Math.PI; };      // degrees of Earth under one pixel, in the middle
hand.addEventListener('pointerdown',e => { fing.set(e.pointerId,[e.clientX,e.clientY,e.timeStamp]); hand.setPointerCapture(e.pointerId); E.hand = true; E.vx = E.vy = 0; gap = 0; });
hand.addEventListener('pointermove',e => { const a = fing.get(e.pointerId); if (!a) return; const dx = e.clientX-a[0], dy = e.clientY-a[1], dt = Math.max(8,e.timeStamp-a[2]);
  if (fing.size === 1) { if (!dx && !dy) return; E.free = true; moved = performance.now(); const g = grip(), la = (W.lat0+E.lat)*Math.PI/180, x = -dx*g/Math.max(.25,Math.cos(la)), y = dy*g; E.lon += x; E.lat += y; E.vx = mix(E.vx,x/dt,.5); E.vy = mix(E.vy,y/dt,.5); leave(); }
  fing.set(e.pointerId,[e.clientX,e.clientY,e.timeStamp]); if (fing.size === 2) { const [p,q] = [...fing.values()], d = Math.hypot(p[0]-q[0],p[1]-q[1]); if (gap) { E.free = true; moved = performance.now(); E.want = cl(E.want*gap/d,240,GLOBAL); E.r = cl(E.r*gap/d,240,GLOBAL); } gap = d; } });
for (const n of ['pointerup','pointercancel']) hand.addEventListener(n,e => { const a = fing.get(e.pointerId); fing.delete(e.pointerId); gap = 0; if (!fing.size) { E.hand = false; if (a && e.timeStamp-a[2] > 80) E.vx = E.vy = 0; } });
hand.addEventListener('wheel',e => { if (e.ctrlKey) { e.preventDefault(); E.free = true; moved = performance.now(); E.want = cl(E.want*Math.exp(e.deltaY*.01),240,GLOBAL); } else story.scrollTop += e.deltaY; },{passive:false});
hand.addEventListener('keydown',e => { const d = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]; if (!d) return; e.preventDefault(); E.free = true; moved = performance.now(); const g = Math.min(12,grip()*60); E.lon += d[0]*g; E.lat += d[1]*g; leave(); });
addEventListener('gesturestart',e => { if (!hand.hidden) e.preventDefault(); },{passive:false});
// any other map turns when it is dragged sideways; scrolling on brings it back
let yo = null, yawY = 0; const turns = () => !(S.glass > .01) && !S.A.earth && S.grid < .1 && !S.cover && S.t < .4 && W;
story.addEventListener('pointerdown',e => { yo = turns() && (wide ? e.clientX > col : e.clientY < S.top-8) && !e.target.closest('button,a,.chips') ? {x:e.clientX,l:e.clientX,t:e.timeStamp,on:false} : null; if (yo) yawV = 0; });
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
{ const t = document.createElement('script'); t.src = 'things.js'; t.onload = () => { THINGS = D.things; $('props').innerHTML = [...KINDS,'jet'].map(k => `<img data-k="${k}" alt="" src="${THINGS[k].src}" hidden>`).join(''); $('cast0').innerHTML = KINDS.map(k => `<div><img alt="" src="${THINGS[k].src}"><i></i></div>`).join(''); }; document.body.append(t); }
const g = document.createElement('script'); g.src = 'ground.js'; g.onload = async () => { const w = await World(gcv); if (!w) { const p = document.createElement('p'); p.className = 'gap small'; p.textContent = C.flat; secs[0].querySelector('p').after(p); measure(); window.__ready = -1; return; } engL = w.line(D.eng,2); routeL = D.st.map(s => w.line(s.r,4)); walkL = w.line(D.walk.path,3); W = w; W.size(); root.classList.add('ready'); crop(); window.__ready = 1; const g3 = document.createElement('script'); g3.src = 'earth.js'; g3.onload = async () => { V = await Wide(W); mine(); window.__ready = 2; }; body.append(g3); }; body.append(g);
window.__L = {E,get yaw() { return yaw; },go,at:at_,look,unlook,roam,pick,decide,get S() { return S; },get off() { return off; },set scale(v) { scale = v; size(); },story};
})();
