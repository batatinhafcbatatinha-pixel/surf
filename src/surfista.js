// Pose do surfista: para onde vao tronco, cabeca, maos e pes. O corpo em malha (gente.js) alcanca esses alvos.
import { V, M } from './gl.js';
import { mix, clamp, suave } from './onda.js';
import { C3 } from './coisas3d.js';

export const OSSOS = 18; // 17 do corpo + a prancha, que so entra na sombra
export function malhaPrancha() { // z para o bico; 1,85 m
  if (C3.prancha_short) return C3.prancha_short; // a do Blender, com o mesmo tamanho e a mesma altura do deck
  const v = [], n = 22, L = 1.85, sec = i => { const t = i / n, z = (t - 0.5) * L, w = 0.245 * Math.pow(Math.sin(Math.PI * clamp(0.13 + t * 0.87, 0, 1)), 0.62) * (t > 0.97 ? 0.35 : 1), rock = 0.13 * Math.pow(Math.max(0, t - 0.5) * 2, 2.4) + 0.045 * Math.pow(Math.max(0, 0.5 - t) * 2, 2); return { z, w, y: rock, e: 0.030 * Math.sin(Math.PI * clamp(t, 0.06, 0.95)) }; };
  const cor = t => t < 0.24 ? [0.50, 0.045, 0.03] : [0.80, 0.77, 0.68];
  const q = (a, b, c, d, C) => { const m = V.uni(V.cru(V.men(b, a), V.men(c, a))); for (const p of [a, b, c, a, c, d]) v.push(...p, ...m, ...C, 0); };
  for (let i = 0; i < n; i++) { const a = sec(i), b = sec(i + 1), C = cor(i / n); for (const s of [-1, 1]) { const f = (o, x, y) => [s * x * o.w, o.y + y * o.e, o.z], F = [[0, 1], [0.7, 0.8], [1, 0.1], [0.75, -0.75], [0, -1]]; for (let k = 0; k < 4; k++) { const A = f(a, ...F[k]), B = f(b, ...F[k]), D = f(b, ...F[k + 1]), E = f(a, ...F[k + 1]); s > 0 ? q(A, B, D, E, C) : q(A, E, D, B, C); } } }
  for (const x of [-0.12, 0, 0.12]) { const z = x ? -0.60 : -0.74; for (const s of [1, -1]) { const p = [[x, 0, z - 0.06], [x, 0, z + 0.06], [x, -0.13, z - 0.07]]; const m = [s, 0, 0]; for (const o of p) v.push(...o, ...m, 0.03, 0.03, 0.03, 0); } }
  return new Float32Array(v);
}


