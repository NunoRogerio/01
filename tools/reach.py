"""How many minutes until somebody's camera has the smoke in sight. The same rules at every scale:
smoke climbs 20 m a minute, and must stand 0.57 degrees tall, clear of hills and trees, to be recognised.
Today: every public wildfire camera, always watching. With Lookout: also the cameras on the ground that belong to everybody, which are the next car on the busiest road in sight and photos taken by people who live in sight.
Satellites are the same in both, a few passes a day, so they are left out of both.
An official camera is an alarm by itself: it stands still and a person can turn it. Anybody else's needs a second one that agrees. California is counted in alarms."""
from wide import *
from cams import sites,RE
import sys
import numba as nb
RISE=20.;PHOTO=1/960/6*.9       # one photo or video a day each, in 16 waking hours, one chance in six of facing the smoke, nine people in ten with a smartphone
CAR=.001                        # share of a day's traffic that passes in one daytime minute
@nb.njit(fastmath=True)
def need(O,Z,ci,cj,z0,ti,tj,dx,dy,skip):
    """metres of smoke needed at a target for one watcher"""
    a,b=(ti-ci)*dx,(tj-cj)*dy;D=math.sqrt(a*a+b*b);L=max(abs(ti-ci),abs(tj-cj))
    if L<1.5: return max(0.,1.-0),D
    n=int(L) if L<40 else int(40+(L-40)*.6);m=-1e9
    for k in range(1,n):
        t=k/n;d=D*t
        if d<skip: continue
        s=(O[int(cj+(tj-cj)*t+.5),int(ci+(ti-ci)*t+.5)]+d*(D-d)/(2*RE)-z0)/d
        if s>m:m=s
    return max(0.,z0+m*D-Z),D
@nb.njit(parallel=True,fastmath=True)
def today(O,Z,C,st,dxs,dy,cap):
    ny,nx=Z.shape[0]//st,Z.shape[1]//st;out=np.full((ny,nx),cap,np.float32)
    for j in nb.prange(ny):
        tj=j*st+st//2
        for i in range(nx):
            ti=i*st+st//2;z=Z[tj,ti];dx=dxs[tj];best=cap
            if z<-400: continue
            for c in range(len(C)):
                d=math.sqrt(((ti-C[c,0])*dx)**2+((tj-C[c,1])*dy)**2)
                if (d*.01+10)/RISE>=best: continue
                h,D=need(O,z,C[c,0],C[c,1],C[c,2],ti,tj,dx,dy,90.);best=min(best,(h+D*.01+10)/RISE)
            out[j,i]=best
    return out
