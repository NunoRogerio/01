"""Every airliner in the air on one real day, 3 August 2026, and which of the year's fires they would have passed.
fetch: reads the day from adsb.lol (open data, ODbL), 3.9 GB, straight through: nothing but the airliners' tracks is kept -> work/world/air/legs.npz
count: how often an airliner comes within sight of each place, and of each fire far from people -> work/world/air/air.npz, planes.json"""
import sys,math,tarfile,subprocess,zlib,re,json,threading,multiprocessing as mp,numpy as np
D='../work/world/air/';DAY='2026.08.03';URL=f'https://github.com/adsblol/globe_history_2026/releases/download/v{DAY}-planes-readsb-prod-0/v{DAY}-planes-readsb-prod-0.tar.'
# passenger and freight airliners, by their ICAO type: the big jets, the regional jets, and the turboprops that fly timetables
TYPES=re.compile(rb'"t":"(A19N|A2[01]N|A30[0-9B]|A306|A3ST|A310|A31[89]|A32[01]|A33[0-9]|A34[0-9]|A35K|A359|A388|B37M|B3[89]M|B3XM|B73[1-9]|B7[45][0-9]|B74[SRD]|B48F|B76[2-4]|B77[2-3LW]|B77[LW]|B78[89X]|BCS[13]|E1[79][05]|E75[LS]|E29[05]|CRJ[1279X]|C919|AJ27|AT[47][0-9A-Z]|DH8[A-D]|MD1[1]|MD8[0-9]|MD90|SU95|E13[05]|E145)"')
def one(raw):
    import orjson
    d=zlib.decompressobj(31)
    try: head=d.decompress(raw,700)
    except zlib.error: return None
    m=TYPES.search(head)
    if not m: return None
    j=orjson.loads(head+d.decompress(d.unconsumed_tail)+d.flush());T=[];last=-99.;cut=0
    for p in j['trace']:
        if p[3]=='ground': cut=1;last=-99.;continue
        if p[6]&2: cut=1
        if p[3] is None or p[0]-last<45: continue
        T.append((p[0]/60,p[1],p[2],p[3]*.3048e-3,cut));last=p[0];cut=0
    return (m.group(1).decode(),np.array(T,np.float32)) if len(T)>4 else None
def batch(L): return [r for r in map(one,L) if r]
def parts():
    for p in('aa','ab'):
        q=subprocess.Popen(['curl','-sS','-L','--retry','5','--retry-delay','3',URL+p],stdout=subprocess.PIPE,bufsize=1<<20)
        while (b:=q.stdout.read(1<<20)): yield b
class Flow:
    def __init__(s): s.g=parts();s.b=b'';s.n=0
    def read(s,k):
        while len(s.b)<k:
            x=next(s.g,None)
            if x is None: break
            s.b+=x
        r,s.b=s.b[:k],s.b[k:];s.n+=len(r);return r
if __name__=='__main__' and sys.argv[1]=='fetch':
    f=Flow();tar=tarfile.open(fileobj=f,mode='r|',bufsize=1<<20);gate=threading.Semaphore(8);P=mp.Pool(2);out=[];L=[];seen=0
    def done(r): out.extend(r);gate.release()
    def bad(e): print('!',e,flush=True);gate.release()
    for m in tar:
        if not m.isfile() or 'trace_full_' not in m.name: continue
        L.append(tar.extractfile(m).read());seen+=1
        if len(L)==200: gate.acquire();P.apply_async(batch,(L,),callback=done,error_callback=bad);L=[]
        if seen%4000==0: print(seen,'aircraft,',len(out),'airliners,',round(f.n/1e9,2),'GB',flush=True)
    P.apply_async(batch,(L,),callback=lambda r:out.extend(r));P.close();P.join();n=np.array([len(a) for _,a in out]);np.savez_compressed(D+'legs.npz',t=np.array([a for a,_ in out]),n=n,p=np.concatenate([a for _,a in out]));print('kept',len(out),'airliners,',n.sum(),'points',flush=True)
