// Praia em temporada: quem fica na areia, na beira e na agua. As poses ficam prontas numa textura;
// por quadro so se decide onde cada pessoa esta e qual malha usar, conforme a distancia.
import { LUGAR } from './lugares.js';
import { V } from './gl.js';
import { clamp, mix, curva } from './onda.js';
import { DADOS, PESSOAS, PERTO, N_OSSOS, esqueleto } from './gente.js';
import { gerador, soloDe, PLAT } from './mundo.js';
import { FEITOS, ocupado, ALTO_GUARITA } from './praia.js';

export const DENSIDADES = { vazia: 0, baixa: 0.05, media: 0.2, alta: 0.5, carnaval: 1 };
const Q = 16, ALT = 768, TAU = Math.PI * 2;
const lerp = (a, b, t) => V.mix(a, b, t), esp = p => [-p[0], p[1], p[2]];

// cada pose: u vai de 0 a 1 e fecha a volta. Medidas do adulto; [direita, cima, frente]
const base = { inc: 0, giro: 0, olha: [0, -0.05, 1], topo: null, joelho: [0.12, 0, 1], dirPe: [0.18, 0, 1], altoPe: [0, 1, 0], cot: [0.35, 0, -1], dirMao: [0.05, -1, 0.12], costas: [1, 0, 0.15], fecha: 0.35 };
const misturaPose = (A, B, k) => { const m = (a, b) => Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => m(v, b[i])) : typeof a === 'number' && typeof b === 'number' ? a + (b - a) * k : k < 0.5 ? a : b; const o = {}; for (const c of new Set([...Object.keys(A), ...Object.keys(B)])) o[c] = m(A[c], B[c]); return o; };
const POSES = {
  anda(u, k = 1) { const s = Math.sin(u * TAU), c = Math.cos(u * TAU); return { h: [0, 0.925 - 0.02 * k * Math.abs(s), 0], inc: 0.04 * k, giro: -0.10 * k * s, pes: [[0.09, 0.075 + 0.11 * k * Math.max(0, c), 0.30 * k * s], [0.09, 0.075 + 0.11 * k * Math.max(0, -c), -0.30 * k * s]], maos: [[0.27, 0.86, -0.24 * k * s + 0.04], [0.27, 0.86, 0.24 * k * s + 0.04]] }; },
  parado(u) { const s = Math.sin(u * TAU); return { h: [0.03 + 0.015 * s, 0.935, 0], inc: -0.02, giro: 0.08 * s, olha: [0.35 * s, -0.06, 1], pes: [[0.13, 0.075, 0.04], [0.15, 0.075, -0.05]], maos: [[0.29, 1.02, 0.02], [0.27, 0.85, 0.04]], cotR: [1, 0, -0.5] }; },
  solto(u) { const s = Math.sin(u * TAU); return { h: [-0.02 - 0.015 * s, 0.935, 0], giro: 0.06 * s, olha: [-0.4 * s, -0.04, 1], pes: [[0.12, 0.075, -0.04], [0.14, 0.075, 0.05]], maos: [[0.27, 0.84, 0.05], [0.27, 0.85, 0.02]] }; },
  conversa(u) { const s = Math.sin(u * TAU), c = Math.cos(u * 2 * TAU); return { h: [0.02 * s, 0.935, 0], giro: 0.10 * s, olha: [0.2 * s, 0, 1], pes: [[0.13, 0.075, 0.03], [0.14, 0.075, -0.05]], maos: [[0.22, 1.12 + 0.05 * c, 0.27 + 0.04 * s], [0.27, 0.86, 0.04]], dirMao: [0, 0.2, 1], cot: [0.5, -0.4, -0.8] }; },
  pesca(u) { const s = Math.sin(u * TAU); return { h: [0, 0.93, 0], inc: 0.05, pes: [[0.12, 0.075, 0.08], [0.14, 0.075, -0.08]], maos: [[0.12, 1.08 + 0.02 * s, 0.40], [0.10, 1.0 + 0.02 * s, 0.28]], dirMao: [-0.3, 0.1, 1], costas: [0.8, 0.5, 0], fecha: 1.1 }; },
  senta(u) { const s = Math.sin(u * TAU); return { h: [0, 0.33, -0.10], inc: -0.42, olha: [0.25 * s, -0.05, 1], pes: [[0.12, 0.075, 0.70], [0.16, 0.075, 0.62]], maos: [[0.20, 0.47, 0.24], [0.24, 0.50, 0.20 + 0.01 * s]], joelho: [0.15, 1, 0.4], dirMao: [-0.2, -0.25, 1], costas: [0.2, 1, 0.2], cot: [1, -0.3, -0.4] }; },
  toalha(u) { const s = Math.sin(u * TAU) * 0.004; return { h: [0, 0.115, 0], inc: -1.50, olha: [0.1, 1, 0.1], topo: [0, 0.15, -1], pes: [[0.13, 0.06, 0.85], [0.13, 0.06, 0.85]], dirPe: [0.45, 1, 0.35], altoPe: [0, 0.3, -1], joelho: [0.1, 1, 0], maos: [[0.33, 0.06 + s, -0.02], [0.33, 0.06 + s, -0.02]], dirMao: [0.1, 0, 1], costas: [0.3, 1, 0], cot: [1, 0.1, 0] }; },
  brucos(u) { const s = Math.sin(u * TAU) * 0.004; return { h: [0, 0.12 + s, 0], inc: 1.36, olha: [0.2, 0.25, 1], topo: [0, 1, 0.5], pes: [[0.12, 0.09, -0.86], [0.12, 0.09, -0.86]], dirPe: [0.1, -0.25, -1], altoPe: [0, -1, 0.2], joelho: [0.1, -1, 0], maos: [[0.10, 0.05, 0.74], [0.12, 0.05, 0.70]], dirMao: [-0.8, 0, 0.5], costas: [0, 1, 0], cot: [1, -0.6, 0.1] }; },
  cava(u) { const s = Math.sin(u * TAU); return { h: [0, 0.27, -0.12], inc: 0.55, olha: [0, -0.75, 1], pes: [[0.17, 0.075, 0.04], [0.17, 0.075, 0.02]], joelho: [0.5, 0.8, 1], maos: [[0.10, 0.16 + 0.10 * Math.max(0, s), 0.40 + 0.08 * s], [0.12, 0.16 + 0.10 * Math.max(0, -s), 0.40 - 0.08 * s]], dirMao: [-0.1, -0.8, 0.6], costas: [0.3, 0.6, 0.8], cot: [1, 0.2, -0.4], fecha: 0.7 }; },
  corre(u) { const s = Math.sin(u * TAU), c = Math.cos(u * TAU); return { h: [0, 0.90 + 0.035 * Math.cos(u * 2 * TAU), 0], inc: 0.16, giro: -0.2 * s, pes: [[0.07, 0.10 + 0.28 * Math.max(0, c), 0.40 * s - 0.04], [0.07, 0.10 + 0.28 * Math.max(0, -c), -0.40 * s - 0.04]], maos: [[0.24, 1.12 - 0.10 * s, 0.14 - 0.26 * s], [0.24, 1.12 + 0.10 * s, 0.14 + 0.26 * s]], dirMao: [-0.2, 0.5, 1], fecha: 0.8 }; },
  agua(u) { const s = Math.sin(u * TAU), c = Math.cos(u * TAU); return { h: [0.02 * s, 0.925 + 0.02 * c, 0], inc: 0.06 * s, giro: 0.22 * s, olha: [0.3 * s, 0, 1], pes: [[0.17, 0.075, 0.06], [0.17, 0.085, -0.08]], maos: [[0.46 + 0.05 * c, 1.03 + 0.05 * s, 0.22 + 0.14 * c], [0.46 - 0.05 * c, 1.03 - 0.05 * s, 0.22 - 0.14 * c]], dirMao: [0.5, -0.1, 1], costas: [0, 1, 0], cot: [0.8, -0.2, -0.8] }; },
  pula(u) { const j = Math.max(0, Math.sin(u * TAU)) ** 1.5, b = Math.max(0, -Math.sin(u * TAU)) ** 2; return { h: [0, 0.92 + 0.24 * j - 0.10 * b, 0], inc: 0.10 * b, olha: [0, 0.12, 1], pes: [[0.13, 0.075 + 0.26 * j, 0], [0.13, 0.075 + 0.22 * j, -0.10 * j]], maos: [[mix(0.40, 0.30, j), mix(1.02, 1.95, j), 0.15], [mix(0.40, 0.34, j), mix(1.02, 1.90, j), 0.12]], dirMao: [0.2, mix(-0.3, 1, j), 0.3], costas: [0.2, 0.3, -1], cot: [1, -0.1, -0.3] }; },
  nada(u) { const f = u * TAU, b = d => [0.26, 0.06 + 0.42 * Math.max(-0.8, Math.sin(f + d)), 0.52 + 0.55 * Math.cos(f + d)], w = Math.sin(f * 3); return { h: [0, -0.10, 0], inc: 1.44, giro: 0.35 * Math.sin(f), olha: [0.6 * Math.max(0, Math.sin(f)), -0.4, 1], topo: [0, 0.9, 0.9], pes: [[0.10, -0.12 + 0.09 * w, -0.84], [0.10, -0.12 - 0.09 * w, -0.84]], dirPe: [0, -0.2, -1], altoPe: [0, -1, 0.2], joelho: [0, -1, 0.1], maos: [b(Math.PI), b(0)], dirMao: [0, -0.3, 1], costas: [0.3, 1, 0], cot: [0.7, 1, -0.2], fecha: 0.1 }; },
  volei(u) { const j = u > 0.5 && u < 0.75 ? Math.sin((u - 0.5) * 4 * Math.PI) : 0; return { h: [0, 0.84 + 0.32 * j, 0.02], inc: 0.20 * (1 - j), olha: [0, 0.1 + 0.4 * j, 1], pes: [[0.19, 0.075 + 0.24 * j, 0.06], [0.19, 0.075 + 0.22 * j, -0.06]], joelho: [0.35, 0, 1], maos: [[mix(0.07, 0.24, j), mix(0.82, 2.05, j), mix(0.36, 0.12, j)], [mix(0.07, 0.30, j), mix(0.82, 1.95, j), mix(0.36, 0.10, j)]], dirMao: [0.1, mix(-0.4, 1, j), 0.4], costas: [0.2, 0.3, -1], cot: [1, -0.1, -0.3], fecha: 0.6 }; },
  fresco(u) { const a = Math.sin(u * TAU); return { h: [0, 0.90, 0], inc: 0.12, giro: 0.25 * a, olha: [0.1, 0.05, 1], pes: [[0.17, 0.075, 0.12], [0.17, 0.075, -0.12]], joelho: [0.25, 0, 1], maos: [[0.30, 1.28 + 0.10 * a, 0.24 + 0.30 * a], [0.24, 1.05, 0.18]], cot: [1, -0.2, -0.4], dirMao: [0, 0.5, 1], fecha: 1.0 }; },
  chuta(u) { const k = Math.max(0, Math.cos(u * TAU)) ** 6; return { h: [0, 0.93 - 0.04 * k, 0], inc: -0.06 * k, olha: [0, -0.15 + 0.45 * (1 - k), 1], pes: [[0.12, 0.075 + 0.34 * k, 0.26 * k], [0.14, 0.075, -0.04]], maos: [[0.36, 0.98 + 0.12 * k, 0.04], [0.36, 0.98, -0.02]], cot: [1, 0, -0.2] }; },
  bocha(u) { const a = Math.sin(u * TAU); return { h: [0, 0.70, 0.10], inc: 0.45, olha: [0, -0.15, 1], pes: [[0.15, 0.075, 0.45], [0.15, 0.075, -0.35]], joelho: [0.2, 0.3, 1], maos: [[0.24, 0.52 + 0.20 * a, 0.36 + 0.34 * a], [0.30, 0.95, 0.12]], dirMao: [0, -0.2, 1] }; },
  bandeja(u) { const w = POSES.anda(u, 0.75); return { ...w, maos: [[0.15, 1.00, 0.33], [0.15, 1.00, 0.33]], dirMao: [-0.2, 0, 1], cot: [1, -0.6, -0.2], fecha: 0.9 }; },
  vara(u) { const w = POSES.anda(u, 0.75); return { ...w, maos: [[0.21, 1.50, 0.06], w.maos[1]], cotR: [1, -0.4, 0.3], fecha: 1.1 }; },
  empurra(u) { const w = POSES.anda(u, 0.65); return { ...w, inc: 0.12, maos: [[0.24, 0.98, 0.46], [0.24, 0.98, 0.46]], dirMao: [0, 0, 1], fecha: 1.0 }; },
  balde(u) { const w = POSES.anda(u, 0.75); return { ...w, maos: [[0.31, 0.79, 0.04], w.maos[1]], dirMao: [0, -1, 0.1], fecha: 1.1 }; },
  boia(u) { const s = Math.sin(u * TAU); return { h: [0, 0.92 + 0.02 * s, 0], inc: 0.05, olha: [0.3 * s, 0, 1], pes: [[0.15, 0.13 + 0.06 * s, 0.10], [0.15, 0.13 - 0.06 * s, -0.08]], joelho: [0.3, 0, 1], maos: [[0.38, 1.02, 0.14], [0.38, 1.02, 0.06]], cot: [1, 0, -0.1], fecha: 0.8 }; },
  levanta(u) { const w = Math.min(1, u * Q / (Q - 1)), k = w * w * (3 - 2 * w); return misturaPose({ ...base, ...POSES.senta(0) }, { ...base, ...POSES.parado(0.25) }, k); },
  espera(u) { const s = Math.sin(u * TAU); return { h: [0, 0.14, -0.20], inc: -0.02, olha: [0.4 * s, 0, 1], pes: [[0.37, -0.34, 0.05 + 0.05 * s], [0.37, -0.34, 0.05 - 0.05 * s]], joelho: [0.4, 0.6, 1], dirPe: [0.1, -0.5, 1], maos: [[0.18, 0.21, 0.14], [0.18, 0.21, 0.14]], dirMao: [-0.2, -0.4, 1], costas: [0.2, 1, 0.1], cot: [1, 0.1, -0.5] }; },
};
const NOMES = Object.keys(POSES);

