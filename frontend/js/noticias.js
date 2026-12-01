'use strict';

/**
 * BioHub-LAB — Controle da aba de Notícias (noticias.js)
 * Mescla a Barra de Pesquisa sem acentos e Ordenação por Publicação (Alexandre)
 * com a Notícia Destaque, Últimas Notícias e Paginação de 4 itens (Davi),
 * além de integrar novas postagens da API (/api/posts?tipo=noticia) sem criar novos HTMLs.
 */
document.addEventListener('DOMContentLoaded', () => {
    // Redireciona hashes legados (#noticia-congresso) direto para a página dinâmica noticia.html
    if (window.location.hash && window.location.hash.startsWith('#noticia-')) {
        const slugLegado = window.location.hash.slice('#noticia-'.length);
        if (slugLegado) {
            window.location.replace(`noticia.html?id=${encodeURIComponent(slugLegado)}`);
            return;
        }
    }

    const inputBusca = document.getElementById('busca-noticias');
    const botaoLimparBusca = document.getElementById('btn-limpar-busca');

    const seletorOrdenacao = document.getElementById('seletor-ordenacao');
    const botaoOrdenacao = document.getElementById('btn-ordem-noticias');
    const textoOrdemAtual = document.getElementById('texto-ordem-atual');
    const menuOrdenacao = document.getElementById('menu-ordem-noticias');
    const opcoesOrdenacao = Array.from(document.querySelectorAll('.opcao-ordenacao'));

    const cardDestaque = document.getElementById('noticia-destaque-card');
    const secaoListagem = document.getElementById('secao-ultimas-noticias');
    const containerLista = document.getElementById('noticias-lista');
    const mensagemVazio = document.getElementById('mensagem-sem-resultados');
    const paginacaoEl = document.getElementById('paginacao-noticias');

    if (!containerLista) return;

    const ITENS_POR_PAGINA = 4;
    const ROTULOS_ORDENACAO = {
        recentes: 'Mais recentes primeiro',
        antigas: 'Mais antigas primeiro'
    };

    const estado = {
        termoBusca: '',
        ordenacao: 'recentes',
        paginaAtual: 1
    };

    function normalizarTexto(valor) {
        if (!valor) return '';
        return String(valor)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase('pt-BR')
            .trim();
    }

    function obterTimestampItem(itemEl) {
        const timeEl = itemEl.querySelector('time[datetime]');
        const iso = itemEl.dataset.publicacao || (timeEl ? timeEl.getAttribute('datetime') : '');
        const ts = Date.parse(iso);
        return Number.isNaN(ts) ? 0 : ts;
    }

    let todosOsItens = Array.from(containerLista.querySelectorAll('.noticia-item'));
    const indiceItens = new Map();

    function indexarItem(itemEl, indiceOriginal) {
        const idNoticia = itemEl.dataset.noticiaId || '';
        const dadosExtras = window.BioHubNoticiasDados
            ? window.BioHubNoticiasDados.obterPorId(idNoticia)
            : null;

        const textoExtra = dadosExtras
            ? [
                dadosExtras.editoria,
                dadosExtras.lead,
                ...(dadosExtras.secoes || []).flatMap((s) => [s.subtitulo, ...(s.paragrafos || [])])
            ].join(' ')
            : '';

        indiceItens.set(itemEl, {
            indiceOriginal,
            timestamp: obterTimestampItem(itemEl),
            textoBusca: normalizarTexto(`${itemEl.textContent} ${textoExtra}`)
        });
    }

    todosOsItens.forEach((itemEl, idx) => indexarItem(itemEl, idx));

    const textoBuscaDestaque = cardDestaque
        ? normalizarTexto(
            `${cardDestaque.textContent} ${
                window.BioHubNoticiasDados && window.BioHubNoticiasDados.obterDestaque()
                    ? window.BioHubNoticiasDados.obterDestaque().lead
                    : ''
            }`
        )
        : '';

    function renderizarPaginacao(totalPaginas) {
        if (!paginacaoEl) return;
        paginacaoEl.replaceChildren();
        paginacaoEl.hidden = totalPaginas <= 1;
        if (totalPaginas <= 1) return;

        function adicionarLink(rotulo, paginaAlvo, classeCss, ariaLabel) {
            const link = document.createElement('a');
            link.href = '#secao-ultimas-noticias';
            link.className = classeCss;
            link.textContent = rotulo;

            if (ariaLabel) {
                link.setAttribute('aria-label', ariaLabel);
            }

            if (paginaAlvo === estado.paginaAtual && classeCss.includes('pagina-numero')) {
                link.classList.add('atual');
                link.setAttribute('aria-current', 'page');
            }

            const desabilitado =
                paginaAlvo < 1 ||
                paginaAlvo > totalPaginas ||
                (paginaAlvo === estado.paginaAtual && classeCss.includes('pagina-seta'));

            if (desabilitado) {
                link.classList.add('desativada');
                link.setAttribute('aria-disabled', 'true');
            } else {
                link.addEventListener('click', (evento) => {
                    evento.preventDefault();
                    estado.paginaAtual = paginaAlvo;
                    atualizarListaEPaginacao();
                    if (secaoListagem) {
                        secaoListagem.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });
            }

            paginacaoEl.appendChild(link);
        }

        adicionarLink('←', estado.paginaAtual - 1, 'pagina-seta', 'Página anterior');
        for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {
            adicionarLink(String(pagina), pagina, 'pagina-numero', `Página ${pagina}`);
        }
        adicionarLink('→', estado.paginaAtual + 1, 'pagina-seta', 'Próxima página');
    }

    function atualizarListaEPaginacao() {
        const temBusca = estado.termoBusca.length > 0;

        if (botaoLimparBusca) {
            botaoLimparBusca.hidden = !temBusca;
        }

        if (cardDestaque) {
            const destaqueCombina = !temBusca || textoBuscaDestaque.includes(estado.termoBusca);
            cardDestaque.style.display = destaqueCombina ? '' : 'none';
        }

        // 1) Ordena os itens conforme o seletor de Publicação (Mais recentes vs Mais antigas)
        const itensOrdenados = [...todosOsItens].sort((a, b) => {
            const dadosA = indiceItens.get(a);
            const dadosB = indiceItens.get(b);
            const diff = estado.ordenacao === 'antigas'
                ? dadosA.timestamp - dadosB.timestamp
                : dadosB.timestamp - dadosA.timestamp;

            if (diff !== 0) return diff;
            return dadosA.indiceOriginal - dadosB.indiceOriginal;
        });

        // Reinsere no DOM respeitando a ordem escolhida
        const fragmento = document.createDocumentFragment();
        itensOrdenados.forEach((item) => fragmento.appendChild(item));
        containerLista.appendChild(fragmento);

        // 2) Filtra pelo termo da barra de pesquisa
        const itensFiltrados = itensOrdenados.filter((item) => {
            if (!temBusca) return true;
            const dados = indiceItens.get(item);
            return dados && dados.textoBusca.includes(estado.termoBusca);
        });

        // 3) Aplica a paginação do Davi (4 notícias por página)
        const totalPaginas = Math.max(1, Math.ceil(itensFiltrados.length / ITENS_POR_PAGINA));
        estado.paginaAtual = Math.min(estado.paginaAtual, totalPaginas);

        const inicio = (estado.paginaAtual - 1) * ITENS_POR_PAGINA;
        const visiveisSet = new Set(itensFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA));

        todosOsItens.forEach((item) => {
            item.style.display = visiveisSet.has(item) ? '' : 'none';
        });

        if (mensagemVazio) {
            mensagemVazio.hidden = itensFiltrados.length > 0;
        }

        containerLista.style.display = itensFiltrados.length > 0 ? '' : 'none';
        renderizarPaginacao(totalPaginas);
    }

    // Controle do seletor customizado de Publicação (Alexandre)
    function atualizarUIOrdenacao() {
        const rotulo = ROTULOS_ORDENACAO[estado.ordenacao] || ROTULOS_ORDENACAO.recentes;

        if (textoOrdemAtual) {
            textoOrdemAtual.textContent = rotulo;
        }

        if (botaoOrdenacao) {
            botaoOrdenacao.setAttribute('aria-label', `Ordenar por publicação: ${rotulo}`);
        }

        opcoesOrdenacao.forEach((opcao) => {
            const ativo = (opcao.dataset.valor || 'recentes') === estado.ordenacao;
            opcao.classList.toggle('ativo', ativo);
            opcao.setAttribute('aria-selected', String(ativo));
        });
    }

    function fecharMenuOrdenacao(devolverFoco = false) {
        if (!menuOrdenacao || menuOrdenacao.hidden) return;
        menuOrdenacao.hidden = true;
        if (botaoOrdenacao) {
            botaoOrdenacao.setAttribute('aria-expanded', 'false');
            if (devolverFoco) botaoOrdenacao.focus();
        }
    }

    function abrirMenuOrdenacao() {
        if (!menuOrdenacao) return;
        menuOrdenacao.hidden = false;
        if (botaoOrdenacao) {
            botaoOrdenacao.setAttribute('aria-expanded', 'true');
        }
        const selecionada = opcoesOrdenacao.find(
            (op) => (op.dataset.valor || 'recentes') === estado.ordenacao
        );
        if (selecionada) selecionada.focus();
    }

    // Eventos da busca
    if (inputBusca) {
        inputBusca.addEventListener('input', () => {
            estado.termoBusca = normalizarTexto(inputBusca.value);
            estado.paginaAtual = 1;
            atualizarListaEPaginacao();
        });
    }

    if (botaoLimparBusca && inputBusca) {
        botaoLimparBusca.addEventListener('click', () => {
            inputBusca.value = '';
            estado.termoBusca = '';
            estado.paginaAtual = 1;
            atualizarListaEPaginacao();
            inputBusca.focus();
        });
    }

    // Eventos da ordenação por publicação
    if (botaoOrdenacao && menuOrdenacao) {
        botaoOrdenacao.addEventListener('click', () => {
            if (menuOrdenacao.hidden) {
                abrirMenuOrdenacao();
            } else {
                fecharMenuOrdenacao(false);
            }
        });

        botaoOrdenacao.addEventListener('keydown', (evento) => {
            if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
                evento.preventDefault();
                abrirMenuOrdenacao();
            }
        });
    }

    opcoesOrdenacao.forEach((opcao, indice) => {
        opcao.addEventListener('click', () => {
            estado.ordenacao = opcao.dataset.valor || 'recentes';
            estado.paginaAtual = 1;
            atualizarUIOrdenacao();
            fecharMenuOrdenacao(true);
            atualizarListaEPaginacao();
        });

        opcao.addEventListener('keydown', (evento) => {
            if (evento.key === 'Enter' || evento.key === ' ') {
                evento.preventDefault();
                estado.ordenacao = opcao.dataset.valor || 'recentes';
                estado.paginaAtual = 1;
                atualizarUIOrdenacao();
                fecharMenuOrdenacao(true);
                atualizarListaEPaginacao();
                return;
            }

            if (evento.key === 'ArrowDown') {
                evento.preventDefault();
                const proxima = opcoesOrdenacao[(indice + 1) % opcoesOrdenacao.length];
                if (proxima) proxima.focus();
            } else if (evento.key === 'ArrowUp') {
                evento.preventDefault();
                const anterior = opcoesOrdenacao[(indice - 1 + opcoesOrdenacao.length) % opcoesOrdenacao.length];
                if (anterior) anterior.focus();
            } else if (evento.key === 'Tab') {
                fecharMenuOrdenacao(false);
            }
        });
    });

    document.addEventListener('click', (evento) => {
        if (seletorOrdenacao && !seletorOrdenacao.contains(evento.target)) {
            fecharMenuOrdenacao(false);
        }
    });

    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape') {
            if (menuOrdenacao && !menuOrdenacao.hidden) {
                fecharMenuOrdenacao(true);
            } else if (inputBusca && document.activeElement === inputBusca && inputBusca.value !== '') {
                inputBusca.value = '';
                estado.termoBusca = '';
                estado.paginaAtual = 1;
                atualizarListaEPaginacao();
            }
        }
    });

    // Cria elementos de notícia vindos da API Flask (/api/posts?tipo=noticia) sem innerHTML (anti-XSS)
    function criarElementoNoticiaApi(noticia) {
        const article = document.createElement('article');
        article.className = 'noticia-item';
        article.dataset.noticiaId = noticia.id;
        article.dataset.publicacao = noticia.dataIso || '';

        const urlDetalhe = `noticia.html?id=${encodeURIComponent(noticia.id)}`;

        const linkImg = document.createElement('a');
        linkImg.href = urlDetalhe;
        linkImg.className = 'noticia-item-imagem';

        if (noticia.imagem) {
            const img = document.createElement('img');
            img.src = noticia.imagem;
            img.alt = noticia.altImagem || noticia.titulo;
            img.addEventListener('error', () => { img.style.display = 'none'; });
            linkImg.appendChild(img);
        }

        const conteudo = document.createElement('div');
        conteudo.className = 'noticia-item-conteudo';

        const h3 = document.createElement('h3');
        const linkTitulo = document.createElement('a');
        linkTitulo.href = urlDetalhe;
        linkTitulo.textContent = noticia.titulo;
        h3.appendChild(linkTitulo);

        const resumoP = document.createElement('p');
        resumoP.textContent = noticia.resumo;

        const metaDiv = document.createElement('div');
        metaDiv.className = 'noticia-item-meta';

        const timeEl = document.createElement('time');
        if (noticia.dataIso) timeEl.setAttribute('datetime', noticia.dataIso);
        timeEl.textContent = noticia.dataCurta || noticia.dataIso || '';

        const autorSpan = document.createElement('span');
        autorSpan.textContent = `Por ${noticia.autor}`;

        metaDiv.append(timeEl, autorSpan);
        conteudo.append(h3, resumoP, metaDiv);
        article.append(linkImg, conteudo);
        return article;
    }

    async function carregarPostagensApiSeExistirem() {
        if (!window.BioHubNoticiasDados) return;
        const rodandoLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
        const baseApi = rodandoLocal ? 'http://127.0.0.1:5000' : '';

        try {
            const resposta = await fetch(`${baseApi}/api/posts?tipo=noticia`);
            if (!resposta.ok) return;
            const posts = await resposta.json();
            if (!Array.isArray(posts) || posts.length === 0) return;

            const idsExistentes = new Set(todosOsItens.map((el) => el.dataset.noticiaId));
            let adicionou = false;

            posts.forEach((post) => {
                if (!post || !post.id || idsExistentes.has(String(post.id))) return;
                const noticiaConvertida = window.BioHubNoticiasDados.converterPostApiParaNoticia(post);
                const novoCard = criarElementoNoticiaApi(noticiaConvertida);
                containerLista.prepend(novoCard);
                indexarItem(novoCard, -todosOsItens.length - 1);
                todosOsItens.unshift(novoCard);
                adicionou = true;
            });

            if (adicionou) {
                atualizarListaEPaginacao();
            }
        } catch {
            // Permanece com as notícias locais caso o servidor Flask não esteja ativo
        }
    }

    // Suporte à busca vinda da Home mobile (noticias.html?q=...)
    const buscaInicial = new URLSearchParams(window.location.search).get('q') || '';
    if (inputBusca && buscaInicial) {
        inputBusca.value = buscaInicial;
        estado.termoBusca = normalizarTexto(buscaInicial);
    }

    atualizarUIOrdenacao();
    atualizarListaEPaginacao();
    carregarPostagensApiSeExistirem();
});
