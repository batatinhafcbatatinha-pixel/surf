// Roda dentro da pagina do jogo (?teste=parado). Poe o surfista em cada posicao, fotografa de 4 lados numa folha
// e mede o corpo: joelho ou cotovelo dobrando ao contrario, rosto torcido, corpo dentro da prancha, deitado com
// quadril ou joelho fora da prancha. Devolve { folha: jpeg em base64, relato: [...] }.
(async () => {
  const S = __surf, D = S.dados(), J = D.juntas.homem, p = D.p, n = D.p.osso.length / 4;
  const V = { men: (a, b) => a.map((x, i) => x - b[i]), mais: (a, b) => a.map((x, i) => x + b[i]), vez: (a, k) => a.map(x => x * k), esc: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cru: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
  V.uni = a => V.vez(a, 1 / Math.max(Math.hypot(...a), 1e-9)); const ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, V.esc(V.uni(a), V.uni(b))))) * 180 / Math.PI;
  const W = (o, b, q) => [0, 1, 2].map(k => o[b * 12 + k * 4] * q[0] + o[b * 12 + k * 4 + 1] * q[1] + o[b * 12 + k * 4 + 2] * q[2] + o[b * 12 + k * 4 + 3]);
  const Rot = (o, b, q) => [0, 1, 2].map(k => o[b * 12 + k * 4] * q[0] + o[b * 12 + k * 4 + 1] * q[1] + o[b * 12 + k * 4 + 2] * q[2]);
  // para que lado cada junta faz quina no corpo em descanso: o joelho para a frente (patela), o cotovelo para tras
  const quina = (A, B, C) => { const ax = V.men(C, A), t = V.esc(V.men(B, A), ax) / V.esc(ax, ax); return V.men(B, V.mais(A, V.vez(ax, t))); };
  const eixo = (a, b, c) => V.uni(quina(J[a], J[b], J[c]));
  const juntas = [['joelho D', 5, 7, 'coxaR', 'joelhoR', 'tornozeloR'], ['joelho E', 6, 8, 'coxaL', 'joelhoL', 'tornozeloL'], ['cotovelo D', 11, 13, 'ombroR', 'cotoveloR', 'pulsoR'], ['cotovelo E', 12, 14, 'ombroL', 'cotoveloL', 'pulsoL']].map(([nome, b1, b2, a, b, c]) => ({ nome, b1, b2, a, b, c, ex: eixo(a, b, c) }));
  // forma da prancha (a mesma que a pose usa para nao entrar nela)
  const naPrancha = (r, u, f) => { const t = f / 1.85 + 0.5; if (t < 0 || t > 1) return null; const w = 0.245 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, 0.13 + t * 0.87))), 0.62) * (t > 0.97 ? 0.35 : 1), ro = 0.13 * Math.pow(Math.max(0, t - 0.5) * 2, 2.4) + 0.045 * Math.pow(Math.max(0, 0.5 - t) * 2, 2), e = 0.030 * Math.sin(Math.PI * Math.min(0.95, Math.max(0.06, t))); return { w, top: ro + e, bot: ro - e, dentro: Math.abs(r) < w - 0.015 && u < ro + e - 0.015 && u > ro - e + 0.005 } /* pele apoiada afunda um pouco; mais de 1,5 cm e atravessar */; };
  // rotacao de cada osso desde o descanso: linha k da matriz = o[b*12 + k*4 + 0..2]
  const M = (o, b) => [0, 1, 2].map(k => [o[b * 12 + k * 4], o[b * 12 + k * 4 + 1], o[b * 12 + k * 4 + 2]]);
  const relativo = (o, pai, b, eixoR) => { const P = M(o, pai), C = M(o, b), R = [0, 1, 2].map(i => [0, 1, 2].map(j => P[0][i] * C[0][j] + P[1][i] * C[1][j] + P[2][i] * C[2][j]));
    const tr = R[0][0] + R[1][1] + R[2][2], w = Math.sqrt(Math.max(0, 1 + tr)) / 2, x = (R[2][1] - R[1][2]) / (4 * w || 1), y = (R[0][2] - R[2][0]) / (4 * w || 1), z = (R[1][0] - R[0][1]) / (4 * w || 1);
    const a = V.uni(eixoR), pr = x * a[0] + y * a[1] + z * a[2], tw = 2 * Math.atan2(pr, w) * 180 / Math.PI, total = 2 * Math.acos(Math.min(1, Math.abs(w))) * 180 / Math.PI;
    const twn = ((tw + 540) % 360) - 180, sw = 2 * Math.atan2(Math.hypot(x - pr * a[0], y - pr * a[1], z - pr * a[2]), Math.hypot(w, pr)) * 180 / Math.PI; return { dobra: sw, torce: twn, total }; };
  const ax = (a, b) => V.men(J[b], J[a]);
  // faixas humanas aproximadas, medidas a partir da pose de descanso (bracos abaixados em A, pernas retas)
  const LIMITES = [
    ['coluna', 2, 0, [0, 1, 0], 70, 45], ['pescoco', 4, 2, [0, 1, 0], 75, 80],
    ['ombro D', 11, 2, ax('ombroR', 'cotoveloR'), 175, 95], ['ombro E', 12, 2, ax('ombroL', 'cotoveloL'), 175, 95],
    ['cotovelo D', 13, 11, ax('cotoveloR', 'pulsoR'), 150, 30], ['cotovelo E', 14, 12, ax('cotoveloL', 'pulsoL'), 150, 30],
    ['antebraco D', 15, 13, ax('cotoveloR', 'pulsoR'), 25, 95], ['antebraco E', 16, 14, ax('cotoveloL', 'pulsoL'), 25, 95],
    ['punho D', 17, 15, ax('pulsoR', 'dedoR'), 85, 30], ['punho E', 18, 16, ax('pulsoL', 'dedoL'), 85, 30],
    ['quadril D', 5, 0, ax('coxaR', 'joelhoR'), 145, 50], ['quadril E', 6, 0, ax('coxaL', 'joelhoL'), 145, 50],
    ['joelho D', 7, 5, ax('joelhoR', 'tornozeloR'), 155, 25], ['joelho E', 8, 6, ax('joelhoL', 'tornozeloL'), 155, 25],
    ['tornozelo D', 9, 7, ax('joelhoR', 'tornozeloR'), 70, 50], ['tornozelo E', 10, 8, ax('joelhoL', 'tornozeloL'), 70, 50]];
  const NOMES = ['quadril', 'ventre', 'peito', 'pescoco', 'cabeca', 'coxa D', 'coxa E', 'canela D', 'canela E', 'pe D', 'pe E', 'braco D', 'braco E', 'antebraco D', 'antebraco E', 'meio D', 'meio E', 'mao D', 'mao E', 'clavicula D', 'clavicula E', 'dedos D', 'dedos E'];
  const medir = (nome, tipo) => {
    const o = S.ossos(), c = S.corpo(), Pm = c.prancha, R = [Pm[0], Pm[1], Pm[2]], U = [Pm[4], Pm[5], Pm[6]], F = [Pm[8], Pm[9], Pm[10]], O = [Pm[12], Pm[13], Pm[14]], loc = q => { const d = V.men(q, O); return [V.esc(d, R), V.esc(d, U), V.esc(d, F)]; }, erros = [], info = {};
    for (const j of juntas) { const A = W(o, j.b1, J[j.a]), B = W(o, j.b2, J[j.b]), C = W(o, j.b2, J[j.c]), dobra = ang(V.men(B, A), V.men(C, B)), q = quina(A, B, C), lado = V.esc(V.uni(q), Rot(o, j.b1, j.ex)); info[j.nome] = Math.round(dobra); info[j.nome + ' lado'] = +lado.toFixed(2); if (dobra > 15 && lado < -0.2) erros.push(`${j.nome} dobra ao contrario (${Math.round(dobra)} graus)`); }
    // limites do corpo inteiro: giro de cada osso em relacao ao de cima, separado em dobra (swing) e torcao (twist) em volta do eixo do osso
    for (const [nome, b, pai, eixoR, dMax, tMax] of LIMITES) { const r = relativo(o, pai, b, eixoR); info[nome] = [Math.round(r.dobra), Math.round(r.torce)]; if (r.dobra > dMax) erros.push(`${nome}: dobra ${Math.round(r.dobra)} (max ${dMax})`); if (Math.abs(r.torce) > tMax && r.dobra < 150) /* membro erguido a ~180 graus: a torcao nao e definida */ erros.push(`${nome}: torce ${Math.round(r.torce)} (max ${tMax})`); }
    if (tipo !== 'anda') { let k = 0; const qual = {}; const ps = p.p_homem, os_ = p.osso, pw = p.peso; for (let v = 0; v < n; v += 2) { const q = [ps[v * 3] / 16383.5, ps[v * 3 + 1] / 16383.5, ps[v * 3 + 2] / 16383.5]; let x = [0, 0, 0]; for (let i = 0; i < 4; i++) { const w = pw[v * 4 + i] / 255; if (w > 0.01) x = V.mais(x, V.vez(W(o, os_[v * 4 + i], q), w)); } const [r, u, f] = loc(x), b = naPrancha(r, u, f); if (b?.dentro) { k++; const ob = NOMES[os_[v * 4]] || os_[v * 4]; qual[ob] = (qual[ob] || 0) + 1; } } info.dentro = k; const quem = Object.entries(qual).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([o, c]) => o + ' ' + c).join(', '); if (k > 6) erros.push(`(${quem}) ${k} pontos do corpo dentro da prancha`); }
    if (tipo === 'deitado') { const alto = q => { const [r, u, f] = loc(q), b = naPrancha(r, u, f); return b ? u - b.top : 9; }, quad = alto(V.vez(V.mais(W(o, 5, J.coxaR), W(o, 6, J.coxaL)), 0.5)), jd = alto(W(o, 7, J.joelhoR)), je = alto(W(o, 8, J.joelhoL)); info.quadril = +quad.toFixed(2); info.joelhos = [+jd.toFixed(2), +je.toFixed(2)];
      if (quad > 0.20) erros.push(`quadril ${Math.round(quad * 100)} cm acima da prancha`); if (Math.max(jd, je) > 0.14) erros.push(`joelho ${Math.round(Math.max(jd, je) * 100)} cm acima da prancha`); }
    return { nome, erros, info, base: { R, U, F, O: V.mais(c.centro, V.vez(U, -0.55)) } };
  };
  const cenas = [], relato = [];
  const tira = async (nome, tipo) => { const m = medir(nome, tipo); relato.push({ nome: m.nome, erros: m.erros, info: m.info }); const { R, U, F, O } = m.base, olhar = (d, h, a = 0.55) => [V.mais(V.mais(O, V.vez(d, 2.3)), V.vez(U, h)), V.mais(O, V.vez(U, a))];
    for (const [rot, [cp, al]] of [['lado', olhar(R, 0.5)], ['frente', olhar(V.uni(V.mais(F, V.vez(R, 0.35))), 0.8)], ['tras', olhar(V.uni(V.mais(V.vez(F, -1), V.vez(R, -0.3))), 0.9)], ['outro lado', olhar(V.vez(R, -1), 0.4)]]) { S.olha(cp, al, 0.75); const c = document.getElementById('tela'), b = await createImageBitmap(c); cenas.push({ b, nome: m.nome + ' / ' + rot, ruim: m.erros.length > 0 }); } };
  // 1 remando, 2 sentado
  S.surf.voltar(); S.avanca(0.5); const r = S.surf.rumo;
  S.posar({ modo: 'remando', entradaFrente: 1, vx: Math.sin(r) * 2.6, vz: Math.cos(r) * 2.6, ritmo: 5 }, 1.0); await tira('remando (bracada A)', 'deitado');
  S.posar({ ritmo: 5 }, 0.25); await tira('remando (bracada B)', 'deitado');
  S.posar({ entradaFrente: 0, vx: 0, vz: 0, ritmo: 0 }, 2.5); await tira('sentado', 'sentado');
  // remada longa no mar mexido (o caso do aviso 'Reme agora'): 25 s remando, deitando de novo se o piloto levantar; fotografa o pior quadro
  { S.surf.voltar(); S.avanca(0.3); const ruins = {}, amostras = []; let nq = 0, pior = null;
    for (let i = 0; i < 250; i++) { S.avanca(0.1); if (S.surf.modo !== 'remando') { S.surf.voltar(); S.avanca(0.3); continue; } nq++; const m = medir('remada longa', 'deitado'); if (m.erros.some(e => e.includes('dentro')) && amostras.length < 8) amostras.push({ k: m.info.dentro, senta: +(S.mem().senta || 0).toFixed(2), quad: m.info.quadril, jo: m.info.joelhos, ve: +Math.hypot(S.surf.vx, S.surf.vz).toFixed(2), pitch: +S.corpo().prancha[9].toFixed(2), rem: +(S.surf.remada % 6.283).toFixed(1) }); for (const e of m.erros) { const k = e.replace(/[0-9]+/g, '#'); ruins[k] = (ruins[k] || 0) + 1; } const nota = (m.info.quadril || 0) + Math.max(...(m.info.joelhos || [0])); if (!pior || nota > pior.nota) { pior = { nota, m }; if (m.erros.length) { const { R, U, F, O } = m.base; for (const [d, h] of [[R, 0.5]]) { S.olha(V.mais(V.mais(O, V.vez(d, 2.3)), V.vez(U, h)), V.mais(O, V.vez(U, 0.55)), 0.75); pior.b = await createImageBitmap(document.getElementById('tela')); pior.nome = 'remada longa / ' + m.erros[0].slice(0, 38); } } } }
    if (pior?.b) cenas.push({ b: pior.b, nome: pior.nome, ruim: true });
    relato.push({ nome: `remada longa (${nq} quadros)`, erros: Object.entries(ruins).map(([e, k]) => `${e} em ${k} quadros`), info: { pior: pior && [pior.m.info.quadril, pior.m.info.joelhos], amostras } }); }
  // pegando onda: a fisica de verdade, com o piloto remando; mede todo quadro e fotografa na hora os quadros com erro
  { S.surf.voltar(); S.avanca(0.3); const ruins = {}; let nq = 0, fotos = 0, ult = -99;
    const foto = async m => { const { R, U, F, O } = m.base; for (const [d, h] of [[R, 0.5], [V.vez(F, -1), 0.9]]) { S.olha(V.mais(V.mais(O, V.vez(d, 2.3)), V.vez(U, h)), V.mais(O, V.vez(U, 0.55)), 0.75); cenas.push({ b: await createImageBitmap(document.getElementById('tela')), nome: 'pegando onda / ' + (m.erros[0] || 'sem erro').slice(0, 36), ruim: m.erros.length > 0 }); } };
    for (let i = 0; i < 900 && S.surf.modo !== 'surfando'; i++) { S.avanca(0.1); if (S.surf.modo !== 'remando' || Math.hypot(S.surf.vx, S.surf.vz) < 1.5) continue; nq++; const m = medir('pegando onda', 'deitado'); for (const e of m.erros) { const k = e.replace(/[0-9]+/g, '#'); ruins[k] = (ruins[k] || 0) + 1; }
      if (m.erros.length && fotos < 2 && i - ult > 8) { await foto(m); fotos++; ult = i; } }
    if (!fotos) cenas.push(...[]);
    relato.push({ nome: `pegando onda (${nq} quadros)`, erros: Object.entries(ruins).map(([e, k]) => `${e} em ${k} quadros`), info: {} }); }
  // 3 em pe: o piloto pega uma onda de verdade, e a fisica para em cada variacao
  S.avanca(60, q => q.modo === 'surfando' && q.tempo > 1.2); const st = S.surf.modo;
  if (st === 'surfando') { const base = { ...S.surf }; for (const [nome, m] of [['em pe, reto', { inclina: 0, agacha: 0.35 }], ['em pe, agachado', { inclina: 0, agacha: 1 }], ['em pe, de frente para a onda', { inclina: 0.95, agacha: 0.5 }], ['em pe, de costas para a onda', { inclina: -0.95, agacha: 0.5 }]]) { Object.assign(S.surf, base); S.posar(m, 1.0); await tira(nome, 'pe'); }
    S.posar({ modo: 'ar' }, 0.5); await tira('no ar', 'ar'); }
  else relato.push({ nome: 'em pe', erros: ['o piloto nao conseguiu pegar onda (modo ' + st + ')'], info: {} });
  for (const [nome, t] of [['caindo (inicio)', 0.15], ['caindo (rolando)', 0.45], ['caindo (fim)', 0.6]]) { S.posar({ modo: 'caldo', caldo: 9 }, nome.includes('inicio') ? t : t - (nome.includes('rolando') ? 0.15 : 0.45)); window.__semAgua = true; await tira(nome, 'caldo'); window.__semAgua = false; }
  S.posar({ modo: 'andando' }, 1.0); await tira('andando com a prancha', 'anda');
  // folha: uma linha por posicao, 4 lados
  const cw = 360, ch = 225, col = 4, lin = Math.ceil(cenas.length / col), f = Object.assign(document.createElement('canvas'), { width: cw * col, height: ch * lin }), g = f.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, f.width, f.height); g.font = 'bold 15px sans-serif';
  cenas.forEach((c, i) => { const x = (i % col) * cw, y = Math.floor(i / col) * ch, s = Math.max(cw / c.b.width, ch / c.b.height), w = c.b.width * s, h = c.b.height * s; g.save(); g.beginPath(); g.rect(x, y, cw - 2, ch - 2); g.clip(); g.drawImage(c.b, x + (cw - w) / 2, y + (ch - h) / 2, w, h); g.restore(); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, y, cw - 2, 22); g.fillStyle = c.ruim ? '#ff6b5b' : '#e9f2e0'; g.fillText(c.nome, x + 6, y + 16); });
  return { folha: f.toDataURL('image/jpeg', 0.86).split(',')[1], relato };
})()