export function atlas() { // 768 linhas de pose e instante, em blocos de 69 colunas (23 ossos com 3 linhas de matriz)
  const tipos = DADOS.povo, col = Math.ceil(tipos.length * NOMES.length * Q / ALT), d = new Float32Array(col * ALT * N_OSSOS * 12); let n = 0;
  for (const tipo of tipos) {
    const J = DADOS.juntas[tipo], folga = J.jeito[1], e = J.coxaR[1] / 0.945, P = p => [-p[0] * e, p[1] * e, p[2] * e], D = p => V.uni([-p[0], p[1], p[2]]);
    for (const nome of NOMES) for (let i = 0; i < Q; i++) {
      const p = { ...base, ...POSES[nome](i / Q) }, c = Math.cos(p.inc), s = Math.sin(p.inc), cima = [0, c, s], g = p.giro, dir = [-Math.cos(g), 0, Math.sin(g)], lado = (v, l) => l ? esp(v) : v; // giro > 0: ombro direito para a frente
      esqueleto(J, { h: P(p.h), cimaH: V.uni(lerp([0, 1, 0], cima, Math.abs(p.inc) > 1 ? 1 : 0.6)), dirH: [-1, 0, 0], cimaP: cima, dirP: V.uni(dir), olha: D(p.olha), topo: V.uni(p.topo || lerp(cima, [0, 1, 0], 0.7)),
        pes: [0, 1].map(l => ({ alvo: P(lado([p.pes[l][0] + folga * 0.5, p.pes[l][1], p.pes[l][2]], l)), dir: D(lado(p.dirPe, l)), alto: D(lado(p.altoPe, l)), joelho: D(lado(p.joelho, l)) })),
        maos: [0, 1].map(l => ({ alvo: P(lado([p.maos[l][0] + folga, p.maos[l][1], p.maos[l][2] + (nome === 'senta' ? folga * 0.8 : 0)], l)), dir: D(lado(p.dirMao, l)), costas: D(lado(p.costas, l)), cotovelo: D(lado(!l && p.cotR || p.cot, l)), fecha: p.fecha })) }, d, ((n % ALT) * col + Math.floor(n / ALT)) * N_OSSOS * 12); n++;
    }
  }
  return { d, w: N_OSSOS * 3 * col, h: ALT };
}

