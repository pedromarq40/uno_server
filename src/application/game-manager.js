//gerenciador de salas das partidas do jogo

import { randomBytes as gerarBytesAleatorios, randomUUID as gerarUUID } from "node:crypto"
import { Jogador } from "../domain/player.js"
import { JogoUno } from "../domain/uno-game.js"

const MAXIMO_JOGADORES = 4;

export class GerenciadorDeJogos {
  constructor() {
    this.salas = new Map();
  }

  criarSala(nome, idConexao) {
    const codigoSala = this.#gerarCodigoSala();
    const jogador = this.#criarJogador(nome, idConexao)
    const sala = {
      codigoSala,
      idAnfitriao: jogador.identificador,
      jogadores: [jogador],
      jogo: null,
    };
    this.salas.set(codigoSala, sala)
    return { sala, jogador }
  }

  entrarNaSala(codigoSala, nome, idConexao) {
    const sala = this.salas.get(codigoSala?.trim().toUpperCase())
    if (!sala) throw new Error("Sala não encontrada.")
    if (sala.jogo) throw new Error("A partida desta sala já começou.")
    if (sala.jogadores.length >= MAXIMO_JOGADORES) {
      throw new Error("A sala está cheia (máximo de 4 jogadores).")
    }
    const jogador = this.#criarJogador(nome, idConexao)
    sala.jogadores.push(jogador)
    return { sala, jogador }
  }

  iniciarPartida(codigoSala, idJogador) {
    const sala = this.#obterSala(codigoSala)
    if (sala.idAnfitriao !== idJogador) {
      throw new Error("Somente quem criou a sala pode iniciar a partida.")
    }
    if (sala.jogo) throw new Error("A partida já foi iniciada.")
    if (sala.jogadores.length < 2) throw new Error("São necessários pelo menos 2 jogadores.")
    sala.jogo = new JogoUno(sala.codigoSala, sala.jogadores)
    return sala
  }

  localizarJogador(idConexao) {
    for (const sala of this.salas.values()) {
      const jogador = sala.jogadores.find((candidato) => candidato.idConexao === idConexao)
      if (jogador) return { sala, jogador }
    }
    return null
  }

  desconectarJogador(idConexao) {
    const vinculo = this.localizarJogador(idConexao)
    if (!vinculo) return null;
    const { sala, jogador } = vinculo;
    sala.jogadores = sala.jogadores.filter(
      (candidato) => candidato.identificador !== jogador.identificador,
    );
    if (sala.jogo) {
      sala.jogo.situacao = "encerrada"
      sala.jogo.idVencedor = null
      sala.jogo.ultimaAcao = `${jogador.nome} desconectou. A partida foi encerrada.`
      sala.jogo.jogadores = sala.jogadores
    }
    if (sala.jogadores.length === 0) this.salas.delete(sala.codigoSala)
    else if (sala.idAnfitriao === jogador.identificador) {
      sala.idAnfitriao = sala.jogadores[0].identificador
    }
    return sala.jogadores.length ? sala : null
  }

  #obterSala(codigoSala) {
    const sala = this.salas.get(codigoSala)
    if (!sala) throw new Error("Sala não encontrada.")
    return sala;
  }

  #criarJogador(nome, idConexao) {
    const nomeNormalizado = typeof nome === "string" ? nome.trim() : ""
    if (nomeNormalizado.length < 1 || nomeNormalizado.length > 20) {
      throw new Error("O nome deve ter entre 1 e 20 caracteres.")
    }
    return new Jogador(gerarUUID(), nomeNormalizado, idConexao)
  }

  #gerarCodigoSala() {
    let codigoSala
    do {
      codigoSala = gerarBytesAleatorios(3).toString("hex").toUpperCase()
    } while (this.salas.has(codigoSala))
    return codigoSala
  }
}
