import { Mar, MAX_ONDAS, PRAIAS, clamp, mix, suave, curva, ventoDoDia, nosDaBeira } from './onda.js';
import { Prancha, piloto } from './prancha.js';
import { Clima, TEMPOS } from './clima.js';
import { construir, gerador, moveis, PLAT } from './mundo.js';
import { ILHA, bando, chaoIlha, lugar, malhaLobo, mapaIlha, margemIlha, temIlha, ilhaPara, entrePraias, outrasPraiasDaIlha } from './ilha.js';
import { DENSIDADES, atlas, povo, mover } from './multidao.js';
import { Som } from './som.js';
import { malhasCoisas } from './coisas.js';
import { carregarCoisas3d } from './coisas3d.js';
import { LUGAR, ORDEM, carregarLugares } from './lugares.js';
import { M, V, programa, por, ruido, rendaEspuma } from './gl.js';
import * as S from './shaders.js';
import { Espraiado, linhaDagua } from './beira.js';
import * as R from './ranking.js';
let recAtual = 0, rankPedido = 0; // recorde da praia atual e o pedido de ranking mais novo
import { malhaPrancha, pose, Cordinha, VERT_CORDA } from './surfista.js';
import { DADOS, PESSOAS, PERTO, PELE_DE, carregarCorpo, carregarPessoas, carregarPerto, esqueleto } from './gente.js';

const $ = id => document.getElementById(id), url = new URLSearchParams(location.search);
let feitos = 0; const conta = pr => pr.then(r => { feitos++; const e = document.getElementById('entrar'); if (e?.disabled) e.textContent = `Preparando o mar ${feitos} de 5`; return r; });
const [CENARIOS] = await Promise.all([fetch('dados/cenarios.json').then(r => r.json()), carregarLugares(), carregarCorpo(), carregarPessoas(), carregarPerto(), carregarCoisas3d()].map(conta));
$('entrar').textContent = 'Montando a praia';
const tela = $('tela'), gl = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const falha = t => { $('erro').hidden = false; $('erro').textContent = t; throw new Error(t); };
if (!gl) falha('Este navegador não tem WebGL2. Atualize o Chrome ou o Edge e ligue a aceleração de hardware.');

// Cores em luz linear, tiradas dos quadros dos videos reais
const TIPOV = { terral: ' · terral', maral: ' · maral', fraco: ' · sem vento', lateral: ' · vento lateral' };
// Baia de Camboriu depois de chuva forte: o rio e as galerias deixam o mar marrom (fotos de chuva e ressaca); Garopaba central um pouco
// Mare real (amplitude diaria mediana, Open-Meteo 2024-25): micromare, de 0,4 m no RS a 0,8 m em Camboriu, duas vezes por dia.
// A ressaca soma a sobrelevacao do vento da frente fria, maior no RS (plataforma rasa e larga: ate ~1 m) que em SC.
const MARE = { praiagrande: 0.47, torres: 0.47, cidreira: 0.39, capao: 0.43, garopaba: 0.54, ferrugem: 0.54, rosa: 0.53, joaquina: 0.59, ingleses: 0.62, camboriu: 0.76 };
const SOBE = { ressaca: { praiagrande: 0.55, torres: 0.55, cidreira: 0.7, capao: 0.65 }, grande: { praiagrande: 0.15, torres: 0.15, cidreira: 0.2, capao: 0.2 } };
const faseMare = Math.random() * 12.42;
export function nivelDoMar(p, m, hora) { const s = SOBE[m] ? (SOBE[m][p] ?? (m === 'ressaca' ? 0.35 : 0.08)) : 0; return +(0.5 * (MARE[p] || 0.4) * Math.cos(2 * Math.PI * (hora - faseMare) / 12.42) + s).toFixed(3); }
const BARRO = { agua: [0.075, 0.062, 0.038], ambar: [0.32, 0.23, 0.11], camboriu: 0.85, garopaba: 0.35 };
const COR = {
  torres: { agua: [0.066, 0.062, 0.042], ambar: [0.46, 0.27, 0.105], espuma: [0.80, 0.765, 0.68] },
  praiagrande: { agua: [0.066, 0.062, 0.042], ambar: [0.46, 0.27, 0.105], espuma: [0.80, 0.765, 0.68] }, // o mesmo mar da Guarita, 3 km ao norte
  // dia de agua limpa no RS (drones de Torres e Cidreira com sol): verde-azulado escuro la fora, cinza-amarronzado so na arrebentacao
  limpaRS: { agua: [0.020, 0.056, 0.060], ambar: [0.17, 0.33, 0.19], espuma: [0.84, 0.84, 0.80], turq: [0.074, 0.072, 0.050], clara: -1 },
  cidreira: { agua: [0.074, 0.067, 0.040], ambar: [0.30, 0.215, 0.095], espuma: [0.79, 0.745, 0.63] },
  // Santa Catarina: agua mais verde e limpa que no litoral gaucho; Camboriu, verde turva de baia; Capao, como Cidreira
  capao: { agua: [0.072, 0.066, 0.042], ambar: [0.30, 0.22, 0.10], espuma: [0.79, 0.75, 0.64], turq: [0,0,0], clara: 0 },
  garopaba: { agua: [0.030, 0.060, 0.052], ambar: [0.15, 0.30, 0.18], espuma: [0.84, 0.85, 0.81], turq: [0.07, 0.23, 0.19], clara: 0.95 },
  ferrugem: { agua: [0.028, 0.058, 0.055], ambar: [0.14, 0.30, 0.20], espuma: [0.85, 0.86, 0.83], turq: [0.06, 0.21, 0.18], clara: 0.8 },
  rosa: { agua: [0.026, 0.060, 0.060], ambar: [0.12, 0.30, 0.22], espuma: [0.85, 0.86, 0.83], turq: [0.06, 0.22, 0.19], clara: 0.85 },
  ingleses: { agua: [0.022, 0.060, 0.062], ambar: [0.10, 0.29, 0.25], espuma: [0.86, 0.87, 0.85], turq: [0.05, 0.23, 0.21], clara: 0.85 }, // baia rasa e mais abrigada que a Joaquina
  joaquina: { agua: [0.024, 0.056, 0.062], ambar: [0.11, 0.28, 0.24], espuma: [0.86, 0.87, 0.85], turq: [0.05, 0.21, 0.20], clara: 0.8 },
  camboriu: { agua: [0.040, 0.060, 0.048], ambar: [0.20, 0.30, 0.16], espuma: [0.82, 0.82, 0.77], turq: [0.08, 0.19, 0.12], clara: 0.5 },
};
const NIVEL = { baixa: { nx: 150, nz: 270, esc: 0.62, dpr: 1, det: 0, part: 500, chuva: 900 }, media: { nx: 220, nz: 380, esc: 0.8, dpr: 1.5, det: 0, part: 900, chuva: 1800 }, alta: { nx: 400, nz: 640, esc: 1, dpr: 2, det: 1, part: 2200, chuva: 4500 } };

if (!gl.getExtension('EXT_color_buffer_float')) falha('Esta placa de vídeo não consegue calcular a forma da onda. Tente atualizar o driver ou o navegador.');
// Um conjunto de programas por qualidade: detalhe e leveza viram constantes, e o compilador corta o que a qualidade nao usa
const PROG = {}; let P = null;
function programas(n) {
  const { det } = NIVEL[n], leve = n === 'baixa' ? 1 : 0, f = t => t.replace(/uniform float ([^;]*);/g, (_, l) => { const r = l.split(',').filter(v => !['uDet', 'uLeve'].includes(v.trim())); return r.length ? `uniform float ${r.join(',')};` : ''; }).replace('precision highp float;', `precision highp float;const float uDet=${det}.,uLeve=${leve}.;${leve ? '\n#define LEVE\n' : ''}`);
  if (PROG[n]) return PROG[n]; const p = (v, g, nome) => programa(gl, f(v), f(g), nome);
  try { return PROG[n] = Object.fromEntries(Object.entries({ forma: p(S.FORMA_V, S.FORMA_F, 'forma'), mar: p(S.MAR_V, S.MAR_F, 'mar'), ceu: p(S.CEU_V, S.CEU_F, 'ceu'), coisa: p(S.COISA_V, S.COISA_F, 'coisa'), corpo: p(S.CORPO_V, S.CORPO_F, 'corpo'), part: p(S.PART_V, S.PART_F, 'particula'), chuva: p(S.CHUVA_V, S.CHUVA_F, 'chuva'), fita: p(S.FITA_V, S.FITA_F, 'fita'), pos: p(S.CEU_V, S.POS_F, 'final'), gente: p(S.GENTE_V, S.GENTE_F, 'gente'), pele: p(S.PELE_V, S.PELE_F, 'pele'), cabelo: p(S.CABELO_V, S.CABELO_F, 'cabelo'), pessoa: p(S.PESSOA_V, S.PESSOA_F, 'pessoa'), sombra: p(S.SOMBRA_V, S.SOMBRA_F, 'sombra') }).map(([k, pronto]) => [k, pronto()])); } catch (e) { falha(e.message); }
}

const texRuido = ruido(gl, gerador(5)), vazio = gl.createVertexArray();
const espr = new Espraiado(); let restos = [], vistas = []; // linguas do espraiado; ondas que a fisica ja soltou mas ainda se desenham
gl.activeTexture(gl.TEXTURE4); rendaEspuma(gl, gerador(9)); gl.activeTexture(gl.TEXTURE0); // fica presa na unidade 4
function objeto(dados, partes, dinamico) {
  const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, dinamico ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  const passo = partes.reduce((s, n) => s + n, 0) * 4; let o = 0; partes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, passo, o); o += n * 4; });
  gl.bindVertexArray(null); return { a, b, n: (dados.length ?? dados / 4) / (passo / 4) };
}
const gPrancha = objeto(malhaPrancha(), [3, 3, 4]), cenas = {}, corda = new Cordinha(), gCorda = objeto(new Float32Array(VERT_CORDA * 10), [3, 3, 4], true);
let mapa = null; function mapaDaIlha() { // altura da pedra e distancia ate a agua, presa na unidade 7
  if (mapa) return mapa.area; mapa = mapaIlha(); const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, mapa.w, mapa.h, 0, gl.RG, gl.FLOAT, mapa.v);
  for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v); gl.activeTexture(gl.TEXTURE0); return mapa.area;
}
const cena = p => { const k = nomeNivel === 'baixa' ? 'leve' : 'cheia'; return cenas[p + k] ||= objeto(new Float32Array(construir(p, k === 'leve').v), [3, 3, 4]); };
const MAXP = 2200, dPart = new Float32Array(MAXP * 8), gPart = objeto(dPart, [4, 4], true), NF = 60, dFita = new Float32Array(NF * 6 * 8 * 2), gFita = objeto(dFita, [4, 4], true);

// ---------- grade do mar e alvo de desenho ----------
const POR_NIVEL = { baixa: 0.15, media: 0.4, alta: 1 }; let cortaGente = 1;
let nivel = NIVEL.baixa, nomeNivel = 'baixa', grade = null, alvo = null, escala = 0.62;
function usarNivel(n) {
  P = programas(n); nomeNivel = n; nivel = NIVEL[n]; escala = nivel.esc; const { nx, nz } = nivel, w = Math.max(nx, nz), idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let k = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx[k++] = a; idx[k++] = a + nx; idx[k++] = a + 1; idx[k++] = a + 1; idx[k++] = a + nx; idx[k++] = a + nx + 1; }
  if (grade) { gl.deleteTexture(grade.t); gl.deleteBuffer(grade.i); gl.deleteVertexArray(grade.a); gl.deleteFramebuffer(grade.f); gl.deleteTexture(grade.ta); gl.deleteTexture(grade.tb); }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w, 2, 0, gl.RED, gl.FLOAT, null);
  const a = gl.createVertexArray(), i = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
  // espacamento em x: fino perto da camera, chegando a 4,5 km
  const ini = nomeNivel === 'alta' ? 0.22 : nomeNivel === 'media' ? 0.30 : 0.38, m = nx / 2; let s = 1; for (let q = 0; q < 60; q++) s = Math.asinh(4500 * s / (ini * m));
  const xs = Float32Array.from({ length: nx }, (_, q) => { const u = (q - (nx - 1) / 2) / m; return Math.sinh(u * s) * ini * m / s; });
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  const [ta, tb] = [[gl.RGBA32F, gl.RGBA, gl.FLOAT], [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]].map(([d, e, y], c) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, d, nx, nz, 0, e, y, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + c, gl.TEXTURE_2D, t, 0); return t; });
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  grade = { t, a, i, n: k, w, xs, d: new Float32Array(w * 2), f, ta, tb }; alvo = null;
}
function linhasZ(cz, ondas) {
  const F = clamp(linhaDagua(mar.nivel) + 26, 14, 48); // a malha passa da linha d'agua o bastante para o espraiado subir a areia
  const ini = mar.ini - 10; if (cz < ini - 80) { const l = [cz]; for (let d = 0.6; cz - d > -7000; d += 0.6 + d * 0.035) l.unshift(cz - d); for (let d = 0.6; cz + d < F; d += 0.6 + d * 0.035) l.push(cz + d); l.push(F); const nz = nivel.nz; if (l.length > nz) return Array.from({ length: nz }, (_, i) => l[Math.round(i * (l.length - 1) / (nz - 1))]); while (l.length < nz) l.push(F); return l; } // longe da praia, junto da ilha
  const l = []; for (let z = -7000; z < ini; z *= 0.86) l.push(z);
  for (let z = ini; z < F;) { l.push(z); z += nivel.det ? 0.5 + Math.abs(z - cz) * 0.022 : 0.9 + Math.abs(z - cz) * 0.045; } l.push(F);
  const perto = ondas.map(o => [Math.abs(o.z - cz), o]).sort((a, b) => a[0] - b[0]);
  for (const [d, o] of perto) { if (d > 170) continue; const p = Math.max((nivel.det ? 0.035 : 0.075) * o.H, d * 0.009); for (let q = -1.6 * o.H; q < 2.9 * o.H; q += p * (q > -0.3 * o.H && q < 1.5 * o.H ? 1 : 2.2)) l.push(o.z + q); }
  // o labio que cai e uma lamina fina: nas duas ondas mais perto, linhas bem juntas onde a ponta se forma, e essas nunca saem no corte
  const fixas = [], faixas = []; for (const [d, o] of perto.slice(0, 2)) { if (d > 90 || o.H < 0.5) continue; const p = Math.max((nivel.det ? 0.010 : 0.022) * o.H, 0.02), a = o.z - 0.1 * o.H, z = o.z + 0.75 * o.H; for (let q = a; q < z; q += p) fixas.push(q); faixas.push([a - p, z + p]); }
  if (faixas.length) { const fora = l.filter(z => !faixas.some(([a, b]) => z > a && z < b)); l.length = 0; l.push(...fora); } // sem linha solta no meio das juntas: espaco desigual vira faixa na parede
  l.sort((a, b) => a - b); const nz = nivel.nz;
  if (l.length + fixas.length > nz) { const k = Math.max(nz - fixas.length, nz >> 1), r = [...fixas.slice(0, nz - k)]; for (let i = 0; i < k; i++) r.push(l[Math.round(i * (l.length - 1) / (k - 1))]); return r.sort((a, b) => a - b); }
  l.push(...fixas); l.sort((a, b) => a - b);
  while (l.length < nz) l.push(F); return l;
}
function dimensionar() {
  const dpr = Math.min(devicePixelRatio || 1, nivel.dpr || 1), W = Math.max(2, Math.round(innerWidth * dpr)), H = Math.max(2, Math.round(innerHeight * dpr));
  if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; alvo = null; }
  const w = Math.max(2, Math.round(W * escala)), h = Math.max(2, Math.round(H * escala)); if (alvo && alvo.w === w && alvo.h === h) return;
  if (alvoVelho) { gl.deleteFramebuffer(alvoVelho.f); gl.deleteTexture(alvoVelho.t); gl.deleteRenderbuffer(alvoVelho.r); if (alvoVelho.fm) { gl.deleteFramebuffer(alvoVelho.fm); gl.deleteRenderbuffer(alvoVelho.rm); } }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nivel.det ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
  const am = nivel.det ? 4 : 0, f = gl.createFramebuffer(), r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, am, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); alvo = { t, f, r, w, h };
  if (am) { alvo.fm = gl.createFramebuffer(); alvo.rm = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, alvo.rm); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, am, gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.fm); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, alvo.rm); }
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); alvoVelho = alvo;
}
let alvoVelho = null, corpo = null, poseT = 0;

