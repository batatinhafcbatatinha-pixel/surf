// Som todo sintetizado: mar, vento, chuva, prancha e trovao.
export class Som {
  ligar() {
    if (this.c) { this.c.resume(); return; }
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), n = c.sampleRate * 4;
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.geral = c.createGain(); this.geral.gain.value = this.mudo ? 0 : 0.7; this.geral.connect(c.destination); this.buf = buf;
    const faixa = (tipo, f, q) => { const s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = 0.8 + Math.random() * 0.4; fi.type = tipo; fi.frequency.value = f; fi.Q.value = q; g.gain.value = 0; s.connect(fi).connect(g).connect(this.geral); s.start(); return { g: g.gain, f: fi.frequency }; };
    this.grave = faixa('lowpass', 210, 0.4); this.chiado = faixa('bandpass', 900, 0.4); this.vento = faixa('bandpass', 420, 1.4); this.chuva = faixa('highpass', 3200, 0.3); this.agua = faixa('bandpass', 1700, 0.7);
  }
  calar(m) { this.mudo = m; if (this.c) this.geral.gain.value = m ? 0 : 0.7; }
  quadro({ perto, H, vento, chuva, veloc, jato }) {
    if (!this.c) return; const t = this.c.currentTime, v = (p, x) => p.setTargetAtTime(x, t, 0.12);
    v(this.grave.g, 0.18 + 0.5 * perto * Math.min(1.4, H / 2)); v(this.chiado.g, 0.05 + 0.20 * perto); v(this.chiado.f, 700 + 700 * perto);
    v(this.vento.g, Math.min(0.32, vento * 0.012 + veloc * 0.008)); v(this.vento.f, 260 + vento * 30 + veloc * 22);
    v(this.chuva.g, chuva * 0.13); v(this.agua.g, veloc > 2 ? Math.min(0.2, veloc * 0.008 + jato * 0.13) : 0);
  }
  estouro(freq, vol, dur) {
    if (!this.c) return; const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = this.buf; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.25), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(this.geral); s.start(t, Math.random() * 3); s.stop(t + dur);
  }
  trovao(forte) { this.estouro(120 + forte * 260, 0.5 + forte * 0.6, 2.6 + (1 - forte) * 2); }
  mao(f) { this.estouro(1500 + 900 * f, 0.05 + 0.09 * f, 0.16 + 0.08 * f); }
  caldo() { this.estouro(900, 0.7, 1.4); }
}
