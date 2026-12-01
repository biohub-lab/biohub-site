import { signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { auth, esperarUsuario, ApiErro } from "./api.js";
import { servidor } from "./servidor.js";
import { mascararData, dataParaIso, isoParaTexto } from "./data-br.js";

const irParaLogin = (motivo) => location.replace("area-da-liga.html" + (motivo ? "?motivo=" + motivo : ""));

//? SO DERRUBA A SESSAO SE O LOGIN MORREU. 403 DE PERMISSAO (POST DE OUTRO) NAO DESLOGA
function sessaoMorreu(erro) {
    return erro instanceof ApiErro
        && (erro.status === 401 || erro.codigo === "REVOGADO" || erro.codigo === "SEM_CADASTRO");
}

async function tratarSessao(erro) {
    if (!sessaoMorreu(erro)) return false;
    await signOut(auth);
    irParaLogin(erro.codigo === "REVOGADO" ? "revogado" : "sessao");
    return true;
}

const $ = (id) => document.getElementById(id);

const NOMES_TIPO = { noticia: "Notícia", artigo: "Artigo", encontro: "Encontro" };
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const estado = {
    usuario: null,
    postagens: [],
    filtro: "todas",
    editandoId: null,
    tipoEditando: null,
    fotoReduzida: null,   // BLOB DA FOTO NOVA
    fotoPath: null,       // CAMINHO DA FOTO NOVA JA ENVIADA AO STORAGE
    fotoAtual: null,      // ENDERECO DA FOTO AO EDITAR
    excluindoId: null,
};

const telas = {
    carregando: $("tela-carregando"),
    painel: $("tela-painel"),
    "nova-postagem": $("tela-nova-postagem"),
};
const titulosTela = {
    carregando: $("tela-carregando"),
    painel: $("titulo-painel"),
    "nova-postagem": $("titulo-nova-postagem"),
};


/* ---------- Troca de telas ---------- */

function mostrarTela(nome, { historico = "empurrar" } = {}) {
    Object.entries(telas).forEach(([chave, tela]) => { tela.hidden = chave !== nome; });

    if (historico === "empurrar") history.pushState({ tela: nome }, "", "#" + nome);
    else if (historico === "trocar") history.replaceState({ tela: nome }, "", "#" + nome);

    window.scrollTo({ top: 0, behavior: "auto" });
    if (nome !== "carregando") titulosTela[nome].focus({ preventScroll: true });
}

//? BOTAO VOLTAR DO CELULAR
window.addEventListener("popstate", (evento) => {
    if (!estado.usuario) return;
    const nome = evento.state && evento.state.tela;
    if (nome === "nova-postagem" || nome === "painel") mostrarTela(nome, { historico: "nenhum" });
    else mostrarTela("painel", { historico: "trocar" });
});

function definirCarregando(botao, carregando, textoCarregando) {
    const texto = botao.querySelector(".botao-texto");
    if (!botao.dataset.textoOriginal) botao.dataset.textoOriginal = texto.textContent;
    botao.disabled = carregando;
    botao.classList.toggle("esta-carregando", carregando);
    botao.setAttribute("aria-busy", String(carregando));
    texto.textContent = carregando ? textoCarregando : botao.dataset.textoOriginal;
}


/* ==========================================================
   PAINEL
   ========================================================== */

const listaPostagens = $("lista-postagens");
const moldeCartao = $("molde-cartao-postagem");
const estadoVazio = $("estado-vazio");
const avisoPainel = $("aviso-painel");
const avisoErroPainel = $("aviso-erro-painel");
let temporizadorAviso;

const iniciais = (nome) => nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
const doisDigitos = (n) => String(n).padStart(2, "0");

function preencherUsuario() {
    const eu = estado.usuario;
    $("usuario-nome").textContent = eu.nome;
    $("usuario-matricula").textContent = eu.matricula;
    $("usuario-papel").textContent = eu.papel === "admin" ? " · Administrador(a)" : "";
    $("usuario-avatar").textContent = iniciais(eu.nome);
    //! MEMBRO NEM RECEBE O LINK: SAI DA PAGINA, NAO SO FICA ESCONDIDO
    if (eu.papel === "admin") $("link-admin").hidden = false;
    else $("link-admin").remove();
}

//? DATA SIMPLES ("2026-10-10") NAO PASSA POR new Date, PRA NAO ANDAR UM DIA POR FUSO
function formatarData(iso) {
    const [ano, mes, dia] = iso.split("-");
    return `${dia} ${MESES[Number(mes) - 1]} ${ano}`;
}

function dataDoCartao(postagem) {
    if (postagem.data_evento) return postagem.data_evento;
    const d = new Date(postagem.criado_em);
    return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

function mostrarAvisoPainel(mensagem) {
    avisoErroPainel.hidden = true;
    $("texto-aviso-painel").textContent = mensagem;
    avisoPainel.hidden = false;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => { avisoPainel.hidden = true; }, 5000);
}

function mostrarErroPainel(mensagem) {
    avisoPainel.hidden = true;
    $("texto-erro-painel").textContent = mensagem;
    avisoErroPainel.hidden = false;
}

function podeMexer(postagem) {
    return estado.usuario.papel === "admin" || postagem.autor_uid === estado.usuario.uid;
}

function atualizarContagens() {
    const contar = (tipo) => estado.postagens.filter((p) => tipo === "todas" || p.tipo === tipo).length;
    document.querySelectorAll("[data-contagem]").forEach((el) => { el.textContent = contar(el.dataset.contagem); });
}

function desenharLista() {
    atualizarContagens();

    const visiveis = estado.postagens.filter((p) => estado.filtro === "todas" || p.tipo === estado.filtro);
    listaPostagens.replaceChildren();

    visiveis.forEach((postagem) => {
        const cartao = moldeCartao.content.firstElementChild.cloneNode(true);
        cartao.dataset.id = postagem.id;

        const foto = cartao.querySelector(".miniatura-foto");
        const icone = cartao.querySelector(".miniatura-icone");
        if (postagem.foto_url) {
            foto.src = postagem.foto_url;
            foto.alt = "";
            icone.hidden = true;
        } else {
            foto.remove();
            icone.hidden = false;
        }

        const etiqueta = cartao.querySelector(".etiqueta-tipo");
        etiqueta.textContent = NOMES_TIPO[postagem.tipo];
        etiqueta.classList.add("etiqueta-" + postagem.tipo);

        cartao.querySelector(".cartao-postagem-titulo").textContent = postagem.titulo;

        const iso = dataDoCartao(postagem);
        const data = cartao.querySelector(".meta-data");
        data.dateTime = iso;
        data.textContent = formatarData(iso);

        if (postagem.tipo === "encontro" && postagem.local) {
            cartao.querySelector(".meta-local").textContent = postagem.local;
            cartao.querySelector(".meta-item-local").hidden = false;
        }

        cartao.querySelector(".meta-autor").textContent = postagem.autor_nome || "Membro da liga";

        //? BOTAO SO APARECE PRA QUEM PODE. QUEM DE FATO BARRA E O BACKEND
        if (podeMexer(postagem)) {
            cartao.querySelectorAll("[data-acao]").forEach((botao) => {
                botao.setAttribute("aria-label", `${botao.textContent.trim()}: ${postagem.titulo}`);
            });
        } else {
            cartao.querySelector(".cartao-postagem-acoes").remove();
        }

        listaPostagens.appendChild(cartao);
    });

    const vazio = visiveis.length === 0;
    estadoVazio.hidden = !vazio;
    listaPostagens.hidden = vazio;

    if (vazio) {
        const semNada = estado.postagens.length === 0;
        const nomeFiltro = { noticia: "notícia", artigo: "artigo", encontro: "encontro" }[estado.filtro];
        $("estado-vazio-titulo").textContent = semNada || !nomeFiltro
            ? "Nenhuma postagem ainda."
            : `Nenhum${estado.filtro === "noticia" ? "a" : ""} ${nomeFiltro} ainda.`;
        $("estado-vazio-texto").textContent = "Crie a primeira!";
    }
}

async function carregarLista() {
    avisoErroPainel.hidden = true;
    $("carregando-lista").hidden = false;
    listaPostagens.hidden = true;
    estadoVazio.hidden = true;
    try {
        estado.postagens = await servidor.listarPostagens();
        $("carregando-lista").hidden = true;
        desenharLista();
    } catch (erro) {
        if (await tratarSessao(erro)) return;
        $("carregando-lista").hidden = true;
        mostrarErroPainel("Não consegui carregar as postagens. " + erro.message);
    }
}

$("filtro-tipos").addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-filtro]");
    if (!botao) return;
    estado.filtro = botao.dataset.filtro;
    document.querySelectorAll("[data-filtro]").forEach((b) => b.setAttribute("aria-pressed", String(b === botao)));
    desenharLista();
});

