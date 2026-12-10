/* Barra de pesquisa e ordenação reutilizável no navegador */
(function (global) {
    'use strict';

    const ROTULOS_PADRAO = {
        recentes: 'Mais recentes primeiro',
        antigas: 'Mais antigas primeiro'
    };

    // Remove acentos e normaliza texto para comparação
    function semAcento(texto) {
        return String(texto || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    // Ordena do mais recente para o mais antigo por data_evento e criado_em
    function porData(a, b) {
        return (b.data_evento || '').localeCompare(a.data_evento || '') ||
            (b.criado_em || '').localeCompare(a.criado_em || '');
    }

    // Filtra um array pelo texto buscado e aplica a ordenação escolhida
    function filtrarEOrdenar(itens, estado, obterTexto) {
        const busca = semAcento(estado && estado.busca);
        const ordem = (estado && estado.ordem) || 'recentes';
        const base = busca
            ? itens.filter((item) => {
                const texto = typeof obterTexto === 'function'
                    ? semAcento(obterTexto(item))
                    : (item.busca || semAcento(`${item.titulo || ''} ${item.texto || ''} ${item.autor_nome || ''}`));
                return texto.includes(busca);
            })
            : itens.slice();

        return ordem === 'antigas' ? base.reverse() : base;
    }

    // Filtra e reordena elementos já renderizados quando data-alvo-lista estiver configurado
    function aplicarNoDom(container, estado) {
        const seletorLista = container.dataset.alvoLista;
        if (!seletorLista) return;

        const listaEl = document.querySelector(seletorLista);
        if (!listaEl) return;

        const seletorItens = container.dataset.alvoItens || ':scope > *';
        const itens = [...listaEl.querySelectorAll(seletorItens)];
        if (itens.length === 0) return;

        // Salva a ordem inicial para restaurar quando voltar para "recentes"
        itens.forEach((el, idx) => {
            if (el.dataset.bpOrdemOriginal === undefined) {
                el.dataset.bpOrdemOriginal = String(idx);
            }
        });

        const ordenados = itens.slice().sort((a, b) => {
            const dataA = a.dataset.data || '';
            const dataB = b.dataset.data || '';
            if (dataA || dataB) {
                const cmp = estado.ordem === 'antigas'
                    ? dataA.localeCompare(dataB)
                    : dataB.localeCompare(dataA);
                if (cmp !== 0) return cmp;
            }
            const idxA = Number(a.dataset.bpOrdemOriginal);
            const idxB = Number(b.dataset.bpOrdemOriginal);
            return estado.ordem === 'antigas' ? idxB - idxA : idxA - idxB;
        });

        let visiveis = 0;
        ordenados.forEach((el) => {
            const textoItem = semAcento(el.dataset.busca || el.textContent);
            const corresponde = !estado.busca || textoItem.includes(estado.busca);
            el.hidden = !corresponde;
            if (corresponde) visiveis++;
            listaEl.appendChild(el);
        });

        const seletorVazio = container.dataset.alvoVazio;
        if (seletorVazio) {
            const vazioEl = document.querySelector(seletorVazio);
            if (vazioEl) vazioEl.hidden = visiveis > 0;
        }
    }

    function obterRotuloOpcao(opcao, valor) {
        const titulo = opcao.querySelector('strong');
        return (titulo && titulo.textContent.trim()) || ROTULOS_PADRAO[valor] || valor;
    }

    // Inicializa uma instância da barra e conecta eventos de busca e ordenação
    function iniciar(opcoes) {
        const config = opcoes || {};
        const container = typeof config.container === 'string'
            ? document.querySelector(config.container)
            : (config.container || document.querySelector('.controles-noticias'));

        if (!container) return null;

        // Se já foi inicializada automaticamente, apenas vincula o callback onChange
        if (container._barraPesquisaApi) {
            if (typeof config.onChange === 'function') {
                container._barraPesquisaApi.definirOnChange(config.onChange);
            }
            return container._barraPesquisaApi;
        }

        const inputBusca = container.querySelector('.input-busca-noticias');
        const botaoLimpar = container.querySelector('.btn-limpar-busca');
        const seletorOrdem = container.querySelector('.seletor-ordenacao');
        const botaoOrdem = container.querySelector('.gatilho-ordenacao');
        const textoOrdem = container.querySelector('.valor-gatilho-ordenacao');
        const menuOrdem = container.querySelector('.menu-ordenacao');
        const opcoesOrdem = [...container.querySelectorAll('.opcao-ordenacao')];

        if (!inputBusca || !seletorOrdem || !botaoOrdem || !menuOrdem) return null;

        const opcaoInicial = opcoesOrdem.find((op) => op.classList.contains('ativo')) || opcoesOrdem[0];
        const estado = {
            busca: '',
            buscaOriginal: '',
            ordem: (opcaoInicial && opcaoInicial.dataset.valor) || 'recentes'
        };

        let onChangeCallback = typeof config.onChange === 'function' ? config.onChange : null;

        function notificar() {
            if (botaoLimpar) {
                botaoLimpar.hidden = estado.busca === '';
            }

            aplicarNoDom(container, estado);

            const detalhe = {
                busca: estado.busca,
                buscaOriginal: estado.buscaOriginal,
                ordem: estado.ordem
            };

            if (onChangeCallback) onChangeCallback(detalhe);

            container.dispatchEvent(new CustomEvent('barra-pesquisa:alteracao', {
                bubbles: true,
                detail: detalhe
            }));
        }

        function limparBusca(notificarAlteracao) {
            inputBusca.value = '';
            estado.buscaOriginal = '';
            estado.busca = '';
            if (notificarAlteracao !== false) notificar();
        }

        function fecharMenu(devolverFoco) {
            if (menuOrdem.hidden) return;
            menuOrdem.hidden = true;
            botaoOrdem.setAttribute('aria-expanded', 'false');
            if (devolverFoco) botaoOrdem.focus();
        }

        function abrirMenu() {
            menuOrdem.hidden = false;
            botaoOrdem.setAttribute('aria-expanded', 'true');
            const ativa = opcoesOrdem.find((op) => op.dataset.valor === estado.ordem);
            if (ativa) ativa.focus();
        }

        function escolherOrdem(valor, opcoesEscolha) {
            const cfg = opcoesEscolha || {};
            const opcaoAlvo = opcoesOrdem.find((op) => op.dataset.valor === valor);
            if (!opcaoAlvo) return;

            estado.ordem = valor;
            const rotulo = obterRotuloOpcao(opcaoAlvo, valor);
            if (textoOrdem) textoOrdem.textContent = rotulo;
            botaoOrdem.setAttribute('aria-label', 'Ordenar por publicação: ' + rotulo);

            opcoesOrdem.forEach((op) => {
                const ativo = op.dataset.valor === valor;
                op.classList.toggle('ativo', ativo);
                op.setAttribute('aria-selected', String(ativo));
            });

            fecharMenu(cfg.devolverFoco !== false);
            if (cfg.notificar !== false) notificar();
        }

        inputBusca.addEventListener('input', () => {
            estado.buscaOriginal = inputBusca.value;
            estado.busca = semAcento(inputBusca.value);
            notificar();
        });

        if (botaoLimpar) {
            botaoLimpar.addEventListener('click', () => {
                limparBusca(true);
                inputBusca.focus();
            });
        }

        botaoOrdem.addEventListener('click', () => {
            if (menuOrdem.hidden) abrirMenu();
            else fecharMenu(false);
        });

        botaoOrdem.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                abrirMenu();
            }
        });

        opcoesOrdem.forEach((op, i) => {
            op.addEventListener('click', () => escolherOrdem(op.dataset.valor));
            op.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    escolherOrdem(op.dataset.valor);
                } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    opcoesOrdem[(i + 1) % opcoesOrdem.length].focus();
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    opcoesOrdem[(i - 1 + opcoesOrdem.length) % opcoesOrdem.length].focus();
                } else if (e.key === 'Tab') {
                    fecharMenu(false);
                }
            });
        });

        document.addEventListener('click', (e) => {
            if (!seletorOrdem.contains(e.target)) fecharMenu(false);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            if (!menuOrdem.hidden) fecharMenu(true);
            else if (document.activeElement === inputBusca && inputBusca.value) limparBusca(true);
        });

        // Lê busca inicial da URL (?q=...) quando habilitado
        if (config.lerParametroUrl !== false) {
            const buscaInicial = new URLSearchParams(global.location.search).get('q');
            if (buscaInicial) {
                inputBusca.value = buscaInicial;
                estado.buscaOriginal = buscaInicial;
                estado.busca = semAcento(buscaInicial);
            }
        }

        if (botaoLimpar) {
            botaoLimpar.hidden = estado.busca === '';
        }

        // Aplica estado inicial se houver ?q= ou lista DOM vinculada
        if (estado.busca || container.dataset.alvoLista) {
            aplicarNoDom(container, estado);
        }

        const api = {
            obterEstado: () => ({ ...estado }),
            definirBusca: (texto) => {
                inputBusca.value = texto || '';
                estado.buscaOriginal = inputBusca.value;
                estado.busca = semAcento(inputBusca.value);
                notificar();
            },
            definirOrdem: (valor) => escolherOrdem(valor, { devolverFoco: false }),
            limpar: () => limparBusca(true),
            definirOnChange: (fn) => {
                onChangeCallback = typeof fn === 'function' ? fn : null;
            }
        };

        container._barraPesquisaApi = api;
        return api;
    }

    function iniciarTodas() {
        document.querySelectorAll('.controles-noticias').forEach((container) => {
            iniciar({ container });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciarTodas);
    } else {
        iniciarTodas();
    }

    global.BarraPesquisa = {
        iniciar,
        iniciarTodas,
        semAcento,
        porData,
        filtrarEOrdenar
    };
})(window);
