import { test } from "node:test"
import { default as afirmar } from "node:assert/strict"
import { GerenciadorDeJogos } from "../src/application/game-manager.js"

test("cria sala, limita participantes e só permite início pelo anfitrião", () => {
  const gerenciador = new GerenciadorDeJogos()
  const { sala, jogador: anfitriao } = gerenciador.criarSala("Anfitrião", "conexao1")
  gerenciador.entrarNaSala(sala.codigoSala, "Jogador 2", "conexao2")
  gerenciador.entrarNaSala(sala.codigoSala, "Jogador 3", "conexao3")
  gerenciador.entrarNaSala(sala.codigoSala, "Jogador 4", "conexao4")

  afirmar.throws(
    () => gerenciador.entrarNaSala(sala.codigoSala, "Extra", "conexao5"),
    /sala está cheia/,
  );
  afirmar.throws(
    () => gerenciador.iniciarPartida(sala.codigoSala, sala.jogadores[1].identificador),
    /Somente quem criou/,
  );
  gerenciador.iniciarPartida(sala.codigoSala, anfitriao.identificador)
  afirmar.equal(sala.jogo.situacao, "em_andamento")
  afirmar.throws(
    () => gerenciador.entrarNaSala(sala.codigoSala, "Tardio", "conexao5"),
    /já começou/,
  );
});

test("desconexão durante uma partida encerra a sala e remove o jogador", () => {
  const gerenciador = new GerenciadorDeJogos()
  const { sala, jogador } = gerenciador.criarSala("Anfitrião", "conexao1")
  gerenciador.entrarNaSala(sala.codigoSala, "Outro", "conexao2")
  gerenciador.iniciarPartida(sala.codigoSala, jogador.identificador)

  const salaAtualizada = gerenciador.desconectarJogador("conexao2")
  afirmar.equal(salaAtualizada.jogo.situacao, "encerrada")
  afirmar.equal(salaAtualizada.jogadores.length, 1)
  afirmar.match(salaAtualizada.jogo.ultimaAcao, /desconectou/)
});