const CORES = [[0.38, 0.03, 0.03], [0.02, 0.08, 0.28], [0.015, 0.016, 0.02], [0.52, 0.33, 0.05], [0.02, 0.22, 0.24], [0.50, 0.48, 0.44], [0.46, 0.07, 0.20], [0.04, 0.20, 0.07], [0.48, 0.15, 0.03], [0.03, 0.04, 0.09], [0.10, 0.24, 0.42], [0.16, 0.15, 0.14], [0.20, 0.06, 0.26], [0.45, 0.55, 0.05], [0.62, 0.62, 0.02], [0.70, 0.05, 0.28], [0.72, 0.20, 0.02]];
export const PANOS = [[0.62, 0.05, 0.04], [0.04, 0.14, 0.45], [0.03, 0.07, 0.24], [0.68, 0.43, 0.04], [0.05, 0.32, 0.16], [0.70, 0.68, 0.62], [0.66, 0.20, 0.03], [0.22, 0.09, 0.36], [0.10, 0.36, 0.52], [0.30, 0.45, 0.08], [0.62, 0.12, 0.25]];
// que corpos aparecem mais, e que tons de pele combinam com os tracos de cada um
const CORPOS = [[['h_medio', 26], ['h_forte', 14], ['h_magro', 19], ['h_barriga', 18], ['h_gordo', 9], ['h_idoso', 14]], [['m_media', 24], ['m_curvas', 22], ['m_magra', 19], ['m_gorda', 12], ['m_cheia', 14], ['m_idosa', 9]], [['c_claro', 45], ['c_negro', 28], ['c_cheio', 27]]];
const TONS = [[0, 1, 1, 0, 2, 3], [1, 2, 2, 3, 4, 3], [4, 5, 5, 6, 4]];
// como cada praia lota (fotos de Carnaval e Ano-Novo): conc junta a gente perto do centro e dos acessos, cheio poe mais familias,
// tenda e iglu sao as fracoes de tendas sanfonadas e barracas de praia, aluguel sao as fileiras de guarda-sol alugado
const AZUL = [0.04, 0.16, 0.48], AMAR = [0.72, 0.50, 0.04], VERM = [0.62, 0.06, 0.04];
export const LOTA = {
  praiagrande: { conc: 1.5, cheio: 1.35, tenda: 0.14, iglu: 0.10, volei: 2, bocha: 2, churi: 1.8, aluguel: [AMAR, VERM] }, // a praia mais cheia de Torres
  torres: { conc: 1.2, cheio: 1, tenda: 0.06, iglu: 0.10, bocha: 2, churi: 1.6 }, cidreira: { conc: 1.1, cheio: 1, tenda: 0.05, iglu: 0.16, bocha: 2, churi: 1.8 },
  capao: { conc: 1.0, cheio: 1.25, tenda: 0.20, iglu: 0.08, volei: 2, bocha: 2, churi: 1.6, aluguel: [VERM, AMAR] }, garopaba: { conc: 1.3, cheio: 1.1, tenda: 0.12, iglu: 0.05 },
  ferrugem: { conc: 2.0, cheio: 1.15, tenda: 0.08, iglu: 0.04 }, rosa: { conc: 1.7, cheio: 0.7, tenda: 0.10, iglu: 0.04 },
  ingleses: { conc: 1.2, cheio: 1.45, tenda: 0.16, iglu: 0.06, volei: 2, bocha: 1, churi: 1.3, aluguel: [AZUL, AMAR] }, // lotada de familias e argentinos
  joaquina: { conc: 1.5, cheio: 1.2, tenda: 0.12, iglu: 0.03, volei: 3, aluguel: [AZUL, AMAR, VERM] }, camboriu: { conc: 1.0, cheio: 1.35, tenda: 0.06, iglu: 0.02, volei: 2, aluguel: [AZUL] },
};
const IGLUS = [[0.05, 0.22, 0.45], [0.08, 0.32, 0.12], [0.62, 0.30, 0.04], [0.40, 0.40, 0.42], [0.50, 0.08, 0.10]], BOIAS = [[0.80, 0.30, 0.02], [0.80, 0.18, 0.40], [0.80, 0.66, 0.05], [0.05, 0.35, 0.70]];
const CENTRO = new Proxy({}, { get: (_, p) => LUGAR[p].centro }), LARG = new Proxy({}, { get: (_, p) => LUGAR[p].larg }), FUNDO = new Proxy({}, { get: (_, p) => LUGAR[p].fundo });
const livre = (praia, x) => praia !== 'cidreira' || Math.abs(x - PLAT.x) > 7;

