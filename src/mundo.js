// Cenario das praias, montado a partir dos videos de drone. x: norte negativo, sul positivo; z: terra positiva.
import { malhaIlha } from './ilha.js';
import { C3, posto } from './coisas3d.js';
import { construcoes } from './praia.js';
import { curva, suave, mix } from './onda.js';
import { LUGAR, MEDIDO, morro, dadosDe, cobertura, areiaEm, faixaEm } from './lugares.js';

const MAT = { liso: 0, predio: 0.1, rocha: 0.2, areia: 0.3, mato: 0.4, luz: 0.5, laje: 0.6, calcada: 0.7, mosaico: 0.8 }; // laje: basalto; calcada: asfalto, cimento e ciclovia
export function gerador(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const uni = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

export class Malha {
  constructor(leve) { this.v = []; this.leve = leve; }
  junta(a) { for (let i = 0; i < a.length; i++) this.v.push(a[i]); } // malha pronta (muitos numeros: sem espalhar na chamada)
  tri(a, b, c, cor, m = 0) {
    let x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const l = Math.sqrt(x * x + y * y + z * z) || 1, v = this.v; x /= l; y /= l; z /= l;
    v.push(a[0], a[1], a[2], x, y, z, cor[0], cor[1], cor[2], m, b[0], b[1], b[2], x, y, z, cor[0], cor[1], cor[2], m, c[0], c[1], c[2], x, y, z, cor[0], cor[1], cor[2], m);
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
  // volume irregular: serve de pedra e de tufo de folhas
  bloco(x, y, z, rx, ry, rz, cor, mat, r, n = 6) {
    const o = r() * 6, an = [[0.0, 0.80], [0.42, 1.0], [0.80, 0.62]].map(([h, k]) => Array.from({ length: n }, (_, i) => { const a = o + i / n * 6.2832, j = k * (0.78 + r() * 0.42); return [x + Math.cos(a) * rx * j, y + (h + (r() - 0.5) * 0.16) * ry * 2, z + Math.sin(a) * rz * j]; })), t = [x + (r() - 0.5) * rx * 0.4, y + ry * 2, z];
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; for (let j = 0; j < 2; j++) this.quad(an[j][i], an[j + 1][i], an[j + 1][k], an[j][k], cor, mat); this.tri(an[2][i], t, an[2][k], cor, mat); }
  }
  arvore(x, y, z, h, r, cor) { // casuarina: tronco fino, copa alta e rala em tufos
    this.caixa(x, y, z, h * 0.035, h * 0.85, h * 0.035, [0.12, 0.085, 0.06]); const v = (r() - 0.35) * h * 0.10; // penteada pelo vento
    for (let k = 0; k < 5; k += this.leve ? 2 : 1) { const t = 0.26 + k * 0.155, R = h * (0.17 - Math.abs(k - 1.4) * 0.028); this.bloco(x + (r() - 0.5) * R * 1.3 + v * k * 0.4, y + h * t, z + (r() - 0.5) * R * 1.3, R * (0.8 + r() * 0.5), h * 0.10 * (0.8 + r() * 0.5), R * (0.8 + r() * 0.5), cor.map(c => c * (0.7 + r() * 0.7)), MAT.mato, r, this.leve ? 3 : 5); }
  }
  // Torre de basalto: cascas de colunas verticais, as de dentro mais altas, como na Guarita
  torreao(cx, cz, rx, rz, h, sem, cascas, larg = 2.6) {
    const r = gerador(sem);
    for (const [fr, fh, var_] of cascas) {
      const nc = Math.max(8, Math.round(6.2832 * Math.sqrt(rx * rz) * fr / larg)); let a0 = 0;
      for (let c = 0; c < nc; c++) {
        const a1 = c === nc - 1 ? 6.2832 : (c + 1 + (r() - 0.5) * 0.55) / nc * 6.2832, am = (a0 + a1) / 2, j = 1 + (r() - 0.5) * 0.10, topo = h * fh * (1 - var_ / 2 + r() * var_), cz2 = cz + rz * 0.05, cinza = 0.80 + r() * 0.42, cor = [0.335, 0.305, 0.258].map(v => v * cinza), tomba = 0.07 + r() * 0.035;
        const p = (a, k, t) => { const q = fr * j * k * (1 - t * tomba + (t < 0.12 ? (0.12 - t) * 0.5 : 0)); return [cx + Math.cos(a) * rx * q, t * topo - 1, cz2 + Math.sin(a) * rz * q]; };
        const niv = [0, 0.12, 0.38, 0.7, 1], q0 = 0.75 + r() * 0.2, d = r() < 0.4 ? 0.90 : 1; // algumas colunas tem um degrau quebrado
        for (let i = 0; i < 4; i++) { const t0 = niv[i], t1 = niv[i + 1], k = i > 2 ? d : 1; for (const [u, ku, v, kv] of [[a0, 0.93, am, 1], [am, 1, a1, 0.93]]) this.quad(p(u, ku * k, t0), p(u, ku * k, t1), p(v, kv * k, t1), p(v, kv * k, t0), cor, MAT.rocha); }
        const cimo = [cx + Math.cos(am) * rx * fr * 0.35, topo * (1 + 0.04 * q0) - 1, cz2 + Math.sin(am) * rz * fr * 0.35]; this.tri(p(a0, 0.93 * d, 1), cimo, p(am, d, 1), cor, MAT.rocha); this.tri(p(am, d, 1), cimo, p(a1, 0.93 * d, 1), cor, MAT.rocha); this.tri(p(a0, 0.93 * d, 1), [cx, topo - 1, cz2], cimo, cor, MAT.rocha); this.tri(p(a1, 0.93 * d, 1), cimo, [cx, topo - 1, cz2], cor, MAT.rocha);
        a0 = a1;
      }
    }
  }
  // superficie de alturas f(x,z) -> y com cor(x,y,z,ny) -> [r,g,b,mat]
  terreno(xs, zs, f, cor, zm = null) { // zm: onde fica cada linha em cada x (a malha acompanha a beira e a borda da areia)
    const Zs = xs.map(x => zs.map(z => zm ? zm(x, z) : z)), Y = xs.map((x, i) => Zs[i].map(z => f(x, z))), X = xs.length - 1, Z = zs.length - 1;
    const P = xs.map((x, i) => Zs[i].map((z, j) => { const i0 = Math.max(0, i - 1), i1 = Math.min(X, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(Z, j + 1), y = Y[i][j];
      const ax = [xs[i1] - xs[i0], Y[i1][j] - Y[i0][j], Zs[i1][j] - Zs[i0][j]], az = [0, Y[i][j1] - Y[i][j0], Zs[i][j1] - Zs[i][j0]], n = uni([ax[1] * az[2] - ax[2] * az[1], ax[2] * az[0] - ax[0] * az[2], ax[0] * az[1] - ax[1] * az[0]].map(v => -v));
      return [x, y, z, ...(n[1] < 0 ? n.map(v => -v) : n), ...cor(x, y, z, Math.abs(n[1]))]; }));
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const a = P[i][j], b = P[i][j + 1], c = P[i + 1][j + 1], d = P[i + 1][j]; for (const q of [a, b, c, a, c, d]) this.v.push(...q); }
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
    const cor = [0.135, 0.125, 0.115];
    for (let i = 0; i < n; i++) { for (let j = 0; j < k; j++) this.quad(anel(i, j), anel(i, j + 1), anel(i + 1, j + 1), anel(i + 1, j), cor, MAT.rocha); this.tri(anel(i, k), [cx, h * 1.04, cz + rz * 0.12], anel(i + 1, k), cor, MAT.rocha); }
  }
  pedras(x0, z0, x1, z1, n, larg, r, tam = 2.2) {
    for (let i = 0; i < n; i++) { const t = r(), s = tam * (0.35 + r() * r() * 1.1), x = mix(x0, x1, t) + (r() - 0.5) * larg, z = mix(z0, z1, t) + (r() - 0.5) * larg; this.bloco(x, -1.0, z, s * 0.9, 0.5 + s * 0.36, s * 0.7, [0.19, 0.145, 0.12].map(v => v * (0.7 + r() * 0.6)), MAT.liso, r); }
  }
  sol(x, y, z, cor, cor2, pano, tam, inc = 0, az = 0) { // pano com aba caida: gomos brancos, de duas cores, liso ou colorido; inc deita o cabo para o lado az
    const n = 8, B = [0.74, 0.72, 0.65], T = [[0.62, 0.05, 0.04], [0.68, 0.43, 0.04], [0.05, 0.32, 0.16], [0.04, 0.14, 0.45]], dx = Math.sin(inc) * Math.cos(az), dz = Math.sin(inc) * Math.sin(az), ci = Math.cos(inc);
    const p = (a, k, h) => { const ox = Math.cos(a) * k * tam, oz = Math.sin(a) * k * tam, d = ox * dx + oz * dz; return [x + ox + dx * h - dx * d * 0.5, y + h * ci - d * Math.sin(inc), z + oz + dz * h - dz * d * 0.5]; };
    this.caixa(x, y - 0.25, z, 0.04, 2.55 * ci, 0.04, [0.62, 0.61, 0.58], 0, 0, dx * 2.55, dz * 2.55);
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = a + 6.2832 / n, c = pano < 0.42 ? cor : pano < 0.68 ? (i % 2 ? cor : B) : pano < 0.86 ? (i % 2 ? cor : cor2) : T[i % 4]; this.tri(p(a, 0.62, 2.13), [x, y + 2.30, z], p(b, 0.62, 2.13), c); this.quad(p(a, 1.2, 1.82), p(a, 0.62, 2.13), p(b, 0.62, 2.13), p(b, 1.2, 1.82), c); this.quad(p(a, 1.21, 1.66), p(a, 1.2, 1.82), p(b, 1.2, 1.82), p(b, 1.21, 1.66), pano < 0.2 ? B : c); }
  }
  tenda(x, y, z, cor, g = 0) { // gazebo 3 x 3 m de polietileno: teto em piramide baixa, babado e quatro pernas finas abertas embaixo
    const c = Math.cos(g), s = Math.sin(g), P = (a, b, h) => [x + a * c + b * s, y + h, z - a * s + b * c], k = 1.45, f = 1.62, H = 2.05, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const sob = cor.map(v => v * 0.62), perna = cor.map(v => v * 0.85 + 0.02);
    q.forEach(([a, b], i) => {
      const [a2, b2] = q[(i + 1) % 4], pe = P(a * f, b * f, 0), topo = P(a * k, b * k, H); this.caixa(pe[0], y, pe[2], 0.04, H, 0.04, perna, 0, 0, topo[0] - pe[0], topo[2] - pe[2]);
      this.tri(P(a * k, b * k, H), P(0, 0, H + 0.62), P(a2 * k, b2 * k, H), cor); this.tri(P(a2 * k, b2 * k, H), P(0, 0, H + 0.62), P(a * k, b * k, H), sob);
      this.quad(P(a * k, b * k, H - 0.2), P(a * k, b * k, H), P(a2 * k, b2 * k, H), P(a2 * k, b2 * k, H - 0.2), cor); this.quad(P(a2 * k, b2 * k, H - 0.2), P(a2 * k, b2 * k, H), P(a * k, b * k, H), P(a * k, b * k, H - 0.2), sob);
    });
  }
  iglu(x, y, z, cor, g = 0) { // barraca de praia: meia cupula aberta para o mar
    const n = 9, m = 4, c = Math.cos(g), s = Math.sin(g), p = (i, j) => { const a = i / n * Math.PI, b = j / m * Math.PI / 2, u = Math.cos(a) * Math.cos(b) * 1.15, w = Math.sin(a) * Math.cos(b) * 1.05; return [x + u * c + w * s, y + Math.sin(b) * 1.05, z - u * s + w * c]; };
    const esc = cor.map(v => v * 0.55);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = (i + j) % 2 ? cor : esc; this.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), k); this.quad(p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), p(i, j), cor.map(v => v * 0.35)); }
    this.caixa(x, y + 0.005, z + 0.35 * c, 2.2, 0.02, 1.1, [0.32, 0.30, 0.27], 0, g);
  }
  bola(x, y, z, r, cor, cor2 = cor) { // gomos de duas cores
    const n = 6, m = 4, p = (i, j) => { const a = i / n * 6.2832, b = (j / m - 0.5) * Math.PI; return [x + Math.cos(a) * Math.cos(b) * r, y + r + Math.sin(b) * r, z + Math.sin(a) * Math.cos(b) * r]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) this.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), (i + j) % 2 ? cor : cor2);
  }
  anel(x, y, z, R, r, cor) { // boia deitada
    const n = 12, m = 5, p = (i, j) => { const a = i / n * 6.2832, b = j / m * 6.2832, k = R + Math.cos(b) * r; return [x + Math.cos(a) * k, y + r + Math.sin(b) * r, z + Math.sin(a) * k]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) this.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), j % 2 && i % 3 === 0 ? [0.75, 0.74, 0.7] : cor);
  }
  deitada(x, y, z, g, comp, larg, cor) { // prancha deitada na areia: contorno de bico fino e rabeta larga
    const c = Math.cos(g), s = Math.sin(g), q = (f, l) => [x + f * s + l * c, y + 0.035, z + f * c - l * s], n = 8, borda = [];
    for (let i = 0; i <= n; i++) { const f = -comp / 2 + comp * i / n, k = Math.sin(Math.PI * (0.08 + 0.84 * i / n)) ** 0.6 * larg / 2 * (i === n ? 0.25 : 1); borda.push([f, k]); }
    for (let i = 0; i < n; i++) { const [f0, k0] = borda[i], [f1, k1] = borda[i + 1]; this.quad(q(f0, -k0), q(f0, k0), q(f1, k1), q(f1, -k1), cor); this.quad(q(f0, -k0), q(f1, -k1), [...q(f1, -k1).slice(0, 1), y + 0.005, q(f1, -k1)[2]], [...q(f0, -k0).slice(0, 1), y + 0.005, q(f0, -k0)[2]], cor.map(v => v * 0.7)); }
  }
  rede(x, y, z, larg) { // rede de volei de praia, esticada no sentido do mar
    const A = [0.6, 0.6, 0.58], R = [0.05, 0.05, 0.06], W = [0.85, 0.84, 0.8];
    this.caixa(x, y, z - larg / 2, 0.07, 2.6, 0.07, A); this.caixa(x, y, z + larg / 2, 0.07, 2.6, 0.07, A);
    for (const o of [-0.01, 0.01]) { const a = [x + o, y + 1.62, z - larg / 2], b = [x + o, y + 2.36, z - larg / 2], c = [x + o, y + 2.36, z + larg / 2], d = [x + o, y + 1.62, z + larg / 2]; o < 0 ? this.quad(a, b, c, d, R) : this.quad(d, c, b, a, R); }
    this.caixa(x, y + 2.36, z, 0.03, 0.07, larg, W);
    for (const k of [-1, 1]) this.caixa(x + k * 8, y + 0.005, z, 0.05, 0.01, larg * 0.9, [0.1, 0.3, 0.55]);
  }
  cadeira(x, y, z, g, cor) { // cadeira de praia: tubo de aluminio e lona
    const c = Math.cos(g), s = Math.sin(g), p = (r, u, f) => [x - r * c + f * s, y + u, z + r * s + f * c], A = [0.55, 0.55, 0.54];
    const lona = (a, b) => this.quad(p(-0.25, ...a), p(-0.25, ...b), p(0.25, ...b), p(0.25, ...a), cor); lona([0.27, 0.36], [0.20, -0.14]); lona([0.20, -0.14], [0.78, -0.48]);
    const tubo = (a, b) => { const e = 0.016; this.quad([a[0], a[1] - e, a[2]], [a[0], a[1] + e, a[2]], [b[0], b[1] + e, b[2]], [b[0], b[1] - e, b[2]], A); };
    for (const l of [-0.27, 0.27]) { tubo(p(l, 0.0, 0.30), p(l, 0.46, -0.30)); tubo(p(l, 0.0, -0.34), p(l, 0.44, 0.22)); tubo(p(l, 0.45, 0.26), p(l, 0.47, -0.32)); tubo(p(l, 0.20, -0.14), p(l, 0.78, -0.48)); }
  }
  carro(x, y, z, r, g) { const c = [[0.55, 0.56, 0.58], [0.05, 0.05, 0.06], [0.38, 0.05, 0.04], [0.7, 0.7, 0.68], [0.06, 0.12, 0.25]][Math.floor(r() * 5)]; this.caixa(x, y + 0.25, z, 4.1, 0.65, 1.7, c, 0, g); this.caixa(x, y + 0.9, z, 2.2, 0.55, 1.5, [0.06, 0.07, 0.08], 0, g); }
}

