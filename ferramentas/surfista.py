# Junta o surfista feito no Blender (roupa de neoprene com volume, cabelo em mechas, maos relaxadas) ao dados/corpo.bin.
# uso: python -I ferramentas/surfista.py <pasta com homem.npz, corpo_ex.npz, roupa_ex.npz, cabelo.npz, casco.npz, veste.npy>
# O corpo continua o mesmo nos primeiros pontos (a versao leve, i1, segue valendo); roupa e cabelo vem depois.
import sys, os, json, numpy as np
E = sys.argv[1]; SAI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados')
j = json.load(open(os.path.join(SAI, 'corpo.json'))); b = open(os.path.join(SAI, 'corpo.bin'), 'rb').read()
tipo = lambda k: '<i2' if k.startswith(('p_', 'gp_')) else 'i1' if k.startswith(('n_', 'gn_')) else 'u1' if k in ('osso', 'peso', 'pinta', 'gosso', 'gpeso', 'gpinta') else '<u2'
partes = {k: np.frombuffer(b, tipo(k), n, o) for k, (o, n) in j['partes'].items()}
h = np.load(os.path.join(E, 'homem.npz')); c = np.load(os.path.join(E, 'corpo_ex.npz')); r = np.load(os.path.join(E, 'roupa_ex.npz'))
fio = np.load(os.path.join(E, 'cabelo.npz')); cas = np.load(os.path.join(E, 'casco2.npz')); veste = np.load(os.path.join(E, 'veste.npy'))
NB = len(h['P']); assert len(c['P']) == NB
def normais(P, T):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n = np.zeros_like(P)
    for k in range(3): np.add.at(n, T[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def quatro(W):
    o = np.argsort(-W, 1)[:, :4]; p = np.take_along_axis(W, o, 1); p /= np.maximum(p.sum(1, keepdims=True), 1e-9)
    p8 = np.round(p * 255).astype(int); p8[:, 0] += 255 - p8.sum(1); return o, p8
# corpo: as faces que a roupa cobre inteiras saem
T0 = h['i0'].astype(int); T0 = T0[~veste[T0].all(1)]
Pc, Nc, Oc, Wc, Tc = [c['P']], [c['N']], [h['osso']], [h['peso']], [h['pinta']]
base = NB; tri = [T0]
# virilha: a roupa nao marca o volume do corpo por baixo; vira uma ponte lisa entre as coxas (posicao e pesos alisados em volta)
rP, rW, rN = r['P'].copy(), r['W'].astype(float).copy(), r['N'].copy()
viz = [set() for _ in range(len(rP))]
for a_, b_, c_ in r['T']: viz[a_] |= {b_, c_}; viz[b_] |= {a_, c_}; viz[c_] |= {a_, b_}
viz = [np.fromiter(v, int) for v in viz]
d = np.linalg.norm((rP - [0, 0.79, 0.02]) * [1, 1.3, 1], axis=1); sP = np.exp(-(d / 0.075) ** 2); sW = np.exp(-(d / 0.11) ** 2)
for _ in range(45): m_ = np.array([rP[v].mean(0) for v in viz]); rP += (m_ - rP) * (0.6 * sP)[:, None]
for _ in range(30): m_ = np.array([rW[v].mean(0) for v in viz]); rW += (m_ - rW) * (0.6 * sW)[:, None]
nn = normais(rP, r['T']); rN = rN + (nn - rN) * np.clip(sP * 3, 0, 1)[:, None]
o, p8 = quatro(rW); Pc.append(rP); Nc.append(rN); Oc.append(o); Wc.append(p8); Tc.append(np.round(np.clip(r['pinta'], 0, 1) * 255)); tri.append(r['T'] + base); base += len(r['P'])
# cabelo: casco liso por baixo e mechas por cima, tudo preso na cabeca (osso 4)
cabeca = lambda n: (np.tile([4, 0, 0, 0], (n, 1)), np.tile([255, 0, 0, 0], (n, 1)))
rng = np.random.default_rng(3); nC = len(cas['P'])
Pc.append(cas['P']); Nc.append(h['N'][cas['v']]); o, w = cabeca(nC); Oc.append(o); Wc.append(w); Tc.append(np.c_[np.full(nC, 100), np.full(nC, 45), rng.integers(0, 85, nC), np.full(nC, 77)]); tri.append(cas['T'] + base); base += nC
nF = len(fio['P']); Pc.append(fio['P']); Nc.append(normais(fio['P'], fio['T'])); o, w = cabeca(nF); Oc.append(o); Wc.append(w); Tc.append(np.round(fio['pinta'] * 255)); tri.append(fio['T'] + base); base += nF
P = np.vstack(Pc); N_ = np.vstack(Nc); N_ /= np.maximum(np.linalg.norm(N_, axis=1, keepdims=True), 1e-9); T = np.vstack(tri)
assert base < 65536 and T.max() < base
partes['p_homem'] = np.round(P / 2 * 32767).astype('<i2').ravel(); partes['n_homem'] = np.round(np.hstack([N_, N_[:, :1] * 0]) * 127).astype('i1').ravel()
partes['osso'] = np.vstack(Oc).astype('u1').ravel(); partes['peso'] = np.vstack(Wc).astype('u1').ravel(); partes['pinta'] = np.vstack(Tc).astype('u1').ravel(); partes['i0'] = T.astype('<u2').ravel()
bl, ind, o_ = [], {}, 0
for k, a in partes.items():
    by = a.tobytes(); by += b'\0' * (-len(by) % 4); ind[k] = [o_, a.size]; bl.append(by); o_ += len(by)
j['partes'] = ind; j['n'] = int(base)
open(os.path.join(SAI, 'corpo.bin'), 'wb').write(b''.join(bl)); json.dump(j, open(os.path.join(SAI, 'corpo.json'), 'w'), separators=(',', ':'))
print('pontos', base, 'faces', len(T), '(corpo', len(T0), 'roupa', len(r['T']), 'casco', len(cas['T']), 'mechas', len(fio['T']), ')', o_ // 1024, 'KB')
