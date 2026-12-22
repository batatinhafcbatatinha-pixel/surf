// Praia em temporada: quem fica na areia, na beira e na agua. As poses ficam prontas numa textura;
// por quadro so se decide onde cada pessoa esta e qual malha usar, conforme a distancia.
import { V } from './gl.js';
import { clamp, mix, curva } from './onda.js';
import { DADOS, N_OSSOS, esqueleto } from './gente.js';
import { gerador, soloDe, PLAT } from './mundo.js';

export const DENSIDADES = { vazia: 0, baixa: 0.16, media: 0.45, alta: 1 };
const Q = 16, TIPOS = ['homem', 'mulher', 'crianca'], TAU = Math.PI * 2;
const lerp = (a, b, t) => V.mix(a, b, t), esp = p => [-p[0], p[1], p[2]];

// cada pose: u vai de 0 a 1 e fecha a volta. Medidas do adulto; [direita, cima, frente]
const base = { inc: 0, giro: 0, olha: [0, -0.05, 1], topo: null, joelho: [0.12, 0, 1], dirPe: [0.18, 0, 1], altoPe: [0, 1, 0], cot: [0.35, 0, -1], dirMao: [0.05, -1, 0.12], costas: [1, 0, 0.15], fecha: 0.35 };
const POSES = {
  anda(u, k = 1) { const s = Math.sin(u * TAU), c = Math.cos(u * TAU); return { h: [0, 0.925 - 0.02 * k * Math.abs(s), 0], inc: 0.04 * k, giro: -0.10 * k * s, pes: [[0.09, 0.075 + 0.11 * k * Math.max(0, c), 0.30 * k * s], [0.09, 0.075 + 0.11 * k * Math.max(0, -c), -0.30 * k * s]], maos: [[0.27, 0.86, -0.24 * k * s + 0.04], [0.27, 0.86, 0.24 * k * s + 0.04]] }; },
  parado(u) { const s = Math.sin(u * TAU); return { h: [0.03 + 0.015 * s, 0.935, 0], inc: -0.02, giro: 0.08 * s, olha: [0.35 * s, -0.06, 1], pes: [[0.13, 0.075, 0.04], [0.15, 0.075, -0.05]], maos: [[0.29, 1.02, 0.02], [0.27, 0.85, 0.04]], cotR: [1, 0, -0.5] }; },
  pesca(u) { const s = Math.sin(u * TAU); return { h: [0, 0.93, 0], inc: 0.05, pes: [[0.12, 0.075, 0.08], [0.14, 0.075, -0.08]], maos: [[0.12, 1.08 + 0.02 * s, 0.40], [0.10, 1.0 + 0.02 * s, 0.28]], dirMao: [-0.3, 0.1, 1], costas: [0.8, 0.5, 0], fecha: 1.1 }; },
  senta(u) { const s = Math.sin(u * TAU); return { h: [0, 0.33, -0.10], inc: -0.42, olha: [0.25 * s, -0.05, 1], pes: [[0.12, 0.075, 0.70], [0.16, 0.075, 0.62]], maos: [[0.20, 0.47, 0.24], [0.24, 0.50, 0.20 + 0.01 * s]], joelho: [0.15, 1, 0.4], dirMao: [-0.2, -0.25, 1], costas: [0.2, 1, 0.2], cot: [1, -0.3, -0.4] }; },
  toalha(u) { const s = Math.sin(u * TAU) * 0.004; return { h: [0, 0.115, 0], inc: -1.50, olha: [0.1, 1, 0.1], topo: [0, 0.15, -1], pes: [[0.13, 0.06, 0.85], [0.13, 0.06, 0.85]], dirPe: [0.45, 1, 0.35], altoPe: [0, 0.3, -1], joelho: [0.1, 1, 0], maos: [[0.33, 0.06 + s, -0.02], [0.33, 0.06 + s, -0.02]], dirMao: [0.1, 0, 1], costas: [0.3, 1, 0], cot: [1, 0.1, 0] }; },
  brucos(u) { const s = Math.sin(u * TAU) * 0.004; return { h: [0, 0.12 + s, 0], inc: 1.36, olha: [0.2, 0.25, 1], topo: [0, 1, 0.5], pes: [[0.12, 0.09, -0.86], [0.12, 0.09, -0.86]], dirPe: [0.1, -0.25, -1], altoPe: [0, -1, 0.2], joelho: [0.1, -1, 0], maos: [[0.10, 0.05, 0.74], [0.12, 0.05, 0.70]], dirMao: [-0.8, 0, 0.5], costas: [0, 1, 0], cot: [1, -0.6, 0.1] }; },
  cava(u) { const s = Math.sin(u * TAU); return { h: [0, 0.27, -0.12], inc: 0.55, olha: [0, -0.75, 1], pes: [[0.17, 0.075, 0.04], [0.17, 0.075, 0.02]], joelho: [0.5, 0.8, 1], maos: [[0.10, 0.16 + 0.10 * Math.max(0, s), 0.40 + 0.08 * s], [0.12, 0.16 + 0.10 * Math.max(0, -s), 0.40 - 0.08 * s]], dirMao: [-0.1, -0.8, 0.6], costas: [0.3, 0.6, 0.8], cot: [1, 0.2, -0.4], fecha: 0.7 }; },
  corre(u) { const s = Math.sin(u * TAU), c = Math.cos(u * TAU); return { h: [0, 0.90 + 0.035 * Math.cos(u * 2 * TAU), 0], inc: 0.16, giro: -0.2 * s, pes: [[0.07, 0.10 + 0.28 * Math.max(0, c), 0.40 * s - 0.04], [0.07, 0.10 + 0.28 * Math.max(0, -c), -0.40 * s - 0.04]], maos: [[0.24, 1.12 - 0.10 * s, 0.14 - 0.26 * s], [0.24, 1.12 + 0.10 * s, 0.14 + 0.26 * s]], dirMao: [-0.2, 0.5, 1], fecha: 0.8 }; },
  agua(u) { const s = Math.sin(u * TAU), c = Math.cos(u * TAU); return { h: [0.02 * s, 0.925 + 0.02 * c, 0], inc: 0.06 * s, giro: 0.22 * s, olha: [0.3 * s, 0, 1], pes: [[0.17, 0.075, 0.06], [0.17, 0.085, -0.08]], maos: [[0.46 + 0.05 * c, 1.03 + 0.05 * s, 0.22 + 0.14 * c], [0.46 - 0.05 * c, 1.03 - 0.05 * s, 0.22 - 0.14 * c]], dirMao: [0.5, -0.1, 1], costas: [0, 1, 0], cot: [0.8, -0.2, -0.8] }; },
  pula(u) { const j = Math.max(0, Math.sin(u * TAU)) ** 1.5, b = Math.max(0, -Math.sin(u * TAU)) ** 2; return { h: [0, 0.92 + 0.24 * j - 0.10 * b, 0], inc: 0.10 * b, olha: [0, 0.12, 1], pes: [[0.13, 0.075 + 0.26 * j, 0], [0.13, 0.075 + 0.22 * j, -0.10 * j]], maos: [[mix(0.40, 0.30, j), mix(1.02, 1.95, j), 0.15], [mix(0.40, 0.34, j), mix(1.02, 1.90, j), 0.12]], dirMao: [0.2, mix(-0.3, 1, j), 0.3], costas: [0.2, 0.3, -1], cot: [1, -0.1, -0.3] }; },
  nada(u) { const f = u * TAU, b = d => [0.26, 0.06 + 0.42 * Math.max(-0.8, Math.sin(f + d)), 0.52 + 0.55 * Math.cos(f + d)], w = Math.sin(f * 3); return { h: [0, -0.10, 0], inc: 1.44, giro: 0.35 * Math.sin(f), olha: [0.6 * Math.max(0, Math.sin(f)), -0.4, 1], topo: [0, 0.9, 0.9], pes: [[0.10, -0.12 + 0.09 * w, -0.84], [0.10, -0.12 - 0.09 * w, -0.84]], dirPe: [0, -0.2, -1], altoPe: [0, -1, 0.2], joelho: [0, -1, 0.1], maos: [b(Math.PI), b(0)], dirMao: [0, -0.3, 1], costas: [0.3, 1, 0], cot: [0.7, 1, -0.2], fecha: 0.1 }; },
  espera(u) { const s = Math.sin(u * TAU); return { h: [0, 0.14, -0.20], inc: -0.02, olha: [0.4 * s, 0, 1], pes: [[0.37, -0.34, 0.05 + 0.05 * s], [0.37, -0.34, 0.05 - 0.05 * s]], joelho: [0.4, 0.6, 1], dirPe: [0.1, -0.5, 1], maos: [[0.18, 0.21, 0.14], [0.18, 0.21, 0.14]], dirMao: [-0.2, -0.4, 1], costas: [0.2, 1, 0.1], cot: [1, 0.1, -0.5] }; },
};
const NOMES = Object.keys(POSES);

