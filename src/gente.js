// Corpo humano em malha (MakeHuman, CC0; ver ferramentas/corpo.py). Aqui o esqueleto vira 23 matrizes:
// os membros alcancam o alvo com o comprimento de verdade do corpo, sem esticar.
import { V } from './gl.js';
import { clamp, mix } from './onda.js';

export const N_OSSOS = 23;
export let DADOS = null;
export async function carregarCorpo() {
  const [j, b] = await Promise.all([fetch('dados/corpo.json').then(r => r.json()), fetch('dados/corpo.bin').then(r => r.arrayBuffer())]);
  const t = { p: Int16Array, n: Int8Array, o: Uint8Array, i: Uint16Array }, p = {};
  for (const k in j.partes) { const [o, n] = j.partes[k], T = /osso|peso|pinta/.test(k) ? t.o : k.startsWith('gp_') ? t.p : k.startsWith('gn_') ? t.n : k[0] === 'g' ? t.i : t[k[0]]; p[k] = new T(b, o, n); }
  // a sombra gravada na curva da sola parecia um furo: embaixo do pe, fica clara
  for (let v = 0; v < p.pinta.length / 4; v++) { const y = p.p_homem[v * 3 + 1] / 16383.5, k = clamp((0.10 - y) / 0.03, 0, 1) * clamp((-p.n_homem[v * 4 + 1] / 127 - 0.05) / 0.3, 0, 1); if (k > 0) p.pinta[v * 4] = Math.max(p.pinta[v * 4], mix(p.pinta[v * 4], 236, k)); }
  return DADOS = { n: j.n, p, povo: j.povo, juntas: preparar(j.juntas) };
}

// Pessoas com textura (ferramentas/gente3d.py): usam os mesmos ossos e poses do corpo de base
export let PESSOAS = [];
export async function carregarPessoas() {
  const j = await fetch('dados/gente3d.json').then(r => r.json()), b = await fetch('dados/gente3d.bin').then(r => r.arrayBuffer()), T = { p: Int16Array, n: Int8Array, u: Uint16Array, o: Uint8Array, w: Uint8Array, i: Uint16Array };
  const img = {}; await Promise.all([...new Set(j.pessoas.map(q => q.textura))].map(async n => { const i = img[n] = new Image(); i.src = `dados/gente_${n}.jpg`; await i.decode(); })); // duas pessoas podem dividir a mesma textura
  return PESSOAS = await Promise.all(j.pessoas.map(async q => {
    return { ...q, img: img[q.textura], ...Object.fromEntries(Object.keys(T).map(k => { const [o, n] = j.partes[k + '_' + q.nome]; return [k, new T[k](b, o, n)]; })) };
  }));
}

// De perto: corpo com pele em textura e cabelo em malha (tambem de ferramentas/corpo.py)
export let PERTO = null;
export const PELE_DE = { h_medio: 'young_caucasian_male', h_forte: 'young_african_male', h_magro: 'young_caucasian_male', h_barriga: 'middleage_caucasian_male', h_gordo: 'middleage_caucasian_male', h_idoso: 'old_caucasian_male', m_media: 'young_caucasian_female', m_curvas: 'young_african_female', m_magra: 'young_caucasian_female', m_gorda: 'middleage_caucasian_female', m_cheia: 'middleage_caucasian_female', m_idosa: 'old_caucasian_female', c_claro: 'young_caucasian_male', c_negro: 'young_african_male', c_cheio: 'young_caucasian_male' };
export async function carregarPerto() {
  const [j, b] = await Promise.all([fetch('dados/pele.json').then(r => r.json()), fetch('dados/pele.bin').then(r => r.arrayBuffer())]), p = {}, T = k => /^(i|uv|c[iu]_.*)$/.test(k) ? Uint16Array : /^(p_|cp_)/.test(k) ? Int16Array : /^(n_|cn_)/.test(k) ? Int8Array : Uint8Array;
  for (const k in j.partes) { const [o, n] = j.partes[k]; p[k] = new (T(k))(b, o, n); }
  const img = {}; await Promise.all([...new Set(Object.values(PELE_DE)).values()].map(n => 'pele_' + n).concat(j.cabelos.map(n => 'cabelo_' + n)).map(async n => { const i = img[n] = new Image(); i.src = `dados/${n}.webp`; await i.decode(); }));
  return PERTO = { p, img, cabelos: j.cabelos, ajuste: j.ajuste };
}

