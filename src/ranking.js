// Recorde pessoal por praia (fica neste aparelho) e ranking entre jogadores (Supabase).
// Sem SUPA_URL/SUPA_KEY o ranking mostra so os recordes deste aparelho; com elas, le e grava no banco (docs/ranking.sql).
export const SUPA_URL = '';
export const SUPA_KEY = ''; // chave "anon" publica do Supabase: so chama as funcoes do docs/ranking.sql, nao le nem apaga nada direto

const ler = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch { } };

export const online = () => !!(SUPA_URL && SUPA_KEY);
const falso = () => typeof window !== 'undefined' && window.__rankFalso; // so para fotografar a tela sem banco
export const recorde = praia => +ler('recorde-' + praia, 0) || 0;

// devolve o recorde anterior; grava o novo se passou
export function anotar(praia, pontos) {
  const antes = recorde(praia), p = Math.round(pontos);
  if (p > antes) gravar('recorde-' + praia, p);
  return antes;
}

export function jogador() {
  let id = ler('jogador', '');
  if (!/^[0-9a-f-]{36}$/.test(id)) { id = crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ Math.random() * 16 >> c / 4).toString(16)); gravar('jogador', id); }
  return id;
}
export const nome = () => ler('nome', '');
export const nomeLimpo = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
export function mudarNome(n) { n = nomeLimpo(n); gravar('nome', n); return n; }
const nomeOuPadrao = () => nome() || 'Surfista ' + jogador().slice(0, 4).toUpperCase();

async function rpc(f, corpo) {
  const r = await fetch(`${SUPA_URL}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  if (!r.ok) throw new Error(`ranking ${f}: ${r.status}`);
  return r.json();
}

// manda o recorde da praia (o banco so guarda se for maior que o que ja tinha)
export async function enviar(praia) {
  const p = recorde(praia); if (falso()) return null; if (!online() || p <= 0) return null;
  return rpc('enviar_recorde', { p_jogador: jogador(), p_nome: nomeOuPadrao(), p_praia: praia, p_pontos: p });
}

// { lista: [{nome, pontos, eu}], posicao, total, local }
export async function ranking(praia) {
  const meu = recorde(praia);
  if (falso()) return falso()(praia, meu, nomeOuPadrao());
  if (!online()) return { lista: meu > 0 ? [{ nome: nomeOuPadrao(), pontos: meu, eu: true }] : [], posicao: meu > 0 ? 1 : null, total: meu > 0 ? 1 : 0, local: true };
  const r = await rpc('ranking_praia', { p_praia: praia, p_jogador: jogador() });
  return { lista: (r.lista || []).map(l => ({ nome: l.nome, pontos: l.pontos, eu: l.eu })), posicao: r.posicao, total: r.total, local: false };
}
