// Ilha dos Lobos, em Torres: laje baixa de basalto, uns 2 m acima do mar. Lugar, tamanho e giro sairam do
// OpenStreetMap: 3,1 km da Guarita e 1,8 km da terra mais proxima,
// com lobos e leoes-marinhos descansando. O numero de animais e sorteado a cada visita.
import { V } from './gl.js';
import { clamp, mix } from './onda.js';

export const ILHA = { x: -2530, z: -1800, rx: 135, rz: 62, giro: -0.90 };
// A mesma ilha vista de cada praia de Torres: lugar e giro no sistema daquela praia (OpenStreetMap). frente: para onde a praia olha (graus)
// Na Guarita o sistema foi feito a mao e a frente (124) saiu de casar o rumo real da ilha (69 graus, 3,1 km); na Praia Grande, do contorno real.
const ILHAS = { torres: { x: -2530, z: -1800, giro: -0.90, frente: 124 }, praiagrande: { x: 38, z: -1935, giro: -0.77, frente: 127.6 } };
export const temIlha = p => !!ILHAS[p];
const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; let C = Math.cos(ILHA.giro), S = Math.sin(ILHA.giro);
export function ilhaPara(p) { const q = ILHAS[p]; if (!q || (q.x === ILHA.x && q.z === ILHA.z)) return; Object.assign(ILHA, q); C = Math.cos(q.giro); S = Math.sin(q.giro); X0 = ILHA.x - 129; Z0 = ILHA.z - 141; grade = null; }
// Ponto do sistema de uma praia para o de outra, passando pelo mundo real (leste, norte) a partir da ilha
const eixos = f => { const a = f * Math.PI / 180, n = [Math.sin(a), Math.cos(a)]; return { n, xd: [n[1], -n[0]] }; };
export function entrePraias(de, para, x, z) {
  const A = ILHAS[de], B = ILHAS[para], ea = eixos(A.frente), eb = eixos(B.frente), u = x - A.x, w = z - A.z;
  const e = ea.xd[0] * u - ea.n[0] * w, no = ea.xd[1] * u - ea.n[1] * w; // sistema da praia -> leste, norte
  return [B.x + e * eb.xd[0] + no * eb.xd[1], B.z - (e * eb.n[0] + no * eb.n[1])];
}
export const outrasPraiasDaIlha = p => Object.keys(ILHAS).filter(q => q !== p);
const sor = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = suave(0, 1, x - i), v = suave(0, 1, z - j); return mix(mix(sor(i, j), sor(i + 1, j), u), mix(sor(i, j + 1), sor(i + 1, j + 1), u), v); };
export const dentroIlha = (x, z) => { const a = x - ILHA.x, b = z - ILHA.z; return Math.hypot((a * C + b * S) / ILHA.rx, (-a * S + b * C) / ILHA.rz); };
// lajes da ilha: celulas de Voronoi tortas; sorteio da celula, distancia ate a fenda, distancia ate o centro e inclinacao
function bloco(x, z, s, sem) {
  const u = x / s + (ruido(x * 0.05 + sem, z * 0.05) - 0.5) * 0.9, v = z / s + (ruido(x * 0.05, z * 0.05 + sem) - 0.5) * 0.9, i = Math.floor(u), j = Math.floor(v); let d1 = 9, d2 = 9, id = 0, cx = 0, cz = 0;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const ci = i + a, cj = j + b, px = ci + 0.15 + 0.7 * sor(ci + sem, cj), pz = cj + 0.15 + 0.7 * sor(ci, cj + sem * 1.7), dd = Math.hypot(px - u, pz - v); if (dd < d1) { d2 = d1; d1 = dd; id = sor(ci * 1.3 + sem, cj * 0.7); cx = u - px; cz = v - pz; } else if (dd < d2) d2 = dd; }
  return { r: id, borda: d2 - d1, meio: d1, incl: (cx * Math.cos(id * 9) + cz * Math.sin(id * 9)) * (id - 0.3) };
}
// Pelas fotos: a ilha e rente a agua. Lajes em camadas, tortas e quebradas em degraus de palmo, no maximo 1,5 m acima do mar;
// o mar entra por canais e poças entre elas; por cima, algumas pedras redondas soltas
export function pedraSolta(x, z) { const B = bloco(x, z, 11, 37); return B.r > 0.86 && B.meio < 0.2 ? 1.0 * Math.sqrt(1 - (B.meio / 0.2) ** 2) * (0.6 + B.r * 0.5) : 0; }
export function alturaIlha(x, z) {
  const d = dentroIlha(x, z) + (ruido(x * 0.045, z * 0.045) - 0.5) * 0.55 + (ruido(x * 0.16 + 9, z * 0.16) - 0.5) * 0.18; if (d > 1.62) return -3;
  const G = bloco(x, z, 18, 3), M = bloco(x, z, 7, 11), Q = bloco(x, z, 3.4, 23), dentro = suave(1.18, 0.5, d);
  let h = -1.7 + 2.2 * dentro + (G.r - 0.45) * 0.7 * dentro + (M.r - 0.5) * 0.55;
  h = Math.floor(h / 0.45) * 0.45 + M.incl * 0.12 + G.incl * 0.1; // degraus das camadas, cada laje um pouco torta
  h -= 0.9 * (1 - suave(0, 0.07, G.borda)) + 0.3 * (1 - suave(0, 0.09, M.borda)) + 0.12 * (1 - suave(0, 0.12, Q.borda)); // canais entre as lajes grandes, degraus entre as medias
  if (Q.r < 0.13 && dentro > 0.45) h = Math.min(h, -0.18); // poça
  h = Math.min(h, 1.5) + pedraSolta(x, z) * suave(1.3, 0.9, d);
  if (d > 1.0 && M.r > 0.74) h = Math.max(h, -0.5 + (M.r - 0.74) * 4 * suave(0, 0.25, M.borda) - (d - 1.0) * 2.5); // pedras soltas na beira
  return h + (ruido(x * 0.7, z * 0.7) - 0.5) * 0.1;
}
// O chao desenhado, o que se pisa e a linha da agua saem da mesma grade: pe e pedra sempre combinam
const P = 1.0, NX = 259, NZ = 283; let X0 = ILHA.x - 129, Z0 = ILHA.z - 141, grade = null;
function pronta() {
  if (grade) return grade; const y = new Float32Array(NX * NZ), d = new Float32Array(NX * NZ), k = (i, j) => i * NZ + j;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) y[k(i, j)] = alturaIlha(X0 + i * P, Z0 + j * P);
  const longe = dentro => { // distancia ate a linha da agua, em duas passadas
    const e = Float32Array.from(y, v => (v > 0.05) === dentro ? 1e3 : 0), D = P * Math.SQRT2, ve = (i, j, a, b, c) => { if (a >= 0 && b >= 0 && a < NX && b < NZ) e[k(i, j)] = Math.min(e[k(i, j)], e[k(a, b)] + c); };
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { ve(i, j, i - 1, j, P); ve(i, j, i, j - 1, P); ve(i, j, i - 1, j - 1, D); ve(i, j, i - 1, j + 1, D); }
    for (let i = NX - 1; i >= 0; i--) for (let j = NZ - 1; j >= 0; j--) { ve(i, j, i + 1, j, P); ve(i, j, i, j + 1, P); ve(i, j, i + 1, j + 1, D); ve(i, j, i + 1, j - 1, D); }
    return e;
  }, fora = longe(false), dentro = longe(true); for (let i = 0; i < d.length; i++) d[i] = fora[i] - dentro[i];
  const margem = []; // onde a onda bate: ponto, para fora, e quanto pega de frente o mar aberto
  for (let i = 1; i < NX - 1; i++) for (let j = 1; j < NZ - 1; j++) { if (d[k(i, j)] < 0.5 || d[k(i, j)] > P * 1.2) continue; const a = d[k(i + 1, j)] - d[k(i - 1, j)], b = d[k(i, j + 1)] - d[k(i, j - 1)], l = Math.hypot(a, b) || 1; margem.push([X0 + i * P, Z0 + j * P, a / l, b / l, clamp(0.35 - 0.75 * b / l, 0.08, 1)]); }
  return grade = { y, d, margem, k };
}
export const mapaIlha = () => { const g = pronta(), v = new Float32Array(NX * NZ * 2); for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { v[(j * NX + i) * 2] = g.y[g.k(i, j)]; v[(j * NX + i) * 2 + 1] = g.d[g.k(i, j)]; } return { v, w: NX, h: NZ, area: [X0 - P / 2, Z0 - P / 2, 1 / (NX * P), 1 / (NZ * P)] }; };
export const margemIlha = () => pronta().margem;
export function chaoIlha(x, z) {
  const u = (x - X0) / P, w = (z - Z0) / P, i = Math.floor(u), j = Math.floor(w); if (!(i >= 0 && j >= 0 && i < NX - 1 && j < NZ - 1)) return -9;
  const { y, k } = pronta(), a = y[k(i, j)], b = y[k(i, j + 1)], c = y[k(i + 1, j + 1)], d = y[k(i + 1, j)], f = u - i, g = w - j; return g >= f ? a + (b - a) * g + (c - b) * f : a + (d - a) * f + (c - d) * g;
}
export function malhaIlha(m, MAT) {
  const { y, k } = pronta(), ponto = (i, j) => {
    const x = X0 + i * P, z = Z0 + j * P, h = y[k(i, j)], e = (a, b) => y[k(clamp(a, 0, NX - 1), clamp(b, 0, NZ - 1))], n = V.uni([(e(i - 1, j) - e(i + 1, j)) / (2 * P), 1, (e(i, j - 1) - e(i, j + 1)) / (2 * P)]);
    // cores das fotos: laje seca bege-acinzentada e ocre; limo verde-vivo e amarelo-oliva onde molha; marrom escuro rente a agua; branco no alto; pedra solta cinza
    const r = ruido(x * 0.13, z * 0.13), q = ruido(x * 0.9 + 5, z * 0.9), o = ruido(x * 0.05 + 3, z * 0.05);
    const seca = [0.27 + 0.07 * r, 0.24 + 0.05 * r - 0.04 * o, 0.20 - 0.05 * o], verde = [0.08, 0.15, 0.03], oliva = [0.25, 0.22, 0.07], molhada = [0.075, 0.062, 0.045], branca = [0.62, 0.60, 0.55], cinza = [0.27, 0.26, 0.24];
    const alga = verde.map((v, c) => mix(v, oliva[c], suave(0.35, 0.7, r + 0.3 * q))), limo = suave(-0.1, 0.15, h) * suave(1.05 + 0.4 * o, 0.45, h) * suave(0.62, 0.85, q * 0.55 + r * 0.6 + 0.25 * (1 - suave(0.1, 0.6, h)));
    const solta = suave(0.25, 0.6, pedraSolta(x, z)), alto = suave(1.0, 1.45, h) * suave(0.85, 0.97, n[1]) * suave(0.45, 0.7, r);
    let c = seca.map((v, i) => mix(mix(molhada[i], v, suave(-0.1, 0.6, h)), alga[i], limo * 0.9)); c = c.map((v, i) => mix(mix(v, branca[i], alto * 0.45), cinza[i], solta));
    return [x, h, z, ...n, ...c.map(v => v * (0.82 + 0.3 * q)), MAT.laje];
  }, feito = new Map(), pt = (i, j) => { const c = k(i, j); if (!feito.has(c)) feito.set(c, ponto(i, j)); return feito.get(c); };
  for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NZ - 1; j++) { if (Math.max(y[k(i, j)], y[k(i, j + 1)], y[k(i + 1, j + 1)], y[k(i + 1, j)]) < -1.9) continue; const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j); for (const q of [a, b, c, a, c, d]) m.v.push(...q); }
}

