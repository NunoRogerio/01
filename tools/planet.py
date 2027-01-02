"""Packs the wider world into ../earth.js: the fields of region.py and reach.py, California, the globe, the cameras on the ground, and six places seen closer."""
from reach import *
from export_ import pack,gray,b64
from PIL import ImageDraw
import json,base64,collections,datetime
EX=1.35
geo_=lambda f: json.load(open(w('world/'+f)))['features']
def rings(g): return [q for p in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']) for q in [p]]
def mask(gs,b,sh,S=1):
    im=Image.new('L',(sh[1]*S,sh[0]*S));d=ImageDraw.Draw(im);uv=lambda q:((q[0]-b[0])/(b[1]-b[0])*sh[1]*S,(b[3]-q[1])/(b[3]-b[2])*sh[0]*S)
    for g in gs:
        for p in rings(g):
            d.polygon([uv(q) for q in p[0]],fill=255)
            for h in p[1:]: d.polygon([uv(q) for q in h],fill=0)
    return np.asarray(im.resize((sh[1],sh[0]),Image.BOX)) if S>1 else np.asarray(im)
def down(a,k,f=np.mean): ny,nx=a.shape[0]//k,a.shape[1]//k;return f(f(a[:ny*k,:nx*k].reshape(ny,k,nx,k),3),1)
def shade(z,c,ex):
    gy,gx=np.gradient(nd.gaussian_filter(z,.6)*ex,c);l=np.sqrt(gx*gx+gy*gy+1);AZ,EL=math.radians(300),math.radians(40);s=(math.sin(AZ)*math.cos(EL),math.cos(AZ)*math.cos(EL),math.sin(EL));lam=np.clip((-gx*s[0]+gy*s[1]+s[2])/l,0,1);o=sum(np.clip((nd.gaussian_filter(z,q)-z)*ex/(c*q*2.2),0,1) for q in(2,5,12))/3;return lam,1-.85*np.clip(o*1.6,0,1)
def pairs(L): return np.vstack([np.hstack(L[k:k+2]) for k in range(0,len(L),2)])      # layers two abreast: no texture above 4096 either way
def lamps(n,b,least,seed,pw=.3):
    """cameras on the ground: square kilometres where people live, drawn at random, more often where there are more of them. Any first part of the list already spreads over everything, so a view from afar uses fewer."""
    P,x0,y0,s=world_people();rg=np.random.default_rng(seed);j0,j1=max(0,int((y0-b[3])/s)),min(P.shape[0],int((y0-b[2])/s)+1);i0,i1=max(0,int((b[0]-x0)/s)),min(P.shape[1],int((b[1]-x0)/s)+1);a=[]
    for j in range(j0,j1,540):
        q=np.asarray(P[j:min(j+540,j1),i0:i1]);v,u=np.nonzero(q>=least)
        if not len(v): continue
        la=y0-(j+v+.5)*s;k=rg.exponential(size=len(v))/((q[v,u]/4.)**pw*np.cos(np.radians(la)));t=np.argpartition(k,n)[:n] if len(k)>n else np.arange(len(k));a.append(np.c_[k[t],x0+(i0+u[t]+rg.random(len(t)))*s,la[t]+(rg.random(len(t))-.5)*s])
    a=np.concatenate(a);return a[np.argsort(a[:,0])[:n],1:]
# the places the story flies down to: centre, kilometres from the middle to the edge, box, cameras to draw, and whether the picture from space needs more detail there
PLACES=dict(ca=((-119.5,37.1),560,(-127,-112,30.5,44),9000,1000),pt=((-8.1,39.55),330,(-13,-3,35.5,43.7),6000,1000),am=((-58.5,-6.5),1750,(-82,-34,-26,13),9000,0),af=((27,-11),1900,(4,52,-36,14),10000,0),au=((134,-26),2150,(107,160,-46,-3),6000,0),si=((104,59),2300,(52,180,42,78),7000,0))
def close_up(b,hpx):
    """Blue Marble again, closer: its colours, and below them land and land within 5 km of people"""
    wpx=int(round(hpx*(b[1]-b[0])/(b[3]-b[2])*math.cos(math.radians((b[2]+b[3])/2))));u=f'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=BlueMarble_ShadedRelief&STYLES=&FORMAT=image/jpeg&SRS=EPSG:4326&BBOX={b[0]},{b[2]},{b[1]},{b[3]}&WIDTH={wpx}&HEIGHT={hpx}'
    A=np.asarray(Image.open(io.BytesIO(get(u,'bm_%g_%g_%d.jpg'%(b[0],b[2],hpx)))).convert('RGB')).astype(float);land=mask([f['geometry'] for f in geo_('ne_states.geojson')],b,A.shape[:2],2).astype(float)/255
    wt=nd.gaussian_filter(land,4)[...,None]+1e-4;fill=np.stack([nd.gaussian_filter(A[...,q]*land,4) for q in range(3)],2)/wt;A=255*(np.where(land[...,None]>.5,A,np.clip(fill,0,255))/255)**.72
    P,x0,y0,s=world_people();j0,j1,i0,i1=int((y0-b[3])/s),int((y0-b[2])/s),int((b[0]-x0)/s),int((b[1]-x0)/s);N=np.asarray(P[j0:j1,i0:i1])>=40;ri=int(5/(111.32*s*math.cos(math.radians((b[2]+b[3])/2))));N=nd.maximum_filter1d(nd.maximum_filter1d(N.astype('uint8'),2*ri+1,axis=1),11,axis=0);near=np.asarray(Image.fromarray(N*255).resize((wpx,hpx),Image.BOX))
    return dict(a=b64(Image.fromarray(np.clip(A,0,255).astype('uint8')),'close up, land',quality=56,method=6),m=gray(np.vstack([near,land*255]),'close up, people and land',55))
if __name__=='__main__':
    o={};Q=lambda T:np.clip(T*8,0,240)
    # ---- the region: minutes until the first camera on the far grid, and the driver's week
    from region import onfar,FW,FE,FS,FN
    r=dict(np.load(w('world/rT.npz')));f_={k:onfar(r[k]) for k in('T0','T3','T1')}
    y=json.load(open(w('world/you.json')));bits=np.load(w('world/you.npz'))['bits'];n=[onfar(((bits>>k)&1).astype(np.float32)) for k in range(9)];n.append(n[0]*0)      # seven days of the car, the phone, the helmet, and one empty place
    # in the hills of the story, the eyes that are there that afternoon (story.py) also count
    from region import ground as gr_,B as RB
    k_=gr_();z_=np.where(k_['z']<-50,-9999,k_['z']).astype(np.float32);ny_,nx_=z_.shape;la_=centres(RB,z_.shape)[1];C_=np.array([((e[0]-RB[0])/(RB[1]-RB[0])*nx_-.5,(RB[3]-e[1])/(RB[3]-RB[2])*ny_-.5,e[2]) for e in json.load(open(w('eyes.json')))]);f_['T1']=np.minimum(f_['T1'],onfar(today((z_+1+12*k_['tr']).astype(np.float32),z_,C_,1,(RB[1]-RB[0])/nx_*111320*np.cos(np.radians(la_)),(RB[3]-RB[2])/ny_*LAT,30.)))
    o['region']=dict(t=gray(np.vstack([Q(f_[k]) for k in('T0','T3','T1')]),'region minutes',68),you=gray(pairs([a*255 for a in n]),'the week',45))
    S=sites();o['region'].update(eyes=y['eyes'],pts=y['pts']);o['region']['cams']=[[s[1],s[2]] for s in S if FW<s[1]<FE and FS<s[2]<FN]
    # ---- California, counted in alarms: one official camera, or two of anybody's
    b=(CW,CE,CS,CN);z=np.load(w('world/cz.npy'));c=np.load(w('world/ccov.npz'));water=c['water'];z=np.where(z<0,0,z);k=4;zz=down(z,k);sh=zz.shape;ca=[f['geometry'] for f in geo_('ne_states.geojson') if f['properties']['admin']=='United States of America' and f['properties']['name']=='California'];M=mask(ca,b,sh,4)
    lam,sky=shade(zz,CELL*k,2.6);T=dict(np.load(w('world/cT.npz')));ro=down(np.load(w('world/caadt.npy')),k,np.max);ro=np.clip(np.log10(np.maximum(ro,1))-3,0,2.2)/2.2
    zz2=down(z,10);b2=(b[0],b[0]+(b[1]-b[0])*zz2.shape[1]*10/z.shape[1],b[3]-(b[3]-b[2])*zz2.shape[0]*10/z.shape[0],b[3]);b1=(b[0],b[0]+(b[1]-b[0])*sh[1]*k/z.shape[1],b[3]-(b[3]-b[2])*sh[0]*k/z.shape[0],b[3])
    o['ca']=dict(ny=zz2.shape[0],nx=zz2.shape[1],b=b2,tb=b1,h=pack(np.round(zz2),'California height'),l=gray(np.vstack([lam,sky])*255,'California light',60),c=gray(pairs([down(c['tr'],k),np.maximum(down(c['town'],k)*1.,0),np.maximum(down(water,k),(down(c['ok'].astype(float),k)<.5)*255.),ro*255,M,down(c['bare'],k)]),'California cover',42),t=gray(np.vstack([Q(down(T[k],2)) for k in('T0','T3','T1')]),'California minutes',58))
    F=fires();at_=lambda T,f:at(T,b,f);a=np.array([[min(30,at_(T[k],f)) for k in('T0','T3','T1')] for f in F]);P=np.array([[f[0],f[1]] for f in F]);ok=(P[:,0]>b[0])&(P[:,0]<b[1])&(P[:,1]>b[2])&(P[:,1]<b[3]);P,a=P[ok],a[ok]
    u=lambda v,lo,hi:np.round((v-lo)/(hi-lo)*65535).astype('<u2').tobytes();o['ca']['fires']=base64.b64encode(u(P[:,0],b[0],b[1])+u(P[:,1],b[2],b[3])+b''.join(np.round(a[:,k]*8).astype('u1').tobytes() for k in range(3))).decode();o['ca'].update(n=len(P),b0=b)
    o['ca']['cams']=[[s[1],s[2]] for s in S];share=[[round(float((a[:,k]<=m).mean()*100),1) for m in range(31)] for k in range(3)];gain=[round(float(np.median(a[:,0]-a[:,k])),1) for k in(1,2)];print('alarm sooner in a typical fire, one brand and all:',gain)
    print('region within 5 min',[round(float((f_[k]<=5).mean()*100)) for k in('T0','T3','T1')]);print('California',len(P),'fires, alarm within 3, 5, 10, 15 min:',[[s[m] for m in(3,5,10,15)] for s in share])
    # ---- the globe
    W2,H2=3072,1536;im=Image.open(w('world/bm.jpg')).convert('RGB').resize((W2,H2),Image.LANCZOS);land=mask([f['geometry'] for f in geo_('ne_countries.geojson')],(-180,180,-90,90),(H2,W2),2).astype(float)/255;A=np.asarray(im).astype(float)
    wt=nd.gaussian_filter(land,3)[...,None]+1e-4;fill=np.stack([nd.gaussian_filter(A[...,q]*land,3) for q in range(3)],2)/wt;A=np.where(land[...,None]>.5,A,np.clip(fill,0,255));A=255*(A/255)**.72
    o['globe']=dict(a=b64(Image.fromarray(np.clip(A,0,255).astype('uint8')),'globe land',quality=50,method=6))
    p4,x0,y0,s=world_people();N=(np.asarray(p4)>=40);near=np.zeros((H2//2,W2//2),np.float32);hh=N.shape[0];lat=y0-(np.arange(hh)+.5)*s
    # share of each square within 5 km of people: widen every settlement by 5 km, then average
    big=np.zeros((21600,43200),bool);off=int(round((90-y0)/s));big[off:off+hh]=N
    for j0 in range(0,21600,540):
        la=90-(j0+270)*s;rj=5;ri=int(min(400,5/(111.32*s*max(.02,math.cos(math.radians(la))))));a0,a1=max(0,j0-rj),min(21600,j0+540+rj);q=big[a0:a1]
        if not q.any(): continue
        q=nd.maximum_filter1d(nd.maximum_filter1d(q.astype('uint8'),2*ri+1,axis=1,mode='wrap'),2*rj+1,axis=0);q=q[j0-a0:j0-a0+540].astype(np.float32);ky=21600//(H2//2)
        for v in range(j0//ky,-(-(j0+540)//ky)):
            r0,r1=max(j0,v*ky),min(j0+540,(v+1)*ky)
            if r1>r0: near[v]+=q[r0-j0:r1-j0].sum(0)[:(W2//2)*(43200//(W2//2))].reshape(W2//2,-1).mean(1)/ky
    print('land within 5 km of people',round(float((near*down(land,2)*np.cos(np.radians(90-(np.arange(H2//2)+.5)/(H2//2)*180))[:,None]).sum()/(down(land,2)*np.cos(np.radians(90-(np.arange(H2//2)+.5)/(H2//2)*180))[:,None]).sum()*100),1),'%')
    o['globe']['m']=gray(np.vstack([near*255,down(land,2)*255]),'globe people and land',60)
    f=np.load(w('world/fires.npy'));n5=np.load(w('world/people5.npy'));R=collections.OrderedDict();cn=geo_('ne_countries.geojson');st=geo_('ne_states.geojson');C=lambda *n:[g['geometry'] for g in cn if g['properties']['ADMIN'] in n]
    am=['Acre','Amazonas','Amapá','Pará','Rondônia','Roraima','Tocantins','Mato Grosso','Maranhão'];reg=dict(ca=(ca,None),pt=(C('Portugal'),lambda x,y:x>-10),am=([g['geometry'] for g in st if g['properties']['admin']=='Brazil' and g['properties']['name'] in am],None),af=(C('Angola','Zambia','Democratic Republic of the Congo','Mozambique','United Republic of Tanzania','Zimbabwe','Malawi'),None),au=(C('Australia'),None),si=(C('Russia'),lambda x,y:(x>60)&(y>50)))
    G=(-180,180,-60,84);gs=(144*20,360*20);g_=lambda m:m[np.clip(((84-f[:,1])*20).astype(int),0,gs[0]-1),np.clip(((f[:,0]+180)*20).astype(int),0,gs[1]-1)]>0
    days=len(set(f[:,4].astype(int)))
    for k,(g,fn) in reg.items():
        m=g_(mask(g,G,gs));m=m&fn(f[:,0],f[:,1]) if fn else m;v=f[m];mo=np.bincount([(datetime.date(2026,1,1)+datetime.timedelta(days=int(d))).month for d in v[:,4]],minlength=13)[1:];R[k]=dict(n=int(m.sum()),near=round(float((v[:,5]<=5).mean()*100)),near20=round(float((v[:,5]<=20).mean()*100)),n5=int(np.median(n5[m])),top=int(mo.argmax())+1,share=round(float(m.mean()*100),1));print(k,R[k],mo.tolist())
    o['globe'].update(reg=R,total=len(f),days=days,near=round(float((f[:,5]<=5).mean()*100)),near20=round(float((f[:,5]<=20).mean()*100)))
    rg=np.random.default_rng(8);i=rg.choice(len(f),16000,replace=False);v=f[i];v=v[np.argsort(v[:,4])];o['globe']['fires']=base64.b64encode(u(v[:,0],-180,180)+u(v[:,1],-90,90)+np.round(v[:,4]/366*255).astype('u1').tobytes()+(v[:,5]<=5).astype('u1').tobytes()).decode();o['globe']['n']=len(v)
    # ---- cameras on the ground, and each place seen closer
    pack_=lambda a,b:base64.b64encode(u(a[:,0],b[0],b[1])+u(a[:,1],b[2],b[3])).decode();G_=(-180,180,-90,90);a=lamps(24000,G_,40,3);o['globe'].update(cams=pack_(a,G_),nc=len(a));o['places']={}
    for k,(c,rr,b,n,px) in PLACES.items():
        a=lamps(n,b,4,11);m=(f[:,0]>b[0])&(f[:,0]<b[1])&(f[:,1]>b[2])&(f[:,1]<b[3]);v=f[m];v=v[rg.choice(len(v),min(1400,len(v)),replace=False)];v=v[np.argsort(v[:,4])];o['places'][k]=dict(c=c,r=rr,b=b,n=len(a),cams=pack_(a,b),nf=len(v),fires=base64.b64encode(u(v[:,0],b[0],b[1])+u(v[:,1],b[2],b[3])+np.round(v[:,4]/366*255).astype('u1').tobytes()+(v[:,5]<=5).astype('u1').tobytes()).decode(),**(close_up(b,px) if px else {}));print(k,len(a),'cameras',len(v),'fires')
    g5=json.load(open(w('world/goes.json')))['res'];facts=dict(region=[round(float((f_[k]<=5).mean()*100)) for k in('T0','T1')],ca=share,gain=gain,year=json.load(open(w('world/year.json'))),fires=len(F),cams=sum(s[4] for s in S),sites=len(S),goes=[sum(x['first'] is not None for x in g5),len(g5)],you={k:y[k] for k in('you','mins','km','ride','fires','month','mine')},planet=dict({k:o['globe'][k] for k in('reg','total','days','near','near20')},n5=int(np.median(n5))))
    json.dump(facts,open(w('world/facts.json'),'w'));J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False);t='// Made by tools/planet.py. The region, California and the globe: who can see smoke, how soon, and where fires really burned in 2026.\nObject.assign(D,'+J(dict(region=o['region'],ca=o['ca'],globe={k:o['globe'][k] for k in('a','m','fires','n','cams','nc')},places=o['places']))+');\n';open(os.path.join(WORK,'..','earth.js'),'w').write(t);print('earth.js',len(t)//1024,'KB, gzipped',len(zlib.compress(t.encode(),9))//1024,'KB')
