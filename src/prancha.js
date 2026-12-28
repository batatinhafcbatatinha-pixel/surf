// Fisica do surfista. Sem desenho aqui: da para testar com node.
import { LUGAR, morro, areiaEm, faixaEm } from './lugares.js';
import { chaoIlha, ILHA, temIlha } from './ilha.js';
import { FEITOS } from './praia.js';
import { G, clamp, mix, suave, curva } from './onda.js';

const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Prancha {
  constructor(mar, sorte = Math.random) { this.mar = mar; this.sorte = sorte; this.avisos = []; this.voltar(); }

  // Volta para o outside, perto do pico da proxima onda boa
  voltar() {
    this.precisaVoltar = false; 
    const m = this.mar, H = m.cenario.altura_quebra_estimada_m;
    const chega = o => (o.zq - o.z) / o.cq; // segundos ate quebrar
    const vem = m.ondas.filter(o => chega(o) > 6 && chega(o) < 26).sort((a, b) => b.H - a.H)[0];
    let zq = -600; while (zq < -15 && m.agua(zq) > H / 0.78) zq++;
    const lado = this.sorte() < 0.5 ? -1 : 1, base = vem ? vem.x0 : 0;
    this.x = base + lado * 6; this.z = (vem ? vem.zq : zq) - 5 + curva(this.x); m.foco = clamp(this.x, -70, 70);
    this.y = m.altura(this.x, this.z).y; this.vx = this.vy = this.vz = 0;
    this.rumo = Math.PI; // rumo 0 aponta para +z (praia); PI olha para o mar
    this.modo = 'remando'; this.inclina = 0; this.agacha = 0; this.equilibrio = 1; this.tempo = 0;
    this.remada = 0; this.velNado ||= 1; this.folego = 1; this.fundo = 0; this.passada = 0; this.girado = 0; this.jato = 0; this.tubo = 0; this.onda = null; this.s = m.sonda(this.x, this.z);
  }

  get naIlha() { return temIlha(this.mar.id) && Math.hypot(this.x - ILHA.x, this.z - ILHA.z) < 400; }

  // Ao lado da Ilha dos Lobos, de frente para ela. No jogo da para subir nas pedras; na vida real o desembarque e proibido
  irParaIlha() {
    this.voltar(); this.x = ILHA.x + 100; this.z = ILHA.z + 48; this.y = this.mar.altura(this.x, this.z).y; this.rumo = Math.atan2(ILHA.x - this.x, ILHA.z - this.z); this.s = this.mar.sonda(this.x, this.z);
  }

  // Na beira, de frente para quem esta na areia
  irParaAreia() {
    this.voltar(); this.x = LUGAR[this.mar.id].centro; this.z = curva(this.x) + 5; this.y = this.chao(this.x, this.z); this.rumo = Math.PI / 2; this.modo = 'andando'; this.s = this.mar.sonda(this.x, this.z);
  }

  comecar() {
    this.modo = 'surfando'; this.tempo = 0; this.equilibrio = 1; this.onda = this.s.onda; this.puloFalhou = null; this.querPulo = 0; this.perdendo = 0;
    this.volta = { pontos: 0, tempo: 0, dist: 0, max: 0, tubo: 0, manobras: [], altura: this.s.H };
    this.arco = 0; this.multi = 1; this.fechada = 0; this.avisos.push(['em pé', 0]);
  }

  ponto(nome, v) {
    if (!this.volta) return; const rep = this.volta.manobras.filter(n => n === nome).length, p = Math.round(v * this.multi * 0.6 ** rep); // a mesma manobra repetida vale menos
    this.volta.pontos += p; this.volta.manobras.push(nome); this.multi = Math.min(3, this.multi + 0.2); this.avisos.push([nome, p]);
  }

  fim(motivo) {
    const v = this.volta; this.volta = null; this.onda = null;
    if (v) { v.antes = Math.round(v.pontos); if (motivo === 'caldo') { v.pontos = Math.round(v.pontos * 0.6); v.porque = this.porque || ''; } v.motivo = motivo; this.ultima = v; } this.porque = '';
  }

  cair() { if (this.modo === 'caldo') return; this.fim('caldo'); this.modo = 'caldo'; this.tempo = 0; this.avisos.push(['caldo', 0]); }

  // Altura do chao: fundo do mar ou areia seca
  chao(x, z) { if (z < -1000 && temIlha(this.mar.id)) { const y = chaoIlha(x, z); if (y > -9) return Math.max(y, -this.mar.prof(z)); } const l = z - curva(x); return l > 0 ? l * 0.028 : -this.mar.prof(l); }

  // Ate onde da para ir: a areia antes das dunas, o mar aberto e, em Torres, o pe do Morro das Furnas
  cerca() {
    const ilha = temIlha(this.mar.id), torres = this.mar.id === 'torres'; if (ilha && this.z < -1000) for (const b of this.bichos || []) { // nao atravessa os bichos
      if (b.nada) continue; const dx = this.x - b.x, dz = this.z - b.z, D = Math.hypot(dx, dz), r = 0.95 * b.esc + 0.25; if (D < r) { this.x = b.x + dx / (D || 1) * r; this.z = b.z + dz / (D || 1) * r; }
    }
    // na areia vai ate o pe das dunas; em Torres, so entre os dois morros
    const id = this.mar.id, l = this.z - curva(this.x), mi = ilha ? -2200 : this.mar.ini + 60, x = this.x, ma = torres ? (x > 64 ? 22 : 58) : areiaEm(id, x) + faixaEm(id, x) - 6;
    if (l > ma) { this.z -= l - ma; this.vz = Math.min(0, this.vz); } else if (l < mi) { this.z += mi - l; this.vz = Math.max(0, this.vz); }
    if (l > 3) for (const f of FEITOS[id]) { // quiosques e guaritas sao solidos; embaixo da guarita da para passar perto
      const r = f.r - 0.4, dx = this.x - f.x, dz = this.z - (f.l + curva(f.x)), D = Math.hypot(dx, dz); if (D < r) { this.x = f.x + dx / (D || 1) * r; this.z += dz / (D || 1) * (r - D); }
    }
    this.x = clamp(this.x, torres ? (l > -60 ? -108 : -2950) : ilha ? -1500 : -1200, ilha && !torres ? 1900 : 1200); // na Praia Grande se nada ate a ilha e, contornando o Farol, ate a Guarita if (this.x !== x) this.vx = 0;
    if (morro(id, this.x, this.z) > 1 && this.ok) { this.x = this.ok[0]; this.z = this.ok[1]; this.vx = this.vz = 0; } else this.ok = [this.x, this.z]; // costao dos morros reais
  }

  // De pe no raso ou na areia, com a prancha debaixo do braco. ent.ir: rumo desejado no mundo
  andar(dt, ent, s) {
    const l = this.z - curva(this.x), h = Math.max(0, s.y - this.chao(this.x, this.z)), quer = ent.ir ?? null;
    // o corpo tem peso: a virada ganha velocidade aos poucos, entao um toque curto vira pouco
    const alvo = quer !== null ? clamp(angulo(quer - this.rumo) * 4, -3.2, 3.2) : -ent.vira * Math.abs(ent.vira) * 1.9;
    this.giroPe = mix(this.giroPe || 0, alvo, 1 - Math.exp(-(Math.abs(alvo) > Math.abs(this.giroPe || 0) ? 4 : 11) * dt)); this.rumo = angulo(this.rumo + this.giroPe * dt);
    const anda = quer !== null ? 1 : clamp(ent.frente, -0.55, 1) * (ent.frente < 0 ? 0.6 : 1), v = anda * (ent.corre && anda > 0 ? 5.6 : 1.7) * (1 - 0.55 * clamp(h / 0.8, 0, 1)), k = 1 - Math.exp(-6 * dt);
    const leva = clamp(h / 0.9, 0, 1) * 0.35 * s.uz; // a espuma empurra as pernas
    this.vx = mix(this.vx, Math.sin(this.rumo) * v, k); this.vz = mix(this.vz, Math.cos(this.rumo) * v + leva, k); this.vy = 0;
    const vp = Math.hypot(this.vx, this.vz - leva); this.passada += (Math.sign(anda) || 1) * vp * dt * 4.2 * mix(1, 0.62, clamp((vp - 1.7) / 3.9, 0, 1)); // correndo, a passada fica mais longa this.inclina = 0; this.fundo = 0;
    this.mover(dt, 0, 0); this.cerca(); this.y = mix(this.y, this.chao(this.x, this.z), 1 - Math.exp(-14 * dt));
    if (this.z < -1000 ? h > 1.05 : l < -16 || h > 0.55 && l < -6) { this.modo = 'remando'; this.tempo = 0; this.vx = Math.sin(this.rumo) * 1.2; this.vz = Math.cos(this.rumo) * 1.2; }
  }

  // entrada: { vira: -1..1 (direita positiva), frente: -1..1, pulo: bool, deita: bool, ir: rumo no mundo ou null }
  passo(dt, ent) {
    const m = this.mar, s = this.s = m.sonda(this.x, this.z); this.tempo += dt; this.jato = 0; if (this.revert) { this.revert *= Math.exp(-7 * dt); if (Math.abs(this.revert) < 0.01) this.revert = 0; } // depois do pouso de costas, a prancha termina o giro (revert)
    const fx = Math.sin(this.rumo), fz = Math.cos(this.rumo);
    const vh = Math.hypot(this.vx, this.vz);
    this.veloc = Math.hypot(vh, this.vy);
    if (this.modo === 'ar') return this.voo(dt, ent, s);
    if (this.modo === 'andando') return this.andar(dt, ent, s);

    // gravidade ao longo da superficie
    let ax = G * s.ny * s.nx, az = G * s.ny * s.nz;
    let rx = this.vx, rz = this.vz - s.uz;
    let ao = rx * fx + rz * fz, la = rx * fz - rz * fx;

    if (this.modo === 'caldo') {
      const k = Math.exp(-1.6 * dt), nada = this.tempo > 1 && (ent.ir ?? null) !== null ? 2.2 * dt : 0; this.vx *= k; this.vz = mix(s.b > 1 ? s.uz * 0.5 : 0, this.vz, k);
      this.vx += Math.sin(ent.ir) * nada || 0; this.vz += Math.cos(ent.ir) * nada || 0;
      this.mover(dt, ax * 0.2, az * 0.2); this.y = mix(this.y, Math.max(this.chao(this.x, this.z), m.altura(this.x, this.z).y - 0.5 * Math.max(0, 1 - this.tempo / 2.2)), 1 - Math.exp(-6 * dt)); this.cerca();
      // volta para cima da prancha ali mesmo, onde a onda largou
      if (this.tempo > 2.4) { this.modo = 'remando'; this.tempo = 0; this.precisaVoltar = true; this.fundo = 0; }
      return;
    }

    if (this.modo === 'remando') {
      // furar a onda: afunda a prancha e a agua passa por cima; o folego dura uns 3 s
      const fura = ent.pulo && this.folego > (this.fundo > 0.3 ? 0 : 0.3); this.folego = clamp(this.folego + (fura ? -0.32 : 0.28) * dt, 0, 1);
      this.fundo = mix(this.fundo, fura ? 1 : 0, 1 - Math.exp(-6 * dt)); const solto = 1 - 0.92 * this.fundo; ax *= solto; az *= solto;
      const uz = s.uz * solto; rz = this.vz - uz; ao = rx * fx + rz * fz; la = rx * fz - rz * fx;
      const rema = clamp(ent.frente, 0, 1), vn = this.velNado || 1; this.entradaFrente = rema; this.remada += dt * rema * 5 * Math.sqrt(vn);
      this.rumo = angulo(this.rumo - ent.vira * 1.9 * dt);
      // braco humano: cerca de 2 m/s no maximo; o resto quem da e a onda
      ao += (rema * 5 * vn * clamp(1 - ao / (2.3 * vn), 0, 1) - 0.12 * ao - 0.045 * ao * Math.abs(ao)) * dt; la *= Math.exp(-2.5 * dt);
      this.inclina = mix(this.inclina, ent.vira * 0.15, 1 - Math.exp(-5 * dt));
      this.vx = ao * fx + la * fz; this.vz = ao * fz - la * fx + uz;
      this.mover(dt, ax, az); this.cerca(); this.assentar(dt, true, 0.75 * this.fundo);
      // a onda pegou a prancha: levanta
      const paraPraia = fz > 0.3, miuda = s.H < 0.5, desce = s.onda && s.d > 0 && s.b > (miuda ? -10 : -9) && (miuda ? s.nz > 0.025 : s.b < 1.05 ? s.nz > 0.14 : s.nz > 0.10); // onda miuda (Garopaba, Camboriu): face quase plana, quem rema forte pega // na espuma tambem da para levantar
      if (rema > 0.2 && paraPraia && desce && this.z - curva(this.x) < (miuda ? -4 : -10.5) && this.fundo < 0.3 && this.vz > s.onda.c * (miuda ? 0.6 : s.b < 1.05 ? 0.52 : 0.42) && s.H > (miuda ? 0.24 : 0.32) && s.y > -0.06) { this.vz = Math.max(this.vz, s.onda.c * 0.98); this.comecar(); }
      // deitado e levado pela parede da onda em velocidade de surfe (entrou de lado, parou de remar): levanta ali mesmo, como um surfista faria
      const vLev = Math.hypot(this.vx, this.vz), levado = this.modo === 'remando' && s.onda && s.b > -9 && s.H > 0.32 && this.fundo < 0.3 && fz > -0.25 && vLev > Math.max(3.2, s.onda.c * 0.5) && this.z - curva(this.x) < -10.5;
      this.levado = levado ? (this.levado || 0) + dt : 0; if (this.levado > 0.45) { this.levado = 0; this.comecar(); return; }
      const zr = this.z - curva(this.x); if (zr > -9) this.precisaVoltar = true;
      if ((zr > -11 || this.z < -1000) && s.y - this.chao(this.x, this.z) < (this.z < -1000 ? 0.6 : 0.4)) { this.modo = 'andando'; this.tempo = 0; }
      return;
    }

    // surfando
    const o = this.onda, v = this.volta, c = o ? o.c : 5;
    v.tempo += dt; v.dist += vh * dt; v.max = Math.max(v.max, this.veloc);
    let vira = ent.vira;
    if (Math.abs(vira) < 0.08 && o) { // sem comando, a prancha procura a linha da onda
      const lado = Math.sign(Math.abs(fx) > 0.15 ? fx : this.x - o.x0 || 1);
      const alvoZ = clamp(c + (s.e - (this.tubo > 0 ? 0.30 : 0.5)) * 5.5, 0.5, 14), sen = clamp(alvoZ / Math.max(vh, 4), -0.25, 0.92);
      const alvo = lado * Math.acos(sen); vira = clamp(-angulo(alvo - this.rumo) * 1.5, -0.55, 0.55);
    }
    const giro = vira * clamp(0.9 + 0.27 * Math.abs(ao), 1.1, 3.1) * (ent.frente < -0.3 ? 1.25 : 1);
    this.rumo = angulo(this.rumo - giro * dt);
    const f2x = Math.sin(this.rumo), f2z = Math.cos(this.rumo);
    ao = rx * f2x + rz * f2z; la = rx * f2z - rz * f2x;
    const antes = Math.hypot(ao, la), solta = la * (1 - Math.exp(-8 * dt)); la -= solta;
    // a borda devolve quase toda a velocidade lateral para a frente
    ao = Math.sign(ao || 1) * Math.sqrt(Math.max(0, antes * antes - la * la)) - Math.abs(solta) * 0.10 * Math.sign(ao || 1);
    const arrasto = ent.frente > 0.3 ? 0.030 : ent.frente < -0.3 ? 0.11 : 0.040;
    ao -= (arrasto * ao * Math.abs(ao) + 0.12 * ao) * dt;
    if (ent.frente > 0.3 && s.e > 0.25 && s.nz > 0.1) ao += 1.3 * dt; // bombear a prancha na parede
    this.vx = ao * f2x + la * f2z; this.vz = ao * f2z - la * f2x + s.uz;
    this.inclina = mix(this.inclina, clamp(vira * (0.45 + 0.05 * Math.abs(ao)), -1, 1), 1 - Math.exp(-9 * dt));
    this.agacha = mix(this.agacha, clamp(Math.abs(vira) * 0.6 + (ent.frente > 0.3 ? 0.5 : 0) + (this.tubo > 0 ? 0.8 : 0), 0, 1), 1 - Math.exp(-8 * dt));
    this.jato = Math.abs(vira) * clamp((Math.abs(ao) - 3) / 6, 0, 1);

    const subindo = this.vy; this.mover(dt, ax, az);
    const novo = m.altura(this.x, this.z), livre = this.y + subindo * dt - 0.5 * G * dt * dt;
    // o toque fica guardado meio segundo: se a prancha subir na parede nesse tempo, salta
    if (ent.pulo && !this.pulou) this.querPulo = 0.5; this.pulou = ent.pulo;
    const guardado = this.querPulo || 0; this.querPulo = Math.max(0, guardado - dt); this.parede = s.e;
    this.podeSaltar = s.e > 0.42 && this.tempo > (this.pousou != null ? 0.8 : 0.6) && this.veloc > 4.5; // logo ao ficar em pe ainda nao tem linha: saltar ali era caldo certo
    const pulo = guardado > 0 && this.podeSaltar; if (pulo) this.querPulo = 0; else if (guardado > 0 && this.querPulo === 0) this.puloFalhou = this.tempo;
    if (pulo || (subindo > 3.2 && livre > novo.y + 0.08 && s.e > 0.92)) { // sozinho so sai no ar se a crista arremessar de verdade
      this.modo = 'ar'; this.tempo = 0; this.girado = 0; this.alto = 0; this.vy = Math.min(6, Math.max(subindo, 0) + (pulo ? 2.35 + Math.min(1.6, 0.16 * this.veloc) + clamp((s.e - 0.42) * 1.6, 0, 0.6) : 0.4)); if (o) this.vz = Math.max(this.vz, o.c * 0.95); this.y += 0.03; return; // quem vem rapido sobe mais
    }
    this.assentar(dt, false);

    // manobras: soma o arco enquanto vira para o mesmo lado
    if (Math.sign(giro) === Math.sign(this.arco) && Math.abs(vira) > 0.35 && Math.abs(ent.vira) > 0.08) this.arco += giro * dt;
    else {
      const g = Math.abs(this.arco);
      if (g > 0.95 && this.veloc > 3) this.ponto(this.arcoAlto > 0.72 ? 'batida' : g > 2 ? 'cutback' : 'rasgada', 60 * g * (0.6 + this.arcoAlto) * Math.max(0.6, s.H));
      this.arco = Math.abs(ent.vira) > 0.08 ? giro * dt : 0; this.arcoAlto = 0;
    }
    this.arcoAlto = Math.max(this.arcoAlto || 0, s.e);

    // tubo
    if (o && s.b > 0.1 && s.b < 1.25 && s.d > 0 && s.d < 2.6 * s.H && (this.teto = this.vao(s))) { this.tubo += dt; v.tubo += dt; }
    else { if (this.tubo > 0.45) this.ponto(`tubo ${this.tubo.toFixed(1)} s`, 260 * this.tubo); this.tubo = 0; this.teto = 0; }

    // espuma derruba quem fica nela; velocidade ajuda a segurar
    const naEspuma = o && s.onda === o && s.b > 1.15 && s.d > -1.2 * s.H && s.d < 1.7 * s.H;
    this.equilibrio = clamp(this.equilibrio + (naEspuma ? -(0.34 + 0.16 * s.H) * (v.tempo < 1.5 ? 0.45 : 1) : 0.35) * dt, 0, 1);
    if (this.teto > 0 && this.teto - this.y < 0.75) this.equilibrio -= (this.teto - this.y < 0.5 ? 6 : 1.3) * dt; // o labio bate na cabeca: abaixo de meio metro nao cabe ninguem
    if (this.equilibrio <= 0) { this.porque = this.teto > 0 ? 'o lábio pegou' : 'na espuma'; return this.cair(); }
    // a secao fechou: sem parede; quem decide deitar e quem joga (o piloto deita depois de 4 s)
    this.fechada = s.b > 1.15 || !s.onda ? (this.fechada || 0) + dt : 0;
    if (ent.deita && v.tempo > 0.5) { this.fim(this.fechada > 1 ? 'fechou' : 'saiu'); this.fechada = 0; this.modo = 'remando'; this.tempo = 0; this.precisaVoltar = true; return; }
    const zl = this.z - curva(this.x), viva = o && m.ondas.includes(o);
    // onda que passou, sumiu ou virou so espuma nao deita ninguem: o surfista segue em pe no embalo ate a prancha parar, cair ou chegar na areia
    const semOnda = !viva || zl < o.z - 2.6 * m.local(o, this.x).H - 1.5 || zl > o.z + 24;
    if (this.fechada < 1 && !semOnda) v.pontos += dt * (6 + this.veloc); // na espuma da para seguir ate a areia, mas nao soma
    const sobra = m.agua(zl) + Math.max(s.y, 0); // a quilha bate na areia: so ai acaba na beira
    if (zl > -1.5 || sobra < 0.3) { this.fim('praia'); this.precisaVoltar = true; this.modo = 'andando'; this.tempo = 0; }
    else { const parado = vh < (semOnda ? 1.1 : 0.7) && v.tempo > 1.5; this.perdendo = parado ? (this.perdendo || 0) + dt : 0; // so a prancha parada de verdade afunda e o surfista deita
      if (this.perdendo > (semOnda ? 0.8 : 2.5)) { this.perdendo = 0; this.fim(this.fechada > 1 ? 'fechou' : 'saiu'); this.fechada = 0; this.modo = 'remando'; this.tempo = 0; } }
  }

  voo(dt, ent, s) {
    this.rumo = angulo(this.rumo - ent.vira * 4.4 * dt); this.girado += ent.vira * 4.4 * dt; this.vy -= G * dt;
    if (Math.abs(ent.vira) < 0.1) { // sem comando, o surfista acerta a prancha para pousar: de frente, ou de costas se ja girou bastante
      const h = Math.atan2(this.vx, this.vz), a = angulo(h - this.rumo), b = angulo(h + Math.PI - this.rumo), d = Math.abs(this.girado) > 1.2 && Math.abs(b) < Math.abs(a) ? b : a;
      this.rumo = angulo(this.rumo + clamp(d, -1.6 * dt, 1.6 * dt)); }
    this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt; this.inclina *= Math.exp(-3 * dt); this.agacha = mix(this.agacha, 0.8, 1 - Math.exp(-6 * dt));
    const chao = this.mar.altura(this.x, this.z).y; this.alto = Math.max(this.alto || 0, this.y - chao); if (this.y > chao) return;
    this.y = chao; const queda = -this.vy, ar = this.tempo; this.modo = 'surfando'; this.tempo = 0; this.pousou = 0; this.puloFalhou = null;
    const erro = Math.abs(angulo(Math.atan2(this.vx, this.vz) - this.rumo));
    this.s = s; this.vy = 0; this.jato = 1;
    if (erro > 1.4 && erro < 2.4 || queda > 9) { this.porque = queda > 9 ? 'caiu de muito alto' : 'pousou torto'; return this.cair(); }
    if (erro >= 2.4) { this.rumo = angulo(this.rumo + Math.PI); this.revert = this.girado >= 0 ? -Math.PI : Math.PI; } // aterrissou de costas: a prancha gira de volta na agua, sem estalo
    this.equilibrio = Math.max(0.25, this.equilibrio - queda * 0.05);
    if (ar > 0.35 && this.alto > 0.45) { const g = Math.round(Math.abs(this.girado) / Math.PI) * 180; this.ponto(g ? `aéreo ${g}` : 'aéreo', (110 * ar + g * 0.9) * Math.min(1.6, 0.4 + this.alto)); } // rente a agua nao conta como aereo
  }

  // teto mais baixo em volta do corpo; 0 fora do tubo
  vao(s) {
    const m = this.mar, t = m.teto(this.x, this.z, s.q, s.y, s.H); if (!t) return 0; let r = t;
    for (const dz of [-0.3, 0.3]) { const a = m.altura(this.x, this.z + dz), u = m.teto(this.x, this.z + dz, a.q, a.y, s.H); if (u) r = Math.min(r, u); }
    return r;
  }

  mover(dt, ax, az) { this.vx += ax * dt; this.vz += az * dt; this.x += this.vx * dt; this.z += this.vz * dt; }

  assentar(dt, macio, abaixo = 0) {
    const y = Math.max(this.mar.altura(this.x, this.z).y - abaixo, this.chao(this.x, this.z)), vy = clamp((y - this.y) / dt, -9, 9);
    this.vy = mix(this.vy, vy, 1 - Math.exp(-(macio ? 10 : 25) * dt)); this.y = macio ? mix(this.y, y, 1 - Math.exp(-18 * dt)) : y;
  }
}

