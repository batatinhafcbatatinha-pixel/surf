# Proposta (aguardando aprovação)

## O que é

Jogo de surfe em terceira pessoa no navegador. A pessoa escolhe Torres ou Cidreira e o tamanho do mar (pequeno, típico, grande, ressaca), entra na onda e faz curvas, tubos e saltos.

## Caminhos considerados

| Caminho | A favor | Contra |
|---|---|---|
| **Navegador: TypeScript + Three.js, com onda e física próprias (recomendado)** | Mesmo tipo de tecnologia da referência, abre por link, leve de instalar | Água e tubo precisam ser escritos à mão |
| Navegador sem biblioteca nenhuma | Igual ao que o autor descreve | Refaz o básico (modelos, sombras) sem ganho visual |
| Unreal | Água e luz prontas | Pesado, só no desktop, e a água pronta não faz tubo surfável |

## Como funciona

- **Mar de fundo:** soma de ondas a partir de altura, período, direção e vento de `dados/cenarios.json`, chegando em séries.
- **Onda surfável:** superfície própria que cresce ao ficar raso, quebra de lado e projeta o lábio. A superfície desenhada e a da física são a mesma.
- **Prancha:** gravidade, sustentação, arrasto e borda na água. Velocidade vem de descer a parede.
- **Água:** cor e turbidez por praia, luz atravessando a crista, espuma que fica e some, névoa com o vento.
- **Torres:** ondas mais longas e fortes, Molhes, morros, Guarita e prédios.
- **Cidreira:** várias linhas de espuma, mar mexido pelo nordeste, água marrom, plataforma de pesca e praia reta.
- **Qualidade ajustável:** baixa para o notebook, alta para o desktop.

## Ordem

1. Uma onda que quebra e abre tubo, com câmera livre. É a parte mais difícil e decide o resto.
2. Prancha e física, com surfista simples.
3. Água, espuma, céu e luz no nível do vídeo, comparando quadro a quadro.
4. Surfista animado, manobras, câmera e gotas na lente.
5. Modo Torres e modo Cidreira.
6. Som, menus e ajuste de desempenho.

## Pronto quando

- Lado a lado com os quadros de `referencia/`, onda, luz e espuma não perdem para o vídeo.
- Altura, período, direção e vento de cada cenário batem com `cenarios.json`.
- Quem conhece as praias reconhece cada uma sem ler o nome.
- 60 quadros por segundo no desktop em 1080p, medidos.

## Em aberto

As ondas reais quebram com cerca de 1 a 4 m, bem menores que as do vídeo. Incluir também um modo de onda gigante na Ilha dos Lobos, em Torres?
