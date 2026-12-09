import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const db = createClient(
  'https://fbtazspzewrgoadtxgnh.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZidGF6c3B6ZXdyZ29hZHR4Z25oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyODY0NTIsImV4cCI6MjEwODg2MjQ1Mn0.7X86tjZmM_6la-vthlNrGu0Wbdl7KsbrqPcBBXqM8tI'
);


/**troquei todos os lugares onde é citado "noticias" por "encontros" */

/**daqui pra cima é um teste */















import { chamarApi } from "./api.js";

/**
 * Módulo Isolado de Criação e Renderização de Cards de Notícias/Postagens
 * Extraído de: encontros_teste.js
 *
 * Funciona de forma independente (busca dados na API, ordena, pagina e cria os cards)
 * e também em conjunto com `barra-pesquisa.js` via evento "barra-pesquisa:alteracao".
 */

const POR_PAGINA = 4;
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const $ = (id) => document.getElementById(id);
const listaEl = $("noticias-lista");


const cardDestaque = $("noticia-destaque-card");
const secaoLista = $("secao-ultimas-noticias");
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
    return (b.data_evento || "").localeCompare(a.data_evento || "") ||
        (b.criado_em || "").localeCompare(a.criado_em || "");
}

function mostrarMensagem(texto) {
    if (!mensagemEl) return;
    mensagemEl.textContent = texto;
    mensagemEl.hidden = !texto;
}

//? DESTAQUE = noticias[0] (quando existe card de destaque na pagina).
//? SEM BUSCA A LISTA E O RESTO. COM BUSCA O DESTAQUE SOME E A LISTA PROCURA EM TODAS.
function listaFiltrada() {
    const semDestaque = !cardDestaque;
    const base = estado.busca
        ? noticias.filter((n) => n.busca.includes(estado.busca))
        : (semDestaque ? noticias.slice() : noticias.slice(1));
    return estado.ordem === "antigas" ? base.slice().reverse() : base;
}

function criarCard(n) {
    const url = "noticia.html?id=" + encodeURIComponent(n.id);

    const card = document.createElement("article");
    card.className = "noticia-item";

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
    if (!cardDestaque) return;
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
    if (!paginacaoEl) return;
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
                if (secaoLista) {
                    secaoLista.scrollIntoView({ behavior: "smooth", block: "start" });
                }
            });
        }
        paginacaoEl.append(a);
    };

    criar("←", estado.pagina - 1, "pagina-seta", "Página anterior");
    for (let p = 1; p <= total; p++) criar(String(p), p, "pagina-numero", `Página ${p}`);
    criar("→", estado.pagina + 1, "pagina-seta", "Próxima página");
}

function desenhar() {
    if (!carregado || !listaEl) return;
    const temBusca = estado.busca !== "";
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

function sincronizarComBarraPesquisa() {
    const container = document.querySelector(".controles-noticias");
    const apiBarra = container && container._barraPesquisaApi;
    if (!apiBarra) return;

    const estadoBarra = apiBarra.obterEstado();
    estado.busca = semAcento(estadoBarra.busca);
    estado.ordem = estadoBarra.ordem || "recentes";
}

//? ESCUTA ALTERACOES DA BARRA DE PESQUISA MODULAR (barra-pesquisa.js) QUANDO PRESENTE NA PAGINA
document.addEventListener("barra-pesquisa:alteracao", (evento) => {
    const detalhe = (evento && evento.detail) || {};
    estado.busca = semAcento(detalhe.busca);
    estado.ordem = detalhe.ordem || "recentes";
    estado.pagina = 1;
    desenhar();
});

//? CARREGA UMA VEZ AO ABRIR. PRA VER NOTICIA NOVA E SO RECARREGAR A PAGINA
async function carregar(endpoint = "/api/posts?tipo=noticia") {
    /**try {
        noticias = await chamarApi(endpoint);
    } catch (erro) {
        console.error(erro);
        mostrarMensagem("Não foi possível carregar as notícias agora. Tente recarregar a página.");
        return;
    }*/

    /**teste de substituir a api pelo supase, só pra preencher por enquanto */
    const { data, error } = await db
        .from('artigos')
        .select('id, titulo, sub_titulo, link_artigo, imagem, categoria, created_at')
        .order('id', { ascending: false });

    if (error) {
        console.error(error);
        mostrarMensagem("Não foi possível carregar as notícias agora. Tente recarregar a página.");
        return;
    }

    noticias = data || [];

    noticias.sort(porData);
    noticias.forEach((n) => {
        n.busca = semAcento(`${n.titulo} ${n.texto} ${n.autor_nome || ""}`);
    });
    carregado = true;
    sincronizarComBarraPesquisa();
    desenhar();
}

carregar();

export { carregar, desenhar, criarCard, preencherDestaque };
