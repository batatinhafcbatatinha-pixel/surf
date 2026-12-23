import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mar } from '../src/onda.js';
import { Prancha } from '../src/prancha.js';
const C = JSON.parse(readFileSync(new URL('../dados/cenarios.json', import.meta.url)));

// velocidade do nado das configuracoes: remar em mar pequeno por 6 s, com 1x e com 2x
function rema(v) {
  const orig = Math.random; let k = 12345; Math.random = () => (k = (k * 16807) % 2147483647) / 2147483647; // o mesmo mar nas duas medidas
  try {
  const m = new Mar('cidreira', C.cidreira.pequeno), p = new Prancha(m); p.velNado = v; p.rumo = Math.PI; // remando para o fundo
  const z0 = p.z; for (let i = 0; i < 360; i++) { m.passo?.(1 / 60); p.passo(1 / 60, { vira: 0, frente: 1, pulo: false }); }
  return Math.hypot(p.x, p.z - z0) / 6;
  } finally { Math.random = orig; }
}
test('nado mais rapido nas configuracoes rema mais rapido', () => {
  const a = rema(1), b = rema(2);
  console.log(`normal ${a.toFixed(2)} m/s, 2x ${b.toFixed(2)} m/s`); assert.ok(b > a * 1.4, `2x ${b.toFixed(2)} contra ${a.toFixed(2)} m/s`);
});
