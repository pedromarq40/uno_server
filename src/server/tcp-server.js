import net from "node:net"
import { Worker as Trabalhador } from "node:worker_threads"

const porta = Number(process.env.TCP_PORT ?? 4000)
const servidor = net.createServer((conexao) => {
  const identificadorCliente = `${conexao.remoteAddress}:${conexao.remotePort}`
  const trabalhador = new Trabalhador(new URL("./tcp-worker.js", import.meta.url))
  let trechoRecebido = ""
  let identificadorMensagem = 0
  const pendentes = new Map()

  console.log(`Cliente TCP conectado: ${identificadorCliente}`)
  conexao.setEncoding("utf8")
  conexao.on("data", (bloco) => {
    trechoRecebido += bloco
    if (trechoRecebido.length > 8192) {
      conexao.end(`${JSON.stringify({ erro: "A linha excede 8192 caracteres." })}\n`)
      return
    }
    let indiceQuebraLinha
    while ((indiceQuebraLinha = trechoRecebido.indexOf("\n")) !== -1) {
      const linha = trechoRecebido.slice(0, indiceQuebraLinha).trim()
      trechoRecebido = trechoRecebido.slice(indiceQuebraLinha + 1)
      if (!linha) continue
      let requisicao
      try {
        requisicao = JSON.parse(linha)
      } catch {
        conexao.write(`${JSON.stringify({ erro: "JSON inválido." })}\n`)
        continue;
      }
      if (typeof requisicao.mensagem !== "string" || requisicao.mensagem.length > 1000) {
        conexao.write(
          `${JSON.stringify({ erro: "Campo mensagem obrigatório (máximo de 1000 caracteres)." })}\n`,
        )
        continue
      }
      const identificador = ++identificadorMensagem;
      pendentes.set(identificador, true)
      trabalhador.postMessage({ identificador, texto: requisicao.mensagem })
    }
  });
  trabalhador.on("message", (resposta) => {
    if (pendentes.delete(resposta.identificador) && !conexao.destroyed) {
      conexao.write(`${JSON.stringify(resposta)}\n`)
    }
  });
  trabalhador.on("error", (erro) => {
    console.error(`Trabalhador TCP ${identificadorCliente}: ${erro.message}`);
    conexao.destroy(erro)
  });
  trabalhador.on("exit", (codigo) => {
    if (codigo !== 0 && !conexao.destroyed) {
      conexao.destroy(new Error(`Trabalhador encerrou com código ${codigo}.`))
    }
  });
  conexao.on("close", () => {
    console.log(`Cliente TCP desconectado: ${identificadorCliente}`)
    trabalhador
      .terminate()
      .catch((erro) => console.error(`Falha ao encerrar trabalhador: ${erro.message}`))
  });
  conexao.on("error", (erro) => console.error(`Conexão TCP ${identificadorCliente}: ${erro.message}`));
});

servidor.on("error", (erro) => {
  console.error(`Servidor TCP: ${erro.message}`)
  process.exitCode = 1
});
servidor.listen(porta, process.env.HOST ?? "0.0.0.0", () => {
  console.log(`Servidor TCP com trabalhador por cliente em ${servidor.address().address}:${porta}`)
});
