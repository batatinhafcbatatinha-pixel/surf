import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mar } from '../src/onda.js';
import { Prancha, piloto } from '../src/prancha.js';
const C = JSON.parse(readFileSync(new URL('../dados/cenarios.json', import.meta.url)));
const sorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

for (const [p, c] of [['torres', 'tipico'], ['torres', 'grande'], ['cidreira', 'tipico'], ['cidreira', 'pequeno']])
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
