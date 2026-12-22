// Cenario das praias, montado a partir dos videos de drone. x: norte negativo, sul positivo; z: terra positiva.
import { curva, suave, mix } from './onda.js';

const MAT = { liso: 0, predio: 0.1, rocha: 0.2, areia: 0.3, mato: 0.4, luz: 0.5 };
export function gerador(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cru = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const men = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const uni = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

export class Malha {
  constructor() { this.v = []; }
  tri(a, b, c, cor, m = 0, na, nb, nc) {
    const n = uni(cru(men(b, a), men(c, a)));
    [[a, na], [b, nb], [c, nc]].forEach(([p, k]) => this.v.push(...p, ...(k || n), cor[0], cor[1], cor[2], m));
  }
  quad(a, b, c, d, cor, m) { this.tri(a, b, c, cor, m); this.tri(a, c, d, cor, m); }
  // caixa com giro em y; topo pode ser menor (inc) para pilares inclinados
  caixa(x, y, z, lx, ly, lz, cor, m = 0, giro = 0, dxTopo = 0, dzTopo = 0) {
    const c = Math.cos(giro), s = Math.sin(giro), p = (u, v, w) => { const a = u * lx / 2 + (v ? dxTopo : 0), b = w * lz / 2 + (v ? dzTopo : 0); return [x + a * c + b * s, y + v * ly, z - a * s + b * c]; };
    const A = p(-1, 0, -1), B = p(1, 0, -1), C = p(1, 0, 1), D = p(-1, 0, 1), E = p(-1, 1, -1), F = p(1, 1, -1), G = p(1, 1, 1), H = p(-1, 1, 1);
    this.quad(A, E, F, B, cor, m); this.quad(C, G, H, D, cor, m); this.quad(B, F, G, C, cor, m); this.quad(D, H, E, A, cor, m); this.quad(E, H, G, F, cor, m === MAT.predio ? 0 : m);
  }
  telhado(x, y, z, lx, h, lz, cor, giro = 0) { // quatro aguas
    const c = Math.cos(giro), s = Math.sin(giro), p = (a, b) => [x + a * c + b * s, y, z - a * s + b * c], k = Math.max(0, lx - lz) / 2;
    const A = p(-lx / 2, -lz / 2), B = p(lx / 2, -lz / 2), C = p(lx / 2, lz / 2), D = p(-lx / 2, lz / 2), t = p(-k, 0), u = p(k, 0); t[1] = u[1] = y + h;
    this.quad(A, t, u, B, cor, 0); this.quad(C, u, t, D, cor, 0); this.tri(B, u, C, cor, 0); this.tri(D, t, A, cor, 0);
  }
  casa(x, y, z, r, giro) {
    const lx = 7 + r() * 5, lz = 6 + r() * 3, h = 2.8 + (r() < 0.22 ? 2.8 : 0), pared = [[0.72, 0.69, 0.62], [0.62, 0.55, 0.42], [0.55, 0.60, 0.62], [0.70, 0.52, 0.40], [0.42, 0.55, 0.60]][Math.floor(r() * 5)];
    this.caixa(x, y, z, lx, h, lz, pared, MAT.predio, giro);
    this.telhado(x, y + h, z, lx + 1, 1.7, lz + 1, r() < 0.58 ? [0.36, 0.11, 0.055] : [0.20, 0.20, 0.21], giro);
  }
  cilindro(x, y, z, r0, r1, h, cor, m = 0, n = 10) {
    const f = typeof cor === 'function' ? cor : () => cor;
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (t, r, u) => [x + Math.cos(t) * r, y + u * h, z + Math.sin(t) * r]; this.quad(p(a, r0, 0), p(a, r1, 1), p(b, r1, 1), p(b, r0, 0), f(i / n), m); this.tri(p(a, r1, 1), [x, y + h, z], p(b, r1, 1), f(i / n), m); }
  }
  arvore(x, y, z, h, r, cor) { // casuarinas e arbustos: copa de camadas irregulares
    this.caixa(x, y, z, h * 0.05, h * 0.4, h * 0.05, [0.12, 0.085, 0.06]);
    for (let k = 0; k < 3; k++) { const n = 6, R = h * (0.30 - k * 0.07), yy = y + h * (0.22 + k * 0.24), top = yy + h * 0.38, o = r() * 6; for (let i = 0; i < n; i++) { const a = o + i / n * 6.2832, b = o + (i + 1) / n * 6.2832; this.tri([x + Math.cos(a) * R, yy, z + Math.sin(a) * R], [x, top, z], [x + Math.cos(b) * R, yy, z + Math.sin(b) * R], cor, MAT.mato); } }
  }
  // superficie de alturas f(x,z) -> y com cor(x,y,z,ny) -> [r,g,b,mat]
  terreno(xs, zs, f, cor) {
    const N = (x, z) => uni([f(x - 0.5, z) - f(x + 0.5, z), 1, f(x, z - 0.5) - f(x, z + 0.5)]);
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const P = [[xs[i], zs[j]], [xs[i], zs[j + 1]], [xs[i + 1], zs[j + 1]], [xs[i + 1], zs[j]]].map(([x, z]) => { const y = f(x, z), n = N(x, z); return { p: [x, y, z], n, c: cor(x, y, z, n[1]) }; });
      for (const t of [[0, 1, 2], [0, 2, 3]]) for (const k of t) { const q = P[k]; this.v.push(...q.p, ...q.n, ...q.c); }
    }
  }
  // morro de basalto: paredao do lado do mar, encosta verde atras
  morro(cx, cz, rx, rz, h, sem, talude = 0.25) {
    const r = gerador(sem), n = 72, k = 16, jit = Array.from({ length: n + 1 }, () => r()); jit[n] = jit[0];
    const anel = (i, j) => {
      const a = i / n * 6.2832, t = j / k, terra = suave(-0.35, 0.75, Math.sin(a)); // sin>0: lado da terra
      const fora = 1 - t * mix(0.06, 0.62, Math.max(terra, talude)) + (t < 0.18 ? (0.18 - t) * 0.9 * (1 - terra) : 0), col = 1 + (jit[i] - 0.5) * 0.10 * (1 - terra * 0.6) + 0.05 * Math.sin(a * 5 + sem);
      const topo = h * (0.90 + 0.10 * Math.sin(a * 3 + sem) + (jit[i] - 0.5) * 0.10 * t);
      return [cx + Math.cos(a) * rx * fora * col, t * topo - 1, cz + Math.sin(a) * rz * fora * col];
    };
    const cor = [0.29, 0.275, 0.26];
    for (let i = 0; i < n; i++) { for (let j = 0; j < k; j++) this.quad(anel(i, j), anel(i, j + 1), anel(i + 1, j + 1), anel(i + 1, j), cor, MAT.rocha); this.tri(anel(i, k), [cx, h * 1.04, cz + rz * 0.12], anel(i + 1, k), cor, MAT.rocha); }
  }
  pedras(x0, z0, x1, z1, n, larg, r, tam = 2.2) {
    for (let i = 0; i < n; i++) { const t = r(), s = tam * (0.4 + r()), x = mix(x0, x1, t) + (r() - 0.5) * larg, z = mix(z0, z1, t) + (r() - 0.5) * larg; this.caixa(x, -1.2, z, s * 1.4, 1.2 + s * 0.6, s, [0.17, 0.12, 0.10].map(v => v * (0.7 + r() * 0.6)), 0, r() * 3, s * 0.2, s * 0.1); }
  }
  pessoa(x, y, z, r) { const c = [[0.7, 0.1, 0.08], [0.08, 0.25, 0.5], [0.75, 0.6, 0.1], [0.05, 0.05, 0.06]][Math.floor(r() * 4)]; this.caixa(x, y, z, 0.28, 0.8, 0.2, [0.36, 0.20, 0.13]); this.caixa(x, y + 0.75, z, 0.42, 0.62, 0.24, c); this.caixa(x, y + 1.42, z, 0.2, 0.24, 0.2, [0.36, 0.20, 0.13]); }
  sol(x, y, z, cor) { this.caixa(x, y, z, 0.05, 2, 0.05, [0.6, 0.6, 0.6]); for (let i = 0; i < 8; i++) { const a = i * 0.7854, b = a + 0.7854; this.tri([x + Math.cos(a) * 1.3, y + 1.85, z + Math.sin(a) * 1.3], [x, y + 2.3, z], [x + Math.cos(b) * 1.3, y + 1.85, z + Math.sin(b) * 1.3], i % 2 ? cor : [0.8, 0.78, 0.7]); } }
  carro(x, y, z, r, g) { const c = [[0.55, 0.56, 0.58], [0.05, 0.05, 0.06], [0.38, 0.05, 0.04], [0.7, 0.7, 0.68], [0.06, 0.12, 0.25]][Math.floor(r() * 5)]; this.caixa(x, y + 0.25, z, 4.1, 0.65, 1.7, c, 0, g); this.caixa(x, y + 0.9, z, 2.2, 0.55, 1.5, [0.06, 0.07, 0.08], 0, g); }
}

