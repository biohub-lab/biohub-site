import { chamarApi } from "./api.js";

const listaProximos = document.getElementById("lista-encontros");
const listaRealizados = document.getElementById("lista-realizados");
const status = document.getElementById("status-encontros");
const contador = document.getElementById("contador-proximos");
const campoBusca = document.getElementById("busca-encontros");
const limparBusca = document.getElementById("limpar-busca-encontros");
let todosEncontros = [];
const CHAVE_PRESENCAS = "biohub-encontros-confirmados";

const exemplos = [
    {
        id: "demo-jornada-2027",
        titulo: "Jornada de Biotecnologia e Inovação",
        texto: "Um encontro para compartilhar novidades, experiências e aplicações da biotecnologia.",
        data_evento: "2027-01-22",
        horario: "14h às 17h",
        local: "Auditório UniALFA",
        palestrante: "Convidados da área de Biotecnologia",
        foto_url: "img/Congresso de Biomedicina UniALFA.png",
        demo: true
    },
    {
        id: "demo-workshop-2027",
        titulo: "Workshop de práticas laboratoriais",
        texto: "Atividade demonstrativa com troca de conhecimentos e aprendizado prático.",
        data_evento: "2027-02-10",
        horario: "19h",
        local: "Laboratório de Biomedicina",
        palestrante: "Equipe acadêmica convidada",
        foto_url: "img/Espaço UniALFA de Estudo Colaborativo.png",
        demo: true
    },
    {
        id: "demo-roda-2026",
        titulo: "Roda de conversa: ciência e carreira",
        texto: "Um momento de conversa sobre formação acadêmica e caminhos profissionais.",
        data_evento: "2026-11-18",
        horario: "18h30",
        local: "Espaço de Estudos UniALFA",
        palestrante: "Participantes convidados",
        foto_url: "img/Gemini_Generated_Image_n9bl7xn9bl7xn9bl.jpg",
        demo: true
    }
];

function lerConfirmacoes() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_PRESENCAS) || "[]");
    } catch {
        return [];
    }
}

function salvarConfirmacoes(ids) {
    try {
        localStorage.setItem(CHAVE_PRESENCAS, JSON.stringify(ids));
        return true;
    } catch {
        return false;
    }
}

function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined && texto !== null) el.textContent = texto;
    return el;
}

function dataLocal(valor) {
    if (!valor) return null;
    const partes = String(valor).slice(0, 10).split("-").map(Number);
    if (partes.length !== 3 || partes.some(Number.isNaN)) return null;
    const data = new Date(partes[0], partes[1] - 1, partes[2]);
    return Number.isNaN(data.getTime()) ? null : data;
}

function formatarData(valor) {
    const data = dataLocal(valor);
    if (!data) return "Data a confirmar";
    return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit", month: "long", year: "numeric"
    }).format(data);
}

function criarLink(encontro) {
    if (!encontro.link_externo) return null;
    try {
        const url = new URL(encontro.link_externo);
        if (!["http:", "https:"].includes(url.protocol)) return null;
        const ehMeet = url.hostname.includes("meet.google.com");
        const link = criar("a", "encontro-link-externo", ehMeet ? "Acessar Google Meet" : "Mais informações");
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        return link;
    } catch {
        return null;
    }
}

