// O mar. A mesma forma de onda existe aqui (fisica) e em GLSL (desenho): se mudar uma, mude a outra.
// Eixos: y para cima, -z mar aberto (leste), +z praia, +x sul. Unidades: metros e segundos.
export const G = 9.81;
export const MAX_ONDAS = 10;

// A: coeficiente do perfil de praia de Dean (profundidade = A * distancia^(2/3)): areia fina no RS, media em SC.
// cav: quanto o labio se projeta. pico: distancia entre picos. corre: velocidade com que a onda abre de lado.
// curva: formato da beira (ferramentas/praias.py, contorno do OpenStreetMap); nas praias novas os valores de A, bancos,
// cav, pico e corre sao estimativas pelo tipo de praia: baia abrigada, praia de tombo ou praia aberta de banco de areia.
export const PRAIAS = {
  praiagrande: { nome: 'Torres', A: 0.100, bancos: [[95, 0.45, 20], [190, 0.5, 26]], cav: [0.3, 0.95], pico: [95, 160], corre: [3.8, 6.2], curva: [7.92, -138.03, -100.17, 133.56, -0.8, 0.8], beira: [[-807,-36],[-516,8],[-51,21],[410,82],[600,-12]], frente: 128, vento: [0.13, 0.25, 0.11] },
  torres: { nome: 'Torres', A: 0.100, bancos: [[92, 0.45, 20]], cav: [0.35, 1.05], pico: [105, 165], corre: [3.8, 6.0] , frente: 108, vento: [0.13, 0.25, 0.11] },
  cidreira: { nome: 'Cidreira', A: 0.086, bancos: [[70, 0.35, 16], [150, 0.5, 24]], cav: [0.12, 0.6], pico: [75, 125], corre: [4.2, 6.8] , frente: 112, vento: [0.15, 0.32, 0.04] },
  capao: { nome: 'Capão da Canoa', A: 0.088, bancos: [[75, 0.35, 16], [160, 0.5, 24]], cav: [0.12, 0.6], pico: [75, 125], corre: [4.2, 6.8], curva: [3.0, 12.57, -5.0, -6.19, -1.5, 1.5] , beira: [[-1341,49],[-702,26],[14,67],[715,63],[1349,30]], frente: 115, vento: [0.11, 0.19, 0.23] },
  garopaba: { nome: 'Garopaba', A: 0.125, bancos: [[38, 0.18, 12]], cav: [0.25, 0.75], pico: [70, 130], corre: [3.2, 5.0], curva: [29.38, -263.26, -173.11, -114.78, -0.9, 0.7] , beira: [[-704,-5],[-2,27],[530,38]], frente: 37, vento: [0.24, 0.37, 0.34] },
  ferrugem: { nome: 'Ferrugem', A: 0.120, bancos: [[78, 0.5, 18]], cav: [0.55, 1.2], pico: [65, 115], corre: [3.6, 5.6], curva: [187.98, -232.41, -207.53, -1003.72, -0.5, 0.4] , beira: [[-392,2],[-6,5],[237,-7]], frente: 103, vento: [0.13, 0.15, 0.34] },
  rosa: { nome: 'Praia do Rosa', A: 0.112, bancos: [[70, 0.35, 16], [140, 0.45, 22]], cav: [0.4, 1.0], pico: [90, 150], corre: [3.8, 5.8], curva: [46.35, 2.9, -264.3, -360.8, -1.0, 0.75] , beira: [[-792,-8],[-8,0],[525,-63]], frente: 105, vento: [0.11, 0.12, 0.28] },
  ingleses: { nome: 'Ingleses', A: 0.125, bancos: [[46, 0.2, 12], [95, 0.35, 18]], cav: [0.2, 0.75], pico: [60, 120], corre: [3.2, 5.0], curva: [-3.25, -45.66, 1.38, -47.34, -1.0, 1.0], beira: [[-754,-11],[11,6],[763,-6]], frente: 66, vento: [0.14, 0.25, 0.16] },
  joaquina: { nome: 'Joaquina', A: 0.120, bancos: [[90, 0.5, 20]], cav: [0.45, 1.1], pico: [80, 130], corre: [4.0, 6.0], curva: [-17.55, -38.65, 68.91, -49.81, -0.7, 1.3] , beira: [[-464,-5],[-9,18],[1055,-7]], frente: 131, vento: [0.33, 0.27, 0.18] },
  // Camboriu: de -1315 a 1403 medido no satelite; nas pontas, o contorno do OpenStreetMap (costao do Pontal Norte e da Barra Sul) menos o alargamento de 2021, estimado sumindo ate o costao
  camboriu: { nome: 'Balneário Camboriú', A: 0.130, bancos: [[34, 0.14, 10]], cav: [0.15, 0.55], pico: [60, 110], corre: [3.0, 4.8], curva: [-95.04, 15.8, 6.71, -59.08, -1.5, 1.5] , beira: [[-2080,-552],[-1900,-181],[-1700,-105],[-1315,-58],[-665,-42],[75,-38],[761,-87],[1403,-46],[1700,-119],[2100,-392]], frente: 64, vento: [0.13, 0.25, 0.27] },
};

