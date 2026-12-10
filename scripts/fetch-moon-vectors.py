"""Holt die Referenzvektoren der Monde aus JPL Horizons.

Ergebnis: src/sim/fixtures/horizons-moons.json, gebraucht von ephemeris.test.ts.
Aufruf: python3 scripts/fetch-moon-vectors.py src/sim/fixtures/horizons-moons.json
"""
import json, urllib.parse, urllib.request, re, sys, time
targets = {'moon':('301','500@399'),'phobos':('401','500@499'),'deimos':('402','500@499'),
  'io':('501','500@599'),'europa':('502','500@599'),'ganymede':('503','500@599'),'callisto':('504','500@599'),
  'titan':('606','500@699'),'triton':('801','500@899')}
jds = [2433282.5, 2451545.0, 2461384.5, 2469501.5]  # 1950-01-01, J2000, 2026-12-10, 2050-03-01
out = {'source':'NASA/JPL Horizons API, Vektoren relativ zum Planeten (CENTER 500@x99), Ekliptik J2000, AU, TIME_TYPE=UT','retrieved':'2026-12-10','vectors':{}}
for name,(cmd,center) in targets.items():
    q = {'format':'json','COMMAND':f"'{cmd}'",'EPHEM_TYPE':'VECTORS','CENTER':f"'{center}'",'REF_PLANE':'ECLIPTIC','REF_SYSTEM':'ICRF','OUT_UNITS':'AU-D','VEC_TABLE':'1','TIME_TYPE':'UT','CSV_FORMAT':'YES','TLIST':"'"+' '.join(str(j) for j in jds)+"'"}
    url='https://ssd.jpl.nasa.gov/api/horizons.api?'+urllib.parse.urlencode(q)
    res=json.load(urllib.request.urlopen(url,timeout=60))['result']
    block=res.split('$$SOE')[1].split('$$EOE')[0]
    rows=[]
    for line in block.strip().splitlines():
        p=[s.strip() for s in line.split(',')]
        rows.append({'jd':float(p[0]),'x':float(p[2]),'y':float(p[3]),'z':float(p[4])})
    out['vectors'][name]=rows
    print(name,len(rows),rows[1])
    time.sleep(0.5)
json.dump(out,open(sys.argv[1],'w'),indent=1)
