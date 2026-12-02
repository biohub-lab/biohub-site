'use strict';

/**
 * BioHub-LAB — main.js
 * 1) Barra de ícones mobile: tocar na aba ativa rola suavemente de volta ao topo.
 * 2) Fallback da Área da Liga quando aberta via file:// (onde o navegador bloqueia
 *    scripts ES Module por CORS): mantém o botão "olho" da senha funcionando,
 *    impede o reload silencioso do formulário e orienta a abrir via HTTP/Vercel.
 */
document.addEventListener('DOMContentLoaded', () => {
    const linksAtivos = document.querySelectorAll('.barra-navegacao-mobile a[aria-current="page"]');
    linksAtivos.forEach((link) => {
        link.addEventListener('click', (evento) => {
            if (!window.location.hash) {
                evento.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
    });

    // Quando aberto direto da pasta (file://), <script type="module" src="js/login.js">
    // é bloqueado pelo navegador. Este fallback evita reload e mantém a UI responsiva.
    if (window.location.protocol === 'file:') {
        const formLogin = document.getElementById('login-form');
        const campoMatricula = document.getElementById('matricula');
        const campoSenha = document.getElementById('password');
        const botaoOlho = document.getElementById('visible-password-btn');
        const caixaAlerta = document.getElementById('login-message');
        const textoAlerta = document.getElementById('login-message-text');

        if (botaoOlho && campoSenha) {
            botaoOlho.addEventListener('click', () => {
                const mostrando = campoSenha.type === 'text';
                campoSenha.type = mostrando ? 'password' : 'text';
                botaoOlho.setAttribute('aria-pressed', String(!mostrando));
                botaoOlho.setAttribute('aria-label', mostrando ? 'Mostrar senha' : 'Ocultar senha');
                const rotuloOculto = botaoOlho.querySelector('.visually-hidden');
                if (rotuloOculto) {
                    rotuloOculto.textContent = mostrando ? 'Mostrar' : 'Ocultar';
                }
            });
        }

        if (campoMatricula) {
            campoMatricula.addEventListener('input', () => {
                const limpo = campoMatricula.value.replace(/[^0-9]/g, '').slice(0, 12);
                if (limpo !== campoMatricula.value) {
                    campoMatricula.value = limpo;
                }
            });
        }

        if (formLogin) {
            formLogin.addEventListener('submit', (evento) => {
                evento.preventDefault();
                if (caixaAlerta && textoAlerta) {
                    caixaAlerta.className = 'login-alert is-info';
                    textoAlerta.textContent = 'Você abriu o arquivo direto da pasta (file://), onde o navegador bloqueia o login do Firebase. Para entrar na Área da Liga, acesse pelo link de Preview da Vercel ou abra com Live Server + backend Flask ativo.';
                    caixaAlerta.hidden = false;
                }
            });
        }
    }
});
