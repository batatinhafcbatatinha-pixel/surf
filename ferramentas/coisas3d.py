# Prancha e bolas feitas no Blender (GLB com cor por material, sem textura) no formato do jogo: dados/coisas3d.bin e .json.
# Uso: python -I ferramentas/coisas3d.py PASTA   (le PASTA/prancha_short.glb, prancha_long.glb, bola_futebol.glb, bola_volei.glb)
# Cada coisa: pontos unicos (posicao, normal, cor; float32) e triangulos (uint16). Eixos do jogo: y para cima, z para o bico.
import json, struct, os, sys, numpy as np
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados'); PASTA = sys.argv[1]
T = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def quat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])

def ler(arq):
    b = open(arq, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); D = b[28 + n:]
    def ac(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = K[a['type']]; t = np.dtype(T[a['componentType']]); passo = v.get('byteStride') or k * t.itemsize; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.lib.stride_tricks.as_strided(np.frombuffer(D, 'u1', offset=o), (a['count'], k * t.itemsize), (passo, 1)).copy().view(t).reshape(a['count'], k)
    P, N, C, F = [], [], [], []
    def no(i, M):
        nd = j['nodes'][i]; L = np.eye(4)
        if 'matrix' in nd: L = np.array(nd['matrix']).reshape(4, 4).T
        else:
            R = np.eye(4); R[:3, :3] = quat(nd.get('rotation', [0, 0, 0, 1])); S = np.diag(list(nd.get('scale', [1, 1, 1])) + [1]); Tr = np.eye(4); Tr[:3, 3] = nd.get('translation', [0, 0, 0]); L = Tr @ R @ S
        M = M @ L
        if 'mesh' in nd:
            for p in j['meshes'][nd['mesh']]['primitives']:
                pos = ac(p['attributes']['POSITION']).astype(float); nor = ac(p['attributes']['NORMAL']).astype(float) if 'NORMAL' in p['attributes'] else np.zeros_like(pos)
                cor = j['materials'][p['material']]['pbrMetallicRoughness'].get('baseColorFactor', [0.8, 0.8, 0.8, 1])[:3] if 'material' in p else [0.8, 0.8, 0.8]
                cor = np.where(np.array(cor) <= 0.0031308, np.array(cor) * 12.92, 1.055 * np.power(np.array(cor), 1 / 2.4) - 0.055) # o glTF guarda cor linear; o jogo pinta em sRGB
                idx = ac(p['indices']).reshape(-1, 3).astype(int) if 'indices' in p else np.arange(len(pos)).reshape(-1, 3)
                base = sum(len(q) for q in P); P.append(pos @ M[:3, :3].T + M[:3, 3]); n2 = nor @ np.linalg.inv(M[:3, :3]); N.append(n2 / np.maximum(np.linalg.norm(n2, axis=1, keepdims=True), 1e-9)); C.append(np.tile(cor, (len(pos), 1))); F.append(idx + base)
        for c in nd.get('children', []): no(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: no(r, np.eye(4))
    return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(F)

saida, partes, o = bytearray(), {}, 0
def poe(nome, P, N, C, F):
    global o
    v = np.concatenate([P, N, C], 1).astype('<f4').tobytes(); i = F.astype('<u2').tobytes(); assert len(P) < 65536
    partes[nome] = {'v': [len(saida), len(P)], 'i': [len(saida) + len(v), F.size]}; saida.extend(v); saida.extend(i); saida.extend(b'\0' * (-len(saida) % 4))
    print(nome, len(P), 'pontos', len(F), 'triangulos', 'caixa', P.min(0).round(3), P.max(0).round(3))

# prancha: do mesmo tamanho e altura da que o surfista ja usa (1,85 m; deck no meio a 0,030 m), quilhas para baixo
for nome, L in (('prancha_short', 1.85), ('prancha_long', 2.74)):
    P, N, C, F = ler(os.path.join(PASTA, nome + '.glb'))
    s = L / np.ptp(P[:, 2]); P = P * s; P[:, [0, 2]] -= (P[:, [0, 2]].max(0) + P[:, [0, 2]].min(0)) / 2
    meio = np.abs(P[:, 2]) < 0.06; P[:, 1] -= P[meio, 1].max() - 0.030
    poe(nome, P, N, C, F)
for nome, r in (('bola_futebol', 0.11), ('bola_volei', 0.105)): # bola com o pe na origem, como m.bola
    P, N, C, F = ler(os.path.join(PASTA, nome + '.glb'))
    c = (P.max(0) + P.min(0)) / 2; P = (P - c) * (r / (np.ptp(P[:, 1]) / 2)); P[:, 1] += r
    poe(nome, P, N, C, F)
open(os.path.join(RAIZ, 'coisas3d.bin'), 'wb').write(saida); json.dump(partes, open(os.path.join(RAIZ, 'coisas3d.json'), 'w'))
print('coisas3d.bin', len(saida) // 1024, 'KB')
