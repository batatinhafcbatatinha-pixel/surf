# Surf Gaúcho

Jogo de surfe no navegador com dois modos: **Torres** (Praia da Guarita) e **Cidreira** (plataforma de pesca), no Rio Grande do Sul. Ondas, vento, cor da água e cenário partem de dados e vídeos reais das duas praias.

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
| Q | | Deitar na prancha e sair da onda |
| C | Câmera atrás do surfista ou livre (clique na tela e mexa o mouse; a roda aproxima) | igual |
| V | Ângulos de filmagem | igual |
| R / H / Esc | Ir para o pico / guia de botões / pausa | igual |
| B | Ir para a beira da praia | igual |
| I | Em Torres, ir para a Ilha dos Lobos | igual |

O jogo não muda o surfista de lugar sozinho: depois de um caldo ou de chegar à areia, dá para voltar remando e andando, ou apertar R.

No celular, jogue com a tela deitada: alavanca à esquerda, Furar ou Saltar, Deitar, câmera e Ir ao pico à direita. Com a câmera livre, arraste para girar e use a pinça para aproximar.

As **guaritas de salva-vidas**, os quiosques e o aluguel de cadeiras seguem fotos das duas praias. Na Guarita, o lugar da guarita e do quiosque veio do Street View; os outros lugares são aproximados.

**Gente na praia** vai de Ninguém a Carnaval. Quanto mais cheia, mais pesa: em computador fraco, use Pouca ou Média.

Em Torres, a **Ilha dos Lobos** fica no lugar e no tamanho reais (OpenStreetMap), a cerca de 3 km da Guarita. Dá para ir remando, em uns 27 minutos, ou escolher "Começar em" na tela inicial. Os lobos-marinhos variam de quantidade a cada partida. No jogo dá para subir nas pedras e chegar perto deles; na vida real, o desembarque é proibido.

Também aceita controle. Mar, tempo e hora são sorteados, ou escolhidos na tela inicial. Em **Imagem**, "Automática" escolhe pela placa de vídeo.

## Como é feito

WebGL2 e JavaScript puros, sem biblioteca e sem etapa de compilação.

| Arquivo | Papel |
|---|---|
| `src/onda.js` | Forma e movimento das ondas, fundo do mar |
| `src/prancha.js` | Física da prancha, manobras, pontos |
| `src/clima.js` | Hora, sol, lua, chuva, temporal, vento, maresia |
| `src/mundo.js` | Cenário das duas praias |
| `src/ilha.js` | Ilha dos Lobos e os lobos-marinhos |
| `src/surfista.js`, `src/gente.js` | Corpo, poses e prancha |
| `src/praia.js` | Guaritas, quiosques e aluguel de cadeiras |
| `src/multidao.js` | Banhistas, surfistas e guarda-sóis |
| `ferramentas/corpo.py` | Gera `dados/corpo.bin`, `dados/pele.*` e os cabelos a partir do MakeHuman |
| `ferramentas/gente3d.py` | Dá esqueleto aos banhistas com textura e gera `dados/gente3d.bin` |
| `src/shaders.js`, `src/gl.js` | Desenho |
| `src/som.js` | Som gerado na hora |
| `src/jogo.js` | Junta tudo: câmera, comandos, telas, qualidade |

## Testar

- `npm test`: tamanho e intervalo das ondas contra os dados, forma do lábio e física da prancha.
- Com o jogo no ar, `http://localhost:5173/testes/paridade.html` confere se a onda desenhada é a mesma da física.
- `?teste=solto&piloto` deixa o jogo surfar sozinho.

## Créditos

Os corpos das pessoas partem do [MakeHuman](https://github.com/makehumancommunity/makehuman) (dados em domínio público, CC0). As peles e os cabelos de perto também são do acervo CC0 do MakeHuman, obtidos pelo [HumanGen Web](https://github.com/NastyFFM/HumanGenWeb). Cinco banhistas com textura (`dados/gente3d.*` e `dados/gente_*.jpg`) foram gerados por IA com a [Tripo](https://www.tripo3d.ai); não retratam pessoas reais, e a licença deles para uso comercial ainda precisa ser confirmada. A posição e o contorno da ilha vêm do [OpenStreetMap](https://www.openstreetmap.org/copyright), © colaboradores do OpenStreetMap.

## Documentos

[Referência](docs/referencia.md), [pesquisa das praias](docs/pesquisa.md), [decisões e o que falta](docs/proposta.md), [dados das ondas](dados/cenarios.json).

O jogo foi inspirado num [vídeo de Leo (@Leo_Elory)](https://x.com/Leo_Elory/status/2135137966590984366). O vídeo é dele e não está neste repositório.

O que vem depois está em [docs/futuro.md](docs/futuro.md).