const passos = (a, b, n, exp = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return (a + b) / 2 + Math.sign(t) * Math.abs(t) ** exp * (b - a) / 2; });
const ond = (x, z) => Math.sin(x * 0.061 + 1.3 * Math.sin(z * 0.05)) * 0.5 + Math.sin(x * 0.17 + z * 0.13) * 0.3 + Math.sin(z * 0.21 - x * 0.09) * 0.2;

export const soloDe = praia => {
  const dunaH = LUGAR[praia].duna;
  return (x, z) => {
    const l = z - curva(x); if (l < 0) return Math.max(-3, l * 0.03);
    const larg = areiaEm(praia, x), fx = faixaEm(praia, x); // largura medida no satelite naquele ponto da praia
    const duna = suave(larg, larg + 16, l) * (dunaH * (0.65 + 0.5 * ond(x, z))) * (1 - 0.65 * suave(larg + fx + 30, larg + fx + 60, l));
    const dunas = LUGAR[praia].dunas ? suave(larg + 20, larg + 140, l) * (1 - suave(larg + 380, larg + 520, l)) * 22 * (0.55 + 0.6 * ond(x * 0.35, z * 0.4)) : 0; // campo de dunas brancas
    return l * 0.028 * (1 - suave(larg, larg + 50, l) * 0.4) + duna + dunas;
  };
};

