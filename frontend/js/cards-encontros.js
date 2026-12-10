import { chamarApi } from "./api.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const MESES_ABREV = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
const MESES_NOME = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"
];
const IMAGEM_PADRAO = "img/Logo Oficial - BioHub.jpeg";

/* ---------- auxiliares DOM & SVG ---------- */

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined && texto !== null) e.textContent = texto;
  return e;
}

function criarSvg(tamanho, espessura, formas) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", tamanho);
  svg.setAttribute("height", tamanho);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", espessura);
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  formas.forEach(([tag, atributos]) => {
    const forma = document.createElementNS(SVG_NS, tag);
    Object.entries(atributos).forEach(([k, v]) => forma.setAttribute(k, v));
    svg.append(forma);
  });
  return svg;
}

const iconeLocal = () =>
  criarSvg(15, 2, [
    ["path", { d: "M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z" }],
    ["circle", { cx: 12, cy: 10, r: 2.5 }]
  ]);

const iconeSeta = () =>
  criarSvg(18, 2.2, [
    ["line", { x1: 5, y1: 12, x2: 19, y2: 12 }],
    ["polyline", { points: "12 5 19 12 12 19" }]
  ]);

/* ---------- auxiliares de data, filtro e texto ---------- */

function lerData(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto || "");
  if (!m) return null;
  return { ano: Number(m[1]), mes: Number(m[2]) - 1, dia: Number(m[3]) };
}

function chaveDataObjeto(dataObj) {
  if (!dataObj) return "";
  return `${dataObj.ano}-${String(dataObj.mes + 1).padStart(2, "0")}-${String(dataObj.dia).padStart(2, "0")}`;
}

