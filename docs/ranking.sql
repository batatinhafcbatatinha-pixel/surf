-- Ranking do Surf Gaúcho. Cole tudo no SQL Editor do Supabase e rode uma vez.
-- A tabela fica fechada (RLS sem regras): o jogo só chama as duas funções abaixo com a chave anon.

create table if not exists public.recordes (
  jogador uuid not null,
  praia text not null check (praia in ('torres','cidreira','capao','garopaba','ferrugem','rosa','joaquina','camboriu')),
  nome text not null check (char_length(nome) between 1 and 16),
  pontos integer not null check (pontos between 1 and 50000),
  quando timestamptz not null default now(),
  primary key (jogador, praia)
);
alter table public.recordes enable row level security;
create index if not exists recordes_praia_pontos on public.recordes (praia, pontos desc);

-- grava o recorde; só troca se for maior. O nome é atualizado sempre (para quem renomear).
create or replace function public.enviar_recorde(p_jogador uuid, p_nome text, p_praia text, p_pontos integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into recordes (jogador, praia, nome, pontos) values (p_jogador, p_praia, left(trim(p_nome), 16), p_pontos)
  on conflict (jogador, praia) do update
    set nome = excluded.nome,
        pontos = greatest(recordes.pontos, excluded.pontos),
        quando = case when excluded.pontos > recordes.pontos then now() else recordes.quando end;
  update recordes set nome = left(trim(p_nome), 16) where jogador = p_jogador;
end $$;

-- os 10 melhores da praia, a posição de quem pergunta e quantos jogaram ali
create or replace function public.ranking_praia(p_praia text, p_jogador uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'lista', coalesce((select json_agg(t) from (
      select nome, pontos, jogador = p_jogador as eu from recordes where praia = p_praia order by pontos desc, quando limit 10) t), '[]'::json),
    'posicao', (select 1 + count(*) from recordes r, (select pontos from recordes where praia = p_praia and jogador = p_jogador) m
                where r.praia = p_praia and r.pontos > m.pontos having (select count(*) from recordes where praia = p_praia and jogador = p_jogador) > 0),
    'total', (select count(*) from recordes where praia = p_praia));
$$;

revoke all on public.recordes from anon, authenticated;
grant execute on function public.enviar_recorde(uuid, text, text, integer) to anon;
grant execute on function public.ranking_praia(text, uuid) to anon;