// guarda-sois, cadeiras e toalhas; cortes[i] diz onde acaba a barraca i, para a praia esvaziar aos poucos
// devolve a malha separada em trechos de 45 m: em cada um, primeiro os panos (vistos de longe) e depois cadeiras e tralhas (so de perto)
export function moveis(praia, tendas) {
  const solo = soloDe(praia), trechos = new Map(), v = [];
  for (const b of [...tendas].sort((p, q) => p.ordem - q.ordem)) {
    const k = Math.floor(b.x / 45); if (!trechos.has(k)) trechos.set(k, { x: (k + 0.5) * 45, partes: [new Malha(), new Malha()], cortes: [[], []], ini: [0, 0] });
    const q = trechos.get(k), z = b.l + curva(b.x), y = solo(b.x, z), [pano, m] = q.partes, chao = (x, l) => [x, solo(x, l + curva(x)), l + curva(x)];
    if (b.so === 'rede') pano.rede(b.x, y, z, 9);
    else if (b.so === 'bocha') for (const [x, l, c] of b.bolas) { const [a, h, w] = chao(x, l); m.bola(a, h, w, c ? 0.055 : 0.03, c || [0.85, 0.84, 0.8]); }
    else if (b.tenda) pano.tenda(b.x, y, z, b.cor, b.giro); else if (b.iglu) pano.iglu(b.x, y, z, b.cor, b.giro); else pano.sol(b.x, y, z, b.cor, b.cor2, b.pano, b.tam, b.inc, b.az);
    for (const [x, l, t, c] of b.mais || []) { const [a, h, w] = chao(x, l); if (t === 'fut') C3.bola_futebol ? m.junta(posto(C3.bola_futebol, a, h, w, x * 7)) : m.bola(a, h, w, 0.11, [0.85, 0.85, 0.82], [0.05, 0.05, 0.06]); else if (t === 'volei') C3.bola_volei ? m.junta(posto(C3.bola_volei, a, h, w, x * 7)) : m.bola(a, h, w, 0.105, [0.85, 0.80, 0.30], [0.10, 0.25, 0.60]); else if (t === 'prancha' && C3.prancha_areia) m.junta(posto(C3.prancha_areia, a, h, w, c[3])); else if (t === 'boia') m.anel(a, h, w, 0.28, 0.08, c); else if (t === 'balde') m.cilindro(a, h, w, 0.08, 0.1, 0.16, c, 0, 6); else m.deitada(a, h, w, c[3], t === 'body' ? 1.0 : 2.0, t === 'body' ? 0.5 : 0.52, c); }
    for (const [x, l, g, c] of b.cad) m.cadeira(x, solo(x, l + curva(x)), l + curva(x), g, c);
    for (const [x, l, c] of b.toa) { const tz = l + curva(x); m.caixa(x, solo(x, tz) + 0.005, tz, 0.95, 0.03, 1.95, c, 0, 0); m.caixa(x, solo(x, tz) + 0.012, tz, 0.95, 0.03, 0.16, [0.7, 0.68, 0.62]); m.caixa(x, solo(x, tz) + 0.012, tz + 0.7, 0.95, 0.03, 0.10, [0.7, 0.68, 0.62]); }
    if (!b.so) m.caixa(b.x - 0.5, y, z + 0.4, 0.42, 0.34, 0.30, b.ordem * 50 % 1 < 0.5 ? [0.04, 0.16, 0.42] : [0.5, 0.04, 0.03], 0, 0.4); if (!b.so) m.caixa(b.x - 0.5, y + 0.34, z + 0.4, 0.45, 0.05, 0.33, [0.72, 0.71, 0.67], 0, 0.4);
    q.partes.forEach((p, i) => q.cortes[i].push([p.v.length / 10, b.ordem]));
  }
  for (const q of trechos.values()) { q.partes.forEach((p, i) => { q.ini[i] = v.length / 10; for (const n of p.v) v.push(n); }); delete q.partes; }
  return { v, trechos: [...trechos.values()] };
}

