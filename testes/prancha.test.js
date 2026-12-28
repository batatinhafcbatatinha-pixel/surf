import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mar } from '../src/onda.js';
import { Prancha, piloto } from '../src/prancha.js';
import { ILHA, chaoIlha, ilhaPara, entrePraias } from '../src/ilha.js';
import { FEITOS } from '../src/praia.js';
import { curva } from '../src/onda.js';
import { areiaEm } from '../src/lugares.js';
const C = JSON.parse(readFileSync(new URL('../dados/cenarios.json', import.meta.url)));
const sorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

for (const [p, c] of [['praiagrande', 'tipico'], ['praiagrande', 'grande'], ['torres', 'tipico'], ['torres', 'grande'], ['cidreira', 'tipico'], ['cidreira', 'pequeno'], ['capao', 'tipico'], ['ferrugem', 'tipico'], ['rosa', 'grande'], ['joaquina', 'grande'], ['garopaba', 'grande'], ['camboriu', 'grande'], ['ingleses', 'grande']])
  test(`piloto surfa em ${p} ${c}`, () => {
    const r = sorte(11), m = new Mar(p, C[p][c], r), s = new Prancha(m, r), voltas = [], dt = 1 / 60; let espera = 0;
    for (let i = 0; i < 60 * 150; i++) {
      m.passo(dt); s.passo(dt, piloto(s, m.t));
      for (const k of ['x', 'y', 'z', 'vx', 'vz']) assert.ok(Number.isFinite(s[k]), `${k} em ${m.t}`);
      if (s.ultima) { voltas.push(s.ultima); s.ultima = null; }
      if (s.precisaVoltar || (s.modo === 'caldo' && s.tempo > 2.5) || (voltas.length && s.modo === 'remando' && s.tempo > 1 && voltas.length > espera)) { espera = voltas.length; s.precisaVoltar = false; s.voltar(); }
    }
    const t = voltas.map(v => v.tempo), max = Math.max(0, ...voltas.map(v => v.max));
    console.log(p, c, 'ondas', voltas.length, 'tempo', t.map(v => v.toFixed(1)).join(' '), 'max m/s', max.toFixed(1), 'tubo', voltas.map(v => v.tubo.toFixed(1)).join(' '), voltas.map(v => v.motivo).join(' '));
    assert.ok(voltas.length >= 2, 'pega onda'); assert.ok(Math.max(...t) > 6 && Math.max(...t) < 35, 'duracao de onda de beira de praia');
    assert.ok(Math.max(...voltas.map(v => v.tubo)) < 6, 'tubo curto');
    assert.ok(max > 5 && max < 14, 'velocidade real de surfe');
  });

test('caldo e areia nao mudam o surfista de lugar, e da para voltar ao fundo', () => {
  const r = sorte(7), m = new Mar('torres', C.torres.tipico, r), s = new Prancha(m, r), dt = 1 / 60, vistos = new Set(); let salto = 0;
  const anda = (seg, ir, fim) => { for (let t = 0; t < seg && !fim?.(); t += dt) { const x = s.x, z = s.z; m.passo(dt); s.passo(dt, { vira: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(ir - s.rumo), Math.cos(ir - s.rumo)) * 3)), frente: 1, ir }); salto = Math.max(salto, Math.hypot(s.x - x, s.z - z)); vistos.add(s.modo); } };
  s.comecar(); s.cair(); anda(4, Math.PI); assert.equal(s.modo, 'remando');
  s.z = -14; anda(20, 0); assert.equal(s.modo, 'andando');
  anda(200, Math.PI, () => s.z < -100); assert.ok(s.z < -100, `parou em ${s.z}`);
  assert.ok(vistos.has('caldo')); assert.ok(salto < 0.3, `salto de ${salto} m`);
});

test('a pe, um toque curto vira pouco e segurar vira bastante', () => {
  const gira = seg => { const mar = new Mar('cidreira', C.cidreira.tipico, () => 0.5), p = new Prancha(mar); p.modo = 'andando'; p.x = 0; p.z = 12; p.rumo = 1; for (let t = 0; t < seg + 0.6; t += 1 / 90) p.passo(1 / 90, { vira: t < seg ? 1 : 0, frente: 0, ir: null }); return Math.abs(p.rumo - 1); };
  const toque = gira(0.1), segura = gira(1); assert.ok(toque < 0.12, `toque virou ${toque}`); assert.ok(segura > 1 && segura < 2, `segurar virou ${segura}`);
});

