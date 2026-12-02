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
const BASE_CARTA = "grid shrink-0 place-items-center border-white font-display font-bold shadow-[0_9px_24px_#0005]";
const COR_CARTA = {
  vermelho: "bg-uno-vermelho text-white [text-shadow:1px_2px_2px_#0005]",
  amarelo: "bg-uno-amarelo text-[#172033]",
  verde: "bg-uno-verde text-white [text-shadow:1px_2px_2px_#0005]",
  azul: "bg-uno-azul text-white [text-shadow:1px_2px_2px_#0005]",
  coringa: "fundo-coringa text-white [text-shadow:1px_2px_2px_#0005]",
};
const COR_TEXTO_ATIVA = {
  vermelho: "text-white",
  amarelo: "text-uno-amarelo",
  verde: "text-white",
  azul: "text-white",
};
const AVATAR = "grid shrink-0 place-items-center rounded-full bg-destaque font-bold text-[#1b2535]";
let conexaoWebSocket;
let estadoAtual = null;
let temporizadorAviso;

function conectar() {
  const protocolo = location.protocol === "https:" ? "wss:" : "ws:";
  conexaoWebSocket = new WebSocket(`${protocolo}//${location.host}/ws`);
  conexaoWebSocket.addEventListener("open", () => {
    definirConexao(true);
  });
  conexaoWebSocket.addEventListener("message", (evento) => {
    const mensagem = JSON.parse(evento.data);
    if (mensagem.tipo === "ESTADO") exibirEstado(mensagem.estado);
    if (mensagem.tipo === "SAIU_SALA") {
      estadoAtual = null;
      telaSala.classList.add("hidden");
      telaEntrada.classList.remove("hidden");
    }
    if (mensagem.tipo === "ERRO") mostrarAviso(mensagem.mensagem);
  });
  conexaoWebSocket.addEventListener("close", () => {
    definirConexao(false);
    mostrarAviso("Conexão encerrada. Recarregue a página para reconectar.");
  });
  conexaoWebSocket.addEventListener("error", () => mostrarAviso("Não foi possível conectar ao servidor."));
}

function definirConexao(conectado) {
  const ponto = conectado
    ? "bg-[#45d99b] shadow-[0_0_10px_#45d99b88]"
    : "bg-uno-vermelho";
  estadoConexao.innerHTML = `<i class="mr-[7px] inline-block h-[7px] w-[7px] rounded-full ${ponto}"></i> ${conectado ? "Conectado" : "Desconectado"}`;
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
  telaEntrada.classList.add("hidden");
  telaSala.classList.remove("hidden");
  selecionar("#titulo-sala").textContent = `Sala ${estado.codigoSala}`;
  if (estado.situacao === "aguardando") exibirSalaDeEspera(estado);
  else exibirPartida(estado);
}

