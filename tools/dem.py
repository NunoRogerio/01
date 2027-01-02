from geo import *
z=13
x0,x1=int(tx(W,z)),int(tx(E,z));y0,y1=int(ty(N,z)),int(ty(S,z))
im=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
for x in range(x0,x1+1):
  for y in range(y0,y1+1):
    a=np.asarray(Image.open(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',f'c/t{z}_{x}_{y}.png')).convert('RGB')).astype(float)
    im[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
n=501 # 30m grid, 15 km square
import scipy.ndimage as nd
lonk=111320*math.cos(math.radians((N+S)/2)); w=(E-W)*lonk; h=(N-S)*110990
print('km',w/1000,h/1000)
n_x=int(w/30)+1;n_y=int(h/30)+1
lon=np.linspace(W,E,n_x);lat=np.linspace(N,S,n_y)
px=np.array([(tx(l,z)-x0)*256-.5 for l in lon]);py=np.array([(ty(l,z)-y0)*256-.5 for l in lat])
g=nd.map_coordinates(im,np.meshgrid(py,px,indexing='ij'),order=1)
np.save('dem.npy',g);print(g.shape,g.min(),g.max())
