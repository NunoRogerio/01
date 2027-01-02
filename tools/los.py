"""Line of sight on the real ground: how high smoke must rise before each eye can see it."""
from geo import *
import scipy.ndimage as nd,pickle
g=np.load(w('dem.npy'));H,Wd=g.shape;C=30.0
def ij(lon,lat): return ((N-lat)/(N-S)*(H-1),(lon-W)/(E-W)*(Wd-1))
def val(a,lon,lat): return float(nd.map_coordinates(a,[[x] for x in ij(lon,lat)],order=1)[0])
def need(lon,lat,up=None,alt=None,K=420):
    """smoke height needed at every cell to be seen from one eye"""
    i0,j0=ij(lon,lat);z0=alt if alt is not None else val(g,lon,lat)+up
    I,J=np.meshgrid(np.arange(H),np.arange(Wd),indexing='ij');D=np.hypot(I-i0,J-j0)*C+1;m=np.full(g.shape,-9e9)
    for k in range(1,K):
        t=k/K;zi=nd.map_coordinates(g,[i0+(I-i0)*t,j0+(J-j0)*t],order=1,mode='constant',cval=-999);d=D*t
        m=np.maximum(m,np.where(d>60,(zi+1-z0)/d,-9e9))
    return np.maximum(z0+m*D-g,0),D
def one(o,zz,ig):
    """the same for a single point, finely sampled"""
    i0,j0=ij(*o);i1,j1=ij(*ig);t=np.linspace(0,1,801)[1:-1];D=math.hypot(i1-i0,j1-j0)*C
    zi=nd.map_coordinates(g,[i0+(i1-i0)*t,j0+(j1-j0)*t],order=1,mode='nearest');d=D*t;ok=d>40
    return max(0,zz+((zi[ok]+1-zz)/d[ok]).max()*D-val(g,*ig)),D
RISE=20.   # metres a minute
first=lambda h,D:(h+D*.01+10)/RISE
