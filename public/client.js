const selecionar = (seletor) => document.querySelector(seletor);
const telaEntrada = selecionar("#tela-entrada");
const telaSala = selecionar("#tela-sala");
const estadoConexao = selecionar("#estado-conexao");
const aviso = selecionar("#aviso");
const nomesCores = { vermelho: "Vermelho", amarelo: "Amarelo", verde: "Verde", azul: "Azul" };
const simbolosCartas = {
  pular: "⊘",
  inverter: "↻",
  comprar2: "+2",
  coringa: "✦",
  coringa4: "+4",
};
let conexaoWebSocket;
let estadoAtual = null;
let temporizadorAviso;

function conectar() {
  const protocolo = location.protocol === "https:" ? "wss:" : "ws:";
  conexaoWebSocket = new WebSocket(`${protocolo}//${location.host}/ws`);
  conexaoWebSocket.addEventListener("open", () => {
    estadoConexao.classList.add("conectado");
    estadoConexao.innerHTML = "<i></i> Conectado";
  });
  conexaoWebSocket.addEventListener("message", (evento) => {
    const mensagem = JSON.parse(evento.data);
    if (mensagem.tipo === "ESTADO") exibirEstado(mensagem.estado);
    if (mensagem.tipo === "SAIU_SALA") {
      estadoAtual = null;
      telaSala.classList.add("oculto");
      telaEntrada.classList.remove("oculto");
    }
    if (mensagem.tipo === "ERRO") mostrarAviso(mensagem.mensagem);
  });
  conexaoWebSocket.addEventListener("close", () => {
    estadoConexao.classList.remove("conectado");
    estadoConexao.innerHTML = "<i></i> Desconectado";
    mostrarAviso("Conexão encerrada. Recarregue a página para reconectar.");
  });
  conexaoWebSocket.addEventListener("error", () => mostrarAviso("Não foi possível conectar ao servidor."));
}

function enviarMensagem(mensagem) {
  if (conexaoWebSocket?.readyState !== WebSocket.OPEN) {
    mostrarAviso("Sem conexão com o servidor.");
    return;
  }
  conexaoWebSocket.send(JSON.stringify(mensagem));
}

function exibirEstado(estado) {
  estadoAtual = estado;
  telaEntrada.classList.add("oculto");
  telaSala.classList.remove("oculto");
  selecionar("#titulo-sala").textContent = `Sala ${estado.codigoSala}`;
  if (estado.situacao === "aguardando") exibirSalaDeEspera(estado);
  else exibirPartida(estado);
}

function exibirSalaDeEspera(estado) {
  selecionar("#painel-espera").classList.remove("oculto");
  selecionar("#painel-partida").classList.add("oculto");
  selecionar("#contagem-jogadores").textContent = `${estado.jogadores.length}/4`;
  selecionar("#lista-jogadores").replaceChildren(
    ...estado.jogadores.map((jogador) => {
      const item = document.createElement("div");
      item.className = "linha-jogador";
      item.innerHTML = `<span class="avatar">${escaparTextoHtml(jogador.nome.slice(0, 1).toUpperCase())}</span><span>${escaparTextoHtml(jogador.nome)}${jogador.ehVoce ? " <small>(você)</small>" : ""}</span>${jogador.ehAnfitriao ? '<span class="selo-anfitriao">ANFITRIÃO</span>' : ""}`;
      return item;
    }),
  );
  const ehAnfitriao = estado.jogadores.some((jogador) => jogador.ehVoce && jogador.ehAnfitriao);
  selecionar("#botao-iniciar").classList.toggle("oculto", !ehAnfitriao);
  selecionar("#botao-iniciar").disabled = estado.jogadores.length < 2;
  selecionar("#dica-inicio").textContent =
    estado.jogadores.length < 2
      ? "Aguardando mais jogadores (mínimo 2)."
      : "Todos prontos? Comece a jogar.";
  selecionar("#titulo-sala").textContent = `Sala ${estado.codigoSala}`;
  selecionar("#botao-copiar-codigo").textContent = estado.codigoSala;
  selecionar("#botao-copiar-codigo").title = "Copiar código da sala";
}

