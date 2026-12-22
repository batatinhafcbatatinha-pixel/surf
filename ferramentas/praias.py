"""Gera dados/praias.json e dados/relevo_<praia>.png para as praias novas.
Entrada (pasta passada como argumento): osm_<praia>.json (OpenStreetMap, Overpass) e dem_<praia>.npz
(relevo Terrarium/AWS z14: SRTM em terra). Uso: python -I ferramentas/praias.py <pasta>
Eixos do jogo: -z e o mar, +z a terra, y para cima; a origem fica na beira da praia."""
import json, math, sys, pathlib
import numpy as np
from PIL import Image

SAI = pathlib.Path(__file__).resolve().parent.parent / 'dados'
BRUTO = pathlib.Path(sys.argv[1])
# centro aproximado de cada praia, conferido no contorno do OpenStreetMap
CENTRO = {'garopaba': (-28.0211, -48.6213), 'ferrugem': (-28.0782, -48.6286), 'rosa': (-28.1299, -48.6422),
          'joaquina': (-27.6337, -48.4518), 'capao': (-29.7650, -50.0110), 'camboriu': (-26.9905, -48.6274)}
MEIA = {'garopaba': 900, 'ferrugem': 900, 'rosa': 1300, 'joaquina': 1300, 'capao': 1500, 'camboriu': 1500}  # meia praia usada no ajuste da curva
M = 111320

def local(la0, lo0):
    k = M * math.cos(math.radians(la0))
    return lambda la, lo: ((lo - lo0) * k, (la - la0) * M)

