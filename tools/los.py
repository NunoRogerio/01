from geo import *
import scipy.ndimage as nd,pickle
g=np.load('dem.npy');H,Wd=g.shape
C=30.0
def ij(lon,lat): return ((N-lat)/(N-S)*(H-1),(lon-W)/(E-W)*(Wd-1))
def need(lon,lat,up=None,alt=None,K=420,outside=False):
    """min height above ground at each cell to be visible from the observer"""
    i0,j0=ij(lon,lat)
    z0=alt if alt is not None else nd.map_coordinates(g,[[i0],[j0]],order=1,mode='nearest')[0]+up
    I,J=np.meshgrid(np.arange(H),np.arange(Wd),indexing='ij')
    D=np.hypot(I-i0,J-j0)*C+1
    m=np.full(g.shape,-9e9)
    for k in range(1,K):
        t=k/K
        zi=nd.map_coordinates(g,[i0+(I-i0)*t,j0+(J-j0)*t],order=1,mode='constant',cval=-999)
        d=D*t
        ok=d>60
        s=np.where(ok,(zi+1-z0+0*d)/d,-9e9)
        m=np.maximum(m,s)
    h=z0+m*D-g
    return np.maximum(h,0),D
