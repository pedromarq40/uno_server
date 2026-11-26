import {
  createReadStream as criarFluxoDeLeitura,
  existsSync as existeSincrono,
  statSync as obterStatusSincrono,
} from "node:fs";
import { createServer as criarServidorHttp } from "node:http";
import {
  extname as obterExtensao,
  resolve as resolverCaminho,
  sep as separadorDeCaminho,
} from "node:path";
import { fileURLToPath as obterCaminhoDoArquivo } from "node:url";
import { WebSocketServer as ServidorWebSocket } from "ws";
import { GerenciadorDeJogos } from "../application/game-manager.js";
import { GerenciadorDeConexoes } from "../infrastructure/connection-manager.js";
import { CORES } from "../domain/card.js";

const DIRETORIO_PUBLICO = resolverCaminho(
  obterCaminhoDoArquivo(new URL("../../public/", import.meta.url)),
);
const TIPOS_MIME = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

export function criarServidorDaAplicacao() {
  const gerenciadorDeJogos = new GerenciadorDeJogos();
  const gerenciadorDeConexoes = new GerenciadorDeConexoes();
  const servidorHttp = criarServidorHttp((requisicao, resposta) => {
    const caminhoUrl = new URL(requisicao.url, "http://localhost").pathname;
    if (caminhoUrl === "/health") {
      resposta.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      resposta.end(JSON.stringify({ situacao: "ok", quantidadeSalas: gerenciadorDeJogos.salas.size }));
      return;
    }
    const caminhoRelativo =
      caminhoUrl === "/" ? "index.html" : decodeURIComponent(caminhoUrl.slice(1));
    const caminhoArquivo = resolverCaminho(DIRETORIO_PUBLICO, caminhoRelativo);
    if (
      !caminhoArquivo.startsWith(`${DIRETORIO_PUBLICO}${separadorDeCaminho}`) ||
      !existeSincrono(caminhoArquivo) ||
      !obterStatusSincrono(caminhoArquivo).isFile()
    ) {
      resposta.writeHead(404);
      resposta.end("Não encontrado");
      return;
    }
    resposta.writeHead(200, {
      "content-type": TIPOS_MIME[obterExtensao(caminhoArquivo)] ?? "application/octet-stream",
      "x-content-type-options": "nosniff",
    });
    criarFluxoDeLeitura(caminhoArquivo).pipe(resposta);
  });
  const servidorWebSocket = new ServidorWebSocket({
    server: servidorHttp,
    path: "/ws",
    maxPayload: 16 * 1024,
  });

  servidorWebSocket.on("connection", (conexao) => {
    const idConexao = gerenciadorDeConexoes.registrar(conexao);
    conexao.on("message", (mensagemBruta) => {
      let mensagem;
      try {
        mensagem = JSON.parse(mensagemBruta.toString());
      } catch {
        gerenciadorDeConexoes.enviar(idConexao, {
          tipo: "ERRO",
          mensagem: "Mensagem JSON inválida.",
        });
        return;
      }
      if (!mensagem || typeof mensagem !== "object" || Array.isArray(mensagem)) {
        gerenciadorDeConexoes.enviar(idConexao, {
          tipo: "ERRO",
          mensagem: "A mensagem deve ser um objeto JSON.",
        });
        return;
      }
      try {
        tratarMensagem(mensagem, idConexao, gerenciadorDeConexoes, gerenciadorDeJogos);
      } catch (erro) {
        gerenciadorDeConexoes.enviar(idConexao, {
          tipo: "ERRO",
          mensagem: erro instanceof Error ? erro.message : "Não foi possível processar a solicitação.",
        });
      }
    });
    conexao.on("close", () => {
      const sala = gerenciadorDeJogos.desconectarJogador(idConexao);
      gerenciadorDeConexoes.remover(idConexao);
      if (sala) gerenciadorDeConexoes.divulgarEstadoDaSala(sala);
    });
    conexao.on("error", (erro) => {
      console.error(`WebSocket ${idConexao}: ${erro.message}`);
    });
  });

  return { servidorHttp, servidorWebSocket, gerenciadorDeJogos };
}

function tratarMensagem(mensagem, idConexao, gerenciadorDeConexoes, gerenciadorDeJogos) {
  if (typeof mensagem.tipo !== "string") throw new Error("Campo obrigatório ausente: tipo.");
  const vinculo = gerenciadorDeJogos.localizarJogador(idConexao);

  if (mensagem.tipo === "CRIAR_SALA") {
    if (vinculo) throw new Error("Você já está em uma sala.");
    const { sala } = gerenciadorDeJogos.criarSala(mensagem.nome, idConexao);
    gerenciadorDeConexoes.divulgarEstadoDaSala(sala);
    return;
  }

  if (mensagem.tipo === "ENTRAR_SALA") {
    if (vinculo) throw new Error("Você já está em uma sala.");
    const { sala } = gerenciadorDeJogos.entrarNaSala(mensagem.codigoSala, mensagem.nome, idConexao);
    gerenciadorDeConexoes.divulgarEstadoDaSala(sala);
    return;
  }

  if (!vinculo) throw new Error("Crie ou entre em uma sala antes de enviar ações.");
  const { sala, jogador } = vinculo;

  if (mensagem.tipo === "SAIR_SALA") {
    const salaAtualizada = gerenciadorDeJogos.desconectarJogador(idConexao);
    gerenciadorDeConexoes.enviar(idConexao, { tipo: "SAIU_SALA" });
    if (salaAtualizada) gerenciadorDeConexoes.divulgarEstadoDaSala(salaAtualizada);
    return;
  }

  if (mensagem.tipo === "INICIAR_PARTIDA") {
    gerenciadorDeJogos.iniciarPartida(sala.codigoSala, jogador.identificador);
  } else {
    if (!sala.jogo) throw new Error("A partida ainda não começou.");
    if (mensagem.tipo === "JOGAR_CARTA") {
      sala.jogo.jogarCarta(jogador.identificador, mensagem.identificadorCarta, mensagem.cor);
    } else if (mensagem.tipo === "COMPRAR_CARTA") {
      sala.jogo.comprarCarta(jogador.identificador);
    } else {
      throw new Error(`Tipo de mensagem desconhecido: ${mensagem.tipo}.`);
    }
  }

  gerenciadorDeConexoes.divulgarEstadoDaSala(sala);
}

export function iniciarEscuta(servidor, porta = Number(process.env.PORT ?? 3000), endereco = process.env.HOST ?? "0.0.0.0") {
  return new Promise((resolverEscuta, rejeitar) => {
    servidor.once("error", rejeitar);
    servidor.listen(porta, endereco, () => {
      servidor.removeListener("error", rejeitar);
      resolverEscuta(servidor.address());
    });
  });
}

export { CORES };