// ---------- estado ----------
const som = new Som(), clima = new Clima();
let velNado = 1.4; { let v = url.get('nado'); try { v ||= localStorage.getItem('nado'); } catch { } if (['0.75', '1', '1.4', '2', '3'].includes(String(+v))) velNado = +v; }
let deitaAntes = false; let praia = 'torres', nomeMar = 'tipico', limpa = false, mar, surf, mem = {}, jogando = false, pausado = false, tempo = 0, camModo = url.has('piloto') ? 2 : 0, fitaP = [], parts = [], entrada = { vira: 0, frente: 0, pulo: false }, avisoT = 0, dicaT = 0, fimT = 0, gotas = 0, auto = url.has('piloto');
const cam = { p: [8, 3, -90], a: [0, 1, -120], fov: 1.1, borra: 0 };

let desl = [0, 0], ceu = [0, 0], eixo = [0, 1];
function montar(p, cen) {
  praia = p; ilhaPara(p); if (mapa) { mapa = null; } recAtual = R.recorde(p); nomeMar = cen || escolherMar(); limpa = nomeMar !== 'ressaca' && Math.random() < ({ praiagrande: 0.45, torres: 0.45, cidreira: 0.35, capao: 0.35 }[p] || 0);
  if (mar) mar.foco = 0; mar = new Mar(p, ventoDoDia(p, CENARIOS[p][nomeMar], nomeMar, Math.random, url.get('vento'))); surf = new Prancha(mar); surf.velNado = velNado; mem = {}; const vd = (mar.cenario.vento_vem_de_graus + 60) * Math.PI / 180; mar.ventoDir = eixo = [Math.sin(vd), -Math.cos(vd)]; // a marola segue o vento medio: girar a cada rajada faria a agua pular
  fitaP = []; parts = []; espr.zerar(); restos = []; vistas = []; cena(p); montarGente(); cam.pronta = false;
}
// Mesma frequencia dos dados: ressaca e rara
function escolherMar() { const r = Math.random(); return r < 0.28 ? 'pequeno' : r < 0.80 ? 'tipico' : r < 0.96 ? 'grande' : 'ressaca'; }
function condicoes() { const t = $('tempo').value, h = $('hora').value; clima.fixo = !!t; clima.definir(t || clima.sortear(praia, nomeMar), true); if (pelaPraia().chave !== gentePor) montarGente(); clima.hora = h ? +h : Math.random() < 0.78 ? 5.5 + Math.random() * 13.5 : Math.random() * 24; }

// ---------- respingos ----------
let modoAnt = '';
let nevoaR = 0;
function solta(p, v, tam, vida, peso, alfa = 0.8, gota = 0) { if (parts.length < nivel.part) parts.push({ p, v, tam, vida, t: 0, peso, alfa, gota, s: Math.random() }); }
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sai = (a = 1) => (Math.random() - 0.5) * a;
let perto = [], pertoT = 0;
function pedras(dt) { // a ondulacao chega, enche e explode na pedra
  if ((pertoT -= dt) < 0) { pertoT = 0.5; perto = margemIlha().filter(m => Math.hypot(m[0] - cam.p[0], m[1] - cam.p[2]) < 130); }
  const A = mar.forcaLargo, w = clima.ventoDir, vm = clima.ventoMs; let n = perto.length ? dt * Math.min(perto.length, 160) * (nivel.part / 900) * 5 : 0; n = Math.floor(n + Math.random());
  while (n-- > 0) {
    const [x, z, nx, nz, ex] = perto[Math.floor(Math.random() * perto.length)], a = mar.largo(x, z), b = mar.largo(x, z, 0.5); if (a < 0.25 * A || b > a + 0.05 * A || b < a - 0.35 * A) continue; // so quando a crista acaba de chegar
    const f = ex * clamp(a / A, 0, 1) * Math.random(), k = Math.sqrt(A / 0.3), y = a + 0.1; if (f < 0.12) continue;
    const sobe = (1.2 + 5.2 * f) * k; for (let i = 0; i < 2 + 4 * f; i++) solta([x - nx * 0.8 + sai(1.4), y, z - nz * 0.8 + sai(1.4)], [-nx * 0.9 + sai(1.6) + w[0] * vm * 0.1, sobe * (0.55 + Math.random() * 0.5), -nz * 0.9 + sai(1.6) + w[1] * vm * 0.1], (0.25 + 0.7 * f * Math.random()) * k, 0.6 + 0.6 * f + Math.random() * 0.4, 0.8, 0.55);
    for (let i = 0; i < 3 + 8 * f; i++) solta([x - nx * 0.6 + sai(1.2), y, z - nz * 0.6 + sai(1.2)], [sai(3.2), sobe * (0.6 + Math.random() * 0.75), sai(3.2)], 0.015 + Math.random() * 0.035, 0.7 + Math.random() * 0.6, 1, 0.9, 1);
  }
}
let resto = 0;
function respingos(dt) {
  maos(dt); if (temIlha(praia) && Math.hypot(cam.p[0] - ILHA.x, cam.p[2] - ILHA.z) < 320) pedras(dt);
  const w = clima.ventoDir, vm = clima.ventoMs;
  if (surf.modo === 'ar' && modoAnt === 'surfando') for (let i = 0; i < 70 * nivel.part / 900 + 14; i++) { const gota = Math.random() < 0.5; solta([surf.x + sai(0.8), surf.y + 0.05, surf.z + sai(0.8)], [surf.vx * 0.4 + sai(2.4), 1.5 + Math.random() * 3.5, surf.vz * 0.4 + sai(2.4)], gota ? 0.02 + Math.random() * 0.03 : 0.2 + Math.random() * 0.4, 0.6 + Math.random() * 0.6, gota ? 1 : 0.8, gota ? 0.9 : 0.6, gota ? 1 : 0); } // leque ao sair da crista
  modoAnt = surf.modo;
  if (surf.jato > 0.05 && surf.modo !== 'ar') { // leque da borda na curva
    resto += dt * surf.jato * (520 + 75 * surf.veloc) * (nivel.part / 900); const f = [Math.sin(surf.rumo), 0, Math.cos(surf.rumo)], r = [-f[2], 0, f[0]], l = -Math.sign(surf.inclina || 1);
    while (resto > 1) { resto--; const k = 1.5 + Math.random() * 6.5 * surf.jato, a = -0.75 + Math.random() * 0.9, gota = Math.random() < 0.45; solta([surf.x + f[0] * a + r[0] * l * 0.2, surf.y + 0.05, surf.z + f[2] * a + r[2] * l * 0.2], [surf.vx * 0.55 + r[0] * l * k + sai(1), 1.4 + Math.random() * 6 * surf.jato, surf.vz * 0.55 + r[2] * l * k + sai(1)], gota ? 0.018 + Math.random() * 0.035 : 0.16 + Math.random() * 0.45, 0.5 + Math.random() * 0.6, gota ? 1 : 0.8, gota ? 0.9 : 0.6, gota ? 1 : 0); }
  }
  if (surf.modo === 'surfando' && surf.veloc > 4.5 && !surf.caldo) { // cortina de nevoa que a borda levanta: grande, mole, demora a cair
    nevoaR += dt * clamp((surf.veloc - 4) / 5, 0, 1) * (45 + 160 * (surf.jato || 0)) * (nivel.part / 900); const f = [Math.sin(surf.rumo), 0, Math.cos(surf.rumo)], r = [-f[2], 0, f[0]], l = -Math.sign(surf.inclina || 1);
    while (nevoaR > 1) { nevoaR--; const a = -0.9 + Math.random() * 0.7, k = 1 + Math.random() * (2 + 5 * (surf.jato || 0)); solta([surf.x + f[0] * a + r[0] * l * 0.25, surf.y + 0.1, surf.z + f[2] * a + r[2] * l * 0.25], [surf.vx * 0.35 + r[0] * l * k + sai(0.8), 0.8 + Math.random() * (1.6 + 4 * (surf.jato || 0)), surf.vz * 0.35 + r[2] * l * k + sai(0.8)], 0.45 + Math.random() * 0.9, 1.1 + Math.random() * 1.1, 0.10, 0.30 + 0.25 * (surf.jato || 0), 0); }
  }
  for (const o of mar.ondas) { // labio batendo na base e nevoa que o vento arranca da crista
    if (Math.abs(o.z - cam.p[2]) > 95) continue; const n = nivel.part / 500;
    for (let i = 0; i < 10 * n; i++) {
      const x = cam.p[0] + sai(58), b = mar.estagio(o, x); if (b < -1.2 || b > 5) continue; const H = mar.local(o, x).H; if (H < 0.35) continue;
      if (b > 0.75 && b < 1.7 && Math.random() < dt * 34) { const q = mar.ponto(x, o.z + 0.9 * H); solta([x, q.y + 0.1 * H, o.z + 0.9 * H + q.dz + curva(x)], [sai(2.5), (0.7 + Math.random()) * 1.9 * Math.sqrt(H), o.c * (0.65 + Math.random() * 0.4)], (0.35 + Math.random() * 0.7) * Math.sqrt(H), 0.7 + Math.random() * 0.6, 0.8, 0.62); }
      else if (b > 0.10 && b <= 1.25) { // a borda inteira se desfaz: veu, gotas que caem da ponta e cabeleira da crista
        const q0 = o.z + 0.3 * (0.85 * H + 0.12), q = mar.ponto(x, q0), z0 = q0 + q.dz + curva(x), raiz = Math.sqrt(Math.max(H, 0.5));
        const k = smoothstep(0.1, 0.8, b) * (1 - smoothstep(1.0, 1.25, b)), folga = parts.length < 0.7 * nivel.part;
        if (Math.random() < dt * 30) solta([x + sai(0.25), q.y + sai(0.12), z0 + sai(0.15)], [sai(0.9), -0.1 + Math.random() * 0.7, o.c * (0.95 + 0.2 * o.cav)], (0.28 + Math.random() * 0.40) * raiz, 0.45 + Math.random() * 0.45, 0.22, 0.20 + Math.random() * 0.12, 0);
        if (folga) {
          for (let c = 110 * dt * k + Math.random(); c >= 1; c--) { const s = Math.random(); // seguem o labio e caem
            solta([x + sai(0.7), q.y + sai(0.3) * raiz, z0 + sai(0.25)], [sai(1.2), -0.6 + Math.random() * 1.4, o.c * (1 + 0.3 * Math.random())], 0.02 + s * s * 0.06, 0.3 + Math.random() * 0.35, 1, 0.95, 1); }
          const qc = mar.ponto(x, o.z), kc = smoothstep(-0.2, 0.6, b) * (1 - smoothstep(1.0, 1.25, b));
          for (let c = 40 * dt * kc + Math.random(); c >= 1; c--) // o topo solta gotas para cima e para tras; o vento leva
            solta([x + sai(0.8), qc.y + 0.05, o.z + qc.dz + curva(x) + sai(0.3)], [sai(1), (1.5 + Math.random() * 2.5) * raiz * 0.7, -o.c * (0.1 + 0.3 * Math.random())], 0.015 + Math.random() * 0.035, 0.45 + Math.random() * 0.45, 1, 0.85, 1);
        }
      }
      else if (b < 0.9 && vm > 3.5 && Math.random() < dt * vm * 0.9) { const q = mar.ponto(x, o.z); solta([x, q.y, o.z + q.dz + curva(x)], [w[0] * vm * 0.6 + sai(), 0.5 + Math.random() * 1.1, o.c * 0.5 + w[1] * vm * 0.5], 0.22 + Math.random() * 0.5, 0.5 + Math.random() * 0.7, 0.22, 0.26); }
      else if (b > 1.25 && b < 4.5 && Math.random() < dt * 16) { const f = 0.5 + Math.random() * 0.9, q = mar.ponto(x, o.z + f * H); solta([x + sai(1.5), q.y + 0.15 * H, o.z + f * H + q.dz + curva(x)], [sai(1.2), (0.6 + Math.random() * 1.4) * Math.sqrt(H), o.c * (0.75 + Math.random() * 0.3)], (0.5 + Math.random() * 0.9) * Math.sqrt(H), 0.9 + Math.random() * 0.9, 0.25, 0.34); } // a espuma da quebra ferve e solta nevoa: tapa a silhueta lisa do monte branco
      else if (b > 1.6 && Math.random() < dt * 5) { const q = mar.ponto(x, o.z + 0.8 * H); solta([x, q.y + 0.1, o.z + 0.8 * H + q.dz + curva(x)], [sai(1.6), 1 + Math.random() * 1.7, o.c * 0.8], 0.2 + Math.random() * 0.4, 0.5, 0.9, 0.5); }
    }
  }
  if (praia === 'cidreira' && Math.abs(surf.x - PLAT.x) < 90) for (const o of mar.ondas) if (o.z > PLAT.fim && Math.random() < dt * 5) { const y = mar.ponto(PLAT.x, o.z).y; solta([PLAT.x + (Math.random() < 0.5 ? -2.9 : 2.9), y, o.z + curva(PLAT.x)], [sai(2), 2 + Math.random() * 2, 2], 0.5, 0.7, 1, 0.5); }
  let n = 0;
  for (const p of parts) {
    p.t += dt; const a = 1 - Math.exp(-dt * (p.peso < 0.5 ? 2.2 : 0.7)); p.v[0] += (w[0] * vm * 0.8 - p.v[0]) * a; p.v[2] += (w[1] * vm * 0.8 - p.v[2]) * a; p.v[1] -= 9.81 * p.peso * dt; for (let i = 0; i < 3; i++) p.p[i] += p.v[i] * dt;
    if (p.t < p.vida && n < MAXP) { const u = p.t / p.vida; dPart.set([...p.p, p.tam * (p.gota ? 1 : 1 + u * 2.2), p.alfa * (1 - u) * Math.min(1, u * 9), p.s, p.gota, 0], n++ * 8); }
  }
  parts = parts.filter(p => p.t < p.vida); return n;
}

