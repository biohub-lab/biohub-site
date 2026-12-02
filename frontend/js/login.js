import { signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { auth, matriculaParaEmail, chamarApi, esperarUsuario, ApiErro } from "./api.js";
import { ativarCamposFixos } from "./campos.js";

ativarCamposFixos();

const form = document.querySelector("#login-form");
const campoMatricula = document.querySelector("#matricula");
const campoSenha = document.querySelector("#password");
const botao = document.querySelector("#btn-login");
const caixa = document.querySelector("#login-message");
const caixaTexto = document.querySelector("#login-message-text");
const botaoOlho = document.querySelector("#visible-password-btn");

function mostrarMensagem(tipo, texto) {
    caixa.className = "login-alert is-" + tipo;
    caixaTexto.textContent = texto;
    caixa.hidden = false;
}

function carregando(sim) {
    botao.disabled = sim;
    botao.classList.toggle("is-loading", sim);
    botao.setAttribute("aria-busy", String(sim));
}

function marcarInvalido(...campos) {
    [campoMatricula, campoSenha].forEach((c) => c.removeAttribute("aria-invalid"));
    campos.forEach((c) => c.setAttribute("aria-invalid", "true"));
}

function mensagemDoFirebase(codigo) {
    switch (codigo) {
        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
        case "auth/invalid-email":
            return "Matrícula ou senha incorretas.";
        case "auth/user-disabled":
            return "Seu acesso foi desativado. Entre em contato com a liga.";
        case "auth/too-many-requests":
            return "Muitas tentativas. Espere alguns minutos e tente de novo.";
        case "auth/network-request-failed":
            return "Não consegui falar com o servidor de login do Google. Verifique a internet, desative bloqueadores (adblock/VPN) ou teste numa aba anônima.";
        default:
            return "Não foi possível entrar agora. Tente de novo em instantes.";
    }
}

botaoOlho.addEventListener("click", () => {
    const mostrando = campoSenha.type === "text";
    campoSenha.type = mostrando ? "password" : "text";
    botaoOlho.setAttribute("aria-pressed", String(!mostrando));
    botaoOlho.setAttribute("aria-label", mostrando ? "Mostrar senha" : "Ocultar senha");
    botaoOlho.querySelector(".visually-hidden").textContent = mostrando ? "Mostrar" : "Ocultar";
});

const motivo = new URLSearchParams(location.search).get("motivo");
if (motivo === "revogado") mostrarMensagem("error", "Seu acesso foi desativado. Entre em contato com a liga.");
if (motivo === "sessao") mostrarMensagem("info", "Sua sessão acabou. Entre de novo.");
if (motivo === "saiu") mostrarMensagem("info", "Você saiu da Área da Liga.");

form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    caixa.hidden = true;

    const matricula = campoMatricula.value.trim();
    const senha = campoSenha.value;
    if (!matricula) { marcarInvalido(campoMatricula); mostrarMensagem("error", "Digite sua matrícula."); return campoMatricula.focus(); }
    if (!/^[0-9]{12}$/.test(matricula)) { marcarInvalido(campoMatricula); mostrarMensagem("error", "A matrícula tem 12 números."); return campoMatricula.focus(); }
    if (!senha) { marcarInvalido(campoSenha); mostrarMensagem("error", "Digite sua senha."); return campoSenha.focus(); }
    if (senha.length < 6 || senha.length > 32) { marcarInvalido(campoSenha); mostrarMensagem("error", "A senha tem de 6 a 32 caracteres."); return campoSenha.focus(); }
    marcarInvalido();

    carregando(true);
    try {

        await signInWithEmailAndPassword(auth, matriculaParaEmail(matricula), senha);
    } catch (erro) {
        carregando(false);
        console.error("Falha no login (Firebase):", erro.code, erro.message, erro);

        const erroDeCredencial = [
            "auth/invalid-credential", "auth/wrong-password",
            "auth/user-not-found", "auth/invalid-email",
        ].includes(erro.code);
        if (erroDeCredencial) marcarInvalido(campoMatricula, campoSenha); else marcarInvalido();
        const detalhe = erroDeCredencial ? "" : " (código: " + (erro.code || "desconhecido") + ")";
        return mostrarMensagem("error", mensagemDoFirebase(erro.code) + detalhe);
    }

    try {

        const eu = await chamarApi("/api/me");
        mostrarMensagem("success", "Bem-vindo(a), " + eu.nome + "! Entrando...");
        setTimeout(() => { location.href = "painel.html"; }, 700);
    } catch (erro) {
        carregando(false);
        if (erro instanceof ApiErro && (erro.status === 401 || erro.status === 403)) {
            //! DESLOGA PRA NAO FICAR LOGADO PELA METADE
            await signOut(auth);
        }
        const localSemFlask = ["localhost", "127.0.0.1"].includes(location.hostname)
            && erro instanceof ApiErro && erro.codigo === "REDE";
        mostrarMensagem(
            "error",
            localSemFlask
                ? "Autenticado no Firebase, mas a API local (127.0.0.1:5000) não está rodando. Inicie o backend Flask (python backend/app.py) ou acesse pelo link da Vercel."
                : erro.message
        );
    }
});

esperarUsuario().then(async (usuario) => {
    if (!usuario || motivo) return;
    try {
        await chamarApi("/api/me");
        location.replace("painel.html");
    } catch {  }
});