saida = {}
for n, (la0, lo0) in CENTRO.items():
    P = local(la0, lo0)
    el = json.load(open(BRUTO / f'osm_{n}.json', encoding='utf8'))['elements']
    costa, tang = [], []
    for e in el:  # contorno do mar, com um ponto a cada 10 m; no OpenStreetMap a terra fica a esquerda do sentido da linha
        if e.get('tags', {}).get('natural') != 'coastline': continue
        q = np.array([P(g['lat'], g['lon']) for g in e['geometry']])
        for p0, p1 in zip(q[:-1], q[1:]):
            k = max(1, int(np.hypot(*(p1 - p0)) / 10)); costa += [p0 + (p1 - p0) * i / k for i in range(k)]; tang += [(p1 - p0) / max(1e-9, np.hypot(*(p1 - p0)))] * k
    costa, tang = np.array(costa), np.array(tang)
    # ponto da costa mais perto do centro, e direcao da costa ali
    c0 = costa[np.argmin(np.hypot(*costa.T))]; perto = costa[np.hypot(*(costa - c0).T) < 500] - c0
    w, v = np.linalg.eigh(perto.T @ perto); t = v[:, 1]; nrm = np.array([t[1], -t[0]])
    if nrm[0] < 0: nrm = -nrm                      # todas estas praias olham para o leste
    xd = np.array([nrm[1], -nrm[0]])               # +x do jogo (com o mar a leste, aponta para o sul)
    J = lambda e, no: (np.c_[e, no] - c0) @ np.c_[xd, -nrm]  # leste/norte -> x, z do jogo
    cz = J(*costa.T)
    # segue a beira a partir do centro, de 50 em 50 m, sem pular para outro trecho de costa (rio, outra praia)
    trilha = [(0.0, 0.0)]
    for lado in (1, -1):
        zp = 0.0
        for xb in np.arange(50, MEIA[n] + 1, 50) * lado:
            q = cz[np.abs(cz[:, 0] - xb) < 30]
            if not len(q): break
            k = np.argmin(np.abs(q[:, 1] - zp))
            if abs(q[k, 1] - zp) > 90: break
            zp = float(q[k, 1]); trilha.append((xb, zp))
    tr = np.array(trilha)
    # z = a1 q + a2 q^2 + a3 q^3 + a4 q^4 (q = x em km, preso entre o fim da praia de cada lado); sem termo constante
    X = tr[:, 0] / 1000; A = np.c_[X, X ** 2, X ** 3, X ** 4]; coef = np.linalg.lstsq(A, tr[:, 1], rcond=None)[0]
    erro = float(np.abs(A @ coef - tr[:, 1]).max())
    face = math.degrees(math.atan2(nrm[0], nrm[1])) % 360
    la, lo = la0 + c0[1] / M, lo0 + c0[0] / (M * math.cos(math.radians(la0)))
    # relevo: grade do jogo de 20 m, x -3000..3000, z -2500..2500; so morros (acima de 8 m) entram
    f = np.load(BRUTO / f'dem_{n}.npz'); D = np.where(f['d'] < -200, 0, f['d']); x0, y0, Z = int(f['x0']), int(f['y0']), int(f['z']); N = 2 ** Z
    gx = np.arange(-3000, 3001, 20.); gz = np.arange(-2500, 2501, 20.); GX, GZ = np.meshgrid(gx, gz)
    e = c0[0] + GX * xd[0] - GZ * nrm[0]; no = c0[1] + GX * xd[1] - GZ * nrm[1]
    lon = lo0 + e / (M * math.cos(math.radians(la0))); lat = la0 + no / M
    px = ((lon + 180) / 360 * N - x0) * 256 - .5; py = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * N - y0) * 256 - .5
    i0 = np.clip(np.floor(py).astype(int), 0, D.shape[0] - 2); j0 = np.clip(np.floor(px).astype(int), 0, D.shape[1] - 2); a = np.clip(py - i0, 0, 1); b = np.clip(px - j0, 0, 1)
    G = D[i0, j0] * (1 - a) * (1 - b) + D[i0 + 1, j0] * a * (1 - b) + D[i0, j0 + 1] * (1 - a) * b + D[i0 + 1, j0 + 1] * a * b
    G = np.where(G > 8, G, 0)
    # o relevo de satelite borra a costa: perto do contorno (ate 500 m), o que fica do lado do mar vira mar
    k_ = np.nonzero(G.ravel() > 0)[0]; pe, pn = e.ravel()[k_], no.ravel()[k_]; mar = np.zeros(len(k_), bool)
    for i in range(0, len(k_), 2000):
        d2 = (pe[i:i + 2000, None] - costa[None, :, 0]) ** 2 + (pn[i:i + 2000, None] - costa[None, :, 1]) ** 2; j = d2.argmin(1)
        dx, dy = pe[i:i + 2000] - costa[j, 0], pn[i:i + 2000] - costa[j, 1]; lado = tang[j, 0] * dy - tang[j, 1] * dx
        mar[i:i + 2000] = (lado < 0) & (d2[np.arange(len(j)), j] < 500 ** 2)
    G.ravel()[k_[mar]] = 0; print(n, 'relevo cortado no mar:', int(mar.sum()), 'de', len(k_), 'pontos')
    Image.fromarray(np.clip(np.round(G / 2), 0, 255).astype('uint8')).save(SAI / f'relevo_{n}.png', optimize=True)
    # protecao contra as ondas: de 400 m mar adentro, raios a cada 5 graus; bloqueia morro acima de 8 m ou ilha
    o = c0 + nrm * 400; aberto = []
    Dh, Dw = D.shape
    def alto(ee, nn):
        lo_ = lo0 + ee / (M * math.cos(math.radians(la0))); la_ = la0 + nn / M
        jj = ((lo_ + 180) / 360 * N - x0) * 256; ii = ((1 - np.arcsinh(np.tan(np.radians(la_))) / math.pi) / 2 * N - y0) * 256
        dentro = (ii >= 0) & (ii < Dh) & (jj >= 0) & (jj < Dw)
        return np.where(dentro, D[np.clip(ii.astype(int), 0, Dh - 1), np.clip(jj.astype(int), 0, Dw - 1)], 0)
    for az in range(0, 360, 5):
        u = np.array([math.sin(math.radians(az)), math.cos(math.radians(az))]); d = np.arange(60, 40000, 60.)
        cos_ = float(u @ nrm)
        aberto.append(0 if cos_ <= 0 or (alto(o[0] + u[0] * d, o[1] + u[1] * d) > 8).any() else 1)
    # predios com altura (Balneario Camboriu) e guaritas, no sistema do jogo
    predios, guaritas = [], []
    for e_ in el:
        tg = e_.get('tags', {})
        if e_['type'] == 'node' and tg.get('emergency') == 'lifeguard':
            x, z = J(*np.array([P(e_['lat'], e_['lon'])]).T)[0]
            if abs(x) < 3000 and -60 < z < 200: guaritas.append(round(float(x)))
        if 'building' in tg and e_.get('geometry'):
            try: h = float(tg.get('height', '').replace('m', '') or float(tg['building:levels']) * 3.1)
            except (KeyError, ValueError): continue
            q = J(*np.array([P(g['lat'], g['lon']) for g in e_['geometry']]).T)
            mn, mx = q.min(0), q.max(0)
            if h < 9 or abs(q[:, 0].mean()) > 3000 or not (0 < q[:, 1].mean() < 2500): continue
            # retangulo minimo pelo maior lado do contorno
            d_ = np.diff(q, axis=0); k = np.argmax(np.hypot(*d_.T)); g = math.atan2(d_[k, 1], d_[k, 0])
            R = np.array([[math.cos(g), math.sin(g)], [-math.sin(g), math.cos(g)]]); r_ = (q - q.mean(0)) @ R.T
            lx, lz = r_.max(0) - r_.min(0); cx, czz = q.mean(0)
            predios.append([round(float(cx), 1), round(float(czz), 1), round(float(lx), 1), round(float(lz), 1), round(h, 1), round(-g, 3)])
    saida[n] = dict(lat=round(la, 5), lon=round(lo, 5), mar_para=round(face), curva=[*(round(float(c), 2) for c in coef), round(float(X.min()), 2), round(float(X.max()), 2)], erro_curva_m=round(erro), quadro=[round(float(v), 3) for v in (*c0, *nrm)], trilha=[[int(x), int(z)] for x, z in tr[np.argsort(tr[:, 0])][::4]],
                    aberto_graus=[az for az, ab in zip(range(0, 360, 5), aberto) if ab], guaritas=sorted(guaritas), predios=predios)
    print(n, 'centro', saida[n]['lat'], saida[n]['lon'], 'olha para', saida[n]['mar_para'], 'curva', saida[n]['curva'], 'erro', saida[n]['erro_curva_m'], 'm', 'mar aberto de', saida[n]['aberto_graus'][:1], 'a', saida[n]['aberto_graus'][-1:], f'({len(saida[n]["aberto_graus"]) * 5} graus)', 'morro max', int(G.max()), 'm', 'predios', len(predios), 'guaritas', len(guaritas))
json.dump(saida, open(SAI / 'praias.json', 'w', encoding='utf8'), separators=(',', ':'))
