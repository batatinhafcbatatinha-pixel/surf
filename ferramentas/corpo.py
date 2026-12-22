# Converte o corpo do MakeHuman (CC0) para o formato do jogo: dados/corpo.bin + dados/corpo.json
# uso: python -I ferramentas/corpo.py <pasta com base.obj, default.mhskel, default_weights.mhw e os .target>
import sys, os, json, heapq
import numpy as np
E, SAI = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados')
V, quads, cab, g = [], [], [], ''
for l in open(os.path.join(E, 'base.obj')):
    if l.startswith('v '): V.append([float(a) for a in l.split()[1:4]])
    elif l.startswith('g '): g = l.split()[1]
    elif l.startswith('f ') and g in ('body', 'helper-l-eye', 'helper-r-eye'): quads.append(([int(q.split('/')[0]) - 1 for q in l.split()[1:]], g))
    elif l.startswith('f ') and g == 'helper-hair': cab.append([int(q.split('/')[0]) - 1 for q in l.split()[1:]])
V = np.array(V)
import functools
@functools.lru_cache(None)
def alvo(n):
    d = np.zeros_like(V); t = np.array([l.split() for l in open(os.path.join(E, n + '.target')) if l[:1].isdigit()], float); d[t[:, 0].astype(int)] += t[:, 1:]
    return d
um, uf, uc = 'universal-male-young-', 'universal-female-young-', 'universal-male-child-'
def soma(**p): # aqui '_' faz papel de '-' nos nomes dos arquivos
    F = V.copy()
    for n, k in p.items(): F += k * alvo(n.replace('_', '-'))
    return F
formas = {'homem': (V + alvo('caucasian-male-young') + .60 * alvo(um + 'maxmuscle-averageweight'), 1.77)} # quem surfa
# gente da praia: nome: (forma, altura, traco 0 claro 1 misturado 2 negro, folga dos bracos)
HJ, MJ, HV, MV, C = 'universal_male_young_', 'universal_female_young_', 'universal_male_old_', 'universal_female_old_', 'universal_male_child_'
peito = 'female_young_averagemuscle_averageweight_maxcup_averagefirmness'
povo = {
  'h_medio':   (soma(**{'caucasian_male_young': .6, 'african_male_young': .4, HJ + 'minmuscle_averageweight': .3}), 1.74, 1, 0),
  'h_forte':   (soma(**{'african_male_young': .8, 'caucasian_male_young': .2, HJ + 'maxmuscle_averageweight': .75}), 1.80, 2, .02),
  'h_magro':   (soma(**{'african_male_young': .4, 'asian_male_young': .2, 'caucasian_male_young': .4, HJ + 'averagemuscle_minweight': .7}), 1.72, 1, 0),
  'h_barriga': (soma(**{'caucasian_male_young': .45, 'caucasian_male_old': .55, HJ + 'minmuscle_maxweight': .22, HV + 'minmuscle_maxweight': .33, 'stomach_pregnant_incr': 1., 'stomach_tone_decr': .6}), 1.73, 0, .07),
  'h_gordo':   (soma(**{'african_male_young': .5, 'caucasian_male_young': .5, HJ + 'minmuscle_maxweight': .95, 'stomach_pregnant_incr': .7}), 1.76, 1, .11),
  'h_idoso':   (soma(**{'caucasian_male_old': .8, 'african_male_old': .2, HV + 'minmuscle_averageweight': .8, 'stomach_pregnant_incr': .5}), 1.68, 0, .02),
  'm_media':   (soma(**{'caucasian_female_young': .65, 'african_female_young': .35, MJ + 'minmuscle_averageweight': .3}), 1.63, 1, 0),
  'm_curvas':  (soma(**{'african_female_young': .6, 'caucasian_female_young': .4, MJ + 'averagemuscle_maxweight': .30, 'buttocks_volume_incr': .8, 'hip_scale_horiz_incr': .55, 'hip_waist_up': .3}), 1.65, 2, .03),
  'm_magra':   (soma(**{'caucasian_female_young': .75, 'asian_female_young': .25, MJ + 'averagemuscle_minweight': .65}), 1.66, 0, 0),
  'm_gorda':   (soma(**{'caucasian_female_young': .5, 'african_female_young': .5, MJ + 'minmuscle_maxweight': .95, 'buttocks_volume_incr': .5, 'stomach_pregnant_incr': .35}), 1.61, 1, .10),
  'm_cheia':   (soma(**{'caucasian_female_young': .8, 'african_female_young': .2, MJ + 'minmuscle_maxweight': .50, peito: .35, 'stomach_tone_decr': .8, 'hip_scale_horiz_incr': .3}), 1.62, 0, .05),
  'm_idosa':   (soma(**{'caucasian_female_old': .7, 'african_female_old': .3, MV + 'minmuscle_averageweight': .4, MV + 'minmuscle_maxweight': .6, 'stomach_pregnant_incr': .4}), 1.56, 1, .06),
  'c_claro':   (soma(**{'caucasian_male_child': 1.}), 1.22, 0, 0),
  'c_negro':   (soma(**{'african_male_child': 1.}), 1.24, 2, 0),
  'c_cheio':   (soma(**{'caucasian_male_child': .5, 'african_male_child': .3, 'asian_male_child': .2, C + 'averagemuscle_maxweight': .7}), 1.22, 1, .04)}