const passos = (a, b, n, exp = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return (a + b) / 2 + Math.sign(t) * Math.abs(t) ** exp * (b - a) / 2; });
const ond = (x, z) => Math.sin(x * 0.061 + 1.3 * Math.sin(z * 0.05)) * 0.5 + Math.sin(x * 0.17 + z * 0.13) * 0.3 + Math.sin(z * 0.21 - x * 0.09) * 0.2;

export function construir(praia) {
  const m = new Malha(), r = gerador(praia === 'torres' ? 51 : 97);
  const AREIA = praia === 'torres' ? [0.60, 0.50, 0.37] : [0.56, 0.51, 0.42], MATO = [0.105, 0.155, 0.045];
  const larg = praia === 'torres' ? 62 : 88, dunaH = praia === 'torres' ? 2.6 : 3.0;
  const solo = (x, z) => {
    const l = z - curva(x); if (l < 0) return Math.max(-3, l * 0.03);
    const duna = suave(larg, larg + 16, l) * (dunaH * (0.65 + 0.5 * ond(x, z))) * (1 - 0.65 * suave(larg + 30, larg + 60, l));
    return l * 0.028 * (1 - suave(larg, larg + 50, l) * 0.4) + duna;
  };
  m.solo = solo;
  const cor = (x, y, z, ny) => { const l = z - curva(x), v = suave(larg + 4, larg + 20, l + 9 * ond(x * 2.3, z * 2.1)); return v > 0.5 ? [...MATO.map((c, i) => c * (0.8 + 0.35 * ond(x * 3, z * 2)) + 0.02 * (i < 2)), MAT.mato] : [...AREIA, MAT.areia]; };
  const xs = passos(-3200, 3200, 90, 2.6), zs = [-14, -7, 0, 5, 11, 20, 32, 46, 58, 66, 74, 82, 90, 98, 108, 122, 140, 165, 200, 260, 380, 700, 1500];
  m.terreno(xs, zs.map(z => z), solo, cor);

  if (praia === 'torres') {
    m.morro(-245, 8, 120, 95, 24, 3, 0.55);           // Morro das Furnas: verde, com ponta de pedra no mar
    m.pedras(-190, -78, -128, -40, 90, 26, r, 3.4); m.pedras(-150, -45, -118, 12, 40, 14, r, 2.4);
    m.morro(96, 62, 17, 21, 27, 8, 0.12);             // Torre da Guarita
    m.pedras(82, 40, 112, 46, 34, 14, r, 2.0);
    m.morro(205, 78, 66, 62, 33, 5, 0.16);            // Torre Sul
    m.pedras(150, 12, 250, 4, 90, 18, r, 2.6);
    for (const [x, z] of [[-62, 57], [34, 60]]) guarita(m, x, solo(x, z), z, 'casa');
    for (let i = 0; i < 26; i++) { const x = -900 - r() * 1500, z = 60 + r() * 520, h = 18 + r() * r() * 52; m.caixa(x, solo(x, z) - 1, z, 13 + r() * 12, h, 13 + r() * 10, [0.62, 0.60, 0.56].map(v => v * (0.75 + r() * 0.4)), MAT.predio, r() * 0.3); }
    m.morro(-640, 40, 90, 80, 34, 12, 0.5); m.cilindro(-640, 34, 52, 2.2, 1.6, 18, [0.72, 0.70, 0.66]); m.caixa(-640, 52, 52, 2.4, 2, 2.4, [1, 0.9, 0.7], MAT.luz); // Morro do Farol
    for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 900, z = 118 + r() * 130; m.arvore(x, solo(x, z) - 0.2, z, 4 + r() * 7, r, [0.05, 0.085, 0.03]); }
    m.caixa(-900, -1, -1700, 210, 2.6, 60, [0.10, 0.095, 0.09]); m.pedras(-1000, -1700, -800, -1700, 24, 50, r, 7); // Ilha dos Lobos
  } else {
    plataforma(m, -118, r, solo);
    const fx = 330, fz = 250, fy = solo(fx, fz); // farol em espiral vermelha e branca
    for (let k = 0; k < 30; k++) m.cilindro(fx, fy + k, fz, 1.75 - k * 0.022, 1.73 - k * 0.022, 1, a => (((a + k * 0.115) % 0.5) + 0.5) % 0.5 < 0.25 ? [0.52, 0.03, 0.06] : [0.74, 0.72, 0.68], 0, 14);
    m.cilindro(fx, fy + 30, fz, 2, 2, 1.6, [0.52, 0.03, 0.06]); m.caixa(fx, fy + 31.6, fz, 1.6, 1.2, 1.6, [1, 0.9, 0.7], MAT.luz);
    for (let i = 0; i < 330; i++) { const x = (r() - 0.5) * 1900, f = Math.floor(r() * 7), z = larg + 44 + f * 24 + curva(x); if (Math.abs(x - fx) < 45 && Math.abs(z - fz) < 60) continue; m.casa(Math.round(x / 13) * 13, solo(x, z) - 0.2, z, r, r() < 0.5 ? 0 : 1.5708); }
    for (let i = 0; i < 12; i++) { const x = (r() - 0.5) * 1500, z = 190 + r() * 200; m.caixa(x, solo(x, z), z, 13, 9 + r() * 12, 11, [0.6, 0.57, 0.5], MAT.predio); }
    for (let i = 0; i < 130; i++) { const x = (r() - 0.5) * 1500, z = 125 + r() * 180; m.arvore(x, solo(x, z) - 0.2, z, 3 + r() * 5, r, [0.045, 0.08, 0.03]); }
    for (let i = 0; i < 15; i++) { const x = -90 + (i % 8) * 6.5 + r(), z = 56 + Math.floor(i / 8) * 9; m.carro(x, solo(x, z), z, r, 1.45 + r() * 0.2); }
    for (const x of [-190, 48, 250]) guarita(m, x, solo(x, 60), 60, 'torre');
    for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 1200, z = larg + 28; m.caixa(x, solo(x, z), z, 0.18, 7, 0.18, [0.3, 0.28, 0.25]); m.caixa(x, solo(x, z) + 7, z, 0.5, 0.2, 0.5, [1, 0.62, 0.28], MAT.luz); }
  }
  for (let i = 0; i < 34; i++) { const x = (r() - 0.45) * (praia === 'torres' ? 260 : 420), z = 16 + r() * 38 + curva(x), y = solo(x, z); r() < 0.45 ? m.sol(x, y, z, [[0.6, 0.06, 0.05], [0.05, 0.2, 0.5], [0.7, 0.45, 0.04]][Math.floor(r() * 3)]) : m.pessoa(x, y, z, r); }
  return m;
}

