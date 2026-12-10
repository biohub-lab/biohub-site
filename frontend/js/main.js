'use strict';

/**
 * BioHub-LAB — main.js
 * Interações compartilhadas da barra de ícones mobile do Alexandre:
 * tocar na aba já ativa rola suavemente de volta ao topo da página.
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

    // Controla o dropdown do menu hambúrguer mobile no header da aba Início
    const botaoMenu = document.getElementById('botao-menu-mobile');
    const dropdownMenu = document.getElementById('menu-dropdown-mobile');
    if (botaoMenu && dropdownMenu) {
        const fecharMenu = (devolverFoco = false) => {
            if (dropdownMenu.hidden) return;
            dropdownMenu.hidden = true;
            botaoMenu.setAttribute('aria-expanded', 'false');
            botaoMenu.setAttribute('aria-label', 'Abrir menu de navegação');
            if (devolverFoco) botaoMenu.focus();
        };

        botaoMenu.addEventListener('click', (evento) => {
            evento.stopPropagation();
            const abrir = dropdownMenu.hidden;
            dropdownMenu.hidden = !abrir;
            botaoMenu.setAttribute('aria-expanded', String(abrir));
            botaoMenu.setAttribute('aria-label', abrir ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
        });

        dropdownMenu.querySelectorAll('a').forEach((item) => {
            item.addEventListener('click', () => fecharMenu(false));
        });

        document.addEventListener('click', (evento) => {
            if (!dropdownMenu.hidden && !dropdownMenu.contains(evento.target) && !botaoMenu.contains(evento.target)) {
                fecharMenu(false);
            }
        });

        document.addEventListener('keydown', (evento) => {
            if (evento.key === 'Escape') fecharMenu(true);
        });
    }
});


/* ==========================================================
   HOME: 3 ULTIMAS NOTICIAS VINDAS DO BANCO
   Mesma regra da aba Noticias: mais recente por data_evento,
   o primeiro vira destaque. Vale so para a pagina que tem o
   #grid-noticias-home (as outras paginas tambem carregam o main.js)
   ========================================================== */
(function () {
    const grid = document.getElementById("grid-noticias-home");
    if (!grid) return;
    const mensagemEl = document.getElementById("mensagem-noticias-home");

    const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

    //? NAO USAR new Date("2026-12-05"): VIRA UTC E NO BRASIL MOSTRA O DIA 04
    function formatarData(iso) {
        const [ano, mes, dia] = String(iso || "").split("-");
        return dia ? `${dia} ${MESES[Number(mes) - 1]} ${ano}` : "";
    }

    function resumo(texto) {
        const limpo = String(texto || "").replace(/\s+/g, " ").trim();
        return limpo.length > 180 ? limpo.slice(0, 177).trim() + "..." : limpo;
    }

    function porData(a, b) {
        return (b.data_evento || "").localeCompare(a.data_evento || "") || b.criado_em.localeCompare(a.criado_em);
    }

    function mostrarMensagem(texto) {
        mensagemEl.textContent = texto;
        mensagemEl.hidden = !texto;
    }

    function criarCard(n, destaque) {
        const card = document.createElement("article");
        card.className = destaque ? "cartao-noticia destaque card-clicavel" : "cartao-noticia card-clicavel";

        const link = document.createElement("a");
        link.className = "cartao-noticia-link";
        link.href = "noticia.html?id=" + encodeURIComponent(n.id);

        const corpo = document.createElement("div");
        corpo.className = "cartao-noticia-corpo";

        const h3 = document.createElement("h3");
        h3.textContent = n.titulo;
        corpo.append(h3);

        if (destaque) {
            const p = document.createElement("p");
            p.textContent = resumo(n.texto);
            corpo.append(p);
        }

        const meta = document.createElement("p");
        meta.className = "meta";
        const data = document.createElement("time");
        data.dateTime = n.data_evento || "";
        data.textContent = formatarData(n.data_evento);
        meta.append(data);
        corpo.append(meta);

        if (n.foto_url) {
            const img = document.createElement("img");
            img.src = n.foto_url;
            img.alt = "";
            link.append(img);
        }
        link.append(corpo);
        card.append(link);
        return card;
    }

    async function carregar() {
        let noticias;
        try {
            //? import() DINAMICO: SO A HOME CARREGA O api.js (E O FIREBASE). O main.js CONTINUA SCRIPT NORMAL
            const { chamarApi } = await import("./api.js");
            noticias = await chamarApi("/api/posts?tipo=noticia");
        } catch (erro) {
            console.error(erro);
            return mostrarMensagem("Não foi possível carregar as notícias agora.");
        }

        const ultimas = noticias.sort(porData).slice(0, 3);
        if (ultimas.length === 0) return mostrarMensagem("Ainda não há notícias publicadas.");

        grid.replaceChildren(...ultimas.map((n, i) => criarCard(n, i === 0)));
        mostrarMensagem("");
    }

    carregar();
})();


/* 
   HOME:! NUMEROS DA BARRA (NOTICIAS E ALUNOS) VINDOS DA API
   ESSA E UMA FUNCCAO QUE CHAMA A api.js PARA MOSTRAS OS DADOS A TELA(INDEX.HTML)
 */
(function () {
    const numeros = document.querySelectorAll("[data-estatistica]");
    if (numeros.length === 0) return;

    //? 2 DIGITOS COMO NO DESIGN. PASSOU DE 99 MOSTRA NORMAL
    const formatar = (n) => String(n).padStart(2, "0");

    async function carregar() {
        try {
            const { chamarApi } = await import("./api.js");
            const dados = await chamarApi("/api/estatisticas");
            numeros.forEach((el) => {
                const valor = dados[el.dataset.estatistica];
                if (typeof valor === "number") el.textContent = formatar(valor);
            });
        } catch (erro) {
            //? FALHOU: FICA O "—" DO HTML, SEM NUMERO INVENTADO
            console.error(erro);
        }
    }

    carregar();
})();