export function atlas() { // linha = pose e instante; 69 colunas = 23 ossos com 3 linhas de matriz
  const d = new Float32Array(TIPOS.length * NOMES.length * Q * N_OSSOS * 12); let em = 0;
  for (const tipo of TIPOS) {
    const J = DADOS.juntas[tipo], e = J.coxaR[1] / 0.945, P = p => [-p[0] * e, p[1] * e, p[2] * e], D = p => V.uni([-p[0], p[1], p[2]]);
    for (const nome of NOMES) for (let i = 0; i < Q; i++) {
      const p = { ...base, ...POSES[nome](i / Q) }, c = Math.cos(p.inc), s = Math.sin(p.inc), cima = [0, c, s], g = p.giro, dir = [-Math.cos(g), 0, Math.sin(g)], lado = (v, l) => l ? esp(v) : v; // giro > 0: ombro direito para a frente
      esqueleto(J, { h: P(p.h), cimaH: V.uni(lerp([0, 1, 0], cima, Math.abs(p.inc) > 1 ? 1 : 0.6)), dirH: [-1, 0, 0], cimaP: cima, dirP: V.uni(dir), olha: D(p.olha), topo: V.uni(p.topo || lerp(cima, [0, 1, 0], 0.7)),
        pes: [0, 1].map(l => ({ alvo: P(lado(p.pes[l], l)), dir: D(lado(p.dirPe, l)), alto: D(lado(p.altoPe, l)), joelho: D(lado(p.joelho, l)) })),
        maos: [0, 1].map(l => ({ alvo: P(lado(p.maos[l], l)), dir: D(lado(p.dirMao, l)), costas: D(lado(p.costas, l)), cotovelo: D(lado(!l && p.cotR || p.cot, l)), fecha: p.fecha })) }, d, em);
      em += N_OSSOS * 12;
    }
  }
  return { d, w: N_OSSOS * 3, h: TIPOS.length * NOMES.length * Q };
}

