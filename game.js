// Elementos da tela
const canvas = document.getElementById("tabuleiro");
const ctx = canvas.getContext("2d");

const textoRodada = document.getElementById("texto-rodada");
const textoMeta = document.getElementById("texto-meta");
const textoSomaAtual = document.getElementById("texto-soma-atual");
const textoPontos = document.getElementById("texto-pontos");
const caixaFeedback = document.getElementById("caixa-feedback");

const telaInicio = document.getElementById("tela-inicio");
const telaFim = document.getElementById("tela-fim");
const tituloFim = document.getElementById("titulo-fim");
const resumoFim = document.getElementById("resumo-fim");

const btnIniciar = document.getElementById("btn-iniciar");
const btnReiniciar = document.getElementById("btn-reiniciar");
const btnTema = document.getElementById("btn-tema");
const btnTelaCheia = document.getElementById("btn-tela-cheia");
const botoesDirecao = document.querySelectorAll(".btn-direcao");

// Configurações do tabuleiro (grade de 16x16 quadrados)
const TOTAL_CELULAS = 16;
const TAMANHO_CELULA = canvas.width / TOTAL_CELULAS;
const TOTAL_RODADAS = 6;

// Configuração das 6 rodadas com dificuldade progressiva
const CONFIG_RODADAS = [
  { meta: 10, opcoes: [2, 3, 5, 4], velocidade: 220 },
  { meta: 15, opcoes: [3, 4, 6, 8], velocidade: 205 },
  { meta: 22, opcoes: [4, 7, 9, 5], velocidade: 190 },
  { meta: 30, opcoes: [6, 8, 9, 12], velocidade: 175 },
  { meta: 40, opcoes: [7, 11, 13, 15], velocidade: 160 },
  { meta: 50, opcoes: [9, 12, 14, 18], velocidade: 145 }
];

// Estado do jogo
let serpente = [];
let direcao = { x: 1, y: 0 };
let proximaDirecao = { x: 1, y: 0 };
let frutos = [];
let rodadaAtual = 1;
let metaAtual = 10;
let somaAtual = 0;
let pontos = 0;
let jogoRodando = false;
let intervaloLoop = null;
let tempoInicioPartida = 0;

// Verifica se o usuário prefere menos animação no sistema
const prefereMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Atualiza a caixa de explicação pedagógica
function mostrarFeedback(mensagem, tipo) {
  caixaFeedback.textContent = mensagem;
  caixaFeedback.className = "feedback " + tipo;
}

// Atualiza os números no painel superior
function atualizarPainel() {
  textoRodada.textContent = `${rodadaAtual} / ${TOTAL_RODADAS}`;
  textoMeta.textContent = metaAtual;
  textoSomaAtual.textContent = somaAtual;
  textoPontos.textContent = pontos;
}

// Sorteia uma posição livre no tabuleiro
function gerarPosicaoLivre() {
  let livre = false;
  let x = 0;
  let y = 0;

  while (!livre) {
    x = Math.floor(Math.random() * TOTAL_CELULAS);
    y = Math.floor(Math.random() * TOTAL_CELULAS);

    const bateuNaSerpente = serpente.some((parte) => parte.x === x && parte.y === y);
    const bateuEmFruto = frutos.some((fruto) => fruto.x === x && fruto.y === y);

    if (!bateuNaSerpente && !bateuEmFruto) {
      livre = true;
    }
  }

  return { x, y };
}

// Cria os frutos com números no mapa, garantindo que sempre exista uma combinação possível
function gerarFrutosDaRodada() {
  frutos = [];
  const config = CONFIG_RODADAS[rodadaAtual - 1];
  const faltaParaMeta = metaAtual - somaAtual;

  // Garante um fruto que ajude a completar ou chegar perto da meta
  let valorGarantido = config.opcoes[0];
  if (faltaParaMeta <= 12 && faltaParaMeta > 0) {
    valorGarantido = faltaParaMeta;
  } else {
    const candidatosValidos = config.opcoes.filter((n) => n < faltaParaMeta);
    if (candidatosValidos.length > 0) {
      valorGarantido = candidatosValidos[Math.floor(Math.random() * candidatosValidos.length)];
    }
  }

  const posGarantida = gerarPosicaoLivre();
  frutos.push({ x: posGarantida.x, y: posGarantida.y, valor: valorGarantido });

  // Adiciona outros 3 frutos com números variados
  for (let i = 0; i < 3; i++) {
    const pos = gerarPosicaoLivre();
    const valorAleatorio = config.opcoes[Math.floor(Math.random() * config.opcoes.length)];
    frutos.push({ x: pos.x, y: pos.y, valor: valorAleatorio });
  }
}

