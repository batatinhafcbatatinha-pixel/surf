# O mar de Torres e de Cidreira

## Ondas e vento

Séries horárias de 2023 a 2025 (cerca de 26 mil horas por praia), da [Open-Meteo Marine](https://open-meteo.com/en/docs/marine-weather-api) e da [Open-Meteo Archive](https://open-meteo.com/en/docs/historical-weather-api) (vento ERA5). **São modelos em mar aberto, não medições na praia.**

| Mar aberto | Torres | Cidreira |
|---|---|---|
| Altura significativa mediana | 1,44 m | 1,24 m |
| 10% das horas passam de | 2,14 m | 1,82 m |
| 1% das horas passa de | 3,06 m | 2,46 m |
| Máxima no período | 4,92 m | 3,62 m |
| Período mediano | 8,1 s | 7,5 s |
| Direção das ondas | E 38%, SE 41%, S 21% | NE 8%, E 46%, SE 33%, S 12% |
| Vento mediano | 4,7 m/s | 6,6 m/s |
| Vento, 10% das horas acima de | 8,3 m/s | 10,9 m/s |
| Vento mais comum | NE (37%) | NE (41%) |

Em resumo: Torres tem ondas um pouco maiores, mais longas e com mais sul. Cidreira tem ondas mais curtas e cerca de 40% mais vento, ou seja, mar mais mexido. Nas ressacas o vento vira para sudoeste.

Os quatro cenários de cada praia (pequeno, típico, grande, ressaca) estão em [cenarios.json](../dados/cenarios.json). A altura de quebra é **estimada** pela fórmula de Komar e Gaughan, sem refração.

## Fundo e arrebentação

- Entre Imbé e Arroio do Sal, observação visual de 1993 a 1995: altura modal 1,2 m, período modal 10 s, máxima 2,9 m, geralmente 2 ou 3 linhas de arrebentação, faixa de cerca de 250 m, maré abaixo de 30 cm, areia fina a muito fina. [Estudo da UFRGS](https://seer.ufrgs.br/PesquisasemGeociencias/article/download/19593/pdf). É o trecho entre as duas praias, usado aqui como aproximação.
- Atlântida Sul, perto dali, tem [três bancos de areia separados por cavas](https://seer.ufrgs.br/PesquisasemGeociencias/article/download/17863/pdf) (atribuição da busca, conferir no texto).
- Cidreira: fundo de areia, ondas para os dois lados do píer, melhor com ondulação de sul. [Surfnerd](https://surfnerd.com/surf-forecast/cidreira).
- Praia da Cal, Torres: fundo de areia com pedras, melhor com ondulação de sul e vento oés-noroeste. [Surf-Forecast](https://it.surf-forecast.com/breaks/Praiada-Cal).

## Cor da água

Vista em miniaturas de vídeos reais, comprimidas e com luz variada. **São ponto de partida, não medição.**

| Praia | Aparência | Vídeos |
|---|---|---|
| Cidreira | Marrom-acinzentada (`#5f6061`); esverdeada e turva de perto com sol (`#868565`) | [píer, 2009](https://youtu.be/cdMmvpTQDC4), [plataforma, 2016](https://youtu.be/Db7uzIOIREE) |
| Torres, dia turvo | Marrom na parede da onda (`#483f2f` visto do alto), espuma bege | [Molhes](https://youtu.be/pYUGok-EXe4), [drone nos Molhes](https://youtu.be/Nj1hqwMUuhs) |
| Torres, dia limpo | Azul-escura (`#1a252b`) | [Molhes, jan/2026](https://youtu.be/VAgYTyVSB3o) |

Nenhuma das duas tem o turquesa do vídeo de referência.

## Cenário

**Torres**
- Molhes do rio Mampituba ao norte, prédios da cidade atrás da areia, morros de basalto e Guarita ao sul.
- Morro das Furnas: [42 m segundo a prefeitura](https://torres.rs.gov.br/dkwg); outras fontes dizem 48 m.
- [Ilha dos Lobos](https://en.wikipedia.org/wiki/Ilha_dos_Lobos): laje baixa (2 m de altura, 1,7 ha) a cerca de 2 km da costa, com onda gigante rara. O surfe lá é proibido; em novembro de 2026 [a liberação estava em estudo](https://www.jornaldocomercio.com/jornal-cidades/2026/11/1270629-estudo-analisa-liberacao-do-surf-de-ondas-gigantes-em-torres.html).

**Cidreira**
- Praia reta e aberta, sem morros. Plataforma de pesca sobre pilares, com construções de telhado em cima, visível no vídeo de 2009.
- Areia larga e clara, com carros na praia no vídeo de 2016.

## Ainda falta

- Declividade, bancos de areia e profundidade medidos nas duas praias.
- Comprimento e planta da plataforma de Cidreira e dos Molhes (dá para medir em imagem de satélite).
- A [dissertação da UFRGS sobre Cidreira](https://lume.ufrgs.br/bitstream/handle/10183/15995/000653782.pdf) deve ter parte disso, mas o site estava fora do ar em 22/12/2026.
- Assistir aos vídeos inteiros. Só miniaturas foram vistas.
- Fotos suas das praias seriam a melhor referência de cor.

## Quadros dos vídeos vistos para o jogo

Vistos como quadros espaçados, não como movimento contínuo.

| Onde | Parede | Crista | Espuma | Outros |
|---|---|---|---|---|
| Cidreira | `#343634` | `#58513d` | `#a8a599` | fora `#566c75`, areia molhada `#9a9da2` |
| Torres, Molhes | `#232e28` | `#ad7032`, âmbar contra o sol | `#b5b3a9` | água ao longe `#98bfc7` |
| Torres, Guarita | `#737069` | | `#caccc5` | rocha `#564e4f`, base avermelhada `#9d877f`, areia `#c4b49a` |

- **Cidreira do alto:** praia reta e muito larga, 3 a 4 linhas de espuma ao mesmo tempo, plataforma em T com casinhas de telhado vermelho, farol em espiral vermelha e branca, casas baixas atrás das dunas.
- **Guarita do alto:** enseada curva, torre de basalto na areia, paredão longo de topo verde, morro verde com laje de pedra no mar.

Fontes: [1](https://youtu.be/J_T52Lb2yPQ), [2](https://youtu.be/lvqfJRUWrCk), [3](https://youtu.be/ClHadpbUTcs), [4](https://youtu.be/Fx8e7UzVJX4), [5](https://youtu.be/cdMmvpTQDC4), [6](https://youtu.be/Db7uzIOIREE), [7](https://youtu.be/pYUGok-EXe4).
