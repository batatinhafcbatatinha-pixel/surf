// O que anda junto com a gente da praia: carga dos ambulantes, bolas dos jogos, raquete de frescobol, boias e pranchinhas.
// Cada malha fica no referencial da pessoa: pes na origem, z para a frente, x negativo do lado da mao 0.
import { Malha } from './mundo.js';
import { C3 } from './coisas3d.js';

const toldo = (m, x, y, z, r, a, b) => { for (let i = 0; i < 8; i++) { const p = k => [x + Math.cos(k / 8 * 6.2832) * r, y, z + Math.sin(k / 8 * 6.2832) * r]; m.tri(p(i), [x, y + 0.22, z], p(i + 1), i % 2 ? a : b); m.tri(p(i + 1), [x, y + 0.22, z], p(i), i % 2 ? a : b); } };
const carrinho = (m, corpo, faixa, a, b) => {
  const metal = [0.55, 0.55, 0.54], roda = [0.04, 0.04, 0.045];
  m.caixa(0, 0.28, 1.05, 0.75, 0.6, 0.55, corpo); m.caixa(0, 0.6, 1.05, 0.77, 0.08, 0.57, faixa);
  for (const k of [-1, 1]) { m.caixa(k * 0.41, 0.0, 1.05, 0.06, 0.3, 0.3, roda); m.caixa(k * 0.26, 0.9, 0.66, 0.03, 0.03, 0.34, metal); }
  m.caixa(0, 0.96, 0.49, 0.56, 0.03, 0.03, metal); m.caixa(0.3, 0.88, 1.25, 0.025, 1.1, 0.025, metal); toldo(m, 0.3, 1.95, 1.25, 0.62, a, b);
};

export function malhasCoisas() {
  const f = {}, nova = (k, faz) => { const m = new Malha(); faz(m); f[k] = m.v; };
  nova('isopor', m => { m.caixa(-0.36, 0.64, -0.05, 0.26, 0.32, 0.44, [0.80, 0.80, 0.78]); m.caixa(-0.36, 0.96, -0.05, 0.28, 0.05, 0.46, [0.08, 0.25, 0.60]); m.caixa(-0.30, 0.98, -0.05, 0.03, 0.5, 0.05, [0.06, 0.06, 0.07], 0, 0, 0.45, 0); });
  nova('sorvete', m => carrinho(m, [0.82, 0.81, 0.78], [0.75, 0.25, 0.45], [0.80, 0.78, 0.72], [0.72, 0.20, 0.42]));
  nova('churi', m => { carrinho(m, [0.30, 0.30, 0.32], [0.55, 0.06, 0.04], [0.80, 0.78, 0.72], [0.60, 0.05, 0.04]); m.caixa(0, 0.88, 1.05, 0.68, 0.03, 0.42, [0.04, 0.04, 0.04]); m.caixa(0, 0.86, 1.05, 0.6, 0.03, 0.34, [1.3, 0.38, 0.06]); for (let i = 0; i < 5; i++) m.caixa(-0.24 + i * 0.12, 0.915, 1.0, 0.035, 0.035, 0.22, [0.38, 0.16, 0.08]); });
  nova('queijo', m => { const x = -0.31, z = 0.04; m.cilindro(x, 0.48, z, 0.12, 0.13, 0.22, [0.50, 0.50, 0.50], 0, 8); m.cilindro(x, 0.70, z, 0.115, 0.115, 0.012, [1.2, 0.32, 0.05], 0, 8); m.caixa(x, 0.70, z, 0.01, 0.10, 0.20, [0.3, 0.3, 0.3]);
    for (let i = 0; i < 4; i++) { const a = i * 1.6, px = x + Math.cos(a) * 0.05, pz = z + Math.sin(a) * 0.05; m.caixa(px, 0.71, pz, 0.012, 0.24, 0.012, [0.62, 0.50, 0.32]); m.caixa(px, 0.86, pz, 0.04, 0.09, 0.04, [0.88, 0.76, 0.42]); } });
  nova('castanha', m => { m.caixa(0, 0.95, 0.40, 0.50, 0.07, 0.34, [0.42, 0.28, 0.13]); for (let i = 0; i < 6; i++) m.caixa(-0.16 + (i % 3) * 0.16, 1.0, 0.33 + Math.floor(i / 3) * 0.14, 0.07, 0.09, 0.07, i % 2 ? [0.82, 0.80, 0.72] : [0.50, 0.32, 0.16]); });
  nova('canga', m => { const x = -0.21, z = 0.06, palha = [0.70, 0.58, 0.35]; m.caixa(x, 0.3, z, 0.03, 2.4, 0.03, [0.45, 0.33, 0.20]); m.caixa(x - 0.4, 2.33, z, 0.8, 0.03, 0.03, [0.45, 0.33, 0.20]);
    [[0.75, 0.10, 0.35], [0.05, 0.45, 0.60], [0.85, 0.55, 0.05], [0.10, 0.50, 0.20]].forEach((c, i) => m.caixa(x - 0.28 - (i >> 1) * 0.36, 1.1, z + (i % 2 ? 0.03 : -0.03), 0.34, 1.22, 0.012, c));
    for (let i = 0; i < 4; i++) { m.cilindro(x, 2.70 + i * 0.07, z, 0.29, 0.29, 0.012, palha, 0, 10); m.cilindro(x, 2.71 + i * 0.07, z, 0.13, 0.12, 0.08, palha, 0, 8); } });
  nova('raquete', m => { const c = [0.55, 0.35, 0.18], n = 10, p = (i, k) => [Math.cos(i / n * 6.2832) * 0.14 * k, 0.16 + Math.sin(i / n * 6.2832) * 0.16 * k, 0.05]; for (let i = 0; i < n; i++) { m.tri([0, 0.16, 0.05], p(i, 1), p(i + 1, 1), c); m.tri([0, 0.16, 0.05], p(i + 1, 1), p(i, 1), c); } m.caixa(0, -0.04, 0.05, 0.03, 0.06, 0.025, c); });
  nova('bolaV', m => C3.bola_volei ? m.junta(C3.bola_volei) : m.bola(0, 0, 0, 0.105, [0.85, 0.80, 0.30], [0.10, 0.25, 0.60]));
  nova('bolaF', m => C3.bola_futebol ? m.junta(C3.bola_futebol) : m.bola(0, 0, 0, 0.11, [0.85, 0.85, 0.82], [0.05, 0.05, 0.06]));
  nova('bolinha', m => m.bola(0, 0, 0, 0.04, [0.80, 0.70, 0.06]));
  [[0.80, 0.30, 0.02], [0.80, 0.18, 0.40], [0.80, 0.66, 0.05], [0.05, 0.35, 0.70]].forEach((c, i) => nova('boia' + i, m => m.anel(0, 0, 0, 0.30, 0.09, c)));
  [[0.05, 0.30, 0.65], [0.75, 0.15, 0.20], [0.85, 0.70, 0.05]].forEach((c, i) => nova('body' + i, m => { const q = new Malha(); q.deitada(0, -0.035, 0.35, 0, 1.0, 0.5, c); m.v.push(...q.v); }));
  return f;
}
