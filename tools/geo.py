"""Shared bounds, tile maths and a small download cache. Every script runs from this folder; files land in ../work."""
import math,os,io,gzip,urllib.request
import numpy as np
from PIL import Image
W,E,S,N=-121.740,-121.555,37.285,37.420            # the story's hills, 30 m
NW,NE,NS,NN=-121.652,-121.582,37.334,37.370        # around the fire and the observatory, 10 m
FW,FE,FS,FN=-122.13,-121.30,37.045,37.705          # out to San José and the bay, about 140 m
LON=111320*math.cos(math.radians((N+S)/2));LAT=110990
WORK=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work');os.makedirs(WORK,exist_ok=True)
w=lambda f:os.path.join(WORK,f)
def get(u,name,rng=None):
    p=w('cache/'+name)
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p),exist_ok=True)
        h={'User-Agent':'lookout-build'}
        if rng:h['Range']='bytes=%d-%d'%rng
        d=urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=60).read()
        open(p,'wb').write(d)
    return open(p,'rb').read()
def tx(lon,z): return (lon+180)/360*2**z
def ty(lat,z): r=math.radians(lat); return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**z