const PELES = [0.62, 0.78, 0.9, 1, 1, 1.1, 1.18, 0.42, 0.3], CORES = [[0.30, 0.03, 0.03], [0.02, 0.06, 0.20], [0.015, 0.016, 0.02], [0.42, 0.27, 0.06], [0.02, 0.15, 0.16], [0.42, 0.40, 0.37], [0.30, 0.07, 0.14], [0.05, 0.16, 0.07], [0.36, 0.12, 0.04], [0.03, 0.04, 0.09], [0.10, 0.18, 0.30], [0.16, 0.15, 0.14]];
export const PANOS = [[0.62, 0.05, 0.04], [0.04, 0.17, 0.45], [0.68, 0.43, 0.04], [0.05, 0.32, 0.16], [0.70, 0.68, 0.62]];
const CENTRO = { torres: -20, cidreira: 20 }, LARG = { torres: 78, cidreira: 125 };
const livre = (praia, x) => praia !== 'cidreira' || Math.abs(x - PLAT.x) > 7;

// quem esta na praia, do mais certo de aparecer ao que so vem na praia lotada
export function povo(praia, dens, minimo = 0) {
  const r = gerador(praia === 'torres' ? 411 : 733), solo = soloDe(praia), L = LARG[praia], C = CENTRO[praia], g = [], barracas = [], um = a => a[Math.floor(r() * a.length)];
  const nova = (pose, tipo, x, l, rumo, mais = {}) => { const t = tipo ?? (r() < 0.42 ? 0 : r() < 0.66 ? 1 : 2); const p = { pose, tipo: t, x, l, rumo, f: r(), vel: 0.8 + r() * 0.4, esc: t === 2 ? 0.80 + r() * 0.36 : 0.94 + r() * 0.10, pele: um(PELES), cab: t === 2 ? r() * 0.88 : r(), cor: um(CORES), roupa: t === 0 ? (r() < 0.93 ? 0 : 3) : t === 1 ? (v => v < 0.84 ? 5 : v < 0.94 ? 1 : 3)(r()) : 2, ordem: r(), ...mais }; g.push(p); return p; };
  for (let i = 0; i < 120; i++) { // familia: guarda-sol, cadeiras viradas para o mar, toalha
    const x = C + (r() * 2 - 1) * L, l = 12 + Math.pow(r(), 1.3) * 34, ordem = r(); if (!livre(praia, x) || barracas.some(b => Math.hypot(b.x - x, b.l - l) < 3.6)) continue;
    const b = { x, l, ordem, cor: um(PANOS), cad: [], toa: [] }, n = 1 + Math.floor(r() * 3); barracas.push(b);
    for (let k = 0; k < n; k++) { const cx = x + (k - (n - 1) / 2) * 0.95 + 0.2, cl = l - 0.5 - r() * 0.5, gi = Math.PI + (r() - 0.5) * 0.5, c = um(PANOS); b.cad.push([cx, cl, gi, c]); if (r() < 0.75) nova('senta', r() < 0.5 ? 0 : 1, cx, cl, gi, { ordem }); }
    if (r() < 0.45) { const tx = x + (r() < 0.5 ? -2 : 2), tl = l - 0.6; b.toa.push([tx, tl, um(PANOS)]); nova(r() < 0.5 ? 'toalha' : 'brucos', r() < 0.4 ? 0 : 1, tx, tl, r() < 0.5 ? 0 : Math.PI, { ordem }); }
    if (r() < 0.35) nova('parado', null, x + (r() - 0.5) * 4, l - 1.8 - r(), r() * TAU, { ordem }); if (r() < 0.35) nova('cava', 2, x + (r() - 0.5) * 3, l - 2.2 - r(), r() * TAU, { ordem });
  }
  for (let i = 0; i < 34; i++) nova('anda', null, C + (r() * 2 - 1) * L, 1.5 + r() * 6, 0, { anda: (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.4), L, C });
  for (let i = 0; i < 16; i++) nova('corre', 2, C + (r() * 2 - 1) * L * 0.8, 0.5 + r() * 6, 0, { anda: (r() < 0.5 ? -1 : 1) * (2.0 + r() * 0.7), vai: 7 + r() * 9 });
  for (let i = 0; i < 26; i++) nova(r() < 0.7 ? 'cava' : 'parado', 2, C + (r() * 2 - 1) * L * 0.8, 0.5 + r() * 3.5, r() * TAU);
  for (let i = 0; i < 18; i++) nova('parado', r() < 0.5 ? 0 : 1, C + (r() * 2 - 1) * L * 0.9, r() * 5, Math.PI + (r() - 0.5));
  for (let i = 0; i < 120; i++) { const t = r() < 0.42 ? 0 : r() < 0.6 ? 1 : 2, x = C + (r() * 2 - 1) * L * 0.75; if (livre(praia, x)) nova(r() < 0.4 ? 'pula' : 'agua', t, x, t === 2 ? -3 - r() * 9 : -6 - r() * r() * 32, (r() < 0.6 ? Math.PI : 0) + (r() - 0.5) * 2, { agua: 1 }); }
  for (let i = 0; i < 12; i++) nova('nada', r() < 0.6 ? 0 : 1, C + (r() * 2 - 1) * L * 0.6, -22 - r() * 26, 0, { anda: (r() < 0.5 ? -1 : 1) * 0.7, vai: 14 + r() * 14, agua: 2 });
  g.sort((a, b) => a.ordem - b.ordem); barracas.sort((a, b) => a.ordem - b.ordem);
  const vem = g.filter(p => p.ordem < dens), tendas = barracas.filter(b => b.ordem < dens);
  if (dens > 0) for (let i = 0, n = Math.round(2 + dens * 4); i < n; i++) { const p = nova('espera', r() < 0.75 ? 0 : 1, (i % 2 ? 1 : -1) * (14 + r() * 48), -(praia === 'torres' ? 118 : 92) - r() * 26, Math.PI + (r() - 0.5) * 0.6, { agua: 3, roupa: 4, cor: [0.02, 0.022, 0.026], ordem: 0.1 }); vem.push(p); }
  if (praia === 'cidreira') for (let i = 0, n = Math.round(6 + dens * 22); i < n; i++) { const s = r() < 0.5 ? -1 : 1; vem.push(nova(r() < 0.65 ? 'pesca' : 'parado', r() < 0.75 ? 0 : 1, PLAT.x + s * 1.9, mix(PLAT.fim + 4, PLAT.ini - 60, r()), s * Math.PI / 2, { alto: PLAT.alto + 0.6, roupa: 3, ordem: r() * 0.9 })); }
  for (const p of [...vem, ...tendas]) p.solo = solo; return { gente: vem, tendas };
}

