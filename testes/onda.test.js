import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mar, curva } from '../src/onda.js';
const C = JSON.parse(readFileSync(new URL('../dados/cenarios.json', import.meta.url)));
const sorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const mar = (p, c, s = 7) => new Mar(p, C[p][c], sorte(s));
const medio = v => v.reduce((a, b) => a + b, 0) / v.length;

for (const p of Object.keys(C)) for (const c of ['pequeno', 'tipico', 'ressaca'])
  test(`${p} ${c}: altura e intervalo batem com os dados`, () => {
    const m = mar(p, c), vistas = new Set(m.ondas), H = [], t0 = m.t; let nasc = 0;
    while (m.t - t0 < 600) { m.passo(0.05); for (const o of m.ondas) if (!vistas.has(o)) { vistas.add(o); H.push(o.H); nasc++; } }
    // a altura significativa e a media do terco maior
    const terco = medio(H.sort((a, b) => b - a).slice(0, Math.ceil(H.length / 3)));
    const alvo = C[p][c];
    assert.ok(Math.abs(terco / alvo.altura_quebra_estimada_m - 1) < 0.15, `Hs ${terco} x ${alvo.altura_quebra_estimada_m}`);
    assert.ok(Math.abs(600 / nasc / alvo.periodo_s - 1) < 0.1, `T ${600 / nasc} x ${alvo.periodo_s}`);
  });

test('o labio passa por cima da base e abre tubo em Torres', () => {
  const m = mar('torres', 'tipico'); let maior = 0;
  for (let i = 0; i < 900; i++) {
    m.passo(0.05);
    for (const o of m.ondas) for (const dx of [0, 8, 16]) {
      const b = m.estagio(o, o.x0 + dx); if (b < 0.3 || b > 0.9) continue;
      const x = o.x0 + dx; let ant = -1e9, recuo = 0;
      for (let q = o.z - 2; q < o.z + 5; q += 0.05) { const z = q + m.ponto(x, q).dz; recuo = Math.max(recuo, ant - z); ant = Math.max(ant, z); }
      maior = Math.max(maior, recuo);
    }
  }
  assert.ok(maior > 0.4, `dobra ${maior} m`);
});

test('superficie continua sob a prancha e sem NaN', () => {
  const m = mar('cidreira', 'grande'); let salto = 0;
  for (let i = 0; i < 200; i++) {
    m.passo(0.1); let ant = null;
    for (let z = -160; z < -20; z += 0.5) { const y = m.altura(3, z + curva(3)).y; assert.ok(Number.isFinite(y)); if (ant !== null) salto = Math.max(salto, Math.abs(y - ant)); ant = y; }
  }
  assert.ok(salto < 2.4, `salto ${salto}`);
});

test('nas praias novas a beira segue o contorno real e a conta e a mesma do GLSL', () => {
  const P = JSON.parse(readFileSync(new URL('../dados/praias.json', import.meta.url)));
  for (const [p, d] of Object.entries(P)) {
    const m = mar(p, 'tipico'), base = x => 5 * Math.sin(x / 140) + 2 * Math.sin(x / 53 + 1);
    assert.deepEqual(m.praia.curva, d.curva, `${p}: curva de onda.js diferente de dados/praias.json`);
    // Camboriu: o contorno do OpenStreetMap e de antes do alargamento da areia (2021); la vale a agua medida no satelite
    if (p !== 'camboriu') for (const [x, z] of d.trilha) assert.ok(Math.abs(curva(x) - base(x) - z) < 70, `${p} x=${x}: beira em ${curva(x) - base(x)}, real ${z}`);
  }
  mar('torres', 'tipico'); assert.ok(Math.abs(curva(300) - (5 * Math.sin(300 / 140) + 2 * Math.sin(300 / 53 + 1))) < 1e-9, 'Torres mudou');
});

