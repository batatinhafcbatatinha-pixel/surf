// Som todo sintetizado: mar, vento, chuva, prancha, trovao e a praia cheia (conversa, pagode na caixinha e os jogos).
export class Som {
  ligar() {
    if (this.c) { this.c.resume(); return; }
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), n = c.sampleRate * 4;
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.geral = c.createGain(); this.geral.gain.value = this.mudo ? 0 : 0.7; this.geral.connect(c.destination); this.buf = buf;
    const faixa = (tipo, f, q) => { const s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.4; fi.type = tipo; fi.frequency.value = f; fi.Q.value = q; g.gain.value = 0; s.connect(fi).connect(g).connect(this.geral); s.start(); return { g: g.gain, f: fi.frequency }; };
    this.faixa = faixa; this.grave = faixa('lowpass', 210, 0.4); this.chiado = faixa('bandpass', 900, 0.4); this.vento = faixa('bandpass', 420, 1.4); this.chuva = faixa('highpass', 3200, 0.3); this.agua = faixa('bandpass', 1700, 0.7);
  }
  calar(m) { this.mudo = m; if (this.c) this.geral.gain.value = m ? 0 : 0.7; }
  quadro({ perto, H, vento, chuva, veloc, jato }) {
    if (!this.c) return; const t = this.c.currentTime, v = (p, x) => p.setTargetAtTime(x, t, 0.12);
    v(this.grave.g, 0.18 + 0.5 * perto * Math.min(1.4, H / 2)); v(this.chiado.g, 0.05 + 0.20 * perto); v(this.chiado.f, 700 + 700 * perto);
    v(this.vento.g, Math.min(0.32, vento * 0.012 + veloc * 0.008)); v(this.vento.f, 260 + vento * 30 + veloc * 22);
    v(this.chuva.g, chuva * 0.13); v(this.agua.g, veloc > 2 ? Math.min(0.2, veloc * 0.008 + jato * 0.13) : 0);
  }
  // conversa: tres faixas de ruido na altura da voz, cada uma pulsando no ritmo das silabas
  gente(g) {
    if (!this.c) return; const c = this.c, t = c.currentTime, v = (p, x, k = 0.4) => p.setTargetAtTime(x, t, k);
    if (!this.voz) {
      this.voz = [[380, 2.0, 4.3], [900, 2.4, 5.6], [1900, 2.8, 3.4]].map(([f, q, sil]) => { const b = this.faixa('bandpass', f, q), o = c.createOscillator(), d = c.createGain(); o.frequency.value = sil; d.gain.value = 0; o.connect(d).connect(b.g); o.start(); return { ...b, d, f0: f, anda: Math.random() }; });
      this.cx = c.createGain(); this.cx.gain.value = 0; const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180; lp.type = 'lowpass'; lp.frequency.value = 3800; this.cx.connect(hp).connect(lp).connect(this.geral); this.prox = 0; this.passo = 0;
    }
    const roda = g ? g.roda : 0, k = Math.min(0.18, roda * 0.016);
    for (const b of this.voz) { b.anda = Math.min(1, Math.max(0, b.anda + (Math.random() - 0.5) * 0.08)); v(b.g, k * (0.45 + 0.55 * b.anda), 0.5); v(b.d.gain, k * 0.6 * (0.45 + 0.55 * b.anda), 0.5); v(b.f, b.f0 * (0.88 + 0.24 * b.anda), 0.8); }
    // pagode na caixinha de som mais perto: pandeiro, surdo, tanta e cavaco
    const dist = g ? g.musica : 1e9, vol = 0.38 * Math.max(0, 1 - dist / 45) ** 1.5; v(this.cx.gain, vol, 0.6);
    if (vol < 0.002) this.prox = t; else { const s = 60 / 96 / 4, A = [[293.7, 370, 440], [246.9, 293.7, 370], [329.6, 392, 493.9], [220, 277.2, 329.6]];
      while (this.prox < t + 0.25) { const i = this.passo++ % 64, q = this.prox; this.pandeiro(q, i % 4 === 0 ? 0.5 : i % 2 ? 0.18 : 0.3); if (i % 16 === 4 || i % 16 === 12) this.tambor(q, i % 16 === 12 ? 68 : 96, 0.9); if (i % 16 === 0) this.tambor(q, 130, 0.45); if (i % 4 === 2 || i % 8 === 7) this.cavaco(q, A[Math.floor(i / 16)]); this.prox += s; } }
    for (const [tipo, d] of g ? g.toques : []) if (d < 45) { const w = 0.35 * (1 - d / 45) ** 2; tipo === 'fresco' ? (this.estouro(3200, w, 0.035), this.bip(1150, w * 0.6, 0.05)) : this.estouro(tipo === 'volei' ? 700 : 420, w * (tipo === 'volei' ? 1.2 : 0.7), 0.09); }
  }
  bip(f, vol, dur, t0 = this.c.currentTime, para = this.geral, tipo = 'sine') { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur); o.connect(g).connect(para); o.start(t0); o.stop(t0 + dur + 0.02); }
  pandeiro(t0, vol) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.buf; f.type = 'highpass'; f.frequency.value = 5000; g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06); s.connect(f).connect(g).connect(this.cx); s.start(t0, Math.random() * 3); s.stop(t0 + 0.08); }
  tambor(t0, f, vol) { const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(f * 1.6, t0); o.frequency.exponentialRampToValueAtTime(f, t0 + 0.05); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35); o.connect(g).connect(this.cx); o.start(t0); o.stop(t0 + 0.4); }
  cavaco(t0, notas) { notas.forEach((n, i) => this.bip(n * 2, 0.16, 0.16, t0 + i * 0.012, this.cx, 'triangle')); }
  estouro(freq, vol, dur) {
    if (!this.c) return; const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = this.buf; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.25), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(this.geral); s.start(t, Math.random() * 3); s.stop(t + dur);
  }
  trovao(forte) { this.estouro(120 + forte * 260, 0.5 + forte * 0.6, 2.6 + (1 - forte) * 2); }
  mao(f) { this.estouro(1500 + 900 * f, 0.05 + 0.09 * f, 0.16 + 0.08 * f); }
  caldo() { this.estouro(900, 0.7, 1.4); }
}
