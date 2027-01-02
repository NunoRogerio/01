'use strict';
// The ground, the light, the fire and the smoke. Knows nothing about the story.
// One unit is a kilometre: x east, y up, z south. Heights are stretched by EX, the same everywhere, so lines of sight stay true.
const EX = 1.35, NP = 190;
const mix = (a,b,t) => a+(b-a)*t, cl = (x,a=0,b=1) => Math.min(b,Math.max(a,x)), sm = (a,b,x) => { x = cl((x-a)/(b-a)); return x*x*(3-2*x); };
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot3 = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], nrm = a => { const l = Math.hypot(...a)||1; return a.map(x => x/l); }, mix3 = (a,b,t) => a.map((v,i) => mix(v,b[i],t));
const dice = s => () => (s = s*16807%2147483647)/2147483647;

async function grid(b64,ny,nx) {          // exact numbers, packed by tools/export.py
  const z = Uint8Array.from(atob(b64),c => c.charCodeAt(0)), r = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), n = ny*nx, o = new Int16Array(n);
  for (let j=0,k=0;j<ny;j++) for (let i=0;i<nx;i++,k++) o[k] = (r[k]|r[n+k]<<8)+(i?o[k-1]:0)+(j?o[k-nx]:0)-(i&&j?o[k-nx-1]:0);
  return o;
}
const picture = b64 => { const i = new Image(); i.src = 'data:image/webp;base64,'+b64; return i.decode().then(() => i); };

