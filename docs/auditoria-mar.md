# Auditoria do mar contra as praias reais (24/12/2026)

## O que o jogo usa

- Altura, período e direção das ondas, e vento: séries horárias reais 2023-2025 (Open-Meteo), por praia, cortadas em percentis (pequeno 5-15%, típico 40-60%, grande 88-92%, ressaca 99-100%). Gerador: `dados/gerar_cenarios.py`.
- Altura na arrebentação: Komar & Gaughan a partir da onda de mar aberto. Nas praias de SC, a proteção dos morros vem de `dados/praias.json`.
- Bancos de areia, cavidade do lábio, distância entre picos e velocidade de abertura: estimados pelo tipo de praia (`PRAIAS` em `src/onda.js`).

## Comparação com fontes independentes

| Ponto | Real | Jogo | Situação |
|---|---|---|---|
| Altura e período no litoral norte do RS | Hs ~1,0-1,5 m, período 7-9 s, ondas de SE em 58% das vezes (boia e estudos de Tramandaí) | Cidreira típico: Hs 1,24 m, 7,5 s, de 114° (ESE) | Confere |
| Tipo de praia em Cidreira e Capão | Dissipativa a intermediária, vários bancos, zona de surfe larga; guias de surf: ondas mais tranquilas que tubulares | Dois bancos, lábio pouco projetado | Confere |
| Tubo em Cidreira | Existe, mas é raro (relato local) | Antes: 0% em qualquer dia, porque o vento era sempre o mediano (nordeste, maral) | **Corrigido** |
| Vento | Cidreira: terral em 15% das horas, maral em 32%; Joaquina: terral em 33% | Antes: só o vento mediano, que não mexia na forma da onda | **Corrigido** |
| Baías abrigadas (Garopaba central, Camboriú) | Mar pequeno e sem tubo | 0% de tubo | Confere |
| Beach breaks fortes de SC (Ferrugem, Joaquina, Rosa) | Tubulares em dia bom (terral, mar grande) | Ver tabela abaixo | Confere |

## A correção

1. **O vento do dia é sorteado pela frequência real de cada praia:** terral, maral, sem vento ou lateral. Na ressaca fica o vento da própria frente fria. Para forçar um tipo, use `?vento=terral`.
2. **O vento muda a quebra.** O terral segura a onda e projeta o lábio (até +65%). O maral desmancha antes (até -45%). Sem vento, a onda fica lisa e um pouco mais cavada.
3. **O boletim mostra o tipo de vento.**

## Tubos surfáveis medidos

Considera tubo quando há teto de 1 m ou mais sobre o surfista. Medido em 400 s de mar por caso (`tubos.mjs`, fora do repositório).

| Praia | típico, maral | típico, terral | grande, maral | grande, terral |
|---|---|---|---|---|
| Torres | 0% | 50% | 0% | 83% |
| Cidreira | 0% | 0% | 0% | 13% |
| Capão | 0% | 0% | 0% | 18% |
| Garopaba | 0% | 0% | 0% | 0% |
| Ferrugem | 4% | 42% | 19% | 77% |
| Rosa | 0% | 27% | 2% | 68% |
| Joaquina | 0% | 28% | 0% | 73% |
| Camboriú | 0% | 0% | 0% | 0% |

Em Cidreira, o tubo só sai em dia grande com terral. Com terral em ~15% das horas e mar grande em ~10% dos dias, fica raro, como no relato.

## O que continua incerto

- A altura na arrebentação vem de uma fórmula que ignora o atrito na plataforma rasa e larga do RS. Ela bate com a altura significativa dos estudos, mas os boletins de surf costumam falar em números menores (outra convenção de medida).
- Não há medição local da frequência de tubos. Os números acima são do modelo do jogo, calibrados pelo relato local, pelos guias de surf e pela física do vento. Não vêm de uma contagem real.
- Torres com terral talvez esteja generoso demais (83% em dia grande).
- As cores da água foram calibradas antes por vídeos de drone e não foram refeitas nesta auditoria.
