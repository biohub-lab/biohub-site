import { chamarApi } from "./api.js";

const MESES = [
    "janeiro", "fevereiro", "março", "abril", "maio", "junho",
    "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

const $ = (id) => document.getElementById(id);

//? NAO USAR new Date("2026-12-05"): VIRA UTC E NO BRASIL MOSTRA O DIA 04
function formatarDataLonga(iso) {
    const [ano, mes, dia] = String(iso || "").split("-");
    return dia ? `${dia} de ${MESES[Number(mes) - 1]} de ${ano}` : "";
}

function mostrarNaoEncontrada() {
    $("materia-artigo").hidden = true;
    $("materia-nao-encontrada").hidden = false;
    document.title = "Notícia não encontrada | BioHub";
}

//? SO textContent: O TEXTO E DIGITADO POR MEMBROS, NUNCA innerHTML
function mostrarNoticia(post) {
    document.title = `${post.titulo} | BioHub`;
    $("materia-titulo").textContent = post.titulo;

    const autor = post.autor_nome || "Redação BioHub";
    $("materia-autor").textContent = autor;
    $("materia-assinatura-inicial").textContent = autor.charAt(0).toUpperCase();

    $("materia-data").textContent = formatarDataLonga(post.data_evento);
    $("materia-data").dateTime = post.data_evento || "";

    if (post.foto_url) {
        $("materia-img").src = post.foto_url;
        $("materia-img").alt = post.titulo;
    } else {
        $("materia-figura").hidden = true;
    }

    //? CADA QUEBRA DE LINHA VIRA UM PARAGRAFO. O PRIMEIRO GANHA DESTAQUE SO SE HOUVER MAIS DE UM
    const paragrafos = post.texto.split(/\r?\n+/).map((t) => t.trim()).filter(Boolean);
    $("materia-corpo").replaceChildren(...paragrafos.map((texto, i) => {
        const p = document.createElement("p");
        if (i === 0 && paragrafos.length > 1) p.className = "materia-lead";
        p.textContent = texto;
        return p;
    }));
}

async function carregar() {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) return mostrarNaoEncontrada();

    try {
        const post = await chamarApi("/api/posts/" + encodeURIComponent(id));
        //? O ID SERVE PRA QUALQUER TIPO. AQUI SO ABRE NOTICIA
        if (post.tipo !== "noticia") return mostrarNaoEncontrada();
        mostrarNoticia(post);
    } catch (erro) {
        console.error(erro);
        mostrarNaoEncontrada();
    }
}

carregar();
