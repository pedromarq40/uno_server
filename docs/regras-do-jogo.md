# Regras e funcionamento do UNO

## Modalidade

- De 2 a 4 jogadores por sala; a sala aceita participantes apenas antes de começar.
- O anfitrião é quem cria a sala e pode iniciar a partida quando houver pelo menos 2 participantes.
- Cada jogador recebe 7 cartas. A pilha inicial de descarte começa com uma carta numérica.
- O servidor embaralha o baralho padrão de 108 cartas e controla todas as mãos. A interface recebe a mão completa somente do próprio jogador.
- A partida termina quando alguém joga sua última carta.

## Baralho e jogadas

O baralho tem quatro cores (vermelho, amarelo, verde e azul), números de 0 a 9, duas cartas de cada ação colorida (`pular`, `inverter`, `comprar2`) e quatro de cada coringa (`coringa`, `coringa4`). Uma carta numérica ou de ação pode ser jogada quando sua cor coincide com a cor ativa ou seu valor coincide com o topo do descarte. Coringas podem ser jogados em qualquer turno permitido e definem a cor ativa.

`coringa4` só pode ser jogado se o jogador não tiver nenhuma carta da cor ativa. `pular` pula o próximo participante; `inverter` muda o sentido (com 2 participantes funciona como pular a vez adversária); `comprar2` e `coringa4` fazem o próximo jogador comprar 2 ou 4 cartas e perder a vez. Acumular penalidades não é permitido. Comprar carta consome o turno; não há jogada adicional com a carta recém-comprada.

Quando a mão passa a uma carta, o servidor registra automaticamente o anúncio de UNO. Ao esgotar o monte, o descarte (exceto a carta do topo) é embaralhado e reutilizado.

## Salas e desconexões

Uma sala suporta até 4 jogadores; tentativas de entrada repetida pela mesma conexão são recusadas, assim como entrada após o início. Ao sair voluntariamente, o jogador é removido. Se alguém desconectar durante a partida, a partida é encerrada e os demais recebem a atualização. Uma sala vazia é removida; se o anfitrião sair do lobby, o próximo participante torna-se anfitrião.

Cada regra é conferida no servidor. Jogadas fora do turno, cartas não pertencentes à mão, combinação inválida, cor inválida e coringas `coringa4` inelegíveis são rejeitados sem mudar o estado.