// Prepara uma rodada específica
function iniciarRodada(numeroRodada) {
  rodadaAtual = numeroRodada;
  const config = CONFIG_RODADAS[rodadaAtual - 1];
  metaAtual = config.meta;
  somaAtual = 0;

  // Posiciona a serpente no centro
  serpente = [
    { x: 6, y: 8 },
    { x: 5, y: 8 },
    { x: 4, y: 8 }
  ];
  direcao = { x: 1, y: 0 };
  proximaDirecao = { x: 1, y: 0 };

  gerarFrutosDaRodada();
  atualizarPainel();

  if (intervaloLoop) {
    clearInterval(intervaloLoop);
  }

  // Se o jogador prefere menos animação, a serpente anda um pouco mais devagar para facilitar a leitura
  const velocidadeFinal = prefereMenosAnimacao ? config.velocidade + 60 : config.velocidade;
  intervaloLoop = setInterval(passoDoJogo, velocidadeFinal);
}

// Inicia uma nova partida do zero
function iniciarPartida() {
  pontos = 0;
  tempoInicioPartida = Date.now();
  jogoRodando = true;

  telaInicio.classList.remove("ativa");
  telaFim.classList.remove("ativa");

  iniciarRodada(1);
  mostrarFeedback(`Rodada 1: coma frutos para somar exatamente ${metaAtual}.`, "neutro");
  notificarTamanhoPortal();
}

// Finaliza o jogo e envia os resultados ao portal
function finalizarPartida(venceu) {
  jogoRodando = false;
  clearInterval(intervaloLoop);

  const tempoEmMs = Date.now() - tempoInicioPartida;
  const maximoPontos = TOTAL_RODADAS * 100;

  if (venceu) {
    tituloFim.textContent = "Parabéns, Explorador(a)!";
    resumoFim.textContent = `Você completou todas as 6 rodadas na savana e fez ${pontos} de ${maximoPontos} pontos!`;
  } else {
    tituloFim.textContent = "Quase lá!";
    resumoFim.textContent = `Você chegou até a rodada ${rodadaAtual} e fez ${pontos} pontos. Tente novamente!`;
  }

  telaFim.classList.add("ativa");
  desenharTabuleiro();
  notificarTamanhoPortal();

  // Contrato obrigatório com o portal
  window.parent.postMessage(
    {
      type: "vrgame:finish",
      score: pontos,
      maxScore: maximoPontos,
      timeMs: tempoEmMs,
      detail: { jogo: "desafio-numerico-da-africa" }
    },
    "*"
  );
}

// Executa cada movimento da serpente
function passoDoJogo() {
  if (!jogoRodando) return;

  direcao = proximaDirecao;

  // Calcula a próxima posição da cabeça
  let novaX = serpente[0].x + direcao.x;
  let novaY = serpente[0].y + direcao.y;

  // Atravessa as bordas da savana (sai de um lado e entra no outro)
  if (novaX < 0) novaX = TOTAL_CELULAS - 1;
  if (novaX >= TOTAL_CELULAS) novaX = 0;
  if (novaY < 0) novaY = TOTAL_CELULAS - 1;
  if (novaY >= TOTAL_CELULAS) novaY = 0;

  const novaCabeca = { x: novaX, y: novaY };

  // Verifica se comeu algum fruto
  const indiceFruto = frutos.findIndex((f) => f.x === novaX && f.y === novaY);

  serpente.unshift(novaCabeca);

  if (indiceFruto !== -1) {
    const frutoComido = frutos[indiceFruto];
    const somaAnterior = somaAtual;
    somaAtual += frutoComido.valor;
    atualizarPainel();

    // Caso 1: Ultrapassou a meta -> Erra e perde a rodada
    if (somaAtual > metaAtual) {
      mostrarFeedback(
        `Ops! ${somaAnterior} + ${frutoComido.valor} = ${somaAtual}, que passou da meta ${metaAtual}.`,
        "erro"
      );
      finalizarPartida(false);
      return;
    }

    // Caso 2: Atingiu a meta exata -> Vence a rodada
    if (somaAtual === metaAtual) {
      pontos += 100;
      atualizarPainel();
      mostrarFeedback(
        `Perfeito! ${somaAnterior} + ${frutoComido.valor} = ${metaAtual}. Meta exata atingida!`,
        "acerto"
      );

      if (rodadaAtual >= TOTAL_RODADAS) {
        finalizarPartida(true);
      } else {
        iniciarRodada(rodadaAtual + 1);
      }
      return;
    }

    // Caso 3: Ainda falta para chegar na meta -> Continua somando
    const falta = metaAtual - somaAtual;
    mostrarFeedback(
      `Boa! ${somaAnterior} + ${frutoComido.valor} = ${somaAtual}. Ainda falta ${falta} para chegar em ${metaAtual}.`,
      "acerto"
    );
    gerarFrutosDaRodada();
  } else {
    // Se não comeu fruto, remove a ponta da cauda para manter o tamanho
    serpente.pop();
  }

  desenharTabuleiro();
}

