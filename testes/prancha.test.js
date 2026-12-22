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
