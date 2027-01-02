from geo import *
import mapbox_vector_tile as mvt,json,pickle
T="https://tiles.openfreemap.org/planet/20261227_080001_pt/{z}/{x}/{y}.pbf"
z=14
roads=[];bld=[];water=[];places=[];poi=[];lc={}
for x in range(int(tx(W,z)),int(tx(E,z))+1):
  for y in range(int(ty(N,z)),int(ty(S,z))+1):
    raw=open(get(T.format(z=z,x=x,y=y),f'c/o{z}_{x}_{y}.pbf'),'rb').read()
    import gzip
    if raw[:2]==b'\x1f\x8b': raw=gzip.decompress(raw)
    t=mvt.decode(raw,default_options={'y_coord_down':True})
    def ll(p,e):
        X=(x+p[0]/e)/2**z;Y=(y+p[1]/e)/2**z
        return (X*360-180, math.degrees(math.atan(math.sinh(math.pi*(1-2*Y)))))
    for name,l in t.items():
        e=l['extent']
        for f in l['features']:
            g=f['geometry'];p=f['properties'];c=g['coordinates'];ty_=g['type']
            lines=[c] if ty_=='LineString' else c if ty_=='MultiLineString' else None
            if name in('transportation','transportation_name') and lines:
                for q in lines: roads.append((name,p.get('class'),p.get('name') or '',p.get('ref') or '',[ll(a,e) for a in q]))
            if name=='building':
                polys=[c] if ty_=='Polygon' else c if ty_=='MultiPolygon' else []
                for q in polys: 
                    r=q[0];bld.append(ll((sum(a[0] for a in r)/len(r),sum(a[1] for a in r)/len(r)),e))
            if name=='water':
                polys=[c] if ty_=='Polygon' else c if ty_=='MultiPolygon' else []
                for q in polys: water.append([ll(a,e) for a in q[0]])
            if name in('place','poi','mountain_peak') and ty_=='Point': places.append((name,p.get('class'),p.get('name'),p.get('ele'),ll(c,e)))
pickle.dump((roads,bld,water,places),open('osm.pkl','wb'))
print(len(roads),len(bld),len(water),len(places))
s={}
for r in roads:
    if r[0]=='transportation_name': s[(r[1],r[2],r[3])]=s.get((r[1],r[2],r[3]),0)+len(r[4])
print(sorted(s.items(),key=lambda a:-a[1])[:25])
for p in places:
    if p[2] and p[0]!='poi' or (p[1] in('park','campsite','attraction','fire_station','observatory')): print(p)