// ---------- mao batendo na agua ----------
const bates = [], maoA = [{}, {}], dBate = new Float32Array(32);
function bater(x, q, f) { bates.push({ x, q, t: 0, f }); if (bates.length > 8) bates.shift(); }
function maos(dt) {
  for (const b of bates) b.t += dt; while (bates.length && bates[0].t > 2.6) bates.shift();
  dBate.fill(0); bates.forEach((b, i) => dBate.set([b.x, b.q, b.t, b.f], i * 4));
  if (!corpo || dt < 0.002 || !['remando', 'surfando'].includes(surf.modo) || surf.fundo > 0.4) { maoA[0].d = maoA[1].d = null; return; }
  corpo.maos.forEach((p, i) => {
    const m = maoA[i], a = mar.altura(p[0], p[2]), d = p[1] < a.y + 0.03, v = m.p ? V.vez(V.men(p, m.p), 1 / dt) : [0, 0, 0], r = V.men(v, [surf.vx, 0, surf.vz]), forca = clamp(Math.hypot(...r) / 2.2, 0, 1); m.p = p; m.rel = (m.rel || 0) + dt;
    const gota = (n, k) => { for (let j = 0; j < n; j++) solta([p[0] + sai(0.10), a.y + 0.02, p[2] + sai(0.10)], [surf.vx * 0.4 + sai(1.5) * k, (0.5 + Math.random() * 1.5) * k, surf.vz * 0.4 + sai(1.5) * k], 0.010 + Math.random() * 0.020, 0.35 + Math.random() * 0.35, 1, 0.9, 1); };
    if (d && m.d === false && forca > 0.15) { bater(p[0], a.q, 0.5 + 0.5 * forca); gota(14, 0.7 + 0.6 * forca); for (let j = 0; j < 3; j++) solta([p[0], a.y + 0.03, p[2]], [sai(0.6), 0.5 + Math.random() * 0.6, sai(0.6)], 0.10 + Math.random() * 0.12, 0.35, 0.8, 0.45); if (jogando) som.mao(forca); m.rel = 0; }
    else if (d && forca > 0.2 && m.rel > 0.13) { m.rel = 0; bater(p[0], a.q, 0.45 * forca); gota(3, 0.6); }
    else if (!d && m.d) gota(5, 0.5); // agua escorrendo da mao que sai
    m.d = d;
  });
}

// ---------- esteira ----------
let fitaRelogio = 0;
function esteira(dt) {
  fitaRelogio += dt;
  if (fitaRelogio > 0.07) { fitaRelogio = 0; fitaP.push({ x: surf.x, q: surf.s.q - (surf.s.onda ? 0 : 0), o: surf.s.onda, d: surf.s.d, t: tempo, k: surf.modo === 'surfando' ? clamp((surf.veloc - 2) / 5, 0, 1) * (0.8 + 0.6 * surf.jato) : 0 }); if (fitaP.length > NF) fitaP.shift(); }
  let n = 0; const pt = {}, ids = [0, 1, 2, 2, 1, 3]; let ant = null;
  for (let i = 0; i < fitaP.length; i++) {
    const f = fitaP[i], id = tempo - f.t, k = f.k * Math.exp(-id / 5.0); f.q -= dt * 0.25;
    if (k < 0.02) { ant = null; continue; } const g = fitaP[Math.min(i + 1, fitaP.length - 1)], h = fitaP[Math.max(i - 1, 0)], dx = g.x - h.x, dq = g.q - h.q, l = Math.hypot(dx, dq) || 1, w = 0.22 + id * 0.34, v = [];
    for (const s of [-1, 1]) { const x = f.x - dq / l * w * s, q = f.q + dx / l * w * s; mar.ponto(x, q, pt); v.push([x, pt.y + 0.035, q + pt.dz + curva(x), 1, s, k, x, q]); }
    if (Math.abs(v[0][1] - v[1][1]) > 0.6 * w + 0.12) { ant = null; continue; } // parede em pe: a faixa viraria uma folha no ar
    if (ant) { const c = [...ant, ...v]; for (const j of ids) dFita.set(c[j], n++ * 8); } ant = v;
  }
  return n;
}

// ---------- camera ----------
// 0 atras do surfista, 1 livre; 2 a 4 sao angulos de filmagem
let lento = 1, lentoLig = true; try { lentoLig = localStorage.getItem('lento') !== '0'; } catch { }
const CAMERAS = ['Atrás do surfista', 'Livre', 'Da onda', 'Da areia', 'De frente', 'Drone'], giroCam = { a: 0, h: 0.3, r: 6 };
function trocarCamera(m) {
  if (m === 1) { const d = V.men(cam.p, [surf.x, surf.y + 0.8, surf.z]), r = Math.hypot(...d) || 1; giroCam.a = Math.atan2(d[0], d[2]); giroCam.h = clamp(Math.asin(d[1] / r), 0.05, 1.3); giroCam.r = clamp(r, 3, 12); }
  else if (document.pointerLockElement) { soltei = true; document.exitPointerLock(); }
  camModo = m; cam.modo = ''; try { if (!auto) localStorage.setItem('camera', m); } catch { } guia(true); avisar('Câmera: ' + CAMERAS[m].toLowerCase());
}
function girar(dx, dy) { giroCam.a -= dx; giroCam.h = clamp(giroCam.h + dy, -0.12, 1.45); }
let soltei = false;
function camera(dt) {
  const s = surf; let p, a, fov = 1.12, rig = 4;
  if (!jogando && !auto && naIlha()) { const u = 1.2 + tempo * 0.03; p = [ILHA.x + Math.cos(u) * 150, 8, ILHA.z + Math.sin(u) * 160]; a = [ILHA.x + Math.cos(u) * 10, 0.5, ILHA.z]; fov = 0.8; rig = 1.2; }
  else if (!jogando && !auto && visita === 'areia') { const u = tempo * 0.05, x = LUGAR[praia].centro + Math.sin(u) * 22; p = [x, 2.1, curva(x) + 1]; a = [x + 8 * Math.cos(u), 1.2, 24]; fov = 0.85; rig = 1.2; }
  else if (!jogando && !auto) { // abertura: passeio lento olhando a onda quebrar
    const u = tempo * 0.045, H = mar.cenario.altura_quebra_estimada_m; if (cam.mar !== mar) { cam.mar = mar; cam.zb = -600; while (cam.zb < -40 && mar.agua(cam.zb) > H / 0.78) cam.zb++; }
    p = [Math.sin(u) * 24 - 6, 1.7 + H * 0.45 + Math.sin(u * 1.7) * 0.4, cam.zb + 27 + Math.cos(u * 0.8) * 5]; a = [p[0] - 30 - 10 * Math.cos(u * 0.6), 1.2, cam.zb - 8]; fov = 0.85; rig = 1.2;
  } else if (camModo === 0) { // sempre nas costas, para onde a prancha aponta
    const v = Math.hypot(s.vx, s.vz), anda = s.modo === 'surfando' || s.modo === 'ar', ex = r => 1 - Math.exp(-r * dt), H = anda ? Math.max(s.s.H || 1, 1) : 1;
    const d0 = anda && v > 2 ? [s.vx / v, 0, s.vz / v] : [Math.sin(s.rumo), 0, Math.cos(s.rumo)]; if (!cam.pronta || cam.modo !== 'atras') { cam.d = d0; cam.sai = 0; } cam.modo = 'atras';
    if (s.modo !== 'caldo') { const de = Math.atan2(cam.d[0], cam.d[2]), g = Math.atan2(d0[0], d0[2]) - de, r = de + Math.atan2(Math.sin(g), Math.cos(g)) * ex(anda ? 4.5 : 3.2); cam.d = [Math.sin(r), 0, Math.cos(r)]; }
    const pe = s.modo === 'andando', d = cam.d, longe = anda ? 6.5 : pe ? 3.4 : 4.6; p = [s.x - d[0] * longe, 0, s.z - d[2] * longe + (anda ? 1.2 : 0)];
    if (s.modo === 'caldo') { p = [s.x - d[0] * 1.2, 0, s.z + 4.4]; } // no caldo, filma do lado da praia: por tras so se via a parede de agua
    // a parede e o labio nao podem tapar a vista: a camera foge para o lado da praia
    const alto = s.y + (anda ? 1.85 : pe ? 2.55 : s.modo === 'caldo' ? 2.3 : 1.95), limpa = f => { for (const u of [1, 0.66, 0.33]) { const x = mix(s.x, p[0], u), z = mix(s.z, p[2] + f, u), q = mar.altura(x, z); if (q.y > mix(s.y + 0.7, alto, u) - 0.25 || mar.teto(x, z, q.q, q.y, H)) return false; } return true; };
    let foge = 0; cam.vez = (cam.vez || 0) + 1; if (anda && cam.vez % 4 && cam.alvoSai !== undefined) foge = cam.alvoSai; // olha o caminho a cada 4 quadros: a conta e cara
    else if (anda) { foge = Math.max(0, cam.alvoSai - 0.5 || 0); while (foge < 7 && !limpa(foge)) foge += 0.5; } cam.alvoSai = foge;
    cam.sai = mix(cam.sai, foge, ex(foge > cam.sai ? 7 : 1.6)); p[2] += cam.sai;
    p[1] = Math.max(alto, mar.altura(p[0], p[2]).y + 0.6); a = s.modo === 'caldo' ? [s.x, s.y + 0.3, s.z - 1.5] : [s.x + d[0] * 3, s.y + 0.75, s.z + d[2] * 3 - (anda ? 1.4 : 0)]; fov = 0.98 + clamp((v - 5) / 9, 0, 1) * 0.22; rig = 12; // em pe, mira um pouco para a parede da onda
  } else if (camModo === 1) { // livre: gira em volta do surfista
    const c = Math.cos(giroCam.h); p = [s.x + Math.sin(giroCam.a) * c * giroCam.r, s.y + 0.8 + Math.sin(giroCam.h) * giroCam.r, s.z + Math.cos(giroCam.a) * c * giroCam.r]; a = [s.x, s.y + 0.8, s.z]; fov = 0.98; rig = 18;
  } else if (camModo === 3) { p = [s.x * 0.8 + 14, 4.2, 6 + curva(s.x)]; a = [s.x, s.y + 0.8, s.z]; const d = Math.hypot(...V.men(p, a)); fov = clamp(15 / d, 0.10, 0.7); rig = 6; }
  else if (camModo === 5) { // drone: alto e atras, a onda inteira e o surfista na parede
    const v = Math.hypot(s.vx, s.vz), d0 = v > 2 ? [s.vx / v, 0, s.vz / v] : [Math.sin(s.rumo), 0, Math.cos(s.rumo)]; cam.d = V.uni(V.mix(cam.d || d0, d0, 1 - Math.exp(-1.5 * dt))); const d = cam.d, H = Math.max(s.s?.H || 1, 1);
    p = [s.x - d[0] * (7.5 + H), s.y + 3.6 + 0.9 * H, s.z - d[2] * (7.5 + H) + 4.5]; a = [s.x + d[0] * 2.5, s.y + 0.3, s.z - 0.6]; fov = 0.86; rig = 3.5; }
  else if (camModo === 4) { const l = Math.sign(s.vx || 1); p = [s.x + l * 5.5, s.y + 0.7, s.z + 4.2]; a = [s.x, s.y + 0.7, s.z]; fov = 0.95; rig = 5; }
  else if (s.modo !== 'surfando' && s.modo !== 'ar') { p = [s.x + 2.4, s.y + 1.15, s.z + 6.2]; a = [s.x - 1.2, s.y + 0.85, s.z - 5]; fov = 0.90; rig = 2.6; cam.modo = 'rema'; }
  else { // rente a agua, atras e do lado da praia: a parede e que ocupa a tela
    const v = Math.hypot(s.vx, s.vz) || 1, H = Math.max(s.s.H || 1, 1), d0 = [s.vx / v, 0, s.vz / v], ex = r => 1 - Math.exp(-r * dt); cam.d = V.uni(V.mix(cam.d || d0, d0, ex(5))); const d = cam.d;
    const tubo = cam.tuboT = s.tubo > 0.25 ? 0.6 : Math.max(0, (cam.tuboT || 0) - dt), lado = Math.sign(s.vx || 1); // no tubo, filma da boca olhando para dentro
    const quer = tubo > 0 ? Math.atan2(lado * 5, 1.2) : Math.atan2(-d[0] * 5.9, -d[2] * 2.3 + 3.9), raio = tubo > 0 ? 4.4 : 6.2 + 0.35 * H;
    if (!cam.pronta || cam.modo !== 'onda') { cam.ang = quer; cam.raio = raio; cam.sai = 0; } cam.modo = 'onda';
    cam.ang += Math.atan2(Math.sin(quer - cam.ang), Math.cos(quer - cam.ang)) * ex(tubo > 0 ? 3.2 : 2.1); cam.raio = mix(cam.raio, raio, ex(3));
    p = [s.x + Math.sin(cam.ang) * cam.raio, 0, s.z + Math.cos(cam.ang) * cam.raio];
    const tapa = f => { if (mar.altura(p[0], p[2] + f).y > s.y + 0.25 + 0.12 * H) return true; for (const u of [0.35, 0.7]) { const x = mix(s.x, p[0], u), z = mix(s.z, p[2] + f, u); if (mar.altura(x, z).y > s.y + 0.55 + u * (0.7 * H - 0.4)) return true; } return false; };
    let foge = 0; while (foge < 7 && tapa(foge)) foge += 0.35; cam.sai = mix(cam.sai, foge, ex(foge > cam.sai ? 9 : 2)); p[2] += cam.sai;
    const agua = mar.altura(p[0], p[2]).y; p[1] = Math.min(agua + 0.78 + 0.05 * H, Math.max(s.y + 0.7 * H, agua + 0.6)); a = tubo > 0 ? [s.x, s.y + 0.55, s.z] : [s.x + d[0] * 3.4, s.y + 0.35 + 0.26 * H, s.z + d[2] * 2.2 - 0.9];
    fov = tubo > 0 ? 0.80 : 0.86 + clamp((v - 5) / 9, 0, 1) * 0.07; rig = 14;
  }
  if ((camModo === 0 || camModo === 2 || camModo === 5) && s.modo === 'ar' && (jogando || auto)) { // aereo: a camera desce para o lado e olha para cima, com o ceu atras
    const v = Math.hypot(s.vx, s.vz) || 1, d = [s.vx / v, 0, s.vz / v], r = [d[2], 0, -d[0]], l = r[2] > 0 ? 1 : -1, ag = mar.altura(s.x, s.z).y;
    p = [s.x + r[0] * l * 4.6 - d[0] * 2.2, Math.max(ag + 0.5, s.y - 0.9), s.z + r[2] * l * 4.6 - d[2] * 2.2]; a = [s.x + d[0] * 0.6, s.y + 0.55, s.z + d[2] * 0.6]; fov = 0.78; rig = 4.5; }
  const lz = p[2] - curva(p[0]), y0 = lz < 3 ? mar.altura(p[0], p[2]).y + 0.55 : lz * 0.028 + 0.5; p[1] = Math.max(p[1], y0, lz < -1000 && temIlha(praia) ? chaoIlha(p[0], p[2]) + 0.7 : -9);
  // acompanha o surfista e so amortece a posicao em relacao a ele
  const s0 = [s.x, s.y, s.z]; if (cam.ant && cam.pronta && (jogando || auto) && camModo !== 3) { const m = V.men(s0, cam.ant); if (Math.hypot(...m) < 3) { cam.p = V.mais(cam.p, [m[0], m[1] * 0.5, m[2]]); cam.a = V.mais(cam.a, [m[0], m[1] * 0.5, m[2]]); } } cam.ant = s0;
  const k = cam.pronta ? 1 - Math.exp(-rig * dt) : 1; cam.p = V.mix(cam.p, p, k); cam.a = V.mix(cam.a, a, cam.pronta ? 1 - Math.exp(-rig * 1.6 * dt) : 1); cam.fov = mix(cam.fov, fov, k); cam.pronta = true;
  if (camModo === 0 && (jogando || auto)) { const dx = cam.p[0] - s.x, dz = cam.p[2] - s.z, dh = Math.hypot(dx, dz), mn = s.modo === 'andando' ? 2.6 : 3.6; if (dh < mn) { const u = dh > 0.05 ? [dx / dh, dz / dh] : [-Math.sin(s.rumo), -Math.cos(s.rumo)]; cam.p[0] = s.x + u[0] * mn; cam.p[2] = s.z + u[1] * mn; } }
  if (cam.p[2] - curva(cam.p[0]) < 3) cam.p[1] = Math.max(cam.p[1], mar.altura(cam.p[0], cam.p[2]).y + 0.35);
  cam.rola = mix(cam.rola || 0, (camModo === 0 || camModo === 2 && !cam.tuboT) && s.modo === 'surfando' ? s.inclina * (camModo ? 0.085 : 0.05) : 0, 1 - Math.exp(-4 * dt));
}