// frente: para onde a praia olha (graus); vento: fracao real das horas 2023-2025 com terral, maral e quase sem vento (< 2 m/s), dados/brutos.
// O vento do dia e sorteado com essas frequencias: em Cidreira o nordeste (maral) manda, mas ~15% das horas sao de terral, e e ai que sai o tubo raro.
export function ventoDoDia(praia, cen, nomeCen, sorte = Math.random, forca) {
  const p = PRAIAS[praia]; if (!p?.vento || nomeCen === 'ressaca' && !forca) return cen; // a ressaca ja traz o vento dela (frente fria: sul/sudoeste)
  const [o, n, c] = p.vento, r = sorte(), tipo = forca || (r < o ? 'terral' : r < o + n ? 'maral' : r < o + n + c ? 'fraco' : 'lateral');
  const lado = sorte() < 0.5 ? -1 : 1, desvio = (sorte() - 0.5) * 50, base = { terral: p.frente + 180, maral: p.frente, lateral: p.frente + 90 * lado, fraco: cen.vento_vem_de_graus }[tipo];
  if (base === undefined) return cen;
  const ms = tipo === 'fraco' ? 1.2 + sorte() * 0.7 : tipo === 'terral' ? 2.5 + sorte() * 4 : Math.max(2.5, cen.vento_ms * (0.8 + 0.4 * sorte()));
  return { ...cen, vento_ms: +ms.toFixed(1), vento_vem_de_graus: Math.round(((base + (tipo === 'fraco' ? 0 : desvio)) % 360 + 360) % 360), vento_tipo: tipo };
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Desenho da linha da praia: tudo (fundo, crista e areia) acompanha esta curva. Nas baias soma o formato real da beira,
// um polinomio em x (km) preso entre as pontas da praia; a mesma conta esta no GLSL (uCurva, uCurvaL).
// beira: onde a agua real foi medida no satelite (Google Maps, dez/2026), em metros para terra da curva do contorno; entre os
// pontos a correcao passa suave, fora deles fica a do ultimo. A mesma conta esta no GLSL (uBeira).
export const beiraDe = (k, x) => {
  if (!k || !k.length) return 0; if (x <= k[0][0]) return k[0][1];
  for (let i = 0; i < k.length - 1; i++) if (x < k[i + 1][0]) { const t = clamp((x - k[i][0]) / (k[i + 1][0] - k[i][0]), 0, 1); return k[i][1] + (k[i + 1][1] - k[i][1]) * t * t * (3 - 2 * t); }
  return k[k.length - 1][1];
};
// dez pontos para o shader: os que faltam repetem o ultimo bem longe
export const nosDaBeira = k => { const n = k && k.length ? k : [[0, 0]], r = []; for (let i = 0; i < 10; i++) { const q = n[Math.min(i, n.length - 1)]; r.push(i < n.length ? q[0] : q[0] + 1e5 * (i - n.length + 1), q[1]); } return r; };
let C = [0, 0, 0, 0, 0, 0], B = [];
export const curva = x => { const q = clamp(x / 1000, C[4], C[5]); return 5 * Math.sin(x / 140) + 2 * Math.sin(x / 53 + 1) + q * (C[0] + q * (C[1] + q * (C[2] + q * C[3]))) + beiraDe(B, x); };
export const formaDaBeira = () => C;

export class Mar {
  constructor(praia, cenario, sorte = Math.random) {
    this.sorte = sorte; this.t = 0; this.nivel = 0; this.ondas = []; this.vento = 5; this.ventoDir = [0.3, 0.95];
    this.trocar(praia, cenario, true);
  }

  trocar(praia, cenario, povoar) {
    this.praia = PRAIAS[praia]; this.id = praia; this.cenario = cenario; C = this.praia.curva || [0, 0, 0, 0, 0, 0]; B = this.praia.beira || [];
    let zm = -600; while (zm < -12 && this.agua(zm) > cenario.altura_quebra_estimada_m * 1.2 / 0.78) zm++;
    this.ini = Math.min(-320, zm - 110); // na ressaca a arrebentacao vai longe, entao a onda nasce mais longe
    if (povoar) {
      this.ondas = []; this.proxima = 0; this.naSerie = 0;
      for (let i = 0; i < 70 / 0.1; i++) this.passo(0.1);
    }
  }

  // nivel: mare + sobrelevacao da ressaca (m). A agua sobe por igual; o fundo e a areia ficam onde estao.
  agua(z) { return this.prof(z) + this.nivel; }
  prof(z) { // z ja descontado de curva(x)
    const d = Math.max(0, -z); let h = this.praia.A * Math.cbrt(d * d);
    for (const [c, a, l] of this.praia.bancos) h -= a * Math.exp(-(((d - c) / l) ** 2));
    return Math.max(h, 0.02);
  }

  vel(z, H) { return Math.max(2, Math.sqrt(G * (this.agua(z) + 0.5 * H))); }

  nascer() {
    const s = this.sorte, p = this.praia;
    if (this.naSerie <= 0) this.naSerie = 6 + Math.floor(s() * 6); // series: ondas maiores no meio do grupo
    const fase = this.naSerie-- / 9, grupo = 0.72 + 0.36 * Math.sin(Math.PI * clamp(fase, 0, 1));
    const H = clamp(this.cenario.altura_quebra_estimada_m * grupo * (0.88 + 0.24 * s()), 0.15, 7); // nas baias o mar fica quase liso
    let zq = -600; while (zq < -12 && this.agua(zq) > H / 0.78) zq += 1;
    const o = {
      z: this.ini, H, zq, cq: this.vel(zq, H), S: mix(...p.pico, s()), x0: (this.foco || 0) + (s() - 0.5) * 44,
      cp: mix(...p.corre, s()) * Math.sqrt(clamp(H / 1.7, 0.6, 1.7)), cav: mix(...p.cav, s()) * this.fatorVento() * (0.45 + 0.55 * suave(0.5, 1.6, H)), // onda pequena de vento derrama, quase nao faz tubo (video de Torres, dez/2026)
      tb: 0.95 * Math.sqrt(H / 1.8), tq: -99, c: 6, sem: s() * 100,
    };
    this.ondas.push(o);
    this.proxima = this.cenario.periodo_s * (0.82 + 0.36 * s());
  }

  // terral segura a onda em pe e o labio projeta (tubo); maral desmancha antes; sem vento, a onda fica lisa e um pouco mais cavada
  fatorVento() { const c = this.cenario, f = this.praia.frente; if (f === undefined || c.vento_ms === undefined) return 1; if (c.vento_ms < 2) return 1.1;
    const t = Math.cos((c.vento_vem_de_graus - f - 180) * Math.PI / 180), k = clamp(c.vento_ms / 6, 0, 1.2); return clamp(1 + (t > 0 ? 0.55 : 0.40) * t * k, 0.55, 1.65); }

  passo(dt) {
    this.t += dt; this.proxima -= dt;
    if (this.proxima <= 0 && this.ondas.length < MAX_ONDAS) this.nascer();
    for (const o of this.ondas) {
      o.c = Math.min(this.vel(o.z, o.H), o.z < o.zq - 60 ? 7.5 : 9);
      const antes = o.z < o.zq; o.z += o.c * dt;
      o.tq = antes ? (o.z - o.zq) / o.cq : o.tq + dt;
    }
    this.ondas = this.ondas.filter(o => o.z < 9);
  }

  // Estagio da quebra: <0 armando, 0 a 1 labio caindo, >1 espuma.
  estagio(o, x) {
    const r = x - o.x0, k = r - o.S * Math.round(r / o.S);
    // o labio nao cai reto: a linha da quebra tem recortes
    return (o.tq - (Math.sqrt(k * k + 9) - 3) / o.cp) / o.tb + 0.10 * Math.sin(x * 0.83 + o.S * 7) + 0.03 * Math.sin(x * 2.1 + o.S * 3); // frequencias que nao se repetem juntas: a borda da quebra nao vira regua
  }

  // estagio que a onda tera quando a crista chegar em quem esta parado em (x, zl)
  chegada(o, x, zl) {
    const tq = zl > o.zq ? (zl - o.zq) / o.cq : (zl - o.zq) / Math.max(o.c, 1), r = x - o.x0, k = r - o.S * Math.round(r / o.S);
    return (tq - (Math.sqrt(k * k + 9) - 3) / o.cp) / o.tb;
  }

  local(o, x) {
    const h = this.agua(o.z), b = this.estagio(o, x);
    const env = 0.86 + 0.14 * Math.cos(2 * Math.PI * (x - o.x0) / o.S);
    const cresce = mix(0.5, 1, suave(-26, -1, b)) * suave(this.ini, this.ini + 50, o.z);
    const post = suave(0.9, 2.1, b); // igual ao shader
    const inteira = Math.min(o.H * env * cresce, 1.05 * h + 0.12);
    const quebrada = Math.min(o.H * env * 0.62, 0.5 * h + 0.06) * suave(8, -10, o.z);
    return { b, post, H: mix(inteira, quebrada, post) };
  }

  // Ponto q (posicao em repouso) -> altura y e avanco dz
  ponto(x, q, saida = {}) {
    let y = 0, dz = 0;
    for (const o of this.ondas) {
      const d = q - o.z; if (d < -70 || d > 45) continue;
      const { b, post, H } = this.local(o, x);
      const arma = suave(-7, 0.4, b);
      const wf = mix(mix(2.6 * H + 5, 0.85 * H + 0.12, arma), 1.55 * H + 0.40, post), wb = mix(3.4 * H + 6, 2.3 * H + 0.8, arma);
      const w = d > 0 ? wf : wb, ch = Math.cosh(clamp(d / w, -12, 12)), e = 1 / (ch * ch);
      const cav = o.cav * (1 + 0.22 * Math.sin(x * 0.47 + o.S * 5) + 0.10 * Math.sin(x * 1.7 + o.S * 2));
      const joga = suave(-0.7, 0.75, b) * (1 - suave(0.95, 1.50, b)) * cav, cai = suave(0.35, 0.95, b) * (1 - suave(0.95, 1.50, b));
      const c0 = 0.3 * wf, m = (d - c0) / ((d < c0 ? 0.07 : 0.05) * wf), ponta = Math.exp(-m * m), pico = Math.exp(-Math.abs(d) / (0.2 * w)); // igual ao GLSL
      const v = (d - 2.1 * wf) / (1.3 * wf), pend = 0.5 * Math.min(1, 0.5 + 0.5 * cav);
      y += H * (e + 0.1 * arma * (1 - post) * (pico - e) - 0.13 * arma * Math.exp(-v * v) - ponta * cai * pend);
      const e3 = e * e * e, e6 = e3 * e3; dz += H * (0.9 * joga * (e6 + (0.5874 - e6) * ponta * 0.25) + ponta * cai * 0.45 * cav);
    }
    saida.y = y + this.marola(x, q) + this.nivel; saida.dz = dz; return saida;
  }

  // Marola do vento: some de componentes; a mesma lista vai para o shader.
  marola(x, z) {
    let y = 0; const f = suave(2, -25, z);
    const c = this.comps; for (let i = 0; i < 5; i++) { const m = c[i]; y += m[2] * Math.sin(m[0] * x + m[1] * z - m[3] * this.t + m[4]); }
    return y * f + (z < -600 ? this.largo(x, z) : 0);
  }

  // Ondulacao em mar aberto, ainda sem quebrar: e ela que sobe e desce nas pedras da Ilha dos Lobos
  largo(x, z, depois = 0) { const c = this.comps, g = suave(-600, -1300, z); let y = 0; for (let i = 5; i < 7; i++) { const m = c[i]; y += m[2] * Math.sin(m[0] * x + m[1] * z - m[3] * (this.t + depois) + m[4]); } return y * g; }
  get forcaLargo() { const c = this.comps; return c[5][2] + c[6][2]; }

  get comps() {
    if (this._v === this.vento && this._d === this.ventoDir[0] && this._n === this.cenario) return this._c; this._n = this.cenario;
    this._v = this.vento; this._d = this.ventoDir[0];
    const a = Math.atan2(this.ventoDir[1], this.ventoDir[0]), f = clamp(this.vento / 10, 0.12, 1.7);
    this._c = [[14, 0.0, 0.062], [9.1, 0.5, 0.045], [6.3, -0.45, 0.032], [4.2, 0.9, 0.018], [2.9, -0.8, 0.011]].map(([L, da, amp], i) => {
      const k = 2 * Math.PI / L; return [k * Math.cos(a + da), k * Math.sin(a + da), amp * f, Math.sqrt(G * k), i * 1.7];
    });
    const T = this.cenario.periodo_s, Hq = this.cenario.altura_quebra_estimada_m, A = clamp(Hq * 0.16 + Math.max(0, Hq - 2.5) * 0.25, 0.12, 1.0); // ressaca: o mar aberto sobe junto, e bate alto nas pedras da ilha
    for (const [Ti, da, amp] of [[T, 0.12, A], [T * 0.72, -0.26, A * 0.5]]) { const w = 2 * Math.PI / Ti, k = w * w / G; this._c.push([k * Math.sin(da), k * Math.cos(da), amp, w, amp * 9]); }
    return this._c;
  }

  // Superficie sob o ponto do mundo (x, z): folha de baixo, onde a prancha anda.
  altura(x, z) {
    const zl = z - curva(x), p = {}; let q = zl;
    this.ponto(x, q, p); if (p.dz < 0.01) return { y: p.y, q };
    let qa = q, ea = p.dz, ya = p.y;
    for (let i = 0; i < 160; i++) {
      q -= 0.07; this.ponto(x, q, p); const er = q + p.dz - zl;
      if (er <= 0) { const f = ea / (ea - er); return { y: mix(ya, p.y, f), q: mix(qa, q, f) }; }
      qa = q; ea = er; ya = p.y;
    }
    return { y: p.y, q };
  }

  // Altura do labio por cima do ponto, ou 0 se o ceu esta aberto.
  teto(x, z, q0, y0, H) {
    const zl = z - curva(x), p = {}; let ant = -1;
    for (let q = q0 - 0.15; q > q0 - 3.4 * H; q -= 0.08) {
      this.ponto(x, q, p); const er = q + p.dz - zl;
      if (ant < 0 && er > 0 || ant > 0 && er <= 0) { if (p.y > y0 + 0.2) return p.y; }
      ant = er;
    }
    return 0;
  }

  // Tudo o que a prancha precisa saber no ponto
  sonda(x, z) {
    const e = 0.18, s = this.altura(x, z);
    const nx = (this.altura(x - e, z).y - this.altura(x + e, z).y) / (2 * e);
    const nz = (this.altura(x, z - e).y - this.altura(x, z + e).y) / (2 * e);
    const l = Math.hypot(nx, 1, nz); s.nx = nx / l; s.ny = 1 / l; s.nz = nz / l;
    s.onda = null; s.uz = 0; s.b = -99; s.H = 0; s.e = 0; s.d = 99;
    for (const o of this.ondas) {
      const d = s.q - o.z; if (Math.abs(d) >= Math.abs(s.d) || d < -9 || d > 14) continue;
      const L = this.local(o, x); s.onda = o; s.d = d; s.b = L.b; s.H = L.H;
s.e = clamp(s.y / Math.max(L.H, 0.2), 0, 1);
      // conservacao de massa em agua rasa: u = c * eta / (h + eta); na crista que quebra chega perto de c
      const eta = Math.max(s.y, -0.2), h = this.prof(s.q), arma = suave(-4, 0.2, L.b);
      s.uz = o.c * clamp(eta / (h + Math.max(eta, 0)) * (1 + 0.6 * arma * s.e), -0.2, 0.95);
      if (L.post > 0.5 && d > -1 && d < 2 * L.H) s.uz = 0.85 * o.c;
    }
    return s;
  }
}