function guarita(m, x, y, z, tipo) {
  const V = [0.55, 0.035, 0.035], B = [0.78, 0.76, 0.70];
  if (tipo === 'casa') { m.caixa(x, y - 0.3, z, 4.2, 3, 3.4, B); m.caixa(x, y + 1.3, z - 1.72, 2.6, 1, 0.06, [0.06, 0.06, 0.07]); m.telhado(x, y + 2.7, z, 5.4, 1.5, 4.6, V); }
  else { for (const a of [-1, 1]) for (const b of [-1, 1]) m.caixa(x + a * 1.3, y - 0.2, z + b * 1.3, 0.16, 2.9, 0.16, V, 0, 0, -a * 0.3, -b * 0.3); m.caixa(x, y + 2.6, z, 2.4, 0.15, 2.4, V); m.caixa(x, y + 2.75, z + 0.3, 1.9, 1.7, 1.6, V); m.telhado(x, y + 4.45, z, 2.9, 0.7, 2.9, V); }
  m.caixa(x + 3.4, y, z - 2, 0.07, 4.2, 0.07, [0.7, 0.7, 0.7]); m.caixa(x + 3.95, y + 3.4, z - 2, 1.1, 0.75, 0.03, [0.75, 0.5, 0.02]);
}

// Comprimento estimado pelas imagens; a medida oficial nao foi encontrada.
export const PLAT = { x: -118, ini: 52, fim: -262, alto: 6.4 };
function plataforma(m, x, r, solo) {
  const C = [0.33, 0.30, 0.265], { ini, fim, alto } = PLAT;
  m.caixa(x, alto, (ini + fim) / 2, 5.2, 0.6, ini - fim, C); m.quad([x - 2.6, solo(x, ini + 34), ini + 34], [x - 2.6, alto + 0.6, ini], [x + 2.6, alto + 0.6, ini], [x + 2.6, solo(x, ini + 34), ini + 34], C);
  for (const s of [-1, 1]) { m.caixa(x + s * 2.5, alto + 1.45, (ini + fim) / 2, 0.12, 0.12, ini - fim, [0.55, 0.53, 0.47]); for (let z = fim; z < ini; z += 4) m.caixa(x + s * 2.5, alto + 0.6, z, 0.14, 0.9, 0.14, [0.55, 0.53, 0.47]); }
  const pil = (px, z) => { m.caixa(px, alto - 0.75, z, 6, 0.8, 1.3, C.map(v => v * 0.8)); for (const s of [-1, 1]) { m.caixa(px + s * 2.9, -4, z, 0.6, alto + 3.4, 0.6, C.map(v => v * 0.55), 0, 0, -s * 1.2, 0); m.caixa(px + s * 2.9, -4, z, 0.63, 4.9, 0.63, [0.05, 0.055, 0.04], 0, 0, -s * 0.6, 0); } };
  for (let z = ini - 6; z > fim; z -= 11) pil(x, z);
  m.caixa(x, alto, fim, 46, 0.6, 6, C); for (let i = -20; i <= 20; i += 8) pil(x + i, fim);
  for (const s of [-1, 1]) m.caixa(x, alto + 1.45, fim + s * 2.9, 46, 0.12, 0.12, [0.55, 0.53, 0.47]);
  const casinha = (z, l) => { m.caixa(x, alto + 0.6, z, 4, 2.5, l, [0.62, 0.52, 0.36], 0.1); m.telhado(x, alto + 3.1, z, 5.6, 1.5, l + 1.4, [0.42, 0.09, 0.04]); };
  casinha(fim, 5); casinha(fim + 34, 7); casinha(14, 8);
  for (let i = 0; i < 16; i++) m.pessoa(x + (r() < 0.5 ? -2 : 2), alto + 0.6, mix(fim, ini - 70, r()), r);
}