test('a agua chega onde o satelite mostra e a areia tem a largura medida', async () => {
  const { MEDIDO, areiaEm } = await import('../src/lugares.js');
  const P = JSON.parse(readFileSync(new URL('../dados/praias.json', import.meta.url))), M = 111320;
  // pontos clicados no Google Maps (dez/2026): beira da agua em cada praia
  const AGUA = { camboriu: [[-26.97967, -48.633225], [-26.99107, -48.627632], [-27.00065, -48.618955]], capao: [[-29.75291, -50.008105], [-29.77495, -50.01953]], praiagrande: [[-29.33068, -49.714482]] };
  for (const [p, pts] of Object.entries(AGUA)) {
    const d = P[p], k = M * Math.cos(d.lat * Math.PI / 180), [n0, n1] = d.quadro.slice(2, 4); mar(p, 'tipico');
    for (const [la, lo] of pts) { const e = (lo - d.lon) * k, n = (la - d.lat) * M, x = n1 * e - n0 * n, z = -(n0 * e + n1 * n); assert.ok(Math.abs(z - curva(x)) < 6, `${p} x=${x.toFixed(0)}: agua do jogo a ${(z - curva(x)).toFixed(1)} m da real`); }
  }
  for (const [p, m] of Object.entries(MEDIDO)) for (const [x, w] of m.areia) assert.equal(Math.round(areiaEm(p, x)), w, `${p} x=${x}`);
  assert.ok(areiaEm('camboriu', 670) > 160 && areiaEm('garopaba', 0) < 25, 'Camboriu larga, Garopaba estreita');
});

test('vento do dia segue a frequencia real de cada praia e muda a forma da onda', async () => {
  const { Mar, PRAIAS, ventoDoDia } = await import('../src/onda.js');
  const C = JSON.parse(readFileSync(new URL('../dados/cenarios.json', import.meta.url)));
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, conta = { terral: 0, maral: 0, fraco: 0, lateral: 0 };
  for (let i = 0; i < 4000; i++) conta[ventoDoDia('cidreira', C.cidreira.tipico, 'tipico', r).vento_tipo]++;
  const [o, n] = PRAIAS.cidreira.vento; assert.ok(Math.abs(conta.terral / 4000 - o) < 0.03 && Math.abs(conta.maral / 4000 - n) < 0.03, JSON.stringify(conta));
  const fator = t => new Mar('cidreira', ventoDoDia('cidreira', C.cidreira.grande, 'grande', () => 0.5, t), r).fatorVento();
  assert.ok(fator('terral') > 1.2 && fator('maral') < 0.8, 'terral cava, maral desmancha');
  assert.equal(ventoDoDia('cidreira', C.cidreira.ressaca, 'ressaca', r), C.cidreira.ressaca, 'a ressaca mantem o vento da frente fria');
});

test('mare sobe a agua por igual e afasta a arrebentacao so pela profundidade', async () => {
  const m = new Mar('cidreira', C.cidreira.tipico, () => 0.5); m.ondas = []; const y0 = m.altura(10, -30).y; // sem ondas: a forma delas muda com a profundidade
  m.nivel = 0.4; assert.ok(Math.abs(m.altura(10, -30).y - y0 - 0.4) < 1e-6, 'a superficie sobe 0,4 m');
  assert.ok(Math.abs(m.agua(-50) - m.prof(-50) - 0.4) < 1e-9, 'a lamina d agua conta a mare');
});

test('clima sorteado segue a frequencia real da praia e do mar', async () => {
  const { Clima, CLIMA_REAL } = await import('../src/clima.js');
  let s = 9; const c = new Clima(() => (s = (s * 16807) % 2147483647) / 2147483647), n = {};
  for (let i = 0; i < 5000; i++) { const k = c.sortear('cidreira', 'tipico'); n[k] = (n[k] || 0) + 1; }
  const soma = CLIMA_REAL.cidreira.geral.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(n.nublado / 5000 - CLIMA_REAL.cidreira.geral[2] / soma) < 0.03, JSON.stringify(n));
  assert.ok((n.temporal || 0) / 5000 < 0.03, 'temporal e raro');
});
