# UNO Multiplayer

Jogo UNO para 2 a 4 jogadores em navegador. O servidor Node.js mantém o estado oficial de cada sala, valida as ações e distribui atualizações privadas/públicas via WebSocket. O projeto também inclui um servidor TCP com um Worker por cliente para demonstrar sockets e `worker_threads`.

## Interface

O front-end (`public/`) usa **Tailwind CSS** carregado por CDN: não há etapa de build, e as classes ficam em `public/index.html` e `public/client.js`. O navegador precisa de internet para carregar o Tailwind e as fontes.

## Requisitos

- Node.js 20 ou superior e npm.
- Navegador moderno com suporte a WebSocket.

## Executar

```bash
npm install
npm start
```

Abra <http://localhost:3000> em duas ou mais abas ou dispositivos na mesma rede. Crie uma sala na primeira aba, compartilhe o código e use **Entrar com código** nas outras. Quem criou a sala inicia quando houver pelo menos dois jogadores.

Para executar os testes:

```bash
npm test
```

Os comandos também estão disponíveis em português: `npm run iniciar` inicia a aplicação e `npm run testar` executa os testes.

O servidor experimental TCP fica em uma porta separada:

```bash
npm run tcp
# Em outro terminal:
npm run test:tcp
```

Os equivalentes em português são `npm run iniciar:tcp` e `npm run testar:tcp`. Consulte [`docs/instalacao-e-execucao.md`](docs/instalacao-e-execucao.md) para configuração, variáveis de ambiente e demonstrações, e [`docs/teste-em-maquinas-diferentes.md`](docs/teste-em-maquinas-diferentes.md) para testar entre computadores na mesma rede. Os demais documentos em `docs/` registram arquitetura, protocolo e regras do UNO.