usa = np.array(sorted({i for q, _ in quads for i in q})); novo = -np.ones(len(V), int); novo[usa] = range(len(usa))
tri = np.array([t for q, _ in quads for t in ([q[0], q[1], q[2]], [q[0], q[2], q[3]])]); tri = novo[tri]
ehOlho = usa >= 14598; N = len(usa)

# ---- ossos: 163 viram 23. Direita do corpo e -x
sk = json.load(open(os.path.join(E, 'default.mhskel'))); pai = {k: b['parent'] for k, b in sk['bones'].items()}
MAPA = {'root': 0, 'pelvis': 0, 'spine05': 0, 'spine04': 1, 'spine03': 1, 'spine02': 2, 'spine01': 2, 'neck01': 3, 'neck02': 3, 'neck03': 3, 'head': 4,
        'upperleg01': 5, 'lowerleg01': 7, 'foot': 9, 'upperarm01': 11, 'lowerarm01': 13, 'lowerarm02': 15, 'wrist': 17, 'clavicle': 19, 'finger2-1': 21, 'finger3-1': 21, 'finger4-1': 21, 'finger5-1': 21}
def osso(b):
    while True:
        n, l = (b[:-2], b[-1]) if b[-2:] in ('.L', '.R') else (b, '')
        if n in MAPA: return MAPA[n] + (l == 'L' and MAPA[n] >= 5)
        b = pai[b]
W = np.zeros((len(V), 23))
for b, ps in json.load(open(os.path.join(E, 'default_weights.mhw')))['weights'].items():
    for i, w in ps: W[i, osso(b)] += w
W[14598:14742] = 0; W[14598:14742, 4] = 1
def quatro(W):
    o = np.argsort(-W, 1)[:, :4]; p = np.take_along_axis(W, o, 1); p /= np.maximum(p.sum(1, keepdims=True), 1e-9)
    p8 = np.round(p * 255).astype(int); p8[:, 0] += 255 - p8.sum(1); return o, p8
usaC = np.array(sorted({i for q in cab for i in q})); nc = -np.ones(len(V), int); nc[usaC] = range(len(usaC)); triC = np.array([t for q in cab for t in ([q[0], q[1], q[2]], [q[0], q[2], q[3]])[:len(q) - 2]]); triC = nc[triC]
ordemC, p8C = quatro(W[usaC]); W = W[usa]; ordem, p8 = quatro(W)

JU = {'ventre': 'spine04', 'peito': 'spine02', 'pescoco': 'neck01', 'cabeca': 'head', 'topo': ('head', 'tail'), **{n + l: (b + '.' + l, p) for l in 'RL' for n, b, p in
      [('clavicula', 'clavicle', 'head'), ('ombro', 'upperarm01', 'head'), ('cotovelo', 'lowerarm01', 'head'), ('meio', 'lowerarm02', 'head'), ('pulso', 'wrist', 'head'), ('dedo', 'finger3-1', 'head'), ('ponta', 'finger3-3', 'tail'), ('indicador', 'finger2-1', 'head'), ('minimo', 'finger5-1', 'head'),
       ('coxa', 'upperleg01', 'head'), ('joelho', 'lowerleg01', 'head'), ('tornozelo', 'foot', 'head'), ('pe', 'foot', 'tail'), ('olho', 'eye', 'head')]}}
