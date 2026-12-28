import { areiaEm } from './lugares.js';
// O que o veranista encontra na areia: guarita de salva-vidas, quiosque e aluguel de cadeira.
// Formas e cores tiradas de fotos de Torres e Cidreira; os lugares, do Street View da praia da Guarita e da orla de Cidreira.
// A frente de tudo olha para o mar (-z).
const VER = [0.56, 0.035, 0.030], AMA = [0.80, 0.50, 0.025], BRA = [0.78, 0.76, 0.70], PRE = [0.03, 0.03, 0.035], TORA = [0.13, 0.095, 0.065], MAD = [0.42, 0.29, 0.16], AZU = [0.03, 0.10, 0.40], VDE = [0.03, 0.26, 0.09], ESC = [0.035, 0.03, 0.03];

// l: metros da beira ate a construcao; r: espaco que ela ocupa
export const FEITOS = {
  torres: [
    { t: 'guarita', x: -60, l: 45, r: 2.7, n: '9', teto: 'escuro', toras: true }, { t: 'quiosque', x: 20, l: 55, r: 3.4, letra: 'LANCHES', cor: VER },
    { t: 'aluguel', x: -34, l: 54, r: 2.7, cor: [0.74, 0.70, 0.52] }, { t: 'aluguel', x: -6, l: 57, r: 2.7, cor: AMA, espanhol: true }, { t: 'quiosque', x: -82, l: 56, r: 3.4, letra: 'BEBIDAS', cor: VER }, { t: 'aluguel', x: 47, l: 53, r: 2.7, cor: VER }],
  // Praia Grande: guaritas nos lugares do OpenStreetMap (LN 004 a 007), quiosques e aluguel de cadeiras perto da calcada
  praiagrande: [{ t: 'guarita', x: -248, l: 42, r: 2.7, n: '4', teto: 'escuro', toras: true }, { t: 'guarita', x: 20, l: 42, r: 2.7, n: '5', teto: 'escuro', toras: true }, { t: 'guarita', x: 226, l: 42, r: 2.7, n: '6', teto: 'escuro', toras: true }, { t: 'guarita', x: 431, l: 42, r: 2.7, n: '7', teto: 'escuro', toras: true },
    { t: 'quiosque', x: -120, l: 64, r: 3.4, letra: 'LANCHES', cor: VER }, { t: 'quiosque', x: 140, l: 64, r: 3.4, letra: 'BEBIDAS', cor: VER }, { t: 'aluguel', x: -40, l: 58, r: 2.7, cor: AMA, espanhol: true }, { t: 'aluguel', x: 70, l: 60, r: 2.7, cor: [0.74, 0.70, 0.52] }, { t: 'aluguel', x: 300, l: 58, r: 2.7, cor: VER }],
  cidreira: [
    { t: 'guarita', x: 44, l: 42, r: 2.7, n: '167', teto: 'amarelo' }, { t: 'guarita', x: -200, l: 42, r: 2.7, n: '166', teto: 'amarelo' }, { t: 'guarita', x: 300, l: 42, r: 2.7, n: '168', teto: 'amarelo' },
    { t: 'quiosque', x: 6, l: 69, r: 3.4, letra: 'LANCHES', cor: VER }, { t: 'aluguel', x: -28, l: 64, r: 2.7, cor: [0.74, 0.70, 0.52] }, { t: 'aluguel', x: 74, l: 66, r: 2.7, cor: AMA }, { t: 'quiosque', x: 112, l: 70, r: 3.4, letra: 'BEBIDAS', cor: VER }],
  // Capao: guaritas nos lugares do OpenStreetMap; nas outras, lugares aproximados. Sem numero, que nao foi conferido.
  capao: [...[-1240, -906, -691, -385, -158, 170, 488, 736, 1043, 1362].map(x => ({ t: 'guarita', x, l: 40, r: 2.7, n: '', teto: 'amarelo' })),
    { t: 'quiosque', x: 30, l: 62, r: 3.4, letra: 'LANCHES', cor: VER }, { t: 'aluguel', x: -30, l: 58, r: 2.7, cor: AMA }, { t: 'aluguel', x: 95, l: 60, r: 2.7, cor: [0.74, 0.70, 0.52] }],
  garopaba: [{ t: 'guarita', x: 40, l: 24, r: 2.7, n: '', teto: 'amarelo' }, { t: 'quiosque', x: -60, l: 32, r: 3.4, letra: 'LANCHES', cor: AZU }, { t: 'aluguel', x: 10, l: 30, r: 2.7, cor: AMA }],
  ferrugem: [{ t: 'guarita', x: -20, l: 34, r: 2.7, n: '', teto: 'amarelo' }, { t: 'quiosque', x: 60, l: 46, r: 3.4, letra: 'BAR', cor: VDE }, { t: 'aluguel', x: 20, l: 42, r: 2.7, cor: AMA }],
  rosa: [{ t: 'guarita', x: 10, l: 32, r: 2.7, n: '', teto: 'amarelo' }, { t: 'quiosque', x: -70, l: 40, r: 3.4, letra: 'LANCHES', cor: VDE }, { t: 'aluguel', x: 50, l: 38, r: 2.7, cor: [0.74, 0.70, 0.52] }],
  // Ingleses: guaritas nos lugares do OpenStreetMap; quiosques e cadeiras aproximados
  ingleses: [...[-721, -549, -300, -150, 47, 255, 573].map(x => ({ t: 'guarita', x, l: 30, r: 2.7, n: '', teto: 'amarelo' })), { t: 'quiosque', x: -60, l: 40, r: 3.4, letra: 'LANCHES', cor: AZU }, { t: 'quiosque', x: 150, l: 40, r: 3.4, letra: 'BEBIDAS', cor: VER },
    { t: 'aluguel', x: 0, l: 36, r: 2.7, cor: AMA, espanhol: true }, { t: 'aluguel', x: 100, l: 37, r: 2.7, cor: AZU, espanhol: true }],
  joaquina: [{ t: 'guarita', x: -60, l: 40, r: 2.7, n: '', teto: 'amarelo' }, { t: 'guarita', x: 260, l: 40, r: 2.7, n: '', teto: 'amarelo' }, { t: 'quiosque', x: -150, l: 52, r: 3.4, letra: 'LANCHES', cor: VER }, { t: 'aluguel', x: 0, l: 48, r: 2.7, cor: AMA }],
  camboriu: [...[-900, -450, 0, 450, 900].map(x => ({ t: 'guarita', x, l: 36, r: 2.7, n: '', teto: 'amarelo' })), { t: 'quiosque', x: 60, l: 56, r: 3.4, letra: 'LANCHES', cor: AZU },
    { t: 'aluguel', x: -40, l: 50, r: 2.7, cor: AMA }, { t: 'aluguel', x: 140, l: 52, r: 2.7, cor: VER }],
};
// Pontos de venda na areia nos lugares do OpenStreetMap; onde ha um real a menos de 300 m, o quiosque aproximado sai
const VENDA_REAL = {
  rosa: [{ x: 559, l: 43, letra: 'LANCHES' }],
  // l: metros da agua medida no satelite (dez/2026) ate o quiosque do OpenStreetMap
  capao: [{ x: -961, l: 54, letra: 'QUIOSQUE' }, { x: -1415, l: 34, letra: 'QUIOSQUE' }, { x: -1160, l: 46, letra: 'QUIOSQUE' }, { x: -1292, l: 40, letra: 'QUIOSQUE' }, { x: -1470, l: 35, letra: 'QUIOSQUE' }],
  camboriu: [{ x: -277, l: 112, letra: 'LANCHES' }, { x: -86, l: 86, letra: 'LANCHES' }, { x: -349, l: 109, letra: 'LANCHES' }],
  ingleses: [{ x: 748, l: 27, letra: 'LANCHES' }],
};
const AREIA_ANTIGA = { cidreira: 88, praiagrande: 74, capao: 80, garopaba: 42, ferrugem: 58, rosa: 52, ingleses: 48, joaquina: 66, camboriu: 72 };
for (const [p, a0] of Object.entries(AREIA_ANTIGA)) for (const f of FEITOS[p]) {
  const a = areiaEm(p, f.x); f.l = f.t === 'guarita' ? Math.min(f.l, a * 0.55) : Math.min(f.l * a / a0, a - 4); // guarita perto da agua, o resto na proporcao
}
for (const [p, l] of Object.entries(VENDA_REAL)) {
  const cor = FEITOS[p].find(f => f.t === 'quiosque')?.cor || VER;
  FEITOS[p] = FEITOS[p].filter(f => f.t !== 'quiosque' || l.every(v => Math.abs(v.x - f.x) > 300));
  for (const v of l) if (!FEITOS[p].some(f => Math.hypot(f.x - v.x, f.l - v.l) < 9)) FEITOS[p].push({ t: 'quiosque', r: 3.4, cor, ...v });
}
export const ALTO_GUARITA = 2.55;
export const ocupado = (praia, x, l, folga = 1.2) => FEITOS[praia].some(f => Math.hypot(f.x - x, f.l - l) < f.r + folga);

