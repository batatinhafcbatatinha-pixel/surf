// Bancada do surfista: abre o jogo sem janela, poe o surfista em todas as posicoes, tira uma folha de fotos
// (4 lados por posicao) e mede erros de corpo. Sai com codigo 1 se achar algum erro.
// uso: node ferramentas/bancada.mjs [saida.jpg] [porta]   (com o servidor ligado: PORT=5173 node servir.js)
import { spawn } from 'child_process'; import { existsSync, rmSync, mkdtempSync, readFileSync, writeFileSync } from 'fs'; import { tmpdir } from 'os'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const aqui = dirname(fileURLToPath(import.meta.url)), saida = process.argv[2] || 'bancada.jpg', porta = process.argv[3] || 5173;
const praia = process.env.PRAIA || 'cidreira', q = process.env.Q || `praia=${praia}&mar=tipico&clima=sol&hora=11&teste=parado&q=alta&piloto`;
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const dir = mkdtempSync(join(tmpdir(), 'bancada-')), nav = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--window-size=1280,800', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const esp = ms => new Promise(r => setTimeout(r, ms)); let ws, falhou = 0;
try {
  let t; for (let i = 0; i < 90 && !t; i++) { await esp(500); try { const pt = readFileSync(join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; t = (await (await fetch(`http://127.0.0.1:${pt}/json`)).json()).find(x => x.type === 'page'); } catch { } }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const pend = {}, erros = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) pend[m.id](m.result); else if (/exception/i.test(m.method)) erros.push(JSON.stringify(m.params).slice(0, 300)); };
  const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async x => { const r = await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || JSON.stringify(r.exceptionDetails)); return r.result?.value; };
  await cmd('Runtime.enable'); await cmd('Page.navigate', { url: `http://localhost:${porta}/?${q}` }); const t0 = Date.now();
  while (!(await ev("document.getElementById('entrar')?.disabled===false").catch(() => false)) && Date.now() - t0 < 90000) await esp(250);
  const r = await ev(readFileSync(join(aqui, 'bancada-cena.js'), 'utf8')); writeFileSync(saida, Buffer.from(r.folha, 'base64'));
  for (const c of r.relato) { const ok = !c.erros.length; falhou += !ok; console.log(`${ok ? 'ok  ' : 'ERRO'} ${c.nome.padEnd(30)} ${ok ? '' : c.erros.join('; ') + '  '}${JSON.stringify(c.info)}`); }
  if (erros.length) { console.log('erros na pagina:\n' + erros.join('\n')); falhou++; }
  console.log(`folha: ${saida}  (${(Date.now() - t0) / 1000 | 0} s)`);
} finally { ws?.close(); const fim = () => { for (let i = 0; i < 20; i++) { try { rmSync(dir, { recursive: true, force: true }); break; } catch { const t = Date.now(); while (Date.now() - t < 250); } } process.exit(falhou ? 1 : 0); }; nav.once('exit', () => setTimeout(fim, 300)); nav.kill(); setTimeout(fim, 6000); } // espera o navegador fechar: apagar o perfil com ele aberto falhava e enchia o disco
