// O que muda de uma praia para outra fora do mar: largura da areia, onde fica a gente, a cidade e os morros reais.
// Os morros, a curva da beira, os predios e as guaritas das praias novas vem de dados/praias.json e dados/relevo_*.png
// (ferramentas/praias.py, a partir do OpenStreetMap e do relevo SRTM). As larguras de areia das praias novas foram medidas no satelite (MEDIDO); as cidades sao estimativas.
import { curva } from './onda.js';

export const ORDEM = ['praiagrande', 'torres', 'cidreira', 'capao', 'garopaba', 'ferrugem', 'rosa', 'ingleses', 'joaquina', 'camboriu'];
// areia: metros da beira ate a duna ou a calcada; espera: onde os surfistas esperam a serie, metros mar adentro
export const LUGAR = {
  // Praia Grande: areia larga e plana entre os Molhes do Mampituba e o Morro do Farol, predios na beira-mar (OpenStreetMap)
  praiagrande: { centro: 0, larg: 170, fundo: 66, areia: 74, duna: 1.0, espera: 115, semente: 367, cor: [0.42, 0.345, 0.24], cidade: 'predios' },
  torres: { centro: -22, larg: 82, fundo: 54, areia: 62, duna: 2.6, espera: 118, semente: 51, cor: [0.40, 0.325, 0.225] },
  cidreira: { centro: 20, larg: 150, fundo: 60, areia: 73, duna: 3.0, espera: 92, semente: 97, cor: [0.38, 0.335, 0.26] },
  capao: { centro: 0, larg: 160, fundo: 84, areia: 96, duna: 1.6, espera: 100, semente: 131, cor: [0.39, 0.34, 0.265], cidade: 'predios' },
  garopaba: { centro: 0, larg: 110, fundo: 19, areia: 21, duna: 0.8, espera: 45, semente: 173, cor: [0.47, 0.42, 0.32], cidade: 'vila' },
  ferrugem: { centro: 0, larg: 110, fundo: 37, areia: 41, duna: 4.5, espera: 95, semente: 211, cor: [0.48, 0.43, 0.335], cidade: 'pouca' },
  rosa: { centro: 0, larg: 120, fundo: 64, areia: 69, duna: 3.2, espera: 100, semente: 257, cor: [0.49, 0.44, 0.345], cidade: 'pousadas' },
  // Ingleses: a praia mais cheia de Florianopolis, areia media, bairro de predios baixos colado na areia
  ingleses: { centro: 0, larg: 160, fundo: 28, areia: 31, duna: 1.2, espera: 60, semente: 409, cor: [0.53, 0.49, 0.40], cidade: 'baixa' },
  joaquina: { centro: 0, larg: 120, fundo: 29, areia: 33, duna: 6.0, espera: 105, semente: 293, cor: [0.53, 0.49, 0.40], cidade: 'joaquina', dunas: true },
  camboriu: { centro: 0, larg: 180, fundo: 96, areia: 111, duna: 0.5, espera: 50, semente: 331, cor: [0.47, 0.43, 0.34], cidade: 'arranha' },
};
// Larguras reais, medidas no satelite do Google Maps (dez/2026), da agua ate o fim da areia: o pe da duna, a calcada ou as arvores
// do calcadao. Entre os pontos a largura passa reta; fora deles fica a do ultimo. faixa: dunas entre a areia e a avenida.
export const MEDIDO = {
  // Cidreira (73 m na plataforma de pesca) e a Praia da Cal, em Torres (55 m; o jogo fica com 62), no mesmo satelite; as duas seguem feitas a mao, sem pontos
  camboriu: { areia: [[-1374, 152], [-738, 155], [22, 111], [670, 173], [1308, 139]] }, // ja com a areia alargada em 2021
  praiagrande: { areia: [[-766, 57], [-472, 60], [13, 74], [464, 80]], faixa: [[-621, 160], [64, 46]] },
  capao: { areia: [[-1312, 49], [-650, 99], [65, 96], [764, 95], [1399, 98]] },
  // nas praias de Santa Catarina, o meio e as duas pontas
  garopaba: { areia: [[-764, 67], [15, 21], [539, 16]] }, ferrugem: { areia: [[-382, 36], [4, 41], [250, 55]] }, rosa: { areia: [[-778, 47], [12, 69], [549, 97]] },
  ingleses: { areia: [[-773, 44], [-3, 31], [752, 23]] }, joaquina: { areia: [[-412, 57], [19, 33], [1079, 31]] },
};
const linha = (k, x, d) => { if (!k) return d; if (x <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (x < k[i + 1][0]) return k[i][1] + (k[i + 1][1] - k[i][1]) * (x - k[i][0]) / (k[i + 1][0] - k[i][0]); return k[k.length - 1][1]; };
export const areiaEm = (n, x) => linha(MEDIDO[n]?.areia, x, LUGAR[n].areia);
export const faixaEm = (n, x) => linha(MEDIDO[n]?.faixa, x, 0);

const RELEVO = {}; let DADOS = {};
export async function carregarLugares() {
  DADOS = await fetch('dados/praias.json').then(r => r.json());
  await Promise.all(Object.keys(DADOS).map(async n => {
    const im = await createImageBitmap(await (await fetch(`dados/relevo_${n}.png`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const c = new OffscreenCanvas(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, im.width, im.height).data, a = new Float32Array(im.width * im.height);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4] * 2;
    RELEVO[n] = { a, w: im.width, h: im.height };
    const rc = await fetch(`dados/cobertura_${n}.png`); if (!rc.ok) return; // mata, campo, restinga, pedra, areia e banhado do OpenStreetMap
    const ic = await createImageBitmap(await rc.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); g.clearRect(0, 0, c.width, c.height); g.drawImage(ic, 0, 0);
    const dc = g.getImageData(0, 0, ic.width, ic.height).data, b = new Uint8Array(ic.width * ic.height); for (let i = 0; i < b.length; i++) b[i] = Math.round(dc[i * 4] / 30);
    COBERTURA[n] = { b, w: ic.width, h: ic.height };
  }));
}
export const dadosDe = n => DADOS[n] || {};
const COBERTURA = {};
// o que cobre o chao naquele ponto, pelo OpenStreetMap: 0 sem dado, 1 mata, 2 campo, 3 restinga, 4 pedra, 5 areia, 6 banhado
export function cobertura(n, x, z) { const C = COBERTURA[n]; if (!C) return 0; const i = Math.round((x + 3000) / 20), j = Math.round((z + 2500) / 20); return i < 0 || j < 0 || i >= C.w || j >= C.h ? 0 : C.b[j * C.w + i]; }

// altura dos morros reais, 0 fora deles; grade de 20 m, x de -3000 a 3000, z de -2500 a 2500. Na faixa da praia, nada.
export function morro(n, x, z) {
  const R = RELEVO[n]; if (!R) return 0;
  const fx = (x + 3000) / 20, fz = (z + 2500) / 20; if (fx < 0 || fz < 0 || fx >= R.w - 1 || fz >= R.h - 1) return 0;
  const c = dadosDe(n).curva, l = z - curva(x);
  if (c && x > c[4] * 1000 - 40 && x < c[5] * 1000 + 40 && l > -60 && l < areiaEm(n, x) + faixaEm(n, x) + 25) return 0;
  const i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, A = R.a, w = R.w;
  const h = (A[j * w + i] * (1 - a) + A[j * w + i + 1] * a) * (1 - b) + (A[(j + 1) * w + i] * (1 - a) + A[(j + 1) * w + i + 1] * a) * b;
  // nas cidades o relevo de satelite conta os predios como morro: perto da praia, so vale o que for morro de verdade
  const corte = { arranha: 70, predios: 25, baixa: 25 }[LUGAR[n].cidade] || 0;
  return corte && l < 1800 && x > c[4] * 1000 - 300 && x < c[5] * 1000 + 300 ? Math.max(0, h - corte) * 1.6 : h;
}