// letra de pintor de placa: tracos grossos numa grade de 0 a 1
const L = { A: '0010 .5,1 1,0|.2,.38 .8,.38', B: '0 0 0 1|0,1 .7,1 .95,.77 .7,.54 0,.54|.7,.54 1,.27 .7,0 0,0', C: '1,.85 .75,1 .25,1 0,.75 0,.25 .25,0 .75,0 1,.15', D: '0,0 0,1 .6,1 1,.7 1,.3 .6,0 0,0', E: '1,0 0,0 0,1 1,1|0,.52 .8,.52', F: '0,0 0,1 1,1|0,.52 .8,.52', G: '1,.85 .75,1 .25,1 0,.75 0,.25 .25,0 .8,0 1,.2 1,.48 .55,.48', H: '0,0 0,1|1,0 1,1|0,.5 1,.5', I: '.5,0 .5,1', L: '0,1 0,0 1,0', M: '0,0 0,1 .5,.4 1,1 1,0', N: '0,0 0,1 1,0 1,1', O: '.25,0 0,.25 0,.75 .25,1 .75,1 1,.75 1,.25 .75,0 .25,0', Q: '.25,0 0,.25 0,.75 .25,1 .75,1 1,.75 1,.25 .75,0 .25,0|.6,.3 1,-.05', R: '0,0 0,1 .7,1 1,.77 .7,.5 0,.5|.55,.5 1,0', S: '1,.87 .75,1 .25,1 0,.78 .2,.55 .8,.45 1,.22 .75,0 .25,0 0,.13', T: '0,1 1,1|.5,1 .5,0', U: '0,1 0,.25 .25,0 .75,0 1,.25 1,1', Y: '0,1 .5,.5 1,1|.5,.5 .5,0', '-': '.15,.45 .85,.45', 1: '.2,.75 .55,1 .55,0', 6: '.95,.9 .7,1 .3,1 0,.7 0,.25 .25,0 .75,0 1,.25 .75,.55 0,.45', 7: '0,1 1,1 .35,0', 8: '.3,.53 .05,.76 .3,1 .7,1 .95,.76 .7,.53 .3,.53 0,.27 .3,0 .7,0 1,.27 .7,.53', 9: '.05,.1 .3,0 .7,0 1,.3 1,.75 .75,1 .25,1 0,.75 .25,.45 1,.55' };
L.A = '0,0 .5,1 1,0|.2,.36 .8,.36'; L.B = '0,0 0,1 .7,1 .95,.77 .7,.54 0,.54|.7,.54 1,.27 .7,0 0,0';
const TRACO = Object.fromEntries(Object.entries(L).map(([k, s]) => [k, s.split('|').map(q => q.split(' ').map(a => a.split(',').map(Number)))]));