export function construir(praia, leve = false) {
  const m = new Malha(leve), r = gerador(LUGAR[praia].semente);
  const AREIA = LUGAR[praia].cor, MATO = [0.092, 0.115, 0.045];
  const larg = LUGAR[praia].areia, solo = soloDe(praia); // larg: Torres e Cidreira, feitas a mao; as praias medidas usam areiaEm
  m.solo = solo; m.AREIA = MAT.areia; construcoes(m, praia, solo, curva);
  const cid = LUGAR[praia].cidade, urb = cid === 'arranha' || cid === 'predios' || cid === 'baixa', RESTINGA = [0.062, 0.084, 0.036];
  const fundoCor = (x, z, l, larg, fx) => { // o que fica atras da areia, como nas fotos de cada praia
    const o = ond(x * 3, z * 2);
    if (praia === 'praiagrande' && x > 230 && l < larg + 34) return [...[0.10, 0.16, 0.05].map(c => c * (0.85 + 0.3 * o)), MAT.mato]; // gramado do parque, perto do morro
    if (fx > 0 && l < larg + fx) return o > 0.25 ? [...AREIA.map(c => c * (0.97 + 0.06 * o)), MAT.areia] : [...RESTINGA.map(c => c * (0.9 + 0.3 * o)), MAT.mato]; // dunas medidas entre a areia e a avenida
    if (praia === 'camboriu') { const d = l - larg; // Av. Atlantica pelo Street View: calcadao de mosaico, ciclovia vermelha, avenida e a calcada dos predios
      if (d < 9) return [0.62, 0.60, 0.56, MAT.mosaico]; if (d < 11.5) return [0.46, 0.12, 0.09, MAT.calcada]; if (d < 25) return [0.12, 0.12, 0.125, MAT.calcada]; return [...[0.40, 0.385, 0.36].map(c => c * (0.85 + 0.25 * o)), MAT.calcada]; }
    if (urb) { l -= fx; if (l < larg + 12) return [0.52, 0.50, 0.46, MAT.calcada]; if (l < larg + 26) return [0.13, 0.13, 0.135, MAT.calcada]; return [...[0.36, 0.345, 0.32].map(c => c * (0.82 + 0.3 * o)), MAT.calcada]; } // calcadao, avenida e quadras
    if (cid === 'vila') { const v = 0.35 + 0.3 * suave(-0.3, 0.6, ond(x * 0.6, z * 0.6)); return [...[0.40, 0.38, 0.34].map((c, i) => mix(RESTINGA[i] * 1.2, c * (0.85 + 0.2 * o), v)), MAT.calcada]; } // ruas e quintais
    if (LUGAR[praia].dunas && l < larg + 520) return [...AREIA.map(c => c * (1.04 + 0.05 * o)), MAT.areia]; // dunas da Joaquina
    if (cid) return o > 0.55 && l < larg + 60 ? [...AREIA.map(c => c * 0.92), MAT.areia] : [...RESTINGA.map(c => c * (0.85 + 0.3 * o)), MAT.mato]; // restinga com clareiras de areia
    return [...MATO.map((c, i) => c * (0.9 + 0.12 * o) + 0.02 * (i < 2)), MAT.mato];
  };
  const medido = !!MEDIDO[praia], reto = urb && medido; // na cidade a areia acaba reta no calcadao, como no satelite
  const cor = (x, y, z, ny) => { const l = z - curva(x), larg = areiaEm(praia, x), fx = faixaEm(praia, x), v = reto && !fx ? (l > larg + 0.15 ? 1 : 0) : suave(larg + 4, larg + 20, l + 9 * ond(x * 2.3, z * 2.1)); return v > 0.5 ? fundoCor(x, z, l, larg, fx) : [...AREIA, MAT.areia]; };
  const xs = passos(-3200, 3200, 90, 2.6);
  if (medido) { // linhas: na agua em metros da beira, na areia em fracao da largura medida, depois em metros da borda da areia
    const zs = [-62, -36, -14, -7, 0, 6, 13, 22, 32, 44, 56, 68, 78, 86, 92, 96, 100, 100.3, 103, 106, 109, 110.5, 111.5, 113, 116, 120, 126, 132, 144, 160, 190, 230, 290, 380, 520, 800, 1500];
    m.terreno(xs, zs, solo, cor, (x, z) => { const c = curva(x); if (z <= 0) return c + z; const w = areiaEm(praia, x) + faixaEm(praia, x); return z <= 100 ? c + z / 100 * w : c + w + (z - 100); });
  } else m.terreno(xs, [-62, -36, -14, -7, 0, 5, 11, 20, 32, 46, 58, 66, 74, 82, 90, 98, 108, 122, 140, 165, 200, 260, 380, 700, 1500], solo, cor);

  if (praia === 'torres') {
    const faixa = (a, b, k) => { const n = leve ? Math.ceil(k / 2) : k; return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); }, verde = (x, y, z, ny) => [...[0.080, 0.125, 0.032].map(c => c * (0.85 + 0.25 * ond(x * 4, z * 4))), ny < 0.62 ? MAT.rocha : MAT.mato];
    // Morro das Furnas: lombada verde continua, paredao baixo e uma ponta de pedra entrando no mar
    const furnas = (x, z) => { const borda = -34 + 9 * ond(x * 1.7, 3) - 26 * Math.exp(-(((x + 172) / 26) ** 2)), sobe = suave(borda, borda + 9, z) * 0.55 + suave(borda + 8, borda + 62, z) * 0.45, h = 24 * suave(-134, -205, x + 6 * ond(z, x)) * (1 - 0.35 * suave(-420, -560, x)) * sobe * (1 - suave(70, 165, z + 12 * ond(x, 9))); return Math.max(h * (0.90 + 0.12 * ond(x * 1.3, z * 1.6)) + 0.35 * ond(x * 6, z * 7) * Math.min(1, h / 4) - 0.6, solo(x, z) - 0.8); };
    m.terreno(faixa(-600, -122, 110), faixa(-72, 175, 62), furnas, (x, y, z, ny) => { const c = verde(x, y, z, ny); return c[3] === MAT.rocha || y < 4 ? [0.23, 0.185, 0.155, MAT.rocha] : c; });
    m.pedras(-190, -72, -128, -34, 80, 22, r, 3.0); m.pedras(-150, -45, -118, 12, 40, 12, r, 2.0);
    // Guarita: agulha estreita com encosta de mato atras e laje avermelhada na base
    m.torreao(96, 58, 21, 20, 3.6, 61, [[1, 1, 0.5]], 5); m.torreao(96, 62, 13.5, 13, 27, 8, [[1, 0.56, 0.26], [0.76, 0.80, 0.20], [0.50, 0.98, 0.14]], 2.4);
    m.terreno(faixa(68, 128, 30), faixa(56, 118, 31), (x, z) => solo(x, z) - 0.8 + 17 * Math.exp(-(((x - 97) / 13) ** 2)) * suave(56, 68, z) * (1 - suave(68, 112, z)) * (1 + 0.2 * ond(x * 5, z * 5)), verde);
    m.pedras(80, 38, 114, 44, 36, 12, r, 1.6);
    // Torre Sul: paredao largo, topo de mato e queda suave para a terra
    m.torreao(205, 78, 66, 56, 33, 5, [[1, 0.80, 0.18], [0.90, 0.97, 0.10]], 2.3);
    m.terreno(faixa(120, 290, 58), faixa(26, 220, 62), (x, z) => solo(x, z) - 0.8 + 34 * suave(1.0, 0.80, Math.hypot((x - 205) / 66, Math.min(0, z - 84) / 56)) * (1 - suave(100, 205, z + 10 * ond(x, z))) * (0.96 + 0.07 * ond(x * 3, z * 3)), verde);
    m.pedras(150, 14, 250, 8, 90, 16, r, 2.4);
    for (let i = 0; i < 26; i++) { const x = -900 - r() * 1500, z = 60 + r() * 520, h = 18 + r() * r() * 52; m.caixa(x, solo(x, z) - 1, z, 13 + r() * 12, h, 13 + r() * 10, [0.62, 0.60, 0.56].map(v => v * (0.75 + r() * 0.4)), MAT.predio, r() * 0.3); }
    m.morro(-640, 40, 90, 80, 34, 12, 0.5); m.cilindro(-640, 34, 52, 2.2, 1.6, 18, [0.72, 0.70, 0.66]); m.caixa(-640, 52, 52, 2.4, 2, 2.4, [1, 0.9, 0.7], MAT.luz); // Morro do Farol
    for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 900, z = 118 + r() * 130; m.arvore(x, solo(x, z) - 0.2, z, 7 + r() * 7, r, [0.045, 0.080, 0.030]); }
    for (let i = 0; i < 64; i++) { const x = -110 + i * 5.2 + r() * 3, z = 172 + 10 * Math.sin(x * 0.02) + r() * 5; m.arvore(x, solo(x, z) - 0.2, z, 9 + r() * 6, r, [0.042, 0.075, 0.030]); } // renque de casuarinas do parque
    malhaIlha(m, MAT); for (let i = 0; i < 24 * 6; i++) r();
  } else if (praia !== 'cidreira') { novas(m, praia, r, solo, leve); if (praia === 'praiagrande') praiaGrande(m, r, solo, leve); }
  else {
    plataforma(m, -118, r, solo);
    const fx = 330, fz = 250, fy = solo(fx, fz); // farol em espiral vermelha e branca
    for (let k = 0; k < 30; k++) m.cilindro(fx, fy + k, fz, 1.75 - k * 0.022, 1.73 - k * 0.022, 1, a => (((a + k * 0.115) % 0.5) + 0.5) % 0.5 < 0.25 ? [0.52, 0.03, 0.06] : [0.74, 0.72, 0.68], 0, 14);
    m.cilindro(fx, fy + 30, fz, 2, 2, 1.6, [0.52, 0.03, 0.06]); m.caixa(fx, fy + 31.6, fz, 1.6, 1.2, 1.6, [1, 0.9, 0.7], MAT.luz);
    for (let i = 0; i < 330; i++) { const x = (r() - 0.5) * 1900, f = Math.floor(r() * 7), z = larg + 44 + f * 24 + curva(x); if (Math.abs(x - fx) < 45 && Math.abs(z - fz) < 60) continue; m.casa(Math.round(x / 13) * 13, solo(x, z) - 0.2, z, r, r() < 0.5 ? 0 : 1.5708); }
    for (let i = 0; i < 12; i++) { const x = (r() - 0.5) * 1500, z = 190 + r() * 200; m.caixa(x, solo(x, z), z, 13, 9 + r() * 12, 11, [0.6, 0.57, 0.5], MAT.predio); }
    for (let i = 0; i < 130; i++) { const x = (r() - 0.5) * 1500, z = 125 + r() * 180; m.arvore(x, solo(x, z) - 0.2, z, 3 + r() * 5, r, [0.045, 0.08, 0.03]); }
    for (let i = 0; i < 15; i++) { const x = -90 + (i % 8) * 6.5 + r(), z = 56 + Math.floor(i / 8) * 9; m.carro(x, solo(x, z), z, r, 1.45 + r() * 0.2); }
    for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 1200, z = larg + 28; m.caixa(x, solo(x, z), z, 0.18, 7, 0.18, [0.3, 0.28, 0.25]); m.caixa(x, solo(x, z) + 7, z, 0.5, 0.2, 0.5, [1, 0.62, 0.28], MAT.luz); }
  }
  return m;
}