listaPostagens.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-acao]");
    if (!botao) return;
    const id = botao.closest(".cartao-postagem").dataset.id;
    if (botao.dataset.acao === "editar") abrirFormulario(id);
    if (botao.dataset.acao === "excluir") pedirExclusao(id);
});

$("botao-nova-postagem").addEventListener("click", () => abrirFormulario(null));
$("botao-criar-primeira").addEventListener("click", () => abrirFormulario(null));

$("botao-sair").addEventListener("click", async () => {
    await signOut(auth);
    irParaLogin("saiu");
});

// Janela de exclusao
const janelaExcluir = $("janela-excluir");

function pedirExclusao(id) {
    const postagem = estado.postagens.find((p) => p.id === id);
    estado.excluindoId = id;
    $("janela-excluir-texto").textContent = `"${postagem.titulo}" vai sair do site e não dá para desfazer.`;
    janelaExcluir.showModal();
    $("botao-manter").focus();
}

$("botao-manter").addEventListener("click", () => janelaExcluir.close());

$("botao-confirmar-excluir").addEventListener("click", async () => {
    const id = estado.excluindoId;
    janelaExcluir.close();
    try {
        await servidor.excluir(id);
        estado.postagens = estado.postagens.filter((p) => p.id !== id);
        desenharLista();
        mostrarAvisoPainel("Postagem excluída.");
    } catch (erro) {
        if (await tratarSessao(erro)) return;
        mostrarErroPainel(erro.message);
    }
});