const men = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cru = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
// painel de 4 pontos com a luz do lado certo
function painel(m, a, b, c, d, cor, fora, mat = 0) { esc(cru(men(b, a), men(c, a)), fora) > 0 ? m.quad(a, b, c, d, cor, mat) : m.quad(a, d, c, b, cor, mat); }
function viga(m, a, b, e, cor, e2 = e) { // madeira de a ate b
  const y = uni(men(b, a)), x = uni(cru(y, Math.abs(y[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), z = cru(x, y), p = (o, i, j) => [0, 1, 2].map(k => o[k] + x[k] * i * e / 2 + z[k] * j * e2 / 2), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  q.forEach(([i, j], n) => { const [u, v] = q[(n + 1) % 4]; painel(m, p(a, i, j), p(b, i, j), p(b, u, v), p(a, u, v), cor, [0, 1, 2].map(k => x[k] * (i + u) + z[k] * (j + v))); });
  for (const [o, s] of [[a, -1], [b, 1]]) painel(m, p(o, -1, -1), p(o, 1, -1), p(o, 1, 1), p(o, -1, 1), cor, y.map(v => v * s));
}
// escreve na parede: o e o centro da linha; dir, para onde se le; fora, para onde a parede olha
function escreve(m, txt, o, dir, fora, alt, larg, cor) {
  const n = txt.length, passo = Math.min(alt * 0.86, larg / n), lw = passo * 0.68, g = Math.min(alt * 0.20, lw * 0.34);
  [...txt].forEach((ch, i) => { for (const linha of TRACO[ch] || []) for (let k = 1; k < linha.length; k++) {
    const p = ([u, v]) => [(i - (n - 1) / 2) * passo + (u - 0.5) * (lw - g), (v - 0.5) * (alt - g)], a = p(linha[k - 1]), b = p(linha[k]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l * g / 2, (b[1] - a[1]) / l * g / 2], w = (q, s, e) => { const u = q[0] + t[0] * s - t[1] * e, v = q[1] + t[1] * s + t[0] * e; return [o[0] + dir[0] * u + fora[0] * 0.015, o[1] + v, o[2] + dir[2] * u + fora[2] * 0.015]; };
    painel(m, w(a, -0.8, -1), w(b, 0.8, -1), w(b, 0.8, 1), w(a, -0.8, 1), cor, fora);
  } });
}
const LADOS = { mar: [[-1, 0, 0], [0, 0, -1]], terra: [[1, 0, 0], [0, 0, 1]], dir: [[0, 0, -1], [1, 0, 0]], esq: [[0, 0, 1], [-1, 0, 0]] };
function telha(m, a, b, c, d, cor, n) { // a-b beiral, d-c cumeeira; a onda da telha vira listra de luz e sombra
  const ix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), cima = [0, 1, 0];
  for (let i = 0; i < n; i++) { const k = i % 2 ? 0.74 : 1.04; painel(m, ix(a, b, i / n), ix(a, b, (i + 1) / n), ix(d, c, (i + 1) / n), ix(d, c, i / n), cor.map(v => v * k), cima); }
}
function quatroAguas(m, x, y, z, lx, lz, h, cor) {
  const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * lx / 2, y, z + j * lz / 2]), t = [x, y + h, z], k = m.leve ? 7 : 13;
  q.forEach((a, i) => { const b = q[(i + 1) % 4]; telha(m, a, b, t, t, cor, k); }); m.caixa(x, y - 0.10, z, lx, 0.10, lz, cor.map(v => v * 0.8));
}

