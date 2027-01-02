from los import *
from fire import T,z,oi,oj,cs,n,acres,IG
import base64
p,L=pickle.load(open('sr130.pkl','rb'));L=np.array(L)
def val(a,lon,lat): return float(nd.map_coordinates(a,[[x] for x in ij(lon,lat)],order=1)[0])
def km(k): q=int(np.argmin(abs(L/1000-k)));return p[q]
RISE=20.;
def sm(o,zz,ig=IG):
    i0,j0=ij(*o);i1,j1=ij(*ig);t=np.linspace(0,1,801)[1:-1];D=math.hypot(i1-i0,j1-j0)*30
    zi=nd.map_coordinates(g,[i0+(i1-i0)*t,j0+(j1-j0)*t],order=1,mode='nearest');d=D*t;ok=d>40
    return max(0,zz+((zi[ok]+1-zz)/d[ok]).max()*D-val(g,*ig)),D
def first(o,zz):
    h,D=sm(o,zz);return h,D,(h+D*.01+10)/RISE
# best sites
def best(k0,k1,up=1.5):
    r=[]
    for q in range(len(p)):
        if k0<L[q]/1000<k1:
            h,D=sm(p[q],val(g,*p[q])+up);r.append((h+D*.002,q))
    r.sort();return p[r[0][1]]
W_=[('car',best(22.85,23.1),1.5,None,2.0),('moto',best(26.25,26.6),1.6,None,3.0),('phone',(-121.62998,37.34678),2,None,5.0),('plane',(-121.70,37.31),0,2600,1.0),('hiker',(-121.62055,37.32646),2,None,5.0)]
LICK=(-121.64277,37.34139)
out=[];info=np.zeros((2,2))
for k,o,up,alt,err in W_:
    zz=alt if alt else val(g,*o)+up
    h,D,m=first(o,zz);a,b=ij(*o);c,d=ij(*IG);v=np.array([(d-b),(c-a)])*30;u=np.array([-v[1],v[0]])/np.hypot(*v)
    sg=D*math.tan(math.radians(err));info+=np.outer(u,u)/sg**2
    w=np.linalg.eigvalsh(info);ax=[2/math.sqrt(x) if x>1e-9 else None for x in w]
    ev,evec=np.linalg.eigh(info)
    out.append(dict(k=k,lon=o[0],lat=o[1],z=round(zz),need=round(h),D=round(D),m=round(m,1),err=err,ax=[round(x) if x and x<5000 else None for x in ax],ang=float(math.atan2(evec[1,0],evec[0,0]))));print(out[-1])
hl,Dl,ml=first(LICK,val(g,*LICK)+18);print('lick',hl,Dl,ml)
ks=9.675;kc=L[p.index(W_[0][1])]/1000 if W_[0][1] in p else 23
DEC=6;drive=(kc-ks)/40*60+1;arrA=DEC+drive;arrB=ml+.6+drive
print('drive',kc-ks,drive,arrA,arrB,'acres',acres(arrA),acres(arrB),'goal at',next(m for m in np.arange(10,90,.5) if acres(m)>10))
# crew
def tv(u,v): return float(nd.map_coordinates(T,[[u],[v]],order=1)[0])
def zv(u,v): return float(nd.map_coordinates(z,[[u],[v]],order=1)[0])
def walk(pts):
    t=0;d=0
    for (a,b),(c,e) in zip(pts,pts[1:]):
        for s in range(20):
            a1,b1=a+(c-a)*s/20,b+(e-b)*s/20;a2,b2=a+(c-a)*(s+1)/20,b+(e-b)*(s+1)/20
            dd=math.hypot(a2-a1,b2-b1)*cs;sl=(zv(a2,b2)-zv(a1,b1))/dd
            v=6*math.exp(-3.5*abs(sl+.05))*.6*1000/60;t+=dd/max(v,8);d+=dd
    return d,t
def mn(pts): 
    r=[]
    for (a,b),(c,e) in zip(pts,pts[1:]):
        for s in range(21): r.append(tv(a+(c-a)*s/20,b+(e-b)*s/20))
    return min(r)