// Piloto simples: usado nos testes e na tela de abertura
export function piloto(p, t) {
  const e = { vira: 0, frente: 0, pulo: false }, m = p.mar, zl = p.z - curva(p.x);
  if (p.modo === 'remando') {
    const o = m.ondas.filter(o => o.z < zl + 1 && Math.abs(zl - o.zq) < 11).sort((a, b) => b.z - a.z)[0]; 
    if (!o) { p.espera = (p.espera || 0) + 1; if (p.espera > 900) { p.espera = 0; p.precisaVoltar = true; } return e; } p.espera = 0; // 15 s sem onda por perto: muda de lugar
    const falta = (zl - o.z) / o.c;
    if (falta < 5.5) { const d = angulo(0.0 - p.rumo); e.vira = clamp(-d * 2, -1, 1); if (falta < 3.2 && Math.abs(d) < 0.5) e.frente = 1; }
  } else if (p.modo === 'surfando') {
    const lado = Math.sign(p.onda ? p.x - p.onda.x0 || 1 : 1);
    if (p.volta.tempo < 1.6) e.vira = clamp(-angulo(lado * 1.05 - p.rumo) * 2, -1, 1);
    e.frente = p.s.b > 0.4 ? 1 : 0; e.deita = p.fechada > 4;
  }
  return e;
}