// Cordinha: pontos soltos presos um ao outro. Pesa no ar, boia e arrasta na agua, e nao atravessa a prancha.
const NC = 20, LADOS = 5, CORDA = [0.05, 0.34, 0.42], TIRA = [0.018, 0.018, 0.022], PUNHO = 12;
export const VERT_CORDA = ((NC - 1) * LADOS + PUNHO * 3) * 6;
export class Cordinha {
  constructor() { this.p = null; this.v = new Float32Array(VERT_CORDA * 10); }
  // rabeta e tornozelo: pontos no mundo; prancha: matriz; piso(x, z): [agua, chao]
  passo(dt, rabeta, tornozelo, prancha, piso) {
    const D = Math.hypot(...V.men(rabeta, tornozelo)); let p = this.p;
    if (!p || Math.hypot(...V.men(rabeta, p[0])) > 4) { p = this.p = Array.from({ length: NC }, (_, i) => V.mix(rabeta, tornozelo, i / (NC - 1))); this.a = p.map(q => [...q]); }
    const L = Math.max(1.75, D * 1.01) / (NC - 1), X = prancha.slice(0, 3), Y = prancha.slice(4, 7), Z = prancha.slice(8, 11), O = prancha.slice(12, 15), pisos = p.map(q => piso(q[0], q[2])), n = clamp(Math.ceil(dt * 60), 1, 4), h = Math.min(dt, 0.066) / n;
    for (let k = 0; k < n && dt > 0; k++) {
      p.forEach((q, i) => { const molha = q[1] < pisos[i][0], c = Math.exp(-(molha ? 5 : 0.9) * h), a = this.a[i], v = [0, 1, 2].map(j => clamp(q[j] - a[j], -0.5, 0.5) * c); this.a[i] = [...q]; q[0] += v[0]; q[1] += v[1] + (molha ? 1.5 : -9.8) * h * h; q[2] += v[2]; });
      for (let r = 0; r < 12; r++) {
        p[0] = [...rabeta]; p[NC - 1] = [...tornozelo];
        for (let i = 0; i + 1 < NC; i++) { const d = V.men(p[i + 1], p[i]), l = Math.hypot(...d) || 1e-4, f = Math.max(0, l - L) / l * 0.5; for (let j = 0; j < 3; j++) { p[i][j] += d[j] * f; p[i + 1][j] -= d[j] * f; } }
      }
      for (const v of [p.map(q => [...q])]) for (let i = 1; i < NC - 1; i++) for (let j = 0; j < 3; j++) p[i][j] += ((v[i - 1][j] + v[i + 1][j]) / 2 - v[i][j]) * 0.35; // e de borracha: nao faz quina
      for (let i = 1; i < NC - 1; i++) { const q = p[i], o = V.men(q, O), u = V.esc(o, Y), z = V.esc(o, Z); if (Math.abs(V.esc(o, X)) < 0.23 && Math.abs(z) < 0.9 && Math.abs(u) < 0.055) { const e = (u < -0.02 ? -0.055 : 0.055) - u; for (let j = 0; j < 3; j++) q[j] += Y[j] * e; } q[1] = Math.max(q[1], pisos[i][1] + 0.012); }
    }
    p[0] = [...rabeta]; p[NC - 1] = [...tornozelo];
  }
  // eixo e centro da tira no tornozelo; grossa: raio que ainda aparece de longe
  malha(centro, eixo, grossa) {
    const { v, p } = this; let o = 0; const poe = (q, n, c) => { v[o++] = q[0]; v[o++] = q[1]; v[o++] = q[2]; v[o++] = n[0]; v[o++] = n[1]; v[o++] = n[2]; v[o++] = c[0]; v[o++] = c[1]; v[o++] = c[2]; v[o++] = 0; };
    const quad = (a, b, c, d, C) => { for (const [q, n] of [a, b, c, a, c, d]) poe(q, n, C); };
    let lado = [0, 1, 0]; const an = p.map((q, i) => { const t = V.uni(V.men(p[Math.min(NC - 1, i + 1)], p[Math.max(0, i - 1)])); let x = V.men(lado, V.vez(t, V.esc(lado, t))); if (Math.hypot(...x) < 0.1) x = V.cru(t, [1, 0.2, 0]); x = lado = V.uni(x); const y = V.cru(t, x); return Array.from({ length: LADOS }, (_, k) => { const g = k / LADOS * 6.2832, n = V.mais(V.vez(x, Math.cos(g)), V.vez(y, Math.sin(g))); return [V.mais(q, V.vez(n, grossa)), n]; }); });
    for (let i = 0; i + 1 < NC; i++) for (let k = 0; k < LADOS; k++) { const m = (k + 1) % LADOS; quad(an[i][k], an[i][m], an[i + 1][m], an[i + 1][k], CORDA); }
    const x = V.uni(V.cru(eixo, Math.abs(eixo[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), y = V.cru(eixo, x), aro = (k, r, h) => { const g = k / PUNHO * 6.2832, n = V.mais(V.vez(x, Math.cos(g)), V.vez(y, Math.sin(g))); return [V.mais(V.mais(centro, V.vez(n, r)), V.vez(eixo, h)), n]; };
    for (let k = 0; k < PUNHO; k++) for (const [r0, h0, r1, h1] of [[0.040, -0.026, 0.053, -0.022], [0.053, -0.022, 0.053, 0.022], [0.053, 0.022, 0.040, 0.026]]) quad(aro(k, r0, h0), aro(k + 1, r0, h0), aro(k + 1, r1, h1), aro(k, r1, h1), TIRA);
    return v;
  }
}

function dobra(a, b, l1, l2, para) { // junta do meio entre a e b
  const d = V.men(b, a), D = clamp(Math.hypot(...d), 0.05, (l1 + l2) * 0.995), u = V.uni(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = V.uni(V.men(para, V.vez(u, V.esc(para, u)))); return V.mais(V.mais(a, V.vez(u, x)), V.vez(p, h));
}
const pondera = (a, b, w) => V.mix(a, b, clamp(w, 0, 1));

// Mola amortecida por parte do corpo: o tronco chega antes da mao, e tudo passa um pouco do ponto.
function mola(mem, nome, alvo, w, dt) {
  const m = mem[nome] ||= { x: [...alvo], v: [0, 0, 0] }; let resta = Math.min(dt, 0.1);
  while (resta > 1e-5) { const h = Math.min(resta, 0.012); for (let i = 0; i < 3; i++) { m.v[i] += ((alvo[i] - m.x[i]) * w * w - 2 * 0.62 * w * m.v[i]) * h; m.x[i] += m.v[i] * h; } resta -= h; }
  return m.x;
}

export function pose(s, t, mem, mar, dt) {
  const k1 = r => 1 - Math.exp(-r * dt), ar = s.modo === 'ar', caldo = s.modo === 'caldo', anda = s.modo === 'andando';
  // a prancha apoia em cinco pontos, nao em um: bico, rabeta, bordas e meio
  const rv = s.rumo + (s.revert || 0), F0 = [Math.sin(rv), 0, Math.cos(rv)], R0 = [-F0[2], 0, F0[0]], alt = (f, r) => mar.altura(s.x + F0[0] * f + R0[0] * r, s.z + F0[2] * f + R0[2] * r).y;
  let y = s.y, cima = s.s ? [s.s.nx, s.s.ny, s.s.nz] : [0, 1, 0];
  if (anda) cima = [0, 1, 0]; else if (!ar && !caldo && dt > 0) {
    const b = clamp(alt(0.75, 0), s.y - 0.7, s.y + 0.7), a = clamp(alt(-0.7, 0), s.y - 0.7, s.y + 0.7), e = clamp(alt(0, -0.24), s.y - 0.3, s.y + 0.3), d = clamp(alt(0, 0.24), s.y - 0.3, s.y + 0.3);
    y = Math.max(s.y, (a + b) / 2 - 0.02, (e + d) / 2) + 0.015;
    cima = V.uni(V.cru(V.uni([F0[0] * 1.45, b - a, F0[2] * 1.45]), V.uni([R0[0] * 0.48, d - e, R0[2] * 0.48]))); if (cima[1] < 0) cima = V.vez(cima, -1);
  } else if (ar) cima = V.uni([s.vx * -0.03, 1, s.vz * -0.03]);
  mem.n = V.uni(V.mix(mem.n || cima, cima, k1(ar ? 4 : 16))); mem.dy = mix(mem.dy ?? 0, y - s.y, k1(18));
  let F = V.uni(V.men(F0, V.vez(mem.n, V.esc(F0, mem.n)))); if (ar) { mem.bico = mix(mem.bico || 0, clamp(s.vy * 0.13, -0.5, 0.6), k1(8)); F = V.uni(V.mais(F, [0, mem.bico, 0])); }
  let R = V.uni(V.cru(F, mem.n)); mem.lean = mix(mem.lean || 0, s.inclina, k1(11));
  const lean = mem.lean * 0.62, c = Math.cos(lean), k = Math.sin(lean); let U = V.cru(R, F); const R2 = V.men(V.vez(R, c), V.vez(U, k)); U = V.uni(V.mais(V.vez(U, c), V.vez(R, k))); R = R2;
  const O = [s.x, s.y + mem.dy + 0.02 + Math.abs(k) * 0.10, s.z]; // de lado, a borda e que apoia
  let P = ([r, u, f]) => [O[0] + R[0] * r + U[0] * u + F[0] * f, O[1] + R[1] * r + U[1] * u + F[1] * f, O[2] + R[2] * r + U[2] * u + F[2] * f], D = ([r, u, f]) => V.men(P([r, u, f]), O);
  let prancha = M.base(V.vez(R, -1), U, F, O);
  const reto = mix(0.42, 0.85, mem.tub || 0), Uc = V.uni(V.mix(U, [0, 1, 0], ar ? 0 : reto)), Rc = V.uni(V.cru(F, Uc)), Fc = V.cru(Uc, Rc);
  let Pc = ([r, u, f]) => [0, 1, 2].map(i => O[i] + Rc[i] * r + Uc[i] * u + Fc[i] * f);
  let hip, pei, cab, latH, latP, olha, maoF, maoT, peF, peT, joelho = [1, 0.25, 0], cotF = [-1, 0.12, -0.25], cotT = [-1, 0.12, 0.25]; // cotovelo para tras do peito, na altura da mao

  if (anda) { // de pe no raso, prancha debaixo do braco direito
    const vh = Math.hypot(s.vx, s.vz), f = s.passada, n = mem.passo = mix(mem.passo || 0, clamp(vh / 2, 0, 1), k1(6)), co = mem.corre = mix(mem.corre || 0, clamp((vh - 2) / 1.3, 0, 1), k1(5)), sn = Math.sin(f), cs = Math.cos(f); // co: correndo
    const Xp = V.uni(V.mais(V.vez(U, 0.99), V.vez(R, -0.15))); prancha = M.base(Xp, V.cru(F, Xp), F, P([0.265, 1.02, 0.10])); // de lado, encostada no corpo: o braco passa por fora
    hip = [0, 0.935 - 0.035 * n * (1 + Math.cos(2 * f)) / 2 * 0.4 - 0.03 * n * Math.abs(sn) - 0.05 * co + 0.05 * co * Math.abs(Math.cos(f)), 0.03 * co]; pei = [0, 1.37 - 0.04 * co, 0.01 + 0.04 * n + 0.17 * co]; cab = [0, 1.65 - 0.06 * co, 0.04 + 0.05 * n + 0.24 * co]; // correndo: tronco para a frente e o corpo sobe no meio da passada (os dois pes no ar)
    latH = [1, 0, 0.12 * n * sn]; latP = [1, 0, -0.10 * n * sn]; olha = [0, -0.06, 1]; joelho = [0, 0.1, 1];
    const pa = 0.30 + 0.16 * co, er = 0.13 + 0.17 * co; peF = [0.10, 0.075 + er * n * Math.max(0, cs) + 0.05 * co * Math.abs(cs), pa * n * sn]; peT = [-0.10, 0.075 + er * n * Math.max(0, -cs) + 0.05 * co * Math.abs(cs), -pa * n * sn];
    for (const pe of [peF, peT]) if (s.chao) { const q = P(pe); pe[1] += clamp(s.chao(q[0], q[2]) - s.y, -0.16, 0.30); } // o pe acha a pedra ou a areia
    maoF = [0.375, 0.805, 0.08]; maoT = [-0.27, 0.80 + 0.22 * co * (0.6 + 0.4 * sn), 0.05 + (0.26 + 0.18 * co) * n * sn]; cotF = [1, 0.1, -0.35]; cotT = [-0.2, -0.3 * co, -1]; Pc = P; mem.quadril = mem.peito = mem.cabeca = mem.maoF = mem.maoT = null;
  } else if (s.modo === 'remando' || caldo) {
    if (caldo) {
      const tc = mem.caldoT = (mem.caldoT || 0) + dt, g = tc * 4.6, cs = Math.cos(g), sn = Math.sin(g), ox = s.x + 0.4 * Math.sin(tc * 3), oy = s.y + 0.25, oz = s.z; // o giro comeca na queda, nao num angulo qualquer
      P = ([r, u, f]) => { const a = u * cs - f * sn, b = u * sn + f * cs; return [ox + r + 0.25 * a, oy + a * 0.9, oz + b]; }; D = q => V.men(P(q), P([0, 0, 0]));
      prancha = M.base([Math.cos(g * 0.6), 0, Math.sin(g * 0.6)], V.uni([0.4 * sn, 1, 0]), [-Math.sin(g * 0.6), 0.2 * sn, Math.cos(g * 0.6)], [s.x + 1.6, s.y + 0.3 + 0.25 * sn, s.z - 0.9]);
    }
    const senta = !caldo && (s.entradaFrente || 0) < 0.05 && Math.hypot(s.vx, s.vz) < 2.2 ? 1 : 0; const q = mem.senta = mix(mem.senta || 0, senta, k1(3.5)), b = Math.sin(s.remada * 1.25);
    hip = [0, mix(0.21, 0.17, q), mix(-0.24, -0.20, q)]; const bal = q * (0.025 * Math.sin(t * 0.8) + 0.012 * Math.sin(t * 2.1)); pei = [b * 0.02 * (1 - q) + bal, mix(0.32, 0.60, q), mix(0.24, -0.10, q)]; cab = [b * 0.03 * (1 - q) + bal * 1.3, mix(0.46, 0.86, q), mix(0.45, -0.04, q)]; // sentado, a coluna relaxa um pouco curva e balanca com o mar
    latH = [1, b * 0.10 * (1 - q), 0]; latP = [1, b * 0.16 * (1 - q), 0.10 * q * Math.sin(t * 0.5)]; olha = [0.25 * q * Math.sin(t * 0.31), 0.05, 1]; // remando, o tronco rola com cada braçada; sentado, olha o mar em volta
    const braco = d => { const f = s.remada * 1.25 + (d > 0 ? Math.PI : 0), rema = [d * (0.34 + 0.10 * Math.max(0, Math.sin(f))), 0.11 + 0.22 * Math.max(-0.75, Math.sin(f)), 0.22 + 0.48 * Math.cos(f)]; return caldo ? [d * (0.22 + 0.06 * Math.sin(t * 5 + d)), 0.50 + 0.08 * Math.sin(t * 6 + d * 2), 0.30] : V.mix(rema, d > 0 ? [0.25 + 0.02 * Math.sin(t * 0.7), 0.27, 0.15 + 0.03 * Math.sin(t * 0.43)] : [-0.47 - 0.04 * Math.sin(t * 0.9 + 1), -0.03 + 0.04 * Math.sin(t * 1.3), 0.02 + 0.06 * Math.sin(t * 0.6)], q); }; // sentado: uma mao apoiada na coxa, a outra solta na agua, sempre corrigindo o equilibrio // remando, a mao volta por fora e baixa, sem passar atras da cabeca; sentado, as maos seguram a borda
    maoF = braco(1); maoT = braco(-1); cotF = [1, 0.6, -0.2]; cotT = [-1, 0.6, -0.2];
    const qq = clamp(q, 0, 1), meio = Math.sin(Math.PI * qq), fora = 0.30 * meio, lado = Math.min(1, qq * 2.2), baixa = qq * qq * qq, passo = (A, B) => [mix(A[0], B[0], lado), mix(A[1], B[1], baixa), mix(A[2], B[2], qq * qq)]; /* a perna passa primeiro por cima da borda e so no fim desce para a agua */ peF = V.mais(passo([0.07, 0.13 + 0.03 * Math.max(0, Math.sin(s.remada * 1.25)), -1.23], [0.33, -0.33, 0.22]), [fora, 0, 0]); peT = V.mais(passo([-0.07, 0.14 + 0.03 * Math.max(0, -Math.sin(s.remada * 1.25)), -1.24], [-0.33, -0.35, 0.24]), [-fora, 0, 0]); joelho = V.uni(V.mix([0, -0.25, 1], [0, -0.15, 1], q)); // de deitado para sentado os pes saem pela lateral, por baixo, para a agua (por dentro da prancha eles eram empurrados para cima e dobravam a perna); o joelho aponta sempre para a frente do corpo (+z local): deitado isso e a prancha, sentado e o bico // deitado: perna quase reta, pes juntos passando da rabeta, joelho virado para baixo como de quem esta de brucos // deitado: pernas esticadas sobre a prancha; sentado: uma perna de cada lado, penduradas na agua, joelhos para a frente
    if (caldo) { peF = [0.16, 0.2, -0.75]; peT = [-0.16, -0.2, -0.8]; joelho = [0, 0.4, -1]; cotF = [1, -0.5, 0.9]; cotT = [-1, -0.5, 0.9]; } /* mesmo referencial do joelho: -z e a frente do corpo aqui */ // maos na cabeca, cotovelos para fora e para a frente
    Pc = P; mem.quadril = mem.peito = mem.cabeca = mem.maoF = mem.maoT = null;
  } else {
    const inc = mem.lean, a = mem.ag = mix(mem.ag ?? 0.4, s.agacha, k1(7)), dedo = suave(0.12, 0.8, inc), calc = suave(0.12, 0.8, -inc), topo = suave(0.62, 0.9, s.s.e || 0) * Math.max(dedo, calc) * (ar ? 0 : 1);
    const tub = mem.tub = mix(mem.tub || 0, s.tubo > 0.12 ? 1 : 0, k1(5)), voa = mem.voa = mix(mem.voa || 0, ar ? 1 : 0, k1(9)), parede = Math.sign(-R0[2]) || 1, bomba = suave(0.25, 0.5, a) * (1 - Math.max(dedo, calc)) * (1 - tub) * Math.sin(t * 5.2) * 0.07;
    const sobe = mem.levanta = mix(mem.levanta ?? 0, 1, k1(5)); // do deitado para em pe
    hip = [-0.17 - 0.10 * a - 0.10 * calc + 0.06 * dedo, 0.64 - 0.21 * a - 0.10 * dedo - 0.08 * calc + 0.15 * topo + bomba, -0.09 - 0.05 * a + 0.015 * Math.sin(t * 0.9)]; // o peso fica no pe de tras hip = pondera(hip, [-0.20, 0.36, -0.10], tub); hip = pondera(hip, [-0.16, 0.40, -0.05], voa); hip = pondera([0, 0.26, -0.2], hip, sobe);
    let dp = [0.17 + 0.17 * a + 0.10 * dedo, 0.40 - 0.09 * a - 0.03 * dedo, 0.08 + 0.05 * a]; dp = pondera(dp, [0.25, 0.26, 0.20], tub); dp = pondera(dp, [0.24, 0.31, 0.04], voa); pei = V.mais(hip, dp);
    cab = V.mais(pei, pondera([0.05 + 0.05 * a, 0.235, 0.055], [0.10, 0.19, 0.10], tub));
    const tor = 0.72 + 0.45 * dedo - 0.40 * calc + 0.5 * topo * Math.sign(inc); latP = [Math.sin(tor), 0.10 * dedo - 0.12 * calc, Math.cos(tor)]; latH = [Math.sin(tor * 0.75), 0, Math.cos(tor * 0.75)]; /* o quadril abre para o bico junto com o peito */ olha = V.uni([0.62 + 0.7 * dedo - 0.6 * calc, -0.16, 1]); // peito aberto para o bico e o rosto por cima do ombro da frente, como nas bases de competicao
    maoF = V.mais(pei, [0.30 + 0.03 * Math.sin(t * 1.1), -0.16 - 0.05 * a, 0.50]); maoT = V.mais(pei, [-0.02, -0.38 - 0.04 * a, -0.40]); // braco da frente aponta o caminho, o de tras fica baixo e solto: nao sao espelho um do outro cotF = [-0.7, -0.55, -0.2]; cotT = [-0.7, -0.55, 0.2]; joelho = [0.55, 0.25 + 0.55 * a, 0.25]; // agachado, o joelho aponta mais para cima e nao encosta na prancha // bracos abertos e baixos, cotovelo para baixo: mao alta subia o ombro ate a orelha
    maoF = pondera(maoF, V.mais(pei, [0.42, -0.30, 0.22]), dedo * 0.8); maoT = pondera(maoT, V.mais(pei, [-0.20, 0.04, -0.58]), dedo); // na borda da frente a mao procura a agua
    maoF = pondera(maoF, V.mais(pei, [0.20, -0.02, 0.60]), calc); maoT = pondera(maoT, V.mais(pei, [-0.42, -0.26, -0.30]), calc);
    maoF = pondera(maoF, V.mais(pei, [0.16, -0.10, 0.62]), tub); maoT = pondera(maoT, V.mais(pei, [parede * 0.50, 0.02, -0.26]), tub); // no tubo, a mao de tras risca a parede
    maoF = pondera(maoF, V.mais(pei, [0.14, 0.10, 0.60]), voa); maoT = pondera(maoT, [0.25, 0.07, -0.02], voa); // aereo segurando a borda
    if (s.teto > 0) { const vao = Math.max(0.5, s.teto - s.y - 0.12), f = mem.aperta = mix(mem.aperta ?? 1, clamp(vao / (cab[1] + 0.16), 0.55, 1), k1(9)); for (const q of [hip, pei, cab, maoF, maoT]) q[1] *= f; } else mem.aperta = 1;
    // o corpo sente a aceleracao: freia, o tronco vai para a frente
    const vel = [s.vx, 0, s.vz], ac = mem.vel && dt > 0 ? V.vez(V.men(vel, mem.vel), 1 / Math.max(dt, 0.008)) : [0, 0, 0]; mem.vel = vel; mem.ac = V.mix(mem.ac || ac, ac, k1(6));
    const em = clamp(V.esc(mem.ac, F0) * 0.010, -0.09, 0.09), la = clamp(V.esc(mem.ac, R0) * 0.006, -0.07, 0.07); pei = V.mais(pei, [-la, 0, -em]); cab = V.mais(cab, [-la * 1.3, 0, -em * 1.4]);
    hip = mola(mem, 'quadril', hip, 15, dt); pei = mola(mem, 'peito', pei, 12, dt); cab = mola(mem, 'cabeca', cab, 11, dt); maoF = mola(mem, 'maoF', maoF, 8, dt); maoT = mola(mem, 'maoT', maoT, 7.5, dt);
    peF = [0.0, 0.07, 0.36]; peT = [-0.02, 0.07, -0.50]; joelho = [1, 0.2, 0];
  }
  if (s.modo === 'remando' || caldo || anda) mem.levanta = 0; if (!caldo) mem.caldoT = 0;

  // dentro do tubo, nenhuma parte do corpo atravessa a agua de cima
  const cabe = (q, raio, chave) => { let y = q[1]; if (s.teto > 0 && s.modo === 'surfando') { const c = mar.altura(q[0], q[2]), t = mar.teto(q[0], q[2], c.q, c.y, s.s.H) || s.teto; y = Math.max(Math.min(q[1], t - raio), c.y + raio + 0.08); }
    const alvo = y - q[1], o = mem['cabe' + chave] = mix(mem['cabe' + chave] ?? alvo, alvo, k1(alvo < (mem['cabe' + chave] ?? 0) ? 22 : 9)); return [q[0], q[1] + o, q[2]]; }; // suave: o lábio nao faz a cabeca pular num quadro
  // a prancha e solida: nenhuma junta do corpo entra no volume dela (medido na forma real da prancha)
  const pr = q => { const o = V.men(q, O); return [V.esc(o, R), V.esc(o, U), V.esc(o, F)]; };
  const dentro = (q, raio) => { if (anda || caldo) return null; /* no caldo a prancha voa longe: o volume dela aqui era invisivel e empurrava bracos e pernas a esmo */ const [r, u, f] = pr(q), t = f / 1.85 + 0.5; if (t < 0 || t > 1) return null; const w = 0.245 * Math.pow(Math.sin(Math.PI * clamp(0.13 + t * 0.87, 0, 1)), 0.62) * (t > 0.97 ? 0.35 : 1), ro = 0.13 * Math.pow(Math.max(0, t - 0.5) * 2, 2.4) + 0.045 * Math.pow(Math.max(0, 0.5 - t) * 2, 2), e = 0.030 * Math.sin(Math.PI * clamp(t, 0.06, 0.95)), rr = Math.min(1, Math.abs(r) / Math.max(w, 1e-3)), top = ro + e * (1 - 0.9 * rr * rr) + raio, bot = ro - e * (1 - 0.5 * rr * rr) - raio;
    if (Math.abs(r) > w + raio || u > top || u < bot) return null; const sobe = top - u, lado = w + raio - Math.abs(r); return sobe <= lado ? V.vez(U, sobe) : V.vez(R, Math.sign(r || 1) * lado); };
  const solta = (q, raio) => { const m = dentro(q, raio); return m ? V.mais(q, m) : q; };
  const passa = (a, b, raio) => { for (const u of [0.2, 0.4, 0.6, 0.8, 1]) { const m = dentro(V.mix(a, b, u), raio); if (m) return m; } return null; };
  const membro = (a, t, l1, l2, polo, ra, rb) => { let pl = polo, j = dobra(a, t, l1, l2, pl); for (let k = 0; k < 6; k++) { const m = passa(a, j, ra) || passa(j, t, rb); if (!m) break; pl = V.uni(V.mais(pl, V.vez(V.uni(m), 0.8))); j = dobra(a, t, l1, l2, pl); } return [j, pl, polo]; }; // devolve tambem a guia original: a colisao afasta a junta, mas quem gira o membro e o quadril/ombro // junta do meio bate na prancha: o joelho ou cotovelo gira para fora
  const h = solta(solta(cabe(Pc(hip), 0.16, 'h'), 0.11), 0.11), p = solta(solta(cabe(Pc(pei), 0.20, 'p'), 0.17), 0.17), LH = V.uni(D(latH)), LP = V.uni(D(latP)), q = solta(solta(cabe(Pc(cab), 0.19, 'c'), 0.13), 0.13), eixo = V.uni(V.men(p, h)), ol = caldo ? V.uni(V.mais(V.cru(eixo, LP), V.vez(eixo, -0.25))) : V.uni(D(olha)), pesc = V.mais(p, V.vez(eixo, 0.11)); // no caldo o rosto segue o peito (queixo encolhido), girando junto
  const A = [], Bb = [], oss = (a, b, ra, rb) => { A.push(...a, ra); Bb.push(...b, rb); };
  oss(V.mais(h, V.vez(LH, 0.075)), V.mais(h, V.vez(LH, -0.075)), 0.098, 0.098); oss(h, p, 0.100, 0.112); oss(V.mais(V.mais(p, V.vez(LP, 0.115)), V.vez(eixo, 0.05)), V.mais(V.mais(p, V.vez(LP, -0.115)), V.vez(eixo, 0.05)), 0.088, 0.088);
  const pes_ = V.uni(V.men(q, pesc)), topoC = V.uni(V.mais(pes_, [0, caldo ? 0 : 0.6 * clamp(pes_[1] * 2, 0, 1), 0])); // a cabeca so puxa para o ceu quando o corpo esta de pe: no caldo, de ponta-cabeca, isso virava o rosto para tras oss(V.mix(p, pesc, 0.6), q, 0.056, 0.050); oss(V.mais(V.mais(q, V.vez(ol, 0.030)), V.vez(topoC, -0.035)), V.mais(V.mais(q, V.vez(ol, -0.012)), V.vez(topoC, 0.055)), 0.064, 0.089);
  const dJ = D(joelho), fh0 = V.uni(V.cru(LH, U)), frH = V.esc(fh0, D([1, 0, 0])) > 0 ? fh0 : V.vez(fh0, -1), frF = V.esc(fh0, F) > 0 ? fh0 : V.vez(fh0, -1), pernas = [[peF, 1], [peT, -1]].map(([pe, d]) => { const a = V.mais(h, V.vez(LH, d * 0.085)), t = V.mais(solta(V.mais(P(pe), s.modo === 'surfando' || ar ? V.vez(U, 0.045) : [0, 0, 0]), 0.04), (s.modo === 'surfando' || ar) && mem.pOff ? mem.pOff : [0, 0, 0]), sen = mem.senta || 0, polo = s.modo === 'remando' ? V.mais(V.mais(V.vez(V.mais(V.vez(U, -1), V.vez(F, -0.1)), 2 * (1 - sen)), V.vez(R, d * 2.4 * Math.sin(Math.PI * sen))) /* no meio da passagem as pernas abrem por cima das bordas */, V.vez(V.mais(V.mais(V.vez(frF, 1.2), V.vez(R, d * 0.5)), V.vez(U, 0.8)), sen)) /* deitado a patela olha a prancha; sentado o joelho sai pela borda */ : s.modo === 'surfando' || ar ? V.mais(frH, V.vez(F, d > 0 ? 0.55 : 0.30)) /* em pe o joelho sai da frente do quadril, puxado para o bico: segue o quadril quando ele abre */ : dJ, [j, pl, pa] = membro(a, t, 0.43, 0.42, polo, 0.075, 0.05); return [a, j, t, pl, pa]; }); // sentado, o joelho vai para fora da borda: a coxa passa por cima do trilho
  const bracos = [[maoF, 1, cotF], [maoT, -1, cotT]].map(([mao, d, cot]) => { const a = V.mais(V.mais(p, V.vez(LP, d * 0.185)), V.vez(eixo, 0.055)); let m = cabe(Pc(mao), 0.08, d); const v = V.men(m, a), l = Math.hypot(...v); if (l > 0.53) m = V.mais(a, V.vez(v, 0.53 / l)); m = solta(m, 0.035); let [c, pl] = membro(a, m, 0.285, 0.26, D(cot), 0.045, 0.035); for (let k = 0; k < 6; k++) { const dc = V.uni(V.men(m, c)), mm = dentro(V.mais(m, V.vez(dc, 0.19)), 0.02) || dentro(V.mais(m, V.vez(dc, 0.13)), 0.025) || dentro(V.mais(m, V.vez(dc, 0.07)), 0.03); if (!mm) break; m = V.mais(m, mm); [c, pl] = membro(a, m, 0.285, 0.26, pl, 0.045, 0.035); } return [a, c, m, pl, D(cot)]; }); // os dedos tambem: a mao recua ate a ponta nao entrar
  for (const [a, j] of pernas) oss(a, j, 0.088, 0.054); for (const [, j, t] of pernas) oss(j, t, 0.053, 0.034);
  const emPe = s.modo === 'surfando' || ar; const pes = [], maos = [], d2 = i => i ? -1 : 1, lat = V.uni(D([1, 0, 0])); // mao e pe tem lado: para cima e onde fica o polegar ou o dedao
  for (const [i, [, j, t]] of pernas.entries()) { const cn = V.uni(V.men(t, j)), fr = V.cru(lat, cn), an = mix(0.80, 1.45, mem.senta || 0) /* deitado o peito do pe descansa na prancha: ~45 graus de ponta, nao 70 */, livre = !anda && !emPe, dir = anda ? F : emPe ? V.uni(V.mais(R, V.vez(F, i ? 0.10 : 0.42))) : V.uni(V.mais(V.vez(cn, Math.cos(an)), V.vez(fr, Math.sin(an))));
    const alto = livre ? V.uni(V.men(V.vez(fr, Math.cos(an)), V.vez(cn, Math.sin(an)))) : U; pes[i] = { alvo: t, dir, alto, joelho: pernas[i][3], patela: pernas[i][4] } /* os dois joelhos para o bico: o de tras fecha para dentro, sem pose de sumo */; oss(V.mais(t, V.vez(dir, -0.055)), V.mais(t, V.vez(dir, 0.15)), 0.036, 0.024); }
  for (const [a, c] of bracos) oss(a, c, 0.056, 0.040); for (const [, c, m] of bracos) oss(c, m, 0.040, 0.026);
  const ponta = [];
  for (const [i, [, c, m]] of bracos.entries()) { const segura = anda && !i, d = segura ? V.uni(V.mais(V.vez(R, -0.95), V.vez(U, -0.10))) : V.uni(V.men(m, c)); let costas = emPe ? V.uni(V.mais(Uc, V.vez(d, 0.25))) : anda ? V.vez(R, i ? -1 : 1) : V.uni(V.mais(U, V.vez(F, 0.7 * (1 - (mem.senta || 0))))); if (caldo) costas = V.uni(D(i ? [0.8, 1, 0] : [0, 1, 0])); /* a mao esquerda vira para fora: com o mesmo vetor das duas o punho esquerdo torcia demais */ if (segura) costas = V.vez(U, -1); // a mao segura a borda por baixo
    maos[i] = { alvo: m, dir: d, costas, cotovelo: bracos[i][3], guia: bracos[i][4], fecha: segura ? 1.1 : emPe ? 0.12 : 0.22 }; oss(m, V.mais(m, V.vez(d, 0.15)), 0.030, 0.020); ponta.push(V.mais(m, V.vez(d, 0.10))); }
  const eF = [prancha[8], prancha[9], prancha[10]], eO = [prancha[12], prancha[13], prancha[14]]; oss(V.mais(eO, V.vez(eF, 0.72)), V.mais(eO, V.vez(eF, -0.78)), 0.12, 0.17);
  // a prancha nao teleporta na troca de modo (caldo para remada, pouso no raso): desliza ate o lugar novo
  const pp = [prancha[12], prancha[13], prancha[14]]; const voo = m => m === 'surfando' || m === 'ar'; if (mem.pModo !== s.modo && mem.pAnt && !(voo(mem.pModo) && voo(s.modo))) mem.pOff = V.men(mem.pAnt, pp); mem.pModo = s.modo; // saltar e pousar nao desloca a prancha: ela continua debaixo dos pes
  if (mem.pOff) { mem.pOff = V.vez(mem.pOff, Math.exp(-7 * dt)); if (Math.hypot(...mem.pOff) > 4) mem.pOff = null; else for (let i = 0; i < 3; i++) prancha[12 + i] += mem.pOff[i]; } mem.pAnt = [prancha[12], prancha[13], prancha[14]];
  return { maos: ponta, cab: q, pe: pernas[0][2], pes, maosPose: maos, emPe, h, LH, LP, eixo, baixo: s.modo === 'remando' ? V.uni(V.mix(V.mix(eixo, F, 0.75), eixo, mem.senta || 0)) : eixo, prancha, A: new Float32Array(A), B: new Float32Array(Bb), centro: V.vez(V.mais(V.mais(h, p), V.mix(pernas[0][2], pernas[1][2], 0.5)), 1 / 3), olha: ol, topo: topoC };
}
