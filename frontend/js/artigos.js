import { chamarApi } from "./api.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const lista = document.getElementById("lista-artigos");
const estadoEl = document.getElementById("artigos-estado");

const painelOverlay = document.getElementById("painel-artigo-overlay");
const painelFechar = document.getElementById("painel-artigo-fechar");
const painelCancelar = document.getElementById("painel-artigo-cancelar");
const painelData = document.getElementById("painel-artigo-data");
const painelTitulo = document.getElementById("painel-artigo-titulo");
const painelResumo = document.getElementById("painel-artigo-resumo");
const painelAluno = document.getElementById("painel-artigo-aluno");
const painelOrientador = document.getElementById("painel-artigo-orientador");
const painelConfirmar = document.getElementById("painel-artigo-confirmar");

let artigos = [];
let carregado = false;
let ultimoFoco = null;

// Aceita apenas links externos http:// ou https://
function validarLinkHttp(url) {
    const bruto = String(url || "").trim();
    if (!/^https?:\/\/\S+$/i.test(bruto)) return null;
    try {
        const parsed = new URL(bruto);
        return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
    } catch {
        return null;
    }
}

function formatarData(timestamp) {
    if (!timestamp) return "";
    const data = new Date(timestamp);
    if (Number.isNaN(data.getTime())) return "";

    return new Intl.DateTimeFormat("pt-BR", {
        day: "numeric",
        month: "long",
        year: "numeric",
    })
        .format(data)
        .replace(/ de (\d{4})$/, " $1");
}

function resumirTexto(texto, limite = 220) {
    const limpo = String(texto || "").replace(/\s+/g, " ").trim();
    return limpo.length > limite ? limpo.slice(0, limite - 3).trimEnd() + "..." : limpo;
}

function criarElemento(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined && texto !== null) el.textContent = texto;
    return el;
}

function criarIconeArtigo() {
    const wrapper = criarElemento("span", "artigo-capa-icone");
    wrapper.setAttribute("aria-hidden", "true");

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.6");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");

    [
        "M9 3v6.5L4.5 18A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.8-3L15 9.5V3",
        "M8 3h8",
        "M7 15h10",
    ].forEach((d) => {
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", d);
        svg.append(path);
    });

    wrapper.append(svg);
    return wrapper;
}

function atualizarEstado(mensagem) {
    if (!estadoEl) return;
    estadoEl.textContent = mensagem || "";
    estadoEl.hidden = !mensagem;
}

// Monta o modal com os dados do artigo selecionado via textContent
function abrirPainelArtigo(post) {
    if (!painelOverlay) return;

    const titulo = String(post.titulo || "").trim();
    const linkSeguro = validarLinkHttp(post.link_externo);
    const dataFormatada = formatarData(post.criado_em);

    if (painelData) {
        painelData.textContent = dataFormatada;
        if (post.criado_em) {
            painelData.setAttribute("datetime", post.criado_em);
        } else {
            painelData.removeAttribute("datetime");
        }
    }

    if (painelTitulo) painelTitulo.textContent = titulo;
    if (painelResumo) painelResumo.textContent = String(post.texto || "").trim();

    if (painelAluno) {
        const aluno = String(post.aluno_autor || "").trim();
        painelAluno.textContent = aluno ? `Autor(a): ${aluno}` : "";
        painelAluno.hidden = !aluno;
    }

    if (painelOrientador) {
        const orientador = String(post.orientador || "").trim();
        painelOrientador.textContent = orientador ? `Orientação: ${orientador}` : "";
        painelOrientador.hidden = !orientador;
    }

    if (painelConfirmar) {
        if (linkSeguro) {
            painelConfirmar.href = linkSeguro;
            painelConfirmar.target = "_blank";
            painelConfirmar.rel = "noopener noreferrer";
            painelConfirmar.classList.remove("desabilitado");
            painelConfirmar.setAttribute("aria-disabled", "false");
            painelConfirmar.textContent = "Acessar link \u2192";
        } else {
            painelConfirmar.removeAttribute("href");
            painelConfirmar.removeAttribute("target");
            painelConfirmar.removeAttribute("rel");
            painelConfirmar.classList.add("desabilitado");
            painelConfirmar.setAttribute("aria-disabled", "true");
            painelConfirmar.textContent = "Link indisponível";
        }
    }

    ultimoFoco = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    painelOverlay.hidden = false;
    document.body.classList.add("painel-aberto");
    painelFechar?.focus();
}

function fecharPainelArtigo() {
    if (!painelOverlay || painelOverlay.hidden) return;
    painelOverlay.hidden = true;
    document.body.classList.remove("painel-aberto");
    if (ultimoFoco && typeof ultimoFoco.focus === "function") {
        ultimoFoco.focus();
    }
    ultimoFoco = null;
}

