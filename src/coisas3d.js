// Prancha e bolas modeladas no Blender (ferramentas/coisas3d.py). Sem os dados, cada uma volta ao desenho por codigo.
export const C3 = {};
export async function carregarCoisas3d() {
  try {
    const [j, b] = await Promise.all([fetch('dados/coisas3d.json').then(r => r.json()), fetch('dados/coisas3d.bin').then(r => r.arrayBuffer())]);
    for (const [k, { v: [ov, nv], i: [oi, ni] }] of Object.entries(j)) {
      const V = new Float32Array(b, ov, nv * 9), I = new Uint16Array(b, oi, ni), s = new Float32Array(ni * 10);
      for (let t = 0; t < ni; t++) { const p = I[t] * 9, o = t * 10; for (let c = 0; c < 6; c++) s[o + c] = V[p + c]; for (let c = 6; c < 9; c++) s[o + c] = V[p + c] * 0.88; } // branco puro estoura no sol
      C3[k] = s;
    }
    if (C3.prancha_short) { // na areia a prancha fica de quilha para cima, apoiada no bico e na rabeta
      const s = new Float32Array(C3.prancha_short); let m = 9; for (let i = 0; i < s.length; i += 10) { s[i] = -s[i]; s[i + 1] = -s[i + 1]; s[i + 3] = -s[i + 3]; s[i + 4] = -s[i + 4]; m = Math.min(m, s[i + 1]); }
      for (let i = 0; i < s.length; i += 10) s[i + 1] -= m; C3.prancha_areia = s;
    }
  } catch (e) { console.warn('coisas3d', e); }
}
// a mesma malha num lugar do mundo, girada em y
export function posto(s, x, y, z, r = 0) {
  const c = Math.cos(r), n = Math.sin(r), o = new Float32Array(s);
  for (let i = 0; i < o.length; i += 10) { const a = s[i], b = s[i + 2], na = s[i + 3], nb = s[i + 5]; o[i] = x + a * c + b * n; o[i + 1] += y; o[i + 2] = z - a * n + b * c; o[i + 3] = na * c + nb * n; o[i + 5] = -na * n + nb * c; }
  return o;
}
