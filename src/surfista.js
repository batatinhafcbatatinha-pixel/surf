// Corpo articulado: membros arredondados com cinematica inversa simples nos joelhos e cotovelos.
import { V, M } from './gl.js';
import { mix, clamp } from './onda.js';

const PELE = [0.42, 0.235, 0.15], NEO = [0.018, 0.02, 0.024], CAB = [0.03, 0.02, 0.014];

export function malhaMembro() { // eixo y de 0 a 1, raio 1, pontas redondas
  const v = [], n = 12, k = 10, p = (i, j) => { const a = i / n * 6.2832, t = j / k, r = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 5)), 0.5) * (1 - t * 0.20); return [Math.cos(a) * r, t, Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = p(i, j), b = p(i, j + 1), c = p(i + 1, j + 1), d = p(i + 1, j), nn = q => V.uni([q[0], (q[1] - 0.5) * 0.7, q[2]]); for (const q of [a, b, c, a, c, d]) v.push(...q, ...nn(q)); }
  return new Float32Array(v);
}
export function malhaPrancha() { // z para o bico; 1,85 m
  const v = [], n = 22, L = 1.85, sec = i => { const t = i / n, z = (t - 0.5) * L, w = 0.245 * Math.pow(Math.sin(Math.PI * clamp(0.13 + t * 0.87, 0, 1)), 0.62) * (t > 0.97 ? 0.35 : 1), rock = 0.13 * Math.pow(Math.max(0, t - 0.5) * 2, 2.4) + 0.045 * Math.pow(Math.max(0, 0.5 - t) * 2, 2); return { z, w, y: rock, e: 0.030 * Math.sin(Math.PI * clamp(t, 0.06, 0.95)) }; };
  const cor = t => t < 0.24 ? [0.50, 0.045, 0.03] : [0.80, 0.77, 0.68];
  const q = (a, b, c, d, C) => { const m = V.uni(V.cru(V.men(b, a), V.men(c, a))); for (const p of [a, b, c, a, c, d]) v.push(...p, ...m, ...C, 0); };
  for (let i = 0; i < n; i++) { const a = sec(i), b = sec(i + 1), C = cor(i / n); for (const s of [-1, 1]) { const f = (o, x, y) => [s * x * o.w, o.y + y * o.e, o.z], F = [[0, 1], [0.7, 0.8], [1, 0.1], [0.75, -0.75], [0, -1]]; for (let k = 0; k < 4; k++) { const A = f(a, ...F[k]), B = f(b, ...F[k]), D = f(b, ...F[k + 1]), E = f(a, ...F[k + 1]); s > 0 ? q(A, B, D, E, C) : q(A, E, D, B, C); } } }
  for (const x of [-0.12, 0, 0.12]) { const z = x ? -0.60 : -0.74; for (const s of [1, -1]) { const p = [[x, 0, z - 0.06], [x, 0, z + 0.06], [x, -0.13, z - 0.07]]; const m = [s, 0, 0]; for (const o of p) v.push(...o, ...m, 0.03, 0.03, 0.03, 0); } }
  return new Float32Array(v);
}