import numba as nb
NX,NY,BINS=1440,720,144      # quarter-degree squares, and the day in tens of minutes
@nb.njit(cache=True)
def paint(p,first,R,far):
    """marks each square that an airliner has within R km (never more than `far` times its height: no camera looks along the ground) in each ten minutes. Where no receiver heard a plane for a while, at a plane's speed and height, it is taken to have flown straight on"""
    hit=np.zeros((NY*NX,BINS),np.uint8);air=np.zeros(1441,np.int64);fill=0.;rad=math.pi/180;legs=0
    def mark(t,la,lo,h):
        r=min(R,far*h)
        if r<8 or t<0 or t>=1440: return
        b=int(t/10);dj=r/111.2;c=max(.02,math.cos(la*rad))
        for j in range(max(0,int((90-la-dj)*4)),min(NY-1,int((90-la+dj)*4))+1):
            y=(90-la-(j+.5)/4)*111.2;q=r*r-y*y
            if q<=0: continue
            w=math.sqrt(q)/(111.2*c);i0=math.floor((lo+180-w)*4);i1=math.floor((lo+180+w)*4)
            for i in range(i0,min(i1,i0+NX-1)+1): hit[j*NX+i%NX,b]=1
    for a in range(len(first)-1):
        last=-9.
        for k in range(first[a],first[a+1]):
            t,la,lo,h=p[k,0],p[k,1],p[k,2],p[k,3]
            if t-last>=1.4: mark(t,la,lo,h);last=t
            if k==first[a] or p[k,4]>0: legs+=1;continue
            t0,l0,o0,h0=p[k-1,0],p[k-1,1],p[k-1,2],p[k-1,3];dt=t-t0
            if dt<=0: continue
            x=(math.cos(l0*rad)*math.cos(o0*rad),math.cos(l0*rad)*math.sin(o0*rad),math.sin(l0*rad));y=(math.cos(la*rad)*math.cos(lo*rad),math.cos(la*rad)*math.sin(lo*rad),math.sin(la*rad));w=math.acos(max(-1.,min(1.,x[0]*y[0]+x[1]*y[1]+x[2]*y[2])));v=w*6371/dt*60
            if dt<4 or (dt<=840 and 450<v<1120 and h>5 and h0>5):
                for m in range(int(t0),int(t)):
                    if 0<=m<1440: air[m]+=1
                if dt>=4 and w>1e-6:
                    fill+=dt;n=int(dt/2)
                    for s in range(1,n):
                        u=s/n;A=math.sin((1-u)*w)/math.sin(w);B=math.sin(u*w)/math.sin(w);z=A*x[2]+B*y[2];mark(t0+u*dt,math.asin(max(-1.,min(1.,z)))/rad,math.atan2(A*x[1]+B*y[1],A*x[0]+B*y[0])/rad,h0+(h-h0)*u)
    return hit,air,fill,legs
@nb.njit(cache=True,parallel=True)
def within(hit,cells,k):
    """of all the moments of the day a fire could start, the share with an airliner in the k tens of minutes after it"""
    o=np.zeros(len(cells),np.float32)
    for c in nb.prange(len(cells)):
        n=0
        for t in range(BINS):
            for s in range(k):
                if hit[cells[c],(t+s)%BINS]: n+=1;break
        o[c]=n/BINS
    return o
if __name__=='__main__' and sys.argv[1]=='count':
    z=np.load(D+'legs.npz');p=z['p'].astype(np.float64);n=z['n'];first=np.r_[0,np.cumsum(n)];f=np.load('../work/world/fires.npy');lo,la,far=f[:,0],f[:,1],f[:,5];cell=np.clip(((90-la)*4).astype(int),0,NY-1)*NX+np.clip(((lo+180)*4).astype(int),0,NX-1);uc,iv=np.unique(cell,return_inverse=True);print(len(n),'airliners; fires',len(f),'of them more than 5 km from people',round(float((far>5).mean()*100),1),'%')
    boxes=dict(all=(-180,180,-90,90),siberia=(60,180,50,75),canada=(-141,-52,50,72),alaska=(-168,-141,55,71),amazon=(-74,-44,-14,5),australia=(112,154,-39,-10),africa=(8,42,-35,15),us=(-125,-66,25,49),europe=(-10,40,36,70))
    for R in(50,30,80):
        hit,air,fill,legs=paint(p,first,float(R),5.)
        if R==50: print('flights',legs,'in the air at once: mean',round(air[:1440].mean()),'least',air[:1440].min(),'most',air[:1440].max(),'| hours flown with no receiver, filled in',round(fill/60),'of',round(air.sum()/60));keep=hit
        for k,name in((1,'10 min'),(3,'30 min'),(6,'1 h'),(18,'3 h')):
            s=within(hit,uc,k)[iv];print(R,'km',name,{q:round(float(s[(far>5)&(lo>b[0])&(lo<b[1])&(la>b[2])&(la<b[3])].mean()*100),1) for q,b in boxes.items()},'near people',round(float(s[far<=5].mean()*100),1),flush=True)
    every=within(keep,np.arange(NX*NY),6).reshape(NY,NX);np.savez_compressed(D+'air.npz',every=every,air=air);print('land and sea with one an hour',round(float((every*np.cos(np.radians(90-(np.arange(NY)+.5)/4))[:,None]).sum()/(np.cos(np.radians(90-(np.arange(NY)+.5)/4)).sum()*NX)*100),1),'%')