/* ==========================================================
   NOVA POSTAGEM / EDITAR
   ========================================================== */

const formulario = $("formulario-postagem");
const entradaTitulo = $("entrada-titulo");
const entradaTexto = $("entrada-texto");
const entradaData = $("entrada-data");
const botaoCalendario = $("botao-calendario");
const calendario = $("entrada-data-calendario");
const entradaLocal = $("entrada-local");
const entradaLink = $("entrada-link");
const entradaAluno = $("entrada-aluno");
const entradaOrientador = $("entrada-orientador");
const entradaFoto = $("entrada-foto");
const areaFotoVazia = $("botao-escolher-foto");
const previaFoto = $("previa-foto");
const previaImagem = $("previa-foto-imagem");
const botaoPublicar = $("botao-publicar");
const botaoCancelar = $("botao-cancelar");
const envioProgresso = $("envio-progresso");
const barraProgresso = $("barra-progresso");
const avisoErroPostagem = $("aviso-erro-postagem");
const envioSucesso = $("envio-sucesso");
const radiosTipo = formulario.querySelectorAll('input[name="tipo"]');

//? DATA: O CAMPO GUARDA SO OS DIGITOS EM digitosData E A MASCARA MONTA O TEXTO
let digitosData = "";

function definirData(texto) {
    entradaData.value = texto;
    digitosData = texto.replace(/\D/g, "");
}

entradaData.addEventListener("input", (evento) => {
    const apagando = (evento.inputType || "").startsWith("delete");
    const resultado = mascararData(entradaData.value, apagando, digitosData);
    digitosData = resultado.digitos;
    entradaData.value = resultado.texto;
    marcarErro("data", false);
});

