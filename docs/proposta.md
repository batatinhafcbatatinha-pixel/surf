# Decisões e o que falta

## Decidido

- **Navegador, sem Unreal e sem biblioteca** (WebGL2). A referência também roda no navegador.
- **Tamanho real das ondas.** Sem modo de onda gigante por enquanto.
- **Tempo, dia e noite aleatórios.** Um dia do jogo dura 18 minutos. No temporal o vento vira para sudoeste.
- **Torres é a Praia da Guarita**, por ser a mais reconhecível. Cidreira tem a plataforma em T e o farol em espiral.
- **A onda do desenho é a mesma da física**, conferida por teste.
- Na ressaca as ondas quebram a mais de 300 m da areia: é o que a altura delas pede num fundo tão raso.

## Medido no notebook (Intel HD, i5-4210U)

- Qualidade leve, janela de 1350 × 673: 30 quadros por segundo (mediana), com a imagem desenhada a 45% do tamanho. Antes da auditoria eram 35, medidos no mesmo dia. Havia outro programa pesado aberto nas duas medições.
- Qualidade alta: desenha sem erro, mas é para o desktop. Velocidade lá ainda não medida.
- Tempo dentro da espuma, com o piloto automático: de 17% a 29% em Torres e de 44% a 61% em Cidreira. Onda completa costuma durar de 4 a 20 s.
- Tubos de 0,3 a 1,2 s, raros, mais em Torres.

## Auditoria contra o vídeo

Depois disso, a pedido: o surfista nunca muda de lugar sozinho (nada, rema, fura onda e anda na areia), câmera atrás ou livre, guia de botões que minimiza e braços abertos na onda.

Um segundo agente comparou o jogo com a referência e listou 19 pontos. Feito: câmera, tubo, luz e corpo do surfista, apoio da prancha, espuma, respingos, ritmo da onda, lábio, cores, brilho, esteira, sombra, nuvens, Torres, borrão, temporal, horizonte e noite.

Ficou de fora, por contrariar as praias: onda gigante e água turquesa.

## Falta

- Jogar e medir no desktop; ajustar a sensação da prancha com alguém jogando.
- Ouvir o som: ele foi escrito, mas ninguém ouviu ainda.
- Cidreira em mar pequeno ainda passa 61% do tempo na espuma; a meta era 40%.
- No meio da espuma grossa a prancha ainda some às vezes.
- Banhistas ainda são blocos simples. O surfista não tem dedos nem rosto detalhado.
- Nuvens com volume de verdade, só para placa forte. As de hoje são uma aproximação plana.
- Respingos ainda cortam seco quando encostam na água.
- Medidas oficiais do fundo do mar e da plataforma de Cidreira. Os valores usados são estimativas pelas imagens.