// Monta o card do artigo sem imagem e sem innerHTML
function criarCard(post) {
    const card = criarElemento("article", "cartao-artigo");

    const link = criarElemento("a", "cartao-artigo-link");
    const linkSeguro = validarLinkHttp(post.link_externo);
    link.href = linkSeguro || "#";
    link.addEventListener("click", (evento) => {
        evento.preventDefault();
        abrirPainelArtigo(post);
    });

    const topo = criarElemento("div", "cartao-artigo-topo");
    topo.append(criarIconeArtigo(), criarElemento("span", "cartao-artigo-etiqueta", "Artigo científico"));

    const info = criarElemento("div", "cartao-artigo-info");
    info.append(
        criarElemento("h3", null, String(post.titulo || "").trim()),
        criarElemento("p", "cartao-artigo-resumo", resumirTexto(post.texto))
    );

    const rodape = criarElemento("div", "cartao-artigo-rodape");
    const aluno = String(post.aluno_autor || "").trim();
    const orientador = String(post.orientador || "").trim();

    if (aluno) {
        rodape.append(criarElemento("p", "cartao-artigo-autores", `Autor(a): ${aluno}`));
    }
    if (orientador) {
        rodape.append(criarElemento("p", "cartao-artigo-autores", `Orientação: ${orientador}`));
    }

    const meta = criarElemento("p", "cartao-artigo-meta");
    const timeEl = document.createElement("time");
    timeEl.textContent = formatarData(post.criado_em);
    if (post.criado_em) {
        timeEl.setAttribute("datetime", post.criado_em);
    }
    meta.append(timeEl, criarElemento("span", "cartao-artigo-acao", "Ver detalhes \u2192"));

    rodape.append(meta);
    info.append(rodape);
    link.append(topo, info);
    card.append(link);

    return card;
}

function obterEstadoBarra() {
    const container = document.querySelector(".controles-noticias");
    const apiBarra = container && container._barraPesquisaApi;
    return apiBarra ? apiBarra.obterEstado() : { busca: "", ordem: "recentes" };
}

// Aplica busca e ordenação na lista em memória
function desenhar(estadoBarra = obterEstadoBarra()) {
    if (!carregado || !lista) return;

    const filtrados = window.BarraPesquisa
        ? window.BarraPesquisa.filtrarEOrdenar(artigos, estadoBarra)
        : artigos;

    lista.replaceChildren(...filtrados.map((item) => item.element));
    lista.hidden = filtrados.length === 0;

    if (artigos.length === 0) {
        atualizarEstado("Ainda não há artigos publicados.");
    } else if (filtrados.length === 0) {
        atualizarEstado("Nenhum artigo encontrado para essa pesquisa.");
    } else {
        atualizarEstado("");
    }
}

// Busca os artigos da tabela posts via API Flask
async function carregarArtigos() {
    if (lista) lista.hidden = true;
    atualizarEstado("Carregando artigos...");

    let posts;
    try {
        posts = await chamarApi("/api/posts?tipo=artigo");
    } catch (erro) {
        console.error("Erro ao carregar artigos:", erro);
        atualizarEstado("Não foi possível carregar os artigos agora. Tente novamente em instantes.");
        return;
    }

    const ordenar = window.BarraPesquisa?.porData
        || ((a, b) => (b.criado_em || "").localeCompare(a.criado_em || ""));
    const normalizar = window.BarraPesquisa?.semAcento
        || ((t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim());

    const listaOrdenada = (Array.isArray(posts) ? posts : []).slice().sort(ordenar);
    artigos = listaOrdenada.map((post) => ({
        ...post,
        busca: normalizar(`${post.titulo || ""} ${post.texto || ""} ${post.aluno_autor || ""} ${post.orientador || ""} ${post.autor_nome || ""}`),
        element: criarCard(post),
    }));

    carregado = true;
    desenhar();
}

window.BarraPesquisa?.iniciar({
    onChange: (estadoBarra) => desenhar(estadoBarra),
});

painelFechar?.addEventListener("click", fecharPainelArtigo);
painelCancelar?.addEventListener("click", fecharPainelArtigo);

painelOverlay?.addEventListener("click", (evento) => {
    if (evento.target === painelOverlay) {
        fecharPainelArtigo();
    }
});

painelConfirmar?.addEventListener("click", (evento) => {
    if (painelConfirmar.classList.contains("desabilitado")) {
        evento.preventDefault();
        return;
    }
    if (painelConfirmar.target === "_blank") {
        fecharPainelArtigo();
    }
});

document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && painelOverlay && !painelOverlay.hidden) {
        fecharPainelArtigo();
    }
});

carregarArtigos();