def normais(P, t=tri):
    f = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); n = np.zeros_like(P)
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
Ps, Ns, info = [], [], {}
def escala(nome, F, alt):
    c = F[:13380]; k = alt / (c[:, 1].max() - c[:, 1].min()); F = (F - [0, c[:, 1].min(), 0]) * k
    def junta(j):
        b, p = j if isinstance(j, tuple) else (j, 'head'); return F[sk['joints'][sk['bones'][b][p]]].mean(0)
    J = {a: junta(j) for a, j in JU.items()}
    for l in 'RL': e = F[14598 if l == 'L' else 14670:14670 if l == 'L' else 14742]; J['olho' + l] = (e.max(0) + e.min(0)) / 2; J['raio'] = [(e[:, 1].max() - e[:, 1].min()) / 2]
    b = F[:13380]; b = b[(b[:, 0] > .03) & (b[:, 0] < .16) & (b[:, 1] > J['ventre'][1] + .10) & (b[:, 1] < J['ombroR'][1] - .04)]; J['seio'] = b[b[:, 2].argmax()] # ponto mais a frente do peito
    info[nome] = {a: [round(float(v), 4) for v in j] for a, j in J.items()}; return F
F = escala('homem', *formas['homem']); Ps.append(F[usa]); Ns.append(normais(F[usa]))

# ---- pintura por ponto: reentrancia, cabelo, quanto anda no braco e na perna
P, n = Ps[0], Ns[0]; ar = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); ar = np.vstack([ar, ar[:, ::-1]])
def media(x):
    s = np.zeros((N,) + x.shape[1:]); q = np.zeros(N); np.add.at(s, ar[:, 0], x[ar[:, 1]]); np.add.at(q, ar[:, 0], 1); return s / np.maximum(q, 1).reshape((-1,) + (1,) * (x.ndim - 1))
liso = P
for _ in range(6): liso = media(liso)
cav = ((liso - P) * n).sum(1)
for _ in range(1): cav = .5 * cav + .5 * media(cav)
cav = np.clip(1 - np.maximum(cav, 0) / .0045, .25, 1); cav[ehOlho] = 1
J = {a: np.array(j) for a, j in info['homem'].items()}
def anda(pts, X):
    m = np.full(N, 1e9); r = np.zeros(N)
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; h = ((X - a) @ (b - a)) / ((b - a) @ (b - a)); hc = np.clip(h, 0, 1); d = np.linalg.norm(X - a - hc[:, None] * (b - a), axis=1); u = d < m; m[u] = d[u]; r[u] = i + hc[u]
    return r
brac, pern = np.zeros(N), np.zeros(N)
for s, l in ((-1, 'R'), (1, 'L')):
    wb = W[:, [11 + (l == 'L') + 2 * i for i in (0, 1, 2, 3, 5)]].sum(1); wp = W[:, [5 + (l == 'L') + 2 * i for i in range(3)]].sum(1)
    brac = np.where(wb > .02, anda([J['ombro' + l], J['cotovelo' + l], J['pulso' + l], J['ponta' + l]], P) * np.clip(wb * 1.6, 0, 1), brac); pern = np.where(wp > .02, anda([J['coxa' + l], J['joelho' + l], J['tornozelo' + l], J['pe' + l]], P) * np.clip(wp * 1.6, 0, 1), pern)
pint = np.stack([cav, np.clip(brac / 3, 0, 1), np.clip(pern / 3, 0, 1), ehOlho * 1.], 1)

# ---- versoes leves: junta uma ponta da aresta na outra, entao os pontos continuam os mesmos
def reduz(t, metas):
    P = Ps[0]; t = [list(map(int, q)) for q in t]; vivo = [True] * len(t); de = [set() for _ in range(N)]
    for i, q in enumerate(t):
        for v in q: de[v].add(i)
    Q = np.zeros((N, 4, 4)); peso = np.where(P[:, 1] > 1.52, 1.7, 1.) * np.where(brac > 2., 2., 1.)
    for q in t:
        a, b, c = P[q]; m = np.cross(b - a, c - a); ar_ = np.linalg.norm(m)
        if ar_ < 1e-14: continue
        m = m / ar_; pl = np.append(m, -m @ a); k = np.outer(pl, pl) * ar_
        for v in q: Q[v] += k * peso[v]
    versao = [0] * N; H = []
    def poe(a, b):
        for u, v in ((a, b), (b, a)):
            h = np.append(P[v], 1); H.append((float(h @ (Q[u] + Q[v]) @ h) + 1e-9 * float(((P[u] - P[v]) ** 2).sum()), u, v, versao[u], versao[v]))
    for e in {tuple(sorted(e)) for q in t for e in ((q[0], q[1]), (q[1], q[2]), (q[2], q[0]))}: poe(*e)
    heapq.heapify(H); n, sai = len(t), []
    for meta in metas:
        while n > meta and H:
            _, u, v, a, b = heapq.heappop(H)
            if a != versao[u] or b != versao[v]: continue
            comum = de[u] & de[v]
            if not comum: continue
            ruim = len(comum) > 2 or len(({w for i in de[u] for w in t[i]} & {w for i in de[v] for w in t[i]}) - {u, v}) > 2
            if not ruim:
                for i in de[u] - comum: # nao deixa a face virar do avesso
                    q = t[i]; A = P[q]; B = P[[v if w == u else w for w in q]]; m0, m1 = np.cross(A[1] - A[0], A[2] - A[0]), np.cross(B[1] - B[0], B[2] - B[0])
                    if m0 @ m1 < .2 * np.linalg.norm(m0) * np.linalg.norm(m1): ruim = True; break
            if ruim: continue
            for i in comum:
                vivo[i] = False; n -= 1
                for w in t[i]: de[w].discard(i)
            for i in list(de[u]): t[i] = [v if w == u else w for w in t[i]]; de[v].add(i)
            de[u].clear(); versao[u] += 1; versao[v] += 1; Q[v] += Q[u]; viz = {w for i in de[v] for w in t[i]} - {v}; m = len(H); poe_ = []
            for w in viz:
                for x, y in ((v, w), (w, v)):
                    h = np.append(P[y], 1); heapq.heappush(H, (float(h @ (Q[x] + Q[y]) @ h) + 1e-9 * float(((P[x] - P[y]) ** 2).sum()), x, y, versao[x], versao[y]))
        sai.append(np.array([q for q, z in zip(t, vivo) if z]))
    return sai
