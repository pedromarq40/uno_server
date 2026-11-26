import { test } from "node:test"
import { default as afirmar } from "node:assert/strict"
import { criarBaralho } from "../src/domain/card.js"
import { Jogador } from "../src/domain/player.js"
import { JogoUno } from "../src/domain/uno-game.js"

function criarPartida(quantidadeJogadores = 2) {
  const jogadores = Array.from({ length: quantidadeJogadores }, (_, indice) =>
    new Jogador(`j${indice + 1}`, `Jogador ${indice + 1}`, `conexao${indice + 1}`),
  );
  const jogo = new JogoUno("SALA1", jogadores, { aleatorio: () => 0.5 })
  return { jogo, jogadores }
}

test("cria baralho UNO com 108 cartas e inicia mãos privadas de sete cartas", () => {
  const baralho = criarBaralho()
  const { jogo, jogadores } = criarPartida(3)

  afirmar.equal(baralho.length, 108)
  afirmar.equal(new Set(baralho.map((carta) => carta.identificador)).size, 108)
  afirmar.ok(jogadores.every((jogador) => jogador.mao.length === 7))
  afirmar.equal(jogo.pilhaDescarte[0].tipo, "numero")
});

test("rejeita jogada fora do turno, carta alheia e carta incompatível", () => {
  const { jogo, jogadores } = criarPartida()
  jogadores[0].mao = [{ identificador: "valida", cor: "vermelho", valor: "5", tipo: "numero" }]
  jogadores[1].mao = [{ identificador: "outra", cor: "vermelho", valor: "5", tipo: "numero" }]
  jogo.pilhaDescarte = [{ identificador: "topo", cor: "azul", valor: "2", tipo: "numero" }]
  jogo.corAtiva = "azul";

  afirmar.throws(() => jogo.jogarCarta("j2", "outra"), /Ainda não é a sua vez/)
  afirmar.throws(() => jogo.jogarCarta("j1", "ausente"), /não está na sua mão/)
  afirmar.throws(() => jogo.jogarCarta("j1", "valida"), /Jogada inválida/)
});

test("jogada válida avança turno e cartas de ação aplicam seus efeitos", () => {
  const { jogo, jogadores } = criarPartida(3);
  jogadores[0].mao = [
    { identificador: "inverter", cor: jogo.corAtiva, valor: "inverter", tipo: "inverter" },
    { identificador: "manter", cor: "vermelho", valor: "5", tipo: "numero" },
  ];
  jogo.jogarCarta("j1", "inverter")

  afirmar.equal(jogo.sentido, -1)
  afirmar.equal(jogo.jogadorAtual.identificador, "j3")
  afirmar.equal(
    jogo.obterEstadoPublico("j2").jogadores.find((jogador) => jogador.identificador === "j1").mao,
    undefined,
  );
  afirmar.equal(
    jogo.obterEstadoPublico("j1").jogadores.find((jogador) => jogador.identificador === "j1").mao.length,
    1,
  );
});

test("coringa exige cor válida e coringa +4 requer ausência da cor ativa", () => {
  const { jogo, jogadores } = criarPartida()
  jogo.corAtiva = "vermelho"
  jogo.pilhaDescarte = [{ identificador: "topo", cor: "vermelho", valor: "3", tipo: "numero" }]
  jogadores[0].mao = [
    { identificador: "coringa4", cor: null, valor: "coringa4", tipo: "coringaCompra" },
    { identificador: "vermelho", cor: "vermelho", valor: "8", tipo: "numero" },
  ];

  afirmar.throws(() => jogo.jogarCarta("j1", "coringa4", "azul"), /Jogada inválida/)
  jogadores[0].mao = [
    { identificador: "coringa", cor: null, valor: "coringa", tipo: "coringa" },
    { identificador: "manter", cor: "azul", valor: "5", tipo: "numero" },
  ];
  afirmar.throws(() => jogo.jogarCarta("j1", "coringa", "roxo"), /Escolha uma cor válida/)
  jogo.jogarCarta("j1", "coringa", "verde")
  afirmar.equal(jogo.corAtiva, "verde")
  afirmar.equal(jogo.jogadorAtual.identificador, "j2")
});

test("penalidade de compra pula a vez e jogar a última carta encerra a partida", () => {
  const { jogo, jogadores } = criarPartida();
  jogo.pilhaDescarte = [{ identificador: "topo", cor: "amarelo", valor: "1", tipo: "numero" }]
  jogo.corAtiva = "amarelo"
  jogadores[0].mao = [
    { identificador: "comprar2", cor: "amarelo", valor: "comprar2", tipo: "compra" },
    { identificador: "manter", cor: "azul", valor: "5", tipo: "numero" },
  ];
  jogo.jogarCarta("j1", "comprar2")
  afirmar.equal(jogadores[1].mao.length, 9)
  afirmar.equal(jogo.jogadorAtual.identificador, "j1")

  jogadores[0].mao = [
    { identificador: "ultima", cor: jogo.corAtiva, valor: "4", tipo: "numero" },
  ];
  jogo.jogarCarta("j1", "ultima")
  afirmar.equal(jogo.situacao, "encerrada")
  afirmar.equal(jogo.idVencedor, "j1")
});
