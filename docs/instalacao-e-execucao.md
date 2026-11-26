# Instalação, execução e demonstração

## Ambiente

1. Instale Node.js 20+ e npm.
2. Na raiz do projeto, instale a única dependência externa:

   ```bash
   npm install
   ```

3. Inicie o servidor HTTP/WebSocket:

   ```bash
   npm start
   ```

4. Acesse <http://localhost:3000>. O endpoint `/health` apresenta a situação do servidor e a quantidade de salas, por exemplo: `{"situacao":"ok","quantidadeSalas":0}`.

Para permitir conexões de outros dispositivos, execute em uma máquina alcançável na rede e acesse `http://IP_DA_MAQUINA:3000`. Libere a porta configurada no firewall. Variáveis opcionais: `PORT` (padrão `3000`) e `HOST` (padrão `0.0.0.0`).

## Partida com múltiplos clientes

Abra a página em duas ou mais abas/navegadores. Na primeira, crie a sala e compartilhe seu código; nas demais, selecione **Entrar com código**. O anfitrião inicia a partida. Jogue uma carta compatível com a cor/valor, compre uma carta na sua vez, ou escolha a cor ao jogar um coringa. Abra outra sala em um cliente adicional para verificar isolamento de estado.

## Servidor TCP e Workers

Em terminais separados:

```bash
npm run tcp
npm run test:tcp
```

O cliente de teste abre dois sockets simultaneamente. A porta TCP padrão é `4000`, alterável por `TCP_PORT`; `HOST` também pode ser configurado. O serviço cria um Worker para cada cliente, encaminha linhas JSON usando `postMessage()` e escreve a resposta de volta pelo socket.

Os comandos em português também estão disponíveis:

```bash
npm run iniciar:tcp
npm run testar:tcp
```

## Testes automatizados

```bash
npm test
```

Os testes cobrem composição do baralho e distribuição, mão privada, validações de turno/posse/combinação, efeitos de cartas, coringas, vitória, limite de sala, anfitrião e desconexão.

## Evidências da execução

As capturas abaixo foram feitas em dois clientes conectados à mesma sala. Elas demonstram o lobby, as mãos privadas ao iniciar e a atualização de turno após uma compra:

1. Sala com dois jogadores conectados:

   ![Sala com Ana e Bia conectadas](capturas/01-sala-com-dois-jogadores.png)

2. Partida iniciada na visão de Ana:

   ![Partida iniciada e mão privada de Ana](capturas/02-partida-iniciada-ana.png)

3. Após Ana comprar uma carta, a visão de Bia atualiza para indicar sua vez:

   ![Atualização sincronizada para Bia](capturas/03-atualizacao-da-vez-bia.png)
