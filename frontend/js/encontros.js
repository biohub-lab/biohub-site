
import { chamarApi } from "./api.js";

// Elementos da página
const listaEncontros = document.getElementById("lista-encontros");
const campoBusca = document.getElementById("busca-encontros");
const formularioBusca = document.getElementById("form-pesquisa-encontros");

let encontros = [];

// Normaliza o texto para facilitar a pesquisa
function normalizarTexto(valor) {
    return String(valor || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR")
        .trim();
}

// Formata datas sem alterar o dia por causa de fuso horário
function formatarData(valor) {
    if (!valor) return "";

    const partes = String(valor).slice(0, 10).split("-");

    if (partes.length !== 3) return "";

    const [ano, mes, dia] = partes.map(Number);

    const data = new Date(ano, mes - 1, dia);

    if (Number.isNaN(data.getTime())) return "";

    return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(data);
}

// Cria elementos com segurança
function criarElemento(tag, classe, texto) {
    const elemento = document.createElement(tag);

    if (classe) {
        elemento.className = classe;
    }

    if (texto !== undefined && texto !== null) {
        elemento.textContent = texto;
    }

    return elemento;
}

// Valida links externos
function validarLink(valor) {
    if (!valor) return null;

    try {
        const url = new URL(valor);

        if (!["http:", "https:"].includes(url.protocol)) {
            return null;
        }

        return url.href;
    } catch {
        return null;
    }
}

// Cria o card de cada encontro
function criarCard(encontro) {
    const card = criarElemento("article", "encontro-card");

    card.dataset.id = encontro.id;

    // Imagem
    if (encontro.foto_url) {
        const imagemContainer = criarElemento(
            "div",
            "encontro-imagem"
        );

        const imagem = document.createElement("img");

        imagem.src = encontro.foto_url;
        imagem.alt = `Imagem do encontro: ${encontro.titulo}`;
        imagem.loading = "lazy";

        imagemContainer.appendChild(imagem);
        card.appendChild(imagemContainer);
    }

    // Conteúdo
    const corpo = criarElemento("div", "encontro-corpo");

    const data = formatarData(encontro.data_evento);

    if (data) {
        corpo.appendChild(
            criarElemento("span", "encontro-data", data)
        );
    }

    corpo.appendChild(
        criarElemento(
            "h2",
            "",
            encontro.titulo || "Encontro sem título"
        )
    );

    if (encontro.texto) {
        corpo.appendChild(
            criarElemento(
                "p",
                "encontro-descricao",
                encontro.texto
            )
        );
    }

    if (encontro.local) {
        corpo.appendChild(
            criarElemento(
                "p",
                "encontro-local",
                `Local: ${encontro.local}`
            )
        );
    }

    if (encontro.autor_nome) {
        corpo.appendChild(
            criarElemento(
                "p",
                "encontro-autor",
                `Publicado por ${encontro.autor_nome}`
            )
        );
    }

    const dataPublicacao = formatarData(encontro.criado_em);

    if (dataPublicacao) {
        corpo.appendChild(
            criarElemento(
                "p",
                "encontro-publicacao",
                `Publicado em ${dataPublicacao}`
            )
        );
    }

    // Link externo
    const linkValido = validarLink(encontro.link_externo);

    if (linkValido) {
        const link = criarElemento(
            "a",
            "encontro-link",
            "Mais informações"
        );

        link.href = linkValido;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        corpo.appendChild(link);
    }

    card.appendChild(corpo);

    return card;
}

// Renderiza os encontros na página
function renderizarEncontros(lista) {
    listaEncontros.replaceChildren();

    if (!lista.length) {
        listaEncontros.appendChild(
            criarElemento(
                "p",
                "encontros-estado",
                encontros.length
                    ? "Nenhum encontro encontrado com esse título."
                    : "Nenhum encontro publicado no momento."
            )
        );

        return;
    }

    const fragmento = document.createDocumentFragment();

    lista.forEach((encontro) => {
        fragmento.appendChild(criarCard(encontro));
    });

    listaEncontros.appendChild(fragmento);
}

// Pesquisa exclusivamente pelo título
function pesquisarEncontros() {
    const termo = normalizarTexto(campoBusca.value);

    const resultados = encontros.filter((encontro) => {
        return normalizarTexto(encontro.titulo).includes(termo);
    });

    renderizarEncontros(resultados);
}

// Carrega os encontros pela API oficial
async function carregarEncontros() {
    listaEncontros.replaceChildren();

    listaEncontros.appendChild(
        criarElemento(
            "p",
            "encontros-estado",
            "Carregando encontros..."
        )
    );

    try {
        const dados = await chamarApi("/api/posts?tipo=encontro");

        if (!Array.isArray(dados)) {
            throw new Error("Formato de resposta inválido.");
        }

        encontros = dados.filter((item) => {
            return item &&
                item.id !== undefined &&
                item.titulo;
        });

        pesquisarEncontros();

    } catch (erro) {
        console.error("Erro ao carregar encontros:", erro);

        encontros = [];

        listaEncontros.replaceChildren();

        listaEncontros.appendChild(
            criarElemento(
                "p",
                "encontros-estado",
                "Não foi possível carregar os encontros. Tente novamente mais tarde."
            )
        );
    }
}

// Eventos
campoBusca.addEventListener("input", pesquisarEncontros);

formularioBusca.addEventListener("submit", (evento) => {
    evento.preventDefault();
    pesquisarEncontros();
});

// Inicialização
carregarEncontros();
