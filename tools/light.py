"""Afternoon sun with the shadows the hills really cast, and how much open sky each place has. Baked once, at all three scales."""
from geo import *
import scipy.ndimage as nd
EX=1.35;AZ,EL=math.radians(244),math.radians(34)
G={k:(np.load(w(k+'.npy')),b) for k,b in(('near',(NW,NE,NS,NN)),('dem',(W,E,S,N)),('far',(FW,FE,FS,FN)),('fine',(FW,FE,FS,FN)))}
def hat(lon,lat,order=('near','dem','far')):
    """height anywhere, from the finest grid that has it"""
    out=np.full(lon.shape,np.nan)
    for k in order:
        g,b=G[k];m=np.isnan(out)&(lon>=b[0])&(lon<=b[1])&(lat>=b[2])&(lat<=b[3])
        if m.any(): out[m]=nd.map_coordinates(g,[(b[3]-lat[m])/(b[3]-b[2])*(g.shape[0]-1),(lon[m]-b[0])/(b[1]-b[0])*(g.shape[1]-1)],order=1)
    return np.where(np.isnan(out),0,out)
def bake(k,order,reach):
    g,b=G[k];ny,nx=g.shape;lon,lat=np.meshgrid(np.linspace(b[0],b[1],nx),np.linspace(b[3],b[2],ny));c=(b[1]-b[0])*LON/(nx-1)
    gy,gx=np.gradient(g*EX,c);l=np.sqrt(gx*gx+gy*gy+1);s=(math.sin(AZ)*math.cos(EL),math.cos(AZ)*math.cos(EL),math.sin(EL))   # east, north, up
    lam=np.clip((-gx*s[0]+gy*s[1]+s[2])/l,0,1)
    def hor(az,ds):
        m=np.full(g.shape,-9.)
        for d in ds: m=np.maximum(m,(hat(lon+math.sin(az)*d/LON,lat+math.cos(az)*d/LAT,order)-g)*EX/d)
        return m
    ds=np.unique(np.concatenate([c*np.arange(1,8),c*8*1.17**np.arange(0,40)]));ds=ds[ds<reach]
    t=hor(AZ,ds);sh=1-np.clip((t-math.tan(EL)+.05)/.1,0,1)
    sky=np.zeros(g.shape);N_=12;da=ds[::2]
    for q in range(N_): sky+=1-np.sin(np.arctan(np.maximum(0,hor(q/N_*2*math.pi,da[da<reach*.6]))))
    sky/=N_;return lam*sh,sky
if __name__=='__main__':
    for k,o,r in(('near',('near','dem','far'),5000),('dem',('dem','far'),9000),('fine',('fine',),16000)):
        sun,sky=bake(k,o,r);np.save(w('sun_'+k+'.npy'),sun);np.save(w('sky_'+k+'.npy'),sky);print(k,sun.shape,round(float(sun.mean()),2),round(float(sky.mean()),2),round(float(sky.min()),2))