crew=(178,183);r1=[crew,(183,184)]
head=(132,186);r0=[head,(150,182),(168,180),(183,184)]
print('crew burn',tv(*crew),'r1',walk(r1),mn(r1),'head',tv(*head),walk(r0),mn(r0))
down=walk(r0[::-1]);print('down',down)
SENS=(-121.60,37.40);front=10;ds=math.hypot(*(np.array(ij(*SENS))-ij(*IG)))*30;print('sensor',ds,'felt at',36-ds/front/60)
# coverage
allm=None
obs=[(km(k),1.5,None) for k in np.arange(.8,29,2)]+[(o,u,a) for _,o,u,a,_ in W_]+[((-121.7172,37.3320),2,None),((-121.7056,37.38),2,None),((-121.645,37.397),2,None),(SENS,2,None),((-121.57,37.31),0,2600)]
import os
if not os.path.exists('need_all.npy'):
    for o,u,a in obs:
        h,D=need(*o,up=u,alt=a,K=380);h=h+D*.01+10
        allm=h if allm is None else np.minimum(allm,h)
    np.save('need_all.npy',allm)
allm=np.load('need_all.npy');h,D=need(*LICK,up=18);lick=h+D*.01+10;allm=np.minimum(allm,lick)
cov=[[round(float((a<RISE*m).mean()*100),1) for m in range(0,31)] for a in(lick,allm)]
print('cov3',cov[0][3],cov[1][3],'cov5',cov[0][5],cov[1][5],'10',cov[0][10],cov[1][10],len(obs))
def png(a,name): 
    Image.fromarray(a.astype('uint8')).save(name,optimize=True);return base64.b64encode(open(name,'rb').read()).decode()
q=np.round((g-200)*10).astype(int);rgb=np.stack([q>>8,q&255,np.zeros_like(q)],-1)
nn=np.stack([np.clip(lick/3,0,255),np.clip(allm/3,0,255),np.zeros_like(lick)],-1)
TT=np.round(np.clip(T,0,125)*2)
def simp(P,tol=10):
    r=[P[0]]
    for a in P[1:-1]:
        if math.hypot((a[0]-r[-1][0])*88400,(a[1]-r[-1][1])*110990)>tol:r.append(a)
    return r+[P[-1]]
def uvll(u,v):
    i=oi+u*cs/30;j=oj+v*cs/30;return [round(W+j/(Wd-1)*(E-W),6),round(N-i/(H-1)*(N-S),6)]
b=np.load('bld.npy')
roads,bld,_,_=pickle.load(open('osm.pkl','rb'))
blds=list({(round(a[0],4),round(a[1],4)) for a in bld if S<a[1]<N and W<a[0]<E})
print('bld',len(blds))
i_s=int(np.argmin(abs(L/1000-ks)));i_c=p.index(W_[0][1])
data=dict(W=W,E=E,S=S,N=N,nx=Wd,ny=H,h=png(rgb,'h.png'),need=png(nn,'n.png'),fire=png(TT,'f.png'),win=dict(oi=oi,oj=oj,cs=cs,n=n),ig=IG,wit=out,lick=dict(lon=LICK[0],lat=LICK[1],z=round(val(g,*LICK)+18),need=round(hl),D=round(Dl),m=round(ml,1)),
 road=[[round(a,5),round(c,5)] for a,c in simp(p)],eng=[[round(a,5),round(c,5)] for a,c in simp(p[i_s:i_c+1])],st=[-121.66915,37.32257],
 dec=DEC,drive=round(drive,1),km=round(kc-ks,1),arrA=round(arrA,1),arrB=round(arrB,1),ac=[round(acres(m),1) for m in range(0,126)],cov=cov,
 crew=uvll(*crew),r1=[uvll(*a) for a in r1],r0=[uvll(*a) for a in r0],r1i=[round(x) for x in(*walk(r1),mn(r1))],r0i=[round(x) for x in(*walk(r0),mn(r0))],down=[round(x) for x in down],rt=[[round(float(L[q]/1000),2),round(tv(*[(x-o)*30/cs for x,o in zip(ij(*p[q]),(oi,oj))])) if all(0<(x-o)*30/cs<n-1 for x,o in zip(ij(*p[q]),(oi,oj))) else 125] for q in range(len(p)) if 20<L[q]/1000<26.6][::4],sens=SENS,sensD=round(ds),bld=blds if len(blds)<3000 else blds[::3],homes=[[round(a[0],5),round(a[1],5)] for a in bld if abs(a[0]+121.6058)<.0008 and abs(a[1]-37.3530)<.0016])
print('homes',data['homes'])
data.update(east=min(r[1] for r in data['rt'] if r[0]>=22.95),sensM=round(36-ds/front/60,1))
s=json.dumps(data,separators=(',',':'),default=float);open('data.js','w').write('const D='+s+';');print(len(s))
