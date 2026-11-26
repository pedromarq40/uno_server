export const CORES = ["vermelho", "amarelo", "verde", "azul"]
export const NOMES_CORES = {
  vermelho: "Vermelho",
  amarelo: "Amarelo",
  verde: "Verde",
  azul: "Azul",
}

/**
 * Cria o baralho do jogo
 */
export function criarBaralho() {
  const cartas = []
  let identificador = 0

  //Adiciona duas cópidas de cada carta de 0 a 9 das quatros cores
  for (let cor of CORES) {
    cartas.push({ identificador: `c${identificador++}`, cor, valor: "0", tipo: "numero" })
    for (let valor = 1; valor <= 9; valor += 1) {
      for (let copia = 0; copia < 2; copia += 1) {
        cartas.push({ identificador: `c${identificador++}`, cor, valor: String(valor), tipo: "numero" })
      }
    }

    //Adociona duas cópias das cartas de pular, inverter jogo e comprar +2 de cada cor
    for (let [valor, tipo] of [
      ["pular", "pular"],
      ["inverter", "inverter"],
      ["comprar2", "compra"],
    ]) {
      for (let copia = 0; copia < 2; copia++) {
        cartas.push({ identificador: `c${identificador++}`, cor, valor, tipo })
      }
    }
  }

  //Adiciona quatro cópias de coringa e +4
  for (let copia = 0; copia < 4; copia++) {
    cartas.push({ identificador: `c${identificador++}`, cor: null, valor: "coringa", tipo: "coringa" })
    cartas.push({ identificador: `c${identificador++}`, cor: null, valor: "coringa4", tipo: "coringaCompra" })
  }
  return cartas
}

/**
 * Embaralha as cartas baralho
 * @param {*} cartas - cartas do baralho
 * @param {*} aleatorio - função que gera um número aleatório
 * @returns
 */
export function embaralhar(cartas, aleatorio = Math.random) {
  const resultado = [...cartas]
  for (let indice = resultado.length - 1; indice > 0; indice -= 1) {
    const indiceTroca = Math.floor(aleatorio() * (indice + 1));
    [resultado[indice], resultado[indiceTroca]] = [resultado[indiceTroca], resultado[indice]]
  }
  return resultado
}