function guarita(m, x, y, z, f) {
  const D = y + ALTO_GUARITA, vermelho = VER, lx = 3.3, fz = z - 1.95, tz = z + 1.45; // convés de fz (mar) a tz (terra)
  for (const i of [-1, 1]) for (const j of [0, 1]) { const px = x + i * 1.35, pz = j ? tz - 0.3 : fz + 0.35; f.toras ? m.cilindro(px, y - 0.4, pz, 0.15, 0.13, D - y + 0.4, TORA, 0, m.leve ? 6 : 9) : m.caixa(px, y - 0.4, pz, 0.17, D - y + 0.4, 0.17, BRA); }
  for (const [ax, az, bx, bz] of [[-1.35, fz + 0.35, 1.35, fz + 0.35], [-1.35, tz - 0.3, 1.35, tz - 0.3], [-1.35, fz + 0.35, -1.35, tz - 0.3], [1.35, fz + 0.35, 1.35, tz - 0.3]]) { const b = f.toras ? 1.15 : 0.35, c = D - y - 0.15; viga(m, [x + ax, y + b, az], [x + bx, y + c, bz], 0.10, f.toras ? VER : AMA, 0.05); viga(m, [x + ax, y + c, az], [x + bx, y + b, bz], 0.10, AMA, 0.05); }
  m.caixa(x, D - 0.16, (fz + tz) / 2, lx + 0.2, 0.22, tz - fz + 0.2, f.toras ? AMA : vermelho); // conves
  // cabine com janela aberta para o mar e tabuas em pe
  const cz0 = z - 0.65, cz1 = z + 1.3, w = 2.15, H = 2.15, tab = (a, b, c, d, fora) => { const n = m.leve ? 5 : 11; for (let i = 0; i < n; i++) { const p = (u, v) => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u + (d[k] - a[k]) * v); painel(m, p(i / n, 0), p((i + 1) / n, 0), p((i + 1) / n, 1), p(i / n, 1), vermelho.map(v => v * (i % 2 ? 0.86 : 1.06)), fora); } };
  const P = (i, h, q) => [x + i * w / 2, D + h, q], faixa = (h0, h1, q, fora) => tab(P(-1, h0, q), P(1, h0, q), P(1, h1, q), P(-1, h1, q), fora);
  faixa(0, 0.95, cz0, [0, 0, -1]); faixa(1.75, H, cz0, [0, 0, -1]); faixa(0, H, cz1, [0, 0, 1]); m.caixa(x, D + 0.02, (cz0 + cz1) / 2, w - 0.1, 0.03, cz1 - cz0 - 0.1, ESC); painel(m, P(-0.96, 0.9, cz1 - 0.12), P(0.96, 0.9, cz1 - 0.12), P(0.96, 1.8, cz1 - 0.12), P(-0.96, 1.8, cz1 - 0.12), ESC, [0, 0, -1]);
  for (const i of [-1, 1]) { tab(P(i, 0, cz0), P(i, 0, cz1), P(i, H, cz1), P(i, H, cz0), [i, 0, 0]); m.caixa(x + i * (w / 2 - 0.10), D + 0.95, cz0, 0.22, 0.8, 0.05, vermelho); m.caixa(x + i * (w / 2 + 0.01), D + 1.0, z + 0.25, 0.03, 0.75, 0.75, [0.10, 0.15, 0.18]); }
  const aba = (a, b, c, d) => { painel(m, a, b, c, d, vermelho, [0, 1, 0]); painel(m, a.map((v, i) => v - (i === 1) * 0.03), b.map((v, i) => v - (i === 1) * 0.03), c.map((v, i) => v - (i === 1) * 0.03), d.map((v, i) => v - (i === 1) * 0.03), vermelho.map(v => v * 0.6), [0, -1, 0]); };
  aba(P(-0.8, 1.76, cz0), P(0.8, 1.76, cz0), P(0.8, 2.12, cz0 - 0.78), P(-0.8, 2.12, cz0 - 0.78)); for (const i of [-0.7, 0.7]) viga(m, P(i, 1.0, cz0), P(i, 2.08, cz0 - 0.72), 0.03, AMA); // tampa da janela levantada
  const T = D + H, cT = f.teto === 'escuro' ? [0.11, 0.10, 0.095] : AMA;
  if (f.teto === 'escuro') { const a = [x - 1.75, T + 0.02, tz + 0.45], b = [x + 1.75, T + 0.02, tz + 0.45], c = [x + 1.75, T + 0.52, fz - 0.15], d = [x - 1.75, T + 0.52, fz - 0.15]; telha(m, a, b, c, d, cT, m.leve ? 9 : 19); painel(m, d, c, [c[0], c[1] - 0.12, c[2]], [d[0], d[1] - 0.12, d[2]], cT, [0, 0, -1]); for (const i of [-1.55, 1.55]) viga(m, [x + i, D, fz + 0.1], [x + i, T + 0.48, fz + 0.1], 0.10, AMA); }
  else { m.caixa(x, T, (cz0 + cz1) / 2 - 0.1, w + 0.75, 0.17, cz1 - cz0 + 0.85, AMA); }
  // guarda-corpo em X
  const pos = [[-lx / 2, cz0 + 0.5], [-lx / 2, fz], [0, fz], [lx / 2, fz], [lx / 2, cz0 + 0.5]].map(([a, b]) => [x + a, D, b]), so = (p, h) => [p[0], p[1] + h, p[2]];
  pos.forEach((p, i) => { viga(m, p, so(p, 0.95), 0.08, AMA); if (!i) return; const q = pos[i - 1]; viga(m, so(q, 0.95), so(p, 0.95), 0.09, AMA); viga(m, so(q, 0.08), so(p, 0.9), 0.07, AMA, 0.035); viga(m, so(q, 0.9), so(p, 0.08), 0.07, AMA, 0.035); });
  // escada do lado da terra
  for (const i of [-0.32, 0.32]) viga(m, [x - 1.15 + i, y - 0.1, tz + 1.25], [x - 1.15 + i, D + 0.75, tz - 0.05], 0.07, MAD, 0.05); for (let i = 1; i < 8; i++) { const t = i / 8.9; m.caixa(x - 1.15, y - 0.1 + t * (D + 0.85 - y), tz + 1.25 - t * 1.3, 0.66, 0.045, 0.14, MAD); }
  // numero: na parede de tras e nas laterais; em Torres, plaquinha branca na frente
  if (f.toras) { const px = x + 1.15; m.caixa(px, D + 0.28, fz - 0.05, 0.62, 0.62, 0.03, BRA); escreve(m, f.n, [px, D + 0.59, fz - 0.065], ...LADOS.mar, 0.46, 0.46, VER); }
  escreve(m, f.n, [x + 0.12, D + 1.52, cz1], ...LADOS.terra, 0.42, 1.2, BRA); escreve(m, f.n, [x, D + 0.55, cz0], ...LADOS.mar, 0.42, 1.2, BRA); for (const l of ['dir', 'esq']) escreve(m, f.n, [x + LADOS[l][1][0] * w / 2, D + 0.55, z + 0.3], ...LADOS[l], 0.38, 1.1, BRA);
  m.caixa(x + 0.55, D + 0.55, cz1 + 0.012, 0.55, 0.6, 0.012, AMA); m.caixa(x - 0.55, D + 0.55, cz1 + 0.012, 0.5, 0.6, 0.012, BRA); // adesivos
  viga(m, [x + 1.5, D, cz0 + 0.55], [x + 1.5, T + 2.0, cz0 + 0.55], 0.05, [0.7, 0.7, 0.68]); for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, h = t => 0.10 * Math.sin(t * 5), q = t => [x + 1.52 + t * 1.05, T + 1.95 - 0.12 * t, cz0 + 0.55 + h(t)], r = p => [p[0], p[1] - 0.65, p[2]]; painel(m, q(a), q(b), r(q(b)), r(q(a)), AMA, [0, 0, -1]); }
  for (let i = 0, n = 9; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, p = (t, k, h) => [x + 0.5 + Math.cos(t) * 2.4 * k, y + h, fz + 0.2 + Math.sin(t) * 1.5 * k], c = f.toras ? [0.40, 0.325, 0.225] : [0.38, 0.335, 0.26]; painel(m, p(a, 1, -0.1), p(b, 1, -0.1), p(b, 0.45, 0.42), p(a, 0.45, 0.42), c, [0, 1, 0], m.AREIA || 0); m.tri(p(b, 0.45, 0.42), p(a, 0.45, 0.42), p(0, 0, 0.55), c, m.AREIA || 0); }
}