function criarCard(encontro, realizado) {
    const card = criar("article", "encontro-card");
    if (realizado) card.classList.add("encontro-card-realizado");
    if (encontro.demo) card.classList.add("encontro-card-demo");

    if (encontro.foto_url) {
        const imagemArea = criar("div", "encontro-imagem");
        const img = document.createElement("img");
        img.src = encontro.foto_url;
        img.alt = "";
        img.loading = "lazy";
        imagemArea.append(img);
        card.append(imagemArea);
    }

    const corpo = criar("div", "encontro-corpo");
    const topo = criar("div", "encontro-card-topo");
    topo.append(criar("span", "encontro-data", formatarData(encontro.data_evento)));
    if (realizado) topo.append(criar("span", "encontro-etiqueta encontro-etiqueta-passado", "Realizado"));
    corpo.append(topo);

    corpo.append(criar("h3", "", encontro.titulo || "Encontro"));
    if (encontro.texto) corpo.append(criar("p", "encontro-descricao", encontro.texto));

    const informacoes = criar("div", "encontro-informacoes");
    informacoes.append(criar("div", "encontro-info-item", `Horário: ${encontro.horario || "A confirmar"}`));
    informacoes.append(criar("div", "encontro-info-item", `Local: ${encontro.local || "A confirmar"}`));
    informacoes.append(criar("div", "encontro-info-item", `Palestrante: ${encontro.palestrante || "A divulgar"}`));
    corpo.append(informacoes);

    const acoes = criar("div", "encontro-acoes");
    const detalhes = document.createElement("details");
    detalhes.className = "encontro-detalhes";
    const resumo = criar("summary", "", "Ver detalhes");
    detalhes.append(resumo);
    const conteudoDetalhes = criar("div", "encontro-detalhes-conteudo");
    conteudoDetalhes.append(criar("p", "", encontro.texto || "Não há descrição adicional para este encontro."));
    if (encontro.autor_nome) {
        conteudoDetalhes.append(criar("p", "", `Publicado por ${encontro.autor_nome}`));
    }
    const link = criarLink(encontro);
    if (link) conteudoDetalhes.append(link);
    else if (encontro.link_externo) {
        conteudoDetalhes.append(criar("p", "", "O link informado não é válido."));
    }
    detalhes.append(conteudoDetalhes);
    acoes.append(detalhes);

    if (!realizado) {
        const confirmacoes = lerConfirmacoes();
        const confirmado = confirmacoes.includes(String(encontro.id));
        const botao = criar("button", "encontro-presenca", confirmado ? "Presença confirmada" : "Confirmar presença");
        botao.type = "button";
        if (confirmado) botao.classList.add("confirmado");
        botao.setAttribute("aria-pressed", String(confirmado));
        botao.addEventListener("click", () => {
            const atuais = lerConfirmacoes();
            const id = String(encontro.id);
            const jaConfirmou = atuais.includes(id);
            const atualizados = jaConfirmou ? atuais.filter((item) => item !== id) : [...atuais, id];
            if (!salvarConfirmacoes(atualizados)) {
                status.textContent = "Não foi possível salvar sua confirmação neste navegador.";
                return;
            }
            const novoEstado = !jaConfirmou;
            botao.textContent = novoEstado ? "Presença confirmada" : "Confirmar presença";
            botao.classList.toggle("confirmado", novoEstado);
            botao.setAttribute("aria-pressed", String(novoEstado));
            status.textContent = novoEstado
                ? "Sua confirmação foi salva neste navegador."
                : "Sua confirmação foi cancelada.";
        });
        acoes.append(botao);
    }

    corpo.append(acoes);
    card.append(corpo);
    return card;
}

function normalizarBusca(valor) {
    return String(valor || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR");
}

function renderizar(encontros) {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const termo = normalizarBusca(campoBusca?.value || "").trim();
    const validos = encontros.filter((item) => {
        if (!item || item.id === undefined) return false;
        if (!termo) return true;
        const conteudo = normalizarBusca([
            item.titulo, item.texto, item.local, item.autor_nome,
            item.data_evento, item.horario, item.palestrante
        ].join(" "));
        return conteudo.includes(termo);
    });
    const proximos = [];
    const realizados = [];

    validos.forEach((item) => {
        const data = dataLocal(item.data_evento);
        if (data && data < hoje) realizados.push(item);
        else proximos.push(item);
    });

    proximos.sort((a, b) => (a.data_evento || "").localeCompare(b.data_evento || ""));
    realizados.sort((a, b) => (b.data_evento || "").localeCompare(a.data_evento || ""));

    listaProximos.replaceChildren();
    listaRealizados.replaceChildren();

    if (proximos.length) proximos.forEach((item) => listaProximos.append(criarCard(item, false)));
    else listaProximos.append(criar("p", "encontros-vazio", termo ? "Nenhum próximo encontro corresponde à sua pesquisa." : "Não há próximos encontros publicados no momento."));

    if (realizados.length) realizados.forEach((item) => listaRealizados.append(criarCard(item, true)));
    else listaRealizados.append(criar("p", "encontros-vazio", termo ? "Nenhum encontro realizado corresponde à sua pesquisa." : "Ainda não há encontros anteriores para exibir."));

    contador.textContent = `${proximos.length} ${proximos.length === 1 ? "encontro" : "encontros"}`;
    if (limparBusca) limparBusca.hidden = !termo;
}

async function carregarEncontros() {
    try {
        const dados = await chamarApi("/api/posts?tipo=encontro");
        if (!Array.isArray(dados)) throw new Error("Resposta inválida da API.");
        todosEncontros = dados;
        renderizar(todosEncontros);
        status.textContent = "";
    } catch (erro) {
        console.error("Erro ao carregar encontros:", erro);
        todosEncontros = exemplos;
        renderizar(todosEncontros);
        status.textContent = "Exibindo exemplos demonstrativos. A programação oficial não pôde ser carregada agora.";
    }
}

campoBusca?.addEventListener("input", () => renderizar(todosEncontros));
limparBusca?.addEventListener("click", () => {
    campoBusca.value = "";
    renderizar(todosEncontros);
    campoBusca.focus();
});

carregarEncontros();