// quem esta na praia, do mais certo de aparecer ao que so vem na praia lotada
export function povo(praia, dens, minimo = 0, semAgua = false) { // semAgua: temporal ou ressaca, ninguem entra no mar
  const r = gerador(praia === 'torres' ? 411 : praia === 'cidreira' ? 733 : LUGAR[praia].semente * 7), solo = soloDe(praia), L = LARG[praia], C = CENTRO[praia], g = [], barracas = [], um = a => a[Math.floor(r() * a.length)];
  const pesa = l => { let k = r() * l.reduce((s, a) => s + a[1], 0); return l.find(a => (k -= a[1]) < 0)[0]; };
  function nova(pose, tipo, x, l, rumo, mais = {}) {
    if (pose === 'parado') pose = um(['parado', 'solto', 'solto', 'conversa']); // tipo: 0 homem, 1 mulher, 2 crianca
    const t = tipo ?? (r() < 0.42 ? 0 : r() < 0.72 ? 1 : 2), corpo = pose === 'corre' && t < 2 ? 'h_medio' : pesa(CORPOS[t]), velho = corpo.endsWith('idoso') || corpo.endsWith('idosa'), traco = DADOS.juntas[corpo].jeito[0], pele = um(TONS[traco]);
    // cabelo = cor + 8 * estilo. cor: 0 preto, 1 e 2 castanho, 3 loiro, 4 descolorido, 5 grisalho, 6 ruivo; estilo: 0 raspado, 1 curto, 2 crespo, 3 comprido, 4 preso, 5 careca, 6 bone
    let c = pele > 3 ? pesa([[0, 80], [1, 20]]) : pele > 1 ? pesa([[0, 45], [1, 35], [2, 20]]) : pesa([[0, 15], [1, 35], [2, 30], [3, 17], [6, 3]]), e;
    if (t === 0) { e = velho || corpo === 'h_barriga' ? pesa([[5, 40], [1, 45], [0, 15]]) : pele > 3 ? pesa([[0, 55], [1, 20], [2, 25]]) : pesa([[1, 70], [0, 22], [2, 4], [3, 4]]); if (!velho && e < 2 && r() < 0.14) c = 4; if (r() < 0.24) e = 6; }
    else if (t === 1) { e = pele > 3 ? pesa([[2, 40], [3, 35], [4, 25]]) : pesa([[3, 62], [4, 30], [1, 8]]); if (!velho && r() < 0.16) c = um([3, 4, 6]); }
    else e = pele > 3 ? pesa([[0, 40], [2, 40], [4, 20]]) : pesa([[1, 60], [3, 25], [4, 15]]);
    if (velho && r() < 0.8) c = 5; if (t === 1 && r() < 0.08) e = 6;
    // roupa: 0 sunga, calcao ou bermuda (conforme o corte), 1 maio, 2 lycra e calcao, 3 camiseta e calcao, 4 roupa de borracha, 5 biquini, 6 biquini com short jeans
    const roupa = t === 0 ? (r() < 0.94 ? 0 : 3) : t === 1 ? pesa(velho ? [[1, 60], [5, 32], [3, 8]] : [[5, 78], [1, 11], [6, 8], [3, 3]]) : 2, corte = t === 0 && roupa === 0 ? pesa([[r() * 0.24, 24], [0.42 + r() * 0.2, 36], [0.72 + r() * 0.28, 40]]) : t === 1 ? (velho || corpo === 'm_gorda' ? 0.5 + r() * 0.5 : Math.pow(r(), 1.3)) : 0.6 + r() * 0.4;
    const p = { pose, tipo: t, corpo: DADOS.povo.indexOf(corpo), x, l, rumo, f: r(), vel: 0.8 + r() * 0.4, esc: t === 2 ? 0.80 + r() * 0.36 : 0.94 + r() * 0.11, pele, cab: c + 8 * e, longo: e === 3, cor: roupa === 0 && corte < 0.25 && r() < 0.5 ? [0.012, 0.013, 0.018] : um(CORES), roupa, corte, ordem: r(), ...mais }; g.push(p); const h = (p.f * 9301.7 + 0.37) % 1; if (pose === 'senta' && h < 0.5) { p.levanta = 70 + h * 260; p.empe = 7 + ((h * 31.3) % 1) * 18; p.poseEmPe = ['parado', 'solto', 'conversa'][Math.floor(((h * 57.1) % 1) * 3)]; } return p;
  }
  const T = LOTA[praia], cheio = T.cheio, M = L / 125, reserva = [], jogos = [], perto = (x, l, raio) => barracas.some(b => Math.abs(b.x - x) < 4 && Math.hypot(b.x - x, b.l - l) < Math.max(raio, b.raio)) || reserva.some(q => Math.hypot(q.x - x, q.l - l) < q.r + raio * 0.5);
  const lugar = (l0, l1, raio, abre = 0.8) => { for (let k = 0; k < 60; k++) { const x = C + (r() * 2 - 1) * L * abre, l = l0 + r() * (l1 - l0); if (!livre(praia, x) || ocupado(praia, x, l) || perto(x, l, raio)) continue; reserva.push({ x, l, r: raio }); return [x, l]; } return null; };
  // jogos primeiro, para abrir espaco na areia: volei no fofo, frescobol e altinha na areia molhada, bocha entre os dois
  for (let i = 0; i < (T.volei ?? 1); i++) { const s = lugar(18, FUNDO[praia] - 6, 9.5, 0.7); if (!s) continue; const [x, l] = s, ordem = 0.08 + r() * 0.5; barracas.push({ so: 'rede', x, l, ordem, raio: 0, cad: [], toa: [] });
    const g = { t: 'volei', x, l, ordem, passo: 0.31 }; jogos.push(g); for (const k of [-1, 1]) { nova('volei', r() < 0.6 ? 0 : 1, x + k * 3.0, l - 1.3, -k * Math.PI / 2, { ordem, fase: k < 0 ? 0.625 : 0.125, passo: 0.31 }); nova('solto', r() < 0.6 ? 0 : 1, x + k * 4.4, l + 1.7, -k * Math.PI / 2, { ordem }); } }
  for (let i = 0; i < Math.round(3 * M * cheio); i++) { const s = lugar(2, 8, 4.6); if (!s) continue; const [x, l] = s, ordem = r() * 0.7, t = r() < 0.7 ? 0 : 1; jogos.push({ t: 'fresco', x, l, ordem, passo: 0.62 });
    for (const k of [-1, 1]) nova('fresco', k < 0 ? t : (r() < 0.6 ? 0 : 1), x + k * 3.5, l + (r() - 0.5) * 0.4, -k * Math.PI / 2, { ordem, fase: k < 0 ? 0 : 0.5, passo: 0.62, raquete: 1 }); }
  for (let i = 0; i < Math.round(2 * M * cheio); i++) { const s = lugar(3, 9, 3.4); if (!s) continue; const [x, l] = s, ordem = r() * 0.8, n = 4 + (r() < 0.4 ? 1 : 0), passo = 1 / (n * 1.15); jogos.push({ t: 'altinha', x, l, ordem, passo, n });
    for (let k = 0; k < n; k++) { const a = k / n * TAU; nova('chuta', r() < 0.85 ? 0 : 2, x + Math.cos(a) * 2.2, l + Math.sin(a) * 2.2, Math.atan2(-Math.cos(a), -Math.sin(a)), { ordem, fase: (1 - k / n) % 1, passo }); } }
  for (let i = 0; i < (T.bocha ?? 1); i++) { const s = lugar(9, 16, 3.6); if (!s) continue; const [x, l] = s, ordem = r() * 0.7, bolas = [[x + 2.5, l + (r() - 0.5), 0]];
    for (let k = 0; k < 6; k++) bolas.push([x + 1.6 + r() * 1.8, l + (r() - 0.5) * 1.6, k % 2 ? [0.55, 0.06, 0.05] : [0.06, 0.30, 0.10]]); barracas.push({ so: 'bocha', x, l, ordem, raio: 0, cad: [], toa: [], bolas });
    nova('bocha', 0, x - 1.4, l, Math.PI / 2, { ordem }); for (let k = 0; k < 3; k++) nova(um(['parado', 'solto']), r() < 0.75 ? 0 : 1, x - 2.4 + (r() - 0.5) * 1.2, l + (k - 1) * 1.1, Math.PI / 2 + (r() - 0.5) * 0.8, { ordem }); }
  // fileiras de guarda-sol alugado, todos da mesma cor, perto do centro
  if (T.aluguel) for (let f = 0; f < 4; f++) for (let x = C - 0.45 * L; x < C + 0.45 * L; x += 3.3) { const l = 13 + f * 3.6; if (!livre(praia, x) || ocupado(praia, x, l) || perto(x, l, 2.3)) continue;
    const cor = T.aluguel[f % T.aluguel.length], ordem = r() * 0.75, b = { x, l, ordem, raio: 2.3, cor, cor2: cor, pano: 0.3, tam: 1.0, inc: r() * 0.05, az: r() * TAU, cad: [], toa: [] }; barracas.push(b);
    for (let k = 0; k < 2; k++) { const cx = x + (k - 0.5) * 0.86 + 0.2, cl = l - 0.6, gi = Math.PI + (r() - 0.5) * 0.3; b.cad.push([cx, cl, gi, cor]); if (r() < 0.75) nova('senta', r() < 0.5 ? 0 : 1, cx, cl, gi, { ordem }); } }
  for (let i = 0; i < 2600 * cheio; i++) { // familia: guarda-sol, tenda ou barraca, cadeiras viradas para o mar, toalha
    const u = r() * 2 - 1, x = C + Math.sign(u) * Math.abs(u) ** T.conc * L, l = 11 + Math.pow(r(), 1.15) * (FUNDO[praia] - 11), ordem = mix(r(), Math.abs(x - C) / L, 0.3), tenda = l > 16 && r() < T.tenda + T.iglu, iglu = false, raio = tenda ? 3.3 : iglu ? 2.2 : 2.5; if (!livre(praia, x) || ocupado(praia, x, l) || perto(x, l, raio)) continue;
    const b = { x, l, ordem, raio, tenda, iglu, giro: (r() - 0.5) * 0.6, cor: tenda ? um([[0.02, 0.022, 0.03], [0.02, 0.022, 0.03], [0.03, 0.07, 0.24], [0.60, 0.60, 0.58], [0.04, 0.20, 0.07], [0.42, 0.04, 0.04], [0.04, 0.15, 0.45]]) : iglu ? um(IGLUS) : um(PANOS), cor2: um(PANOS), pano: r(), tam: 0.9 + r() * 0.35, inc: Math.pow(r(), 1.4) * 0.32, az: r() * TAU, som: r() < 0.06, cad: [], toa: [], mais: [] }, n = iglu ? Math.floor(r() * 2) : 1 + Math.floor(r() * 2.4) + (tenda ? 1 : 0); barracas.push(b);
    for (let k = 0; k < n; k++) { const cx = x + (k - (n - 1) / 2) * 0.86 + 0.2, cl = l - (iglu ? 1.5 : 0.4) - r() * 0.5, gi = Math.PI + (r() - 0.5) * 0.5, c = um(PANOS); b.cad.push([cx, cl, gi, c]); if (r() < 0.72) nova('senta', r() < 0.5 ? 0 : 1, cx, cl, gi, { ordem }); }
    if (r() < (iglu ? 0.7 : 0.32)) { const tx = iglu ? x + (r() - 0.5) * 0.6 : x + (r() < 0.5 ? -1.6 : 1.6), tl = l - (iglu ? 0.2 : 0.9); b.toa.push([tx, tl, um(PANOS)]); if (r() < 0.8) nova(r() < 0.5 ? 'toalha' : 'brucos', r() < 0.4 ? 0 : 1, tx, tl, r() < 0.5 ? 0 : Math.PI, { ordem }); }
    if (r() < 0.45) nova('parado', null, x + (r() - 0.5) * 2.4, l - 1.3 - r() * 0.6, r() * TAU, { ordem }); if (r() < 0.25) { const kx = x + (r() - 0.5) * 2, kl = l - 1.4 - r() * 0.6; nova('cava', 2, kx, kl, r() * TAU, { ordem }); b.mais.push([kx + 0.4, kl - 0.3, 'balde', um(BOIAS)]); }
    if (r() < 0.10) b.mais.push([x + (r() - 0.5) * 3, l - 1.6 - r(), r() < 0.6 ? 'fut' : 'volei']);
    if (r() < 0.05) b.mais.push([x + 1.9, l + (r() - 0.5), 'prancha', [...um([[0.80, 0.79, 0.74], [0.75, 0.62, 0.20], [0.10, 0.35, 0.60], [0.70, 0.30, 0.10]]), Math.PI / 2 + (r() - 0.5) * 0.8]]);
    if (r() < 0.05) b.mais.push([x - 1.5, l - 1.2, 'body', [...um([[0.05, 0.30, 0.65], [0.75, 0.15, 0.20], [0.85, 0.70, 0.05]]), (r() - 0.5) * 1.2]]);
    if (r() < 0.06) b.mais.push([x - 1.2, l - 1.8, 'boia', um(BOIAS)]);
  }
  for (let i = 0; i < 150 * M; i++) nova('anda', null, C + (r() * 2 - 1) * L, 0.5 + r() * 9, 0, { anda: (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.4), L, C });
  for (let i = 0; i < 40 * M; i++) nova('corre', 2, C + (r() * 2 - 1) * L * 0.9, 0.5 + r() * 7, 0, { anda: (r() < 0.5 ? -1 : 1) * (2.0 + r() * 0.7), vai: 7 + r() * 9 });
  for (let i = 0; i < 100 * M; i++) nova(r() < 0.7 ? 'cava' : 'parado', 2, C + (r() * 2 - 1) * L * 0.95, 0.3 + r() * 4, r() * TAU);
  for (let i = 0; i < 170 * M; i++) nova('parado', r() < 0.5 ? 0 : 1, C + (r() * 2 - 1) * L, r() * 9, Math.PI * (r() < 0.6 ? 1 : 2 * r()) + (r() - 0.5));
  for (let i = 0; i < 560 * M * cheio; i++) { const t = r() < 0.42 ? 0 : r() < 0.62 ? 1 : 2, u = r() * 2 - 1, x = C + Math.sign(u) * Math.abs(u) ** Math.sqrt(T.conc) * L * 0.95; if (!livre(praia, x)) continue; const boia = t === 2 && r() < 0.3;
    nova(boia ? 'boia' : r() < 0.35 ? 'pula' : 'agua', t, x, t === 2 ? -2 - r() * 10 : -3 - Math.pow(r(), 1.6) * 40, (r() < 0.6 ? Math.PI : 0) + (r() - 0.5) * 2, { agua: 1, boia: boia ? 1 + Math.floor(r() * 4) : 0 }); }
  for (let i = 0; i < 30 * M * cheio; i++) { const x = C + (r() * 2 - 1) * L * 0.9; if (livre(praia, x)) nova('nada', 2, x, -3 - r() * 9, Math.PI + (r() - 0.5) * 1.2, { agua: 2, body: 1 + Math.floor(r() * 3), passo: 0.35 }); }
  // ambulantes de camiseta e bone, andando a praia toda: picole no isopor, sorvete e churipan no carrinho, queijo coalho, castanha, canga e chapeu
  const VENDE = [['isopor', 'anda', 25], ['sorvete', 'empurra', 11], ['churi', 'empurra', 9 * (T.churi || 0.6)], ['queijo', 'balde', 18], ['castanha', 'bandeja', 15], ['canga', 'vara', 20]];
  for (let i = 0; i < 18 * M * cheio; i++) { const [leva, pose] = pesa(VENDE.map(v => [v, v[2]])), p = nova(pose, r() < 0.85 ? 0 : 1, C, 6 + r() * (FUNDO[praia] * 0.75 - 6), 0, { anda: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.25), L: L * 0.95, C, leva, passo: 0.62, roupa: 3, corte: 0.8 }); p.cab = p.cab % 8 + 48; }
  for (let i = 0; i < 26 * M; i++) nova('nada', r() < 0.6 ? 0 : 1, C + (r() * 2 - 1) * L * 0.7, -22 - r() * 28, 0, { anda: (r() < 0.5 ? -1 : 1) * 0.7, vai: 14 + r() * 14, agua: 2 });
  g.sort((a, b) => a.ordem - b.ordem);
  PESSOAS.forEach((q, i) => { let n = 0; for (const p of g) if (p.corpo === DADOS.povo.indexOf(q.base) && !p.px && p.agua !== 3 && !p.leva && n++ % 2 === 0) Object.assign(p, q.fora, { px: i + 1, longo: !!q.fora.longo }); }); // metade de quem tem aquele corpo
  barracas.sort((a, b) => a.ordem - b.ordem);
  const vem = g.filter(p => p.ordem < dens), tendas = barracas.filter(b => b.ordem < dens), jogam = jogos.filter(j => j.ordem < dens);
  if (dens > 0) for (let i = 0, n = Math.round(2 + dens * 4); i < n; i++) { const p = nova('espera', r() < 0.75 ? 0 : 1, (i % 2 ? 1 : -1) * (14 + r() * 48), -LUGAR[praia].espera - r() * 26, Math.PI + (r() - 0.5) * 0.6, { agua: 3, roupa: 4, cor: [0.02, 0.022, 0.026], ordem: 0.01 }); vem.push(p); }
  // salva-vidas de regata amarela e calcao vermelho: um no alto da guarita e outros dois embaixo, como nas fotos
  if (dens > 0) for (const f of FEITOS[praia]) if (f.t === 'guarita') { const z = f.l + curva(f.x), sv = { roupa: 7, corte: 0.55, cor: [0.80, 0.50, 0.02], ordem: 0, px: 0 }, h = solo(f.x, z) + ALTO_GUARITA + 0.07; vem.push(nova('solto', 0, f.x - 0.5, z - 1.35, Math.PI, { ...sv, alto: h })); vem.push(nova('parado', 0, f.x + 1.6, f.l - 4.2, Math.PI + 0.3, sv), nova('solto', 1, f.x + 2.7, f.l - 4.0, Math.PI - 0.2, sv)); }
  if (dens > 0) for (const f of FEITOS[praia]) if (f.t !== 'guarita') vem.push(nova('conversa', f.x % 2 ? 0 : 1, f.x + 0.6, f.l - (f.t === 'quiosque' ? 2.4 : 2.0), Math.PI, { ordem: 0.05 }), nova('solto', 0, f.x + 1.2, f.l - (f.t === 'quiosque' ? 4.2 : 3.4), 0.2, { ordem: 0.05 }));
  if (praia === 'cidreira') for (let i = 0, n = Math.round(6 + dens * 22); i < n; i++) { const s = r() < 0.5 ? -1 : 1; vem.push(nova(r() < 0.65 ? 'pesca' : 'parado', r() < 0.75 ? 0 : 1, PLAT.x + s * 1.9, mix(PLAT.fim + 4, PLAT.ini - 60, r()), s * Math.PI / 2, { alto: PLAT.alto + 0.6, roupa: 3, corte: 0.8, ordem: r() * 0.9 })); }
  for (const p of [...vem, ...tendas, ...jogam]) { p.solo = solo; p.ordem /= Math.max(dens, 0.01); } return { gente: semAgua ? vem.filter(p => !p.agua) : vem, tendas, jogos: jogam };
}