// ---------- desenho ----------
// ---------- corpo humano ----------
let malha = null; const troca = {};
function montarCorpo() {
  const { p, n, juntas } = DADOS, buf = (d, alvo = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(alvo, b); gl.bufferData(alvo, d, gl.STATIC_DRAW); return b; };
  const bo = buf(p.osso), bp = buf(p.peso), bt = buf(p.pinta), J = juntas.homem, topo = [];
  for (let i = 0; i < p.i0.length; i += 3) { let cabe = true; for (let k = 0; k < 3; k++) { const v = p.i0[i + k], y = p.p_homem[v * 3 + 1] / 16383.5, z = p.p_homem[v * 3 + 2] / 16383.5; cabe &&= p.pinta[v * 4 + 3] < 9 && y > J.olhoR[1] - 0.085 && (y > J.olhoR[1] + 0.045 || z < J.olhoR[2] - 0.035); } if (cabe) topo.push(p.i0[i], p.i0[i + 1], p.i0[i + 2]); }
  const monta = (tipo, idx) => {
    const a = gl.createVertexArray(), pos = buf(p['p_' + tipo]), nor = buf(p['n_' + tipo]); gl.bindVertexArray(a);
    const at = (i, b, n, t, norm, int) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); int ? gl.vertexAttribIPointer(i, n, t, 0, 0) : gl.vertexAttribPointer(i, n, t, norm, 0, 0); };
    at(0, pos, 3, gl.SHORT, true); at(1, nor, 4, gl.BYTE, true); at(2, bo, 4, gl.UNSIGNED_BYTE, false, true); at(3, bp, 4, gl.UNSIGNED_BYTE, true); at(4, bt, 4, gl.UNSIGNED_BYTE, true);
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: idx.length };
  };
  malha = { alta: monta('homem', p.i0), baixa: monta('homem', p.i1), cabelo: monta('homem', new Uint16Array(topo)), J };
}
montarCorpo();
function ossosDoCorpo(c) {
  const L = c.LH, P2 = c.LP, vira = c.emPe, r = v => vira ? V.vez(v, -1) : v, par = a => vira ? [a[1], a[0]] : a; // em pe, a mao da frente e a esquerda
  const alvo = { h: c.h, cimaH: c.baixo, dirH: r(L), cimaP: c.eixo, dirP: r(P2), olha: c.olha, topo: c.topo, pes: par(c.pes), maos: par(c.maosPose) }, o = [surf.x, surf.y, surf.z], emPe = m => m === 'surfando' || m === 'ar';
  if (troca.modo !== surf.modo) { const g = surf.rumo - (troca.r ?? surf.rumo); troca.de = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))) > 1.4 || emPe(troca.modo) && emPe(surf.modo) ? null : troca.q2; troca.dur = troca.modo === 'remando' && surf.modo === 'surfando' ? 0.42 : 0.3; troca.o = troca.p; troca.modo = surf.modo; troca.t = 0; } troca.r = surf.rumo; troca.t += clamp(tempo - (troca.q ?? tempo), 0, 0.3); troca.q = tempo;
  const k = clamp(troca.t / (troca.dur || 0.3), 0, 1), q = troca.de && k < 1 ? misturaPose(troca.de, alvo, k * k * (3 - 2 * k), V.men(o, troca.o)) : alvo; troca.q2 = q; troca.p = o; return esqueleto(malha.J, q);
}
// Troca de pose sem derreter o corpo: mistura os alvos (onde vai o quadril, as maos, os pes) e refaz o esqueleto, que mantem o tamanho dos ossos.
// Misturar os ossos prontos fazia braco virar fita e pe atravessar a prancha.
function misturaPose(a, b, k, desloca) {
  const pos = (x, y) => V.mix(V.mais(x, desloca), y, k), dir = (x, y) => { const m = V.mix(x, y, k), l = Math.hypot(...m); return l > 1e-3 ? V.vez(m, 1 / l) : y; };
  return { h: pos(a.h, b.h), cimaH: dir(a.cimaH, b.cimaH), dirH: dir(a.dirH, b.dirH), cimaP: dir(a.cimaP, b.cimaP), dirP: dir(a.dirP, b.dirP), olha: dir(a.olha, b.olha), topo: dir(a.topo, b.topo),
    pes: b.pes.map((p, i) => ({ alvo: pos(a.pes[i].alvo, p.alvo), dir: dir(a.pes[i].dir, p.dir), alto: dir(a.pes[i].alto, p.alto), joelho: dir(a.pes[i].joelho, p.joelho), patela: dir(a.pes[i].patela || a.pes[i].joelho, p.patela || p.joelho) })),
    maos: b.maos.map((m, i) => ({ alvo: pos(a.maos[i].alvo, m.alvo), dir: dir(a.maos[i].dir, m.dir), costas: dir(a.maos[i].costas, m.costas), cotovelo: dir(a.maos[i].cotovelo, m.cotovelo), guia: dir(a.maos[i].guia || a.maos[i].cotovelo, m.guia || m.cotovelo), fecha: mix(a.maos[i].fecha, m.fecha, k) })) };
}

// ---------- gente na praia ----------
let lobos = null, visita = ''; const naIlha = () => visita === 'ilha' && temIlha(praia);
let dens = 'media', praiaCheia = null, multi = null, ocupa = null;
// Quanta gente o tempo deixa na praia (fotos reais: com chuva a areia esvazia; em temporal e ressaca ninguem entra no mar, bandeira vermelha)
const GENTE_TEMPO = { sol: 1, nuvens: 0.9, nublado: 0.55, cerracao: 0.35, chuva: 0.12, temporal: 0.04 };
let gentePor = '';
function pelaPraia() { const t = clima.tipo, f = (GENTE_TEMPO[t] ?? 1) * (nomeMar === 'ressaca' ? 0.6 : 1), semAgua = t === 'temporal' || nomeMar === 'ressaca'; return { f, semAgua, chave: f + '|' + semAgua }; }
function montarGente() {
  if (!multi) {
    const { p } = DADOS, at = atlas(), tx = gl.createTexture(), buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, at.w, at.h, 0, gl.RGBA, gl.FLOAT, at.d); gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(null); const bo = buf(p.gosso), bp = buf(p.gpeso), bt = buf(p.gpinta), ref = { h: 'h_medio', m: 'm_media', c: 'c_claro' }, posDe = {}; for (const k of DADOS.povo) posDe[k] = buf(p['gp_' + k]);
    const malhas = DADOS.povo.map(tipo => { const nor = buf(p['gn_' + tipo]); return [p.g1, p.g2, p.g3, p.g4, p.gcab].map(idx => {
      const a = gl.createVertexArray(), inst = gl.createBuffer(), e = gl.createBuffer(); gl.bindVertexArray(a); const liga = (i, b, n, t, norm, int) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); int ? gl.vertexAttribIPointer(i, n, t, 0, 0) : gl.vertexAttribPointer(i, n, t, norm, 0, 0); };
      liga(0, posDe[tipo], 3, gl.SHORT, true); liga(1, nor, 4, gl.BYTE, true); liga(2, bo, 4, gl.UNSIGNED_BYTE, false, true); liga(3, bp, 4, gl.UNSIGNED_BYTE, true); liga(4, bt, 4, gl.UNSIGNED_BYTE, true); liga(9, posDe[ref[tipo[0]]], 3, gl.SHORT, true);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, inst, n: idx.length }; }); });
    // de perto: o nivel 0 usa a malha com pele, e o cabelo tem malha propria
    const textura = img => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.bindTexture(gl.TEXTURE_2D, null); return t; }, texDe = Object.fromEntries(Object.entries(PERTO.img).map(([k, i]) => [k, textura(i)]));
    const pp = PERTO.p, junta = (at, idx, ni) => { // at: [lugar, buffer, n, tipo, normalizado, inteiro]
      const a = gl.createVertexArray(), inst = gl.createBuffer(), e = gl.createBuffer(); gl.bindVertexArray(a); for (const [i, b, n, t, norm, int] of at) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); int ? gl.vertexAttribIPointer(i, n, t, 0, 0) : gl.vertexAttribPointer(i, n, t, norm, 0, 0); }
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let i = 0; i < ni; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, inst, n: idx.length }; };
    gl.bindVertexArray(null); const qo = buf(pp.osso), qp = buf(pp.peso), qt = buf(pp.pinta), qu = buf(pp.uv), ql = {}; for (const k of DADOS.povo) ql[k] = buf(pp['p_' + k]);
    DADOS.povo.forEach((k, i) => { const nor = buf(pp['n_' + k]); malhas[i][0] = junta([[0, ql[k], 3, gl.SHORT, true], [1, nor, 4, gl.BYTE, true], [2, qo, 4, gl.UNSIGNED_BYTE, false, true], [3, qp, 4, gl.UNSIGNED_BYTE, true], [4, qt, 4, gl.UNSIGNED_BYTE, true], [9, ql[ref[k[0]]], 3, gl.SHORT, true], [10, qu, 2, gl.UNSIGNED_SHORT, true]], pp.i, 4); malhas[i][0].tex = texDe['pele_' + PELE_DE[k]]; });
    const cabelos = PERTO.cabelos.map(c => ({ ...junta([[0, buf(pp['cp_' + c]), 3, gl.SHORT, true], [1, buf(pp['cn_' + c]), 4, gl.BYTE, true], [2, buf(pp['cu_' + c]), 2, gl.UNSIGNED_SHORT, true]], pp['ci_' + c], 3), tex: texDe['cabelo_' + c], aj: DADOS.povo.map(k => new Float32Array(PERTO.ajuste[c + '/' + k])) }));
    const sa = gl.createVertexArray(), sb = gl.createBuffer(); gl.bindVertexArray(sa); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(0, 1); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null);
    const daImg = new Map(), pessoas = PESSOAS.map(q => {
      const a = gl.createVertexArray(), inst = gl.createBuffer(), e = gl.createBuffer(), tex = daImg.get(q.img) || gl.createTexture();
      if (!daImg.has(q.img)) { daImg.set(q.img, tex); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, q.img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      gl.bindVertexArray(a); [[q.p, 3, gl.SHORT, 1], [q.n, 4, gl.BYTE, 1], [q.o, 4, gl.UNSIGNED_BYTE, 0], [q.w, 4, gl.UNSIGNED_BYTE, 1], [q.u, 2, gl.UNSIGNED_SHORT, 1]].forEach(([d, n, t, norm], i) => { buf(d); gl.enableVertexAttribArray(i); i === 2 ? gl.vertexAttribIPointer(i, n, t, 0, 0) : gl.vertexAttribPointer(i, n, t, !!norm, 0, 0); });
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, q.i, gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, null); return { a, inst, tex, n: q.i.length, m: new Float32Array(q.m) };
    });
    multi = { pessoas, cabelos, malhas, sa, sb, corpos: DADOS.povo.map(k => { const J = DADOS.juntas[ref[k[0]]]; return { uCorpo: [J.pescoco[1] + 0.005, J.seio[1], J.seio[0], J.coxaR[1]], uOlhoM: V.mix(J.olhoR, J.olhoL, 0.5), uOlhoR: [J.olhoR[0], J.olhoR[1], J.olhoR[2], J.raio] }; }) };
  }
  if (praiaCheia?.mov) { gl.deleteVertexArray(praiaCheia.mov.a); gl.deleteBuffer(praiaCheia.mov.b); }
  const pg = pelaPraia(); gentePor = pg.chave;
  const q = povo(praia, DENSIDADES[dens] * POR_NIVEL[nomeNivel] * cortaGente * pg.f, 0, pg.semAgua), mv = moveis(praia, q.tendas); praiaCheia = { ...q, trechos: mv.trechos, mov: mv.v.length ? objeto(new Float32Array(mv.v), [3, 3, 4]) : null };
}
// a praia esvazia de noite, na chuva e no temporal
const quantoOcupa = () => clamp((1 - clima.noite) * (1 - 1.05 * suave(0.1, 0.6, clima.v.chuva)) * (1 - 0.45 * suave(0.55, 0.95, clima.v.nuvens)), 0, 1);
function verGente(fr) { if (!praiaCheia) return null; ocupa = ocupa === null ? quantoOcupa() : mix(ocupa, quantoOcupa(), 0.01); const eu = jogando || auto ? [surf.x, surf.y, surf.z] : [1e4, 0, 1e4]; return mover(praiaCheia, tempo, mar, cam.p, fr, eu, Math.min(1, ocupa * 1.02), clima.sol, nomeNivel === 'baixa' ? 0 : 7, Math.hypot(1, alvo.w / alvo.h) * Math.tan(cam.fov / 2) * 1.1); }

