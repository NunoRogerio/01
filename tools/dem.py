"""Elevation at three scales, from the AWS Terrain Tiles (USGS 3DEP here)."""
from geo import *
import scipy.ndimage as nd
from concurrent.futures import ThreadPoolExecutor
def grid(b,step,z,name):
    (x0,x1),(y0,y1)=(int(tx(b[0],z)),int(tx(b[1],z))),(int(ty(b[3],z)),int(ty(b[2],z)))
    im=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256));J=[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
    def one(a):
        x,y=a;return a,np.asarray(Image.open(io.BytesIO(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',f't{z}_{x}_{y}.png'))).convert('RGB')).astype(float)
    with ThreadPoolExecutor(8) as ex:
        for (x,y),a in ex.map(one,J): im[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    nx=int((b[1]-b[0])*LON/step)+1;ny=int((b[3]-b[2])*LAT/step)+1
    px=(np.array([tx(l,z) for l in np.linspace(b[0],b[1],nx)])-x0)*256-.5;py=(np.array([ty(l,z) for l in np.linspace(b[3],b[2],ny)])-y0)*256-.5
    sm=max(0,step/(156543*math.cos(math.radians(37.35))/2**z)*.35);g=nd.map_coordinates(nd.gaussian_filter(im,sm) if sm>.6 else im,np.meshgrid(py,px,indexing='ij'),order=1,mode='nearest')
    np.save(w(name),g);print(name,g.shape,round(g.min()),round(g.max()),len(J),'tiles')
if __name__=='__main__':
    grid((W,E,S,N),30,13,'dem.npy');grid((NW,NE,NS,NN),10,14,'near.npy');grid((FW,FE,FS,FN),143,11,'far.npy');grid((FW,FE,FS,FN),71.5,12,'fine.npy')   # the last one only for its shadows