corpo = tri[~ehOlho[tri[:, 0]]]; olhos = tri[ehOlho[tri[:, 0]]]
# o ceu da boca nunca aparece
guarda = os.path.join(E, 'niveis.npz') # reduzir leva minutos: fica guardado
if os.path.exists(guarda): a = np.load(guarda); niveis = [a[f'i{i}'] for i in range(4)]
else: niveis = [np.vstack([corpo, olhos])] + [np.vstack([r, olhos]) if i == 0 else r for i, r in enumerate(reduz(corpo, [7000, 1800, 520]))]; np.savez(guarda, **{f'i{i}': r for i, r in enumerate(niveis)})
niveis.append(reduz(niveis[3], [150])[0])
usaG = np.unique(niveis[1]); ng = -np.ones(N, int); ng[usaG] = range(len(usaG)); NG = len(usaG)
bl, ind, o = [], {}, 0
def poe(nome, a, tipo):
    global o
    b = a.astype(tipo).tobytes(); b += b'\0' * (-len(b) % 4); ind[nome] = [o, a.size]; bl.append(b); o += len(b)
poe('p_homem', np.round(Ps[0] / 2 * 32767), '<i2'); n_ = Ns[0]; poe('n_homem', np.round(np.hstack([n_, n_[:, :1] * 0]) * 127), 'i1')
poe('osso', ordem, 'u1'); poe('peso', p8, 'u1'); poe('pinta', np.round(pint * 255), 'u1')
for i in (0, 1): poe(f'i{i}', niveis[i], '<u2')
# a multidao so leva os pontos que usa: corpo reduzido e, no fim, o cabelo comprido
for nome, (F, alt, traco, folga) in povo.items():
    F = escala(nome, F, alt); info[nome]['jeito'] = [traco, folga]; P_ = np.vstack([F[usa][usaG], F[usaC]]); n_ = np.vstack([normais(F[usa])[usaG], normais(F[usaC], triC)])
    poe('gp_' + nome, np.round(P_ / 2 * 32767), '<i2'); poe('gn_' + nome, np.round(np.hstack([n_, n_[:, :1] * 0]) * 127), 'i1')
poe('gosso', np.vstack([ordem[usaG], ordemC]), 'u1'); poe('gpeso', np.vstack([p8[usaG], p8C]), 'u1'); poe('gpinta', np.vstack([np.round(pint[usaG] * 255), np.tile([255, 0, 0, 128], (len(usaC), 1))]), 'u1')
for i in (1, 2, 3, 4): poe(f'g{i}', ng[niveis[i]], '<u2')
poe('gcab', triC + NG, '<u2')
open(os.path.join(SAI, 'corpo.bin'), 'wb').write(b''.join(bl)); json.dump({'n': N, 'partes': ind, 'juntas': info, 'povo': list(povo)}, open(os.path.join(SAI, 'corpo.json'), 'w'), separators=(',', ':'))
print(N, NG, 'pontos', [len(r) for r in niveis], 'faces', len(triC), 'cabelo', o // 1024, 'KB')
for n in info: print(n, {k: info[n][k] for k in ('ventre', 'peito', 'pescoco', 'coxaR', 'ombroR', 'seio')})
