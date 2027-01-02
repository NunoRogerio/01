"""California at 250 m: relief, what grows there, traffic, people. Shared by coverage at every wider scale."""
from geo import *
from cams import Ground
import json,pickle,struct,zlib,scipy.ndimage as nd
from concurrent.futures import ThreadPoolExecutor
CW,CE,CS,CN=-124.6,-114.0,32.4,42.1;CELL=250.
WORLD=os.path.join(WORK,'world')
shape=lambda b,c:(int(round((b[3]-b[2])*LAT/c)),int(round((b[1]-b[0])*LON/c)))
def centres(b,sh): return b[0]+(np.arange(sh[1])+.5)/sh[1]*(b[1]-b[0]),b[3]-(np.arange(sh[0])+.5)/sh[0]*(b[3]-b[2])
def relief(b,c,z):
    sh=shape(b,c);lon,lat=centres(b,sh);g=Ground(z);o=np.empty(sh,np.float32)
    X,Y=(int(tx(b[0],z)),int(tx(b[1],z))),(int(ty(b[3],z)),int(ty(b[2],z)))
    with ThreadPoolExecutor(16) as ex: list(ex.map(g.tile,[(x,y) for x in range(X[0],X[1]+1) for y in range(Y[0],Y[1]+1)]))
    for j in range(0,sh[0],64): L,A=np.meshgrid(lon,lat[j:j+64]);o[j:j+64]=g(L,A)
    return o
