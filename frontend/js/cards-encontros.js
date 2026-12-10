import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
// TODO: Quando a API estiver pronta, descomente o import abaixo e remova o import/cliente direto do Supabase:
// import { chamarApi } from "./api.js";

const db = createClient(
  "https://fbtazspzewrgoadtxgnh.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZidGF6c3B6ZXdyZ29hZHR4Z25oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyODY0NTIsImV4cCI6MjEwODg2MjQ1Mn0.7X86tjZmM_6la-vthlNrGu0Wbdl7KsbrqPcBBXqM8tI"
);

const SVG_NS = "http://www.w3.org/2000/svg";
const MESES_ABREV = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
const MESES_NOME = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"
];
const IMAGEM_PADRAO = "img/Logo Oficial - BioHub.jpeg";
const POR_PAGINA = 4;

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
    ["rect", { x: 3, y: 4, width: 18, height: 18, rx: 2, ry: 2 }],
    ["line", { x1: 16, y1: 2, x2: 16, y2: 6 }],
    ["line", { x1: 8, y1: 2, x2: 8, y2: 6 }],
    ["line", { x1: 3, y1: 10, x2: 21, y2: 10 }]
  ]);

const iconeHorario = () =>
  criarSvg(15, 2, [
    ["circle", { cx: 12, cy: 12, r: 10 }],
    ["polyline", { points: "12 6 12 12 16 14" }]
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

    if (grupo.ano) {
      secaoMes.append(el("span", "encontros-ano-label", grupo.ano));
    }

    secaoMes.append(el("h3", "encontros-mes-titulo", grupo.mesTitulo));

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
const estado = { busca: "", ordem: "recentes", pagina: 1, apenasEncerrados: false };

function porData(a, b) {
  const criadoA = b.created_at || b.criado_em || "";
  const criadoB = a.created_at || a.criado_em || "";
  return (b.data_evento || "").localeCompare(a.data_evento || "") || criadoA.localeCompare(criadoB);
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

  const status = n.status || "";
  const categoria = n.categoria || "Encontro";
  const organizacao = n.organizacao || "Liga Acadêmica de Biotecnologia";
  const textoCompleto = n.descricao || n.texto || "";
  const urlImagem = n.foto_url || n.imagem || IMAGEM_PADRAO;

  const card = el("article", "encontro-card");
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", "Abrir detalhes: " + n.titulo);
  card.dataset.status = status;
  card.dataset.categoria = categoria;
  card.dataset.dataCompleta = dataCompleta;
  card.dataset.organizacao = organizacao;

  const blocoData = el("div", "encontro-data");
  blocoData.setAttribute("aria-hidden", "true");
  blocoData.append(el("span", "encontro-dia", dia), el("span", "encontro-mes", mesAbrev));

  const etiquetas = el("div", "encontro-etiquetas");
  if (status) {
    etiquetas.append(el("span", "encontro-badge encontro-badge-status", status));
  }
  etiquetas.append(el("span", "encontro-badge encontro-badge-categoria", categoria));

  const titulo = el("h4", "encontro-titulo", n.titulo);
  const resumoCard = el("p", "encontro-resumo", n.resumo || resumirTexto(textoCompleto));

  const meta = el("div", "encontro-meta");
  if (n.local) {
    const itemLocal = el("span", "encontro-meta-item encontro-local");
    itemLocal.append(iconeLocal(), el("span", "encontro-local-texto", n.local));
    meta.append(itemLocal);
  }
  if (n.horario) {
    const itemHorario = el("span", "encontro-meta-item encontro-horario");
    itemHorario.append(iconeHorario(), el("span", "encontro-horario-texto", n.horario));
    meta.append(itemHorario);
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
  const total = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  estado.pagina = Math.min(estado.pagina, total);
  const inicio = (estado.pagina - 1) * POR_PAGINA;
  const paginaItens = lista.slice(inicio, inicio + POR_PAGINA);

  renderizarEncontrosPorMesEvento(paginaItens, listaEl);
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
  estado.pagina = 1;
  desenhar();
});

document.addEventListener("click", (evento) => {
  const opcao = evento.target && evento.target.closest("#menu-ordem-noticias .opcao-ordenacao");
  if (!opcao) return;

  const valor = opcao.dataset.valor;
  if (valor !== "encerrados" && valor !== "recentes" && valor !== "antigas") return;

  aplicarSelecaoMenu(valor);
  estado.pagina = 1;
  desenhar();
});

// TODO: Quando a API estiver pronta, altere a assinatura para:
// async function carregar(endpoint = "/api/posts?tipo=encontro") {
async function carregar() {
  /* TODO: Quando a API estiver pronta, descomente este bloco e remova a chamada direta ao `db` abaixo:
  try {
    encontros = await chamarApi(endpoint);
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Não foi possível carregar os encontros agora. Tente recarregar a página.");
    return;
  }
  */

  const { data, error } = await db
    .from("encontros")
    .select("id, titulo, resumo, descricao, categoria, local, horario, data_evento, foto_url, created_at")
    .order("id", { ascending: false });

  if (error) {
    console.error(error);
    mostrarMensagem("Não foi possível carregar os encontros agora. Tente recarregar a página.");
    return;
  }

  encontros = data || [];

  encontros.sort(porData);
  encontros.forEach((n) => {
    n.busca = semAcento(
      `${n.titulo || ""} ${n.resumo || ""} ${n.descricao || ""} ${n.categoria || ""} ${n.local || ""}`
    );
  });

  carregado = true;
  sincronizarComBarraPesquisa();
  desenhar();
}

carregar();

export { carregar, desenhar, criarCardEncontro, filtrarEncontrosEncerrados, eventoJaPassou };