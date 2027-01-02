"""Packs everything into ../data.js: numbers as JSON, grids as small images."""
from geo import *
import json,base64,scipy.ndimage as nd
from net import tiles,ll
import zlib
def b64(im,name,**k):
    f=io.BytesIO();im.save(f,'WEBP',**k);d=f.getvalue();print(name,im.size,len(d)//1024,'KB');return base64.b64encode(d).decode()
gray=lambda a,name,q=72:b64(Image.fromarray(np.clip(a,0,255).astype('uint8')).convert('RGB'),name,quality=q,method=6)
def pack(a,name):
    """exact grid: what the neighbours don't predict, low bytes then high bytes, deflated. Never read back from a canvas: browsers may add noise there."""
    a=np.asarray(a).astype(np.int64);p=np.pad(a,((1,0),(1,0)));r=(a-p[:-1,1:]-p[1:,:-1]+p[:-1,:-1]).astype(np.int16).view(np.uint16).ravel()
    d=zlib.compress(np.concatenate([r&255,r>>8]).astype('uint8').tobytes(),9);print(name,a.shape,len(d)//1024,'KB');return base64.b64encode(d).decode()
L_=lambda f:np.load(w(f))
o={}
for k,f,s in(('near','near','near'),('mid','dem','dem'),('far','far','fine')):
    g=L_(f+'.npy');o[k]=dict(ny=g.shape[0],nx=g.shape[1],h=pack(np.round(g*(2 if k=='near' else 1)),k+' height'),l=gray(np.vstack([L_(f'sun_{s}.npy'),L_(f'sky_{s}.npy')])*255,k+' light',66 if k=='far' else 80))
o['near']['b'],o['mid']['b'],o['far']['b']=(NW,NE,NS,NN),(W,E,S,N),(FW,FE,FS,FN)
def frac(c,cl,shape):
    m=np.isin(c,cl).astype(float);s=(c.shape[0]/shape[0],c.shape[1]/shape[1]);m=nd.gaussian_filter(m,[x*.45 for x in s]) if max(s)>1.2 else m
    return nd.zoom(m,(shape[0]/c.shape[0],shape[1]/c.shape[1]),order=1)[:shape[0],:shape[1]]*255
c=L_('cov10.npy');o['near']['c']=pack(np.select([c==10,c==20,np.isin(c,[50,60])],[1,2,3],0),'near cover')
c=L_('cov_mid.npy');sh=(750,820);o['mid']['c']=gray(np.vstack([frac(c,[10],sh),frac(c,[20],sh),frac(c,[50,60],sh)]),'mid cover',55)
c=L_('cov_far.npy');sh=(760,760)
# main roads, drawn into the far ground
S=4;im=Image.new('L',(sh[1]*S//2,sh[0]*S//2));from PIL import ImageDraw;d=ImageDraw.Draw(im);uv=lambda q:((q[0]-FW)/(FE-FW)*im.width,(FN-q[1])/(FN-FS)*im.height)
for (x,y),t in tiles((FW,FE,FS,FN),12):
    l=t.get('transportation')
    for f in (l['features'] if l else []):
        k=f['properties'].get('class');g=f['geometry'];wd={'motorway':4,'trunk':3,'primary':3,'secondary':2}.get(k)
        if wd and g['type'] in('LineString','MultiLineString'):
            for q in ([g['coordinates']] if g['type']=='LineString' else g['coordinates']): d.line([uv(ll(x,y,12,p,l['extent'])) for p in q],fill={4:255,3:190,2:120}[wd],width=wd)
rd=np.asarray(im.resize((sh[1],sh[0]),Image.LANCZOS)).astype(float)
o['far']['c']=gray(np.vstack([frac(c,[10],sh),frac(c,[50],sh),frac(c,[80,90],sh),rd]),'far cover',45)
need=[pack(np.clip(L_(f)/3,0,255).round(),f) for f in('need_lick.npy','need_all.npy')]
fire=[pack(np.minimum(L_(f),180)*20,f) for f in('T.npy','T0.npy')]
J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
def out(name,t): open(os.path.join(WORK,'..',name),'w').write(t);print(name,len(t)//1024,'KB, gzipped',len(zlib.compress(t.encode(),9))//1024,'KB')
s=json.load(open(w('story.json')))
out('facts.js','// Made by tools/story.py. Numbers the story uses, all worked out on the real ground.\nconst D='+J(s)+';\n')
out('ground.js','// Made by tools/export.py. Elevation, light, land cover, lines of sight and the spread of the fire.\nObject.assign(D,'+J(dict(near=o['near'],mid=o['mid'],far=o['far'],need=need,fire=fire))+');\n')