@nb.njit(parallel=True,fastmath=True)
def everyone(O,Z,A,Q,P,so,st,dxs,dy,cap,R,T0,win,share,eyes):
    ny,nx=Z.shape[0]//st,Z.shape[1]//st;out=np.full((ny,nx),cap,np.float32);B=int(cap)+1;oy,ox=A.shape
    for j in nb.prange(ny):
        tj=j*st+st//2;dx=dxs[tj];rx,ry=int(R/(dx*so))+1,int(R/(dy*so))+1;car=np.zeros(B+1);ph=np.zeros(B+1)
        for i in range(nx):
            ti=i*st+st//2;z=Z[tj,ti]
            if z<-400 or i<win[0] or i>=win[1] or j<win[2] or j>=win[3]: continue
            car[:]=0;ph[:]=0;oj,oi=tj//so,ti//so
            for v in range(max(0,oj-ry),min(oy,oj+ry+1)):
                for u in range(max(0,oi-rx),min(ox,oi+rx+1)):
                    a,p=A[v,u],P[v,u]
                    if a<=0 and p<=0: continue
                    ci,cj=(Q[v,u,0],Q[v,u,1]) if a>0 else (u*so+so//2,v*so+so//2);d=math.sqrt(((ti-ci)*dx)**2+((tj-cj)*dy)**2)
                    if d>R: continue
                    h,D=need(O,z,ci,cj,Z[cj,ci]+1.6,ti,tj,dx,dy,60.);b=int((h+D*.01+10)/RISE)
                    if b>=B: continue
                    if a>car[b]: car[b]=a
                    ph[b]+=p
            H=0.;best=T0[j,i];c=0.;q=0.
            for b in range(B):
                if car[b]>c:c=car[b]
                q+=ph[b];lam=(c*CAR+q*PHOTO)*share
                if lam<=0: continue
                if H+lam>=eyes: best=min(best,b+(eyes-H)/lam);break
                H+=lam
            out[j,i]=best
    return out
def block(a,st,f): ny,nx=a.shape[0]//st,a.shape[1]//st;return f(f(a[:ny*st,:nx*st].reshape(ny,st,nx,st),3),1)
def setup(b,z,tree,aadt,pop,so):
    ny,nx=z.shape;lon,lat=centres(b,z.shape);dxs=(b[1]-b[0])/nx*111320*np.cos(np.radians(lat));dy=(b[3]-b[2])/ny*LAT
    O=(z+1+12*tree).astype(np.float32);C=[]
    for s in sites():
        i,j=(s[1]-b[0])/(b[1]-b[0])*nx-.5,(b[3]-s[2])/(b[3]-b[2])*ny-.5
        if 1<i<nx-2 and 1<j<ny-2: C.append((i,j,max(s[3] or 0,z[int(j+.5),int(i+.5)]+10)))
    C=np.array(C);A=block(aadt,so,np.max).astype(np.float32);P=block(pop,so,np.sum).astype(np.float32);oy,ox=A.shape;k=aadt[:oy*so,:ox*so].reshape(oy,so,ox,so).transpose(0,2,1,3).reshape(oy,ox,so*so).argmax(2);Q=np.stack([np.arange(ox)[None,:]*so+k%so,np.arange(oy)[:,None]*so+k//so],2);return O,z,C,A,Q,P,dxs,dy
def run(b,z,tree,aadt,pop,st,so,cap=30,R=12000.,win=None,eyes=1.):
    ny,nx=z.shape;O,z,C,A,Q,P,dxs,dy=setup(b,z,tree,aadt,pop,so);T0=today(O,z,C,st,dxs,dy,float(cap));win=win or (0,nx//st,0,ny//st)
    go=lambda share:everyone(O,z,A,Q,P,so,st,dxs,dy,float(cap),R,T0,win,share,eyes);return T0,go(1.),go(.01),C      # today, everyone, one car and phone in a hundred
def fires(y=2026): return [(f['x'],f['la'],f) for f in json.load(open(os.path.join(WORLD,'ca_fires.json'))) if f['y']==y]
def at(T,b,p): j=int((b[3]-p[1])/(b[3]-b[2])*T.shape[0]);i=int((p[0]-b[0])/(b[1]-b[0])*T.shape[1]);return float(T[min(max(j,0),T.shape[0]-1),min(max(i,0),T.shape[1]-1)])
def first(b,z,tree,aadt,pop,st=2,so=2,cap=30.,R=12000.):      # the first person with the smoke in sight, whatever they carry and with no official camera: who would dial, some minutes later
    ny,nx=z.shape;O,z,C,A,Q,P,dxs,dy=setup(b,z,tree,aadt,pop,so);return everyone(O,z,A,Q,P,so,st,dxs,dy,cap,R,np.full((ny//st,nx//st),cap,np.float32),(0,nx//st,0,ny//st),1.,1.)
if __name__=='__main__':
    import time;t=time.time();b=(CW,CE,CS,CN);z=np.load(w('world/cz.npy'));z=np.where(z<-90,-9999,z).astype(np.float32);c=np.load(w('world/ccov.npz'));z=np.where((z<0)&(c['water']>127),0,z)
    if 'first' in sys.argv: np.save(w('world/reach1.npy'),first(b,z,c['tr']/255.,np.load(w('world/caadt.npy')),np.load(w('world/cpop.npy'))));sys.exit()
    T0,T1,T3,C=run(b,z,c['tr']/255.,np.load(w('world/caadt.npy')),np.load(w('world/cpop.npy')),2,2,eyes=2.);np.savez_compressed(w('world/cT.npz'),T0=T0,T1=T1,T3=T3);print('cameras',len(C),'done in',round(time.time()-t),'s')
    F=fires();a=np.array([[at(T,b,f) for T in(T0,T3,T1)] for f in F])
    for m in(3,5,10,15,20): print(m,'min:',[round(float((a[:,k]<=m).mean()*100),1) for k in range(3)],'% of',len(F),'fires of 2026')
