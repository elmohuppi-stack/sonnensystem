"""Passt Kreisbahnen für Phobos, Deimos, Titan und Triton an JPL Horizons an.

astronomy-engine kennt diese Monde nicht. Das Skript holt ihre Vektoren über rund
25 Jahre und bestimmt Lage zur Epoche, Bahnnormale und siderische Umlaufzeit. Die
Werte stehen in src/sim/ephemeris.ts (FITTED).
Aufruf: python3 scripts/fit-moons.py fit.json
"""
import json, urllib.parse, urllib.request, math, time, sys
EPOCH = 2461384.5  # 2026-12-10 00:00 UT
offsets = [0, 0.05, 0.1, 0.2, 0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 9131]
moons = {'phobos':('401','500@499',0.3187),'deimos':('402','500@499',1.2625),'titan':('606','500@699',15.945448),'triton':('801','500@899',5.8792)}
def fetch(cmd, center, jds, table='2'):
    q={'format':'json','COMMAND':f"'{cmd}'",'EPHEM_TYPE':'VECTORS','CENTER':f"'{center}'",'REF_PLANE':'ECLIPTIC','REF_SYSTEM':'ICRF','OUT_UNITS':'AU-D','VEC_TABLE':table,'TIME_TYPE':'UT','CSV_FORMAT':'YES','TLIST':"'"+' '.join(f'{j:.4f}' for j in jds)+"'"}
    res=json.load(urllib.request.urlopen('https://ssd.jpl.nasa.gov/api/horizons.api?'+urllib.parse.urlencode(q),timeout=60))['result']
    rows=[]
    for line in res.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
        p=[s.strip() for s in line.split(',')]
        rows.append([float(x) for x in p[2:8 if table=='2' else 5]])
    return rows
def cross(a,b): return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def dot(a,b): return sum(x*y for x,y in zip(a,b))
def unit(a): l=math.sqrt(dot(a,a)); return [x/l for x in a]
out={}
for name,(cmd,center,P0) in moons.items():
    rows=fetch(cmd,center,[EPOCH+o for o in offsets])
    r0=rows[0][:3]; v0=rows[0][3:6]
    h=unit(cross(r0,v0)); p0=unit(r0); q0=cross(h,p0)
    # Winkel in der Bahnebene, abgewickelt über die wachsenden Abstände
    n=2*math.pi/P0; prev_t=0; prev_angle=0
    for o,row in zip(offsets[1:],rows[1:]):
        ang=math.atan2(dot(row[:3],q0),dot(row[:3],p0))
        predicted=n*o
        k=round((predicted-ang)/(2*math.pi))
        full=ang+2*math.pi*k
        n=full/o
    P=2*math.pi/n
    out[name]={'p0':p0,'h':h,'periodDays':P}
    print(name,'P fitted',round(P,7),'table',P0)
    time.sleep(0.5)
json.dump({'epochJd':EPOCH,'moons':out},open(sys.argv[1],'w'),indent=1)
