import json, math, sys, time, urllib.request as u, urllib.parse as q
D = json.load(open(sys.argv[1], encoding='utf8')); out = sys.argv[2]
R = {'camboriu': 4200, 'praiagrande': 2600}
for n in ['praiagrande', 'capao', 'garopaba', 'ferrugem', 'rosa', 'ingleses', 'joaquina', 'camboriu']:
    la, lo = D[n]['lat'], D[n]['lon']; r = R.get(n, 2800); dy = r / 111320; dx = dy / math.cos(math.radians(la))
    b = f'{la-dy:.5f},{lo-dx:.5f},{la+dy:.5f},{lo+dx:.5f}'
    s = f'''[out:json][timeout:120];(
way["building"]({b});
nwr["shop"="kiosk"]({b}); nwr["amenity"~"^(bar|restaurant|cafe|fast_food|ice_cream|kiosk)$"]({b});
way["natural"~"^(wood|scrub|grassland|heath|bare_rock|sand|beach|cliff|wetland)$"]({b}); relation["natural"~"^(wood|scrub|grassland|heath|bare_rock|sand|wetland)$"]({b});
way["landuse"~"^(forest|grass|meadow|farmland)$"]({b}); relation["landuse"~"^(forest|grass|meadow)$"]({b});
);out geom tags;'''
    for h in ('https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'):
        try:
            d = u.urlopen(u.Request(h, data=q.urlencode({'data': s}).encode(), headers={'User-Agent': 'surf-dados/1.0'}), timeout=150).read(); el = json.loads(d)['elements']
            open(f'{out}/osm_{n}.json', 'wb').write(d); print(n, len(el), 'elementos', len(d) // 1024, 'KB', flush=True); break
        except Exception as e: print(n, h.split('/')[2], 'falhou', str(e)[:90], flush=True); time.sleep(8)
    time.sleep(5)
