import math,os,urllib.request,io,json,sys
import numpy as np
from PIL import Image
W,E,S,N=-121.740,-121.555,37.285,37.420
def get(u,p):
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p),exist_ok=True)
        r=urllib.request.Request(u,headers={'User-Agent':'lookout-build'})
        open(p,'wb').write(urllib.request.urlopen(r,timeout=30).read())
    return p
def tx(lon,z): return (lon+180)/360*2**z
def ty(lat,z): r=math.radians(lat); return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**z
