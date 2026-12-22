# Da esqueleto a um modelo 3D parado (GLB com textura) e grava no formato do jogo: dados/gente3d.bin, .json e uma textura por pessoa.
# Uso: python -I ferramentas/gente3d.py PASTA   (PASTA/pessoas.json diz o arquivo, o corpo de base e onde estao as juntas)
import json, struct, io, os, sys, time, numpy as np
from PIL import Image, ImageDraw
T0 = time.time(); RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados'); PASTA = sys.argv[1]
B = json.load(open(os.path.join(RAIZ, 'corpo.json'))); bruto = open(os.path.join(RAIZ, 'corpo.bin'), 'rb').read()
def parte(n, t): o, k = B['partes'][n]; return np.frombuffer(bruto, t, k, o)
uni = lambda v: v / max(np.linalg.norm(v), 1e-9)
def quadro(eixo, ref): # colunas x, y (ao longo do osso), z
    y = uni(eixo); z = ref - y * (ref @ y); z = uni(z) if np.linalg.norm(z) > 1e-4 else uni(np.cross(y, [1, 0, 0])); return np.stack([np.cross(y, z), y, z], 1)
def girar(v, e, a): return v * np.cos(a) + np.cross(e, v) * np.sin(a) + e * (e @ v) * (1 - np.cos(a))
def glb(arq):
    b = open(arq, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); D = b[28 + n:]; T = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def ac(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = K[a['type']]; t = np.dtype(T[a['componentType']]); passo = v.get('byteStride') or k * t.itemsize; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.lib.stride_tricks.as_strided(np.frombuffer(D, 'u1', offset=o), (a['count'], k * t.itemsize), (passo, 1)).copy().view(t).reshape(a['count'], k)
    p = j['meshes'][0]['primitives'][0]; m = j['materials'][p.get('material', 0)]['pbrMetallicRoughness']['baseColorTexture']['index']; im = j['images'][j['textures'][m].get('source', 0)]; v = j['bufferViews'][im['bufferView']]
    P = ac(p['attributes']['POSITION']).astype(float); return np.stack([-P[:, 2], P[:, 1], P[:, 0]], 1), ac(p['attributes']['TEXCOORD_0']).astype(float), ac(p['indices']).reshape(-1, 3).astype(int), Image.open(io.BytesIO(D[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')
GRUPO = np.array([0, 0, 0, 0, 0, 3, 4, 3, 4, 3, 4, 1, 2, 1, 2, 1, 2, 1, 2, 0, 0, 1, 2])
TEX = {}
def pele(X, U, F, cabeca, f): # o gerador deixa luz pintada na pele: aproxima as partes claras demais do tom do proprio corpo
    L = X.shape[0]; m = Image.new('L', (L, L)); g = ImageDraw.Draw(m); uv = U * L
    for t, h in zip(F, cabeca[F].any(1)): # a margem cobre as emendas
        if not h: v = [tuple(v) for v in uv[t]]; g.line(v + v[:1], fill=255, width=11)
    for t, h in zip(F, cabeca[F].any(1)): cor = 120 if h else 255; g.polygon([tuple(v) for v in uv[t]], fill=cor, outline=cor)
    m = np.asarray(m).ravel(); i = np.where(m > 0)[0]; testa = m[i] < 200; q = X.reshape(-1, 3)[i].astype('f4') / 255; ma, mi = q.max(1), q.min(1); sat = (ma - mi) / np.maximum(ma, .01); tom = (q[:, 1] - q[:, 2]) / np.maximum(ma - mi, .01) # vermelho > verde > azul
    ok = (q[:, 0] >= q[:, 1]) & (q[:, 1] >= q[:, 2]) & (sat > .09) & (sat < .78) & (tom < .62) & (ma > .16) & (((q[:, 0] - q[:, 1]) / np.maximum(ma, .01) > .13) | (ma > .36)) & (~testa | (sat > .27)); i, q, sat = i[ok], q[ok], sat[ok]; l = q.mean(1); vivo = sat > .42; ref = np.median(q[vivo & (l < np.percentile(l[vivo], 70))], 0); lr = ref.mean(); k = np.where(l > lr, (l / lr) ** -f, 1); novo = q * k[:, None]; a = np.clip((l / lr - 1) * 1.3, 0, .7)[:, None]
    novo = novo * (1 - a) + a * ref * (novo.mean(1) / lr)[:, None]; Y = X.reshape(-1, 3); Y[i] = np.clip(novo * 255, 0, 255).astype('u1'); print('   pele', ok.mean().round(2), 'tom', ref.round(2))
def pessoa(c):
    P, U, F, tex = glb(os.path.join(PASTA, c['arquivo'])); J = {k: np.array(v) for k, v in B['juntas'][c['base']].items()}; meio = (P.max(0) + P.min(0)) / 2; h = np.ptp(P[:, 1]); P = (P - meio) / h
    if 'faixa' in c: # varias pessoas no mesmo arquivo: fica so com a que esta entre estes x
        lado = P[F].mean(1)[:, 0]; F = F[(lado > c['faixa'][0]) & (lado < c['faixa'][1])]; usa, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); P, U = P[usa] - [c['cx'], 0, 0], U[usa]
    S = {k: np.array([(v[0] - c['cx']) / c['px'], (c['cy'] - v[1]) / c['px'], (v[2] - c['cz']) / c['px']]) for k, v in c['juntas'].items()} if 'faixa' not in c else {k: np.array(v) - [c['cx'], 0, 0] for k, v in c['juntas'].items()}
    for k in list(S):
        if k.endswith('R') and k[:-1] + 'L' not in S: S[k[:-1] + 'L'] = S[k] * [-1, 1, 1]
    k = c.get('alt', J['topo'][1]); M = [None] * 23
    def poe(i, Rs, Rd, a, A, kl=k): G = Rd @ np.diag([k, kl, k]) @ Rs.T; M[i] = (G, A - G @ a)
    I = np.eye(3); qs, qd = (S['coxaR'] + S['coxaL']) / 2, (J['coxaR'] + J['coxaL']) / 2; os_, od = (S['ombroR'] + S['ombroL']) / 2, (J['ombroR'] + J['ombroL']) / 2; kt = (od[1] - qd[1]) / (os_[1] - qs[1])
    for i in (0, 1, 2, 19, 20): poe(i, I, I, qs, qd, kt)
    poe(3, I, I, S['pescoco'], J['pescoco']); poe(4, I, I, S['cabeca'], J['cabeca'])
    for n, l in enumerate('RL'):
        d = 1 if l == 'R' else -1; cs, cd = np.array(c.get('costas', [0, -1, 0]), float) * [d, 1, 1], uni(np.cross(J['dedo' + l] - J['pulso' + l], J['indicador' + l] - J['minimo' + l]) * d)
        def seg(a, b, X): return X[b + l] - X[a + l]
        def kl(a, b): return np.linalg.norm(seg(a, b, J)) / np.linalg.norm(seg(a, b, S))
        poe(11 + n, quadro(seg('ombro', 'cotovelo', S), seg('cotovelo', 'pulso', S)), quadro(seg('ombro', 'cotovelo', J), seg('cotovelo', 'pulso', J)), S['ombro' + l], J['ombro' + l], kl('ombro', 'cotovelo'))
        Rs, Rd = quadro(seg('cotovelo', 'pulso', S), -seg('ombro', 'cotovelo', S)), quadro(seg('cotovelo', 'pulso', J), -seg('ombro', 'cotovelo', J)); hs, hd = quadro(seg('pulso', 'dedo', S), cs), quadro(seg('pulso', 'dedo', J), cd)
        e = Rd[:, 1]; a, b = Rd @ Rs.T @ cs, hd @ hs.T @ cs; pl = lambda v: uni(v - e * (v @ e)); a, b = pl(a), pl(b); tor = np.arctan2(np.cross(a, b) @ e, a @ b); print(round(time.time() - T0, 1), 's', c['nome'], l, 'torcao', round(np.degrees(tor)))
        poe(13 + n, Rs, np.stack([girar(v, e, tor * .25) for v in Rd.T], 1), S['cotovelo' + l], J['cotovelo' + l], kl('cotovelo', 'pulso')); poe(15 + n, Rs, np.stack([girar(v, e, tor * .7) for v in Rd.T], 1), S['cotovelo' + l], J['cotovelo' + l], kl('cotovelo', 'pulso'))
        poe(17 + n, hs, hd, S['pulso' + l], J['pulso' + l]); M[21 + n] = M[17 + n]; f = np.array([0, 0, 1.])
        poe(5 + n, quadro(seg('coxa', 'joelho', S), f), quadro(seg('coxa', 'joelho', J), f), S['coxa' + l], J['coxa' + l], kl('coxa', 'joelho')); poe(7 + n, quadro(seg('joelho', 'tornozelo', S), f), quadro(seg('joelho', 'tornozelo', J), f), S['joelho' + l], J['joelho' + l], kl('joelho', 'tornozelo'))
        no = lambda X: quadro(seg('tornozelo', 'pe', X) * [1, 0, 1], np.array([0, 1., 0])); poe(9 + n, no(S), no(J), S['tornozelo' + l], J['tornozelo' + l])
    natural = lambda j: J[j][1] - (qd[1] + kt * (S[j][1] - qs[1])) # quanto o corpo de base esticaria o pescoco desta pessoa
    print('   pescoco esticado', round(natural('pescoco'), 3), 'cabeca', round(natural('cabeca'), 3)); om = c.get('ombro', 0)
    for i, dy in ((3, max(c.get('pescoco', 0) / 2, natural('pescoco'))), (4, max(c.get('pescoco', 0), natural('cabeca')))) + tuple((i, -om * f) for i, f in ((19, 1), (20, 1), (11, .8), (12, .8))): M[i] = (M[i][0], M[i][1] - [0, dy, 0])
    # pesos de partida: osso mais perto na pose da foto
    seg_ = [(0, 'q', 'v', .105), (2, 'v', 'o', .10), (3, 'pescoco', 'cabeca', .06), (4, 'cabeca', 'topo', .08)]; X = {**S, 'q': qs, 'o': os_, 'v': (qs + os_) / 2}
    for n, l in enumerate('RL'): seg_ += [(5 + n, 'coxa' + l, 'joelho' + l, .055), (7 + n, 'joelho' + l, 'tornozelo' + l, .035), (9 + n, 'tornozelo' + l, 'pe' + l, .03), (11 + n, 'ombro' + l, 'cotovelo' + l, .035), (13 + n, 'cotovelo' + l, 'pulso' + l, .025), (17 + n, 'pulso' + l, 'dedo' + l, .03)]
    d = np.full((len(P), 23), .5)
    for i, a, b, r in seg_: a, b = X[a], X[b]; t = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); d[:, i] = np.linalg.norm(P - a - t[:, None] * (b - a), axis=1) - r
    d /= .02
    W = np.exp(-1.5 * (d - d.min(1, keepdims=True))); W[W < .02] = 0; W /= W.sum(1, keepdims=True); g0 = GRUPO[d.argmin(1)]
    _, solda = np.unique(np.round(P, 5), axis=0, return_inverse=True); solda = solda.ravel(); nS = solda.max() + 1; fs = solda[F]; ar = np.unique(np.sort(np.vstack([fs[:, [0, 1]], fs[:, [1, 2]], fs[:, [2, 0]]]), 1), axis=0); ar = np.vstack([ar, ar[:, ::-1]]); cont = np.bincount(ar[:, 0], minlength=nS)
    prim = np.zeros(nS, int); prim[solda] = np.arange(len(P))
    def alisa(W, n):
        w = W[prim]
        for _ in range(n):
            s = np.stack([np.bincount(ar[:, 0], w[ar[:, 1], k], nS) if w[:, k].any() else np.zeros(nS) for k in range(23)], 1); w = .4 * w + .6 * s / np.maximum(cont, 1)[:, None]
        return w[solda]
    W = alisa(W, 3); R = parte('gp_' + c['base'], '<i2').reshape(-1, 3)/ 32767 * 2; o, pe = parte('gosso', 'u1').reshape(-1, 4), parte('gpeso', 'u1').reshape(-1, 4) / 255
    pinta = parte('gpinta', 'u1').reshape(-1, 4); ok = pinta[:, 3] < 60; R = parte('gp_' + c['base'], '<i2').reshape(-1, 3)[ok] / 32767 * 2; Wr = np.zeros((len(R), 23)); np.add.at(Wr, (np.arange(len(R))[:, None], o[ok]), pe[ok]); gr = GRUPO[Wr.argmax(1)]
    def desfaz(W): Q = np.zeros_like(P); [Q.__iadd__(W[:, i:i + 1] * (P @ M[i][0].T + M[i][1])) for i in range(23)]; return Q
    for volta in range(2):
        Q = desfaz(W); N_ = np.zeros((len(P), 23))
        for g in range(5): # so compara com a mesma parte do corpo: braco nao gruda no tronco, uma perna nao gruda na outra
            meus, dela = np.where(g0 == g)[0], np.where(gr == g)[0]; r = R[dela].astype('f4'); rr = (r * r).sum(1)
            for ini in range(0, len(meus), 700):
                m = meus[ini:ini + 700]; q = Q[m].astype('f4'); D = np.sqrt(np.maximum((q * q).sum(1)[:, None] + rr[None] - 2 * (q @ r.T), 0)); v = np.argpartition(D, 6, 1)[:, :6]; w = 1 / (np.take_along_axis(D, v, 1) + .008) ** 2; w /= w.sum(1, keepdims=True); N_[m] = (w[..., None] * Wr[dela[v]]).sum(1)
        W = alisa(N_, 3)
    Q = desfaz(W); chao = Q[:, 1].min(); caixa = Q; Q = P; fn = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); ns = np.zeros((nS, 3)); [np.add.at(ns[:, k], fs[:, i], fn[:, k]) for i in range(3) for k in range(3)]; Nn = (ns / np.maximum(np.linalg.norm(ns, axis=1, keepdims=True), 1e-12))[solda]
    os4 = np.argsort(-W, 1)[:, :4]; p4 = np.take_along_axis(W, os4, 1); p4 /= p4.sum(1, keepdims=True); p8 = np.round(p4 * 255).astype(int); p8[:, 0] += 255 - p8.sum(1); print(round(time.time() - T0, 1), 's', c['nome'], len(P), 'pontos', len(F), 'faces', 'caixa', caixa.min(0).round(2), caixa.max(0).round(2))
    X = TEX.setdefault(c['arquivo'], np.array(tex))
    if c.get('pele'): pele(X, U, F, W[:, 4] > .5, c['pele'])
    c['m'] = [round(float(v), 5) for G, T in M for v in np.c_[G, T - [0, chao, 0]].ravel()] # o ponto fica na pose da foto; cada osso leva direto para a pose do jogo
    return Q, Nn, U, F, os4, p8
sai, ind, o = [], {}, 0
def poe_(n, a, t):
    global o
    b = np.asarray(a).astype(t).tobytes(); b += b'\0' * (-len(b) % 4); ind[n] = [o, int(np.size(a))]; sai.append(b); o += len(b)
lista = json.load(open(os.path.join(PASTA, 'pessoas.json')))
for c in lista:
    Q, N, U, F, a, p = pessoa(c); n = c['nome']; poe_('p_' + n, np.round(Q / 2 * 32767), '<i2'); poe_('n_' + n, np.round(np.c_[N, N[:, 0] * 0] * 127), 'i1'); poe_('u_' + n, np.round(np.clip(U, 0, 1) * 65535), '<u2'); poe_('o_' + n, a, 'u1'); poe_('w_' + n, p, 'u1'); poe_('i_' + n, F, '<u2')
for a, X in TEX.items(): lado = 2048 if a.startswith('casal') else 1024; Image.fromarray(X).resize((lado, lado), Image.LANCZOS).save(os.path.join(RAIZ, f'gente_{a[:-4]}.jpg'), quality=82)
open(os.path.join(RAIZ, 'gente3d.bin'), 'wb').write(b''.join(sai)); json.dump({'partes': ind, 'pessoas': [{**{k: c[k] for k in ('nome', 'base', 'fora', 'm')}, 'textura': c['arquivo'][:-4]} for c in lista]}, open(os.path.join(RAIZ, 'gente3d.json'), 'w'), separators=(',', ':')); print(o // 1024, 'KB')
