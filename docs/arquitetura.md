# Arquitetura

## Componentes e responsabilidades

```mermaid
flowchart LR
  B1[Navegador jogador 1] <-->|WebSocket JSON| GC[GerenciadorDeConexoes]
  B2[Navegador jogador N] <-->|WebSocket JSON| GC
  GC <--> HTTP[Servidor HTTP / WebSocket]
  HTTP --> GJ[GerenciadorDeJogos]
  GJ --> R1[Sala / JogoUno A]
  GJ --> R2[Sala / JogoUno B]
  R1 --> D1[Baralho, Jogador e regras]
  R2 --> D2[Baralho, Jogador e regras]
  TCP[Clientes TCP] <-->|TCP newline JSON| NET[Servidor node:net]
  NET --> W[Worker por conexão]
```

- **Cliente (`public/`)**: coleta nome/código, envia comandos e apresenta a visão recebida. Não decide se uma jogada é válida nem envia o estado da mão como autoridade.
- **Servidor HTTP (`src/server/app-server.js`)**: publica os arquivos estáticos, aceita a conexão persistente `/ws`, desserializa e encaminha mensagens e trata erros.
- **GerenciadorDeConexoes**: associa sockets a identificadores de conexão e envia uma visão individual a cada participante. A mão completa só é incluída na mensagem destinada ao próprio jogador.
- **GerenciadorDeJogos**: cria/localiza salas, aplica limites, associa conexões e controla saída/desconexão.
- **JogoUno**: mantém baralho, descarte, turno, sentido, cor ativa e vencedor; valida jogadas e aplica efeitos.
- **Jogador / cartas**: representam participantes e cartas. O estado é mantido em memória; não há banco de dados persistente.
- **Servidor TCP didático**: usa `node:net` e inicia um `worker_threads.Worker` para cada socket recebido. É um exemplo separado do servidor do jogo.

## Fluxo de uma ação

1. A interface serializa o comando como JSON e o envia pelo WebSocket persistente.
2. O servidor valida o JSON e o campo `tipo`, identifica o jogador pela conexão (não por um identificador fornecido pelo navegador) e localiza sua sala.
3. `JogoUno` confere turno, posse da carta, compatibilidade e efeitos.
4. Se válido, o servidor altera o estado uma única vez e `GerenciadorDeConexoes` envia a cada participante a atualização apropriada: mão privada do próprio jogador, contagens das mãos alheias e descarte público.
5. Se inválido, o solicitante recebe `ERRO`; o estado não é alterado.

WebSocket foi escolhido para atualizações bidirecionais imediatas sem polling. HTTP continua sendo usado para servir a interface e health check. O serviço TCP independente demonstra estabelecimento de sockets, mensagens delimitadas por newline e Workers; no jogo, o Event Loop do Node.js multiplexa conexões WebSocket e a lógica pequena de uma jogada é síncrona. Workers por conexão têm custo alto de memória e inicialização; produção favoreceria Event Loop para I/O e um pool limitado de Workers apenas para computação intensiva.

## Concorrência e isolamento

O Event Loop processa callbacks de sockets, serialmente no thread principal, evitando duas alterações simultâneas da mesma partida. Cada sala possui instância e estado próprios em `GerenciadorDeJogos`; mensagens são distribuídas somente aos jogadores daquela sala. O TCP experimental usa as APIs `postMessage`/`parentPort` e encerra o trabalhador ao fechar o socket.

O estado é volátil: reiniciar o processo encerra as salas. Para execução distribuída ou persistência, seria necessário um armazenamento compartilhado e coordenação de turnos, fora do escopo atual.

## Modelo de classes

```mermaid
classDiagram
  class GerenciadorDeJogos {
    +salas: Map
    +criarSala(nome, idConexao)
    +entrarNaSala(codigoSala, nome, idConexao)
    +iniciarPartida(codigoSala, idJogador)
    +desconectarJogador(idConexao)
  }
  class JogoUno {
    +jogadores: Jogador[]
    +baralhoCompra: Carta[]
    +pilhaDescarte: Carta[]
    +indiceJogadorAtual: number
    +jogarCarta(idJogador, idCarta, cor)
    +comprarCarta(idJogador)
    +obterEstadoPublico(idVisualizador)
  }
  class Jogador {
    +identificador: string
    +nome: string
    +idConexao: string
    +mao: Carta[]
    +conectado: boolean
  }
  class GerenciadorDeConexoes {
    +conexoes: Map
    +registrar(conexao)
    +enviar(idConexao, mensagem)
    +divulgarEstadoDaSala(sala)
  }
  class Carta {
    +identificador: string
    +cor: string
    +valor: string
    +tipo: string
  }
  GerenciadorDeJogos "1" o-- "*" JogoUno : sala
  JogoUno "1" o-- "2..4" Jogador : participantes
  Jogador "1" o-- "*" Carta : mão
  JogoUno o-- "*" Carta : baralho e descarte
  GerenciadorDeConexoes --> Jogador : conexão associada
```

As classes separam identidade e mão (`Jogador`), regras e estado (`JogoUno`), ciclo de vida das salas (`GerenciadorDeJogos`) e transporte (`GerenciadorDeConexoes`), aplicando encapsulamento e responsabilidade única.
