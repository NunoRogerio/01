"""What grows there: ESA WorldCover 2021, 10 m, read straight from the public cloud file by byte ranges."""
from geo import *
import struct,zlib
from concurrent.futures import ThreadPoolExecutor
U='https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36W123_Map.tif'
SZ={1:1,2:1,3:2,4:4,12:8}
class Tif:
    def __init__(s):
        s.h=get(U,'wc_head.bin',(0,400000));o=struct.unpack('<I',s.h[4:8])[0];s.i=[]
        while o:
            n=struct.unpack('<H',s.h[o:o+2])[0];t={}
            for k in range(n):
                q=o+2+k*12;tag,ty_,c=struct.unpack('<HHI',s.h[q:q+8]);t[tag]=(ty_,c,s.h[q+8:q+12])
            s.i.append(t);o=struct.unpack('<I',s.h[o+2+n*12:o+6+n*12])[0]
    def v(s,t,tag):
        ty_,c,v=t[tag];n=SZ[ty_]*c;raw=v[:n] if n<=4 else s.h[struct.unpack('<I',v)[0]:][:n]
        return struct.unpack('<'+{1:'B',2:'B',3:'H',4:'I',12:'d'}[ty_]*c,raw)
    def read(s,lev,b):
        """class raster for bounds (w,e,s,n) at an overview level"""
        t=s.i[lev];wd=s.v(t,256)[0];T=s.v(t,322)[0];off=s.v(t,324);cnt=s.v(t,325);r=3/wd;na=-(-wd//T)
        x0,x1=int((b[0]+123)/r),int((b[1]+123)/r)+1;y0,y1=int((39-b[3])/r),int((39-b[2])/r)+1
        out=np.zeros((y1-y0,x1-x0),'uint8')
        J=[(i,j) for j in range(y0//T,(y1-1)//T+1) for i in range(x0//T,(x1-1)//T+1)]
        def one(a):
            i,j=a;k=j*na+i;return a,np.frombuffer(zlib.decompress(get(U,f'wc{lev}_{i}_{j}.bin',(off[k],off[k]+cnt[k]-1))),'uint8').reshape(T,T)
        with ThreadPoolExecutor(6) as ex:
            for (i,j),d in ex.map(one,J):
                a,c=max(x0,i*T),min(x1,(i+1)*T);e,f=max(y0,j*T),min(y1,(j+1)*T)
                out[e-y0:f-y0,a-x0:c-x0]=d[e-j*T:f-j*T,a-i*T:c-i*T]
        return out
NAMES={10:'tree',20:'shrub',30:'grass',40:'crop',50:'built',60:'bare',80:'water',90:'wet'}
if __name__=='__main__':
    t=Tif();print([t.v(a,256)[0] for a in t.i])
    for lev,b,n in((0,(W,E,S,N),'cov_mid.npy'),(0,(NW,NE,NS,NN),'cov_near.npy'),(2,(FW,FE,FS,FN),'cov_far.npy')):
        a=t.read(lev,b);np.save(w(n),a);u,c=np.unique(a,return_counts=True);print(n,a.shape,{NAMES.get(int(x),int(x)):round(float(y/a.size*100),1) for x,y in zip(u,c)})