const UM = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function desenhar(nPart, nFita) {
  dimensionar(); const { w, h } = alvo, asp = w / h, treme = surf.modo === 'surfando' && jogando ? surf.veloc * 0.0011 : 0;
  const alvoC = V.mais(cam.a, [sai(treme * 6), sai(treme * 6), 0]), fr = V.uni(V.men(alvoC, cam.p)), dir = V.uni(V.cru(fr, [0, 1, 0])), ver = M.olhar(cam.p, alvoC, V.mais([0, 1, 0], V.vez(dir, cam.rola || 0))), pr = M.persp(asp < 0.8 ? Math.min(1.5, cam.fov * 1.25) : cam.fov, asp, 0.12, 9000), VP = M.mul(pr, ver);
  const visto = jogando || auto; corpo = visto ? pose(surf, tempo, mem, mar, clamp(tempo - poseT, 0, 0.1)) : corpo; const dtCorda = clamp(tempo - poseT, 0, 0.1), esq = visto && malha ? ossosDoCorpo(corpo) : null; poseT = tempo; ultimoEsq = esq;
  const ossos = corpo ? { uOA: corpo.A, uOB: corpo.B, uCentro: [...corpo.centro, 1.35], uOlha: corpo.olha, uTopo: corpo.topo, uPix: 2 * Math.tan(cam.fov / 2) / h } : {}, uSurf = [surf.x, surf.y + 0.4, surf.z, visto ? 1 : 0];
  const c = clima, base = limpa ? COR.limpaRS : COR[praia], sujo = suave(0.2, 1, c.v.chuva), barro = suave(0.05, 0.5, c.v.chuva) * (BARRO[praia] || 0), cor = { agua: V.mix(V.mix(base.agua, COR[praia].agua, sujo), BARRO.agua, barro), ambar: V.mix(V.mix(base.ambar, COR[praia].ambar, sujo), BARRO.ambar, barro), turq: barro ? V.mix(base.turq || COR[praia].turq, BARRO.ambar, barro) : base.turq || COR[praia].turq, clara: (base.clara || 0) * (1 - 0.7 * sujo) * (1 - barro) }, H = mar.cenario.altura_quebra_estimada_m;
  const comum = { uVP: VP, uIVP: M.inv(VP), uCam: cam.p, uT: tempo % 3600, uSol: c.sol, uSolCor: c.solCor, uZenite: c.zenite, uHoriz: c.horiz, uAmb: c.amb, uNeblina: c.neblina, uNuvens: c.v.nuvens, uEscuro: c.v.escuro, uClarao: c.clarao, uChuva: c.v.chuva, uNoite: c.noite, uNebD: c.maresia(H), uVento: V.vez([...c.ventoDir, 0], c.ventoMs).slice(0, 2), uDesl: desl, uEixo: eixo, uCeu: ceu, uRuido: 0, uEsp: 4, uLuaDir: c.lua, uDet: nivel.det, uLeve: nomeNivel === 'baixa' ? 1 : 0, uEspumaCor: base.espuma, uMolhado: c.v.chuva, uAlt: h };
  // forma do mar
  const o1 = new Float32Array(MAX_ONDAS * 4), o2 = new Float32Array(MAX_ONDAS * 4), desenhadas = [...mar.ondas, ...restos.sort((a, b) => a.z - b.z)].slice(0, MAX_ONDAS); desenhadas.forEach((o, i) => { o1.set([o.z, o.H, o.S, o.x0], i * 4); o2.set([o.tq, o.cp, o.cav, o.tb], i * 4); }); // sem vaga para todas, fica a que acabou de chegar (a espuma dela e a que aparece)
  const cx = cam.p[0]; for (let i = 0; i < nivel.nx; i++) grade.d[i] = cx + grade.xs[i]; grade.d.set(linhasZ(cam.p[2] - curva(cx), mar.ondas), grade.w);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, grade.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grade.w, 2, gl.RED, gl.FLOAT, grade.d); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texRuido);
  const bc = mar.praia.bancos, cm = mar.comps;
  const fases = cm.map(m => (m[4] - m[3] * (mar.t - tempo % 3600)) % (2 * Math.PI)); // o relogio do mar nao e o do desenho
  const onda = { uGrade: 1, uForma: 2, uTinta: 3, uNX: nivel.nx, uNZ: nivel.nz, uO1: o1, uO2: o2, uNO: desenhadas.length, uEspr: espr.uniforme(tempo), uL0: linhaDagua(mar.nivel), uM1: cm.flatMap(m => m.slice(0, 4)), uM2: fases, uA: mar.praia.A, uNivel: mar.nivel, uSurf, uBate: dBate, uIni: mar.ini, uCurva: (mar.praia.curva || [0, 0, 0, 0]).slice(0, 4), uCurvaL: (mar.praia.curva || [0, 0, 0, 0, 0, 0]).slice(4, 6), uBeira: nosDaBeira(mar.praia.beira), uBancos: [...bc[0], ...(bc[1] || [0, 0, 1])] };
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, grade.f); gl.viewport(0, 0, nivel.nx, nivel.nz); gl.useProgram(P.forma.p); por(gl, P.forma, comum); por(gl, P.forma, onda); gl.bindVertexArray(vazio); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.fm || alvo.f); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
  const usa = (p, extra) => { gl.useProgram(p.p); por(gl, p, comum); if (extra) por(gl, p, extra); };
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);

  // cenario e surfista
  usa(P.coisa, { uM: UM, uLg: cm.slice(5).flatMap(m => m.slice(0, 4)), uLgF: fases.slice(5), uEspr: onda.uEspr, uL0: onda.uL0, uCurva: onda.uCurva, uCurvaL: onda.uCurvaL, uBeira: onda.uBeira }); const g = cena(praia); gl.bindVertexArray(g.a); gl.drawArrays(gl.TRIANGLES, 0, g.n);
  const gente = verGente(fr);
  if (gente && praiaCheia.mov) { gl.bindVertexArray(praiaCheia.mov.a); const meia = Math.hypot(1, asp) * Math.tan(cam.fov / 2), perto = nomeNivel === 'baixa' ? 65 : nivel.det ? 190 : 110;
    for (const q of praiaCheia.trechos) { // pula o que esta atras ou fora da tela
      const dx = q.x - cam.p[0], dz = 24 + curva(q.x) - cam.p[2], d = Math.hypot(dx, dz), f = dx * fr[0] + dz * fr[2], lado = Math.abs(dx * fr[2] - dz * fr[0]); if (d > 60 && (f < -40 || lado > Math.max(0, f) * meia * 1.15 + 60)) continue;
      q.cortes.forEach((cs, i) => { if (i && d - 32 > perto) return; let n = 0; for (const [v, o] of cs) { if (o > ocupa * 1.02) break; n = v; } if (n) gl.drawArrays(gl.TRIANGLES, q.ini[i], n); });
    } }
  gl.bindVertexArray(gPrancha.a); if (jogando || auto) { por(gl, P.coisa, { uM: corpo.prancha }); gl.drawArrays(gl.TRIANGLES, 0, gPrancha.n); }
  if (esq) { // a cordinha prende a rabeta no tornozelo direito, o de tras
    const o = 7 * 12, J = malha.J.tornozeloR, no = q => [0, 1, 2].map(k => esq[o + k * 4] * q[0] + esq[o + k * 4 + 1] * q[1] + esq[o + k * 4 + 2] * q[2] + esq[o + k * 4 + 3]), centro = no([J[0], J[1] + 0.055, J[2] - 0.004]), eixo = V.uni(V.men(no([J[0], J[1] + 0.3, J[2]]), no(J))), m = corpo.prancha, rab = [0, 1, 2].map(k => m[12 + k] + m[4 + k] * 0.055 - m[8 + k] * 0.80), tr = V.uni(V.men(rab, centro)), sai_ = V.uni(V.men(tr, V.vez(eixo, V.esc(tr, eixo))));
    corda.passo(dtCorda, rab, V.mais(centro, V.vez(sai_, 0.055)), m, (x, z) => [surf.modo === 'andando' && z - curva(x) > 2 ? -9 : mar.altura(x, z).y, surf.chao(x, z)]);
    gl.bindBuffer(gl.ARRAY_BUFFER, gCorda.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, corda.malha(centro, eixo, Math.max(0.0055, Math.hypot(...V.men(cam.p, centro)) * cam.fov / h * 0.75))); por(gl, P.coisa, { uM: UM }); gl.bindVertexArray(gCorda.a); gl.drawArrays(gl.TRIANGLES, 0, VERT_CORDA); gl.bindVertexArray(gPrancha.a);
  }
  if (temIlha(praia) && Math.hypot(cam.p[0] - ILHA.x, cam.p[2] - ILHA.z) < 650) { // lobos e leoes-marinhos
    lobos ||= { m: [0, 1, 2].map(p => [0, 1, 2].map(k => objeto(new Float32Array(malhaLobo(p, k)), [3, 3, 4]))), b: bando() }; surf.bichos = lobos.b; const eu = visto ? [surf.x, surf.y, surf.z] : null;
    for (const l of lobos.b) { const [x, y, z, r, b] = lugar(l, tempo, mar, eu), e = l.esc, f = [Math.sin(r) * Math.cos(b), Math.sin(b), Math.cos(r) * Math.cos(b)], lado = [Math.cos(r), 0, -Math.sin(r)], o = lobos.m[l.pose][l.pelo]; por(gl, P.coisa, { uM: M.base(V.vez(lado, e), V.vez(V.cru(f, lado), e), V.vez(f, e), [x, y, z]) }); gl.bindVertexArray(o.a); gl.drawArrays(gl.TRIANGLES, 0, o.n); }
    gl.bindVertexArray(gPrancha.a);
  }
  if (gente) for (const [x, y, z, r] of gente.pranchas) { const f = [Math.sin(r), 0, Math.cos(r)]; por(gl, P.coisa, { uM: M.base([f[2], 0, -f[0]], [0, 1, 0], f, [x, y, z]) }); gl.drawArrays(gl.TRIANGLES, 0, gPrancha.n); }
  if (gente?.coisas.length) { // carga dos ambulantes, bolas, raquetes, boias e pranchinhas
    gCoisas ||= Object.fromEntries(Object.entries(malhasCoisas()).map(([k, v]) => [k, objeto(new Float32Array(v), [3, 3, 4])])); gente.coisas.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); let atual = null;
    for (const [k, x, y, z, r, e = 1] of gente.coisas) { const o = gCoisas[k]; if (!o) continue; if (o !== atual) { gl.bindVertexArray(o.a); atual = o; } const c = Math.cos(r) * e, s = Math.sin(r) * e; por(gl, P.coisa, { uM: M.base([c, 0, -s], [0, e, 0], [s, 0, c], [x, y, z]) }); gl.drawArrays(gl.TRIANGLES, 0, o.n); }
    gl.bindVertexArray(gPrancha.a);
  }
  ultimaGente = gente;
  if (gente?.sombras.n && c.sol[1] > 0.05) {
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindBuffer(gl.ARRAY_BUFFER, multi.sb); gl.bufferData(gl.ARRAY_BUFFER, gente.sombras.d.subarray(0, gente.sombras.n * 5), gl.DYNAMIC_DRAW);
    usa(P.sombra, { uRumoS: [gente.sm[0], gente.sm[2]], uForca: 0.50 * (1 - 0.8 * suave(0.35, 0.9, c.v.nuvens)) }); gl.bindVertexArray(multi.sa); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, gente.sombras.n); gl.depthMask(true);
  }
  if (gente) { // antes do mar: a agua por cima cobre o que esta submerso, e na beira rasa e transparente deixa ver as pernas (desenhada depois, sumia com elas)
    gl.disable(gl.BLEND); usa(P.gente, { uPoses: 5 }); multi.malhas.forEach((ms, k) => { por(gl, P.gente, multi.corpos[k]); ms.forEach((m, j) => { const l = gente.lotes[k][j]; if (!l.n || !j) return; gl.uniform1i(P.gente.u.uLonge.l, j === 3 ? 1 : 0); gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, l.d.subarray(0, l.n * 16), gl.DYNAMIC_DRAW); gl.bindVertexArray(m.a); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, l.n); }); });
    const solta = (m, l) => { gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, l.d.subarray(0, l.n * 16), gl.DYNAMIC_DRAW); gl.bindVertexArray(m.a); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, l.n); };
    if (gente.lotes.some(l => l[0].n)) {
      usa(P.pele, { uPoses: 5, uPele: 6, uLonge: 0 }); gl.activeTexture(gl.TEXTURE6); multi.malhas.forEach((ms, k) => { const l = gente.lotes[k][0]; if (!l.n) return; por(gl, P.pele, multi.corpos[k]); gl.bindTexture(gl.TEXTURE_2D, ms[0].tex); solta(ms[0], l); });
      gl.activeTexture(gl.TEXTURE0); usa(P.cabelo, { uPoses: 5, uPele: 6 }); gl.activeTexture(gl.TEXTURE6); const uAj = P.cabelo.u['uAj[0]']?.l ?? P.cabelo.u.uAj.l; multi.cabelos.forEach((m, c) => { gl.bindTexture(gl.TEXTURE_2D, m.tex); gente.cabelos.forEach((ls, k) => { const l = ls[c]; if (!l.n) return; gl.uniform4fv(uAj, m.aj[k]); gl.uniform1f(P.cabelo.u.uNuca.l, DADOS.juntas[DADOS.povo[k]].pescoco[1]); solta(m, l); }); }); gl.activeTexture(gl.TEXTURE0);
    }
    if (gente.comPele.some(l => l.n)) { usa(P.pessoa, { uPoses: 5, uPele: 6 }); gl.activeTexture(gl.TEXTURE6); multi.pessoas.forEach((m, k) => { const l = gente.comPele[k]; if (!l.n) return; gl.uniform4fv(P.pessoa.u['uFoto[0]']?.l ?? P.pessoa.u.uFoto.l, m.m); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, l.d.subarray(0, l.n * 16), gl.DYNAMIC_DRAW); gl.bindVertexArray(m.a); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, l.n); }); gl.activeTexture(gl.TEXTURE0); } gl.enable(gl.BLEND);
  }
  if (visto && malha) { // o corpo e fechado, entao so a frente das faces
    const J = malha.J, leve = nomeNivel === 'baixa', g = leve ? malha.baixa : malha.alta, cam_ = nivel.det ? 22 : leve ? 5 : 10; gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
    usa(P.corpo, { ...ossos, uOs: esq, uGola: J.pescoco[1] + 0.012, uOlhoM: V.mix(J.olhoR, J.olhoL, 0.5), uOlhoR: [...J.olhoR, J.raio], uCamadas: 0, uFio: 0 }); gl.bindVertexArray(g.a); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
    if (leve) { gl.disable(gl.CULL_FACE); por(gl, P.corpo, { uCamadas: cam_, uFio: 0.019 }); gl.bindVertexArray(malha.cabelo.a); gl.drawElementsInstanced(gl.TRIANGLES, malha.cabelo.n, gl.UNSIGNED_SHORT, 0, cam_); } gl.enable(gl.BLEND); // na alta o cabelo ja e malha de verdade
  }
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  for (const [u, t] of [[2, grade.ta], [3, grade.tb]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); } gl.activeTexture(gl.TEXTURE0);
  usa(P.mar, { ...onda, uIlha: temIlha(praia) ? [ILHA.x, ILHA.z, ILHA.rx, ILHA.rz] : [0, 0, 0, 0], uIlhaT: 7, uIlhaR: temIlha(praia) ? mapaDaIlha() : [0, 0, 1, 1], uAgua: cor.agua, uAmbar: cor.ambar, uTurq: cor.turq || [0, 0, 0], uClara: cor.clara || 0, uMexe: nomeMar === 'ressaca' ? 1 : nomeMar === 'grande' ? 0.35 : 0, ...ossos, uVf: c.ventoMs });
  gl.bindVertexArray(grade.a); if (!window.__semAgua) gl.drawElements(gl.TRIANGLES, grade.n, gl.UNSIGNED_INT, 0); // __semAgua: so a bancada, para ver o corpo debaixo da espuma
  gl.disable(gl.BLEND); usa(P.ceu); gl.bindVertexArray(vazio); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); // ceu so onde sobrou
  gl.depthMask(false);
  if (nFita) { gl.bindBuffer(gl.ARRAY_BUFFER, gFita.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dFita, 0, nFita * 8); usa(P.fita); gl.bindVertexArray(gFita.a); gl.drawArrays(gl.TRIANGLES, 0, nFita); }
  if (nPart) { gl.bindBuffer(gl.ARRAY_BUFFER, gPart.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dPart, 0, nPart * 8); usa(P.part); gl.bindVertexArray(gPart.a); gl.drawArrays(gl.POINTS, 0, nPart); }
  if (c.v.chuva > 0.03) { usa(P.chuva); gl.bindVertexArray(vazio); gl.drawArrays(gl.LINES, 0, nivel.chuva * 2); }
  gl.depthMask(true); gl.disable(gl.BLEND);

  if (alvo.fm) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, alvo.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, alvo.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, tela.width, tela.height); gl.disable(gl.DEPTH_TEST);
  for (const u of [2, 3]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, null); }
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, alvo.t); if (nivel.det) gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(P.pos.p); por(gl, P.pos, { uImg: 1, uRuido: 0, uT: tempo % 600, uBorra: cam.borra, uGotas: gotas, uDet: nivel.det, uLeve: nomeNivel === 'baixa' ? 1 : 0, uClarao: c.clarao, uFoco: [0.5, 0.52], uAsp: asp }); gl.bindVertexArray(vazio); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ---------- comandos ----------
const teclas = {}; let dedo = null, dedoPulo = false, dedoDeita = false; const temDedo = () => document.body.classList.contains('dedo');
addEventListener('keydown', e => {
  if (e.target.closest?.('input')) return; // digitando o nome do ranking
  if (e.code === 'Escape' && !$('ranking').hidden) { fecharRanking(); return; }
  if (e.repeat && !teclas[e.code]) return; teclas[e.code] = true; if (!jogando) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && !pausado) e.preventDefault();
  if (e.code === 'Escape' || e.code === 'KeyP') pausar(!pausado); if (e.repeat || pausado) return;
  if (e.code === 'KeyC') trocarCamera(camModo === 0 ? 1 : 0); if (e.code === 'KeyV') trocarCamera(camModo < 2 || camModo === 5 ? 2 : camModo + 1); if (e.code === 'KeyH') abrirGuia(!guiaAberta);
  if (e.code === 'KeyR' && !e.repeat && !pausado) irAoPico(); if (e.code === 'KeyI' && !e.repeat && !pausado && jogando && temIlha(praia)) ir('ilha'); if (e.code === 'KeyB' && !e.repeat && !pausado && jogando) ir('areia');
});
addEventListener('keyup', e => { teclas[e.code] = false; }); addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; if (jogando && !auto) pausar(true); });
// Camera livre: clicar na tela prende o mouse; Esc solta. Se o navegador negar, vale arrastar. No celular, arrastar o dedo.
let arrasto = null; const pontas = new Map(); let pinca = 0;
tela.addEventListener('pointerdown', e => { if (!jogando || camModo !== 1) return; if (e.pointerType === 'touch') { pontas.set(e.pointerId, [e.clientX, e.clientY]); pinca = 0; } arrasto = [e.pointerId, e.clientX, e.clientY]; try { tela.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') tela.requestPointerLock()?.catch?.(() => { }); } catch { } });
addEventListener('pointermove', e => {
  if (camModo !== 1 || pausado) return; if (document.pointerLockElement === tela) return girar(e.movementX * 0.0032, e.movementY * 0.0026);
  if (pontas.has(e.pointerId)) pontas.set(e.pointerId, [e.clientX, e.clientY]);
  if (pontas.size > 1) { const [a, b] = [...pontas.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinca) giroCam.r = clamp(giroCam.r * pinca / Math.max(d, 1), 2.2, 30); pinca = d; arrasto = null; return; }
  if (arrasto && arrasto[0] === e.pointerId) { girar((e.clientX - arrasto[1]) * 0.006, (e.clientY - arrasto[2]) * 0.005); arrasto = [e.pointerId, e.clientX, e.clientY]; }
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { pontas.delete(e.pointerId); pinca = 0; if (arrasto && arrasto[0] === e.pointerId) arrasto = null; });
tela.addEventListener('wheel', e => { if (jogando && camModo === 1) giroCam.r = clamp(giroCam.r * Math.exp(e.deltaY * 0.001), 2.2, 30); }, { passive: true });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) return; if (jogando && !pausado && !soltei) pausar(true); soltei = false; });
// Tela de toque: os controles aparecem desde o comeco; mouse e teclado escondem
const toque = v => { if (document.body.classList.contains('dedo') === v) return; document.body.classList.toggle('dedo', v); guia(true); };
document.body.classList.toggle('dedo', matchMedia('(pointer: coarse)').matches);
addEventListener('pointerdown', e => toque(e.pointerType === 'touch'), true);
// com um dedo na alavanca o celular pode engolir o clique de outro dedo: os botoes respondem ao soltar o dedo
const BOTOES = '#pausar, #camera, #pausa button'; let ultimoToque = null;
addEventListener('pointerup', e => { if (e.pointerType !== 'touch') return; const b = e.target.closest?.(BOTOES); if (!b) return; ultimoToque = [b, performance.now()]; b.click(); }, true);
addEventListener('click', e => { const b = e.isTrusted && e.target.closest?.(BOTOES); if (b && ultimoToque && ultimoToque[0] === b && performance.now() - ultimoToque[1] < 700) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); addEventListener('contextmenu', e => { if (temDedo()) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && jogando && !auto && !pausado) pausar(true); });
function telaCheia() { // Android trava deitado; o iPhone nao deixa, entao la vale girar o aparelho
  const r = document.documentElement; if (!temDedo() || document.fullscreenElement || !r.requestFullscreen) return;
  r.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { });
}
const alav = $('alavanca'), pino = alav.firstElementChild;
alav.addEventListener('pointerdown', e => { alav.setPointerCapture(e.pointerId); mexe(e); }); alav.addEventListener('pointermove', e => { if (dedo) mexe(e); });
function mexe(e) { const r = alav.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); dedo = [x / l, y / l]; pino.style.transform = `translate(${dedo[0] * r.width * 0.3}px,${dedo[1] * r.width * 0.3}px)`; }
for (const k of ['pointerup', 'pointercancel']) alav.addEventListener(k, () => { dedo = null; pino.style.transform = ''; });
// o dedo que sai do botao sem soltar em cima deixava o botao 'apertado' para sempre (e o surfista deitava sozinho em toda onda): captura o dedo e solta em qualquer saida
function botaoDedo(id, liga) { const b = $(id); b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId); } catch {} liga(true); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => liga(false)); }
botaoDedo('saltar', v => dedoPulo = v); botaoDedo('deitar', v => dedoDeita = v);
addEventListener('blur', () => { dedoPulo = dedoDeita = false; dedo = null; pino.style.transform = ''; }); document.addEventListener('visibilitychange', () => { if (document.hidden) { dedoPulo = dedoDeita = false; dedo = null; } });
$('camera').onclick = () => trocarCamera((camModo + 1) % 6); // um botao so: atras, livre, da onda, da areia, de frente
$('pPico').onclick = () => { pausar(false); irAoPico(); }; $('pAreia').onclick = () => { pausar(false); if (jogando) ir('areia'); }; $('pIlha').onclick = () => { pausar(false); if (jogando && temIlha(praia)) ir('ilha'); };
function ir(onde) { visita = onde; surf.fim('saiu'); surf.ultima = null; reposicionar(); }
function irAoPico() { ir(''); }