// Predios variados, pelas fotos de cada lugar: Torres e Capao com sacadas, base larga, ultimo andar recuado e caixa d'agua;
// Camboriu com torres altas e finas de vidro, algumas redondas, com coroa ou antena; Ingleses baixos, claros e de telhado de barro
const PALETAS = {
  predios: [[0.86, 0.85, 0.81], [0.84, 0.79, 0.66], [0.74, 0.67, 0.55], [0.80, 0.58, 0.47], [0.68, 0.44, 0.34], [0.63, 0.72, 0.78], [0.86, 0.79, 0.55], [0.60, 0.60, 0.58], [0.82, 0.83, 0.84], [0.33, 0.45, 0.48]],
  arranha: [[0.27, 0.39, 0.52], [0.29, 0.45, 0.44], [0.18, 0.22, 0.28], [0.86, 0.85, 0.82], [0.76, 0.69, 0.57], [0.70, 0.64, 0.52], [0.40, 0.52, 0.62], [0.88, 0.86, 0.80]],
  baixa: [[0.86, 0.85, 0.80], [0.82, 0.78, 0.70], [0.88, 0.84, 0.74], [0.76, 0.80, 0.82], [0.84, 0.74, 0.60], [0.80, 0.64, 0.52]],
};
const TELHAS = [[0.55, 0.20, 0.09], [0.62, 0.27, 0.11], [0.48, 0.15, 0.08]];
function predio(m, r, estilo, x, y, z, lx, h, lz, g = 0, leve = false, real = null) { // real: cor da fachada, telhado e cor do telhado do OpenStreetMap
  const P = PALETAS[estilo] || PALETAS.predios, sorteio = P[Math.floor(r() * P.length)].map(v => v * (0.92 + r() * 0.12)), cor = real?.cor || sorteio, claro = [0.88, 0.87, 0.84];
  if (real?.telha && estilo !== 'baixa' && h < 20) { m.caixa(x, y, z, lx, h, lz, cor, MAT.predio, g); m.telhado(x, y + h, z, lx + 0.8, 1.2 + Math.min(lx, lz) * 0.12, lz + 0.8, real.corTelha || TELHAS[Math.floor(r() * 3)], g); return; }
  const varanda = (y0, y1, ax, az, c) => { if (leve) return; for (let yy = y0 + 2.9; yy < y1 - 1; yy += 3) m.caixa(x, yy, z, ax + 1.5, 0.22, az + 1.5, c, MAT.liso, g); };
  if (estilo === 'baixa') {
    m.caixa(x, y, z, lx, h, lz, cor, MAT.predio, g); if (h > 6 && r() < 0.45) varanda(y, y + h, lx, lz, claro);
    if (real?.telha || r() < 0.7) m.telhado(x, y + h, z, lx + 0.8, 1.2 + lx * 0.06, lz + 0.8, real?.corTelha || TELHAS[Math.floor(r() * 3)], g); else m.caixa(x, y + h, z, lx * 0.3, 2.4, lz * 0.3, cor, MAT.liso, g);
    return;
  }
  let base = 0;
  if (h > 20 && r() < (estilo === 'arranha' ? 0.65 : 0.4)) { base = 6.5; m.caixa(x, y, z, lx * 1.3 + 2, base, lz * 1.3 + 2, r() < 0.5 ? [0.20, 0.25, 0.29] : [0.66, 0.64, 0.60], MAT.predio, g); } // embasamento de lojas e garagem
  if (estilo === 'arranha' && r() < 0.22) { // torre redonda
    const R = Math.min(lx, lz) / 2 + 1; m.cilindro(x, y + base, z, R, R, h - base, cor, MAT.predio, leve ? 10 : 18);
    if (!leve && r() < 0.5) for (let yy = y + base + 2.9; yy < y + h - 1; yy += 3) m.cilindro(x, yy, z, R + 0.9, R + 0.9, 0.22, claro, MAT.liso, 18);
    m.cilindro(x, y + h, z, R * 0.6, R * 0.25, 6 + r() * 10, cor, MAT.liso, 12); return;
  }
  const recuo = h > 15 && r() < 0.4 ? 6 : 0; // os dois ultimos andares mais estreitos
  m.caixa(x, y + base, z, lx, h - base - recuo, lz, cor, MAT.predio, g);
  if (r() < (estilo === 'arranha' ? 0.45 : 0.6)) varanda(y + base, y + h - recuo, lx, lz, r() < 0.7 ? claro : cor.map(v => v * 0.8));
  if (!leve && r() < 0.35) m.caixa(x, y + base, z, lx + 0.3, h - base - recuo, Math.max(2, lz * 0.22), P[Math.floor(r() * P.length)], MAT.predio, g); // faixa de outra cor na fachada
  if (recuo) m.caixa(x, y + h - recuo, z, lx * 0.72, recuo, lz * 0.72, cor, MAT.predio, g);
  if (estilo === 'arranha' && h > 90 && r() < 0.6) { // coroa: andares que afinam e antena
    m.caixa(x, y + h, z, lx * 0.55, 8 + r() * 10, lz * 0.55, cor, MAT.liso, g, 0, 0); m.cilindro(x, y + h + 8, z, 0.6, 0.15, 14 + r() * 22, [0.7, 0.7, 0.7], MAT.liso, 6);
  } else if (r() < 0.8) m.caixa(x + (r() - 0.5) * lx * 0.3, y + h, z + (r() - 0.5) * lz * 0.3, Math.max(3, lx * 0.3), 3.2, Math.max(3, lz * 0.25), cor.map(v => v * 0.9), MAT.liso, g); // caixa d'agua e casa de maquinas
}