function exibirPartida(estado) {
  selecionar("#painel-espera").classList.add("oculto");
  selecionar("#painel-partida").classList.remove("oculto");
  const voce = estado.jogadores.find((jogador) => jogador.ehVoce);
  const atual = estado.jogadores.find((jogador) => jogador.identificador === estado.idJogadorAtual);
  const ehSuaVez = estado.situacao === "em_andamento" && atual?.ehVoce;
  selecionar("#indicador-vez").textContent =
    estado.situacao === "encerrada"
      ? "Partida encerrada"
      : ehSuaVez
        ? "Sua vez de jogar"
        : `Vez de ${atual?.nome ?? "—"}`;
  selecionar("#indicador-vez").classList.toggle("sua-vez", Boolean(ehSuaVez));
  selecionar("#indicador-sentido").textContent =
    estado.sentido === 1 ? "Sentido horário ↻" : "Sentido anti-horário ↺";
  selecionar("#quantidade-baralho").textContent = `${estado.quantidadeBaralho} no monte`;
  selecionar("#ultima-acao").textContent = estado.ultimaAcao;
  selecionar("#carta-topo").className = `carta-uno carta-topo ${estado.cartaTopo.cor ?? "coringa"}`;
  selecionar("#carta-topo").textContent = rotuloCarta(estado.cartaTopo);
  selecionar("#cor-ativa").textContent = estado.corAtiva
    ? `Cor ativa: ${nomesCores[estado.corAtiva]}`
    : "";
  selecionar("#cor-ativa").className = `cor-ativa ${estado.corAtiva ?? ""}`;
  selecionar("#adversarios").replaceChildren(
    ...estado.jogadores.filter((jogador) => !jogador.ehVoce).map((jogador) => {
      const item = document.createElement("div");
      item.className = `adversario${jogador.ehAtual ? " atual" : ""}`;
      item.innerHTML = `<span class="avatar">${escaparTextoHtml(jogador.nome.slice(0, 1).toUpperCase())}</span><span>${escaparTextoHtml(jogador.nome)}</span><strong>${jogador.quantidadeCartas}</strong><small>cartas</small>`;
      return item;
    }),
  );
  const mao = voce?.mao ?? [];
  selecionar("#quantidade-cartas").textContent = `${mao.length} carta${mao.length === 1 ? "" : "s"}`;
  selecionar("#mao").replaceChildren(...mao.map((carta) => criarElementoCarta(carta, ehSuaVez)));
  selecionar("#botao-comprar").disabled = !ehSuaVez || estado.situacao !== "em_andamento";
  const vencedor = estado.jogadores.find((jogador) => jogador.identificador === estado.idVencedor);
  const faixa = selecionar("#faixa-vencedor");
  faixa.classList.toggle("oculto", estado.situacao !== "encerrada");
  faixa.textContent = vencedor ? `🏆 ${vencedor.nome} venceu!` : estado.ultimaAcao;
}

function criarElementoCarta(carta, habilitada) {
  const botao = document.createElement("button");
  botao.className = `carta-uno carta-mao ${carta.cor ?? "coringa"}`;
  botao.textContent = rotuloCarta(carta);
  botao.disabled = !habilitada;
  botao.setAttribute(
    "aria-label",
    `${carta.cor ? nomesCores[carta.cor] : "Coringa"} ${carta.valor}`,
  );
  botao.addEventListener("click", () => {
    if (carta.tipo === "coringa" || carta.tipo === "coringaCompra") {
      const dialogo = selecionar("#dialogo-cores");
      dialogo.showModal();
      dialogo.querySelectorAll(".opcao-cor").forEach((opcao) => {
        opcao.onclick = () => {
          enviarMensagem({
            tipo: "JOGAR_CARTA",
            identificadorCarta: carta.identificador,
            cor: opcao.value,
          });
        };
      });
    } else {
      enviarMensagem({ tipo: "JOGAR_CARTA", identificadorCarta: carta.identificador });
    }
  });
  return botao;
}

function rotuloCarta(carta) {
  return carta.tipo === "numero" ? carta.valor : simbolosCartas[carta.valor] ?? carta.valor;
}

function mostrarAviso(mensagem) {
  aviso.textContent = mensagem;
  aviso.classList.add("visivel");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.remove("visivel"), 3500);
}

function escaparTextoHtml(texto) {
  return texto.replace(/[&<>"']/g, (caractere) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[caractere]);
}

document.querySelectorAll(".aba").forEach((aba) => {
  aba.addEventListener("click", () => {
    document.querySelectorAll(".aba").forEach((candidata) => {
      const ativa = candidata === aba;
      candidata.classList.toggle("ativa", ativa);
      candidata.setAttribute("aria-selected", String(ativa));
    });
    selecionar("#formulario-criar").classList.toggle("oculto", aba.dataset.tab !== "criar");
    selecionar("#formulario-entrar").classList.toggle("oculto", aba.dataset.tab !== "entrar");
  });
});

selecionar("#formulario-criar").addEventListener("submit", (evento) => {
  evento.preventDefault();
  enviarMensagem({ tipo: "CRIAR_SALA", nome: selecionar("#nome-criador").value });
});
selecionar("#formulario-entrar").addEventListener("submit", (evento) => {
  evento.preventDefault();
  enviarMensagem({
    tipo: "ENTRAR_SALA",
    nome: selecionar("#nome-jogador").value,
    codigoSala: selecionar("#campo-codigo-sala").value,
  });
});
selecionar("#botao-iniciar").addEventListener("click", () =>
  enviarMensagem({ tipo: "INICIAR_PARTIDA" }),
);
selecionar("#botao-comprar").addEventListener("click", () =>
  enviarMensagem({ tipo: "COMPRAR_CARTA" }),
);
selecionar("#botao-sair").addEventListener("click", () => enviarMensagem({ tipo: "SAIR_SALA" }));
selecionar("#botao-copiar-codigo").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(estadoAtual.codigoSala);
    mostrarAviso("Código copiado!");
  } catch {
    mostrarAviso(`Código da sala: ${estadoAtual.codigoSala}`);
  }
});

conectar();
