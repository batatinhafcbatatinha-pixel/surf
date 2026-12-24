// Som todo sintetizado: mar, vento, chuva, prancha, trovao e a praia cheia (vozes, pagode na caixinha e os jogos).
export class Som {
  ligar() {
    if (this.c) { this.c.resume(); return; }
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), n = c.sampleRate * 4;
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.geral = c.createGain(); this.geral.gain.value = this.mudo ? 0 : 0.7; this.geral.connect(c.destination); this.buf = buf;
    const faixa = (tipo, f, q) => { const s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.4; fi.type = tipo; fi.frequency.value = f; fi.Q.value = q; g.gain.value = 0; s.connect(fi).connect(g).connect(this.geral); s.start(); return { g: g.gain, f: fi.frequency }; };
    this.carregar();
    this.faixa = faixa; this.grave = faixa('lowpass', 210, 0.4); this.chiado = faixa('bandpass', 900, 0.4); this.vento = faixa('bandpass', 420, 1.4); this.chuva = faixa('highpass', 3200, 0.3); this.agua = faixa('bandpass', 1700, 0.7);
  }
  // gravacoes reais (CC0, ver sons/LEIAME.md): 4 ondas quebrando na areia, 4 bracadas na agua, uma bolha, 2 toques de bola e uma raquete
  carregar() {
    this.amostras = {}; const L = { onda: ['onda1.flac', 'onda2.flac', 'onda3.flac', 'onda4.flac'], bola: ['bola1.wav', 'bola2.wav'], raquete: ['raquete.ogg'], bracada: ['bracada1.wav', 'bracada2.wav', 'bracada3.wav', 'bracada4.wav'], bolha: ['bolha.wav'] };
    for (const [k, ns] of Object.entries(L)) for (const n of ns) fetch('sons/' + n).then(r => r.arrayBuffer()).then(b => this.c.decodeAudioData(b)).then(buf => (this.amostras[k] ||= []).push(buf)).catch(() => { });
  }
  amostra(tipo, vol, { rate = 1, pan = 0, corte = 16000, daqui = 0 } = {}) {
    const l = this.amostras?.[tipo]; if (!l?.length || vol < 0.003) return !!l?.length; const c = this.c, t = c.currentTime + daqui;
    const s = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = l[Math.random() * l.length | 0]; s.playbackRate.value = rate; lp.type = 'lowpass'; lp.frequency.value = corte; g.gain.value = vol; p.pan.value = pan;
    s.connect(lp).connect(g).connect(p).connect(this.geral); s.start(t); return true;
  }
  // uma onda do jogo: quando quebra la fora e quando a espuma chega na areia
  onda(dist, H, quebra) {
    if (!this.c) return; const perto = 1 / (1 + dist / (quebra ? 22 : 14)), grande = Math.min(1.6, 0.35 + H / 1.4);
    this.amostra('onda', (quebra ? 1.6 : 1.2) * grande * perto, { rate: (quebra ? 0.78 : 0.95) + Math.random() * 0.15 - Math.min(0.12, H * 0.04), corte: 900 + 15000 * perto * perto, pan: Math.random() * 0.8 - 0.4 });
  }
  calar(m) { this.mudo = m; if (this.c) this.geral.gain.value = m ? 0 : 0.7; }
  quadro({ perto, H, vento, chuva, veloc, jato, pe }) {
    if (!this.c) return; const t = this.c.currentTime, v = (p, x) => p.setTargetAtTime(x, t, 0.12);
    const b = pe ? 0.5 : 1; // a pe na areia o mar fica mais longe e a praia se ouve melhor
    const real = this.amostras?.onda?.length ? 0.35 : 1; // com as ondas gravadas, o chiado vira so o ronco distante do mar
    v(this.grave.g, real * b * (0.18 + 0.5 * perto * Math.min(1.4, H / 2))); v(this.chiado.g, real * b * (0.05 + 0.20 * perto)); v(this.chiado.f, 600 + 500 * perto);
    // ondas quebrando em outros trechos da praia, longe e abafadas
    if (real < 1 && H > 0.2 && t > (this.longe || 0)) { this.longe = t + 1.2 + Math.random() * 3.5; this.amostra('onda', 0.5 * Math.min(1.3, H) * b, { rate: 0.8 + Math.random() * 0.25, corte: 700 + Math.random() * 600, pan: Math.random() * 1.6 - 0.8 }); }
    v(this.vento.g, Math.min(0.32, vento * 0.012 + veloc * 0.008)); v(this.vento.f, 260 + vento * 30 + veloc * 22);
    v(this.chuva.g, chuva * 0.13); v(this.agua.g, veloc > 2 ? Math.min(0.2, veloc * 0.008 + jato * 0.13) : 0);
  }
  // praia cheia: vozes de verdade (tom de voz passando por vogais), pagode na caixinha e toques de bola
  iniciarGente() {
    const c = this.c, t = c.currentTime, N = 48, re = new Float32Array(N), im = new Float32Array(N);
    for (let k = 1; k < N; k++) im[k] = 1 / k ** 1.4; // pulso da garganta: harmonicos caindo
    const garganta = c.createPeriodicWave(re, im);
    this.multidao = c.createGain(); this.multidao.gain.value = 0; this.multidao.connect(this.geral);
    // homens, mulheres e criancas: altura da voz e tamanho do trato vocal
    const TIPOS = [[118, 1], [104, 1], [132, 1], [125, 0.97], [205, 1.15], [222, 1.17], [192, 1.13], [214, 1.16], [282, 1.3], [300, 1.33], [112, 1], [210, 1.16]];
    this.vozes = TIPOS.map(([f0, esc], i) => {
      const o = c.createOscillator(), env = c.createGain(), out = c.createGain(), lp = c.createBiquadFilter(), pan = c.createStereoPanner();
      o.setPeriodicWave(garganta); o.frequency.value = f0; env.gain.value = 0; out.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 4000; pan.pan.value = (Math.random() * 2 - 1) * 0.85;
      o.connect(env); out.connect(lp).connect(pan).connect(this.multidao);
      const fs = [[8, 1], [11, 0.55], [14, 0.28]].map(([q, g]) => { const f = c.createBiquadFilter(), fg = c.createGain(); f.type = 'bandpass'; f.Q.value = q; fg.gain.value = g; env.connect(f).connect(fg).connect(out); return f; });
      // consoante: um sopro curto antes da vogal (s, f, ch, t)
      const n = c.createBufferSource(), hp = c.createBiquadFilter(), cg = c.createGain(); n.buffer = this.buf; n.loop = true; hp.type = 'highpass'; hp.frequency.value = 2600; cg.gain.value = 0; n.connect(hp).connect(cg).connect(out); n.start(t, Math.random() * 3); o.start();
      return { o, env, out, lp, fs, cg, f0, esc, prox: t + Math.random() * 2, fala: 0, base: f0, vol: 0, longe: 0 };
    });
    this.cx = c.createGain(); this.cx.gain.value = 0; const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 60; lp.type = 'lowpass'; lp.frequency.value = 6000; this.cx.connect(hp).connect(lp).connect(this.geral); this.prox = 0; this.passo = 0;
  }
  gente(g) {
    if (!this.c) return; if (!this.vozes) this.iniciarGente();
    const c = this.c, t = c.currentTime, v = (p, x, k = 0.4) => p.setTargetAtTime(x, t, k), roda = g ? g.roda : 0;
    // quanto mais gente em volta, mais vozes falando e mais alto
    const ativas = roda < 1.5 ? 0 : Math.min(this.vozes.length, 2 + Math.round(roda / 7)); v(this.multidao.gain, Math.min(0.75, roda * 0.016), 0.6);
    const VOG = [[800, 1250, 2600], [480, 1850, 2650], [300, 2250, 3000], [520, 880, 2500], [330, 780, 2400], [650, 1080, 2500], [420, 1600, 2550]];
    this.vozes.forEach((w, i) => {
      if (i >= ativas) { if (w.vol) { v(w.out.gain, 0, 0.3); w.vol = 0; } w.prox = Math.max(w.prox, t); return; }
      if (!w.vol) { w.vol = 0.35 + Math.random() * 0.65; w.longe = Math.random(); v(w.out.gain, w.vol * (1 - 0.6 * w.longe), 0.3); v(w.lp.frequency, 4800 - 3300 * w.longe, 0.3); }
      while (w.prox < t + 0.3) {
        const q = Math.max(w.prox, t + 0.05);
        if (w.fala <= 0) { // fim da frase: respira e comeca outra (as vezes uma risada ou um grito)
          w.prox = q + 0.25 + Math.random() * 1.8; const r = Math.random();
          w.modo = r < 0.07 ? 'ri' : r < 0.11 && w.f0 > 250 ? 'grita' : 'fala'; w.fala = w.modo === 'ri' ? 4 + (Math.random() * 4 | 0) : w.modo === 'grita' ? 1 : 3 + (Math.random() * 11 | 0);
          w.base = w.f0 * (0.92 + Math.random() * 0.16); w.n = w.fala; continue;
        }
        const ri = w.modo === 'ri', grita = w.modo === 'grita', fim = w.fala === 1, vog = ri ? VOG[0] : grita ? VOG[Math.random() < 0.5 ? 0 : 1] : VOG[Math.random() * VOG.length | 0];
        const dur = ri ? 0.07 : grita ? 0.5 : 0.08 + Math.random() * 0.13, alto = grita ? 1.6 : ri ? 1.1 : 1;
        // entonacao: sobe no meio da frase e cai no fim; risada desce
        const f = w.base * (ri ? 1.45 - 0.06 * (w.n - w.fala) : grita ? 1.5 : fim ? 0.84 : 1 + (Math.random() - 0.35) * 0.18);
        w.o.frequency.setTargetAtTime(f, q, 0.025);
        w.fs.forEach((fi, k) => fi.frequency.setTargetAtTime(vog[k] * w.esc, q, 0.02));
        if (ri || Math.random() < 0.55) { w.cg.gain.setTargetAtTime(0.1 * (ri ? 0.7 : 1), q - 0.03, 0.006); w.cg.gain.setTargetAtTime(0, q - 0.01, 0.008); }
        w.env.gain.setTargetAtTime(0.6 * alto, q, 0.012); w.env.gain.setTargetAtTime(0, q + dur, ri ? 0.02 : 0.035);
        w.prox = q + dur + (ri ? 0.07 : 0.03 + Math.random() * 0.06); w.fala--;
      }
    });
    // pagode na caixinha de som mais perto: surdo, baixo, cavaco, pandeiro e palmas
    const dist = g ? g.musica : 1e9, vol = 0.62 * Math.max(0, 1 - dist / 55) ** 1.3; v(this.cx.gain, vol, 0.6);
    if (vol < 0.002) this.prox = t; else { const s = 60 / 96 / 4, A = [[293.7, 370, 440], [246.9, 293.7, 370], [329.6, 392, 493.9], [220, 277.2, 329.6]];
      if (this.prox < t) this.prox = t + 0.05;
      while (this.prox < t + 0.25) { const i = this.passo++ % 64, q = this.prox, ac = A[Math.floor(i / 16)], j = i % 16;
        this.pandeiro(q, j % 4 === 0 ? 0.55 : j % 2 ? 0.2 : 0.34);
        if (j === 4 || j === 12) this.tambor(q, j === 12 ? 62 : 88, 0.7);
        if (j === 0 || j === 6 || j === 10) this.baixo(q, ac[0] / 2, j === 0 ? 0.5 : 0.38);
        if (j % 4 === 2 || j === 7 || j === 15) this.cavaco(q, ac);
        if (j === 4 || j === 12) this.palmas(q);
        this.prox += s; } }
    for (const [tipo, d] of g ? g.toques : []) if (d < 45) { const w = 0.5 * (1 - d / 45) ** 1.6; tipo === 'fresco' ? (this.amostra('raquete', w * 1.6, { rate: 0.9 + Math.random() * 0.2 }) || this.raquete(w)) : (this.amostra('bola', w * (tipo === 'volei' ? 2.4 : 1.8), { rate: tipo === 'volei' ? 0.8 + Math.random() * 0.1 : 1 + Math.random() * 0.15 }) || this.bola(w, tipo === 'volei' ? 1 : 0.7)); }
  }
  baixo(t0, f, vol) { const o = this.c.createOscillator(), lp = this.c.createBiquadFilter(), g = this.c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 520; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32); o.connect(lp).connect(g).connect(this.cx); o.start(t0); o.stop(t0 + 0.35); }
  palmas(t0) { for (let k = 0; k < 3; k++) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), q = t0 + k * 0.009; s.buffer = this.buf; f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2; g.gain.setValueAtTime(0.32, q); g.gain.exponentialRampToValueAtTime(0.001, q + 0.05); s.connect(f).connect(g).connect(this.cx); s.start(q, Math.random() * 3); s.stop(q + 0.06); } }
  // bola de volei/futebol: um "pof" grave; frescobol: um "toc" seco de madeira
  bola(vol, peso) { const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(210 * peso + 60, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(g).connect(this.geral); o.start(t); o.stop(t + 0.14); this.estouro(1800, vol * 0.5, 0.04); }
  raquete(vol) { const t = this.c.currentTime; this.bip(1180, vol * 0.9, 0.06, t, this.geral, 'triangle'); this.bip(2350, vol * 0.3, 0.03, t, this.geral, 'sine'); this.estouro(4500, vol * 0.35, 0.02); }
  bip(f, vol, dur, t0 = this.c.currentTime, para = this.geral, tipo = 'sine') { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur); o.connect(g).connect(para); o.start(t0); o.stop(t0 + dur + 0.02); }
  pandeiro(t0, vol) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.buf; f.type = 'bandpass'; f.frequency.value = 7500; f.Q.value = 1.5; g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09); s.connect(f).connect(g).connect(this.cx); s.start(t0, Math.random() * 3); s.stop(t0 + 0.08); }
  tambor(t0, f, vol) { const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(f * 1.6, t0); o.frequency.exponentialRampToValueAtTime(f, t0 + 0.05); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35); o.connect(g).connect(this.cx); o.start(t0); o.stop(t0 + 0.4); }
  // cavaco: corda beliscada (dente de serra que vai abafando), acorde arrastado como uma palhetada
  cavaco(t0, notas) { notas.forEach((n, i) => { const c = this.c, q = t0 + i * 0.014, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = n * 2; lp.type = 'lowpass'; lp.frequency.setValueAtTime(5200, q); lp.frequency.exponentialRampToValueAtTime(900, q + 0.2); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(0.11, q + 0.003); g.gain.exponentialRampToValueAtTime(0.001, q + 0.24); o.connect(lp).connect(g).connect(this.cx); o.start(q); o.stop(q + 0.26); }); }
  estouro(freq, vol, dur) {
    if (!this.c) return; const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = this.buf; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.25), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(this.geral); s.start(t, Math.random() * 3); s.stop(t + dur);
  }
  trovao(forte) { this.estouro(120 + forte * 260, 0.5 + forte * 0.6, 2.6 + (1 - forte) * 2); }
  // mao entrando na agua ao remar: gravacao real de respingo (estalo curto e gotas), as vezes com o 'blup' da bolha que a mao leva junto.
  // Antes era ruido filtrado, que soava como maquina de lavar.
  mao(f) {
    if (!this.c) return; const lado = Math.random() * 0.5 - 0.25;
    this.amostra('bracada', 0.16 + 0.34 * f, { rate: 0.92 + Math.random() * 0.22 + 0.06 * (1 - f), corte: 5200 + 6000 * f, pan: lado });
    if (Math.random() < 0.45) this.amostra('bolha', 0.05 + 0.08 * f, { rate: 0.85 + Math.random() * 0.4, corte: 3000, pan: lado, daqui: 0.03 + Math.random() * 0.04 });
  }
  caldo() { this.estouro(900, 0.7, 1.4); }
}