function obterChaveDataLocal(dateObj = new Date()) {
  const ano = dateObj.getFullYear();
  const mes = String(dateObj.getMonth() + 1).padStart(2, "0");
  const dia = String(dateObj.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function eventoJaPassou(item, chaveDataHoje = obterChaveDataLocal()) {
  const d = lerData(item && item.data_evento);
  if (!d) return false;
  return chaveDataObjeto(d) < chaveDataHoje;
}

function filtrarEncontrosEncerrados(itens, apenasEncerrados = true, dataReferencia = new Date()) {
  const lista = Array.isArray(itens) ? itens : [];
  if (!apenasEncerrados) return lista.slice();

  const chaveHoje = obterChaveDataLocal(dataReferencia);
  return lista.filter((item) => eventoJaPassou(item, chaveHoje));
}

function resumirTexto(texto, limite = 140) {
  const t = (texto || "").trim();
  return t.length > limite ? t.slice(0, limite).trimEnd() + "…" : t;
}

function capitalizar(texto) {
  if (!texto) return "";
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function agruparEncontrosPorMesEvento(itens) {
  const grupos = [];
  const mapa = new Map();

  for (const item of itens || []) {
    const info = lerData(item.data_evento);
    const chave = info ? `${info.ano}-${String(info.mes + 1).padStart(2, "0")}` : "sem-data";

    if (!mapa.has(chave)) {
      const tituloMes = info ? capitalizar(MESES_NOME[info.mes]) : "Sem data definida";
      const rotuloAno = info ? String(info.ano) : "";
      const grupo = { chave, ano: rotuloAno, mesTitulo: tituloMes, itens: [] };
      mapa.set(chave, grupo);
      grupos.push(grupo);
    }

    mapa.get(chave).itens.push(item);
  }

  return grupos;
}

function renderizarEncontrosPorMesEvento(itens, container = listaEl) {
  if (!container) return;

  const grupos = agruparEncontrosPorMesEvento(itens);
  const fragmentos = grupos.map((grupo) => {
    const secaoMes = el("div", "encontros-grupo-mes");
    secaoMes.dataset.mesEvento = grupo.chave;

    const cabecalho = el("div", "encontros-mes-cabecalho");
    if (grupo.ano) {
      cabecalho.append(el("span", "encontros-mes-ano", grupo.ano));
    }
    cabecalho.append(el("h3", "encontros-mes-titulo", grupo.mesTitulo));
    secaoMes.append(cabecalho);

    const listaGrupo = el("div", "encontros-grupo-cards");
    listaGrupo.append(...grupo.itens.map(criarCardEncontro));
    secaoMes.append(listaGrupo);

    return secaoMes;
  });

  container.replaceChildren(...fragmentos);
}

function semAcento(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/* ---------- estado e seletores ---------- */

const $ = (id) => document.getElementById(id);
const listaEl = $("encontros-lista");
const mensagemEl = $("mensagem-estado");

let encontros = [];
let carregado = false;
const estado = { busca: "", ordem: "recentes", apenasEncerrados: false };

function porData(a, b) {
  return (b.data_evento || "").localeCompare(a.data_evento || "") ||
    (b.criado_em || "").localeCompare(a.criado_em || "");
}

function mostrarMensagem(texto) {
  if (!mensagemEl) return;
  mensagemEl.textContent = texto;
  mensagemEl.hidden = !texto;
}

function obterMensagemVazia(temBusca, quantidadeFiltrada) {
  if (encontros.length === 0) {
    return "Ainda não há encontros publicados.";
  }
  if (quantidadeFiltrada > 0) {
    return "";
  }
  if (temBusca && estado.apenasEncerrados) {
    return "Nenhum encontro encerrado encontrado para essa pesquisa.";
  }
  if (temBusca) {
    return "Nenhum encontro encontrado para essa pesquisa.";
  }
  if (estado.apenasEncerrados) {
    return "Nenhum encontro encerrado encontrado no momento.";
  }
  return "";
}

function listaFiltrada() {
  const base = estado.busca
    ? encontros.filter((n) => n.busca.includes(estado.busca))
    : encontros.slice();

  const filtrados = filtrarEncontrosEncerrados(base, estado.apenasEncerrados);
  return estado.ordem === "antigas" ? filtrados.slice().reverse() : filtrados;
}

/* ---------- criação de card ---------- */

function criarCardEncontro(n) {
  const data = lerData(n.data_evento);
  const dia = data ? String(data.dia).padStart(2, "0") : "";
  const mesAbrev = data ? MESES_ABREV[data.mes] : "";
  const dataCompleta = data ? `${dia} de ${MESES_NOME[data.mes]} de ${data.ano}` : "";

  const hoje = obterChaveDataLocal();
  const chave = chaveDataObjeto(data);
  const status = !chave ? "" : chave < hoje ? "Encerrado" : chave === hoje ? "Hoje" : "Em breve";
  const textoCompleto = n.texto || "";
  const urlImagem = n.foto_url || IMAGEM_PADRAO;

  const card = el("article", "encontro-card");
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", "Abrir detalhes: " + n.titulo);
  card.dataset.id = n.id;
  card.dataset.status = status;
  card.dataset.dataCompleta = dataCompleta;
  card.dataset.autor = n.autor_nome || "";

  const blocoData = el("div", "encontro-data");
  blocoData.setAttribute("aria-hidden", "true");
  blocoData.append(el("span", "encontro-dia", dia), el("span", "encontro-mes", mesAbrev));

  const etiquetas = el("div", "encontro-etiquetas");
  if (status) {
    etiquetas.append(el("span", "encontro-badge encontro-badge-status", status));
  }

  const titulo = el("h4", "encontro-titulo", n.titulo);
  const resumoCard = el("p", "encontro-resumo", resumirTexto(textoCompleto));

  const meta = el("div", "encontro-meta");
  if (n.local) {
    const itemLocal = el("span", "encontro-meta-item encontro-local");
    itemLocal.append(iconeLocal(), el("span", "encontro-local-texto", n.local));
    meta.append(itemLocal);
  }
  const descricao = el("p", "encontro-descricao-completa", textoCompleto);

  const img = el("img", "encontro-imagem");
  img.src = urlImagem;
  img.alt = n.titulo;
  img.addEventListener("error", () => {
    img.style.display = "none";
  });

  const conteudo = el("div", "encontro-conteudo");
  conteudo.append(etiquetas, titulo, resumoCard, meta, descricao, img);

  const seta = el("span", "encontro-seta");
  seta.setAttribute("aria-hidden", "true");
  seta.append(iconeSeta());

  card.append(blocoData, conteudo, seta);
  return card;
}

/* ---------- renderização ---------- */

function desenhar() {
  if (!carregado || !listaEl) return;
  const temBusca = estado.busca !== "";
  const lista = listaFiltrada();
  renderizarEncontrosPorMesEvento(lista, listaEl);
  mostrarMensagem(obterMensagemVazia(temBusca, lista.length));
}

function aplicarSelecaoMenu(valor) {
  if (valor === "encerrados") {
    estado.apenasEncerrados = true;
    if (!estado.ordem) estado.ordem = "recentes";
  } else {
    estado.apenasEncerrados = false;
    estado.ordem = valor === "antigas" ? "antigas" : "recentes";
  }
}

function sincronizarComBarraPesquisa() {
  const container = document.querySelector(".controles-noticias");
  const apiBarra = container && container._barraPesquisaApi;
  if (!apiBarra) return;

  const estadoBarra = apiBarra.obterEstado();
  estado.busca = semAcento(estadoBarra.busca);
  aplicarSelecaoMenu(estadoBarra.ordem);
}

document.addEventListener("barra-pesquisa:alteracao", (evento) => {
  const detalhe = (evento && evento.detail) || {};
  estado.busca = semAcento(detalhe.busca);
  aplicarSelecaoMenu(detalhe.ordem);
  desenhar();
});

document.addEventListener("click", (evento) => {
  const opcao = evento.target && evento.target.closest("#menu-ordem-noticias .opcao-ordenacao");
  if (!opcao) return;

  const valor = opcao.dataset.valor;
  if (valor !== "encerrados" && valor !== "recentes" && valor !== "antigas") return;

  aplicarSelecaoMenu(valor);
  desenhar();
});

function abrirPeloLink() {
  const id = location.hash.slice(1);
  const card = [...listaEl.querySelectorAll(".encontro-card")].find((c) => c.dataset.id === id);
  if (card) card.click();
}

async function carregar() {
  mostrarMensagem("Carregando encontros...");
  try {
    encontros = await chamarApi("/api/posts?tipo=encontro");
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Não foi possível carregar os encontros agora. Tente recarregar a página.");
    return;
  }

  encontros.sort(porData);
  encontros.forEach((n) => {
    n.busca = semAcento(
      `${n.titulo || ""} ${n.texto || ""} ${n.local || ""}`
    );
  });

  carregado = true;
  sincronizarComBarraPesquisa();
  desenhar();
  abrirPeloLink();
}

carregar();

export { carregar, desenhar, criarCardEncontro, filtrarEncontrosEncerrados, eventoJaPassou };