// ---- animais: corpo em aneis ao longo da espinha [frente, altura, largura, grossura]
const POSES = [
  [[-1.02, 0.07, 0.03, 0.02], [-0.85, 0.12, 0.10, 0.08], [-0.55, 0.22, 0.22, 0.20], [-0.15, 0.36, 0.31, 0.31], [0.16, 0.58, 0.31, 0.31], [0.30, 0.84, 0.23, 0.24], [0.37, 1.06, 0.16, 0.17], [0.44, 1.20, 0.13, 0.13], [0.56, 1.25, 0.09, 0.08], [0.66, 1.25, 0.035, 0.03]],
  [[-1.10, 0.07, 0.03, 0.02], [-0.90, 0.11, 0.10, 0.08], [-0.55, 0.20, 0.22, 0.18], [-0.10, 0.27, 0.32, 0.26], [0.35, 0.27, 0.30, 0.25], [0.66, 0.24, 0.21, 0.19], [0.86, 0.20, 0.15, 0.14], [1.00, 0.18, 0.12, 0.11], [1.13, 0.14, 0.08, 0.07], [1.22, 0.12, 0.03, 0.03]],
  [[-1.08, 0.07, 0.03, 0.02], [-0.88, 0.12, 0.10, 0.08], [-0.55, 0.21, 0.22, 0.19], [-0.10, 0.30, 0.32, 0.28], [0.30, 0.42, 0.30, 0.28], [0.54, 0.60, 0.21, 0.21], [0.68, 0.76, 0.15, 0.15], [0.80, 0.84, 0.12, 0.12], [0.93, 0.83, 0.08, 0.07], [1.02, 0.81, 0.03, 0.03]]];