if __name__=='__main__' and sys.argv[1]=='pack':
    from planet import mask,geo_;import base64,io,datetime
    from PIL import Image
    z=np.load(D+'legs.npz');p=z['p'].astype(np.float64);n=z['n'];first=np.r_[0,np.cumsum(n)];A=np.load(D+'air.npz');R_=6371.;rg=np.random.default_rng(3);EVERY=24
    # one flight is from one landing to the next: twenty minutes at least, and high enough to be one
    ac=np.repeat(np.arange(len(n)),n);new=np.r_[True,(ac[1:]!=ac[:-1])|(p[1:,4]>0)];s0=np.flatnonzero(new);s1=np.r_[s0[1:],len(p)];ok=[(a,b) for a,b in zip(s0,s1) if b-a>4 and p[b-1,0]-p[a,0]>=20 and p[a:b,3].max()>3];print('flights',len(ok),'by',len(n),'airliners')
    ball=lambda q:np.c_[np.cos(np.radians(q[:,1]))*np.cos(np.radians(q[:,2])),np.cos(np.radians(q[:,1]))*np.sin(np.radians(q[:,2])),np.sin(np.radians(q[:,1]))];out=[]
    for a,b in(ok[i] for i in np.sort(rg.choice(len(ok),len(ok)//EVERY,replace=False))):
        q=p[a:b];q=q[np.r_[0,np.flatnonzero(np.diff(np.floor(q[:,0]/2))>0)+1,len(q)-1]];q=q[np.r_[True,np.diff(q[:,0])>0]];g=ball(q);k=[0];i=0
        while i<len(q)-1:                            # keep a turn only where a straight flight would be 35 km off
            j=best=i+1;step=1
            while j<len(q):
                u=((q[i+1:j,0]-q[i,0])/(q[j,0]-q[i,0]))[:,None];m=g[i]*(1-u)+g[j]*u;m/=np.linalg.norm(m,axis=1)[:,None]+1e-9
                if len(m) and (np.linalg.norm(m-g[i+1:j],axis=1).max()*R_>35 or g[i]@g[j]<.97): break
                best=j;j+=1
            i=best;k.append(i)
        out.append(q[k][:,[2,1,0]])
    m=np.array([len(a) for a in out]);P=np.concatenate(out);u=lambda v,lo,hi:np.round(np.clip((v-lo)/(hi-lo),0,1)*65535).astype('<u2').tobytes();legs=base64.b64encode(m.astype('u1').tobytes()+u(P[:,0],-180,180)+u(P[:,1],-90,90)+u(P[:,2],0,1440)).decode();print('drawn',len(m),'flights,',len(P),'turns,',len(legs)//1024,'KB')
    f=io.BytesIO();Image.fromarray(np.round(A['every']*255).astype('uint8')).save(f,'WEBP',quality=52,method=6);pic=base64.b64encode(f.getvalue()).decode();print('how often, map',len(pic)//1024,'KB')
    # fires far from people, and the share with an airliner near in the first hour and in the first three
    F=np.load('../work/world/fires.npy');lo,la,far=F[:,0],F[:,1],F[:,5]>5;cn,st=geo_('ne_countries.geojson'),geo_('ne_states.geojson');C=lambda *k:[g['geometry'] for g in cn if g['properties']['ADMIN'] in k];am=['Acre','Amazonas','Amapá','Pará','Rondônia','Roraima','Tocantins','Mato Grosso','Maranhão'];G=(-180,180,-60,84);gs=(144*20,360*20);at=lambda g:mask(g,G,gs)[np.clip(((84-la)*20).astype(int),0,gs[0]-1),np.clip(((lo+180)*20).astype(int),0,gs[1]-1)]>0
    reg=dict(cn=at(C('Canada')),au=at(C('Australia')),am=at([g['geometry'] for g in st if g['properties']['admin']=='Brazil' and g['properties']['name'] in am]),af=at(C('Angola','Zambia','Democratic Republic of the Congo','Mozambique','United Republic of Tanzania','Zimbabwe','Malawi')),si=at(C('Russia'))&(lo>60)&(la>50),us=at(C('United States of America')),all=np.ones(len(F),bool))
    cell=np.clip(((90-la)*4).astype(int),0,NY-1)*NX+np.clip(((lo+180)*4).astype(int),0,NX-1);uc,iv=np.unique(cell,return_inverse=True);o={}
    for R in(30,50,80):
        hit,*_=paint(p,first,float(R),5.);S={k:within(hit,uc,k)[iv] for k in(1,3,6,18)}
        for k,q in reg.items(): q=q&far;o.setdefault(k,{})[str(R)]=[round(float(S[x][q].mean()*100),1) for x in(1,3,6,18)]
    for k,q in reg.items(): o[k]['n']=int((q&far).sum());o[k]['far']=round(float(far[q].mean()*100),1);print(k,o[k])
    a=dict(day='2026-08-03',flights=len(ok),planes=int(len(n)),up=int(round(A['air'][30:1410].mean(),-2)),far=round(float(far.mean()*100),1),reg=o,legs=legs,n=len(m),every=EVERY,pic=pic);t='// Made by tools/planes.py: airliners of 3 August 2026, from adsb.lol (ODbL), and the fires far from people that they would have passed.\nObject.assign(D,'+json.dumps(dict(air=a),separators=(',',':'),ensure_ascii=False)+');\n';open('../air.js','w').write(t);print('air.js',len(t)//1024,'KB')
