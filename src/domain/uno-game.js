import { CORES, criarBaralho, embaralhar } from "./card.js"

export class JogoUno {
  constructor(codigoSala, jogadores, { aleatorio = Math.random } = {}) {
    this.codigoSala = codigoSala
    this.jogadores = jogadores
    this.baralhoCompra = embaralhar(criarBaralho(), aleatorio)
    this.pilhaDescarte = []
    this.indiceJogadorAtual = 0
    this.sentido = 1
    this.corAtiva = null
    this.situacao = "em_andamento"
    this.idVencedor = null
    this.ultimaAcao = "A partida começou."

    //Dá as 7 catas da mão inicial para cada jogador
    for (let rodada = 0; rodada < 7; rodada += 1) {
      for (let jogador of jogadores) jogador.mao.push(this.baralhoCompra.pop())
    }

    //Pega a primeira carta do baralho que for um número para ser a carta inicial do jogo
    const indicePrimeiraCarta = this.baralhoCompra.findIndex((carta) => carta.tipo === "numero")
    const [primeiraCarta] = this.baralhoCompra.splice(indicePrimeiraCarta, 1)
    this.pilhaDescarte.push(primeiraCarta)
    this.corAtiva = primeiraCarta.cor
  }

  get jogadorAtual() {
    return this.jogadores[this.indiceJogadorAtual];
  }

  jogarCarta(idJogador, idCarta, corEscolhida) {
    const jogador = this.#exigirVez(idJogador)
    const indiceCarta = jogador.mao.findIndex((carta) => carta.identificador === idCarta)
    if (indiceCarta < 0) throw new Error("Essa carta não está na sua mão.")
    const carta = jogador.mao[indiceCarta]
    if (!this.#podeJogar(carta, jogador)) throw new Error("Jogada inválida para a carta da mesa.")
    if (carta.tipo === "coringa" || carta.tipo === "coringaCompra") {
      if (!CORES.includes(corEscolhida)) throw new Error("Escolha uma cor válida para o coringa.")
    } else if (corEscolhida !== undefined) {
      throw new Error("Só é possível escolher uma cor ao jogar um coringa.");
    }

    jogador.mao.splice(indiceCarta, 1)
    this.pilhaDescarte.push(carta)
    this.corAtiva = corEscolhida ?? carta.cor
    this.ultimaAcao = `${jogador.nome} jogou ${this.#rotuloCarta(carta)}.`

    if (jogador.mao.length === 0) {
      this.situacao = "encerrada"
      this.idVencedor = jogador.identificador
      this.ultimaAcao = `${jogador.nome} venceu a partida!`
      return
    }

    if (jogador.mao.length === 1) this.ultimaAcao += ` ${jogador.nome} disse UNO!`
    this.#aplicarEfeito(carta)
  }

  comprarCarta(idJogador) {
    const jogador = this.#exigirVez(idJogador)
    const carta = this.#comprarUmaCarta()
    jogador.mao.push(carta)
    this.ultimaAcao = `${jogador.nome} comprou uma carta.`
    this.#avancarVez()
    return carta
  }

  obterEstadoPublico(idVisualizador) {
    return {
      codigoSala: this.codigoSala,
      situacao: this.situacao,
      jogadores: this.jogadores.map((jogador) => ({
        identificador: jogador.identificador,
        nome: jogador.nome,
        quantidadeCartas: jogador.mao.length,
        conectado: jogador.conectado,
        ehAtual: jogador.identificador === this.jogadorAtual?.identificador,
        ehVoce: jogador.identificador === idVisualizador,
        mao: jogador.identificador === idVisualizador ? jogador.mao : undefined,
      })),
      cartaTopo: this.pilhaDescarte.at(-1),
      corAtiva: this.corAtiva,
      sentido: this.sentido,
      idJogadorAtual: this.jogadorAtual?.identificador ?? null,
      idVencedor: this.idVencedor,
      ultimaAcao: this.ultimaAcao,
      quantidadeBaralho: this.baralhoCompra.length,
    };
  }

  #podeJogar(carta, jogador) {
    const cartaTopo = this.pilhaDescarte.at(-1)
    if (carta.tipo === "coringa") return true;
    if (carta.tipo === "coringaCompra") {
      return !jogador.mao.some((cartaDaMao) => cartaDaMao.cor === this.corAtiva);
    }
    return carta.cor === this.corAtiva || carta.valor === cartaTopo.valor
  }

  #exigirVez(idJogador) {
    if (this.situacao !== "em_andamento") throw new Error("A partida já terminou.")
    const jogador = this.jogadores.find((candidato) => candidato.identificador === idJogador)
    if (!jogador) throw new Error("Jogador não pertence a esta partida.");
    if (this.jogadorAtual?.identificador !== idJogador) throw new Error("Ainda não é a sua vez.")
    return jogador;
  }

  #aplicarEfeito(carta) {
    if (carta.tipo === "inverter") {
      if (this.jogadores.length === 2) {
        this.#avancarVez()
      } else {
        this.sentido *= -1
        this.ultimaAcao += " O sentido foi invertido."
        this.#avancarVez()
      }
      return
    }
    if (carta.tipo === "pular") {
      this.#avancarVez()
      this.ultimaAcao += ` ${this.jogadorAtual.nome} perdeu a vez.`
      this.#avancarVez()
      return
    }
    if (carta.tipo === "compra" || carta.tipo === "coringaCompra") {
      const penalidade = carta.tipo === "compra" ? 2 : 4
      this.#avancarVez()
      const proximoJogador = this.jogadorAtual
      for (let quantidade = 0; quantidade < penalidade; quantidade++) {
        proximoJogador.mao.push(this.#comprarUmaCarta())
      }
      this.ultimaAcao += ` ${proximoJogador.nome} comprou ${penalidade} cartas e perdeu a vez.`
      this.#avancarVez()
      return
    }
    this.#avancarVez()
  }

  #avancarVez() {
    this.indiceJogadorAtual =
      (this.indiceJogadorAtual + this.sentido + this.jogadores.length) % this.jogadores.length
  }

  #comprarUmaCarta() {
    if (this.baralhoCompra.length === 0) {
      if (this.pilhaDescarte.length <= 1) throw new Error("Não há cartas disponíveis para comprar.")
      const cartaTopo = this.pilhaDescarte.pop()
      this.baralhoCompra = embaralhar(this.pilhaDescarte)
      this.pilhaDescarte = [cartaTopo]
    }
    return this.baralhoCompra.pop()
  }

  #rotuloCarta(carta) {
    return carta.cor ? `${carta.valor} ${carta.cor}` : carta.valor
  }
}