function estacas(m, x, y, z, lx, lz, h) { for (let i = 0; i <= 4; i++) for (const j of [-1, 0, 1]) m.caixa(x + (i / 2 - 1) * (lx / 2 - 0.1), y - 0.5, z + j * (lz / 2 - 0.1), 0.13, h + 0.5, 0.13, TORA); m.caixa(x, y + h * 0.35, z - lz / 2 + 0.06, lx, 0.10, 0.05, TORA); m.caixa(x, y + h * 0.35, z + lz / 2 - 0.06, lx, 0.10, 0.05, TORA); m.caixa(x, y + h - 0.08, z, lx + 0.1, 0.10, lz + 0.1, TORA); }

function aluguel(m, x, y, z, f) {
  const lx = 3.3, lz = 2.7, e = 0.5, h = 1.95, b = y + e; estacas(m, x, y, z, lx, lz, e); m.caixa(x, b, z, lx, h, lz, BRA); quatroAguas(m, x, b + h + 0.08, z, lx + 0.8, lz + 0.8, 0.85, f.cor);
  const txt = f.espanhol ? { mar: [['ALUGA-SE', VER, 0.42], ['CADEIRAS E GUARDA-SOL', VER, 0.30], ['ALQUILA', PRE, 0.36], ['SILLAS Y SOMBRILLAS', PRE, 0.28]] } : { mar: [['ALUGA-SE', VER, 0.52], ['CADEIRAS E', VER, 0.48], ['GUARDA-SOL', PRE, 0.48]] };
  for (const l of ['mar', 'terra', 'dir', 'esq']) { const [dir, fora] = LADOS[l], larg = (fora[0] ? lz : lx) - 0.25, d = fora[0] ? lx / 2 : lz / 2, soma = txt.mar.reduce((s, t) => s + t[2] + 0.09, -0.09); let h0 = b + h / 2 + soma / 2; for (const [s, c, a] of txt.mar) { escreve(m, s, [x + fora[0] * d, h0 - a / 2, z + fora[2] * d], dir, fora, a, larg, c); h0 -= a + 0.09; } }
  // pilhas de cadeira fechada e feixe de guarda-sol para alugar
  const C = [VER, AZU, VDE, AMA, [0.62, 0.12, 0.30], [0.03, 0.30, 0.38]]; for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) { const px = x - 2.45 - k * 0.72, h0 = y + 0.05 + i * 0.105, c = C[(i * 2 + k * 3 + (f.x & 3)) % 6]; m.caixa(px, h0, z - 0.7 + 0.03 * (i % 2), 0.56, 0.045, 0.92, c); m.caixa(px, h0 + 0.045, z - 0.7, 0.60, 0.02, 0.96, [0.55, 0.55, 0.54]); }
  for (let i = 0; i < 9; i++) { const px = x + 2.15 + (i % 3) * 0.24, pz = z - 0.7 + Math.floor(i / 3) * 0.25; m.cilindro(px, y, pz, 0.018, 0.018, 1.9, [0.62, 0.61, 0.58], 0, 3); m.cilindro(px, y + 0.55, pz, 0.10, 0.03, 1.25, C[(i * 5 + 1) % 6], 0, 5); }
  for (let i = 0; i < 4; i++) m.cadeira(x - 1.35 + i * 0.9, y, z - 2.5, Math.PI, C[(i + (f.x & 7)) % 6]);
}

