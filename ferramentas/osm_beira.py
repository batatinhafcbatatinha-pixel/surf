"""Prédios da beira-mar, pontos de venda na areia e cobertura dos morros, do OpenStreetMap, no sistema do jogo.
Uso: python -I processa.py <pasta com osm_*.json> <pasta dados do jogo> <src/lugares.js>"""
import json, math, sys, re, pathlib
import numpy as np
from PIL import Image, ImageDraw
BR, DAD, LUG = map(pathlib.Path, sys.argv[1:4])
P = json.load(open(DAD / 'praias.json', encoding='utf8'))
AREIA = {k: float(v) for k, v in re.findall(r"(\w+): \{[^}]*?areia: ([\d.]+)", LUG.read_text(encoding='utf8'))}
M = 111320
CORES = {'white': (.88, .87, .84), 'grey': (.6, .6, .58), 'gray': (.6, .6, .58), 'beige': (.80, .72, .58), 'yellow': (.86, .78, .50), 'orange': (.84, .52, .30),
         'red': (.62, .22, .16), 'brown': (.48, .32, .22), 'blue': (.45, .58, .72), 'lightblue': (.62, .74, .82), 'green': (.42, .58, .44), 'pink': (.84, .62, .62), 'black': (.15, .15, .16), 'cream': (.86, .82, .70)}
def cor(v):
    if not v: return None
    v = v.strip().lower()
    if re.fullmatch(r'#?[0-9a-f]{6}', v): v = v.lstrip('#'); return tuple(round(int(v[i:i + 2], 16) / 255 * .92, 3) for i in (0, 2, 4))
    return CORES.get(v.replace(' ', '').replace('_', ''))
MATERIAL = {'glass': (.30, .44, .50), 'brick': (.62, .36, .26), 'wood': (.55, .42, .30), 'concrete': (.66, .65, .62)}
COB = {'wood': 1, 'forest': 1, 'grassland': 2, 'meadow': 2, 'grass': 2, 'heath': 3, 'scrub': 3, 'farmland': 2, 'bare_rock': 4, 'cliff': 4, 'sand': 5, 'beach': 5, 'wetland': 6}
for f in sorted(BR.glob('osm_*.json')):
    n = f.stem[4:]; d = P[n]; la0, lo0 = d['lat'], d['lon']; k = M * math.cos(math.radians(la0))
    nrm = np.array(d['quadro'][2:4]); xd = np.array([nrm[1], -nrm[0]])
    J = lambda pts: (np.array([((lo - lo0) * k, (la - la0) * M) for la, lo in pts])) @ np.c_[xd, -nrm]
    c = d['curva']; curva = lambda x: (lambda q: 5 * math.sin(x / 140) + 2 * math.sin(x / 53 + 1) + q * (c[0] + q * (c[1] + q * (c[2] + q * c[3]))))(min(max(x / 1000, c[4]), c[5]))
    ini, fim = c[4] * 1000 + 20, c[5] * 1000 - 20; areia = AREIA[n]  # fora do trecho da praia a costa real faz curva e o predio cairia no mar do jogo
    el = json.load(open(f, encoding='utf8'))['elements']
    frente, venda, est = [], [], 0
    img = Image.new('L', (301, 251), 0); g = ImageDraw.Draw(img); px = lambda q: [((x + 3000) / 20, (z + 2500) / 20) for x, z in q]
    for e in sorted(el, key=lambda e: 0 if e.get('tags', {}).get('landuse') else 1):  # landuse por baixo, natural por cima
        t = e.get('tags', {})
        geo = e.get('geometry') or ([{'lat': e['lat'], 'lon': e['lon']}] if 'lat' in e else None)
        if e['type'] == 'relation':
            cl = COB.get(t.get('natural') or t.get('landuse'))
            if cl: [g.polygon(px(J([(p['lat'], p['lon']) for p in m['geometry']])), fill=cl * 30) for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry') and len(m['geometry']) > 2]
            continue
        if not geo: continue
        q = J([(p['lat'], p['lon']) for p in geo]); cx, cz = q.mean(0); l = cz - curva(cx)
        cl = COB.get(t.get('natural') or t.get('landuse'))
        if cl and 'building' not in t:
            if t.get('natural') == 'cliff': g.line(px(q), fill=cl * 30, width=2)
            elif len(q) > 2: g.polygon(px(q), fill=cl * 30)
            continue
        vende = t.get('shop') == 'kiosk' or t.get('amenity') in ('bar', 'restaurant', 'cafe', 'fast_food', 'ice_cream', 'kiosk')
        if vende and ini < cx < fim and cz > -20 and -5 < l < areia + 12:
            venda.append(dict(x=round(float(cx)), l=round(float(l)), nome=t.get('name', ''), tipo=t.get('shop') or t.get('amenity'))); continue
        if 'building' not in t or len(q) < 3: continue
        if not (ini < cx < fim and areia - 15 < l < areia + 450 and cz > 0): continue
        dq = np.diff(q, axis=0); kk = np.argmax(np.hypot(*dq.T)); a = math.atan2(dq[kk, 1], dq[kk, 0])
        R = np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]]); r_ = (q - q.mean(0)) @ R.T; lx, lz = r_.max(0) - r_.min(0)
        if lx * lz < 25: continue
        try: h = float(t['height'].replace('m', '').strip()); assert h >= 3
        except (KeyError, ValueError, AssertionError):
            try: h = float(t['building:levels']) * 3.1 + float(t.get('roof:levels', 0) or 0) * 2.6; assert h >= 3
            except (KeyError, ValueError, AssertionError):
                est += 1; tp = t['building']
                lv = max(10, min(32, lx * lz / 40)) if n == 'camboriu' and tp not in ('house', 'detached', 'garage', 'garages', 'roof') and lx * lz > 250 else max(4, min(15, lx * lz / 40)) if n in ('capao', 'praiagrande') and tp not in ('house', 'detached', 'garage', 'garages', 'roof') and lx * lz > 250 else 2 if tp in ('house', 'detached', 'residential', 'semidetached_house', 'terrace', 'retail', 'commercial', 'garage', 'garages') else 6 if tp in ('apartments', 'hotel') else (5 if lx * lz > 350 else 2)
                h = lv * 3.1
        telha = t.get('roof:shape') in ('gabled', 'hipped', 'pyramidal', 'half-hipped', 'gambrel') or (t.get('roof:material') == 'roof_tiles')
        fc = cor(t.get('building:colour')) or MATERIAL.get(t.get('building:material')); rc = cor(t.get('roof:colour'))
        frente.append([round(float(l), 1), round(float(cx), 1), round(float(cz), 1), round(float(lx), 1), round(float(lz), 1), round(h, 1), round(-a, 3), 1 if telha else 0, list(fc) if fc else 0, list(rc) if rc else 0])
    # primeira fileira: em cada trecho de 50 m da praia, os predios ate 45 m atras do mais perto do mar
    perto = {}
    for b in frente: k_ = int((b[1] - ini) // 50); perto[k_] = min(perto.get(k_, 1e9), b[0])
    frente = [b[1:] for b in frente if b[0] < perto[int((b[1] - ini) // 50)] + 45]; est = sum(1 for b in frente if b[4] in ())
    img.save(DAD / f'cobertura_{n}.png', optimize=True)
    d['frente'] = frente; d['venda'] = venda
    a_ = np.array(img); print(n, 'predios da beira:', len(frente), f'(altura estimada em {est})', 'venda na areia:', len(venda), 'cobertura %:', {v // 30: round(float((a_ == v).mean() * 100), 1) for v in np.unique(a_) if v})
json.dump(P, open(DAD / 'praias.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
