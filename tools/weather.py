"""The weather of every fire day in California, 2016 to 2026: gridMET (University of Idaho), 4 km, one value a day. bi: the burning index of the US fire danger rating, which
California's dispatch centers use to decide how much to send; rmin: lowest humidity; vs: wind; tmmx: highest temperature. Only California's part of each file is read.
weather.npz: one array (day, lat, lon) for each, and the days."""
import fsspec,h5py,numpy as np,os,sys,time
WORLD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work','world');B='https://www.northwestknowledge.net/metdata/data/'
def part(v,y):
    p=os.path.join(WORLD,f'met_{v}_{y}.npz')
    if os.path.exists(p): return
    t=time.time()
    with fsspec.open(f'{B}{v}_{y}.nc',block_size=2**20,cache_type='readahead').open() as f:
        h=h5py.File(f,'r');la=h['lat'][:];lo=h['lon'][:];k=[a for a in h if h[a].ndim==3][0];d=h[k];j=np.where((la>32.3)&(la<42.2))[0];i=np.where((lo>-124.7)&(lo<-114))[0]
        a=d[:,j[0]:j[-1]+1,i[0]:i[-1]+1];s=float(d.attrs.get('scale_factor',[1])[0] if hasattr(d.attrs.get('scale_factor',1),'__len__') else d.attrs.get('scale_factor',1));o=float(d.attrs.get('add_offset',[0])[0] if hasattr(d.attrs.get('add_offset',0),'__len__') else d.attrs.get('add_offset',0));day=h['day'][:]
        np.savez_compressed(p,a=a,s=s,o=o,la=la[j],lo=lo[i],day=day,chunks=np.array(d.chunks or (0,)));print(v,y,a.shape,a.dtype,d.chunks,'scale',s,o,round(time.time()-t,1),'s',flush=True)
if __name__=='__main__':
    for y in range(2026,2015,-1):
        for v in('bi','rmin','vs','tmmx'):
            for k in range(3):
                try: part(v,y);break
                except Exception as e: print(v,y,'again',str(e)[:120],flush=True);time.sleep(3)
