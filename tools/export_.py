"""How grids are packed for the page."""
from geo import *
import base64,zlib
def b64(im,name,**k):
    f=io.BytesIO();im.save(f,'WEBP',**k);d=f.getvalue();print(name,im.size,len(d)//1024,'KB');return base64.b64encode(d).decode()
gray=lambda a,name,q=72:b64(Image.fromarray(np.clip(a,0,255).astype('uint8')).convert('RGB'),name,quality=q,method=6)
def pack(a,name):
    """exact grid: what the neighbours don't predict, low bytes then high bytes, deflated. Never read back from a canvas: browsers may add noise there."""
    a=np.asarray(a).astype(np.int64);p=np.pad(a,((1,0),(1,0)));r=(a-p[:-1,1:]-p[1:,:-1]+p[:-1,:-1]).astype(np.int16).view(np.uint16).ravel()
    d=zlib.compress(np.concatenate([r&255,r>>8]).astype('uint8').tobytes(),9);print(name,a.shape,len(d)//1024,'KB');return base64.b64encode(d).decode()