SZ={1:1,2:1,3:2,4:4,12:8}
class Cover:
    """ESA WorldCover 2021, one 3 degree file, read at a coarse level by byte ranges"""
    def __init__(s,la,lo):
        s.n=f"{'N' if la>=0 else 'S'}{abs(la):02d}{'E' if lo>=0 else 'W'}{abs(lo):03d}";s.la,s.lo=la,lo;s.u=f'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{s.n}_Map.tif'
        s.h=get(s.u,f'wc_{s.n}.bin',(0,400000));o=struct.unpack('<I',s.h[4:8])[0];s.i=[]
        while o:
            n=struct.unpack('<H',s.h[o:o+2])[0];t={}
            for k in range(n): q=o+2+k*12;tag,ty_,c=struct.unpack('<HHI',s.h[q:q+8]);t[tag]=(ty_,c,s.h[q+8:q+12])
            s.i.append(t);o=struct.unpack('<I',s.h[o+2+n*12:o+6+n*12])[0]
    def v(s,t,tag):
        ty_,c,v=t[tag];n=SZ[ty_]*c;raw=v[:n] if n<=4 else s.h[struct.unpack('<I',v)[0]:][:n];return struct.unpack('<'+{1:'B',2:'B',3:'H',4:'I',12:'d'}[ty_]*c,raw)
    def level(s,lev):
        t=s.i[lev];wd,hg,T=s.v(t,256)[0],s.v(t,257)[0],s.v(t,322)[0];off,cnt=s.v(t,324),s.v(t,325);na=-(-wd//T);o=np.zeros((hg,wd),'uint8')
        def one(k):
            if not cnt[k]: return k,None
            return k,np.frombuffer(zlib.decompress(get(s.u,f'wc_{s.n}_{lev}_{k}.bin',(off[k],off[k]+cnt[k]-1))),'uint8').reshape(T,T)
        with ThreadPoolExecutor(8) as ex:
            for k,d in ex.map(one,range(len(off))):
                if d is not None: j,i=k//na*T,k%na*T;q=o[j:j+T,i:i+T];q[:]=d[:q.shape[0],:q.shape[1]]
        return o
def cover(b,c,lev,classes):
    """share of every cell in each group of classes"""
    sh=shape(b,c);acc=np.zeros((len(classes),)+sh,np.float32);n=np.zeros(sh,np.float32)
    for la in range(int(math.floor(b[2]/3)*3),int(math.ceil(b[3])),3):
        for lo in range(int(math.floor(b[0]/3)*3),int(math.ceil(b[1])),3):
            try: f=Cover(la,lo);a=f.level(lev)
            except urllib.error.HTTPError: continue
            hg,wd=a.shape;lon=lo+(np.arange(wd)+.5)/wd*3;lat=la+3-(np.arange(hg)+.5)/hg*3;i=((lon-b[0])/(b[1]-b[0])*sh[1]).astype(int);j=((b[3]-lat)/(b[3]-b[2])*sh[0]).astype(int);oi,oj=(lon>=b[0])&(lon<b[1]),(lat<=b[3])&(lat>b[2])
            if not oi.any() or not oj.any(): continue
            a=a[oj][:,oi];k=(j[oj][:,None]*sh[1]+i[oi][None,:]).ravel();n+=np.bincount(k,minlength=sh[0]*sh[1]).reshape(sh)
            for q,cl in enumerate(classes): acc[q]+=np.bincount(k,np.isin(a,cl).ravel().astype(np.float32),minlength=sh[0]*sh[1]).reshape(sh)
    return acc/np.maximum(n,1),n>0
def traffic(b,c):
    """vehicles a day on the busiest road through each cell (FHWA, HPMS 2025)"""
    sh=shape(b,c);o=np.zeros(sh,np.float32)
    for v,_,p in pickle.load(open(os.path.join(WORLD,'hpms.pkl'),'rb')):
        p=np.asarray(p,float)[:,:2];x=(p[:,0]-b[0])/(b[1]-b[0])*sh[1];y=(b[3]-p[:,1])/(b[3]-b[2])*sh[0]
        for k in range(len(p)-1):
            m=int(max(abs(x[k+1]-x[k]),abs(y[k+1]-y[k]))*1.5)+2;u=np.linspace(0,1,m);i=(x[k]+(x[k+1]-x[k])*u).astype(int);j=(y[k]+(y[k+1]-y[k])*u).astype(int);q=(i>=0)&(j>=0)&(i<sh[1])&(j<sh[0]);np.maximum.at(o,(j[q],i[q]),v)
    return o
def world_people():
    """WorldPop 2026, people per 30 arc second cell, whole world, kept as quarter people on disk"""
    import tifffile
    p=os.path.join(WORLD,'pop4.npy');t=tifffile.TiffFile(os.path.join(WORLD,'pop.tif'));g=t.pages[0];s=g.tags['ModelPixelScaleTag'].value[0];x0,y0=g.tags['ModelTiepointTag'].value[3:5];hg,wd=g.shape[:2]
    if not os.path.exists(p):
        o=np.lib.format.open_memmap(p,mode='w+',dtype=np.uint16,shape=(hg,wd))
        for d,ix,sh in g.segments():
            if d is None: continue
            d=d.reshape(d.shape[-3:-1] if d.ndim>=3 else d.shape);j,i=ix[-3:-1] if len(ix)>=3 else ix;d=d[:hg-j,:wd-i];o[j:j+d.shape[0],i:i+d.shape[1]]=np.clip(np.where((d>0)&(d<1e7),d,0)*4,0,65535)
        o.flush()
    return np.load(p,mmap_mode='r'),x0,y0,s
def people(b,c):
    """the same, spread evenly over finer cells"""
    w_,x0,y0,s=world_people();i0,i1,j0,j1=int((b[0]-x0)/s),int((b[1]-x0)/s)+1,int((y0-b[3])/s),int((y0-b[2])/s)+1;a=np.asarray(w_[j0:j1,i0:i1]).astype(np.float32)/4
    sh=shape(b,c);lon,lat=centres(b,sh);I=np.clip(((lon-x0)/s).astype(int)-i0,0,a.shape[1]-1);J=np.clip(((y0-lat)/s).astype(int)-j0,0,a.shape[0]-1);n=np.zeros_like(a);np.add.at(n,(J[:,None],I[None,:]),1);return (a/np.maximum(n,1))[np.ix_(J,I)]
if __name__=='__main__':
    b=(CW,CE,CS,CN);z=relief(b,CELL,9);np.save(w('world/cz.npy'),z);print('relief',z.shape,z.min(),z.max())
    (tr,town,water,crop,bare),ok=cover(b,CELL,4,[[10],[50],[0,80,90],[40],[60]]);np.savez_compressed(w('world/ccov.npz'),tr=(tr*255).astype('uint8'),town=(town*255).astype('uint8'),water=(water*255).astype('uint8'),crop=(crop*255).astype('uint8'),bare=(bare*255).astype('uint8'),ok=ok);print('cover',[round(float(q.mean()),3) for q in(tr,town,water,crop,bare)])
    t=traffic(b,CELL);np.save(w('world/caadt.npy'),t);print('roads',(t>0).sum(),np.percentile(t[t>0],[5,25,50,75,95]))
    p=people(b,CELL);np.save(w('world/cpop.npy'),p);print('people',round(float(p.sum())/1e6,1),'M')
