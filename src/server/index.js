import { criarServidorDaAplicacao, iniciarEscuta } from "./app-server.js";

const { servidorHttp } = criarServidorDaAplicacao();
const endereco = await iniciarEscuta(servidorHttp);
console.log(`UNO disponível em http://localhost:${endereco.port}`);
console.log(`WebSocket ativo em ws://localhost:${endereco.port}/ws`);

function encerrarServidor() {
  servidorHttp.close(() => process.exit(0));
}

process.on("SIGINT", encerrarServidor);
process.on("SIGTERM", encerrarServidor);
