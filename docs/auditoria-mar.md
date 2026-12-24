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

# Clima, maré e fotos (24/12/2026, segunda rodada)

## Clima real de 2023 a 2025

Os dados vêm do Open-Meteo (reanálise ERA5) e cobrem as horas entre 7h e 19h. Uma hora conta como chuva a partir de 0,5 mm/h.

| | sol | sol e nuvens | nublado | chuva | temporal | cerração |
|---|---|---|---|---|---|---|
| Real (média das praias) | ~32% | ~15% | ~40% | ~8% | ~1% | ~1-3% |
| Jogo antes (igual para todas) | 33% | 25% | 16% | 13% | 8% | 5% |

Agora o sorteio segue a frequência de cada praia e de cada tamanho de mar (`CLIMA_REAL` em `src/clima.js`).

Na ressaca real, muitas vezes faz sol (Torres 64%, Joaquina 54%), porque a ondulação chega depois que a frente fria passa. Camboriú é a exceção: na ressaca fica nublado ou chovendo (84%).

## Maré

A maré astronômica é pequena (micromaré) e tem duas marés altas por dia. A amplitude diária mediana, medida no nível do mar do Open-Meteo em 2024-25, vai de 0,39 m em Cidreira a 0,76 m em Camboriú. Os estudos citam cerca de 0,3 m no RS.

O que mais pesa no RS é a maré meteorológica: com vento forte de frente fria, o nível sobe até cerca de 1 m no litoral norte e 1,9 m no Cassino.

No jogo:
- o nível da água sobe e desce com a maré de cada praia, com uma fase sorteada por sessão;
- a ressaca soma uma sobrelevação: 0,55 a 0,7 m no RS e 0,35 m em SC.

A água sobe por igual e a areia fica onde está, então a linha d'água avança de verdade.

## Fotos reais (DuckDuckGo Imagens, sem janela, 32 buscas)

Fotos de 8 praias em 4 climas, escolhendo uma a cada 9 a 26 resultados, e não só as primeiras.

- **RS com tempo fechado:** mar cinza-amarronzado, várias linhas de espuma. O jogo já mostra isso.
- **Ressaca no RS:** mar marrom e revolto, água subindo até as dunas, praia vazia. Antes, o jogo deixava gente nadando. **Corrigido:** em temporal e na ressaca ninguém entra no mar, e com chuva a areia esvazia (12% do movimento normal).
- **Camboriú depois de chuva forte:** mar marrom de lama. **Corrigido.**
- **SC com sol:** verde-turquesa. O jogo já mostra isso.
