import { randomUUID as gerarUUID } from "node:crypto";
import { WebSocket as ConexaoWebSocket } from "ws";

export class GerenciadorDeConexoes {
  constructor() {
    this.conexoes = new Map();
  }

  registrar(conexao) {
    const idConexao = gerarUUID();
    this.conexoes.set(idConexao, conexao);
    return idConexao;
  }

  remover(idConexao) {
    this.conexoes.delete(idConexao);
  }

  enviar(idConexao, mensagem) {
    const conexao = this.conexoes.get(idConexao);
    if (conexao?.readyState === ConexaoWebSocket.OPEN) {
      conexao.send(JSON.stringify(mensagem));
      return true;
    }
    return false;
  }

  divulgarEstadoDaSala(sala) {
    for (const jogador of sala.jogadores) {
      const estado = sala.jogo
        ? sala.jogo.obterEstadoPublico(jogador.identificador)
        : {
            codigoSala: sala.codigoSala,
            situacao: "aguardando",
            jogadores: sala.jogadores.map((candidato) => ({
              identificador: candidato.identificador,
              nome: candidato.nome,
              conectado: candidato.conectado,
              ehVoce: candidato.identificador === jogador.identificador,
              ehAnfitriao: candidato.identificador === sala.idAnfitriao,
            })),
            idAnfitriao: sala.idAnfitriao,
          };
      this.enviar(jogador.idConexao, { tipo: "ESTADO", estado });
    }
  }

  divulgarErroDaSala(sala, erro) {
    for (const jogador of sala.jogadores) {
      this.enviar(jogador.idConexao, { tipo: "ERRO", mensagem: erro });
    }
  }
}
