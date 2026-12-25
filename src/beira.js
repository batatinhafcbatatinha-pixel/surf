// Espraiado: cada onda que chega na beira vira uma lingua d'agua que sobe a areia, para e escorre de volta.
// Aqui so se anota quando cada onda chegou e com que forca; a forma da lingua (lobulos, lamina, areia molhada)
// e calculada no shader (ESPRAIA em shaders.js), igual para a agua e para a areia.
import { clamp } from './onda.js';

export const MAX_ESPR = 6;
const G = 9.81;

// onde a agua parada encontra a areia (m a partir da curva da praia); a areia tem o mesmo perfil de mundo.js (soloDe)
export const linhaDagua = nivel => nivel > 0 ? nivel / 0.028 : nivel / 0.03;

export class Espraiado {
  constructor() { this.ev = []; }
  zerar() { this.ev = []; }

  passo(mar, tempo) {
    const l0 = linhaDagua(mar.nivel), zc = clamp(l0 - 4, -8, 7);
    for (const o of mar.ondas) {
      if (o.espr || o.z < zc) continue;
      o.espr = 1;
      // a espuma chega a beira com a altura que a agua rasa deixa; a lingua sobe com velocidade de corrente de bore
      const h = Math.max(mar.agua(zc), 0.05), Hb = Math.min(o.H * 0.62, 0.5 * h + 0.06);
      const s = ((o.sem || 0) * 0.1373) % 1, U = clamp(1.25 * Math.sqrt(G * Hb) * (0.72 + 0.12 * Math.min(o.H, 3.5)) * (0.88 + 0.24 * s), 0.5, 3.2); // 0,4 m de espuma: ~4,5 m areia acima; a onda maior da serie sobe mais
      this.ev.push({ t0: tempo - (o.z - zc) / Math.max(o.c, 1), U, s });
    }
    if (this.ev.length > MAX_ESPR) this.ev.splice(0, this.ev.length - MAX_ESPR);
  }

  // (idade s, velocidade m/s, livre, semente) por lingua; vaga sem lingua fica com velocidade zero
  uniforme(tempo) {
    const u = new Float32Array(MAX_ESPR * 4);
    for (let i = 0; i < MAX_ESPR; i++) { const e = this.ev[i]; u.set(e ? [Math.min(tempo - e.t0, 600), e.U, 0, e.s] : [600, 0, 0, 0], i * 4); }
    return u;
  }
}