//? CALENDARIO DO NAVEGADOR ABRE PELO BOTAO E PREENCHE O CAMPO DE TEXTO
botaoCalendario.addEventListener("click", () => {
    calendario.value = dataParaIso(entradaData.value) || "";
    if (typeof calendario.showPicker === "function") {
        try {
            calendario.showPicker();
            return;
        } catch (erro) { /* CAI NO PLANO B */ }
    }
    calendario.focus();
    calendario.click();
});

calendario.addEventListener("change", () => {
    if (calendario.value) definirData(isoParaTexto(calendario.value));
    marcarErro("data", false);
    entradaData.focus();
});

//? ORDEM = ORDEM NA TELA. O PRIMEIRO COM ERRO RECEBE O FOCO
const erros = {
    tipo: { campo: $("campo-tipo"), msg: $("erro-tipo") },
    titulo: { campo: entradaTitulo, msg: $("erro-titulo") },
    data: { campo: entradaData, msg: $("erro-data") },
    local: { campo: entradaLocal, msg: $("erro-local") },
    link: { campo: entradaLink, msg: $("erro-link") },
    aluno: { campo: entradaAluno, msg: $("erro-aluno") },
    orientador: { campo: entradaOrientador, msg: $("erro-orientador") },
    texto: { campo: entradaTexto, msg: $("erro-texto") },
    foto: { campo: $("campo-foto"), msg: $("erro-foto") },
};

function marcarErro(nome, temErro) {
    erros[nome].msg.hidden = !temErro;
    if (temErro) erros[nome].campo.setAttribute("aria-invalid", "true");
    else erros[nome].campo.removeAttribute("aria-invalid");
}

function tipoAtual() {
    return estado.editandoId ? estado.tipoEditando : formulario.elements.tipo.value;
}

//? MOSTRA SO OS CAMPOS DO TIPO ESCOLHIDO E REFAZ A NUMERACAO DOS PASSOS
function atualizarCamposPorTipo() {
    const tipo = tipoAtual();
    formulario.querySelectorAll("[data-tipos]").forEach((campo) => {
        campo.hidden = !tipo || !campo.dataset.tipos.split(" ").includes(tipo);
    });

    $("rotulo-texto-nome").textContent = tipo === "artigo" ? "Texto de apresentação" : "Texto";
    entradaTexto.placeholder = tipo === "artigo"
        ? "Apresente o artigo em poucas linhas..."
        : "Conte aqui o que aconteceu ou o que vai acontecer...";

    formulario.querySelectorAll(".campo:not([hidden]) .passo-numero").forEach((numero, i) => {
        numero.textContent = String(i + 1);
    });
}

function mostrarFoto(endereco) {
    previaImagem.src = endereco || "";
    previaFoto.hidden = !endereco;
    areaFotoVazia.hidden = Boolean(endereco);
}

function abrirFormulario(id) {
    const postagem = id ? estado.postagens.find((p) => p.id === id) : null;

    formulario.reset();
    definirData("");
    Object.keys(erros).forEach((nome) => marcarErro(nome, false));
    avisoErroPostagem.hidden = true;
    envioProgresso.hidden = true;
    envioSucesso.hidden = true;
    formulario.hidden = false;

    estado.editandoId = id;
    estado.tipoEditando = postagem ? postagem.tipo : null;
    estado.fotoReduzida = null;
    estado.fotoPath = null;
    estado.fotoAtual = postagem ? postagem.foto_url : null;

    $("titulo-nova-postagem").textContent = postagem ? "Editar postagem" : "Nova postagem";
    botaoPublicar.dataset.textoOriginal = postagem ? "Salvar mudanças" : "Publicar";
    botaoPublicar.querySelector(".botao-texto").textContent = botaoPublicar.dataset.textoOriginal;

    //? TIPO NAO MUDA DEPOIS DE CRIADO (O BACKEND TAMBEM RECUSA)
    radiosTipo.forEach((radio) => { radio.disabled = Boolean(postagem); });
    $("dica-tipo-travado").hidden = !postagem;

    if (postagem) {
        formulario.elements.tipo.value = postagem.tipo;
        entradaTitulo.value = postagem.titulo;
        entradaTexto.value = postagem.texto || "";
        definirData(postagem.data_evento ? isoParaTexto(postagem.data_evento) : "");
        entradaLocal.value = postagem.local || "";
        entradaLink.value = postagem.link_externo || "";
        entradaAluno.value = postagem.aluno_autor || "";
        entradaOrientador.value = postagem.orientador || "";
    }
    atualizarCamposPorTipo();
    mostrarFoto(estado.fotoAtual);

    mostrarTela("nova-postagem");
}