// Desenha o cenário da savana africana, os frutos e a serpente
function desenharTabuleiro() {
  const temaEscuro = document.body.classList.contains("tema-escuro");

  // Fundo de areia da savana com quadriculado suave
  for (let linha = 0; linha < TOTAL_CELULAS; linha++) {
    for (let coluna = 0; coluna < TOTAL_CELULAS; coluna++) {
      const par = (linha + coluna) % 2 === 0;
      if (temaEscuro) {
        ctx.fillStyle = par ? "#2e2118" : "#261b13";
      } else {
        ctx.fillStyle = par ? "#f5d7a1" : "#ecc88b";
      }
      ctx.fillRect(
        coluna * TAMANHO_CELULA,
        linha * TAMANHO_CELULA,
        TAMANHO_CELULA,
        TAMANHO_CELULA
      );
    }
  }

  // Desenha os frutos da savana com os números
  frutos.forEach((fruto) => {
    const centroX = fruto.x * TAMANHO_CELULA + TAMANHO_CELULA / 2;
    const centroY = fruto.y * TAMANHO_CELULA + TAMANHO_CELULA / 2;
    const raio = TAMANHO_CELULA * 0.42;

    // Fruto redondo laranja-avermelhado (como um fruto de baobá/marula)
    ctx.beginPath();
    ctx.arc(centroX, centroY, raio, 0, Math.PI * 2);
    ctx.fillStyle = "#d9381e";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fff3cd";
    ctx.stroke();

    // Folhinha verde no topo do fruto
    ctx.beginPath();
    ctx.ellipse(centroX + 3, centroY - raio + 1, 4, 2, Math.PI / 4, 0, Math.PI * 2);
    ctx.fillStyle = "#2e7d32";
    ctx.fill();

    // Número dentro do fruto
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fruto.valor, centroX, centroY + 1);
  });

  // Desenha a serpente africana (tons de verde-oliva e dourado)
  serpente.forEach((parte, indice) => {
    const x = parte.x * TAMANHO_CELULA + 2;
    const y = parte.y * TAMANHO_CELULA + 2;
    const tamanho = TAMANHO_CELULA - 4;

    ctx.fillStyle = indice === 0 ? "#2e6f40" : indice % 2 === 0 ? "#4c9a2a" : "#68bb59";
    ctx.beginPath();
    ctx.roundRect(x, y, tamanho, tamanho, 6);
    ctx.fill();

    // Olhos na cabeça da serpente
    if (indice === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x + tamanho * 0.3, y + tamanho * 0.35, 2.5, 0, Math.PI * 2);
      ctx.arc(x + tamanho * 0.7, y + tamanho * 0.35, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

// Altera a direção evitando voltar 180 graus diretamente
function mudarDirecao(novaDir) {
  if (!jogoRodando) return;

  if (novaDir === "CIMA" && direcao.y !== 1) {
    proximaDirecao = { x: 0, y: -1 };
  } else if (novaDir === "BAIXO" && direcao.y !== -1) {
    proximaDirecao = { x: 0, y: 1 };
  } else if (novaDir === "ESQUERDA" && direcao.x !== 1) {
    proximaDirecao = { x: -1, y: 0 };
  } else if (novaDir === "DIREITA" && direcao.x !== -1) {
    proximaDirecao = { x: 1, y: 0 };
  }
}

// Controles pelo teclado
window.addEventListener("keydown", (evento) => {
  const mapaTeclas = {
    ArrowUp: "CIMA",
    w: "CIMA",
    W: "CIMA",
    ArrowDown: "BAIXO",
    s: "BAIXO",
    S: "BAIXO",
    ArrowLeft: "ESQUERDA",
    a: "ESQUERDA",
    A: "ESQUERDA",
    ArrowRight: "DIREITA",
    d: "DIREITA",
    D: "DIREITA"
  };

  if (mapaTeclas[evento.key]) {
    evento.preventDefault();
    mudarDirecao(mapaTeclas[evento.key]);
  }
});

// Controles pelos botões na tela (celular/tablet)
botoesDirecao.forEach((botao) => {
  botao.addEventListener("click", () => {
    mudarDirecao(botao.dataset.direcao);
  });
});

// Alternar tema claro e escuro
function aplicarTema(tema) {
  if (tema === "dark" || tema === "escuro") {
    document.body.classList.add("tema-escuro");
  } else {
    document.body.classList.remove("tema-escuro");
  }
  desenharTabuleiro();
}

btnTema.addEventListener("click", () => {
  const estaEscuro = document.body.classList.contains("tema-escuro");
  aplicarTema(estaEscuro ? "light" : "dark");
});

// Alternar tela cheia
function alternarTelaCheia() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

btnTelaCheia.addEventListener("click", alternarTelaCheia);
btnIniciar.addEventListener("click", iniciarPartida);
btnReiniciar.addEventListener("click", iniciarPartida);

// Comunicação com o portal (contrato vrgame)
function notificarTamanhoPortal() {
  const altura = document.documentElement.scrollHeight;
  window.parent.postMessage({ type: "vrgame:resize", height: altura }, "*");
}

window.addEventListener("message", (evento) => {
  const dados = evento.data;
  if (!dados || typeof dados !== "object") return;

  if (dados.type === "vrgame:theme") {
    aplicarTema(dados.theme || dados.value);
  } else if (dados.type === "vrgame:fullscreen") {
    alternarTelaCheia();
  }
});

window.addEventListener("resize", notificarTamanhoPortal);

// Inicialização ao abrir a página
window.addEventListener("load", () => {
  desenharTabuleiro();
  window.parent.postMessage({ type: "vrgame:ready" }, "*");
  notificarTamanhoPortal();
});