// ---- contas com matriz 3x3 em colunas [x, y, z] ----
const quadro = (eixo, ref) => { const y = V.uni(eixo); let z = V.men(ref, V.vez(y, V.esc(ref, y))); if (Math.hypot(...z) < 1e-3) z = V.cru(y, Math.abs(y[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1]); z = V.uni(z); return [V.cru(y, z), y, z]; };
const gira = (m, v) => [0, 1, 2].map(i => m[0][i] * v[0] + m[1][i] * v[1] + m[2][i] * v[2]);
const leva = (P, R) => { const c = [[R[0][0], R[1][0], R[2][0]], [R[0][1], R[1][1], R[2][1]], [R[0][2], R[1][2], R[2][2]]]; return c.map(v => gira(P, v)); }; // P * R transposta
const girar = (v, e, a) => { const c = Math.cos(a), s = Math.sin(a); return V.mais(V.mais(V.vez(v, c), V.vez(V.cru(e, v), s)), V.vez(e, V.esc(e, v) * (1 - c))); };
const med = (a, b, t = 0.5) => V.mix(a, b, t), dist = (a, b) => Math.hypot(...V.men(a, b));

function preparar(todas) {
  const s = {};
  for (const k in todas) {
    const J = { ...todas[k], raio: todas[k].raio[0] }, L = ['R', 'L']; J.quadril = med(J.coxaR, J.coxaL);
    J.r = L.map(l => {
      const dir = l === 'R' ? 1 : -1, eixo = V.men(J['dedo' + l], J['pulso' + l]), costas = V.vez(V.cru(eixo, V.men(J['indicador' + l], J['minimo' + l])), dir), pe = V.men(J['pe' + l], J['tornozelo' + l]);
      return { clav: quadro(V.men(J['ombro' + l], J['clavicula' + l]), [0, 1, 0]), braco: quadro(V.men(J['cotovelo' + l], J['ombro' + l]), [0, 0, -1]), ante: quadro(V.men(J['pulso' + l], J['cotovelo' + l]), [0, 0, -1]), mao: quadro(eixo, costas), costas: V.uni(costas),
        coxa: quadro(V.men(J['joelho' + l], J['coxa' + l]), [0, 0, 1]), canela: quadro(V.men(J['tornozelo' + l], J['joelho' + l]), [0, 0, 1]), pe: quadro([pe[0], 0, pe[2]], [0, 1, 0]),
        l: [dist(J['ombro' + l], J['cotovelo' + l]), dist(J['cotovelo' + l], J['pulso' + l]), dist(J['coxa' + l], J['joelho' + l]), dist(J['joelho' + l], J['tornozelo' + l])] };
    });
    s[k] = J;
  }
  return s;
}
function dobra(a, b, l1, l2, para) {
  const d = V.men(b, a), D = clamp(Math.hypot(...d), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.998), u = V.uni(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = V.uni(V.men(para, V.vez(u, V.esc(para, u))));
  return [V.mais(V.mais(a, V.vez(u, x)), V.vez(p, h)), V.mais(a, V.vez(u, D))];
}
// lado para onde a junta do meio realmente dobrou; a patela e o cotovelo giram para ali (a guia crua, quase paralela ao membro, virava o osso ao contrario)
function quina(a, j, b, guia) { const u = V.uni(V.men(b, a)), q = V.men(V.men(j, a), V.vez(u, V.esc(V.men(j, a), u))), g = V.men(guia, V.vez(u, V.esc(guia, u))), k = Math.hypot(...q) > 0.004 && V.esc(q, g) < 0 ? 1 : clamp((Math.hypot(...q) - 0.03) / 0.05, 0, 1); /* guia do lado oposto ao da dobra real: vale a dobra */ /* quase reto, quem decide a torcao e a guia (o quadril/ombro), nao a dobra */ return V.uni(V.mais(V.vez(V.uni(q.some(isNaN) ? g : q), k), V.vez(Math.hypot(...g) > 1e-4 ? V.uni(g) : q, 1 - k))); }
// tornozelo: a ponta do pe fica entre ~40 graus para cima (joelho dobrado, como numa passada) e ~55 para baixo e gira no maximo ~50 graus para os lados em relacao ao joelho (com o joelho dobrado a canela tambem gira)
function tornozelo(fd, cn, pj) { const fr = V.uni(V.men(pj, V.vez(cn, V.esc(pj, cn)))), sd = V.cru(cn, fr), a = V.esc(fd, cn), b = V.esc(fd, fr), c = V.esc(fd, sd), th = clamp(Math.acos(clamp(a, -1, 1)), 0.61, 2.27), ph = clamp(Math.atan2(c, b), -0.87, 0.87);
  return V.uni(V.mais(V.vez(cn, Math.cos(th)), V.vez(V.mais(V.vez(fr, Math.cos(ph)), V.vez(sd, Math.sin(ph))), Math.sin(th)))); }
// pe: a sola inclina para dentro/fora no maximo ~30 graus em relacao a canela
function rolar(alto, fd, cn) { const pl = v => V.men(v, V.vez(fd, V.esc(v, fd))), a = pl(alto), n = pl(V.vez(cn, -1)), la = Math.hypot(...a), ln = Math.hypot(...n); if (la < 1e-4 || ln < 0.2) return alto; const au = V.vez(a, 1 / la), nu = V.vez(n, 1 / ln), sd = V.cru(fd, nu), ang = clamp(Math.atan2(V.esc(au, sd), V.esc(au, nu)), -0.52, 0.52); return V.mais(V.vez(nu, Math.cos(ang)), V.vez(sd, Math.sin(ang))); }
// punho: a mao dobra no maximo ~80 graus em relacao ao antebraco
function punho(md, ant) { const c = V.esc(md, ant); if (c >= 0.17) return md; const p = V.men(md, V.vez(ant, c)), l = Math.hypot(...p); return l < 1e-4 ? ant : V.uni(V.mais(V.vez(ant, 0.17), V.vez(p, 0.985 / l))); }
// pescoco: a cabeca gira no maximo ~70 graus para os lados e inclina ~35 para cima e ~50 para baixo em relacao ao peito
function pescoco(ol, frente, cima) { const lado = V.uni(V.cru(cima, frente)), f = V.esc(ol, frente), l = V.esc(ol, lado), u = V.esc(ol, cima), a = clamp(Math.atan2(l, f), -1.22, 1.22), e = clamp(Math.atan2(u, Math.hypot(f, l)), -0.87, 0.61);
  return V.uni(V.mais(V.vez(V.mais(V.vez(frente, Math.cos(a)), V.vez(lado, Math.sin(a))), Math.cos(e)), V.vez(cima, Math.sin(e)))); }
// quadril: a coxa gira no maximo ~45 graus em volta de si mesma em relacao a frente do quadril (vale para qualquer pose, inclusive transicoes)
function quadrilGira(guia, u, frente, lim = 0.79) { const pl = v => V.men(v, V.vez(u, V.esc(v, u))), g = pl(guia), f = pl(frente), lf = Math.hypot(...f); if (lf < 0.15 || Math.hypot(...g) < 1e-4) return guia; const fu = V.vez(f, 1 / lf), lado = V.cru(u, fu), a = clamp(Math.atan2(V.esc(g, lado), V.esc(g, fu)), -lim, lim); return V.mais(V.vez(fu, Math.cos(a)), V.vez(lado, Math.sin(a))); }
const EU = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

// q: { h, cimaH, dirH, cimaP, dirP, olha, topo, pes: [{ alvo, dir, alto, joelho }], maos: [{ alvo, dir, costas, cotovelo, fecha }] }; lado 0 e o direito
export function esqueleto(J, q, sai = new Float32Array(N_OSSOS * 12), em = 0) {
  const G = Array(N_OSSOS), T = Array(N_OSSOS); // giro e pivo: ponto = T + G * (descanso - pivo de descanso)
  const poe = (i, g, piv, onde) => { G[i] = g; T[i] = V.men(onde, gira(g, piv)); }, em1 = (i, p) => V.mais(T[i], gira(G[i], p));
  const tronco = (cima, dir) => { const f = V.cru(cima, dir), m = quadro(cima, f); return m; }; // no descanso o tronco ja e a identidade
  const g0 = tronco(q.cimaH, q.dirH), g2 = tronco(q.cimaP, q.dirP), cb = quadro(q.topo, pescoco(V.uni(q.olha), g2[2], g2[1]));
  const meio = (a, b, t) => quadro(V.mix(a[1], b[1], t), V.mix(a[2], b[2], t));
  poe(0, g0, J.quadril, q.h); poe(1, meio(g0, g2, 0.5), J.ventre, em1(0, J.ventre)); poe(2, g2, J.peito, em1(1, J.peito));
  poe(3, meio(g2, cb, 0.5), J.pescoco, em1(2, J.pescoco)); poe(4, cb, J.cabeca, em1(3, J.cabeca));
  ['R', 'L'].forEach((l, i) => {
    const r = J.r[i], m = q.maos[i], p = q.pes[i];
    const c0 = em1(2, J['clavicula' + l]), o0 = em1(2, J['ombro' + l]), sobe = V.uni(V.men(m.alvo, o0)), ec = V.uni(V.men(o0, c0)), clav = V.uni(V.mais(ec, V.vez(sobe, 0.22)));
    poe(19 + i, leva(quadro(clav, g2[1]), quadro(gira(g2, V.men(J['ombro' + l], J['clavicula' + l])), g2[1])), [0, 0, 0], [0, 0, 0]);
    { const k = G[19 + i]; G[19 + i] = g2.map(v => gira(k, v)); T[19 + i] = V.men(c0, gira(G[19 + i], J['clavicula' + l])); }
    const om = em1(19 + i, J['ombro' + l]), gc = quadrilGira(m.guia || m.cotovelo, V.uni(V.men(m.alvo, om)), V.vez(g2[2], -1), 1.66) /* ombro: o cotovelo gira no maximo ~95 graus a partir de 'para tras' */, [cot, pul] = dobra(om, m.alvo, r.l[0], r.l[1], V.esc(m.cotovelo, gc) > 0 ? m.cotovelo : gc), pl = quina(om, cot, pul, gc);
    poe(11 + i, leva(quadro(V.men(cot, om), pl), r.braco), J['ombro' + l], om); poe(13 + i, leva(quadro(V.men(pul, cot), pl), r.ante), J['cotovelo' + l], cot);
    const ant = V.uni(V.men(pul, cot)), md = punho(V.uni(m.dir), ant), mao = leva(quadro(md, m.costas), r.mao), c1 = gira(G[13 + i], r.costas), plano = v => V.uni(V.men(v, V.vez(ant, V.esc(v, ant)))), a = plano(c1), b = plano(gira(mao, r.costas));
    const tor = clamp(Math.atan2(V.esc(V.cru(a, b), ant), V.esc(a, b)), -2.4, 2.4);
    const sobra = tor - clamp(tor, -2.1, 2.1), maoG = sobra ? mao.map(v => girar(v, ant, -sobra)) : mao; /* o antebraco gira ~90 graus e o punho mais ~30: o que passar disso a mao nao acompanha */
    poe(15 + i, G[13 + i].map(v => girar(v, ant, clamp(tor, -1.6, 1.6))), J['meio' + l], em1(13 + i, J['meio' + l])); poe(17 + i, maoG, J['pulso' + l], pul);
    const lat = V.uni(V.cru(gira(maoG, r.costas), md)); poe(21 + i, maoG.map(v => girar(v, lat, -(m.fecha || 0))), J['dedo' + l], em1(17 + i, J['dedo' + l]));
    const cx = em1(0, J['coxa' + l]), gq = quadrilGira(p.patela || p.joelho, V.uni(V.men(p.alvo, cx)), g0[2]), [jo, tor2] = dobra(cx, p.alvo, r.l[2], r.l[3], gq), pj = quina(cx, jo, tor2, gq);
    poe(5 + i, leva(quadro(V.men(jo, cx), pj), r.coxa), J['coxa' + l], cx); poe(7 + i, leva(quadro(V.men(tor2, jo), pj), r.canela), J['joelho' + l], jo); const cnp = V.uni(V.men(tor2, jo)), fd = tornozelo(V.uni(p.dir), cnp, pj), al = rolar(p.alto, fd, cnp); poe(9 + i, leva(quadro(fd, al), r.pe), J['tornozelo' + l], tor2);
  });
  for (let i = 0; i < N_OSSOS; i++) for (let k = 0; k < 3; k++) { const o = em + i * 12 + k * 4; sai[o] = G[i][0][k]; sai[o + 1] = G[i][1][k]; sai[o + 2] = G[i][2][k]; sai[o + 3] = T[i][k]; }
  return sai;
}

// Troca de pose sem estalo: por um instante, cada osso vem de onde estava
export function mistura(de, para, t, O) {
  const r = new Float32Array(para.length);
  for (let i = 0; i < r.length; i += 12) {
    const c = [0, 1, 2].map(j => [0, 1, 2].map(k => mix(de[i + k * 4 + j], para[i + k * 4 + j], t))), y = V.uni(c[1]), z = V.uni(V.men(c[2], V.vez(y, V.esc(c[2], y)))), x = V.cru(y, z);
    for (let k = 0; k < 3; k++) { r[i + k * 4] = x[k]; r[i + k * 4 + 1] = y[k]; r[i + k * 4 + 2] = z[k]; r[i + k * 4 + 3] = mix(de[i + k * 4 + 3] + O[k], para[i + k * 4 + 3], t); }
  }
  return r;
}