function rodaGigante(m, x, y, z, leve) { // aro de 60 m de diametro com 36 cabines, eixo em duas pernas em A; de frente para a praia
  const R = 30, cy = y + 34, A = [0.88, 0.88, 0.86], N = leve ? 32 : 48;
  for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832, a1 = (i + 1) / N * 6.2832, xa = x + Math.cos(a0) * R, ya = cy + Math.sin(a0) * R, xb = x + Math.cos(a1) * R, yb = cy + Math.sin(a1) * R;
    const P = (a, r, dz) => [x + Math.cos(a) * r, cy + Math.sin(a) * r, z + dz];
    for (const dz of [-1.2, 1.2]) { const q = [P(a0, R - 0.35, dz), P(a1, R - 0.35, dz), P(a1, R + 0.35, dz), P(a0, R + 0.35, dz)]; m.quad(q[0], q[1], q[2], q[3], A); m.quad(q[3], q[2], q[1], q[0], A); } }
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, c = Math.cos(a), sn = Math.sin(a); for (let k = 1; k <= 6; k++) { const t = k / 6.5; m.caixa(x + c * R * t, cy + sn * R * t - 0.1, z, 0.25, 0.25, 0.25, A); } }
  for (let i = 0; i < 36; i += leve ? 2 : 1) { const a = i / 36 * 6.2832; m.caixa(x + Math.cos(a) * (R + 1.6), cy + Math.sin(a) * (R + 1.6) - 1.8, z, 2.2, 2.4, 2.2, [0.30, 0.45, 0.62], MAT.predio); }
  m.caixa(x, cy - 1, z, 2.6, 2.6, 4, [0.6, 0.6, 0.6]);
  for (const [dx, dz] of [[-9, -5], [9, -5], [-9, 5], [9, 5]]) m.caixa(x + dx, y, z + dz, 0.9, cy - y, 0.9, [0.8, 0.8, 0.78], 0, 0, -dx, -dz * 0.8);
  m.caixa(x, y, z, 40, 2.5, 22, [0.55, 0.53, 0.50], MAT.calcada); // base e estacao
}
function amendoeira(m, x, y, z, h, r) { // Terminalia: tronco curto e copa em andares horizontais, larga e achatada
  m.caixa(x, y, z, 0.35, h * 0.55, 0.35, [0.20, 0.15, 0.11]); const verde = [0.07 + r() * 0.03, 0.15 + r() * 0.04, 0.05];
  for (let k = 0; k < 3; k++) { const R = h * (0.58 - k * 0.14); for (let j = 0; j < (m.leve ? 2 : 4); j++) { const a = j * 1.7 + r() * 2, d = R * 0.35 * (j > 0); m.bloco(x + Math.cos(a) * d, y + h * (0.52 + k * 0.17), z + Math.sin(a) * d, R * (0.75 + r() * 0.3), h * 0.09, R * (0.7 + r() * 0.3), verde.map(c => c * (0.85 + k * 0.12 + r() * 0.1)), MAT.mato, r, 6); } }
}
function coqueiro(m, x, y, z, h, r) { // tronco fino e curvo, folhas compridas caindo em volta
  const ix = (r() - 0.5) * h * 0.12, iz = (r() - 0.5) * h * 0.12; m.caixa(x, y, z, 0.32, h, 0.32, [0.36, 0.30, 0.22], 0, 0, ix, iz);
  const tx = x + ix, tz = z + iz, ty = y + h, F = [0.10, 0.20, 0.06];
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.2832 + r(), c = Math.cos(a), sn = Math.sin(a); m.caixa(tx + c * 1.6, ty - 0.6, tz + sn * 1.6, 3.4, 0.08, 0.5, F, 0, -a, c * 0.0, 0); }
}
// Praias novas: morros do relevo real, predios do OpenStreetMap e uma cidade do tamanho de cada lugar
function novas(m, n, r, solo, leve) {
  const L = LUGAR[n], D = dadosDe(n), c = D.curva || [0, 0, 0, 0, -1, 1], ini = c[4] * 1000, fim = c[5] * 1000;
  const chao = (x, z) => Math.max(solo(x, z), morro(n, x, z)), frente = x => curva(x) + areiaEm(n, x) + faixaEm(n, x);
  const p = leve ? 60 : 40, xs = [], zs = []; for (let x = -3000; x <= 3000; x += p) xs.push(x); for (let z = -2500; z <= 2500; z += p) zs.push(z);
  const Y = xs.map(x => zs.map(z => morro(n, x, z))), MATA = [0.040, 0.082, 0.027], CAMPO = [0.11, 0.15, 0.055], RESTINGA_M = [0.065, 0.09, 0.04], BANHADO = [0.07, 0.095, 0.05], PEDRA = [0.20, 0.185, 0.165], DUNA = L.cor.map(v => v * 1.1);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const h = [Y[i][j], Y[i][j + 1], Y[i + 1][j + 1], Y[i + 1][j]]; if (Math.max(...h) <= 0) continue;
    const pt = (a, b, y) => [xs[a], y > 0 ? y : Math.min(solo(xs[a], zs[b]), 0) - 2.5, zs[b]];
    const A = pt(i, j, h[0]), B = pt(i, j + 1, h[1]), C = pt(i + 1, j + 1, h[2]), E = pt(i + 1, j, h[3]);
    const med = (A[1] + B[1] + C[1] + E[1]) / 4, dec = Math.hypot(A[1] + B[1] - C[1] - E[1], A[1] + E[1] - B[1] - C[1]) / (2 * p), v = 0.85 + 0.25 * ond(xs[i] * 0.05, zs[j] * 0.05);
    const cb = cobertura(n, xs[i] + p / 2, zs[j] + p / 2); // o que o OpenStreetMap diz que cobre o morro ali; sem dado, vale a inclinacao
    const [cor, mat] = dec > 0.8 || med < 4 || cb === 4 ? [PEDRA.map(k => k * v), MAT.rocha] : cb === 5 || (!cb && L.dunas && med < 60 && dec < 0.4) ? [DUNA, MAT.areia]
      : cb === 2 ? [CAMPO.map(k => k * v), MAT.mato] : cb === 3 ? [RESTINGA_M.map(k => k * v), MAT.mato] : cb === 6 ? [BANHADO.map(k => k * v), MAT.mato] : [MATA.map(k => k * v), MAT.mato];
    m.quad(A, B, C, E, cor, mat);
    if (!leve && Math.min(...h) <= 0 && zs[j] - curva(xs[i]) < 30 && r() < 0.5) m.pedras(xs[i], zs[j], xs[i] + p, zs[j] + p, 3, p * 0.6, r, 3.2); // pe do costao
  }
  // o que o OpenStreetMap marca como predio em cima da areia ou da duna medida e quiosque ou clube de praia: fica baixo
  const naAreia = b => b[1] - curva(b[0]) < areiaEm(n, b[0]) + faixaEm(n, b[0]) + 6, baixo = b => naAreia(b) ? [...b.slice(0, 4), Math.min(b[4], 4.5), ...b.slice(5)] : b;
  const alto_ = (D.predios || []).map(baixo), fr = (D.frente || []).map(baixo).filter(b => !alto_.some(q => Math.abs(q[0] - b[0]) < 8 && Math.abs(q[1] - b[1]) < 8)); // a frente real sem repetir as torres que ja tem altura
  const pr = [...alto_, ...fr], livre = (x, z, d) => morro(n, x, z) < 3 && !pr.some(q => Math.abs(q[0] - x) < d && Math.abs(q[1] - z) < d), k = leve ? 2 : 1, temFrente = (D.frente || []).length >= 10;
  const cidade = L.cidade, urbana = cidade === 'arranha' || cidade === 'predios' || cidade === 'baixa', baixa = cidade === 'baixa';
  const est = baixa ? 'baixa' : cidade === 'arranha' ? 'arranha' : 'predios';
  const bloco = (x, y, z, lx, h, lz, g = 0) => predio(m, r, est, x, y, z, lx, h, lz, g, leve);
  for (const [x, z, lx, lz, h, g] of alto_) bloco(x, chao(x, z) - 0.5, z, Math.max(lx, 5), baixa ? Math.min(h, 15) : h, Math.max(lz, 5), g);
  for (const [x, z, lx, lz, h, g, telha, cf, ct] of fr) predio(m, r, est, x, chao(x, z) - 0.5, z, Math.max(lx, 4), h, Math.max(lz, 4), g, leve, { telha, cor: cf || null, corTelha: ct || null });
  if (n === 'camboriu') { // calcadao: amendoeiras de copa em andares e coqueiros, entre os quiosques, como no Street View
    for (let x = ini - 250; x < fim + 250; x += (leve ? 18 : 9) + r() * 3) { const z = frente(x) + 2 + r() * 4, y = chao(x, z); if (r() < 0.12) continue;
      if (r() < 0.55) amendoeira(m, x, y, z, 6 + r() * 3, r); else coqueiro(m, x, y, z, 8 + r() * 5, r); }
    // Marcos nos lugares do OpenStreetMap: Ilha das Cabras, molhe do Pontal Norte e a roda-gigante de 65 m ao lado dele
    m.morro(-235, -622, 52, 98, 20, 7); m.pedras(-290, -720, -180, -510, leve ? 14 : 30, 14, r, 2.4);
    const MOLHE = [[-2083, -549], [-2059, -569], [-2027, -576], [-1938, -572], [-1899, -575], [-1887, -580], [-1843, -612], [-1830, -622]];
    for (let i = 0; i < MOLHE.length - 1; i++) { const [a, b] = MOLHE[i], [c, d] = MOLHE[i + 1], k = Math.ceil(Math.hypot(c - a, d - b) / 3); m.pedras(a, b, c, d, leve ? Math.ceil(k / 2) : k, 4, r, 2.2); }
    rodaGigante(m, -2056, Math.max(chao(-2056, -655), 1), -655, leve);
  }
  if (urbana) { // fileira da beira-mar, mais alta em Camboriu; atras, predios mais baixos
    const alto = cidade === 'arranha' ? [45, 240] : baixa ? [6, 16] : [12, 45], cheia = cidade === 'arranha' ? 0.97 : 0.85;
    if (!temFrente) for (let x = ini - 300; x < fim + 300; x += 24 + r() * 10) { const z = frente(x) + 38 + r() * 6; if (r() > cheia || !livre(x, z, 18)) continue; bloco(x, chao(x, z) - 0.5, z, 16 + r() * 10, mix(...alto, r() ** 1.5), 15 + r() * 9); }
    for (let i = 0; i < 170 / k; i++) { const x = mix(ini - 500, fim + 500, r()), z = frente(x) + 60 + r() * 520; if (!livre(x, z, 15)) continue; bloco(x, chao(x, z) - 0.5, z, 13 + r() * 10, cidade === 'arranha' ? 18 + r() * r() * 90 : baixa ? 5 + r() * 9 : 6 + r() * r() * 26, 13 + r() * 8); }
    for (let x = ini - 300; x < fim + 300; x += 32) { const z = frente(x) + 8; m.caixa(x, chao(x, z), z, 0.18, 7, 0.18, [0.3, 0.28, 0.25]); m.caixa(x, chao(x, z) + 7, z, 0.5, 0.2, 0.5, [1, 0.62, 0.28], MAT.luz); }
  }
  const casas = { baixa: 240, predios: 160, vila: 220, pouca: 55, pousadas: 80, joaquina: 14, arranha: 0 }[cidade] / k;
  for (let i = 0, tent = 0; i < casas && tent < casas * 12; tent++) {
    const x = mix(ini - 600, fim + 600, r()), z = frente(x) + (cidade === 'pousadas' ? 20 + r() * 700 : (urbana ? 120 : 16) + r() * (cidade === 'pouca' ? 260 : 420)), h = morro(n, x, z);
    if (cidade === 'pousadas' ? h < 10 || h > 95 : !livre(x, z, 14)) continue;
    m.casa(Math.round(x / 9) * 9, chao(x, z) - 0.3, z, r, r() < 0.5 ? 0 : 1.5708); i++;
  }
  if (cidade !== 'arranha') for (let i = 0; i < (urbana && !baixa ? 60 : 160) / k; i++) { // mata de restinga atras da areia
    const x = mix(ini - 700, fim + 700, r()), z = frente(x) + 8 + r() * 200; if (morro(n, x, z) > 3) continue; m.arvore(x, chao(x, z) - 0.2, z, 4 + r() * 6, r, [0.04, 0.085, 0.03]);
  }
  if (cidade === 'vila') for (let i = 0; i < 9; i++) { // baleeiras dos pescadores puxadas na areia
    const x = ini + 60 + i * 13 + r() * 5, z = curva(x) + 16 + r() * 8, y = solo(x, z), g = 1.4 + (r() - 0.5) * 0.4, cor = [[0.62, 0.06, 0.04], [0.05, 0.22, 0.45], [0.10, 0.36, 0.16], [0.72, 0.70, 0.64]][i % 4];
    m.caixa(x, y, z, 1.9, 0.75, 7.5, cor, 0, g, 0, 0); m.caixa(x, y + 0.75, z, 2.0, 0.12, 7.6, [0.74, 0.72, 0.66], 0, g); m.caixa(x, y + 0.85, z + 0.8, 1.2, 0.9, 1.6, [0.70, 0.68, 0.62], 0, g);
  }
  if (cidade === 'joaquina') { // restaurante e estacionamento no canto do costao
    const x = ini + 90, z = frente(x) + 20, y = chao(x, z); m.caixa(x, y - 0.3, z, 34, 4.2, 16, [0.70, 0.66, 0.58], MAT.predio); m.telhado(x, y + 3.9, z, 36, 2.2, 18, [0.36, 0.11, 0.055]);
    for (let i = 0; i < 24 / k; i++) { const cx = x + 40 + (i % 8) * 6, cz = z + Math.floor(i / 8) * 9 - 4; m.carro(cx, chao(cx, cz), cz, r, 1.57 + (r() - 0.5) * 0.2); }
  }
}