function quiosque(m, x, y, z, f) {
  const lx = 4.0, lz = 3.0, e = 0.4, b = y + e, h = 2.35, fz = z - lz / 2; estacas(m, x, y, z, lx, lz, e); m.caixa(x, y + e - 0.08, fz - 0.75, lx + 0.4, 0.10, 1.5, MAD);
  // paredes com a janela do balcao aberta
  m.caixa(x, b, z + lz / 2 - 0.05, lx, h, 0.10, BRA); for (const i of [-1, 1]) { m.caixa(x + i * (lx / 2 - 0.05), b, z, 0.10, h, lz, BRA); m.caixa(x + i * (lx / 2 - 0.25), b, fz + 0.05, 0.5, h, 0.10, BRA); } m.caixa(x, b, fz + 0.05, lx, 0.95, 0.10, BRA); m.caixa(x, b + 2.0, fz + 0.05, lx, h - 2.0, 0.10, BRA);
  m.caixa(x, b + 0.02, z, lx - 0.2, 0.02, lz - 0.2, ESC); m.caixa(x, b + 0.9, z + 1.2, lx - 0.3, 1.1, 0.10, [0.10, 0.09, 0.08]); m.caixa(x, b + 0.95, fz - 0.12, lx - 0.8, 0.06, 0.55, MAD);
  const S = [VER, AMA, VDE, AZU, BRA]; for (let i = 0; i < 9; i++) { m.caixa(x - 1.4 + i * 0.35, b + 1.62, fz + 0.12, 0.20, 0.28, 0.06, S[(i * 3) % 5]); m.caixa(x - 1.4 + i * 0.35, b + 1.25, z + 1.12, 0.09, 0.26, 0.09, S[(i * 2 + 1) % 5]); }
  for (let i = 0; i < 5; i++) m.cilindro(x + 0.8 + (i % 3) * 0.24, b + 1.01, fz - 0.1 - (i > 2) * 0.2, 0.085, 0.07, 0.2, [0.10, 0.30, 0.05], 0, 6); // cocos
  const A = b + 2.02, ab = (i, k) => [x + i * 1.55, A + 0.42 * k, fz - 1.15 * k]; painel(m, ab(-1, 0), ab(1, 0), ab(1, 1), ab(-1, 1), VER, [0, 1, 0]); painel(m, ab(-1, 0).map((v, i) => v - (i === 1) * 0.03), ab(1, 0).map((v, i) => v - (i === 1) * 0.03), ab(1, 1).map((v, i) => v - (i === 1) * 0.03), ab(-1, 1).map((v, i) => v - (i === 1) * 0.03), [0.5, 0.48, 0.44], [0, -1, 0]); for (const i of [-0.95, 0.95]) viga(m, [x + i * 1.55, b + 1.0, fz], ab(i, 0.95), 0.035, BRA);
  quatroAguas(m, x, b + h + 0.35, z, lx + 1.1, lz + 1.1, 1.0, f.cor); m.caixa(x, b + h, z, lx, 0.35, lz, BRA);
  escreve(m, f.letra, [x, b + 0.5, fz], ...LADOS.mar, 0.46, lx - 0.8, VER); for (const l of ['dir', 'esq', 'terra']) { const [d, o] = LADOS[l]; escreve(m, f.letra, [x + o[0] * lx / 2, b + 1.35, z + o[2] * lz / 2], d, o, 0.46, 2.6, l === 'terra' ? VER : AZU); }
  const c = [[-1, fz], [-1, fz - 1.45], [-0.35, fz - 1.45], [0.35, fz - 1.45], [1, fz - 1.45], [1, fz]].map(([i, q]) => [x + i * (lx / 2 + 0.1), b, q]); c.forEach((p, i) => { const s = (o, k) => [o[0], o[1] + k, o[2]]; viga(m, p, s(p, 0.9), 0.07, BRA); if (!i || i === 3) return; viga(m, s(c[i - 1], 0.88), s(p, 0.88), 0.07, BRA); viga(m, s(c[i - 1], 0.45), s(p, 0.45), 0.05, BRA); });
  m.caixa(x, y - 0.05, fz - 1.75, 1.3, 0.25, 0.4, MAD); // degrau
  for (const i of [-3.1, 3.2]) { m.caixa(x + i, y + 0.68, fz - 1.2, 0.8, 0.05, 0.8, [0.66, 0.64, 0.58]); m.caixa(x + i, y, fz - 1.2, 0.08, 0.68, 0.08, [0.6, 0.6, 0.58]); m.sol(x + i, y, fz - 1.2, i > 0 ? VDE : AMA, BRA, 0.5, 1.05); m.cadeira(x + i - 0.75, y, fz - 1.2, Math.PI / 2, VER); m.cadeira(x + i + 0.75, y, fz - 1.2, -Math.PI / 2, VER); }
  m.cilindro(x + 2.7, y, z + 0.6, 0.27, 0.30, 0.85, AZU, 0, 9); // tonel de lixo azul, como la
}
const FAZ = { guarita, aluguel, quiosque };
export function construcoes(m, praia, solo, curva) { for (const f of FEITOS[praia]) { const z = f.l + curva(f.x); FAZ[f.t](m, f.x, solo(f.x, z), z, f); } }
