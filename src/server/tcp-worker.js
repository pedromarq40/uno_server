import { parentPort as portaPrincipal } from "node:worker_threads"

portaPrincipal.on("message", ({ identificador, texto }) => {
  portaPrincipal.postMessage({ identificador, resposta: `Servidor recebeu: ${texto}` })
});
