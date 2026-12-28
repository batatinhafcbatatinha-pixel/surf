// Hora, sol, lua e tempo aleatorio. So numeros; quem desenha e o shader.
import { clamp, mix, suave } from './onda.js';

// nuvens, escuro, chuva, vento (multiplica o do cenario), neblina, raio, peso no sorteio
export const TEMPOS = {
  sol:      { nome: 'Sol',            nuvens: 0.12, escuro: 0.0,  chuva: 0,    vento: 1.0, neb: 1.0, raio: 0, peso: 34 },
  nuvens:   { nome: 'Sol e nuvens',   nuvens: 0.42, escuro: 0.05, chuva: 0,    vento: 1.1, neb: 1.0, raio: 0, peso: 26 },
  nublado:  { nome: 'Nublado',        nuvens: 0.88, escuro: 0.25, chuva: 0,    vento: 0.9, neb: 1.5, raio: 0, peso: 16 },
  chuva:    { nome: 'Chuva',          nuvens: 0.97, escuro: 0.45, chuva: 0.5,  vento: 1.1, neb: 2.8, raio: 0, peso: 13 },
  temporal: { nome: 'Temporal',       nuvens: 1.0,  escuro: 0.82, chuva: 1.0,  vento: 2.1, neb: 3.6, raio: 1, peso: 8 },
  cerracao: { nome: 'Cerração',       nuvens: 0.8,  escuro: 0.1,  chuva: 0,    vento: 0.35, neb: 9.0, raio: 0, peso: 5 },
};
// O temporal chega escurecendo e vai embora com chuva mansa.
const DEPOIS = { sol: ['sol', 'nuvens', 'cerracao'], nuvens: ['sol', 'nublado', 'nuvens', 'temporal'], nublado: ['nuvens', 'chuva', 'temporal', 'nublado'], chuva: ['nublado', 'temporal', 'nuvens'], temporal: ['chuva', 'nublado'], cerracao: ['sol', 'nuvens'] };
const DIA = 4320; // um dia inteiro do jogo dura 72 minutos: uma hora passa em 3 minutos
const v3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t));

// Frequencia real (%) de sol, sol e nuvens, nublado, chuva, temporal e cerracao entre 7h e 19h, 2023-2025 (Open-Meteo, reanalise ERA5).
// Chuva: 0,5 mm/h ou mais; temporal: trovoada ou 6 mm/h. 'grande' e 'ressaca' sao as horas com as ondas desses cenarios:
// na ressaca muitas vezes faz sol, porque a ondulacao chega depois que a frente fria passou.
export const CLIMA_REAL = {"torres":{"geral":[32,16,39,11,1,1],"grande":[30,13,40,17,1,1],"ressaca":[64,9,13,13,1,1]},"cidreira":{"geral":[41,13,37,7,1,2],"grande":[28,14,44,11,1,2],"ressaca":[34,9,32,23,2,1]},"capao":{"geral":[34,16,40,8,1,1],"grande":[27,12,45,13,1,1],"ressaca":[45,12,26,17,1,1]},"garopaba":{"geral":[32,17,41,9,1,1],"grande":[26,13,42,18,1,1],"ressaca":[46,17,9,26,3,1]},"ferrugem":{"geral":[32,17,41,9,1,1],"grande":[26,13,42,18,1,1],"ressaca":[46,17,9,26,3,1]},"rosa":{"geral":[33,16,40,8,1,2],"grande":[30,12,40,16,1,1],"ressaca":[50,14,16,17,3,1]},"joaquina":{"geral":[31,16,43,8,1,1],"grande":[23,13,47,16,1,1],"ressaca":[54,11,19,14,1,1]},"camboriu":{"geral":[29,16,43,8,1,3],"grande":[12,12,52,20,1,2],"ressaca":[7,7,52,32,3,1]}};
CLIMA_REAL.praiagrande = CLIMA_REAL.torres; // mesma estacao de Torres
CLIMA_REAL.ingleses = CLIMA_REAL.joaquina; // mesma ilha, mesma estacao
const ORDEM_T = ['sol', 'nuvens', 'nublado', 'chuva', 'temporal', 'cerracao'];

export class Clima {
  constructor(sorte = Math.random) { this.sorte = sorte; this.hora = 9; this.raioT = 9; this.clarao = 0; this.trovoes = []; this.definir('sol', true); this.fixo = false; this.quadro(0, 5, 60); }

