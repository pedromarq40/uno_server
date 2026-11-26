import net from "node:net"

const porta = Number(process.env.TCP_PORT ?? 4000)
const endereco = process.env.HOST ?? "127.0.0.1"
const clientes = ["Cliente de teste A", "Cliente de teste B"].map((mensagem) => {
  const conexao = net.createConnection({ host: endereco, port: porta })
  conexao.setEncoding("utf8")
  let trechoRecebido = ""
  conexao.on("connect", () => conexao.write(`${JSON.stringify({ mensagem })}\n`))
  conexao.on("data", (bloco) => {
    trechoRecebido += bloco
    const indiceQuebraLinha = trechoRecebido.indexOf("\n")
    if (indiceQuebraLinha !== -1) {
      console.log(`${mensagem}: ${trechoRecebido.slice(0, indiceQuebraLinha)}`)
      conexao.end()
    }
  });
  conexao.on("error", (erro) => {
    console.error(`${mensagem}: ${erro.message}`)
    process.exitCode = 1
  });
  return conexao
});

await Promise.all(
  clientes.map(
    (conexao) =>
      new Promise((resolve) => {
        conexao.on("close", resolve)
      }),
  ),
);