async function World(cv) {
  const gl = cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'}); if (!gl || typeof DecompressionStream === 'undefined') return null;
  const mb = D.mid.b, lon0 = (mb[0]+mb[1])/2, lat0 = (mb[2]+mb[3])/2, KX = 111.320*Math.cos(lat0*Math.PI/180), KZ = 110.99;
  const X = lon => (lon-lon0)*KX, Z = lat => (lat0-lat)*KZ;

  // ---- heights, three grids melted into each other at the edges
  const layer = async k => { const d = D[k], r = await grid(d.h,d.ny,d.nx), q = (k === 'near' ? .5 : 1)/1000*EX; return {k,nx:d.nx,ny:d.ny,H:Float32Array.from(r,v => v*q),x0:X(d.b[0]),x1:X(d.b[1]),z0:Z(d.b[3]),z1:Z(d.b[2])}; };
  const [near,mid,far,nl,na,ft,f0,nc] = await Promise.all([layer('near'),layer('mid'),layer('far'),grid(D.need[0],D.mid.ny,D.mid.nx),grid(D.need[1],D.mid.ny,D.mid.nx),grid(D.fire[0],D.near.ny,D.near.nx),grid(D.fire[1],D.near.ny,D.near.nx),grid(D.near.c,D.near.ny,D.near.nx)]);
  const bil = (H,l,x,z) => { const u = cl((x-l.x0)/(l.x1-l.x0)*(l.nx-1),0,l.nx-1.001), v = cl((z-l.z0)/(l.z1-l.z0)*(l.ny-1),0,l.ny-1.001), i = u|0, j = v|0, a = u-i, b = v-j, k = j*l.nx+i; return mix(mix(H[k],H[k+1],a),mix(H[k+l.nx],H[k+l.nx+1],a),b); };
  const inside = (l,x,z,e=0) => x > l.x0+e && x < l.x1-e && z > l.z0+e && z < l.z1-e;
  const melt = (a,b,r) => { for (let j=0,k=0;j<a.ny;j++) for (let i=0;i<a.nx;i++,k++) { const x = mix(a.x0,a.x1,i/(a.nx-1)), z = mix(a.z0,a.z1,j/(a.ny-1)), e = Math.min(x-a.x0,a.x1-x,z-a.z0,a.z1-z); if (e < r) a.H[k] = mix(bil(b.H,b,x,z),a.H[k],sm(0,r,e)); } };
  melt(mid,far,.7); melt(near,mid,.2);
  const ground = (x,z) => { const l = inside(near,x,z) ? near : inside(mid,x,z) ? mid : far; return bil(l.H,l,x,z); };
  const at = (lon,lat,up=0) => { const x = X(lon), z = Z(lat); return [x,ground(x,z)+up/1000*EX,z]; };
  // Highway 130 sits on a shelf cut into the hill: level it, and keep its surface for the view from a car
  const deck = []; { let p = null; for (const a of D.road) { const x = X(a[0]), z = Z(a[1]); if (p) { const n = Math.max(1,Math.ceil(Math.hypot(x-p[0],z-p[1])/.009)); for (let k=1;k<=n;k++) deck.push([mix(p[0],x,k/n),0,mix(p[1],z,k/n)]); } p = [x,z]; }
    for (let r=0;r<2;r++) { const q = deck.map(a => [a[0],a[2]]); deck.forEach((a,i) => { if (i > 1 && i < deck.length-2) { a[0] = (q[i-2][0]+q[i-1][0]*2+q[i][0]*3+q[i+1][0]*2+q[i+2][0])/9; a[2] = (q[i-2][1]+q[i-1][1]*2+q[i][1]*3+q[i+1][1]*2+q[i+2][1])/9; } }); }
    const h = deck.map(a => ground(a[0],a[2])), n = h.length; deck.forEach((a,i) => { let t = 0, c = 0; for (let k=-7;k<=7;k++) if (h[i+k] != null) { const w = 8-Math.abs(k); t += h[i+k]*w; c += w; } a[1] = t/c; });
    const cx = (near.x1-near.x0)/(near.nx-1), cz = (near.z1-near.z0)/(near.ny-1), best = new Map(); deck.forEach(a => { if (!inside(near,a[0],a[2],.06)) return; const i0 = Math.round((a[0]-near.x0)/cx), j0 = Math.round((a[2]-near.z0)/cz); for (let j=j0-2;j<=j0+2;j++) for (let i=i0-2;i<=i0+2;i++) { const d = Math.hypot(near.x0+i*cx-a[0],near.z0+j*cz-a[2]), k = j*near.nx+i, b = best.get(k); if (d < .02 && (!b || d < b[0])) best.set(k,[d,a[1]]); } }); for (const [k,[d,y]] of best) near.H[k] = mix(y-.0006,near.H[k],sm(.010,.020,d)); }
  const IG = at(...D.ig);

  // ---- gl
  const prog = (v,f) => { const p = gl.createProgram(); for (const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]) { const h = gl.createShader(t); gl.shaderSource(h,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n'+s); gl.compileShader(h); if (!gl.getShaderParameter(h,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p,h); } gl.linkProgram(p); if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++) { const n = gl.getActiveUniform(p,i).name; u[n] = gl.getUniformLocation(p,n); } return {p,u}; };
  const tex = (unit,wrap,mips,put) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE); put(); if (mips) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,wrap); return t; };
  const pic = (unit,i) => tex(unit,gl.CLAMP_TO_EDGE,false,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i));
  const buf = (d,loc,n,stride=0,off=0,div=0,use=gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,d,use); attr(loc,n,stride,off,div); return b; };
  const attr = (loc,n,stride,off,div=0) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride*4,off*4); gl.vertexAttribDivisor(loc,div); };
  const vao = f => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; };

  const SUN = nrm([-.745,.559*EX/1.2,.363]), vec = v => v.map(x => x.toFixed(4)).join(',');
  const NEAR = [near.x0,near.z0,near.x1,near.z1], MID = [mid.x0,mid.z0,mid.x1,mid.z1];
  // shared by everything that stands on the ground: who can see it, the day it has, the haze
  const COMMON = `uniform sampler2D uNeed,uFire,uNoise,uWide,uYou;uniform vec3 eye,page;uniform vec4 WB;uniform float see,a,b,wa,wb,m,t,dark,fogk,ink,wide,mode,mins,you,yw[10];
const vec4 NEAR=vec4(${vec(NEAR)}),MID=vec4(${vec(MID)});const vec3 SUN=vec3(${vec(SUN)});
float far2(vec2 p){vec2 q=clamp((p-WB.xy)/(WB.zw-WB.xy),.002,.998);float w=0.;if(wide>0.){vec3 n=vec3(textureLod(uWide,vec2(q.x,q.y/3.),0.).r,textureLod(uWide,vec2(q.x,(1.+q.y)/3.),0.).r,textureLod(uWide,vec2(q.x,(2.+q.y)/3.),0.).r)*31.875;n=1.-smoothstep(mins-.4,mins+.4,n);w=mix(mix(n.x,n.y,min(mode,1.)),n.z,max(mode-1.,0.))*wide;}
if(you>0.)for(int i=0;i<10;i++)if(yw[i]>.01)w=max(w,smoothstep(.3,.7,textureLod(uYou,vec2((q.x+float(i%2))*.5,(q.y+float(i/2))*.2),0.).r)*yw[i]*you);return w;}
float lit0(vec2 p){vec2 q=(p-MID.xy)/(MID.zw-MID.xy),e=min(p-MID.xy,MID.zw-p);if(min(e.x,e.y)<=0.)return see;vec2 n=textureLod(uNeed,q,0.).rg*765.;float la=wa*(1.-smoothstep(a-9.,a+9.,n.x)),lb=wb*(1.-smoothstep(b-9.,b+9.,n.y));return max(see,max(la,lb)*smoothstep(0.,.8,min(e.x,e.y)));}
float lit(vec2 p){float w=max(wide,you);return w>0.?mix(lit0(p),far2(p),w):lit0(p);}
vec2 burn(vec2 p){vec2 q=(p-NEAR.xy)/(NEAR.zw-NEAR.xy);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec2(999.);return textureLod(uFire,q,0.).rg;}
vec3 day(vec3 c,float l){float g=dot(c,vec3(.3,.59,.11));vec3 u=mix(mix(vec3(.20,.27,.34),vec3(.70,.78,.85),g),mix(vec3(.05,.075,.10),vec3(.36,.45,.53),g),dark);return mix(u,c*mix(1.,.86,dark),l);}
vec3 haze(vec3 c,vec3 w){float d=distance(eye,w);return mix(c,page,1.-exp(-pow(d*fogk,1.6)));}
`;
  const LAND = prog(`layout(location=0) in float h;uniform ivec2 N;uniform vec4 B;uniform mat4 M;out vec3 w;out vec2 uv;void main(){uv=vec2(gl_VertexID%N.x,gl_VertexID/N.x)/vec2(N-1);w=vec3(mix(B.x,B.z,uv.x),h,mix(B.y,B.w,uv.y));gl_Position=M*vec4(w,1.);}`,
  `in vec3 w;in vec2 uv;out vec4 o;uniform sampler2D uLight,uCov;uniform ivec2 N;uniform int lay;uniform float stack,wood,sw;uniform vec4 hole,iso;${COMMON}
float cv(vec2 u,float k){float e=.0016*stack;return texture(uCov,vec2(u.x,(clamp(u.y,e,1.-e)+k)/stack)).r;}
void main(){if(lay>0&&w.x>hole.x&&w.z>hole.y&&w.x<hole.z&&w.z<hole.w)discard;
vec2 s=mix(.5/vec2(N),1.-.5/vec2(N),uv);float sun=texture(uLight,vec2(s.x,s.y*.5)).r,sky=texture(uLight,vec2(s.x,.5+s.y*.5)).r;
float n1=texture(uNoise,w.xz*.33).r,n2=texture(uNoise,w.xz*2.7+.3).r,n3=texture(uNoise,w.xz*13.+.7).r;
vec3 c=lay==0?texture(uCov,s).rgb:vec3(cv(uv,0.),cv(uv,1.),cv(uv,2.));float tree=c.r,bush=lay<2?c.g:0.,bare=lay<2?c.b:0.,town=lay==2?c.g:0.,water=lay==2?c.b:0.;
float dn=distance(eye,w),n4=texture(uNoise,w.xz*74.).r;
float cn=smoothstep(.30,.70,tree+(n3-.5)*.8+(n2-.5)*.35);
if(lay==0){vec2 q=s+vec2(-.0016,.0012);sun*=1.-.5*texture(uCov,q).r*wood*(1.-.4*tree);}
vec3 al=mix(vec3(.80,.62,.37),vec3(.95,.82,.57),clamp(.15+n1*.9+.16*w.y,0.,1.))*(.90+.2*n3);al=mix(al,vec3(.58,.53,.31),bush*.85);al=mix(al,vec3(.83,.78,.70),bare*.8);
al=mix(al,mix(vec3(.28,.34,.18),vec3(.45,.49,.27),n2*.6+n3*.5),cn*mix(.96,.80,lay==0?wood:0.));
al=mix(al,vec3(.80,.79,.77)*(.86+.3*n3),town*.9);al=mix(al,vec3(.60,.72,.78),smoothstep(.35,.65,water));if(lay==2)al=mix(al,vec3(.97,.94,.88),cv(uv,3.)*.7);
al*=mix(1.,.72+.56*n4,smoothstep(.7,.04,dn));sun=mix(sun,.62,smoothstep(.35,.65,water));
vec3 col=al*(sky*vec3(.52,.60,.76)*.86+sun*vec3(1.10,.98,.78)*.98);col=col*(1.+col*.10)/(1.+col*.30)*1.10;
float l=lit(w.xz);col=day(col,l);
if(ink>0.){float e=w.y*1000./${EX}/40.,f=fwidth(e),e5=e/5.,f5=f/5.,ln=(1.-smoothstep(f*.5,f*1.3,abs(fract(e-.5)-.5)))*(1.-smoothstep(.2,.55,f)),l5=(1.-smoothstep(f5*.6,f5*1.7,abs(fract(e5-.5)-.5)))*(1.-smoothstep(.25,.6,f5));vec3 pen=mix(vec3(.30,.40,.49),vec3(.62,.72,.80),dark);vec3 pl=mix(page,pen,.10+.16*(1.-sun*.9-sky*.1));col=mix(col,mix(pl,pen,max(ln*.20,l5*.5)),ink);}
if(iso.w>0.||m>.05){vec2 T=burn(w.xz);
 if(iso.w>0.){float F=min(mix(T.y,T.x,iso.z),300.),f=clamp(fwidth(F),1e-4,12.),h=fract((w.x+w.z)*22.);float i1=step(F,iso.x),i2=step(F,iso.y),ln=max(1.-smoothstep(f*1.,f*2.2,abs(F-iso.x)),1.-smoothstep(f*1.,f*2.2,abs(F-iso.y)));vec3 k=mix(vec3(.80,.22,.05),vec3(1.,.50,.26),dark);col=mix(col,k,iso.w*(i1*.62+(i2-i1)*(.20+.26*smoothstep(.45,.55,h))));col=mix(col,mix(vec3(1.,.97,.92),vec3(1.,.90,.80),dark),ln*iso.w*.95);}
 if(m>.05&&T.x<200.){float x=m-T.x-(n3-.5)*1.1;float ash=smoothstep(.45,.8,n3)*smoothstep(4.,40.,x);vec3 ch=mix(vec3(.085,.078,.078),vec3(.36,.34,.33),ash)*(.55+.6*sun+.3*sky);float ho=exp(-max(x,0.)*.75),fl=.82+.18*sin(t*6.+n2*40.);vec3 em=mix(vec3(.78,.16,.03),vec3(1.,.74,.28),ho*fl);col=mix(col,mix(ch,em,smoothstep(.06,.75,ho)),smoothstep(-.15,.1,x));col+=vec3(.85,.30,.06)*exp(min(x,0.)*1.1)*(1.-smoothstep(-.15,.1,x))*.55*max(.35,1.-see*.4);}}
vec2 ed=min(uv,1.-uv);float k=lay==2?smoothstep(0.,.13,min(ed.x,ed.y)):1.;o=vec4(mix(page,haze(col,w),max(k,sw)),mix(1.,k,sw));}`);

  const TREE = prog(`layout(location=0) in vec2 q;layout(location=1) in vec4 p;layout(location=2) in vec2 s;uniform mat4 M;uniform vec3 R,U,F;uniform sampler2D uLight;uniform float big;${COMMON}out vec2 v;out vec3 c,n0;flat out float id;
void main(){vec2 g=(p.xz-NEAR.xy)/(NEAR.zw-NEAR.xy);float x=m-burn(p.xz).x,bt=smoothstep(0.,1.6,x),sz=p.w*big*mix(1.,.5,bt);vec3 k=vec3(p.x,p.y+sz*.85,p.z);v=q*1.12;id=s.x*40.;
float sun=textureLod(uLight,vec2(g.x,g.y*.5),0.).r,sky=textureLod(uLight,vec2(g.x,.5+g.y*.5),0.).r;vec3 al=mix(vec3(.25,.33,.15),vec3(.47,.50,.24),s.x);al=mix(al,vec3(.60,.52,.25),step(.93,s.y)*.6);
c=al*(.45+.60*sky)*vec3(.66,.74,.82);n0=al*(.46+.86*sun)*vec3(1.22,1.10,.84);float l=lit(p.xz);c=day(c,l);n0=day(n0,l);
vec3 ch=vec3(.10,.09,.09);c=mix(c,ch,bt);n0=mix(n0,ch*1.5,bt);float hot=exp(-abs(x-.5)*1.6)*step(.05,m);c=mix(c,vec3(.95,.38,.06),hot*.8);n0=mix(n0,vec3(1.,.72,.28),hot*.8);
c=haze(c,k);n0=haze(n0,k);gl_Position=M*vec4(k+(R*v.x+U*v.y)*sz,1.);gl_PointSize=1.;}`,
  `in vec2 v;in vec3 c,n0;flat in float id;out vec4 o;uniform sampler2D uNoise;uniform vec3 R,U,F;const vec3 S=vec3(${vec(SUN)});void main(){float k=texture(uNoise,v*.16+vec2(id*.173,id*.317)).r-.5,r=length(v*vec2(1.,1.1))*(1.+k*.75),e=fwidth(r),al=1.-smoothstep(1.-e,1.+e*.5,r);if(al<.05)discard;vec3 n=normalize(R*(v.x+k*.9)+U*(v.y+k*.9)-F*sqrt(max(0.,1.-r*r)));o=vec4(mix(c,n0,clamp(dot(n,S)*.72+.36+k*.7,0.,1.)),al);}`);

  const BOX = prog(`layout(location=0) in vec3 q;layout(location=1) in vec3 n;layout(location=2) in vec4 p;layout(location=3) in vec4 s;uniform mat4 M;${COMMON}out vec3 c;
void main(){float ca=cos(s.w),sa=sin(s.w);vec3 k=q*vec3(s.x,s.y,s.z),d=vec3(k.x*ca-k.z*sa,k.y,k.x*sa+k.z*ca),nn=vec3(n.x*ca-n.z*sa,n.y,n.x*sa+n.z*ca);vec3 w=p.xyz+d;float f=max(0.,dot(nn,SUN));vec3 al=mix(vec3(.93,.90,.84),vec3(.97,.97,.96),p.w);al=mix(al,vec3(.72,.42,.30),step(.5,n.y)*(1.-p.w)*.55);c=al*(vec3(.50,.56,.68)+f*vec3(.72,.64,.50));float bt=smoothstep(0.,3.,m-burn(p.xz).x);c=day(c,lit(p.xz));c=mix(c,vec3(.10,.09,.09),bt*.9);c=haze(c,w);gl_Position=M*vec4(w,1.);}`,
  `in vec3 c;out vec4 o;void main(){o=vec4(c,1.);}`);

  const LINE = prog(`layout(location=0) in vec3 p;layout(location=1) in vec3 q;layout(location=2) in vec2 s;uniform mat4 M;uniform vec2 res;uniform float px,km,lift,pm,nr;out float y,l,hw;out vec3 w;
void main(){vec4 A=M*vec4(p,1.),B=M*vec4(q,1.);w=p;if(A.w<nr||B.w<nr){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 d=(B.xy/B.w-A.xy/A.w)*res;float n=length(d);d=n>1e-4?d/n:vec2(1,0);float sd=sign(s.x);if(abs(s.x)>1.5)d=-d;hw=max(px,km*res.y*pm/A.w);float W=hw+1.5;y=sd*W;vec2 k=vec2(-d.y,d.x)*sd*W-d*min(W*.5,2.);l=s.y;gl_Position=vec4(A.xy+k/res*A.w,A.z-lift*A.w,A.w);}`,
  `in float y,l,hw;in vec3 w;out vec4 o;uniform vec4 col;uniform vec2 rng;uniform vec3 dash;${COMMON}void main(){if(l<rng.x||l>rng.y)discard;if(dash.x>0.&&fract(l/dash.x-dash.z)>dash.y)discard;float al=col.a*(1.-smoothstep(hw-.5,hw+.7,abs(y)));vec3 c=col.rgb;if(dash.y<0.)c=day(c,lit(w.xz)*.85+.15);o=vec4(haze(c,w),al);}`);

  const DECK = prog(`layout(location=0) in vec3 p;layout(location=1) in vec2 s;uniform mat4 M;${COMMON}out vec2 v;out vec3 w;void main(){v=s;w=p;gl_Position=M*vec4(p,1.);}`,
  `in vec2 v;in vec3 w;out vec4 o;${COMMON}void main(){float n=texture(uNoise,w.xz*60.).r,a=fwidth(v.x)*1.2;vec3 c=mix(vec3(.46,.45,.45),vec3(.58,.57,.56),n);float y=1.-smoothstep(.028,.028+a,abs(abs(v.x)-.055)),e=1.-smoothstep(.02,.02+a,abs(abs(v.x)-.86));c=mix(c,vec3(.93,.74,.28),y*.9);c=mix(c,vec3(.93,.92,.88),e*.85);o=vec4(haze(day(c,lit(w.xz)),w),1.);}`);

  const FLAME = prog(`layout(location=0) in vec2 q;layout(location=1) in vec3 p;layout(location=2) in vec2 s;uniform mat4 M;uniform vec3 R;uniform float m,t,big;out vec2 v;out float k,id;
void main(){float x=m-s.x,a=smoothstep(-.1,.25,x)*(1.-smoothstep(.9,2.4,x));id=s.y*40.;float h=(.006+.017*s.y*s.y)*big*a*(.85+.3*sin(t*(5.+s.y*6.)+id));v=q;k=a*(.75+.25*s.y);vec3 b=p+R*(q.x*(h*.42+.004*big)+(q.y+1.)*h*.16*sin(t*2.3+id))+vec3(0,(q.y+1.)*h*.62-.002,0);gl_Position=M*vec4(b,1.);gl_Position.z-=.0006*gl_Position.w;}`,
  `in vec2 v;in float k,id;out vec4 o;uniform float t;uniform sampler2D uNoise;void main(){float y=v.y*.5+.5,n=texture(uNoise,vec2(v.x*.10+id,y*.16-t*.42+id)).r-.5;float x=v.x+n*1.5*y;float w=mix(.92,.10,pow(y,.9))*(1.+n*.8);float a=(1.-smoothstep(w*.45,w,abs(x)))*smoothstep(0.,.12,y)*(1.-smoothstep(.82,1.,y));if(a<.01)discard;vec3 c=mix(vec3(1.,.90,.56),vec3(1.,.55,.12),smoothstep(0.,.5,y+abs(x)*.5));c=mix(c,vec3(.84,.16,.03),smoothstep(.45,1.,y));a*=k;o=vec4(c*a,a*.75);}`);

  const PUFF = prog(`layout(location=0) in vec2 q;layout(location=1) in vec4 p;layout(location=2) in vec4 s;uniform mat4 M;uniform vec3 R,U;out vec2 v,g;out vec4 k;
void main(){float c=cos(s.x),d=sin(s.x);v=q;g=vec2(q.x*c-q.y*d,q.x*d+q.y*c);k=vec4(s.yzw,s.x);gl_Position=M*vec4(p.xyz+(R*q.x+U*q.y)*p.w,1.);}`,
  `in vec2 v,g;in vec4 k;out vec4 o;uniform sampler2D uPuff;uniform vec3 lo,hi,page;uniform vec2 sv;void main(){vec4 x=texture(uPuff,(g*.5+.5)*.5+vec2(mod(floor(k.z*4.),2.),floor(k.z*2.))*.5);float al=x.a*k.x;if(al<.004)discard;vec2 n=x.rg*2.-1.;float c=cos(-k.w),d=sin(-k.w);n=vec2(n.x*c-n.y*d,n.x*d+n.y*c);float f=clamp(.5+.62*dot(n,sv)+.12*v.y,0.,1.);vec3 col=mix(lo,hi,f);col=mix(vec3(.50,.39,.32)*(.55+.55*f),col,k.y);o=vec4(col,al);}`);

  const SKY = prog(`out vec2 n;void main(){n=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(n,1.,1.);}`,`in vec2 n;out vec4 o;uniform vec3 R,U,F,page,top;uniform vec4 k;void main(){vec3 d=normalize(F+R*(n.x-k.z)/k.x+U*(n.y-k.w)/k.y);o=vec4(mix(page,top,smoothstep(0.,.55,d.y)),1.);}`);
  const QUAD = prog(`layout(location=0) in vec2 q;uniform vec4 r;out vec2 v;void main(){v=q;gl_Position=vec4(r.xy+q*r.zw,0.,1.);}`,`in vec2 v;out vec4 o;uniform sampler2D uWin;uniform vec4 col;uniform vec2 sz;uniform float rad,pic;void main(){vec2 d=abs(v)*sz-sz+rad;float e=length(max(d,0.))+min(max(d.x,d.y),0.)-rad;float a=rad>0.?1.-smoothstep(-.7,.7,e):1.;vec3 c=pic>0.?texture(uWin,v*.5+.5).rgb:col.rgb;o=vec4(c,a*col.a);}`);

  // ---- textures: 0 light, 1 cover, 2 need, 3 fire, 4 noise, 5 puff, 6 windows, 7 minutes, 8 the week
  const noise = (n,f) => { const o = new Float32Array(n*n), r = dice(f); for (let p=8,w=.5;p<=64;p*=2,w*=.55) { const g = Float32Array.from({length:p*p},r); for (let j=0,k=0;j<n;j++) for (let i=0;i<n;i++,k++) { const u = i/n*p, v = j/n*p, a = u|0, b = v|0, x = sm(0,1,u-a), y = sm(0,1,v-b), c = (a+1)%p, d = (b+1)%p; o[k] += w*mix(mix(g[b*p+a],g[b*p+c],x),mix(g[d*p+a],g[d*p+c],x),y); } } return o; };
  const Nn = 256, nz = noise(Nn,7); let lo = 9, hi = -9; for (const v of nz) { lo = Math.min(lo,v); hi = Math.max(hi,v); }
  tex(4,gl.REPEAT,true,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,Nn,Nn,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from(nz,v => (v-lo)/(hi-lo)*255)));
  { const n = 128, P = new Uint8Array(4*n*n*4), q = noise(256,31); for (let c=0;c<4;c++) { const h = new Float32Array(n*n); for (let j=0;j<n;j++) for (let i=0;i<n;i++) { const u = i/n*2-1, v = j/n*2-1, r = Math.hypot(u,v), f = q[((j+(c>>1)*128)%256)*256+(i+(c&1)*128)%256]; h[j*n+i] = Math.max(0,1-r*1.08)*.9+(f-.5)*.75*sm(1.02,.25,r); }
      for (let j=0;j<n;j++) for (let i=0;i<n;i++) { const k = j*n+i, r = Math.hypot(i/n*2-1,j/n*2-1), dx = h[j*n+Math.max(0,i-2)]-h[j*n+Math.min(n-1,i+2)], dy = h[Math.max(0,j-2)*n+i]-h[Math.min(n-1,j+2)*n+i], o = ((j+(c>>1)*n)*2*n+i+(c&1)*n)*4; P[o] = cl(.5+dx*4)*255; P[o+1] = cl(.5+dy*4)*255; P[o+2] = 255; P[o+3] = sm(.10,.72,h[k])*sm(1,.72,r)*255; } }
    tex(5,gl.CLAMP_TO_EDGE,true,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2*n,2*n,0,gl.RGBA,gl.UNSIGNED_BYTE,P)); }
  { const n = nl.length, a = new Uint8Array(n*2); for (let i=0;i<n;i++) { a[i*2] = nl[i]; a[i*2+1] = na[i]; } tex(2,gl.CLAMP_TO_EDGE,false,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,mid.nx,mid.ny,0,gl.RG,gl.UNSIGNED_BYTE,a)); }
  { const n = ft.length, a = new Float32Array(n*2); for (let i=0;i<n;i++) { a[i*2] = ft[i] >= 3599 ? 400 : ft[i]/20; a[i*2+1] = f0[i] >= 3599 ? 400 : f0[i]/20; } tex(3,gl.CLAMP_TO_EDGE,false,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,near.nx,near.ny,0,gl.RG,gl.FLOAT,a)); }
  for (const l of [near,mid,far]) { l.light = pic(0,await picture(D[l.k].l)); l.cov = l === near ? tex(1,gl.CLAMP_TO_EDGE,true,() => { const a = new Uint8Array(nc.length*3); nc.forEach((c,i) => { if (c) a[i*3+c-1] = 255; }); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,near.nx,near.ny,0,gl.RGB,gl.UNSIGNED_BYTE,a); }) : pic(1,await picture(D[l.k].c)); }

  // ---- meshes
  const mesh = (l,steps) => { l.vao = vao(() => { const h = Float32Array.from(l.H); if (l !== far) for (let j=0,k=0;j<l.ny;j++) for (let i=0;i<l.nx;i++,k++) if (!i || !j || i === l.nx-1 || j === l.ny-1) h[k] -= .14; buf(h,0,1); });
    l.idx = steps.map(s => { const nx = Math.ceil((l.nx-1)/s), ny = Math.ceil((l.ny-1)/s), I = new Uint32Array(nx*ny*6); let q = 0; for (let j=0;j<ny;j++) for (let i=0;i<nx;i++) { const a = j*s*l.nx+i*s, b = j*s*l.nx+Math.min((i+1)*s,l.nx-1), c = Math.min((j+1)*s,l.ny-1)*l.nx+i*s, d = c-i*s+Math.min((i+1)*s,l.nx-1); I[q++]=a;I[q++]=c;I[q++]=b;I[q++]=b;I[q++]=c;I[q++]=d; } const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW); return {b,n:q}; }); };
  mesh(near,[1,2]); mesh(mid,[2]); mesh(far,[2]);
  const ring = [-1,-1,1,-1,-1,1,1,1], QB = new Float32Array(ring);

  // roads and other lines, resampled so they follow the ground
  const path = (pts,up=3) => { const o = []; for (let i=0;i<pts.length;i++) { const a = [X(pts[i][0]),Z(pts[i][1])]; if (!i) { o.push(a); continue; } const p = o[o.length-1], d = Math.hypot(a[0]-p[0],a[1]-p[1]), st = inside(near,...a) ? .012 : inside(mid,...a) ? .04 : .12, n = Math.max(1,Math.ceil(d/st)); for (let k=1;k<=n;k++) o.push([mix(p[0],a[0],k/n),mix(p[1],a[1],k/n)]); } let l = 0; return o.map((p,i) => { if (i) l += Math.hypot(p[0]-o[i-1][0],p[1]-o[i-1][1]); const u = inside(near,...p,.1) ? up : inside(mid,...p,.3) ? up+8 : up+34; return {p:[p[0],ground(...p)+u/1000*EX,p[1]],l}; }); };
  const line = (pts,up) => { const P = path(pts,up), n = P.length-1, V = new Float32Array(n*4*8), I = new Uint32Array(n*6); let k = 0, q = 0; for (let i=0;i<n;i++) { const a = P[i], b = P[i+1]; for (const [s,t,x,y] of [[-1,a,a.p,b.p],[1,a,a.p,b.p],[-2,b,b.p,a.p],[2,b,b.p,a.p]]) { V.set([...x,...y,s,t.l],k); k += 8; } const o = i*4; I.set([o,o+1,o+2,o+2,o+1,o+3],q); q += 6; } const v = vao(() => { buf(V,0,3,8,0); attr(1,3,8,3); attr(2,2,8,6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW); });
    return {v,n:q,len:P[n].l,at(f) { const e = f*this.len; let i = 1; while (i < n && P[i].l < e) i++; return mix3(P[i-1].p,P[i].p,cl((e-P[i-1].l)/(P[i].l-P[i-1].l||1))); }}; };
  const road = line(D.road,2);

  const deckN = deck.length, deckV = vao(() => { const V = new Float32Array(deckN*10); let l = 0; deck.forEach((a,i) => { const b = deck[Math.min(i+1,deckN-1)], c = deck[Math.max(i-1,0)], dx = b[0]-c[0], dz = b[2]-c[2], n = Math.hypot(dx,dz)||1, x = -dz/n*.0039, z = dx/n*.0039; V.set([a[0]-x,a[1]+.0002,a[2]-z,-1,l,a[0]+x,a[1]+.0002,a[2]+z,1,l],i*10); l += n/2; }); buf(V,0,3,5,0); attr(1,2,5,3); });
  const drive = f => { const e = cl(f)*(deckN-1), i = Math.min(deckN-2,e|0); return mix3(deck[i],deck[i+1],e-i); };

  // trees where the satellite sees trees, kept off roads, roofs and the lines of sight
  const rnd = dice(11), cw = (near.x1-near.x0)/(near.nx-1), ch = (near.z1-near.z0)/(near.ny-1), clear = new Uint8Array(near.nx*near.ny), wipe = (x,z,r) => { const i0 = (x-near.x0)/cw, j0 = (z-near.z0)/ch, n = Math.ceil(r/cw); for (let j=-n;j<=n;j++) for (let i=-n;i<=n;i++) { const a = Math.round(i0)+i, b = Math.round(j0)+j; if (a >= 0 && b >= 0 && a < near.nx && b < near.ny && Math.hypot((a-i0)*cw,(b-j0)*ch) <= r) clear[b*near.nx+a] = 1; } };
  for (const p of path(D.road)) wipe(p.p[0],p.p[2],.011); for (const b of D.bld) if (inside(near,X(b[0]),Z(b[1]))) wipe(X(b[0]),Z(b[1]),.022);
  const sights = [...D.eyes,D.lick].map(e => ({a:[X(e.lon),e.z/1000*EX,Z(e.lat)]})); for (const s of sights) { if (inside(near,s.a[0],s.a[2])) wipe(s.a[0],s.a[2],.075); s.d = [IG[0]-s.a[0],IG[2]-s.a[2]]; s.l = Math.hypot(...s.d); }
  const tr = []; for (let j=3;j<near.ny-3;j++) for (let i=3;i<near.nx-3;i++) { const k = j*near.nx+i, c = nc[k]; if (!(c === 1 || c === 2) || clear[k] || rnd() > (c === 1 ? .34 : .2)) continue; const x = near.x0+(i+rnd()-.5)*cw, z = near.z0+(j+rnd()-.5)*ch, y = ground(x,z), r = c === 1 ? .0052+.0036*rnd() : .0026+.0012*rnd();
    if (sights.some(s => { const f = ((x-s.a[0])*s.d[0]+(z-s.a[2])*s.d[1])/(s.l*s.l); if (f < .02 || f > 1) return false; const e = Math.abs((x-s.a[0])*s.d[1]-(z-s.a[2])*s.d[0])/s.l; return e < .016 && y+r*2.2 > mix(s.a[1],IG[1]+.012,f)-.004; })) continue; tr.push([x,y,z,r,rnd(),rnd()]); }
  for (let i=tr.length-1;i>0;i--) { const j = (rnd()*(i+1))|0; [tr[i],tr[j]] = [tr[j],tr[i]]; }
  const treeV = vao(() => { buf(QB,0,2); buf(new Float32Array(tr.flat()),1,4,6,0,1); attr(2,2,6,4,1); });

  // buildings where they are; the two big domes of the observatory
  const C8 = [[0,1,0,[-1,1,-1],[-1,1,1],[1,1,-1],[1,1,1]],[1,0,0,[1,0,1],[1,0,-1],[1,1,1],[1,1,-1]],[-1,0,0,[-1,0,-1],[-1,0,1],[-1,1,-1],[-1,1,1]],[0,0,1,[-1,0,1],[1,0,1],[-1,1,1],[1,1,1]],[0,0,-1,[1,0,-1],[-1,0,-1],[1,1,-1],[-1,1,-1]]], bx = [], bi = []; C8.forEach((f,k) => { for (const p of f.slice(3)) bx.push(...p,f[0],f[1],f[2]); bi.push(...[0,1,2,2,1,3].map(x => x+k*4)); });
  const domes = [[-121.64293,37.34122,.019],[-121.63720,37.34303,.023]], hs = D.bld.filter(b => domes.every(d => Math.hypot((b[0]-d[0])*KX,(b[1]-d[1])*KZ) > .02)).map(b => [...at(b[0],b[1],-2),rnd() < .5 ? 0 : 1,.0062+.005*rnd(),.0075*EX,.0050+.002*rnd(),rnd()*3]);
  const boxV = vao(() => { buf(new Float32Array(bx),0,3,6,0); attr(1,3,6,3); buf(new Float32Array(hs.flat()),2,4,8,0,1); attr(3,4,8,4,1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(bi),gl.STATIC_DRAW); });
  const dv = [], di = []; for (let j=0;j<=5;j++) for (let i=0;i<=14;i++) { const a = i/14*Math.PI*2, e = j/5*Math.PI/2, n = [Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)]; dv.push(...n,...n); if (i < 14 && j < 5) { const k = j*15+i; di.push(k,k+15,k+1,k+1,k+15,k+16); } }
  const domeV = vao(() => { buf(new Float32Array(dv),0,3,6,0); attr(1,3,6,3); buf(new Float32Array(domes.map(d => [...at(d[0],d[1],4),1,d[2],d[2]*1.15,d[2],0]).flat()),2,4,8,0,1); attr(3,4,8,4,1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(di),gl.STATIC_DRAW); });

  // flames: every cell that burns, in the order it does
  const fc = []; for (let j=2;j<near.ny-2;j++) for (let i=2;i<near.nx-2;i++) { const T = ft[j*near.nx+i]/20; if (T < 125) fc.push([T,i,j]); } fc.sort((a,b) => a[0]-b[0]); const FT = Float32Array.from(fc,c => c[0]), fa = new Float32Array(fc.length*5); fc.forEach(([T,i,j],k) => { const x = near.x0+(i+rnd()-.5)*cw, z = near.z0+(j+rnd()-.5)*ch; fa.set([x,ground(x,z),z,T,rnd()],k*5); });
  const first = v => { let a = 0, b = FT.length; while (a < b) { const c = (a+b)>>1; if (FT[c] < v) a = c+1; else b = c; } return a; };
  let flameB; const flameV = vao(() => { buf(QB,0,2); flameB = buf(fa,1,3,5,0,1); attr(2,2,5,3,1); });
  const PD = new Float32Array(NP*8); let puffB; const puffV = vao(() => { buf(QB,0,2); puffB = buf(PD,1,4,8,0,1,gl.DYNAMIC_DRAW); attr(2,4,8,4,1); });
  const quadV = vao(() => buf(QB,0,2)), seeds = Array.from({length:NP},(_,i) => [i/NP,rnd(),rnd(),rnd(),rnd(),rnd()]);
  const reach = (a,m) => { const n = D.front[0].length, u = ((a/Math.PI/2%1)+1)%1*n, i = u|0, f = u-i, k = cl(m/3,0,D.front.length-1.001), j = k|0, g = k-j, R = D.front; return mix(mix(R[j][i%n],R[j][(i+1)%n],f),mix(R[j+1][i%n],R[j+1][(i+1)%n],f),g)/1000; };
  const top = m => Math.min(.85,.02*m)*EX;                       // smoke climbs 20 m a minute
  // where each puff is now: born at the edge of the fire, it climbs, spreads and leans with the wind
  const puffs = (m,now,F,eye) => { const H = top(m), tw = sm(D.shift-.5,D.shift+5,m), ws = mix(.22,1.05,tw), wd = [mix(1,-.62,tw),0,mix(.25,.78,tw)], grow = cl(Math.sqrt(D.ac[Math.min(124,m|0)]*.00405)*.5,.004,.5), out = []; if (H < .003) return 0;
    for (const s of seeds) { const age = now*.022*(.75+.5*s[1])+s[0], c = Math.floor(age), f = age-c, h = ((Math.sin((c+1)*12.9898+s[2]*78.233)*43758.5453)%1+1)%1, a = mix(h*Math.PI*2,tw > .5 ? 3.84+(h-.5)*2.4 : 1.7+(h-.5)*2.8,.6), r = reach(a,m)*(.55+.45*s[3]), x0 = IG[0]+Math.sin(a)*r, z0 = IG[2]-Math.cos(a)*r, y = H*Math.pow(f,1.12), lean = H*ws*Math.pow(f,1.5), R = Math.max(.0035,(H*.055+grow*.10)*(.45+1.9*f)*(.7+.6*s[4])), j = H*.16*f;
      const p = [x0+wd[0]*lean+(s[5]-.5)*j,ground(x0,z0)+y,z0+wd[2]*lean+(s[2]-.5)*j]; out.push([dot3(sub(p,eye),F),...p,R,s[3]*6.28+now*.03*(s[4]-.5),sm(0,.05,f)*(1-sm(.5,1,f))*mix(.72,.42,f),sm(.02,.3,f+.1*(1-tw)),s[1]]); }
    out.sort((a,b) => b[0]-a[0]); out.forEach((o,i) => { PD[i*8]=o[1];PD[i*8+1]=o[2];PD[i*8+2]=o[3];PD[i*8+3]=o[4];PD[i*8+4]=o[5];PD[i*8+5]=o[6];PD[i*8+6]=o[7];PD[i*8+7]=o[8]; }); return out.length; };

  // ---- camera: fov is vertical; ox, oy shift the picture so its subject sits above the words
  const camera = ({eye,tar,fov,asp,ox=0,oy=0,near:nr=.03,roll=0}) => { const F = nrm(sub(tar,eye)), R0 = nrm(cross(F,[0,1,0])), U0 = cross(R0,F), cr = Math.cos(roll), sr = Math.sin(roll), R = R0.map((v,i) => v*cr+U0[i]*sr), U = U0.map((v,i) => v*cr-R0[i]*sr), t = 1/Math.tan(fov/2), D0 = Math.hypot(...sub(tar,eye)), fr = Math.max(120,D0*4), px = t/Math.max(asp,.01), a = (fr+nr)/(nr-fr), b = 2*fr*nr/(nr-fr), V = [[R,-dot3(R,eye)],[U,-dot3(U,eye)],[F.map(x => -x),dot3(F,eye)]], M = new Float32Array(16), g = (r,c) => c < 3 ? V[r][0][c] : V[r][1];
    for (let c=0;c<4;c++) { M[c*4] = px*g(0,c)-ox*g(2,c); M[c*4+1] = t*g(1,c)-oy*g(2,c); M[c*4+2] = a*g(2,c)+(c===3?b:0); M[c*4+3] = -g(2,c); } return {M,F,R,U,eye,near:nr,k:[px,t,ox,oy],d:D0}; };
  const proj = (K,p,W,H) => { const m = K.M, w = m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]; return w < .01 ? null : [(.5+.5*(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w)*W,(.5-.5*(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w)*H,w]; };

  const units = {uLight:0,uCov:1,uNeed:2,uFire:3,uNoise:4,uPuff:5,uWin:6,uWide:7,uYou:8,uLev:9}, FAR = [far.x0,far.z0,far.x1,far.z1], blank = tex(7,gl.CLAMP_TO_EDGE,false,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array([255]))), fields = {wide:blank,you:blank}, NO = new Float32Array(10);
  const use = (P,K,s,now) => { gl.useProgram(P.p); const u = P.u; for (const n in units) if (u[n]) gl.uniform1i(u[n],units[n]); if (u.M) gl.uniformMatrix4fv(u.M,false,K.M); for (const [n,v] of [['eye',K.eye],['R',K.R],['U',K.U],['F',K.F],['page',s.haze]]) if (u[n]) gl.uniform3f(u[n],...v); for (const n of ['see','a','b','wa','wb','m','dark','ink','fogk','wide','mode','mins','you']) if (u[n]) gl.uniform1f(u[n],s[n]||0); if (u.WB) gl.uniform4f(u.WB,...(s.WB||FAR)); if (u['yw[0]']) gl.uniform1fv(u['yw[0]'],s.yw||NO); if (u.t) gl.uniform1f(u.t,now); return u; };
  const bind = (unit,t) => { gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); };

  function draw(K,s,now,W,H) {
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(...s.haze,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if (out.back && (s.stw > .01 || s.gw > .01)) { out.back(K,s,now,W,H); gl.clear(gl.DEPTH_BUFFER_BIT); if (s.gw > .99 || s.stw > .99 && K.d > 1500) return; } bind(7,fields.wide); bind(8,fields.you); const sw = s.stw > .01 ? 1 : 0;
    const close = K.d < 4.6 || s.low, wood = s.wood == null ? 1-sm(6,9.5,K.d) : s.wood;
    let u = use(LAND,K,s,now); gl.uniform4f(u.iso,...(s.iso||[0,0,0,0])); gl.uniform1f(u.wood,wood);
    [near,mid,far].forEach((l,i) => { bind(0,l.light); bind(1,l.cov); gl.uniform2i(u.N,l.nx,l.ny); gl.uniform4f(u.B,l.x0,l.z0,l.x1,l.z1); gl.uniform1i(u.lay,i); gl.uniform1f(u.sw,i === 2 ? sw : 0); if (i === 2 && sw) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND); gl.uniform1f(u.stack,i+2); const h = i === 1 ? near : mid, e = i === 1 ? .05 : .2; gl.uniform4f(u.hole,h.x0+e,h.z0+e,h.x1-e,h.z1-e); if (i) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(i*2,i*4); } gl.bindVertexArray(l.vao); const x = l.idx[i || close ? 0 : 1]; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,x.b); gl.drawElements(gl.TRIANGLES,x.n,gl.UNSIGNED_INT,0); }); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND);
    if (!(s.ink > .5)) { use(BOX,K,s,now); gl.bindVertexArray(boxV); gl.drawElementsInstanced(gl.TRIANGLES,bi.length,gl.UNSIGNED_SHORT,0,hs.length); gl.bindVertexArray(domeV); gl.drawElementsInstanced(gl.TRIANGLES,di.length,gl.UNSIGNED_SHORT,0,domes.length); }
    if (wood*(1-(s.ink||0)) > .02) { bind(0,near.light); u = use(TREE,K,s,now); gl.uniform1f(u.big,1.15*Math.min(1,wood*1.6)*(1-(s.ink||0))); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(treeV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.round(tr.length*mix(.35,1,1-sm(3,7,K.d)))); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
    if (!sw && !(s.gw > .01)) { u = use(SKY,K,s,now); gl.uniform4f(u.k,...K.k); gl.uniform3f(u.top,...s.sky); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLES,0,3); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); const q = H/(s.cssH||H);
    const ln = (L,o) => { u = use(LINE,K,s,now); gl.uniform2f(u.res,W,H); gl.uniform1f(u.px,(o.w == null ? 2 : o.w)*q*.5); gl.uniform1f(u.km,o.km||0); gl.uniform1f(u.pm,K.k[1]*.5); gl.uniform1f(u.nr,K.near*1.2); gl.uniform1f(u.lift,o.lift==null?.0005:o.lift); gl.uniform4f(u.col,...o.c,o.a==null?1:o.a); gl.uniform2f(u.rng,...(o.r||[-1,1e9])); gl.uniform3f(u.dash,...(o.dash||[0,-1,0])); gl.bindVertexArray(L.v); gl.drawElements(gl.TRIANGLES,L.n,gl.UNSIGNED_INT,0); };
    const rc = {c:[.985,.96,.90],w:s.roadW == null ? 2.4 : s.roadW,km:s.roadKm||0}; if (!s.low) { gl.disable(gl.DEPTH_TEST); ln(road,{...rc,a:s.ghost == null ? .38 : s.ghost}); for (const o of s.lines||[]) if (o.a > .02) ln(o.L,{...o,a:o.a*.45}); gl.enable(gl.DEPTH_TEST); } if (s.deck) { gl.depthMask(true); gl.disable(gl.BLEND); use(DECK,K,s,now); gl.bindVertexArray(deckV); gl.drawArrays(gl.TRIANGLE_STRIP,0,deckN*2); gl.enable(gl.BLEND); gl.depthMask(false); } else ln(road,rc); for (const o of s.lines||[]) if (o.a > .02) ln(o.L,o);
    const m = s.m; if (m > .15 && !s.calm0) { const i0 = first(m-2.4), n = first(m+.12)-i0; if (n > 0) { u = use(FLAME,K,s,now); gl.uniform1f(u.big,s.flame||1.35); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(flameV); gl.bindBuffer(gl.ARRAY_BUFFER,flameB); attr(1,3,5,i0*5,1); attr(2,2,5,i0*5+3,1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n); } }
    if (m > .1 && (s.smoke == null || s.smoke > .02)) { const n = puffs(m,now,K.F,K.eye); if (n) { u = use(PUFF,K,s,now); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.uniform3f(u.lo,...(s.dark > .5?[.34,.37,.42]:[.56,.58,.64])); gl.uniform3f(u.hi,...(s.dark > .5?[.80,.79,.77]:[.98,.965,.94])); gl.uniform2f(u.sv,dot3(SUN,K.R),dot3(SUN,K.U)); gl.bindVertexArray(puffV); gl.bindBuffer(gl.ARRAY_BUFFER,puffB); gl.bufferSubData(gl.ARRAY_BUFFER,0,PD); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n); } }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }

  // ---- small pictures: what a camera sees, drawn to one side and hung on the page
  const pane = (W,H) => { const ms = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), n = Math.min(4,gl.getParameter(gl.MAX_SAMPLES)); gl.bindRenderbuffer(gl.RENDERBUFFER,c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.RGBA8,W,H); gl.bindRenderbuffer(gl.RENDERBUFFER,d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,W,H); gl.bindFramebuffer(gl.FRAMEBUFFER,ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d); const t = tex(6,gl.CLAMP_TO_EDGE,false,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return {W,H,t,free() { gl.deleteFramebuffer(ms); gl.deleteFramebuffer(fb); gl.deleteTexture(t); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); },paint(K,s,now) { gl.bindFramebuffer(gl.FRAMEBUFFER,ms); gl.viewport(0,0,W,H); draw(K,s,now,W,H); gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb); gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,cv.width,cv.height); },
      read() { const a = new Uint8ClampedArray(W*H*4), o = new Uint8ClampedArray(W*H*4); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a); gl.bindFramebuffer(gl.FRAMEBUFFER,null); for (let j=0;j<H;j++) o.set(a.subarray((H-1-j)*W*4,(H-j)*W*4),j*W*4); for (let i=3;i<o.length;i+=4) o[i] = 255; return new ImageData(o,W,H); }}; };
  // a flat rectangle in css pixels: a wash of colour, or a pane with round corners
  const hang = (x,y,w,h,W,H,{c=[0,0,0],a=1,rad=0,t=null}) => { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.useProgram(QUAD.p); const u = QUAD.u; if (t) bind(6,t); gl.uniform1i(u.uWin,6); gl.uniform1f(u.pic,t?1:0); gl.uniform4f(u.col,...c,a); gl.uniform1f(u.rad,rad); gl.uniform2f(u.sz,w/2,h/2); gl.uniform4f(u.r,(x+w/2)/W*2-1,1-(y+h/2)/H*2,w/W,h/H); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); gl.enable(gl.DEPTH_TEST); };
  const out = {gl,X,Z,at,ground,drive,IG,top,camera,proj,draw,line,path,pane,hang,road,FAR,fields,lon0,lat0,kit:{prog,tex,pic,buf,attr,vao,use,bind,COMMON,QB,quadV,SUN},size:() => gl.viewport(0,0,cv.width,cv.height)}; return out;
}
