import { chamarApi } from "./api.js";

const POR_PAGINA = 4;
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const ROTULOS_ORDEM = { recentes: "Mais recentes primeiro", antigas: "Mais antigas primeiro" };

const $ = (id) => document.getElementById(id);
const inputBusca = $("busca-noticias");
const botaoLimpar = $("btn-limpar-busca");
const seletorOrdem = $("seletor-ordenacao");
const botaoOrdem = $("btn-ordem-noticias");
const textoOrdem = $("texto-ordem-atual");
const menuOrdem = $("menu-ordem-noticias");
const opcoesOrdem = [...document.querySelectorAll(".opcao-ordenacao")];
const cardDestaque = $("noticia-destaque-card");
const secaoLista = $("secao-ultimas-noticias");
const listaEl = $("noticias-lista");
const mensagemEl = $("mensagem-estado");
const paginacaoEl = $("paginacao-noticias");

//? noticias = TUDO QUE VEIO DA API. A TELA SO FILTRA, ORDENA E DESENHA ESSE ARRAY
let noticias = [];
let carregado = false;
const estado = { busca: "", ordem: "recentes", pagina: 1 };

function semAcento(texto) {
    return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

//? NAO USAR new Date("2026-12-05"): VIRA UTC E NO BRASIL MOSTRA O DIA 04
function formatarData(iso) {
    const [ano, mes, dia] = String(iso || "").split("-");
    return dia ? `${dia} ${MESES[Number(mes) - 1]} ${ano}` : "";
}

function resumo(texto) {
    const limpo = String(texto || "").replace(/\s+/g, " ").trim();
    return limpo.length > 180 ? limpo.slice(0, 177).trim() + "..." : limpo;
}

//? MAIS RECENTE PRIMEIRO. EMPATE NA DATA DESEMPATA POR QUEM FOI POSTADO DEPOIS
function porData(a, b) {
    return (b.data_evento || "").localeCompare(a.data_evento || "") || b.criado_em.localeCompare(a.criado_em);
}

function mostrarMensagem(texto) {
    mensagemEl.textContent = texto;
    mensagemEl.hidden = !texto;
}

//? DESTAQUE = noticias[0]. SEM BUSCA A LISTA E O RESTO. COM BUSCA O DESTAQUE SOME E A LISTA PROCURA EM TODAS
function listaFiltrada() {
    const base = estado.busca ? noticias.filter((n) => n.busca.includes(estado.busca)) : noticias.slice(1);
    return estado.ordem === "antigas" ? base.reverse() : base;
}

function criarCard(n) {
    const url = "noticia.html?id=" + encodeURIComponent(n.id);

    const card = document.createElement("article");
    card.className = "noticia-item card-clicavel";

    const linkImg = document.createElement("a");
    linkImg.href = url;
    linkImg.className = "noticia-item-imagem";
    if (n.foto_url) {
        const img = document.createElement("img");
        img.src = n.foto_url;
        img.alt = n.titulo;
        img.addEventListener("error", () => { img.style.display = "none"; });
        linkImg.append(img);
    }

    const h3 = document.createElement("h3");
    const linkTitulo = document.createElement("a");
    linkTitulo.href = url;
    linkTitulo.className = "link-esticado";
    linkTitulo.textContent = n.titulo;
    h3.append(linkTitulo);

    const resumoEl = document.createElement("p");
    resumoEl.textContent = resumo(n.texto);

    const data = document.createElement("time");
    data.dateTime = n.data_evento || "";
    data.textContent = formatarData(n.data_evento);
    const autor = document.createElement("span");
    autor.textContent = "Por " + (n.autor_nome || "BioHub");
    const meta = document.createElement("div");
    meta.className = "noticia-item-meta";
    meta.append(data, autor);

    const conteudo = document.createElement("div");
    conteudo.className = "noticia-item-conteudo";
    conteudo.append(h3, resumoEl, meta);

    card.append(linkImg, conteudo);
    return card;
}

function preencherDestaque(n) {
    cardDestaque.style.display = n ? "" : "none";
    if (!n) return;
    const url = "noticia.html?id=" + encodeURIComponent(n.id);

    $("destaque-img").src = n.foto_url || "";
    $("destaque-img").alt = n.titulo;
    $("destaque-titulo").href = url;
    $("destaque-titulo").textContent = n.titulo;
    $("destaque-resumo").textContent = resumo(n.texto);
    $("destaque-data").dateTime = n.data_evento || "";
    $("destaque-data").textContent = formatarData(n.data_evento);
    $("destaque-leitura").href = url;
}

function desenharPaginacao(total) {
    paginacaoEl.replaceChildren();
    paginacaoEl.hidden = total <= 1;
    if (total <= 1) return;

    const criar = (rotulo, alvo, classe, aria) => {
        const a = document.createElement("a");
        a.href = "#secao-ultimas-noticias";
        a.className = classe;
        a.textContent = rotulo;
        a.setAttribute("aria-label", aria);

        if (alvo < 1 || alvo > total) {
            a.classList.add("desativada");
            a.setAttribute("aria-disabled", "true");
        } else {
            if (alvo === estado.pagina && classe === "pagina-numero") {
                a.classList.add("atual");
                a.setAttribute("aria-current", "page");
            }
            a.addEventListener("click", (evento) => {
                evento.preventDefault();
                estado.pagina = alvo;
                desenhar();
                secaoLista.scrollIntoView({ behavior: "smooth", block: "start" });
            });
        }
        paginacaoEl.append(a);
    };

    criar("←", estado.pagina - 1, "pagina-seta", "Página anterior");
    for (let p = 1; p <= total; p++) criar(String(p), p, "pagina-numero", `Página ${p}`);
    criar("→", estado.pagina + 1, "pagina-seta", "Próxima página");
}

function desenhar() {
    if (!carregado) return;
    const temBusca = estado.busca !== "";
    botaoLimpar.hidden = !temBusca;
    preencherDestaque(temBusca ? null : noticias[0]);

    const lista = listaFiltrada();
    const total = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    estado.pagina = Math.min(estado.pagina, total);
    const inicio = (estado.pagina - 1) * POR_PAGINA;
    listaEl.replaceChildren(...lista.slice(inicio, inicio + POR_PAGINA).map(criarCard));

    if (noticias.length === 0) mostrarMensagem("Ainda não há notícias publicadas.");
    else if (temBusca && lista.length === 0) mostrarMensagem("Nenhuma notícia encontrada para essa pesquisa.");
    else mostrarMensagem("");

    desenharPaginacao(total);
}

//? BUSCA
function limparBusca() {
    inputBusca.value = "";
    estado.busca = "";
    estado.pagina = 1;
    desenhar();
}

inputBusca.addEventListener("input", () => {
    estado.busca = semAcento(inputBusca.value);
    estado.pagina = 1;
    desenhar();
});
botaoLimpar.addEventListener("click", () => {
    limparBusca();
    inputBusca.focus();
});

//? MENU DE ORDENACAO
function fecharMenu(devolverFoco) {
    if (menuOrdem.hidden) return;
    menuOrdem.hidden = true;
    botaoOrdem.setAttribute("aria-expanded", "false");
    if (devolverFoco) botaoOrdem.focus();
}

function abrirMenu() {
    menuOrdem.hidden = false;
    botaoOrdem.setAttribute("aria-expanded", "true");
    opcoesOrdem.find((op) => op.dataset.valor === estado.ordem)?.focus();
}

function escolherOrdem(valor) {
    estado.ordem = valor;
    estado.pagina = 1;
    textoOrdem.textContent = ROTULOS_ORDEM[valor];
    botaoOrdem.setAttribute("aria-label", "Ordenar por publicação: " + ROTULOS_ORDEM[valor]);
    opcoesOrdem.forEach((op) => {
        const ativo = op.dataset.valor === valor;
        op.classList.toggle("ativo", ativo);
        op.setAttribute("aria-selected", String(ativo));
    });
    fecharMenu(true);
    desenhar();
}

botaoOrdem.addEventListener("click", () => (menuOrdem.hidden ? abrirMenu() : fecharMenu(false)));
botaoOrdem.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        abrirMenu();
    }
});

