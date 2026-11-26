export class Jogador {
  constructor(identificador, nome, idConexao) {
    this.identificador = identificador
    this.nome = nome
    this.idConexao = idConexao
    this.mao = []
    this.conectado = true
  }
}
