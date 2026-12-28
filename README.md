# Surf Gaúcho

Jogo de surfe no navegador com dez praias, a principal de cada cidade e algumas a mais: **Torres** (Praia Grande e Praia da Cal), **Cidreira** (plataforma de pesca) e **Capão da Canoa**, no Rio Grande do Sul; **Garopaba** (Praia Central e Ferrugem), **Imbituba** (Praia do Rosa), **Florianópolis** (Ingleses e Joaquina) e **Balneário Camboriú**, em Santa Catarina. No menu, cada cidade é um cartão: as setas, ou arrastar o dedo, trocam a praia, e o recorde dela aparece no meio. Ondas, vento, cor da água e cenário partem de dados reais de cada lugar.

![Cidreira](docs/imagens/cidreira.jpg)

## Jogar

No navegador, sem instalar: https://batatinhafcbatatinha-pixel.github.io/surf/

Ou no seu computador:

Precisa de [Node.js](https://nodejs.org) e de um navegador atual. Não há nada para instalar além disso.

```
npm start
```

Abra http://localhost:5173. A primeira abertura demora mais, porque a placa de vídeo prepara o mar.

| Tecla | Remando ou andando | Em pé na onda |
|---|---|---|
| W ou ↑ | Ir em frente. Com a onda chegando por trás, pega a onda | Acelerar |
| A D ou ← → | Virar | Virar |
| S ou ↓ | Dar meia-volta | Frear |
| Espaço | Furar a onda | Saltar perto da crista |
| Shift | Correr (a pé, na areia e no raso) | |
| Q | | Deitar na prancha e sair da onda |
| C | Câmera atrás do surfista ou livre (clique na tela e mexa o mouse; a roda aproxima) | igual |
| V | Ângulos de filmagem | igual |
| R / H / Esc ou P | Ir para o pico / guia de botões / pausa | igual |
| B | Ir para a beira da praia | igual |
| I | Em Torres, ir para a Ilha dos Lobos | igual |

O jogo não muda o surfista de lugar sozinho: depois de um caldo ou de chegar à areia, dá para voltar remando e andando, ou apertar R.

No celular, jogue com a tela deitada: alavanca à esquerda; Furar, Deitar e Câmera à direita. Em pé na onda, Furar vira Saltar, que acende em vermelho quando a prancha está alta o bastante na parede. A pé, a alavanca empurrada até a borda faz correr. O botão Câmera alterna os ângulos (atrás, livre, da onda, da areia e de frente); com a câmera livre, arraste para girar e use a pinça para aproximar. Ir ao pico, Ir para a areia e a Ilha dos Lobos ficam no menu de pausa (II).

As dicas embaixo da tela avisam quando remar: elas olham como a próxima onda vai estar quando chegar até você e pedem para chegar mais perto da praia ou ir para o fundo quando for o caso. Em **Velocidade do nado**, na tela inicial e na pausa, dá para remar de Lenta a Turbo; o padrão é Rápida. No PC, o aviso "Espaço: saltar" no canto acende quando dá para saltar. Em dia de mar quase flat (Garopaba e Camboriú com onda pequena), as ondas são miúdas como na vida real: a prancha pega remando forte, perto da praia, e a dica avisa.

As **guaritas de salva-vidas**, os quiosques e o aluguel de cadeiras seguem fotos das duas praias. Na Praia da Cal, o lugar da guarita e do quiosque veio do Street View; os outros lugares são aproximados.

**Gente na praia** vai de Ninguém a Carnaval. Quanto mais cheia, mais pesa. A quantidade também acompanha a Imagem: na Leve aparece cerca de um sexto das pessoas e na Média pouco menos da metade, e a Automática tira gente sozinha se o jogo ficar lento. Cada praia lota do seu jeito, a partir de fotos de Carnaval e Ano-Novo: fileiras de guarda-sol alugado em Camboriú, Joaquina e Capão, tendas sanfonadas em Capão, barracas de praia no RS, gente concentrada perto do centro na Ferrugem e no Rosa. Tem vôlei, frescobol, altinha, bocha, crianças de boia e de pranchinha, e ambulantes de picolé, sorvete, churipan, queijo coalho, castanha, canga e chapéu. O som da praia muda com o que está perto: conversa, pagode numa caixinha de som e a batida da bola.

Em Torres, a **Ilha dos Lobos** fica no lugar e no tamanho reais (OpenStreetMap): a 1,9 km bem em frente à Praia Grande e a cerca de 3 km da Praia da Cal. Praia Grande e Praia da Cal são o mesmo mar: nadando, dá para ir de uma à outra contornando o Morro do Farol, ou ir até a ilha e voltar para qualquer uma das duas; o jogo troca de praia sozinho no meio do caminho. Na Praia Grande também estão, nos lugares do mapa, as lajes de basalto do canto sul, o Farol de Torres e os Molhes do Mampituba. Dá para ir remando (uns 27 minutos na velocidade Normal, uns 22 na Rápida), ir pela pausa, ou escolher "Começar em" na tela inicial. Os lobos-marinhos variam de quantidade a cada partida. No jogo dá para subir nas pedras e chegar perto deles; na vida real, o desembarque é proibido.

Também aceita controle. Mar, tempo e hora são sorteados, ou escolhidos na tela inicial; uma hora do jogo passa em 3 minutos. A Imagem também troca na pausa. Em **Imagem**, "Automática" escolhe pela placa de vídeo.

### Praias novas

Nas seis praias novas, o tamanho e o intervalo das ondas e o vento vêm das mesmas séries de 2023 a 2025 da Open-Meteo usadas em Torres e Cidreira. A onda de cada hora é descontada pela proteção dos morros, medida no relevo real: por isso Garopaba e Camboriú, que são baías abrigadas, têm mar bem mais calmo. A curva da beira segue o contorno do OpenStreetMap, e os morros vêm do relevo SRTM. Em Camboriú, os prédios com altura no OpenStreetMap estão no lugar real; em Capão, as guaritas também. A profundidade do fundo, a largura da areia, a cor da água e o tamanho das cidades são estimativas, ainda sem conferir em vídeo.

## Como é feito

WebGL2 e JavaScript puros, sem biblioteca e sem etapa de compilação.

| Arquivo | Papel |
|---|---|
| `src/onda.js` | Forma e movimento das ondas, fundo do mar |
| `src/prancha.js` | Física da prancha, manobras, pontos |
| `src/clima.js` | Hora, sol, lua, chuva, temporal, vento, maresia |
| `src/mundo.js` | Cenário das praias |
| `src/lugares.js` | O que muda de uma praia para outra: areia, gente, cidade e morros reais |
| `ferramentas/praias.py` | Gera `dados/praias.json` e `dados/relevo_*.png` (curva da beira, morros, prédios, guaritas e proteção contra as ondas) |
| `src/ilha.js` | Ilha dos Lobos e os lobos-marinhos |
| `src/surfista.js`, `src/gente.js` | Corpo, poses e prancha |
| `src/praia.js` | Guaritas, quiosques e aluguel de cadeiras |
| `src/multidao.js` | Banhistas, surfistas e guarda-sóis |
| `src/coisas.js` | Carga dos ambulantes, bolas, raquetes, boias e pranchinhas |
| `ferramentas/corpo.py` | Gera `dados/corpo.bin`, `dados/pele.*` e os cabelos a partir do MakeHuman |
| `ferramentas/gente3d.py` | Dá esqueleto aos banhistas com textura e gera `dados/gente3d.bin` |
| `src/shaders.js`, `src/gl.js` | Desenho |
| `src/som.js`, `sons/` | Som: ondas e bolas gravadas; vozes, pagode, vento e chuva gerados na hora |
| `src/jogo.js` | Junta tudo: câmera, comandos, telas, qualidade |

## Testar

- `npm test`: tamanho e intervalo das ondas contra os dados, forma do lábio e física da prancha.
- Com o jogo no ar, `http://localhost:5173/testes/paridade.html` confere se a onda desenhada é a mesma da física.
- `?teste=solto&piloto` deixa o jogo surfar sozinho.

## Créditos

Os corpos das pessoas partem do [MakeHuman](https://github.com/makehumancommunity/makehuman) (dados em domínio público, CC0). As peles e os cabelos de perto também são do acervo CC0 do MakeHuman, obtidos pelo [HumanGen Web](https://github.com/NastyFFM/HumanGenWeb). Cinco banhistas com textura (`dados/gente3d.*` e `dados/gente_*.jpg`) foram gerados por IA com a [Tripo](https://www.tripo3d.ai); não retratam pessoas reais, e a licença deles para uso comercial ainda precisa ser confirmada. A posição e o contorno da ilha, a beira das praias novas, os prédios de Camboriú e as guaritas de Capão vêm do [OpenStreetMap](https://www.openstreetmap.org/copyright), © colaboradores do OpenStreetMap. Os sons de onda e de bola são gravações CC0 do [OpenGameArt](https://opengameart.org) (lista em [sons/LEIAME.md](sons/LEIAME.md)). O relevo dos morros vem dos [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) da AWS (SRTM e outras fontes públicas).

## Documentos

[Referência](docs/referencia.md), [pesquisa das praias](docs/pesquisa.md), [decisões e o que falta](docs/proposta.md), [dados das ondas](dados/cenarios.json).

O jogo foi inspirado num [vídeo de Leo (@Leo_Elory)](https://x.com/Leo_Elory/status/2135137966590984366). O vídeo é dele e não está neste repositório.

O que vem depois está em [docs/futuro.md](docs/futuro.md).