// decide lugar, instante da pose e malha de cada um; devolve grupos [tipo][nivel] de 16 numeros por pessoa
const TAM = 16, NIVEIS = 5; let lotes = null, comPele = null, cabelos = null, quadro = 0;
// que malha de cabelo cada um usa: curto, crespo, comprido ou preso
const penteado = p => { const e = Math.floor(p.cab / 8); return PERTO.cabelos.indexOf(e === 1 ? (p.tipo === 1 ? 'bob02' : p.tipo === 2 ? 'short04' : ['short02', 'short03', 'short04'][Math.floor(p.f * 3)]) : e === 2 ? 'afro01' : e === 3 ? 'long01' : e === 4 ? 'ponytail01' : ''); }; const sombras = { d: new Float32Array(3000 * 5), n: 0 };
const poe = (g, l) => { if ((g.n + 1) * TAM > g.d.length) { const d = new Float32Array(g.d.length * 2); d.set(g.d); g.d = d; } g.d.set(l, TAM * g.n++); };
const mao = (p, u, x, y, z, r) => { const m = POSES[p.pose](u).maos[0], e = p.esc, c = Math.cos(r), s = Math.sin(r); return [x - c * m[0] * e + s * m[2] * e, y + m[1] * e, z + s * m[0] * e + c * m[2] * e]; }; // mao 0 no mundo
const parabola = (a, b, w, h) => [mix(a[0], b[0], w), mix(a[1], b[1], w) + 4 * h * w * (1 - w), mix(a[2], b[2], w)];
export function mover({ gente, tendas, jogos = [] }, t, mar, cam, frente, eu, ocupa, sol, perto = 7, meia = 9) {
  lotes ||= DADOS.povo.map(() => Array.from({ length: NIVEIS }, () => ({ d: new Float32Array(32 * TAM), n: 0 }))); quadro++; // niveis 0 a 3: corpo cada vez mais leve; 4: cabelo comprido
  cabelos ||= DADOS.povo.map(() => PERTO.cabelos.map(() => ({ d: new Float32Array(8 * TAM), n: 0 }))); for (const l of cabelos) for (const k of l) k.n = 0;
  comPele ||= PESSOAS.map(() => ({ d: new Float32Array(32 * TAM), n: 0 })); for (const k of comPele) k.n = 0;
  for (const l of lotes) for (const k of l) k.n = 0; sombras.n = 0; const pranchas = [], bate = [], coisas = [], toques = []; let roda = 0, musica = 1e9;
  const el = Math.max(0.16, sol[1]), cot = Math.min(3, Math.sqrt(1 - Math.min(1, el * el)) / el), sm = V.uni([-sol[0], 0, -sol[2]]), som = (x, y, z, a, b) => { if (sombras.n < 3000) sombras.d.set([x, y, z, a, b], 5 * sombras.n++); };
  for (let i = 0; i < gente.length; i++) {
    const p = gente[i];
    if (p.ordem > ocupa) continue;
    let x = p.x, l = p.l, rumo = p.rumo, pose = p.pose, quadroFixo = -1;
    if (p.levanta) { // ciclo: sentado, levanta (1,3 s), fica em pe, senta (1,3 s); em pe da um passo para a frente da cadeira
      const P = p.levanta, o = ((t + p.f * P) % P + P) % P, S = P - p.empe - 2.6, q = o - S;
      if (q > 0) { const w = q < 1.3 ? q / 1.3 : q < 1.3 + p.empe ? 1 : 1 - (q - 1.3 - p.empe) / 1.3; if (w < 1) { pose = 'levanta'; quadroFixo = w * Q; } else pose = p.poseEmPe; const d = 0.5 * Math.min(1, w); x += Math.sin(rumo) * d; l += Math.cos(rumo) * d; }
    }
    if (p.anda) { const v = p.vai || p.L, c = p.vai ? p.x : p.C, k = ((p.anda * t + p.f * 4 * v) % (4 * v) + 4 * v) % (4 * v), ida = k < 2 * v; x = c - v + (ida ? k : 4 * v - k); rumo = (ida ? 1 : -1) * Math.PI / 2 * Math.sign(p.anda); const volta = Math.min(k % (2 * v), 2 * v - k % (2 * v)) / Math.abs(p.anda); if (volta < 0.4) rumo *= Math.max(0.02, volta / 0.4); }
    let z = p.alto ? p.l : l + curva(x); const ex = x - eu[0], ez = z - eu[2], ed = Math.hypot(ex, ez), folga = p.agua === 3 ? 3 : p.agua ? 1.7 : 0.85; // da licenca para quem joga
    if (!p.alto && ed < folga * 2) { const k = Math.max(0, folga * (1 - ed / (folga * 2))) / Math.max(ed, 0.05); x += ex * k; z += ez * k; }
    const dx = x - cam[0], dz = z - cam[2], dist = Math.hypot(dx, dz); const fre = dx * frente[0] + dz * frente[2]; if (dist > 420 || dist > 6 && fre < -0.1 * dist || dist > 14 && Math.abs(dx * frente[2] - dz * frente[0]) > Math.max(0, fre) * meia + 6) continue;
    let y; const esc = p.esc;
    if (p.alto) y = p.alto; else if (p.agua) { if (p.s === undefined || dist < 25 || (i + quadro) % (dist < 70 ? 3 : 8) === 0) p.s = dist < 170 ? mar.altura(x, z).y : 0; const s = p.s, fundo = -mar.prof(Math.min(-0.1, z - curva(x))); y = p.boia ? s - 0.62 * esc : p.agua === 1 ? Math.max(fundo, s - (p.tipo === 2 ? 0.80 : 1.24) * esc) : s + 0.02; if (dist < 140) { if (p.boia) coisas.push(['boia' + (p.boia - 1), x, s - 0.05, z, rumo]); if (p.body) coisas.push(['body' + (p.body - 1), x, s - 0.06, z, rumo]); } if (p.agua > 1 && dist < 60) bate.push([x, s, z, p, rumo]); } else y = p.solo(x, z);
    if (p.agua === 3) pranchas.push([x, y, z, rumo]);
    if (p.leva && dist < 150) coisas.push([p.leva, x, y, z, rumo, esc]); if (!p.agua && dist < 40) roda += 1 / (1 + dist / 8);
    const passo = p.passo ?? (pose === 'anda' ? 0.86 : pose === 'corre' ? 1.75 / esc : pose === 'pula' ? 0.42 : pose === 'nada' ? 0.6 : pose === 'cava' ? 0.9 : pose === 'agua' ? 0.28 : 0.13), u = quadroFixo >= 0 ? Math.min(quadroFixo, Q - 1.001) : (p.fase !== undefined ? ((t * passo + p.fase) % 1 + 1) % 1 : ((t * passo * (p.anda ? 1 : p.vel) + p.f * 7) % 1)) * Q, f0 = Math.floor(u) % Q, ini = (p.corpo * NOMES.length + NOMES.indexOf(pose)) * Q;
    const n = dist < (perto ? 26 : 13) ? 0 : dist < (perto ? 70 : 38) ? 2 : 3, dado = [x, y, z, rumo, ini + f0, ini + (quadroFixo >= 0 ? Math.min(f0 + 1, Q - 1) : (f0 + 1) % Q), u - Math.floor(u), esc, p.pele, p.cab, p.roupa, p.f, ...p.cor, p.corte];
    if (p.px && dist < (perto ? 32 : 14)) poe(comPele[p.px - 1], dado); else poe(lotes[p.corpo][n], dado); const daTripo = p.px && dist < (perto ? 32 : 14); if (p.longo && n && n < 3 && !daTripo) poe(lotes[p.corpo][4], dado); if (!n && !daTripo) { p.pent ??= penteado(p); if (p.pent >= 0) poe(cabelos[p.corpo][p.pent], dado); }
    if (p.raquete && dist < 60) coisas.push(['raquete', ...mao(p, u / Q, x, y, z, rumo), rumo]);
    if (!p.agua && !p.alto && dist < 90) { const alt = (pose === 'senta' || pose === 'levanta' || pose === 'cava' ? 0.8 : p.pose === 'toalha' || p.pose === 'brucos' ? 0.25 : p.tipo === 2 ? 1.15 : 1.7) * esc, c = alt * cot; som(x + sm[0] * c / 2, y + 0.025, z + sm[2] * c / 2, c / 2 + 0.24, 0.24); }
  }
  for (const g of jogos) { // a bola de cada jogo, e o toque quando ela muda de dono
    if (g.ordem > ocupa) continue; const z0 = g.l + curva(g.x), dist = Math.hypot(g.x - cam[0], z0 - cam[2]); if (dist > 160) continue; const ph = ((t * g.passo) % 1 + 1) % 1, y0 = g.solo(g.x, z0), velha = g.ph ?? ph; g.ph = ph; let b;
    if (g.t === 'fresco') { const a = [g.x - 3.0, y0 + 1.25, z0], c = [g.x + 3.0, y0 + 1.25, z0], s = (ph + 0.75) % 1; b = s < 0.5 ? parabola(a, c, s * 2, 0.5) : parabola(c, a, s * 2 - 1, 0.5); if (s < 0.5 !== (velha + 0.75) % 1 < 0.5) toques.push(['fresco', dist]); }
    else if (g.t === 'volei') { const a = [g.x - 2.8, y0 + 2.45, z0 - 1.3], c = [g.x + 2.8, y0 + 2.45, z0 - 1.3]; b = ph < 0.5 ? parabola(a, c, ph * 2, 3.2) : parabola(c, a, ph * 2 - 1, 3.2); if (ph < 0.5 !== velha < 0.5) toques.push(['volei', dist]); }
    else { const k = Math.floor(ph * g.n), w = ph * g.n - k, pe = i => { const a = i / g.n * TAU; return [g.x + Math.cos(a) * 1.85, y0 + 0.42, z0 + Math.sin(a) * 1.85]; }; b = parabola(pe(k), pe((k + 1) % g.n), w, 2.6); if (Math.floor(velha * g.n) !== k) toques.push(['altinha', dist]); }
    coisas.push([g.t === 'volei' ? 'bolaV' : g.t === 'fresco' ? 'bolinha' : 'bolaF', b[0], b[1] - (g.t === 'fresco' ? 0.03 : 0.11), b[2], 0]);
  }
  for (const b of tendas) { if (b.ordem > ocupa || b.so) continue; const z = b.l + curva(b.x), dist = Math.hypot(b.x - cam[0], z - cam[2]); if (b.som) musica = Math.min(musica, dist); if (dist < 200) som(b.x + sm[0] * 2.0 * cot, b.solo(b.x, z) + 0.03, z + sm[2] * 2.0 * cot, 1.15 * b.tam * Math.min(1.6, Math.max(1, cot * 0.5)), 1.1 * b.tam); }
  return { lotes, comPele, cabelos, sombras, pranchas, bate, sm, coisas, toques, roda, musica };
}
