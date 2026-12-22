# Surf Gaúcho

Jogo de surfe no navegador com dois modos: **Torres** (Praia da Guarita) e **Cidreira** (plataforma de pesca), no Rio Grande do Sul. Ondas, vento, cor da água e cenário partem de dados e vídeos reais das duas praias.

![Cidreira](docs/imagens/cidreira.jpg)

## Jogar

Precisa de [Node.js](https://nodejs.org) e de um navegador atual. Não há nada para instalar além disso.

```
npm start
```

Abra http://localhost:5173. A primeira abertura demora mais, porque a placa de vídeo prepara o mar.

| Tecla | Remando | Em pé |
|---|---|---|
| W ou ↑ | Ir para a praia e pegar a onda | Acelerar |
| S ou ↓ | Ir para fora | Frear |
| A D ou ← → | Ir para os lados | Virar |
| Espaço | | Saltar perto da crista |
| C / R / Esc | Câmera / voltar ao pico / pausa | |

Também aceita controle e toque. Mar, tempo e hora são sorteados, ou escolhidos na tela inicial. Em **Imagem**, "Automática" escolhe pela placa de vídeo.

## Como é feito

WebGL2 e JavaScript puros, sem biblioteca e sem etapa de compilação.

| Arquivo | Papel |
|---|---|
| `src/onda.js` | Forma e movimento das ondas, fundo do mar |
| `src/prancha.js` | Física da prancha, manobras, pontos |
| `src/clima.js` | Hora, sol, lua, chuva, temporal, vento, maresia |
| `src/mundo.js` | Cenário das duas praias |
| `src/surfista.js` | Corpo e prancha |
| `src/shaders.js`, `src/gl.js` | Desenho |
| `src/som.js` | Som gerado na hora |
| `src/jogo.js` | Junta tudo: câmera, comandos, telas, qualidade |

## Testar

- `npm test`: tamanho e intervalo das ondas contra os dados, forma do lábio e física da prancha.
- Com o jogo no ar, `http://localhost:5173/testes/paridade.html` confere se a onda desenhada é a mesma da física.
- `?teste=solto&piloto` deixa o jogo surfar sozinho.

## Documentos

[Referência](docs/referencia.md), [pesquisa das praias](docs/pesquisa.md), [decisões e o que falta](docs/proposta.md), [dados das ondas](dados/cenarios.json).

O [vídeo de referência](referencia/video-referencia.mp4) é de [Leo (@Leo_Elory)](https://x.com/Leo_Elory/status/2135137966590984366), guardado só para comparação. Mantenha o repositório privado ou tire o vídeo antes de abrir ao público.