function comandos() {
  if (auto) return piloto(surf, tempo);
  const t = (...k) => k.some(c => teclas[c]) ? 1 : 0; let x = t('KeyD', 'ArrowRight') - t('KeyA', 'ArrowLeft'), y = t('KeyW', 'ArrowUp') - t('KeyS', 'ArrowDown'), pulo = !!t('Space') || dedoPulo;
  const g = navigator.getGamepads?.()[0]; if (g) { if (Math.abs(g.axes[0]) > 0.18) x = g.axes[0]; if (Math.abs(g.axes[1]) > 0.25) y = -g.axes[1]; if (g.buttons[0]?.pressed) pulo = true; }
  if (dedo) { x = Math.abs(dedo[0]) > 0.15 ? dedo[0] : 0; y = Math.abs(dedo[1]) > 0.3 ? -dedo[1] : 0; }
  const corre = !!t('ShiftLeft', 'ShiftRight') || (dedo ? Math.hypot(dedo[0], dedo[1]) > 0.85 : false) || !!g?.buttons[5]?.pressed;
  const segura = !!t('KeyQ') || dedoDeita || !!g?.buttons[1]?.pressed, deita = segura && !deitaAntes; deitaAntes = segura; // so o aperto novo deita: botao preso nao derruba a proxima onda if (g && camModo === 1 && Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.18) girar(g.axes[2] * 0.045, g.axes[3] * 0.03);
  if (g) { const c = !!g.buttons[3]?.pressed; if (c && !botaoCam) trocarCamera(camModo === 0 ? 1 : 0); botaoCam = c; }
  if (surf.modo === 'surfando' || surf.modo === 'ar') return { vira: x, frente: y, pulo, deita };
  // a pe, com a camera atras: A e D viram o corpo devagar, W anda, S da passos para tras
  if (surf.modo === 'andando' && camModo === 0) { if (y < -0.3) return { vira: 0, frente: 1, pulo, corre, ir: ref ??= surf.rumo + Math.PI }; ref = null; return { vira: x, frente: y, pulo, corre, ir: null }; }
  // na agua e na areia, "para a frente" e para onde a camera olha
  if (!x && !y) { ref = null; return { vira: 0, frente: 0, pulo, ir: null }; }
  let ir; if (camModo === 0) { // atras: W segue em frente, A e D viram, S da meia-volta
    if (y < -0.3) ir = ref ??= surf.rumo + Math.PI; else { ref = null; ir = surf.rumo - x * 0.9; }
  } else { const v = V.men(cam.a, cam.p), olha = Math.atan2(v[0], v[2]); if (camModo === 1 || ref === null) ref = olha; ir = ref + Math.atan2(-x, y); }
  const d = Math.atan2(Math.sin(ir - surf.rumo), Math.cos(ir - surf.rumo)), rema = camModo === 0 && y >= -0.3 && y < 0.3 ? 0 : Math.abs(d) < 1.05 ? 1 : 0.25;
  return { vira: clamp(-d * 2.6, -1, 1), frente: rema, pulo, corre, ir: surf.modo === 'andando' && !rema ? null : ir };
}
let ref = null, botaoCam = false;
function reposicionar() { surf.precisaVoltar = false; if (naIlha()) surf.irParaIlha(); else if (visita === 'areia') surf.irParaAreia(); else surf.voltar(); fitaP = []; cam.pronta = false; $('fim').hidden = fimT <= 0; ref = null; }

// ---------- tela ----------
const CARD = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'], num = (v, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
let avisos = []; function avisar(t, p) { if (avisoT <= 0.2) avisos = []; avisos.push(p ? `${t} +${p}` : t); avisos = avisos.slice(-2); $('aviso').textContent = avisos.join('  ·  '); $('aviso').classList.add('ver'); avisoT = avisos.length > 1 ? 1.9 : 1.3; } // dois avisos juntos (aereo e cutback no pouso) aparecem os dois
let ultimoEsq = null, tela2 = 0, dicaR = 9, zona = 'ok', presoT = 0, virou = false;
// ---------- guia de botoes: mostra so o que vale agora ----------
const GUIA = {
  remando: [['W', 'Remar'], ['A D', 'Virar'], ['S', 'Dar meia-volta'], ['Espaço', 'Furar a onda']],
  surfando: [['W', 'Acelerar'], ['S', 'Frear'], ['A D', 'Virar'], ['Espaço', 'Saltar na crista'], ['Q', 'Deitar na prancha']],
  andando: [['W', 'Andar'], ['Shift', 'Correr'], ['A D', 'Virar'], ['S', 'Dar meia-volta']], caldo: [['W A S D', 'Nadar']],
}, SOLTA = { remando: [['W A S D', 'Remar para onde olha'], ['Espaço', 'Furar a onda']], andando: [['W A S D', 'Andar para onde olha'], ['Shift', 'Correr']] };
const TOQUE = {
  remando: [['Alavanca ↑', 'Remar'], ['Alavanca ← →', 'Virar'], ['Alavanca ↓', 'Dar meia-volta'], ['Furar', 'Passar por baixo da onda']],
  surfando: [['Alavanca ↑ ↓', 'Acelerar, frear'], ['Alavanca ← →', 'Virar'], ['Saltar', 'Perto da crista'], ['Deitar', 'Sair da onda']],
  andando: [['Alavanca ↑', 'Andar. Até a borda: correr'], ['Alavanca ← →', 'Virar'], ['Alavanca ↓', 'Dar meia-volta']], caldo: [['Alavanca', 'Nadar']],
};
let guiaAberta = !matchMedia('(pointer: coarse)').matches && innerWidth > 760, guiaAntes = ''; try { const g = localStorage.getItem('guia'); if (g) guiaAberta = g === '1'; } catch { }
function abrirGuia(v) { guiaAberta = v; try { localStorage.setItem('guia', v ? '1' : '0'); } catch { } guia(true); }
function guia(ja) {
  const m = surf.modo === 'ar' ? 'surfando' : surf.modo, k = m + camModo + guiaAberta + (dicaT > 0); if (k === guiaAntes && !ja) return; guiaAntes = k;
  $('guiaAbre').setAttribute('aria-expanded', guiaAberta); $('guiaLista').hidden = !guiaAberta || (m === 'surfando' && dicaT > 0); $('trocaCam').textContent = `Câmera: ${CAMERAS[camModo].toLowerCase()}`;
  document.body.dataset.modo = m; $('saltar').textContent = m === 'surfando' ? 'Saltar' : 'Furar'; $('camera').textContent = 'Câmera'; $('pIlha').hidden = !temIlha(praia);
  const l = temDedo() ? [...TOQUE[m], ...(camModo === 1 ? [null, ['Arrastar', 'Girar a câmera'], ['Pinça', 'Aproximar']] : [])] : [...(camModo && SOLTA[m] || GUIA[m]), null, ['C', camModo === 0 ? 'Câmera livre' : 'Câmera atrás'], ...(camModo === 1 ? [['Clique e mouse', 'Girar a câmera'], ['Roda', 'Aproximar']] : []), ['V', 'Ângulos de filmagem'], ['R', 'Ir para o pico'], ['B', 'Ir para a beira da praia'], ...(praia === 'torres' ? [['I', 'Ir para a Ilha dos Lobos']] : []), ['H', 'Esconder este guia'], ['Esc', 'Pausar']];
  $('guiaLista').replaceChildren(...l.map(i => { const e = document.createElement('li'); if (!i) { e.className = 'risco'; return e; } const b = document.createElement('kbd'), x = document.createElement('span'); b.textContent = i[0]; x.textContent = i[1]; e.append(b, x); return e; }));
}

