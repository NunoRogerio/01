'use strict';
// The wider world: who can see smoke around the fire, in California, and on the planet. Arrives last; the story never waits for it.
// Same unit as world.js, a kilometre, and the same origin: the globe touches the ground under the fire, so one camera goes from a hillside to the whole Earth.
const RE = 6371, SATS = 3, TURN = 96.5, HALF = 750/RE, GLOBAL = RE*1.05;      // satellites as they are today: FireSat's three, about 600 km up, each sweeping 1500 km, once around in 96.5 minutes. What Lookout adds is on the ground
async function Wide(W) {
  const {gl,X,Z} = W, {prog,tex,buf,attr,vao,use,bind,COMMON,quadV} = W.kit, R = D.region, A = D.ca, G = D.globe, bytes = b => Uint8Array.from(atob(b),c => c.charCodeAt(0));
  const [rt,ry,cl0,cc,ct,ga,gm,H,lv] = await Promise.all([picture(R.t),picture(R.you),picture(A.l),picture(A.c),picture(A.t),picture(G.a),picture(G.m),grid(A.h,A.ny,A.nx),picture(D.yr.a.png)]);
  const gray = (unit,i,wrap=gl.CLAMP_TO_EDGE) => tex(unit,wrap,false,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,i));
  W.fields.wide = gray(7,rt); W.fields.you = gray(8,ry);
  const T = {lev:gray(9,lv),l:gray(0,cl0),c:gray(1,cc),t:gray(7,ct),a:tex(0,gl.REPEAT,false,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,ga)),m:gray(1,gm,gl.REPEAT)};

  // ---- California, as a sheet of relief; the rest of the map stays paper
  const box = b => [X(b[0]),Z(b[3]),X(b[1]),Z(b[2])], B = box(A.b), TB = box(A.tb);
  const LAND2 = prog(`layout(location=0) in float h;uniform ivec2 N;uniform vec4 B;uniform mat4 M;out vec3 w;void main(){vec2 u=vec2(gl_VertexID%N.x,gl_VertexID/N.x)/vec2(N-1);w=vec3(mix(B.x,B.z,u.x),h,mix(B.y,B.w,u.y));gl_Position=M*vec4(w,1.);}`,
  `in vec3 w;out vec4 o;uniform sampler2D uLight,uCov,uLev;uniform float al2,gw,warn,tint;uniform vec4 LB;${COMMON}
float cv(vec2 u,int k){u=clamp(u,.002,.998);return textureLod(uCov,vec2((u.x+float(k%2))*.5,(u.y+float(k/2))/3.),0.).r;}
void main(){vec2 u=(w.xz-WB.xy)/(WB.zw-WB.xy);float sun=texture(uLight,vec2(u.x,clamp(u.y,.002,.998)*.5)).r,sky=texture(uLight,vec2(u.x,.5+clamp(u.y,.002,.998)*.5)).r;
float tree=cv(u,0),town=cv(u,1),water=smoothstep(.35,.65,cv(u,2)),road=cv(u,3),inn=smoothstep(.35,.65,cv(u,4)),bare=cv(u,5);
float n1=texture(uNoise,w.xz*.006).r,n2=texture(uNoise,w.xz*.031+.3).r,n3=texture(uNoise,w.xz*.13+.7).r;
vec3 al=mix(vec3(.80,.62,.37),vec3(.95,.82,.57),clamp(.15+n1*.9,0.,1.))*(.90+.2*n3);al=mix(al,vec3(.84,.76,.66),bare*.7);al=mix(al,mix(vec3(.30,.37,.20),vec3(.45,.50,.28),n2),smoothstep(.1,.75,tree)*.92);al=mix(al,vec3(.82,.80,.77),town*.9);al=mix(al,vec3(.97,.94,.88),smoothstep(.1,.9,road)*.55);al=mix(al,vec3(.60,.72,.78),water);
vec3 c=al*(sky*vec3(.52,.60,.76)*.80+mix(sun,.62,water)*vec3(1.10,.98,.78)*1.02);c=c*(1.+c*.10)/(1.+c*.30)*1.10;if(warn>.01){float g=dot(c,vec3(.3,.59,.11)),l=textureLod(uLev,vec2((w.x-LB.x)/(LB.y-LB.x),(w.z-LB.z)/(LB.w-LB.z)),0.).r*3.1875*tint;vec3 k=mix(mix(vec3(.93,.76,.30),vec3(.93,.52,.20),smoothstep(1.2,1.8,l)),vec3(.80,.20,.10),smoothstep(2.2,2.8,l));vec3 q=mix(vec3(g)*mix(vec3(.94,.99,1.04),vec3(.42,.50,.58),dark),k*(.42+g*.80),smoothstep(.35,.75,l)*.94);c=mix(day(c,far2(w.xz)*(1.-water*.5)),q,warn*(1.-water));}else c=day(c,far2(w.xz)*(1.-water*.5));
vec3 pen=mix(vec3(.30,.40,.49),vec3(.62,.72,.80),dark),pap=mix(page,pen,(.02+.24*clamp(.80-sun*.72-sky*.1,0.,1.))*(1.-water));
vec2 e=min(u,1.-u);o=vec4(mix(pap,c,inn),al2*mix(smoothstep(.01,.30,min(e.x,e.y))*(1.-gw),1.,inn));}`);
  const nx = A.nx, ny = A.ny, hv = Float32Array.from(H,v => v/1000*EX), I = new Uint32Array((nx-1)*(ny-1)*6); { let q = 0; for (let j=0;j<ny-1;j++) for (let i=0;i<nx-1;i++) { const a = j*nx+i; I.set([a,a+nx,a+1,a+1,a+nx,a+nx+1],q); q += 6; } }
  const landV = vao(() => { buf(hv,0,1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW); });
  const high = (x,z) => { const u = cl((x-B[0])/(B[2]-B[0])*(nx-1),0,nx-1.001), v = cl((z-B[1])/(B[3]-B[1])*(ny-1),0,ny-1.001), i = u|0, j = v|0, k = j*nx+i; return mix(mix(hv[k],hv[k+1],u-i),mix(hv[k+nx],hv[k+nx+1],u-i),v-j); };

  // ---- every wildfire of 2026 in California, where it began: small and dark until a camera would have it in sight
  const EMBER = prog(`layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 e;uniform mat4 M;uniform float px,mode,mins,yr;uniform vec3 dd;out float s,v;void main(){vec3 l=1.-smoothstep(mins-.5,mins+.5,n);s=mix(mix(l.x,l.y,min(mode,1.)),l.z,max(mode-1.,0.));float b=step(dd.x,e.x)*step(e.x,dd.y)*smoothstep(e.x-.6,e.x+.6,dd.z),fl=b*(1.-smoothstep(0.,7.,dd.z-e.x));v=mix(1.,b,yr);s=mix(s,1.,yr);gl_Position=M*vec4(p,1.);gl_PointSize=px*mix(mix(2.3,4.4,s),2.4+17.*e.y*e.y*e.y+4.5*fl,yr);}`,
  `in float s,v;out vec4 o;uniform vec3 hot;uniform float al2,dark;void main(){if(v<.01)discard;float r=length(gl_PointCoord-.5)*2.,e=fwidth(r)*1.2;float a=1.-smoothstep(1.-e,1.,r);vec3 off=mix(vec3(.16,.13,.14),vec3(.04,.04,.05),dark);vec3 c=mix(off,mix(hot,vec3(1.,.97,.93),smoothstep(.70-e,.70+e,r)),s);o=vec4(c,a*al2*v*mix(.62,1.,s));}`);
  const fb = bytes(A.fires), n = A.n, dv = new DataView(fb.buffer), Y = D.yr, yd = bytes(Y.day), ys = bytes(Y.size), fd = new Float32Array(n*8); for (let i=0;i<n;i++) { const lo = A.b0[0]+dv.getUint16(i*2,true)/65535*(A.b0[1]-A.b0[0]), la = A.b0[2]+dv.getUint16(n*2+i*2,true)/65535*(A.b0[3]-A.b0[2]), x = X(lo), z = Z(la); fd.set([x,high(x,z)+.6,z,fb[n*4+i]/8,fb[n*5+i]/8,fb[n*6+i]/8,yd[i]*365/255,ys[i]/255],i*8); }
  const emberV = vao(() => { buf(fd,0,3,8,0); attr(1,3,8,3); attr(2,2,8,6); }), LB = [X(Y.a.b[0]),X(Y.a.b[1]),Z(Y.a.b[3]),Z(Y.a.b[2])];

  // ---- the globe, worked out per pixel: land in its own colours where somebody would see smoke, blue where nobody would.
  // A satellite lights a strip while it passes. Cameras on the ground light the land around them and leave it lit; they join from the middle outwards (rev)
  const GLOBE = prog(`out vec2 n;void main(){n=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(n,1.,1.);}`,
  `in vec2 n;out vec4 o;uniform vec3 R,U,F,eye,page;uniform vec4 k,pb;uniform mat3 Q;uniform float rev,pz,dark,al2;uniform sampler2D uLight,uCov,uWide,uYou;uniform vec3 sp[${SATS}],sn[${SATS}];
void main(){vec3 d=normalize(F+R*(n.x-k.z)/k.x+U*(n.y-k.w)/k.y),oc=(eye+vec3(0.,${RE}.,0.))/${RE}.;float b=dot(oc,d);vec3 mid=oc-d*b;float near=length(mid),e=fwidth(near)*1.2;vec3 air=mix(vec3(.30,.54,.76),vec3(.36,.62,.88),dark);
vec3 sk=mix(page,air,.55*exp(-max(near-1.,0.)*34.));if(near>1.+e){o=vec4(sk,al2);return;}
float h=max(1.-near*near,0.);vec3 q=normalize(oc+d*(-b-sqrt(h))),g=Q*q;float lo=atan(g.y,g.x),la=asin(clamp(g.z,-1.,1.));vec2 uv=vec2(lo/6.2831853+.5,.5-la/3.14159265);float v=clamp(uv.y,.002,.998);
vec3 al=textureLod(uLight,uv,0.).rgb;float gold=textureLod(uCov,vec2(uv.x,v*.5),0.).r,land=smoothstep(.35,.65,textureLod(uCov,vec2(uv.x,.5+v*.5),0.).r),s=0.;
if(pz>.01){vec2 p=vec2((lo*57.29578-pb.x)/(pb.z-pb.x),(pb.w-la*57.29578)/(pb.w-pb.y)),m=min(p,1.-p);float w=pz*smoothstep(0.,.07,min(m.x,m.y)),y=clamp(p.y,.002,.998)*.5;if(w>0.){al=mix(al,textureLod(uWide,p,0.).rgb,w);gold=mix(gold,textureLod(uYou,vec2(p.x,y),0.).r,w);land=mix(land,smoothstep(.35,.65,textureLod(uYou,vec2(p.x,.5+y),0.).r),w);}}
for(int i=0;i<${SATS};i++){float cr=dot(g,sn[i]);if(abs(cr)>${HALF.toFixed(4)})continue;float a=atan(-dot(g,cross(sn[i],sp[i])),dot(g,sp[i]));if(a<0.)a+=6.2831853;s=max(s,(1.-smoothstep(${(HALF*.70).toFixed(4)},${HALF.toFixed(4)},abs(cr)))*exp(-a*${(TURN/6.2831853/9).toFixed(4)})*smoothstep(0.,.02,a));}
float on=1.-smoothstep(rev-.16,rev,acos(clamp(q.y,-1.,1.))),own=smoothstep(.08,.75,gold)*on;float lum=dot(al,vec3(.3,.59,.11));vec3 day=pow(al,vec3(.82))*vec3(1.20,1.08,.88)+vec3(.10,.07,.02),un=mix(mix(vec3(.24,.32,.40),vec3(.66,.75,.83),lum),mix(vec3(.07,.10,.135),vec3(.30,.39,.47),lum),dark);
vec3 cool=mix(mix(vec3(.42,.66,.84),vec3(.74,.90,1.),lum),mix(vec3(.20,.40,.54),vec3(.52,.80,.96),lum),dark);vec3 sea=mix(vec3(.66,.77,.85),vec3(.085,.125,.165),dark);sea=mix(sea,mix(vec3(.50,.73,.90),vec3(.19,.40,.56),dark),s*.85);vec3 c=mix(sea,mix(mix(un,cool,s*.92),day*mix(1.,.82,dark),own),land);
float up=dot(q,-d);c*=mix(.80,1.06,smoothstep(-.1,1.,dot(q,normalize(vec3(-.45,.75,-.48)))));c=mix(c,air,.55*pow(1.-max(up,0.),2.6));o=vec4(mix(sk,c,1.-smoothstep(1.-e,1.,near)),al2);}`);
  // every camera on the ground is a point that looks, and looks again
  const LAMP = prog(`layout(location=0) in vec4 g;uniform mat4 M;uniform mat3 Q;uniform vec3 eye;uniform float px,t,rev;out float a;void main(){vec3 q=g.xyz*Q,oc=(eye+vec3(0.,${RE}.,0.))/${RE}.;float up=dot(q,normalize(oc))-1./length(oc),ang=acos(clamp(q.y,-1.,1.)),on=1.-smoothstep(rev-.10,rev,ang);a=0.;if(up<0.||on<.01){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
float w=sin(t*(.9+fract(g.w*7.31)*1.6)+g.w*6.2831853);a=on*smoothstep(0.,.10,up)*(.62+.38*w);gl_Position=M*vec4(q*${(RE*1.0008).toFixed(2)}-vec3(0.,${RE}.,0.),1.);gl_PointSize=px*(1.+.25*w+.9*(1.-smoothstep(0.,.14,abs(rev-.07-ang))));}`,
  `in float a;out vec4 o;uniform vec3 col;uniform float al2;void main(){float r=length(gl_PointCoord-.5)*2.;o=vec4(col,a*al2*(1.-smoothstep(.5,1.,r)));}`);
  // fires of the year, each for a few days; where people live close by, a camera has it, and it wears the ring of an alarm
  const SPARK = prog(`layout(location=0) in vec3 g;layout(location=1) in vec2 k;uniform mat4 M;uniform mat3 Q;uniform vec3 eye;uniform float px,now2,rev,ring,slow;out float a,v,z;void main(){vec3 q=g*Q,oc=(eye+vec3(0.,${RE}.,0.))/${RE}.;float age=fract(now2-k.x)/slow;a=smoothstep(0.,.012,age)*(1.-smoothstep(.06,.14,age));float up=dot(q,normalize(oc))-1./length(oc);v=0.;z=1.;if(a<.02||up<.0){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}a*=smoothstep(0.,.12,up);v=k.y*(1.-smoothstep(rev-.10,rev,acos(clamp(q.y,-1.,1.))))*smoothstep(.030,.045,age)*ring;gl_Position=M*vec4(q*${(RE*1.001).toFixed(1)}-vec3(0.,${RE}.,0.),1.);z=px*mix(4.4,2.8,smoothstep(0.,.07,age))*(1.+.75*v);gl_PointSize=z;}`,
  `in float a,v,z;out vec4 o;uniform vec3 hot;uniform float al2;void main(){float r=length(gl_PointCoord-.5)*2.,e=2./z;vec3 c=mix(hot,vec3(1.,.86,.62),(1.-smoothstep(.35,1.,r))*.35);c=mix(c,vec3(1.,.97,.94),smoothstep(.62-e*.5,.62+e*.5,r)*v);o=vec4(c,a*al2*(1.-smoothstep(1.-e,1.,r)));}`);
  const rad = Math.PI/180, ball = (lo,la) => [Math.cos(la*rad)*Math.cos(lo*rad),Math.cos(la*rad)*Math.sin(lo*rad),Math.sin(la*rad)];
  const spots = (b64,n,b,f) => { const y = bytes(b64), v = new DataView(y.buffer); for (let i=0;i<n;i++) f(ball(b[0]+v.getUint16(i*2,true)/65535*(b[1]-b[0]),b[2]+v.getUint16(n*2+i*2,true)/65535*(b[3]-b[2])),i,y); };
  const lamps = (b64,n,b) => { const d = new Float32Array(n*4); spots(b64,n,b,(g,i) => d.set([...g,(i*.6180339)%1],i*4)); return {n,v:vao(() => buf(d,0,4))}; };
  const burning = (b64,n,b) => { const d = new Float32Array(n*5); spots(b64,n,b,(g,i,y) => d.set([...g,(y[n*4+i]+((i*.618)%1)*3.9)/255,y[n*5+i]],i*5)); return {n,d,v:vao(() => { buf(d,0,3,5,0); attr(1,2,5,3); })}; };
  const ALL = [-180,180,-90,90], world = {lamps:lamps(G.cams,G.nc,ALL),fires:burning(G.fires,G.n,ALL),b:ALL}, near = {};
  // a place seen closer: more cameras, its own fires and, where the picture from space is too coarse, a finer one
  const place = k => { const p = D.places[k]; if (!p) return null; if (!near[k]) { near[k] = {b:p.b,lamps:lamps(p.cams,p.n,p.b),fires:burning(p.fires,p.nf,p.b),pic:null}; if (p.a) Promise.all([picture(p.a),picture(p.m)]).then(([a,m]) => { near[k].pic = [tex(7,gl.CLAMP_TO_EDGE,false,() => gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,a)),gray(8,m)]; }); } return near[k]; };

  // the globe turns under the camera: which place sits on top, north away from us
  const frame = (lo,la) => { const u = ball(lo,la), e = [-Math.sin(lo*rad),Math.cos(lo*rad),0], s = cross(e,u); return {e,u,s,M:new Float32Array([...e,...u,...s])}; };
  // around the poles, each on its own path
  const ring = Array.from({length:SATS},(_,i) => ({O:i/SATS*Math.PI,inc:97.8*rad,u0:i*2.3})), sp = new Float32Array(SATS*3), sn = new Float32Array(SATS*3);
  const sats = min => { ring.forEach((r,i) => { const u = r.u0+min/TURN*Math.PI*2, c = Math.cos(u), s = Math.sin(u), cO = Math.cos(r.O), sO = Math.sin(r.O), ci = Math.cos(r.inc), si = Math.sin(r.inc); sp.set([cO*c-sO*ci*s,sO*c+cO*ci*s,si*s],i*3); sn.set([sO*si,-cO*si,ci],i*3); }); };
  // where a satellite is, in the story's own space, or nothing when the Earth is in the way
  const perch = (i,Q,eye,up=1.094) => stand([sp[i*3],sp[i*3+1],sp[i*3+2]],Q,eye,up);
  const stand = (g,Q,eye,up=1) => { const q = [dot3(g,Q.e),dot3(g,Q.u),dot3(g,Q.s)].map(v => v*up), oc = [eye[0]/RE,eye[1]/RE+1,eye[2]/RE], d = sub(q,oc), l = Math.hypot(...d), b = dot3(oc,d)/l, h = b*b-dot3(oc,oc)+1; return h > 0 && -b-Math.sqrt(h) < l-.002 ? null : [q[0]*RE,q[1]*RE-RE,q[2]*RE]; };

  W.back = (K,s,now,w,h) => {
    const q = h/(s.cssH||h); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); let u;
    if (s.gw > .01) { const Q = s.Q, p = s.place && place(s.place), z = p ? s.near : 0; u = use(GLOBE,K,s,now); gl.uniform4f(u.k,...K.k); gl.uniform1f(u.al2,s.gw); gl.uniform1f(u.rev,s.rev); gl.uniformMatrix3fv(u.Q,false,Q.M); gl.uniform3fv(u['sp[0]'],sp); gl.uniform3fv(u['sn[0]'],sn); gl.uniform1f(u.pz,p && p.pic ? p.seen = Math.min(1,(p.seen||0)+.04)*z : 0); if (p) gl.uniform4f(u.pb,p.b[0],p.b[2],p.b[1],p.b[3]); bind(0,T.a); bind(1,T.m); if (p && p.pic) { bind(7,p.pic[0]); bind(8,p.pic[1]); } gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLES,0,3);
      const close = sm(GLOBAL*.9,1500,s.reach), dots = (o,n,al,px) => { if (al < .02 || n < 1) return; gl.uniform1f(u.al2,al); gl.uniform1f(u.px,px); gl.bindVertexArray(o.v); gl.drawArrays(gl.POINTS,0,Math.round(n)); };
      if (s.rev > .01) { u = use(LAMP,K,s,now); gl.uniformMatrix3fv(u.Q,false,Q.M); gl.uniform1f(u.rev,s.rev); gl.uniform3f(u.col,...s.lamp); dots(world.lamps,world.lamps.n*mix(.36,1,close),s.gw,q*mix(1.75,2.6,close)); if (p) dots(p.lamps,p.lamps.n,s.gw*z,q*2.6); }
      u = use(SPARK,K,s,now); gl.uniformMatrix3fv(u.Q,false,Q.M); gl.uniform1f(u.now2,s.season||0); gl.uniform1f(u.rev,s.rev); gl.uniform1f(u.ring,s.ring||0); gl.uniform3f(u.hot,...s.hot); gl.uniform1f(u.slow,1); dots(world.fires,world.fires.n,s.gw*(1-z),q); if (p) { gl.uniform1f(u.slow,p.fires.n < 600 ? 2 : 1); dots(p.fires,p.fires.n,s.gw*z,q*1.5); } }
    if (s.stw > .01) { gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); u = use(LAND2,K,{...s,WB:TB,you:0},now); gl.uniform2i(u.N,nx,ny); gl.uniform4f(u.B,...B); gl.uniform1f(u.al2,s.stw); gl.uniform1f(u.gw,Math.min(1,s.gw*2.5)); gl.uniform1f(u.warn,Math.min(1,(s.warn||0)+(s.year||0))); gl.uniform1f(u.tint,s.warn > .01 ? 1 : 0); gl.uniform4f(u.LB,...LB); bind(9,T.lev); bind(0,T.l); bind(1,T.c); bind(7,T.t); gl.bindVertexArray(landV); gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_INT,0); gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
      if (s.embers > .01) { u = use(EMBER,K,s,now); gl.uniform1f(u.px,q*cl(h/q/2*K.k[1]/K.d/.34,.45,1.3)); gl.uniform3f(u.hot,...s.hot); gl.uniform1f(u.al2,s.embers*s.stw); gl.uniform1f(u.yr,s.year||0); gl.uniform3f(u.dd,...(s.days||[0,366,400])); gl.bindVertexArray(emberV); gl.drawArrays(gl.POINTS,0,n); } }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
  };
  return {frame,sats,perch,stand,ball,high,box:B,world,place};
}