// decide lugar, instante da pose e malha de cada um; devolve grupos [tipo][nivel] de 16 numeros por pessoa
const TAM = 16, MAX = 480; const lotes = TIPOS.map(() => [0, 1, 2].map(() => ({ d: new Float32Array(MAX * TAM), n: 0 }))), sombras = { d: new Float32Array(1200 * 5), n: 0 };
export function mover({ gente, tendas }, t, mar, cam, frente, eu, ocupa, sol, perto = 9) {
  for (const l of lotes) for (const k of l) k.n = 0; sombras.n = 0; const pranchas = [], bate = [];
  const el = Math.max(0.16, sol[1]), cot = Math.min(3, Math.sqrt(1 - Math.min(1, el * el)) / el), sm = V.uni([-sol[0], 0, -sol[2]]), som = (x, y, z, a, b) => { if (sombras.n < 1200) sombras.d.set([x, y, z, a, b], 5 * sombras.n++); };
  for (const p of gente) {
    if (p.ordem > ocupa) continue;
    let x = p.x, l = p.l, rumo = p.rumo;
    if (p.anda) { const v = p.vai || p.L, c = p.vai ? p.x : p.C, k = ((p.anda * t + p.f * 4 * v) % (4 * v) + 4 * v) % (4 * v), ida = k < 2 * v; x = c - v + (ida ? k : 4 * v - k); rumo = (ida ? 1 : -1) * Math.PI / 2 * Math.sign(1); const volta = Math.min(k % (2 * v), 2 * v - k % (2 * v)) / Math.abs(p.anda); if (volta < 0.4) rumo *= Math.max(0.02, volta / 0.4); }
    let z = p.alto ? p.l : l + curva(x); const ex = x - eu[0], ez = z - eu[2], ed = Math.hypot(ex, ez), folga = p.agua === 3 ? 3 : p.agua ? 1.7 : 0.85; // da licenca para quem joga
    if (!p.alto && ed < folga * 2) { const k = Math.max(0, folga * (1 - ed / (folga * 2))) / Math.max(ed, 0.05); x += ex * k; z += ez * k; }
    const dx = x - cam[0], dz = z - cam[2], dist = Math.hypot(dx, dz); if (dist > 420 || dist > 6 && dx * frente[0] + dz * frente[2] < -0.1 * dist) continue;
    let y; const esc = p.esc;
    if (p.alto) y = p.alto; else if (p.agua) { const s = dist < 170 ? mar.altura(x, z).y : 0, fundo = -mar.prof(Math.min(-0.1, z - curva(x))); y = p.agua === 1 ? Math.max(fundo, s - (p.tipo === 2 ? 0.80 : 1.24) * esc) : s + 0.02; if (p.agua > 1 && dist < 60) bate.push([x, s, z, p, rumo]); } else y = p.solo(x, z);
    if (p.agua === 3) pranchas.push([x, y, z, rumo]);
    const passo = p.pose === 'anda' ? 0.86 : p.pose === 'corre' ? 1.75 / esc : p.pose === 'pula' ? 0.42 : p.pose === 'nada' ? 0.6 : p.pose === 'cava' ? 0.9 : p.pose === 'agua' ? 0.28 : 0.13, u = ((t * passo * (p.anda ? 1 : p.vel) + p.f * 7) % 1) * Q, f0 = Math.floor(u) % Q, ini = (p.tipo * NOMES.length + NOMES.indexOf(p.pose)) * Q;
    const g = lotes[p.tipo][dist < perto ? 0 : dist < 38 ? 1 : 2]; if (g.n >= MAX) continue;
    g.d.set([x, y, z, rumo, ini + f0, ini + (f0 + 1) % Q, u - Math.floor(u), esc, p.pele, p.cab, p.roupa, p.f, ...p.cor, 0], TAM * g.n++);
    if (!p.agua && !p.alto && dist < 120) { const alt = (p.pose === 'senta' || p.pose === 'cava' ? 0.8 : p.pose === 'toalha' || p.pose === 'brucos' ? 0.25 : p.tipo === 2 ? 1.15 : 1.7) * esc, c = alt * cot; som(x + sm[0] * c / 2, y + 0.025, z + sm[2] * c / 2, c / 2 + 0.24, 0.24); }
  }
  for (const b of tendas) { if (b.ordem > ocupa) continue; const z = b.l + curva(b.x), dist = Math.hypot(b.x - cam[0], z - cam[2]); if (dist < 200) som(b.x + sm[0] * 2.0 * cot, b.solo(b.x, z) + 0.03, z + sm[2] * 2.0 * cot, 1.15 * Math.min(1.6, Math.max(1, cot * 0.5)), 1.1); }
  return { lotes, sombras, pranchas, bate, sm };
}