function painel(dt) {
  guia(); const pronto = surf.modo === 'surfando' && !!surf.podeSaltar; $('saltar').classList.toggle('pronto', pronto); $('saltoPronto').classList.toggle('pronto', pronto);
  if (surf.modo === 'surfando' && surf.volta?.tempo < 0.3 && !$('fim').hidden) { $('fim').hidden = true; fimT = 0; }
  avisoT -= dt; if (avisoT < 0) $('aviso').classList.remove('ver'); for (const [t, p] of surf.avisos.splice(0)) { if (t === 'caldo') som.caldo(); if (jogando) avisar(t, p); }
  if (surf.ultima) { const u = surf.ultima; surf.ultima = null; if (jogando && u.tempo > 1.2) resultado(u); }
  if (fimT > 0 && (fimT -= dt) <= 0) $('fim').hidden = true;
  tela2 -= dt; if (tela2 > 0 || !jogando) return; tela2 = 0.12; const v = surf.volta, c = clima, hh = Math.floor(c.hora), mm = Math.floor((c.hora % 1) * 60);
  const ceu = c.nome === 'Sol' && (c.hora < 5.6 || c.hora > 19.4) ? 'céu limpo' : c.nome.toLowerCase(), hora = `${String(hh).padStart(2, '0')}h${String(mm).padStart(2, '0')}`;
  if (temDedo()) $('boletim').innerHTML = `<b>${PRAIAS[praia].nome}</b>${hora} · ${ceu} · ondas de ${num(mar.cenario.altura_quebra_estimada_m)} m${TIPOV[mar.cenario.vento_tipo] || ''}`; else $('boletim').innerHTML = `<b>${PRAIAS[praia].nome}</b>${hora}, ${ceu}<br>Ondas de ${num(mar.cenario.altura_quebra_estimada_m)} m a cada ${Math.round(mar.cenario.periodo_s)} s<br>Vento ${CARD[Math.round(c.ventoDe / 45) % 8]} ${Math.round(c.ventoMs * 3.6)} km/h${TIPOV[mar.cenario.vento_tipo] || ''}`;
  $('onda').classList.toggle('ver', !!v); if (v) { $('pontos').textContent = Math.round(v.pontos); $('veloc').textContent = `${Math.round(surf.veloc * 3.6)} km/h`; const nv = recAtual > 0 && v.pontos > recAtual; $('recVivo').textContent = nv ? 'Novo recorde!' : recAtual > 0 ? `recorde ${recAtual}` : ''; $('recVivo').classList.toggle('novo', nv); $('equilibrio').firstElementChild.style.transform = `scaleX(${surf.equilibrio})`; $('equilibrio').classList.toggle('fraco', surf.equilibrio < 0.4); }
  let d = ''; if (surf.modo === 'remando') {
    const zl = surf.z - curva(surf.x), vem = mar.ondas.filter(o => o.z < zl).sort((a, b) => b.z - a.z), o = vem[0], f = o ? (zl - o.z) / o.c : 99, dd = o ? zl - o.zq : 0;
    const ba = o ? mar.chegada(o, surf.x, zl) : 0; // como a onda vai estar quando chegar aqui
    // folga entre as zonas para a dica nao ficar indo e voltando
    zona = !o ? 'ok' : ba < (zona === 'perto' ? -2.5 : -3.5) && f < 12 ? 'perto' : ba > (zona === 'fundo' ? 1.0 : 1.6) ? 'fundo' : 'ok'; presoT = zona === 'perto' ? presoT + 0.12 : 0;
    d = surf.naIlha ? (tempo % 40 < 12 ? 'Reme até as pedras para subir na ilha' : '') : !o ? '' : zona === 'perto' && presoT > 20 && mar.cenario.altura_quebra_estimada_m < 0.4 ? 'Mar quase flat hoje: pegue a espuma perto da praia, ou troque de praia' : zona === 'perto' && presoT > 20 ? (temDedo() ? 'Aqui o mar está fraco. Use Ir ao pico na pausa (II)' : 'Aqui o mar está fraco. Aperte R para ir ao pico') : zona === 'perto' ? 'Aqui ela ainda não quebra. Reme um pouco para a praia' : zona === 'fundo' ? (dicaR > 0 ? (temDedo() ? 'Reme para o fundo. Furar passa por baixo da onda' : 'Reme para o fundo. Espaço fura a onda, R leva ao pico') : '') : surf.tempo > 25 && f > 9 && !temDedo() ? 'R leva direto ao pico' : f > 9 ? `Onda de ${num(o.H)} m em ${Math.ceil(f)} s` : Math.cos(surf.rumo) < 0.3 ? `Onda em ${Math.ceil(f)} s. Vire a prancha para a praia` : f < 3.0 ? 'Reme agora, para a praia' : `Onda de ${num(o.H)} m em ${Math.ceil(f)} s`; dicaR -= zona === 'fundo' ? 0.12 : 0; if (zona !== 'fundo' || dicaR < -14) dicaR = 9; // na espuma a dica volta de tempos em tempos
  } else if (surf.modo === 'andando' && surf.naIlha) d = tempo % 40 < 12 ? 'Chegue perto dos lobos com calma. Na vida real, desembarcar aqui é proibido' : '';
  else if (surf.modo === 'andando' && surf.tempo > 4 && surf.s.y < surf.chao(surf.x, surf.z) + 0.05) d = temDedo() ? 'Ande até a água, ou use Ir ao pico na pausa (II)' : 'Ande até a água, ou aperte R para voltar ao pico';
  else if (surf.modo === 'surfando' && surf.perdendo > 0.1) d = 'Desça a onda: vire para a praia';
  else if (surf.modo === 'surfando' && surf.puloFalhou != null && surf.tempo - surf.puloFalhou < 2.5) d = temDedo() ? 'Suba na parede: o Saltar acende perto da crista' : 'Suba na parede: o salto sai perto da crista';
  else if (v && surf.fechada > 1.2 && v.tempo - surf.fechada > 1) d = temDedo() ? 'A onda fechou. Deitar sai da onda' : 'A onda fechou. Q sai da onda';
  else if (surf.modo === 'surfando' && v && v.tempo < 2.2 && dicaT < 3 && !v.manobras.length && !virou) d = 'Vire para o lado onde a parede ainda está em pé'; $('dica').textContent = d;
}
function resultado(u) {
  dicaT++; if (u.manobras.length) virou = true; const M2 = { praia: 'Até a areia', saiu: 'Saiu da onda', fechou: 'A onda fechou', caldo: u.porque ? `Caldo: ${u.porque}` : 'Caldo' }; $('fimTitulo').textContent = `${Math.round(u.pontos)} pontos`; const r = R.anotar(praia, u.pontos), novo = Math.round(u.pontos) > r && u.pontos >= 1; recAtual = R.recorde(praia); marcarRecordes();
  $('fimNovo').hidden = !novo; $('fimNovo').textContent = r > 0 ? `Novo recorde em ${PRAIAS[praia].nome}!` : `Primeiro recorde em ${PRAIAS[praia].nome}`; $('fim').classList.toggle('novo', novo); mostrarPosicao(novo);
  const c = {}; for (const m of u.manobras) { const k = m.replace(/ [\d.]+ s$/, ''); c[k] = (c[k] || 0) + 1; }
  $('fimDados').replaceChildren(...[['Fim', M2[u.motivo]], ['Onda', `${num(u.altura)} m`], ['Em pé', `${num(u.tempo)} s`], ['Distância', `${Math.round(u.dist)} m`], ['Máxima', `${Math.round(u.max * 3.6)} km/h`], ...(u.tubo > 0.4 ? [['No tubo', `${num(u.tubo)} s`]] : []), ...(u.motivo === 'caldo' && u.antes > u.pontos ? [['Caldo −40%', `−${u.antes - Math.round(u.pontos)}`]] : []), ...Object.entries(c).filter(([k]) => k !== 'tubo').map(([k, n]) => [k[0].toUpperCase() + k.slice(1), n]), ...(novo && r > 0 ? [['Recorde anterior', r]] : [['Recorde', Math.round(Math.max(r, u.pontos))]])].flatMap(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; })); $('fim').hidden = false; fimT = temDedo() ? 4 : 6;
}
function pausar(p) { pausado = p; if (p && document.pointerLockElement) { soltei = true; document.exitPointerLock(); } $('pausa').hidden = !p; $('ranking').hidden = true; if (p) $('voltar').focus(); som.calar(p || calado); }
let calado = false;
for (const b of document.querySelectorAll('[data-praia]')) b.onclick = () => { marcar(b.dataset.praia); montar(b.dataset.praia, $('mar').value); condicoes(); };
const marcar = p => { mostrarNaCidade(p); document.querySelectorAll('[data-praia]').forEach(b => b.setAttribute('aria-checked', b.dataset.praia === p)); const i = $('onde').querySelector('[value=ilha]'); i.hidden = i.disabled = !temIlha(p); if (i.disabled && $('onde').value === 'ilha') $('onde').value = visita = ''; } ;
$('mar').onchange = () => montar(praia, $('mar').value); $('tempo').onchange = $('hora').onchange = condicoes;
$('qualPausa').onchange = () => { $('qualidade').value = $('qualPausa').value; $('qualidade').onchange(); };
$('qualidade').onchange = () => { const q = $('qualidade').value; $('qualPausa').value = q; livre = q === 'auto'; usarNivel(livre ? inicial() : q); cortaGente = 1; if (praiaCheia) montarGente(); try { localStorage.setItem('qualidade', q); } catch { } };
function usarNado(v) { velNado = +v || 1.4; $('nado').value = $('nadoPausa').value = String(velNado); if (surf) surf.velNado = velNado; try { localStorage.setItem('nado', velNado); } catch { } }
function usarLento(v) { lentoLig = String(v) !== '0'; $('lento').value = $('lentoPausa').value = lentoLig ? '1' : '0'; try { localStorage.setItem('lento', lentoLig ? '1' : '0'); } catch { } }
$('lento').onchange = () => usarLento($('lento').value); $('lentoPausa').onchange = () => usarLento($('lentoPausa').value); usarLento(lentoLig ? '1' : '0');
$('nado').onchange = () => usarNado($('nado').value); $('nadoPausa').onchange = () => usarNado($('nadoPausa').value); usarNado(velNado);
$('gente').onchange = () => { dens = $('gente').value; try { localStorage.setItem('gente', dens); } catch { } montarGente(); };
$('onde').onchange = () => { visita = $('onde').value; cam.pronta = false; };
$('entrar').onclick = () => { telaCheia(); som.ligar(); jogando = true; visita = $('onde').value; document.body.classList.remove('menu'); $('entrar').blur(); reposicionar(); };
$('pausar').onclick = () => pausar(true); $('guiaAbre').onclick = () => { abrirGuia(!guiaAberta); $('guiaAbre').blur(); }; $('trocaCam').onclick = () => { trocarCamera(camModo === 0 ? 1 : 0); $('trocaCam').blur(); }; $('voltar').onclick = () => { telaCheia(); pausar(false); $('voltar').blur(); }; $('som').onclick = () => { calado = !calado; $('som').textContent = calado ? 'Som desligado' : 'Som ligado'; };
$('sair').onclick = () => { pausar(false); jogando = false; surf.fim('saiu'); surf.ultima = null; $('fim').hidden = true; document.body.classList.add('menu'); cam.pronta = false; som.calar(true); }; const religar = som.ligar.bind(som); som.ligar = () => { religar(); som.calar(calado); };

// Placa integrada comeca leve; o resto comeca alto e baixa se precisar
function inicial() { const e = gl.getExtension('WEBGL_debug_renderer_info'), n = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); return /NVIDIA|Radeon RX|GeForce|Arc|Apple M/i.test(n) ? 'alta' : /Intel|SwiftShader|Basic|llvmpipe|Mali-[GT][3-6]\d\b|Adreno.*[3-6]\d\d/i.test(n) ? 'baixa' : 'media'; }
let livre = true, media = 0.03, espera = 3, pesado = false;
try { const c = +localStorage.getItem('camera'); if (!auto && c > 0 && c < 5) camModo = c; } catch { }
function adaptar(dt) { media = mix(media, dt, 0.05); espera -= dt; if (espera > 0 || document.hidden || pausado || !jogando) return;
  // qualidade escolhida a mao: nao mexe na imagem, mas tira gente se ficar abaixo de uns 15 quadros por segundo
  if (!livre) { if (media > 0.09 && nomeNivel !== 'baixa' && !pesado) { pesado = true; avisoT = 4; avisar('Imagem pesada para este aparelho: troque em Imagem, na pausa'); avisoT = 5; espera = 6; return; } if (media > 0.066 && cortaGente > 0.13 && praiaCheia && DENSIDADES[dens] > 0) { cortaGente /= 2; montarGente(); avisar('Menos gente na praia para o jogo não travar'); espera = 6; } return; }
  const [mi, ma] = [0.45, nivel.esc]; if (media > 0.04 && escala <= mi && cortaGente > 0.13 && praiaCheia && DENSIDADES[dens] > 0) { cortaGente /= 2; montarGente(); espera = 6; return; } if (media > 0.034 && escala > mi) { escala = Math.max(mi, escala * 0.86); espera = 1.5; } else if (media < 0.022 && escala < ma) { escala = Math.min(ma, escala * 1.08); espera = 4; } else if (media > 0.05 && nomeNivel !== 'baixa') { usarNivel(nomeNivel === 'alta' ? 'media' : 'baixa'); espera = 3; } }