  sortear(praia, mar) {
    const real = CLIMA_REAL[praia], w = real ? real[mar === 'ressaca' ? 'ressaca' : mar === 'grande' ? 'grande' : 'geral'] : ORDEM_T.map(k => TEMPOS[k].peso);
    let r = this.sorte() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ORDEM_T.length; i++) if ((r -= w[i]) <= 0) return ORDEM_T[i];
    return 'sol';
  }
  definir(k, ja) { this.tipo = k; this.resta = 70 + this.sorte() * 110; if (ja) this.v = { ...TEMPOS[k] }; }

  quadro(dt, ventoBase, ventoDe) {
    const s = this.sorte;
    this.hora = (this.hora + dt * 24 / DIA) % 24; this.resta -= dt;
    if (this.resta < 0 && !this.fixo) { const op = DEPOIS[this.tipo]; this.definir(op[Math.floor(s() * op.length)]); }
    const alvo = TEMPOS[this.tipo], k = 1 - Math.exp(-dt / 14);
    for (const c of ['nuvens', 'escuro', 'chuva', 'vento', 'neb', 'raio']) this.v[c] = mix(this.v[c], alvo[c], k);
    const v = this.v;

    // raios: o som chega depois, pela distancia
    this.clarao *= Math.exp(-dt * 7); this.raioT -= dt;
    if (this.raioT < 0) {
      this.raioT = 3 + s() * 11;
      if (v.raio > 0.45) { this.clarao = 0.7 + s() * 0.9; this.trovoes.push({ em: 0.4 + s() * 5, forte: s() }); }
    }

    // vento em rajadas; no temporal ele vira para sudoeste, como nas frentes frias daqui
    this.fase = (this.fase || 0) + dt;
    const raj = 1 + 0.16 * Math.sin(this.fase * 0.37) + 0.12 * Math.sin(this.fase * 0.91 + 1) + 0.25 * v.raio * Math.sin(this.fase * 1.7);
    this.ventoMs = ventoBase * v.vento * raj; this.ventoDe = mix(ventoDe, 215, suave(0.2, 0.9, v.raio));
    const para = (this.ventoDe + 180 - 120) * Math.PI / 180; // azimute 120 aponta para o mar (-z)
    this.ventoDir = [Math.sin(para), -Math.cos(para)];

    // sol pela latitude do litoral norte gaucho, no fim da primavera
    const lat = -29.8 * Math.PI / 180, dec = -20 * Math.PI / 180, H = (this.hora - 12.35) * Math.PI / 12;
    const el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H));
    const dir = (a, e) => { const r = a - 120 * Math.PI / 180; return [Math.sin(r) * Math.cos(e), Math.sin(e), -Math.cos(r) * Math.cos(e)]; };
    this.sol = dir(az, el); this.lua = dir(az + Math.PI * 0.86, clamp(-el * 0.9 + 0.12, -0.3, 1.1));
    const dia = suave(-0.12, 0.28, el), baixo = Math.exp(-(((el - 0.03) / 0.16) ** 2)), noite = 1 - suave(-0.2, -0.02, el);
    this.noite = noite;
    const nub = v.nuvens, esc = 1 - 0.72 * v.escuro;
    let zen = v3([0.006, 0.011, 0.028], [0.085, 0.215, 0.50], dia), hor = v3([0.012, 0.020, 0.040], [0.52, 0.68, 0.82], dia);
    hor = v3(hor, [0.95, 0.46, 0.22], baixo * 0.72); zen = v3(zen, [0.16, 0.18, 0.36], baixo * 0.45);
    const cinza = 0.018 + 0.50 * dia; // ceu fechado
    zen = v3(zen, [cinza * 0.72, cinza * 0.78, cinza * 0.84], suave(0.45, 1, nub)).map(x => x * esc);
    hor = v3(hor, [cinza * 0.98, cinza * 1.02, cinza * 1.05], suave(0.5, 1, nub) * 0.92).map(x => x * esc);
    const forca = suave(-0.03, 0.22, el) * (1 - 0.94 * suave(0.35, 0.97, nub));
    this.solCor = v3([2.5, 0.95, 0.32], [2.15, 1.95, 1.65], suave(0.02, 0.42, el)).map(x => x * forca);
    this.zenite = zen; this.horiz = hor;
    this.amb = zen.map((z, i) => z * 0.62 + hor[i] * 0.42 + 0.010 + noite * (1 - 0.6 * nub) * [0.120, 0.146, 0.182][i] + this.clarao * 0.5);
    this.neblina = v3(hor, this.amb, 0.25);
  }

  // Maresia: sal no ar cresce com o vento, com o tamanho da onda e quando o vento vem do mar
  maresia(H) { const doMar = clamp(this.ventoDir[1], 0, 1); return 0.00016 * this.v.neb + 0.000035 * this.ventoMs * (0.4 + doMar) * (0.5 + H * 0.45); }

  get nome() { return TEMPOS[this.tipo].nome; }
}
