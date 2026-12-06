'use strict';

/**
 * BioHub-LAB — Renderização dinâmica de notícia individual (noticia-detalhe.js)
 * Carrega a notícia em noticia.html?id=<slug-ou-uuid> usando apenas textContent
 * e criação segura de nós DOM (anti-XSS), suportando tanto o catálogo local
 * quanto novas postagens vindas de GET /api/posts?tipo=noticia.
 */
document.addEventListener('DOMContentLoaded', async () => {
    const dadosModulo = window.BioHubNoticiasDados;
    if (!dadosModulo) return;

    const artigoEl = document.getElementById('materia-artigo');
    const naoEncontradaEl = document.getElementById('materia-nao-encontrada');

    const trilhaEditoriaEl = document.getElementById('trilha-editoria');
    const editoriaEl = document.getElementById('materia-editoria');
    const tituloEl = document.getElementById('materia-titulo');
    const resumoEl = document.getElementById('materia-resumo');
    const autorInicialEl = document.getElementById('materia-assinatura-inicial');
    const autorEl = document.getElementById('materia-autor');
    const dataEl = document.getElementById('materia-data');
    const imgEl = document.getElementById('materia-img');
    const legendaEl = document.getElementById('materia-legenda');
    const corpoEl = document.getElementById('materia-corpo');
    const notaEl = document.getElementById('materia-nota');
    const linkLeiaTambemEl = document.getElementById('link-leia-tambem');

    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id') || window.location.hash.slice(1) || 'destaque';
    const idNormalizado = dadosModulo.normalizarId(idParam);

    async function buscarNoticiaNaApi(idAlvo) {
        const rodandoLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
        const baseApi = rodandoLocal ? 'http://127.0.0.1:5000' : '';

        try {
            const resposta = await fetch(`${baseApi}/api/posts?tipo=noticia`);
            if (!resposta.ok) return null;
            const lista = await resposta.json();
            if (!Array.isArray(lista)) return null;

            const encontrado = lista.find((post) => String(post.id) === String(idAlvo));
            return encontrado ? dadosModulo.converterPostApiParaNoticia(encontrado) : null;
        } catch {
            return null;
        }
    }

    function renderizarNoticia(noticia) {
        if (!noticia) {
            if (artigoEl) artigoEl.hidden = true;
            if (naoEncontradaEl) naoEncontradaEl.hidden = false;
            document.title = 'Notícia não encontrada | BioHub';
            return;
        }

        if (artigoEl) artigoEl.hidden = false;
        if (naoEncontradaEl) naoEncontradaEl.hidden = true;

        const resumoExibicao = noticia.resumoDetalhe || noticia.resumo || '';
        document.title = `${noticia.titulo} | BioHub`;

        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc && resumoExibicao) {
            metaDesc.setAttribute('content', resumoExibicao);
        }

        if (trilhaEditoriaEl) trilhaEditoriaEl.textContent = noticia.editoria || 'Notícias';
        if (editoriaEl) editoriaEl.textContent = noticia.editoria || 'Notícias';
        if (tituloEl) tituloEl.textContent = noticia.titulo || '';

        if (resumoEl) {
            resumoEl.textContent = resumoExibicao;
            resumoEl.hidden = !resumoExibicao;
        }

        const nomeAutor = noticia.autor || 'Redação BioHub';
        if (autorEl) autorEl.textContent = nomeAutor;
        if (autorInicialEl) {
            const inicial = nomeAutor.replace(/^Redação\s+/i, '').trim().charAt(0).toUpperCase() || 'B';
            autorInicialEl.textContent = inicial;
        }

        if (dataEl) {
            dataEl.textContent = noticia.dataLonga || noticia.dataCurta || noticia.dataIso || '';
            if (noticia.dataIso) {
                dataEl.setAttribute('datetime', noticia.dataIso);
            }
        }

        if (imgEl) {
            if (noticia.imagem) {
                imgEl.style.display = '';
                imgEl.src = noticia.imagem;
                imgEl.alt = noticia.altImagem || noticia.titulo || '';
            } else {
                imgEl.style.display = 'none';
                imgEl.removeAttribute('src');
                imgEl.alt = '';
            }
        }

        if (legendaEl) {
            legendaEl.textContent = noticia.legendaImagem || 'Imagem ilustrativa para esta matéria do BioHub.';
        }

        if (corpoEl) {
            corpoEl.replaceChildren();

            if (noticia.lead) {
                const leadP = document.createElement('p');
                leadP.className = 'materia-lead';
                leadP.textContent = noticia.lead;
                corpoEl.appendChild(leadP);
            }

            const secoes = Array.isArray(noticia.secoes) ? noticia.secoes : [];
            secoes.forEach((secao) => {
                if (secao.subtitulo) {
                    const h2 = document.createElement('h2');
                    h2.textContent = secao.subtitulo;
                    corpoEl.appendChild(h2);
                }

                const paragrafos = Array.isArray(secao.paragrafos) ? secao.paragrafos : [];
                paragrafos.forEach((textoParagrafo) => {
                    const p = document.createElement('p');
                    p.textContent = textoParagrafo;
                    corpoEl.appendChild(p);
                });
            });
        }

        if (notaEl) {
            if (noticia.nota) {
                notaEl.textContent = noticia.nota;
                notaEl.hidden = false;
            } else {
                notaEl.textContent = '';
                notaEl.hidden = true;
            }
        }

        if (linkLeiaTambemEl) {
            const idSugestao = noticia.leiaTambemId && noticia.leiaTambemId !== noticia.id
                ? noticia.leiaTambemId
                : (noticia.id === 'destaque' ? 'diagnostico' : 'destaque');

            const sugestao = dadosModulo.obterPorId(idSugestao);
            linkLeiaTambemEl.href = `noticia.html?id=${encodeURIComponent(idSugestao)}`;
            linkLeiaTambemEl.replaceChildren();
            linkLeiaTambemEl.append(
                document.createTextNode(
                    sugestao ? `${sugestao.titulo} ` : 'Confira outra notícia do BioHub '
                )
            );
            const seta = document.createElement('span');
            seta.setAttribute('aria-hidden', 'true');
            seta.textContent = '→';
            linkLeiaTambemEl.appendChild(seta);
        }
    }

    let noticiaEncontrada = dadosModulo.obterPorId(idNormalizado);
    if (!noticiaEncontrada && idNormalizado) {
        noticiaEncontrada = await buscarNoticiaNaApi(idNormalizado);
    }

    renderizarNoticia(noticiaEncontrada);
});