function passo(dt) { // fisica em passos fixos e curtos
  tempo += dt; clima.quadro(dt, mar.cenario.vento_ms, mar.cenario.vento_vem_de_graus); mar.nivel = nivelDoMar(praia, nomeMar, clima.hora); mar.vento = Math.round(clima.ventoMs * 2) / 2; 
  const deriva = 0.9 + 0.06 * clima.ventoMs; for (const i of [0, 1]) desl[i] = (desl[i] + clima.ventoDir[i] * deriva * dt) % 1000; // a marolinha anda a ~1 m/s, nao na velocidade do vento: com 11 m/s de ressaca ela corria a 10 m/s for (const i of [0, 1]) ceu[i] = (ceu[i] + clima.ventoDir[i] * clima.ventoMs * dt * 0.001) % 100; if (clima.ventoMs < 9) eixo = clima.ventoDir; // riscos de espuma so mudam de rumo quando nao aparecem
  if (surf) mar.foco = clamp(surf.x, -70, 70); const n = Math.max(1, Math.ceil(dt / (1 / 90))); entrada = comandos();
  for (let i = 0; i < n; i++) { mar.passo(dt / n); if (jogando || auto) surf.passo(dt / n, entrada); }
  if (jogando) atravessar();
  espr.passo(mar, tempo); for (const o of vistas) if (!mar.ondas.includes(o)) restos.push({ ...o }); vistas = mar.ondas.slice(); // a fisica solta a onda na beira; o desenho continua com ela ate a espuma dela sumir sozinha (antes ela sumia de uma vez: o "fantasma")
  for (const o of restos) { o.z += Math.max(2, o.c) * dt; o.tq += dt; o.H = Math.min(o.H * Math.exp(-dt / 1.2), 0.55 * Math.max(mar.agua(o.z), 0) + 0.03); } restos = restos.filter(o => o.z < 60 && o.H > 0.04); // so a espuma continua: a altura morre com a agua rasa (com a altura inteira, o dorso da onda virava um muro visto da areia)
  if (jogando) { const l = surf.z - curva(surf.x); for (const o of mar.ondas) { // som de cada onda: a quebra e a chegada na areia
    if (!o.somQ && o.tq >= 0) { o.somQ = 1; som.onda(Math.abs(o.zq - l), o.H, true); }
    if (!o.somP && o.z > -3) { o.somP = 1; som.onda(Math.abs(-3 - l), o.H * 0.7, false); } } }
  if (auto && surf.precisaVoltar) reposicionar(); // quem joga so volta ao pico se apertar R
  for (const t of clima.trovoes) { t.em -= dt; if (t.em < 0) som.trovao(t.forte); } clima.trovoes = clima.trovoes.filter(t => t.em > 0);
  const s = surf, molha = (jogando || auto) ? (s.modo === 'caldo' ? 1 : s.tubo > 0.2 ? 0.7 : s.jato * 0.3) : 0; gotas = Math.max(gotas * Math.exp(-dt / 2.2), molha, clima.v.chuva * 0.75); cam.borra = mix(cam.borra, s.modo === 'surfando' && (camModo === 0 || camModo === 2) && jogando ? clamp((s.veloc - 4) / 9, 0, 1) * 0.03 : 0, 1 - Math.exp(-4 * dt));
  const o = s.s.onda; som.quadro({ perto: jogando ? clamp(1 - Math.abs(s.s.d) / 16, 0.15, 1) : 0.35, H: o ? o.H : 1, vento: clima.ventoMs, chuva: clima.v.chuva, veloc: s.modo === 'surfando' ? s.veloc : 0, jato: s.jato, pe: s.modo === 'andando' }); som.gente(ultimaGente);
}
let ultimo = 0, quadros = 0, gCoisas = null, ultimaGente = null;
function quadro(agora) { requestAnimationFrame(quadro); const bruto = (agora - ultimo) / 1000; ultimo = agora; if (bruto > 0 && bruto < 0.5) adaptar(bruto); if (pausado) return; const real = clamp(bruto, 0.001, 0.05); lento = mix(lento, jogando && lentoLig && surf.modo === 'ar' && surf.vy > -5 ? 0.42 : 1, 1 - Math.exp(-(surf.modo === 'ar' ? 7 : 5) * real)); const dt = real * lento; passo(dt); camera(dt); const a = respingos(dt), b = esteira(dt); painel(real); desenhar(a, b); quadros++; } // no aereo o tempo desacelera, como num replay

// ---------- partida ----------
let q = url.get('q'); try { q ||= localStorage.getItem('qualidade'); } catch { } if (q && NIVEL[q]) { livre = false; $('qualidade').value = q; } $('qualPausa').value = $('qualidade').value; usarNivel(livre ? inicial() : q);
for (const [k, id] of [['mar', 'mar'], ['clima', 'tempo']]) if (url.get(k)) $(id).value = url.get(k);
{ let g = url.get('gente'); try { g ||= localStorage.getItem('gente'); } catch { } if (g in DENSIDADES) dens = g; $('gente').value = dens; }
const PRINCIPAIS = [...document.querySelectorAll('.cidade')].map(c => c.dataset.lista.split(';')[0].split('|')[0]); // a primeira de cada cidade: Praia Grande, Ingleses...
const p0 = ORDEM.includes(url.get('praia')) ? url.get('praia') : PRINCIPAIS[Math.floor(Math.random() * PRINCIPAIS.length)]; marcar(p0); montar(p0, $('mar').value); condicoes(); if (url.get('hora')) { clima.hora = +url.get('hora'); const sel = $('hora'), op = [...sel.options].find(o => o.value && Math.abs(+o.value - clima.hora) < 0.01); if (op) sel.value = op.value; else { const n = new Option(`${String(Math.floor(clima.hora)).padStart(2, '0')}h${String(Math.round(clima.hora % 1 * 60)).padStart(2, '0')}`, clima.hora); sel.add(n); sel.value = n.value; } } if (url.has('limpa')) limpa = url.get('limpa') === '1'; if (auto) { jogando = true; document.body.classList.remove('menu'); }
if (url.has('teste')) { // passo a passo, para capturas repetiveis
  window.__surf = { ossos: () => ultimoEsq, dados: () => DADOS, som, lobos: () => lobos?.b, curva, ultima: () => ultimaGente, gl, clima, cam, get mar() { return mar; }, get tempo() { return tempo; }, get surf() { return surf; }, get fps() { return 1 / media; }, get escala() { return escala; }, nivel: () => nomeNivel, gente: d => { if (d) { dens = d; montarGente(); ocupa = null; } return praiaCheia; }, corpo: () => corpo, mem: () => mem, posar(muda = {}, segs = 1.2) { Object.assign(surf, muda); const dt = 1 / 60; for (let i = 0; i < segs * 60; i++) { tempo += dt; if (surf.modo === 'remando') surf.remada += dt * (muda.ritmo ?? 2.4); corpo = pose(surf, tempo, mem, mar, dt); } poseT = tempo; ultimoEsq = malha ? ossosDoCorpo(corpo) : null; return surf.modo; }, // bancada: pose exata, com as molas assentadas e a fisica parada
    camera: m => camModo = m, comandos, teclas, girar, avanca(s, ate) { let t = 0; while (t < s) { passo(1 / 60); camera(1 / 60); corpo = pose(surf, tempo, mem, mar, 1 / 60); poseT = tempo; // a pose roda todo quadro, como no jogo: as molas do corpo nao ficam atrasadas na foto
 var a = respingos(1 / 60), b = esteira(1 / 60); painel(1 / 60); t += 1 / 60; if (ate && ate(surf, mar)) break; } desenhar(a, b); gl.finish(); return { t, modo: surf.modo, erro: gl.getError() }; }, desenhar: () => desenhar(0, 0), quadroAtual: () => desenhar(respingos(1e-4), esteira(1e-4)),
    // folha de quadros: cada item e uma funcao que prepara a cena; junta tudo num cartaz para conferir de uma vez
    folha(fs, col = 3) { const c = document.getElementById('folha') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'folha' })), W = innerWidth / col, H = W * 0.62, l = Math.ceil(fs.length / col); c.width = innerWidth; c.height = H * l; c.style.cssText = 'position:fixed;left:0;top:0;z-index:9'; const g = c.getContext('2d'), r = []; fs.forEach((f, i) => { r.push(f(this)); const h = tela.width * 0.62, y = Math.max(0, (tela.height - h) / 2); g.drawImage(tela, 0, y, tela.width, Math.min(h, tela.height), (i % col) * W, Math.floor(i / col) * H, W - 2, H - 2); }); return r; },
    olha(p, a, fov = 1) { cam.p = p; cam.a = a; cam.fov = fov; desenhar(0, 0); }, monta: (p, m, t, h, l) => { $('tempo').value = t; $('mar').value = m; montar(p, m); condicoes(); clima.hora = h; limpa = !!l; passo(1 / 60); } };
  if (url.get('teste') === 'parado') { passo(1 / 60); camera(1 / 60); desenhar(0, 0); } else requestAnimationFrame(quadro);
} else requestAnimationFrame(quadro);

$('entrar').disabled = false; $('entrar').textContent = 'Entrar no mar';
// anuncio (AdSense) so depois do mar pronto, para nao atrasar a abertura
if (!url.has('teste') && location.hostname.endsWith('github.io')) { const ad = document.createElement('script'); ad.async = true; ad.crossOrigin = 'anonymous'; ad.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8055937983397174'; document.head.append(ad); }

// recorde e ranking por praia
function marcarRecordes() { for (const b of document.querySelectorAll('[data-praia]')) { let e = b.querySelector('em'); if (!e) e = b.appendChild(document.createElement('em')); const r = R.recorde(b.dataset.praia); e.textContent = r > 0 ? `Recorde ${r}` : ''; } }
const ordinal = n => `${n}º`;
function mostrarPosicao(novo) {
  const p = praia, id = ++rankPedido, el = $('fimRank'); el.hidden = true;
  if (!R.online() && !window.__rankFalso) return;
  (novo ? R.enviar(p).catch(() => null) : Promise.resolve()).then(() => R.ranking(p)).then(r => {
    if (id !== rankPedido || !r.posicao) return; el.textContent = `${ordinal(r.posicao)} de ${r.total} no ranking de ${PRAIAS[p].nome}`; el.hidden = false;
  }).catch(() => { });
}
function abrirRanking() {
  const p = praia, id = ++rankPedido; $('pausa').hidden = true; $('ranking').hidden = false; $('rankTitulo').textContent = `Ranking · ${PRAIAS[p].nome}`; $('rankNomeCampo').value = R.nome(); $('rankNomeCampo').placeholder = 'Surfista ' + R.jogador().slice(0, 4).toUpperCase();
  $('rankLista').replaceChildren(); $('rankEu').textContent = 'Carregando…'; $('rankAviso').hidden = true;
  R.ranking(p).then(r => {
    if (id !== rankPedido) return;
    $('rankLista').replaceChildren(...r.lista.map((l, i) => { const li = document.createElement('li'), n = document.createElement('span'), v = document.createElement('b'); n.textContent = l.nome; v.textContent = l.pontos; li.append(n, v); if (l.eu) li.className = 'eu'; return li; }));
    const meu = R.recorde(p); $('rankEu').textContent = !meu ? 'Você ainda não pontuou nesta praia. Pegue uma onda!' : r.posicao ? `Você está em ${ordinal(r.posicao)} de ${r.total}, com ${meu} pontos.` : `Seu recorde aqui: ${meu} pontos.`;
    if (r.local) { $('rankAviso').textContent = 'Ranking online ainda desligado: aqui aparece só o seu recorde deste aparelho.'; $('rankAviso').hidden = false; }
  }).catch(() => { if (id === rankPedido) $('rankEu').textContent = 'Sem conexão com o ranking agora. Seu recorde continua salvo neste aparelho.'; });
  $('rankNomeCampo').focus({ preventScroll: true });
}
function fecharRanking() { $('ranking').hidden = true; if (pausado) { $('pausa').hidden = false; $('pRank').focus(); } }
$('pRank').onclick = abrirRanking; $('rankFecha').onclick = fecharRanking;
$('rankNome').onsubmit = e => { e.preventDefault(); const n = R.mudarNome($('rankNomeCampo').value); $('rankNomeCampo').value = n; $('rankNomeCampo').blur(); R.enviar(praia).catch(() => null).finally(abrirRanking); };
marcarRecordes();

// Em Torres, a Praia Grande e a Guarita sao o mesmo mar: quem nada mar adentro e fica mais perto da outra praia passa para ela
// (da ilha para qualquer uma das duas, ou contornando o Morro do Farol pela agua). A conta passa pelo mundo real, a partir da ilha.
function atravessar() {
  if (!temIlha(praia) || surf.modo !== 'remando' || surf.z - curva(surf.x) > -60) return;
  for (const o of outrasPraiasDaIlha(praia)) {
    const [x, z] = entrePraias(praia, o, surf.x, surf.z); if (Math.hypot(x, z) > Math.hypot(surf.x, surf.z) - 150) continue;
    const r = surf.rumo, [xf, zf] = entrePraias(praia, o, surf.x + Math.sin(r) * 10, surf.z + Math.cos(r) * 10), hora = clima.hora;
    montar(o, nomeMar); clima.hora = hora; marcar(o); visita = '';
    z = Math.min(z, curva(x) - 80); // no jogo a beira de cada praia e reta: onde a costa real faz curva, quem chega fica no mar
    surf.x = x; surf.z = z; surf.y = mar.altura(x, z).y; surf.rumo = Math.atan2(xf - x, zf - z); surf.s = mar.sonda(x, z); surf.modo = 'remando';
    fitaP = []; cam.pronta = false; ref = null; avisoT = 4; avisar(`Chegando em ${NOMES[o]}`); return;
  }
}
const NOMES = { praiagrande: 'Torres, Praia Grande', torres: 'Torres, Praia da Cal' };

// Menu: cada cidade e um cartao; as setas (ou arrastar o dedo) trocam a praia mostrada nele, com o recorde dela
function listaDe(c) { return c.dataset.lista.split(';').map(q => q.split('|')); }
function mostrarNaCidade(p) { for (const c of document.querySelectorAll('.cidade')) { const l = listaDe(c), q = l.find(x => x[0] === p); if (q) { const b = c.querySelector('[data-praia]'); b.dataset.praia = q[0]; b.querySelector('span').textContent = q[1]; } } marcarRecordes(); }
function trocarNaCidade(c, passo) {
  const l = listaDe(c); if (l.length < 2) return; const b = c.querySelector('[data-praia]'), i = l.findIndex(x => x[0] === b.dataset.praia), [k, n] = l[(i + passo + l.length) % l.length];
  b.dataset.praia = k; b.querySelector('span').textContent = n; marcarRecordes();
  if (b.getAttribute('aria-checked') === 'true') { marcar(k); montar(k, $('mar').value); condicoes(); }
}
for (const c of document.querySelectorAll('.cidade')) {
  for (const [sel, passo] of [['.ant', -1], ['.prox', 1]]) { const s = c.querySelector(sel); if (s) s.onclick = e => { e.stopPropagation(); trocarNaCidade(c, passo); }; }
  let x0 = null; c.addEventListener('pointerdown', e => { x0 = e.clientX; }); c.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) { trocarNaCidade(c, e.clientX < x0 ? 1 : -1); c.arrastou = true; } x0 = null; });
  c.querySelector('[data-praia]').addEventListener('click', e => { if (c.arrastou) { c.arrastou = false; e.stopImmediatePropagation(); } }, true);
}