function voltarAoPainel() {
    if (history.state && history.state.tela === "nova-postagem") history.back();
    else mostrarTela("painel", { historico: "trocar" });
}

//? REDUZ A FOTO NO CELULAR ANTES DE ENVIAR: LADO MAIOR ATE 1600PX, EM JPEG
function reduzirFoto(arquivo, ladoMaximo = 1600, qualidade = 0.82) {
    return new Promise((resolver, rejeitar) => {
        const endereco = URL.createObjectURL(arquivo);
        const imagem = new Image();
        imagem.onload = () => {
            const escala = Math.min(1, ladoMaximo / Math.max(imagem.width, imagem.height));
            const tela = document.createElement("canvas");
            tela.width = Math.round(imagem.width * escala);
            tela.height = Math.round(imagem.height * escala);
            tela.getContext("2d").drawImage(imagem, 0, 0, tela.width, tela.height);
            URL.revokeObjectURL(endereco);
            tela.toBlob((blob) => (blob ? resolver(blob) : rejeitar(new Error("foto"))), "image/jpeg", qualidade);
        };
        imagem.onerror = () => {
            URL.revokeObjectURL(endereco);
            rejeitar(new Error("foto"));
        };
        imagem.src = endereco;
    });
}

entradaFoto.addEventListener("change", async () => {
    const arquivo = entradaFoto.files && entradaFoto.files[0];
    if (!arquivo) return;
    try {
        estado.fotoReduzida = await reduzirFoto(arquivo);
        estado.fotoPath = null; // FOTO NOVA, AINDA NAO ENVIADA
        mostrarFoto(URL.createObjectURL(estado.fotoReduzida));
        marcarErro("foto", false);
    } catch (erro) {
        erros.foto.msg.textContent = "Não foi possível abrir esta foto. Tente outra.";
        marcarErro("foto", true);
    }
    entradaFoto.value = "";
});

formulario.addEventListener("change", (evento) => {
    if (evento.target.name === "tipo") {
        marcarErro("tipo", false);
        atualizarCamposPorTipo();
    }
});

[
    [entradaTitulo, "titulo"], [entradaTexto, "texto"], [entradaLocal, "local"],
    [entradaLink, "link"], [entradaAluno, "aluno"], [entradaOrientador, "orientador"],
].forEach(([campo, nome]) => campo.addEventListener("input", () => marcarErro(nome, false)));