export const PELOS = [[0.045, 0.036, 0.030], [0.20, 0.115, 0.055], [0.085, 0.045, 0.026]]; // lobo, leoa e leao-marinho com juba
export function malhaLobo(pose, pelo) {
  const v = [], E = POSES[pose], n = 10, juba = pelo === 2, an = E.map(([z, y, a, b], i) => {
    const p = E[Math.max(0, i - 1)], q = E[Math.min(E.length - 1, i + 1)], t = V.uni([0, q[1] - p[1], q[0] - p[0]]), cima = [0, t[2], -t[1]], k = juba && i > 2 && i < 7 ? 1.32 : 1, cl = juba && i > 3 && i < 7 ? 1.35 : i > 8 ? 0.5 : 1;
    return Array.from({ length: n }, (_, j) => { const g = j / n * 6.2832, c = Math.cos(g), s = Math.sin(g), N = V.uni([c / a, cima[1] * s / b, cima[2] * s / b]), barriga = 1 + 0.35 * clamp(-s, 0, 1); return [c * a * k, Math.max(0.0, y + cima[1] * s * b * k), z + cima[2] * s * b * k, ...N, ...PELOS[pelo].map(w => w * cl * barriga), 0]; });
  });
  for (let i = 0; i + 1 < an.length; i++) for (let j = 0; j < n; j++) { const a = an[i][j], b = an[i][(j + 1) % n], c = an[i + 1][(j + 1) % n], d = an[i + 1][j]; for (const q of [a, b, c, a, c, d]) v.push(...q); }
  const pa = (a, b, c, e) => { const N = V.uni(V.cru(V.men(b, a), V.men(c, a))), cor = PELOS[pelo].map(w => w * 0.6); for (const q of [a, b, c, b, e, c]) v.push(...q, ...N, ...cor, 0); }, o = E[4];
  for (const s of [-1, 1]) { pa([s * 0.22, o[1] - 0.10, o[0] + 0.12], [s * 0.24, o[1] - 0.16, o[0] - 0.16], [s * 0.52, 0.03, o[0] + 0.20], [s * 0.58, 0.02, o[0] - 0.08]); pa([s * 0.05, 0.10, -0.85], [s * 0.12, 0.10, -0.80], [s * 0.16, 0.02, -1.22], [s * 0.30, 0.02, -1.14]); }
  return v;
}
export function bando(sorte = Math.random) {
  const lista = [], n = 14 + Math.floor(sorte() * sorte() * 60), grupos = Array.from({ length: 4 }, () => [ILHA.x + (sorte() - 0.5) * 90, ILHA.z + (sorte() - 0.5) * 110]); // ficam juntos, em grupos
  for (let k = 0; k < 4000 && lista.length < n; k++) {
    const g = grupos[k % 4], a = sorte() * 6.2832, r = Math.sqrt(sorte()) * 15, x = g[0] + Math.cos(a) * r, z = g[1] + Math.sin(a) * r, y = chaoIlha(x, z); if (y < 0.9 || lista.some(l => Math.hypot(l.x - x, l.z - z) < 1.7)) continue;
    const pelo = sorte() < 0.45 ? 0 : sorte() < 0.72 ? 1 : 2; lista.push({ x, y: Math.max(y, chaoIlha(x + 0.6, z), chaoIlha(x - 0.6, z)) - 0.10, z, rumo: sorte() * 6.2832, pose: sorte() < 0.45 ? 0 : sorte() < 0.5 ? 1 : 2, pelo, esc: [0.80, 0.90, 1.18][pelo] * (0.88 + sorte() * 0.24), f: sorte() * 9 });
  }
  for (let i = 0; i < 6; i++) lista.push({ nada: 1, f: sorte() * 6.2832, r: 1.35 + sorte() * 0.35, v: (sorte() < 0.5 ? -1 : 1) * 0.012, pose: 0, pelo: i % 2, esc: 0.9 });
  return lista;
}
export function lugar(l, t, mar, eu) { // devolve [x, y, z, rumo, balanco]
  if (!l.nada && eu) { // quem chega perto e encarado: o bicho acordado vira devagar para olhar
    const dx = eu[0] - l.x, dz = eu[2] - l.z, D = Math.hypot(dx, dz), g = Math.atan2(dx, dz) - l.rumo, quer = D < 9 && l.pose !== 1 ? clamp(Math.atan2(Math.sin(g), Math.cos(g)), -1.3, 1.3) : 0, dt = clamp(t - (l.ta ?? t), 0, 0.1); l.ta = t; l.gi = mix(l.gi || 0, quer, 1 - Math.exp(-1.6 * dt));
  }
  if (!l.nada) return [l.x, l.y, l.z, l.rumo + (l.gi || 0) + (l.pose === 1 ? 0 : 0.10 * Math.sin(t * 0.5 + l.f) + 0.05 * Math.sin(t * 1.3 + l.f * 3)), l.pose === 0 ? 0.035 * Math.sin(t * 0.8 + l.f * 2) : 0];
  const a = l.f + t * l.v, u = Math.cos(a) * l.r * ILHA.rx, w = Math.sin(a) * l.r * ILHA.rz, x = ILHA.x + u * C - w * S, z = ILHA.z + u * S + w * C; return [x, mar.altura(x, z).y - 0.86 - 0.35 * Math.max(0, Math.sin(t * 0.35 + l.f * 5)) ** 3 * 2, z, Math.atan2(-Math.sin(a) * ILHA.rx * C - Math.cos(a) * ILHA.rz * S, -Math.sin(a) * ILHA.rx * S + Math.cos(a) * ILHA.rz * C) + (l.v < 0 ? Math.PI : 0), 0];
}
