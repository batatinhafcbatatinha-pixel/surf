// Utilidades minimas de WebGL2 e matrizes.
export const M = {
  persp(f, a, n, l) { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0]; },
  olhar(e, c, u) { const z = V.uni(V.men(e, c)), x = V.uni(V.cru(u, z)), y = V.cru(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.esc(x, e), -V.esc(y, e), -V.esc(z, e), 1]; },
  mul(a, b) { const r = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) for (let k = 0; k < 4; k++) r[c * 4 + l] += a[k * 4 + l] * b[c * 4 + k]; return r; },
  inv(m) {
    const a = []; for (let i = 0; i < 4; i++) a.push([m[i], m[i + 4], m[i + 8], m[i + 12], +(i === 0), +(i === 1), +(i === 2), +(i === 3)]);
    for (let i = 0; i < 4; i++) { let p = i; for (let j = i; j < 4; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let k = 0; k < 8; k++) a[i][k] /= d; for (let j = 0; j < 4; j++) if (j !== i) { const f = a[j][i]; for (let k = 0; k < 8; k++) a[j][k] -= f * a[i][k]; } }
    const r = []; for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) r.push(a[l][4 + c]); return r;
  },
  base(x, y, z, o) { return [...x, 0, ...y, 0, ...z, 0, ...o, 1]; },
};
export const V = {
  mais: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], men: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vez: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  esc: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cru: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  uni(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

// Devolve uma funcao: pedir todos os programas antes de conferir o primeiro deixa o driver compilar em paralelo
export function programa(gl, v, f, nome) {
  const s = (t, c) => { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); return o; };
  const a = s(gl.VERTEX_SHADER, v), b = s(gl.FRAGMENT_SHADER, f), p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
  return () => {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`shader ${nome}: ${gl.getShaderInfoLog(a) || ''} ${gl.getShaderInfoLog(b) || ''} ${gl.getProgramInfoLog(p) || ''}`);
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const w = gl.getActiveUniform(p, i), k = w.name.replace('[0]', ''); u[k] = { l: gl.getUniformLocation(p, w.name), t: w.type, n: w.size }; }
  return { p, u };
  };
}
export function por(gl, prog, valores) {
  for (const k in valores) {
    const u = prog.u[k]; if (!u) continue; const x = valores[k];
    switch (u.t) {
      case gl.FLOAT: u.n > 1 ? gl.uniform1fv(u.l, x) : gl.uniform1f(u.l, x); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(u.l, x); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.l, x); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.l, x); break;
      case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, x); break; default: gl.uniform1i(u.l, x);
    }
  }
}

// Ruido que se repete: R relevo suave, G teia (renda da espuma), B relevo fino, A grao
export function ruido(gl, r) {
  const N = 256, d = new Uint8Array(N * N * 4), camada = (n) => { const g = Array.from({ length: n * n }, r); return (x, y) => { const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v), s = t => t * t * t * (t * (t * 6 - 15) + 10), a = s(u - i), b = s(v - j), q = (p, o) => g[((o + n) % n) * n + (p + n) % n]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const A = [4, 8, 16, 32, 64].map(camada), B = [16, 32, 64, 128].map(camada), D = [4, 8].map(camada), C = 11, pts = Array.from({ length: C * C }, () => [r(), r()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 0, k = 0.5, t = 0; for (const f of A) { a += f(x, y) * k; t += k; k *= 0.52; } a /= t;
    let b = 0; k = 0.5; t = 0; for (const f of B) { b += f(x, y) * k; t += k; k *= 0.6; } b /= t;
    const wx = x + (D[0](x, y) - 0.5) * 44 + (D[1](x, y) - 0.5) * 20, wy = y + (D[1]((x + 90) % N, y) - 0.5) * 44, u = (wx / N * C + C) % C, v = (wy / N * C + C) % C, i = Math.floor(u), j = Math.floor(v); let f1 = 9, f2 = 9;
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const p = pts[((j + dy + C) % C) * C + (i + dx + C) % C], e = Math.hypot(i + dx + p[0] - u, j + dy + p[1] - v); if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e; }
    const teia = Math.max(0, 1 - (f2 - f1) * 2.1), o = (y * N + x) * 4;
    d[o] = 255 * Math.min(1, Math.max(0, (a - 0.5) * 1.9 + 0.5)); d[o + 1] = 255 * teia ** 1.3; d[o + 2] = 255 * Math.min(1, Math.max(0, (b - 0.5) * 1.7 + 0.5)); d[o + 3] = 255 * r();
  }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return t;
}

// Renda da espuma em tres tamanhos de bolha (1,2 m, 35 cm e 8 cm num ladrilho de 8 m) e manchas largas no alfa.
// Alto na parede entre bolhas, baixo no meio delas: subir o limiar abre furos redondos, como na espuma que envelhece.
export function rendaEspuma(gl, r) {
  const N = 512, d = new Uint8Array(N * N * 4);
  [7, 23, 100].forEach((C, k) => {
    const px = Float32Array.from({ length: C * C }, () => r()), py = Float32Array.from({ length: C * C }, () => r());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * C, v = y / N * C, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const q = ((j + dy + C) % C) * C + (i + dx + C) % C, e = (i + dx + px[q] - u) ** 2 + (j + dy + py[q] - v) ** 2; if (e < a) { b = a; a = e; } else if (e < b) b = e; }
      d[(y * N + x) * 4 + k] = 255 * Math.max(0, 1 - (Math.sqrt(b) - Math.sqrt(a)) * 1.25);
    }
  });
  const grade = [5, 11, 24].map(f => ({ f, v: Float32Array.from({ length: f * f }, () => r()) })), s = t => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 0; grade.forEach(({ f, v }, k) => { const u = x / N * f, w = y / N * f, i = Math.floor(u), j = Math.floor(w), fx = s(u - i), fy = s(w - j), p = (m, n) => v[(n % f) * f + m % f]; a += [0.5, 0.3, 0.2][k] * ((p(i, j) * (1 - fx) + p(i + 1, j) * fx) * (1 - fy) + (p(i, j + 1) * (1 - fx) + p(i + 1, j + 1) * fx) * fy); });
    d[(y * N + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, (a - 0.5) * 1.8 + 0.5));
  }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}