function validar() {
    const tipo = tipoAtual();
    const temFoto = tipo === "noticia" || tipo === "encontro";
    const dataIso = dataParaIso(entradaData.value);
    const problemas = {
        tipo: !tipo,
        titulo: !entradaTitulo.value.trim(),
        data: temFoto && !dataIso,
        local: tipo === "encontro" && !entradaLocal.value.trim(),
        link: tipo === "artigo" && !/^https?:\/\/\S+$/i.test(entradaLink.value.trim()),
        aluno: tipo === "artigo" && !entradaAluno.value.trim(),
        orientador: tipo === "artigo" && !entradaOrientador.value.trim(),
        texto: !entradaTexto.value.trim(),
        foto: temFoto && !estado.fotoReduzida && !estado.fotoAtual,
    };
    erros.foto.msg.textContent = "Escolha uma foto.";
    erros.data.msg.textContent = entradaData.value.trim()
        ? "Data inválida. Use dia/mês/ano, utilize uma data existente!."
        : "Escolha a data.";
    Object.entries(problemas).forEach(([nome, temErro]) => marcarErro(nome, temErro));

    const primeiro = Object.keys(problemas).find((nome) => problemas[nome]);
    if (primeiro) {
        const alvo = primeiro === "tipo" ? formulario.querySelector('input[name="tipo"]')
            : primeiro === "foto" ? entradaFoto : erros[primeiro].campo;
        erros[primeiro].campo.scrollIntoView({ behavior: "smooth", block: "center" });
        alvo.focus({ preventScroll: true });
        return null;
    }

    const dados = { tipo, titulo: entradaTitulo.value.trim(), texto: entradaTexto.value.trim() };
    if (tipo === "noticia" || tipo === "encontro") dados.data_evento = dataIso;
    if (tipo === "encontro") dados.local = entradaLocal.value.trim();
    if (tipo === "artigo") {
        dados.link_externo = entradaLink.value.trim();
        dados.aluno_autor = entradaAluno.value.trim();
        dados.orientador = entradaOrientador.value.trim();
    }
    return dados;
}

function atualizarProgresso(porcentagem) {
    const valor = Math.round(porcentagem);
    barraProgresso.setAttribute("aria-valuenow", String(valor));
    $("barra-progresso-preenchimento").style.width = valor + "%";
    $("envio-porcentagem").textContent = valor + "%";
}

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    avisoErroPostagem.hidden = true;

    const dados = validar();
    if (!dados) return;

    atualizarProgresso(5);
    envioProgresso.hidden = false;
    botaoCancelar.disabled = true;
    definirCarregando(botaoPublicar, true, "Enviando...");

    try {
        //? FOTO PRIMEIRO (0 A 90%). SE O POST FALHAR E A PESSOA TENTAR DE NOVO, NAO ENVIA A FOTO 2 VEZES
        if (estado.fotoReduzida && !estado.fotoPath) {
            estado.fotoPath = await servidor.enviarFoto(estado.fotoReduzida, (parte) => atualizarProgresso(5 + parte * 85));
        }
        if (estado.fotoPath) dados.foto_path = estado.fotoPath;
        atualizarProgresso(92);

        const salva = estado.editandoId
            ? await servidor.editar(estado.editandoId, dados)
            : await servidor.criar(dados);
        atualizarProgresso(100);

        if (estado.editandoId) estado.postagens = estado.postagens.map((p) => (p.id === salva.id ? salva : p));
        else estado.postagens.unshift(salva);
        desenharLista();

        formulario.hidden = true;
        $("envio-sucesso-titulo").textContent = estado.editandoId ? "Mudanças salvas!" : "Publicado!";
        envioSucesso.hidden = false;
        $("envio-sucesso-titulo").focus();
        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (erro) {
        if (await tratarSessao(erro)) return;
        $("texto-erro-postagem").textContent = erro instanceof ApiErro
            ? erro.message
            : "Não foi possível publicar. Confira sua internet e toque em Publicar de novo.";
        avisoErroPostagem.hidden = false;
        avisoErroPostagem.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
        envioProgresso.hidden = true;
        botaoCancelar.disabled = false;
        definirCarregando(botaoPublicar, false);
    }
});

botaoCancelar.addEventListener("click", voltarAoPainel);
$("botao-voltar-painel").addEventListener("click", voltarAoPainel);
$("botao-ver-painel").addEventListener("click", voltarAoPainel);


/* ---------- Inicio ---------- */

async function iniciar() {
    history.replaceState({ tela: "carregando" }, "", location.pathname + location.search);

    const usuarioFirebase = await esperarUsuario();
    if (!usuarioFirebase) return irParaLogin("sessao");

    try {
        estado.usuario = await servidor.eu();
    } catch (erro) {
        if (await tratarSessao(erro)) return;
        $("tela-carregando").querySelector("p").textContent = erro.message;
        return;
    }

    preencherUsuario();
    mostrarTela("painel", { historico: "trocar" });
    await carregarLista();
}

iniciar();