for (const praia of ['torres', 'praiagrande']) test(`da para subir remando na Ilha dos Lobos (${praia}), andar nas pedras e voltar para a agua`, () => {
  ilhaPara(praia); const r = sorte(5), m = new Mar(praia, C[praia].tipico, r), s = new Prancha(m, r), dt = 1 / 60; s.irParaIlha(); assert.equal(s.modo, 'remando');
  const vai = (seg, ir, fim) => { for (let t = 0; t < seg && !fim(); t += dt) { const a = ir(); m.passo(dt); s.passo(dt, { vira: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a - s.rumo), Math.cos(a - s.rumo)) * 3)), frente: 1, ir: a }); } };
  const meio = () => Math.atan2(ILHA.x - s.x, ILHA.z - s.z), D = () => Math.hypot(ILHA.x - s.x, ILHA.z - s.z);
  vai(200, meio, () => D() < 3); assert.equal(s.modo, 'andando'); assert.ok(D() < 3, `parou a ${D()} m do meio`); assert.ok(Math.abs(s.y - chaoIlha(s.x, s.z)) < 0.4, 'pe na pedra');
  vai(200, () => meio() + Math.PI, () => s.modo === 'remando' && D() > 90); assert.equal(s.modo, 'remando');
});

test('comecar na areia deixa em pe, olhando ao longo da praia, e da para ir ate as pessoas', () => {
  for (const p of Object.keys(C)) { const m = new Mar(p, C[p].pequeno, sorte(3)), s = new Prancha(m, sorte(3)); s.irParaAreia(); assert.ok(Math.abs(s.rumo - Math.PI / 2) < 0.01); for (let i = 0; i < 720; i++) { m.passo(1 / 60); s.passo(1 / 60, { vira: 0, frente: 1, ir: 0 }); } assert.equal(s.modo, 'andando'); const l = s.z - curva(s.x); assert.ok(l > Math.min(19, areiaEm(p, s.x) - 7), `${p}: so andou ate ${l} m da agua`); } // Garopaba: 21 m de areia medida
});

test('na areia, ninguem atravessa quiosque nem guarita', () => {
  for (const p of Object.keys(C)) for (const f of FEITOS[p]) {
    const r = sorte(3), m = new Mar(p, C[p].tipico, r), s = new Prancha(m, r); s.modo = 'andando'; s.x = f.x + 0.3; s.z = f.l + curva(f.x) - 7; s.y = s.chao(s.x, s.z); s.rumo = 0; let perto = 99;
    for (let i = 0; i < 60 * 6; i++) { m.passo(1 / 60); s.passo(1 / 60, { vira: 0, frente: 1, pulo: false, ir: 0 }); perto = Math.min(perto, Math.hypot(s.x - f.x, s.z - f.l - curva(f.x))); }
    assert.ok(perto > f.r - 0.6, `${p} ${f.t} ${f.x}: chegou a ${perto}`);
  }
});

test('a Ilha dos Lobos fica onde o mapa diz, vista da Praia Grande e da Praia da Cal', () => {
  ilhaPara('praiagrande'); assert.ok(Math.abs(Math.hypot(ILHA.x, ILHA.z) - 1935) < 30, 'Praia Grande: 1,9 km bem na frente');
  const g = entrePraias('praiagrande', 'torres', ILHA.x, ILHA.z); assert.ok(Math.hypot(g[0] + 2530, g[1] + 1800) < 1, 'a mesma ilha nos dois sistemas');
  const v = entrePraias('torres', 'praiagrande', ...entrePraias('praiagrande', 'torres', 700, -300)); assert.ok(Math.hypot(v[0] - 700, v[1] + 300) < 0.01, 'ida e volta');
  const praia = entrePraias('torres', 'praiagrande', 0, 0); assert.ok(Math.abs(Math.hypot(...praia) - 2690) < 150, `Praia da Cal a ${Math.hypot(...praia)} m da Praia Grande`);
  ilhaPara('torres');
});