opcoesOrdem.forEach((op, i) => {
    op.addEventListener("click", () => escolherOrdem(op.dataset.valor));
    op.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            escolherOrdem(op.dataset.valor);
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            opcoesOrdem[(i + 1) % opcoesOrdem.length].focus();
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            opcoesOrdem[(i - 1 + opcoesOrdem.length) % opcoesOrdem.length].focus();
        } else if (e.key === "Tab") {
            fecharMenu(false);
        }
    });
});

document.addEventListener("click", (e) => {
    if (!seletorOrdem.contains(e.target)) fecharMenu(false);
});
document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!menuOrdem.hidden) fecharMenu(true);
    else if (document.activeElement === inputBusca && inputBusca.value) limparBusca();
});

//? CARREGA UMA VEZ AO ABRIR. PRA VER NOTICIA NOVA E SO RECARREGAR A PAGINA
async function carregar() {
    try {
        noticias = await chamarApi("/api/posts?tipo=noticia");
    } catch (erro) {
        console.error(erro);
        mostrarMensagem("Não foi possível carregar as notícias agora. Tente recarregar a página.");
        return;
    }
    noticias.sort(porData);
    noticias.forEach((n) => { n.busca = semAcento(`${n.titulo} ${n.texto} ${n.autor_nome || ""}`); });
    carregado = true;
    desenhar();
}

//? BUSCA VINDA DA HOME MOBILE (noticias.html?q=...)
const buscaInicial = new URLSearchParams(location.search).get("q");
if (buscaInicial) {
    inputBusca.value = buscaInicial;
    estado.busca = semAcento(buscaInicial);
}

carregar();
