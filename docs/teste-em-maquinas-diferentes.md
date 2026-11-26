# Testar o UNO em máquinas diferentes

Este guia configura uma máquina como servidor e outra como cliente. Para o teste mais simples, ambas devem estar conectadas à mesma rede local (Wi-Fi ou Ethernet).

## 1. Preparar a máquina que hospedará o jogo

Instale o [Node.js 20 ou superior](https://nodejs.org/) e, na pasta do projeto, execute:

```bash
npm install
npm start
```

O servidor deve informar que o UNO está disponível na porta `3000`. Por padrão, ele aceita conexões da rede (`0.0.0.0`). Mantenha esse terminal aberto enquanto a partida estiver em andamento.

## 2. Descobrir o IP local do servidor

Use o endereço IPv4 da interface conectada à rede que as duas máquinas compartilham:

- **Linux:** `hostname -I` ou `ip addr`
- **Windows:** `ipconfig` e procure o endereço IPv4 do adaptador Wi-Fi/Ethernet
- **macOS:** `ipconfig getifaddr en0` (em algumas configurações, a interface pode ter outro nome)

Um endereço local costuma ser parecido com `192.168.1.25` ou `10.0.0.12`. Use o IP da rede local, não `localhost`, `127.0.0.1` nem o IP público.

## 3. Permitir acesso na porta 3000

Se o firewall da máquina servidora bloquear conexões, permita conexões TCP de entrada na porta `3000`. Restrinja a regra à rede privada/local sempre que possível.

No Ubuntu com UFW:

```bash
sudo ufw allow 3000/tcp
```

No Windows, crie uma regra de entrada para TCP/porta `3000` no Firewall do Windows, limitada ao perfil **Privado**. Em redes corporativas ou escolares, as regras podem ser administradas pelo responsável pela rede.

## 4. Acessar pela segunda máquina

Na segunda máquina, abra um navegador e acesse o endereço do servidor, substituindo o exemplo pelo IP encontrado:

```text
http://192.168.1.25:3000
```

Para confirmar que o navegador alcança o servidor, também é possível abrir:

```text
http://192.168.1.25:3000/health
```

Uma resposta semelhante a `{"situacao":"ok","quantidadeSalas":0}` indica que o servidor está acessível.

## 5. Criar e entrar na partida

1. Na primeira máquina, escolha **Criar sala** e informe um nome.
2. Na segunda máquina, abra **Entrar com código**, informe outro nome e digite o código da sala.
3. Quando os dois jogadores aparecerem no lobby, o anfitrião seleciona **Iniciar partida**.
4. Repita o acesso em outra aba ou dispositivo para testar até quatro jogadores.

As mãos são privadas por jogador; o servidor envia a cada navegador somente as cartas daquele participante.

## Solução de problemas

- **A página não abre:** confirme que `npm start` continua em execução e que o IP/porta estão corretos.
- **`/health` não responde:** verifique o firewall e confirme que as máquinas estão na mesma rede. Redes de convidados podem bloquear a comunicação entre dispositivos.
- **Abre no servidor, mas não no cliente:** `localhost` funciona apenas na própria máquina. No outro dispositivo, use o IP local do servidor.
- **IP mudou:** consulte novamente o endereço IPv4 e atualize a URL no navegador.
- **Rede de escola/empresa:** isolamento de dispositivos ou regras de firewall podem impedir o teste; solicite liberação ao administrador da rede.

Este procedimento é para uma rede local confiável. Não configure encaminhamento de porta no roteador nem exponha o servidor diretamente à internet; para acesso externo, use hospedagem apropriada com HTTPS/WSS.
