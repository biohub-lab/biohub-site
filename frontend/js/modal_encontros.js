(function () {
    'use strict';

    const listaEncontros = document.getElementById('encontros-lista');
    if (!listaEncontros) return;

    const SVG_NS = 'http://www.w3.org/2000/svg';
    let ultimoFoco = null;

    function criarSvg(largura, altura, elementos) {
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('width', String(largura));
        svg.setAttribute('height', String(altura));
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');

        elementos.forEach(function (item) {
            const el = document.createElementNS(SVG_NS, item.tag);
            Object.keys(item.attrs).forEach(function (chave) {
                el.setAttribute(chave, item.attrs[chave]);
            });
            svg.appendChild(el);
        });

        return svg;
    }

    function criarCampoGrade(rotuloTexto) {
        const campo = document.createElement('div');
        campo.className = 'encontro-modal-campo';

        const rotulo = document.createElement('span');
        rotulo.className = 'encontro-modal-rotulo';
        rotulo.textContent = rotuloTexto;

        const valor = document.createElement('span');
        valor.className = 'encontro-modal-valor';

        campo.appendChild(rotulo);
        campo.appendChild(valor);
        return { campo: campo, valor: valor };
    }

    function criarModal() {
        const backdrop = document.createElement('div');
        backdrop.className = 'encontro-modal-backdrop';
        backdrop.hidden = true;

        const modal = document.createElement('div');
        modal.className = 'encontro-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'encontro-modal-titulo');

        const topo = document.createElement('div');
        topo.className = 'encontro-modal-topo';

        const etiquetas = document.createElement('div');
        etiquetas.className = 'encontro-etiquetas';

        const badgeStatus = document.createElement('span');
        badgeStatus.className = 'encontro-badge encontro-badge-status';

        const badgeCategoria = document.createElement('span');
        badgeCategoria.className = 'encontro-badge encontro-badge-categoria';

        etiquetas.appendChild(badgeStatus);
        etiquetas.appendChild(badgeCategoria);

        const btnFecharX = document.createElement('button');
        btnFecharX.type = 'button';
        btnFecharX.className = 'encontro-modal-fechar-x';
        btnFecharX.setAttribute('aria-label', 'Fechar detalhes do encontro');
        btnFecharX.textContent = '\u00d7';

        topo.appendChild(etiquetas);
        topo.appendChild(btnFecharX);

        const titulo = document.createElement('h3');
        titulo.id = 'encontro-modal-titulo';
        titulo.className = 'encontro-modal-titulo';

        const subtitulo = document.createElement('p');
        subtitulo.className = 'encontro-modal-subtitulo';

        const grade = document.createElement('div');
        grade.className = 'encontro-modal-grade';

        const campoData = criarCampoGrade('Data');
        const campoHorario = criarCampoGrade('Horário');
        const campoLocal = criarCampoGrade('Local / Transmissão');
        const campoOrganizacao = criarCampoGrade('Organização');

        grade.appendChild(campoData.campo);
        grade.appendChild(campoHorario.campo);
        grade.appendChild(campoLocal.campo);
        grade.appendChild(campoOrganizacao.campo);

        const imagemWrap = document.createElement('div');
        imagemWrap.className = 'encontro-modal-imagem-wrap';
        imagemWrap.hidden = true;

        const imagem = document.createElement('img');
        imagem.className = 'encontro-modal-imagem';
        imagemWrap.appendChild(imagem);

        const descricao = document.createElement('div');
        descricao.className = 'encontro-modal-descricao';

        const rodape = document.createElement('div');
        rodape.className = 'encontro-modal-rodape';

        const btnCopiar = document.createElement('button');
        btnCopiar.type = 'button';
        btnCopiar.className = 'encontro-modal-btn-copiar';

        const iconeLink = criarSvg(16, 16, [
            { tag: 'path', attrs: { d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' } },
            { tag: 'path', attrs: { d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' } }
        ]);
        const textoCopiar = document.createElement('span');
        textoCopiar.textContent = 'Copiar link do encontro';
        btnCopiar.appendChild(iconeLink);
        btnCopiar.appendChild(textoCopiar);

        const btnFechar = document.createElement('button');
        btnFechar.type = 'button';
        btnFechar.className = 'encontro-modal-btn-fechar';
        btnFechar.textContent = 'Fechar';

        rodape.appendChild(btnCopiar);
        rodape.appendChild(btnFechar);

        modal.appendChild(topo);
        modal.appendChild(titulo);
        modal.appendChild(subtitulo);
        modal.appendChild(grade);
        modal.appendChild(imagemWrap);
        modal.appendChild(descricao);
        modal.appendChild(rodape);

        backdrop.appendChild(modal);
        document.body.appendChild(backdrop);

        return {
            backdrop: backdrop,
            modal: modal,
            badgeStatus: badgeStatus,
            badgeCategoria: badgeCategoria,
            titulo: titulo,
            subtitulo: subtitulo,
            valorData: campoData.valor,
            valorHorario: campoHorario.valor,
            valorLocal: campoLocal.valor,
            valorOrganizacao: campoOrganizacao.valor,
            imagemWrap: imagemWrap,
            imagem: imagem,
            descricao: descricao,
            btnCopiar: btnCopiar,
            textoCopiar: textoCopiar,
            btnFecharX: btnFecharX,
            btnFechar: btnFechar
        };
    }

    const refs = criarModal();

    function lerTexto(card, seletor, fallback) {
        const el = card.querySelector(seletor);
        const texto = el ? el.textContent.trim() : '';
        return texto || fallback || '';
    }

    function abrirModal(card) {
        ultimoFoco = document.activeElement;

        const status = card.dataset.status || lerTexto(card, '.encontro-badge-status', 'EVENTO');
        const categoria = card.dataset.categoria || lerTexto(card, '.encontro-badge-categoria', 'Encontro');
        const tituloTexto = lerTexto(card, '.encontro-titulo', 'Encontro');
        const resumoTexto = lerTexto(card, '.encontro-resumo', '');
        const dia = lerTexto(card, '.encontro-dia', '');
        const mes = lerTexto(card, '.encontro-mes', '');
        const dataCompleta = card.dataset.dataCompleta || (dia && mes ? dia + ' ' + mes : 'A definir');
        const horario = lerTexto(card, '.encontro-horario-texto', 'A definir');
        const local = lerTexto(card, '.encontro-local-texto', 'A definir');
        const organizacao = card.dataset.organizacao || 'Liga Acadêmica de Biotecnologia';
        const descCompleta = lerTexto(card, '.encontro-descricao-completa', resumoTexto);

        refs.badgeStatus.textContent = status;
        refs.badgeStatus.hidden = !status;

        refs.badgeCategoria.textContent = categoria;
        refs.badgeCategoria.hidden = !categoria;

        refs.titulo.textContent = tituloTexto;
        refs.subtitulo.textContent = resumoTexto;
        refs.subtitulo.hidden = !resumoTexto;

        refs.valorData.textContent = dataCompleta;
        refs.valorHorario.textContent = horario;
        refs.valorLocal.textContent = local;
        refs.valorOrganizacao.textContent = organizacao;

        const imgCard = card.querySelector('.encontro-imagem');
        const imgSrc = imgCard ? imgCard.getAttribute('src') : '';
        if (imgSrc && imgSrc.trim() !== '') {
            refs.imagem.src = imgSrc;
            refs.imagem.alt = imgCard.getAttribute('alt') || tituloTexto;
            refs.imagemWrap.hidden = false;
        } else {
            refs.imagem.removeAttribute('src');
            refs.imagemWrap.hidden = true;
        }

        while (refs.descricao.firstChild) {
            refs.descricao.removeChild(refs.descricao.firstChild);
        }

        descCompleta.split(/\n\s*\n/).forEach(function (bloco) {
            const textoParagrafo = bloco.trim();
            if (!textoParagrafo) return;
            const p = document.createElement('p');
            p.textContent = textoParagrafo;
            refs.descricao.appendChild(p);
        });

        refs.textoCopiar.textContent = 'Copiar link do encontro';
        refs.backdrop.hidden = false;
        document.body.classList.add('encontro-modal-aberto');
        refs.btnFecharX.focus();
    }

    function fecharModal() {
        if (refs.backdrop.hidden) return;
        refs.backdrop.hidden = true;
        document.body.classList.remove('encontro-modal-aberto');
        if (ultimoFoco && typeof ultimoFoco.focus === 'function') {
            ultimoFoco.focus();
        }
    }

    listaEncontros.addEventListener('click', function (evento) {
        const card = evento.target.closest('.encontro-card');
        if (!card || !listaEncontros.contains(card)) return;
        abrirModal(card);
    });

    listaEncontros.addEventListener('keydown', function (evento) {
        if (evento.key !== 'Enter' && evento.key !== ' ') return;
        const card = evento.target.closest('.encontro-card');
        if (!card || !listaEncontros.contains(card)) return;
        evento.preventDefault();
        abrirModal(card);
    });

    refs.btnFecharX.addEventListener('click', fecharModal);
    refs.btnFechar.addEventListener('click', fecharModal);

    refs.backdrop.addEventListener('click', function (evento) {
        if (evento.target === refs.backdrop) {
            fecharModal();
        }
    });

    document.addEventListener('keydown', function (evento) {
        if (evento.key === 'Escape' && !refs.backdrop.hidden) {
            fecharModal();
        }
    });

    refs.btnCopiar.addEventListener('click', function () {
        const url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () {
                refs.textoCopiar.textContent = 'Link copiado!';
                setTimeout(function () {
                    refs.textoCopiar.textContent = 'Copiar link do encontro';
                }, 2000);
            }).catch(function () {
                refs.textoCopiar.textContent = 'Não foi possível copiar';
            });
        } else {
            refs.textoCopiar.textContent = 'Copiar indisponível';
        }
    });
})();
