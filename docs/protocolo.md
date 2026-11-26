# Protocolo de mensagens

As mensagens do jogo são objetos JSON UTF-8 enviados pelo WebSocket `/ws`. O campo `tipo` identifica cada solicitação ou notificação. O servidor reconhece o jogador pela conexão, valida os campos e as regras da partida. Solicitações malformadas, operações fora de contexto, campos inválidos ou tipos desconhecidos retornam `ERRO`, sem alterar o estado.

| Tipo | Direção | Campos obrigatórios | Resultado |
|---|---|---|---|
| `CRIAR_SALA` | cliente → servidor | `nome: string` (1–20 caracteres) | Cria a sala e define o anfitrião. |
| `ENTRAR_SALA` | cliente → servidor | `nome: string`, `codigoSala: string` | Entra em uma sala aberta, até 4 jogadores. |
| `INICIAR_PARTIDA` | cliente → servidor | nenhum | O anfitrião inicia com 2–4 jogadores. |
| `JOGAR_CARTA` | cliente → servidor | `identificadorCarta: string`; `cor: string` apenas para coringa | Valida posse, turno, combinação e cor. |
| `COMPRAR_CARTA` | cliente → servidor | nenhum | Compra uma carta e encerra o turno. |
| `SAIR_SALA` | cliente → servidor | nenhum | Sai; em partida ativa, a desconexão encerra a partida. |
| `ESTADO` | servidor → sala | `estado: object` | Estado da sala/partida, personalizado por jogador. |
| `ERRO` | servidor → solicitante | `mensagem: string` | Informa que a solicitação foi rejeitada. |
| `SAIU_SALA` | servidor → solicitante | nenhum | Confirma a saída voluntária. |

## Campos de `ESTADO`

O estado inclui `codigoSala`, `situacao` (`aguardando`, `em_andamento`, `encerrada`), `jogadores`, `cartaTopo`, `corAtiva`, `sentido`, `idJogadorAtual`, `idVencedor`, `ultimaAcao` e `quantidadeBaralho`. Cada jogador tem `identificador`, `nome`, `quantidadeCartas`, `conectado`, `ehAtual` e `ehVoce`; somente o jogador destinatário recebe `mao`, com suas próprias cartas. No lobby, a lista também contém `ehAnfitriao`.

Uma carta é `{ identificador, cor, valor, tipo }`. `cor` pode ser `vermelho`, `amarelo`, `verde`, `azul` ou `null` para coringa. Valores numéricos são strings `"0"`–`"9"`; ações usam `pular`, `inverter`, `comprar2`, `coringa` e `coringa4`. Os tipos são `numero`, `pular`, `inverter`, `compra`, `coringa` e `coringaCompra`.

## Exemplos

```json
{"tipo":"CRIAR_SALA","nome":"Ana"}
{"tipo":"ENTRAR_SALA","nome":"Bia","codigoSala":"A1B2C3"}
{"tipo":"JOGAR_CARTA","identificadorCarta":"c18"}
{"tipo":"JOGAR_CARTA","identificadorCarta":"c101","cor":"verde"}
{"tipo":"ERRO","mensagem":"Ainda não é a sua vez."}
```

## Transporte TCP de demonstração

O serviço TCP opcional usa uma mensagem JSON por linha, independente do protocolo do jogo:

```json
{"mensagem":"olá"}
```

A resposta contém `identificador` e `resposta`. JSON malformado e campos `mensagem` ausentes ou maiores que 1000 caracteres retornam `{ "erro": "..." }`. O limite de linha é 8192 caracteres. Cada conexão tem um trabalhador independente; desconexões e erros são registrados no servidor.