function dobra(a, b, l1, l2, para) { // junta do meio entre a e b
  const d = V.men(b, a), D = Math.min(Math.hypot(...d), (l1 + l2) * 0.999), u = V.uni(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = V.uni(V.men(para, V.vez(u, V.esc(para, u)))); return V.mais(V.mais(a, V.vez(u, x)), V.vez(p, h));
}

// Devolve a matriz da prancha e a lista de membros [a, b, raio, cor, achatado]
export function pose(s, t, mem) {
  const n = [s.s.nx, s.s.ny, s.s.nz], F0 = [Math.sin(s.rumo), 0, Math.cos(s.rumo)], ar = s.modo === 'ar';
  const cima = ar ? V.uni([s.vx * -0.02, 1, s.vz * -0.02]) : n; mem.n = V.uni(V.mix(mem.n || cima, cima, 0.25));
  let F = V.uni(V.men(F0, V.vez(mem.n, V.esc(F0, mem.n)))); if (ar) F = V.uni(V.mais(F, [0, clamp(s.vy * 0.10, -0.5, 0.5), 0]));
  let R = V.uni(V.cru(F, mem.n)); const lean = s.inclina * 0.62, c = Math.cos(lean), k = Math.sin(lean);
  let U = V.cru(R, F); const R2 = V.men(V.vez(R, c), V.vez(U, k)); U = V.uni(V.mais(V.vez(U, c), V.vez(R, k))); R = R2;
  const caldo = s.modo === 'caldo';
  const O = [s.x, s.y + 0.02 + Math.abs(lean) * 0.03, s.z], P = (r, u, f) => [O[0] + R[0] * r + U[0] * u + F[0] * f, O[1] + R[1] * r + U[1] * u + F[1] * f, O[2] + R[2] * r + U[2] * u + F[2] * f];
  const m = []; let prancha = M.base(V.vez(R, -1), U, F, O);
  const L = (a, b, r, cor, ach = 1) => m.push([a, b, r, cor, ach]);
  if (s.modo === 'remando' || caldo) {
    const g = caldo ? t * 5 : 0, sob = caldo ? 0.35 : 0, w = caldo ? (a, b, d) => { const cs = Math.cos(g), sn = Math.sin(g); return [s.x + a + 0.9 * sn * 0.3, s.y + sob + 0.1 + b * cs - d * sn * 0.6, s.z + b * sn * 0.6 + d * cs]; } : P;
    if (caldo) prancha = M.base([Math.cos(g * 0.7), 0, Math.sin(g * 0.7)], [0, 1, 0], [-Math.sin(g * 0.7), 0, Math.cos(g * 0.7)], [s.x + 1.5, s.y + 0.25 + 0.2 * Math.sin(g), s.z - 0.8]);
    const senta = !caldo && s.rema < 0.05 && Math.abs(s.vz) < 2.2 ? 1 : 0; mem.senta = mix(mem.senta || 0, senta, 0.06); const q = mem.senta;
    const hip = w(0, mix(0.14, 0.13, q), mix(-0.22, -0.18, q)), pei = w(0, mix(0.27, 0.58, q), mix(0.26, -0.10, q)), cab = w(0, mix(0.44, 0.84, q), mix(0.42, -0.06, q));
    L(hip, pei, 0.155, NEO, 0.7); L(V.mix(pei, hip, 0.05), V.mix(pei, cab, 0.6), 0.06, PELE); L(V.mais(cab, V.vez(U, -0.05)), V.mais(cab, V.vez(U, 0.06)), 0.092, PELE); L(V.mais(cab, V.vez(F, -0.018)), V.mais(V.mais(cab, V.vez(F, -0.022)), V.vez(U, 0.085)), 0.098, CAB);
    for (const d of [-1, 1]) {
      const f = s.remada * 1.25 + (d > 0 ? Math.PI : 0), om = w(d * 0.19, mix(0.27, 0.54, q), mix(0.26, -0.10, q));
      const mao = V.mix(w(d * 0.36, 0.10 + 0.30 * Math.max(-0.75, Math.sin(f)), 0.28 + 0.52 * Math.cos(f)), w(d * 0.26, 0.10, 0.12), q), cot = dobra(om, mao, 0.30, 0.29, V.mais(V.vez(U, 0.6), V.vez(R, d))); L(om, cot, 0.052, NEO); L(cot, mao, 0.042, PELE);
      const jo = V.mix(w(d * 0.10, 0.10, -0.62), w(d * 0.33, 0.06, 0.12), q), pe = V.mix(w(d * 0.11, 0.13, -1.02), w(d * 0.36, -0.34, 0.06), q); L(hip, jo, 0.082, NEO); L(jo, pe, 0.056, PELE);
    }
    return { prancha, membros: m };
  }
  const a = s.agacha, tub = clamp(s.tubo * 3, 0, 1), bal = Math.sin(t * 2.3) * 0.02, lad = -s.inclina;
  const peF = P(0.02, 0.05, 0.36), peT = P(-0.02, 0.05, -0.52), h = mix(0.74, 0.40, a) - tub * 0.05;
  const hip = P(-0.10 - 0.06 * a - lad * 0.05, h, -0.10 + bal), tr = [0.10 + 0.24 * a, 0.47 - 0.10 * a, 0.10 + 0.10 * a], pei = P(-0.10 + tr[0] - lad * 0.10, h + tr[1], -0.10 + tr[2]), cab = P(-0.05 + tr[0] * 1.35 - lad * 0.12, h + tr[1] + 0.22, 0.02 + tr[2]);
  for (const [p, d] of [[peF, 1], [peT, -1]]) { const q = V.mais(hip, V.vez(F, d * 0.09)), jo = dobra(q, V.mais(p, V.vez(U, 0.06)), 0.44, 0.44, V.mais(V.vez(R, 1), V.vez(F, d * 0.55))); L(q, jo, 0.086, NEO); L(jo, V.mais(p, V.vez(U, 0.04)), 0.058, PELE); L(V.mais(p, V.vez(R, -0.09)), V.mais(p, V.vez(R, 0.16)), 0.045, PELE, 0.8); }
  L(V.mais(hip, V.vez(U, -0.09)), V.mais(pei, V.vez(U, 0.06)), 0.155, NEO, 0.78); L(V.mix(pei, cab, 0.1), V.mix(pei, cab, 0.75), 0.055, PELE);
  L(V.mais(cab, V.vez(U, -0.05)), V.mais(cab, V.vez(U, 0.06)), 0.092, PELE); L(V.mais(cab, V.vez(R, -0.018)), V.mais(V.mais(cab, V.vez(R, -0.022)), V.vez(U, 0.085)), 0.098, CAB);
  const abre = ar ? 0.35 : 0;
  for (const d of [1, -1]) { // braco da frente aponta a linha; o de tras equilibra na curva
    const om = V.mais(pei, V.vez(F, d * 0.19)), r = 0.18 + (d > 0 ? s.inclina * 0.22 : -s.inclina * 0.30), up = 0.02 + abre + (d < 0 ? 0.20 * Math.abs(s.inclina) : -0.12 * a) + bal * 2;
    const mao = V.mais(om, V.mais(V.vez(F, d * (0.42 - 0.12 * a)), V.mais(V.vez(R, r), V.vez(U, up)))), cot = dobra(om, mao, 0.29, 0.28, V.mais(V.vez(U, -1), V.vez(R, -0.4))); L(om, cot, 0.053, NEO); L(cot, mao, 0.043, PELE);
  }
  return { prancha, membros: m };
}

export function matMembro(a, b, r, ach) {
  const e = V.vez(V.uni(V.men(b, a)), r * 0.62); a = V.men(a, e); b = V.mais(b, e); // pontas entram na junta
  const y = V.men(b, a), u = V.uni(y), x = V.uni(V.cru(Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u)), z = V.cru(x, u); return M.base(V.vez(x, r), y, V.vez(z, r * ach), a);
}