function exibirSalaDeEspera(estado) {
  selecionar("#painel-espera").classList.remove("hidden");
  selecionar("#painel-partida").classList.add("hidden");
  selecionar("#contagem-jogadores").textContent = `${estado.jogadores.length}/4`;
  selecionar("#lista-jogadores").replaceChildren(
    ...estado.jogadores.map((jogador) => {
      const item = document.createElement("div");
      item.className = "flex items-center gap-2.5 border-b border-white/[.06] py-[9px] text-[13px]";
      item.innerHTML = `<span class="${AVATAR} h-[31px] w-[31px]">${escaparTextoHtml(jogador.nome.slice(0, 1).toUpperCase())}</span><span>${escaparTextoHtml(jogador.nome)}${jogador.ehVoce ? ' <small class="text-secundario">(você)</small>' : ""}</span>${jogador.ehAnfitriao ? '<span class="ml-auto text-[9px] font-bold tracking-[.12em] text-destaque">ANFITRIÃO</span>' : ""}`;
      return item;
    }),
  );
  const ehAnfitriao = estado.jogadores.some((jogador) => jogador.ehVoce && jogador.ehAnfitriao);
  selecionar("#botao-iniciar").classList.toggle("hidden", !ehAnfitriao);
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
  selecionar("#painel-espera").classList.add("hidden");
  selecionar("#painel-partida").classList.remove("hidden");
  const voce = estado.jogadores.find((jogador) => jogador.ehVoce);
  const atual = estado.jogadores.find((jogador) => jogador.identificador === estado.idJogadorAtual);
  const ehSuaVez = estado.situacao === "em_andamento" && atual?.ehVoce;
  selecionar("#indicador-vez").textContent =
    estado.situacao === "encerrada"
      ? "Partida encerrada"
      : ehSuaVez
        ? "Sua vez de jogar"
        : `Vez de ${atual?.nome ?? "—"}`;
  selecionar("#indicador-vez").className = ehSuaVez ? "font-bold text-destaque" : "text-secundario";
  selecionar("#indicador-sentido").textContent =
    estado.sentido === 1 ? "Sentido horário ↻" : "Sentido anti-horário ↺";
  selecionar("#quantidade-baralho").textContent = `${estado.quantidadeBaralho} no monte`;
  selecionar("#ultima-acao").textContent = estado.ultimaAcao;
  selecionar("#carta-topo").className = `${BASE_CARTA} h-[106px] w-[72px] rotate-[7deg] rounded-[13px] border-[5px] text-[37px] md:h-[120px] md:w-[83px] ${COR_CARTA[estado.cartaTopo.cor ?? "coringa"]}`;
  selecionar("#carta-topo").textContent = rotuloCarta(estado.cartaTopo);
  selecionar("#cor-ativa").textContent = estado.corAtiva
    ? `Cor ativa: ${nomesCores[estado.corAtiva]}`
    : "";
  selecionar("#cor-ativa").className = `min-h-4 text-[10px] ${COR_TEXTO_ATIVA[estado.corAtiva] ?? "text-secundario"}`;
  selecionar("#adversarios").replaceChildren(
    ...estado.jogadores.filter((jogador) => !jogador.ehVoce).map((jogador) => {
      const item = document.createElement("div");
      item.className = `flex items-center gap-[7px] rounded-[9px] border bg-fundo px-2.5 py-[7px] text-xs ${
        jogador.ehAtual ? "border-destaque shadow-[0_0_12px_#f3c64e28]" : "border-white/[.09]"
      }`;
      item.innerHTML = `<span class="${AVATAR} h-[25px] w-[25px] text-[11px]">${escaparTextoHtml(jogador.nome.slice(0, 1).toUpperCase())}</span><span>${escaparTextoHtml(jogador.nome)}</span><strong class="ml-1 text-destaque">${jogador.quantidadeCartas}</strong><small class="text-secundario">cartas</small>`;
      return item;
    }),
  );
  const mao = voce?.mao ?? [];
  selecionar("#quantidade-cartas").textContent = `${mao.length} carta${mao.length === 1 ? "" : "s"}`;
  selecionar("#mao").replaceChildren(...mao.map((carta) => criarElementoCarta(carta, ehSuaVez)));
  selecionar("#botao-comprar").disabled = !ehSuaVez || estado.situacao !== "em_andamento";
  const vencedor = estado.jogadores.find((jogador) => jogador.identificador === estado.idVencedor);
  const faixa = selecionar("#faixa-vencedor");
  faixa.classList.toggle("hidden", estado.situacao !== "encerrada");
  faixa.textContent = vencedor ? `🏆 ${vencedor.nome} venceu!` : estado.ultimaAcao;
}

function criarElementoCarta(carta, habilitada) {
  const botao = document.createElement("button");
  botao.className = `${BASE_CARTA} h-[70px] w-[47px] rounded-[10px] border-[3px] text-xl transition duration-150 hover:-translate-y-2.5 enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-75 disabled:saturate-50 md:h-[84px] md:w-[58px] md:border-4 md:text-2xl ${COR_CARTA[carta.cor ?? "coringa"]}`;
  botao.textContent = rotuloCarta(carta);
  botao.disabled = !habilitada;
  if (!habilitada) botao.title = "Aguarde a sua vez";
  botao.setAttribute(
    "aria-label",
    `${carta.cor ? nomesCores[carta.cor] : "Coringa"} ${carta.valor}`,
  );
  botao.addEventListener("click", () => {
    if (carta.tipo === "coringa" || carta.tipo === "coringaCompra") {
      const dialogo = selecionar("#dialogo-cores");
      dialogo.showModal();
      dialogo.querySelectorAll("button[value]").forEach((opcao) => {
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
  aviso.classList.add("!opacity-100", "!translate-y-0");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.remove("!opacity-100", "!translate-y-0"), 3500);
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
      candidata.classList.toggle("bg-painel-claro", ativa);
      candidata.classList.toggle("text-texto", ativa);
      candidata.classList.toggle("text-secundario", !ativa);
      candidata.setAttribute("aria-selected", String(ativa));
    });
    selecionar("#formulario-criar").classList.toggle("hidden", aba.dataset.tab !== "criar");
    selecionar("#formulario-entrar").classList.toggle("hidden", aba.dataset.tab !== "entrar");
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