// Praia Grande de Torres, tudo do OpenStreetMap: as lajes de basalto no canto sul (entre a Praia Grande e a Prainha,
// no pe do Morro do Farol), o costao do farol, o Farol de Torres no alto e os Molhes do Mampituba no canto norte.
const LAJES_PG = [
  [[845, 7], [831, -30], [747, -77], [694, -75], [661, -72], [616, -69], [575, -61], [541, -52], [609, -23], [635, -25], [656, -15], [724, -9], [805, -10]],
  [[1499, -33], [1499, -88], [1457, -90], [1441, -101], [1403, -86], [1319, -83], [1206, -28], [1194, -7], [1231, -17], [1265, -26], [1311, -34], [1357, -34], [1430, -44], [1492, -38]]];
const dentroPoli = (P, x, z) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, e] = P[j]; if ((b > z) !== (e > z) && x < (c - a) * (z - b) / (e - b) + a) d = !d; } return d; };
function praiaGrande(m, r, solo, leve) {
  for (const P of LAJES_PG) { // lajes baixas e pretas, quebradas em blocos, que a mare cobre e descobre
    const xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), n = Math.round((x1 - x0) * (z1 - z0) / (leve ? 30 : 13));
    for (let i = 0, f = 0; i < n && f < n * 6; f++) { const x = mix(x0, x1, r()), z = mix(z0, z1, r()); if (!dentroPoli(P, x, z)) continue; i++; const s = 1.6 + r() * r() * 4.5, alto = Math.max(0, (z - z0) / (z1 - z0)), cor = r() < 0.12 + 0.18 * (1 - alto) ? [0.05, 0.055, 0.035] : r() < 0.55 * alto + 0.15 ? [0.12, 0.11, 0.098] : [0.07, 0.064, 0.058]; // basalto: preto molhado, cinza seco por cima, pouco limo
      m.bloco(x, Math.max(solo(x, z), -0.9) - 0.1, z, s * (1.2 + r() * 0.8), 0.35 + r() * 0.45, s * (0.6 + r() * 0.5), (k => cor.map(v => v * k))(0.8 + r() * 0.4), MAT.laje, r); }
  }
  // Paredao do Morro do Farol: basalto em camadas, quase vertical, virado para o mar, com grama em cima (fotos e Street View)
  for (let x = 1180; x <= 1540; x += leve ? 12 : 7) {
    let ze = -160; while (ze < 120 && morro('praiagrande', x, ze) < 4) ze += 2; if (ze >= 120) continue;
    const h = morro('praiagrande', x, ze + 30) - 1.2, dz = (r() - 0.5) * 3; if (h < 8) continue;
    for (let y = -2, c = 0; y < h; c++) { const a = Math.min(h - y, 3 + r() * 4), k = (0.75 + r() * 0.45) * (c % 2 ? 0.85 : 1), tom = [0.27 * k, 0.24 * k, 0.21 * k];
      m.caixa(x, y, ze + 13 + dz + c * 0.25, (leve ? 13 : 8) + r() * 2, a + 0.1, 28 - c * 0.5, tom, MAT.laje, (r() - 0.5) * 0.12); y += a; }
    m.caixa(x, h, ze + 14 + dz, (leve ? 13 : 8) + 1.5, 0.6, 27, [0.16, 0.24, 0.08], MAT.mato);
  }
  const fx = 1331, fz = 58, fy = Math.max(solo(fx, fz), morro('praiagrande', fx, fz)); // Farol de Torres: torre branca de 13 m no alto do morro
  m.cilindro(fx, fy - 0.5, fz, 2.0, 1.5, 13.5, [0.80, 0.79, 0.75], 0, 14); m.cilindro(fx, fy + 13, fz, 2.2, 2.2, 0.5, [0.62, 0.06, 0.05]); m.caixa(fx, fy + 13.5, fz, 1.5, 1.6, 1.5, [1, 0.9, 0.7], MAT.luz); m.cilindro(fx, fy + 15.1, fz, 1.6, 0.2, 1.2, [0.62, 0.06, 0.05]);
  m.caixa(fx - 7, fy - 0.5, fz + 4, 8, 3.2, 6, [0.78, 0.76, 0.70], MAT.predio); m.telhado(fx - 7, fy + 2.7, fz + 4, 9, 1.6, 7, [0.40, 0.12, 0.06]);
  const molhe = pts => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], L = Math.hypot(c - a, d - b), g = Math.atan2(c - a, d - b);
    m.caixa((a + c) / 2, -4, (b + d) / 2, 7, 7.0, L + 2, [0.30, 0.29, 0.27], MAT.rocha, g); m.pedras(a, b, c, d, Math.round(L / (leve ? 6 : 3)), 8, r, 3.2); } };
  // Molhes do Mampituba: na vida real a costa entra junto da barra do rio; no jogo a beira e reta, entao os molhes vem para ela,
  // com o mesmo comprimento e o mesmo angulo (uns 300 m mar adentro)
  const dz = curva(-800) + 25 - 292, mv = q => q.map(([x, z]) => [x, z + dz]);
  molhe(mv([[-1454, -13], [-1300, 183], [-1209, 279], [-1189, 292]])); molhe(mv([[-1460, 155], [-1385, 245]]));
  for (const [x, z] of mv([[-1457, -22], [-1455, 159]])) { m.cilindro(x, 2, z, 0.9, 0.8, 6, [0.78, 0.76, 0.72]); m.caixa(x, 8, z, 0.8, 0.8, 0.8, [1, 0.9, 0.7], MAT.luz); } // faroletes da barra
  malhaIlha(m, MAT);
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
  for (let i = 0; i < 48; i++) r(); // mantem o sorteio do resto da cidade; os pescadores estao em multidao.js
}
