"""Gera dados/cenarios.json a partir das series horarias 2023-2025 (Open-Meteo).
Nas praias novas, a onda de cada hora e descontada pela protecao dos morros (dados/praias.json, feito por
ferramentas/praias.py): direcao bloqueada por terra fica com 20% (a onda contorna a ponta), e a que chega de lado
perde pela refracao, raiz do cosseno do angulo com a frente da praia.
Uso: python dados/gerar_cenarios.py   (so biblioteca padrao)"""
import json, math, pathlib
P = pathlib.Path(__file__).parent
FAIXAS = {'pequeno': (.05, .15), 'tipico': (.40, .60), 'grande': (.88, .92), 'ressaca': (.99, 1)}

def med(v):
    v = sorted(x for x in v if x is not None)
    return v[(len(v) - 1) // 2]

def direcao(v):
    v = [math.radians(x) for x in v if x is not None]
    return round(math.degrees(math.atan2(sum(map(math.sin, v)), sum(map(math.cos, v)))) % 360)

def quebra(h, t):
    """Altura na arrebentacao, Komar & Gaughan: 0,39 g^(1/5) (T H^2)^(2/5). Ignora refracao."""
    return 0.39 * 9.81 ** .2 * (t * h * h) ** .4

PRAIAS = json.load(open(P / 'praias.json', encoding='utf8'))

def protecao(praia, d):
    if praia not in PRAIAS: return 1.0
    p = PRAIAS[praia]; a = (d - p['mar_para'] + 180) % 360 - 180
    if abs(a) >= 90: return 0.1
    aberto = round(d / 5) * 5 % 360 in p['aberto_graus']
    return (1.0 if aberto else 0.2) * math.cos(math.radians(a)) ** .5

saida = {}
for praia in ('torres', 'cidreira', *PRAIAS):
    m = json.load(open(P / f'brutos/mar_{praia}.json'))['hourly']
    w = json.load(open(P / f'brutos/ventomar_{praia}.json'))['hourly']
    assert m['time'] == w['time']
    m['wave_height'] = [None if h is None or m['wave_direction'][i] is None else h * protecao(praia, m['wave_direction'][i]) for i, h in enumerate(m['wave_height'])]
    ordem = sorted((i for i, h in enumerate(m['wave_height']) if h is not None and m['wave_period'][i] is not None),
                   key=lambda i: m['wave_height'][i])
    n = len(ordem); saida[praia] = {}
    for nome, (a, b) in FAIXAS.items():
        s = ordem[int(n * a):int(n * b)]
        g = lambda d, k: [d[k][i] for i in s]
        h, t = med(g(m, 'wave_height')), med(g(m, 'wave_period'))
        saida[praia][nome] = dict(
            hs_mar_aberto_m=round(h, 2), periodo_s=round(t, 2), onda_vem_de_graus=direcao(g(m, 'wave_direction')),
            altura_quebra_estimada_m=round(quebra(h, t), 1), ondas_por_minuto=round(60 / t, 1),
            vento_ms=round(med(g(w, 'wind_speed_10m')), 1), vento_vem_de_graus=direcao(g(w, 'wind_direction_10m')))
json.dump(saida, open(P / 'cenarios.json', 'w'), indent=2)
print(json.dumps(saida, indent=1))
