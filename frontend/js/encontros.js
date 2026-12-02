'use strict';

/**
 * BioHub-LAB — Controle da aba de Encontros (encontros.js)
 * - Agrupamento mensal estilo calendário ("10 | 2026 Outubro") inspirado no site modelo
 * - Busca em tempo real sem acentos + seletor acessível de ordenação (padrão Notícias)
 * - Pílulas de categoria (Todos, Encontros, Workshops, Visitas técnicas, Congressos) e período
 * - Modal acessível <dialog> com foco restaurado, cópia de link e suporte a ?id=<slug-ou-uuid>
 * - Integração segura (sem innerHTML / anti-XSS) com GET /api/posts?tipo=encontro
 */
document.addEventListener('DOMContentLoaded', () => {
    const SVG_NS = 'http://www.w3.org/2000/svg';

    const MESES_CURTOS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
    const MESES_NOMES = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];

    const ROTULOS_CATEGORIA = {
        encontro: 'Encontro',
        workshop: 'Workshop',
        visita: 'Visita técnica',
        congresso: 'Congresso'
    };

    const ROTULOS_ORDENACAO = {
        proximos: 'Próximos primeiro',
        cronologica: 'Ordem cronológica',
        recentes: 'Mais recentes primeiro'
    };

    const ENCONTROS_LOCAIS = [
        {
            id: 'biomarcadores',
            categoria: 'encontro',
            titulo: 'Biomarcadores no diagnóstico precoce do câncer',
            subtitulo: 'Profa. Dra. Ana Paula Souza · Departamento de Patologia Clínica',
            dataIso: '2026-10-14',
            horario: '19h',
            local: 'Bloco C · Sala 12',
            autor: 'Coordenação Científica LAB',
            imagem: '',
            altImagem: '',
            paragrafos: [
                'Palestra aberta promovida pela Liga Acadêmica de Biotecnologia sobre o papel dos biomarcadores moleculares e séricos na detecção precoce de neoplasias e no acompanhamento terapêutico.',
                'O encontro aborda casos reais de interpretação laboratorial, critérios de sensibilidade e especificidade clínica e espaço para perguntas dos estudantes de Biomedicina e áreas afins.'
            ]
        },
        {
            id: 'hematologia-clinica',
            categoria: 'encontro',
            titulo: 'Hematologia clínica: casos práticos e interpretação laboratorial',
            subtitulo: 'Profissional convidado do Laboratório Sabin Goiânia',
            dataIso: '2026-10-22',
            horario: '20h',
            local: 'Online · Google Meet',
            autor: 'Diretoria de Ensino LAB',
            imagem: '',
            altImagem: '',
            paragrafos: [
                'Encontro remoto dedicado à discussão de hemogramas comentados, alterações morfológicas e correlação clínico-laboratorial na rotina diagnóstica.',
                'A transmissão pelo Google Meet permite a participação interativa dos estudantes, com análise guiada de lâminas e emissão de certificado de participação pela liga.'
            ]
        },
        {
            id: 'workshop-pcr',
            categoria: 'workshop',
            titulo: 'Workshop: introdução às técnicas de PCR em tempo real',
            subtitulo: 'Atividade prática no laboratório de biologia molecular · 20 vagas',
            dataIso: '2026-10-28',
            horario: '08h–12h',
            local: 'Lab. BioMol',
            autor: 'Núcleo de Práticas Laboratoriais LAB',
            imagem: '',
            altImagem: '',
            paragrafos: [
                'Oficina prática voltada aos fundamentos da reação em cadeia da polimerase em tempo real (qPCR), preparo de reagentes, cuidados de biossegurança contra contaminação e leitura de curvas de amplificação.',
                'Atividade com vagas limitadas para garantir acompanhamento individualizado na bancada do Laboratório de Biologia Molecular.'
            ]
        },
        {
            id: 'congresso-biomedicina',
            categoria: 'congresso',
            titulo: 'III Congresso de Biomedicina da UniALFA',
            subtitulo: 'Apresentação de trabalhos científicos, encontros e mesa-redonda',
            dataIso: '2026-11-08',
            horario: '08h–18h',
            local: 'Auditório principal',
            autor: 'Comissão Organizadora UniALFA & LAB',
            imagem: 'img/Congresso de Biomedicina UniALFA.png',
            altImagem: 'Estudantes e pesquisadores reunidos no auditório durante o Congresso de Biomedicina',
            paragrafos: [
                'Programação científica integral reunindo docentes, pesquisadores convidados, ligantes da LAB e acadêmicos em palestras magnas, mesas-redondas e sessões de apresentação de trabalhos.',
                'O congresso fortalece a integração entre ensino, pesquisa e extensão na UniALFA, incentivando a divulgação científica estudantil.'
            ]
        },
        {
            id: 'visita-imunobiologicos',
            categoria: 'visita',
            titulo: 'Visita técnica: controle de qualidade em diagnóstico e imunobiológicos',
            subtitulo: 'Imersão guiada em rotina analítica supervisionada · 15 vagas',
            dataIso: '2026-11-19',
            horario: '14h–17h',
            local: 'Centro Parceiro de Análises Biomédicas',
            autor: 'Diretoria de Extensão LAB',
            imagem: 'img/Espaço UniALFA de Estudo Colaborativo.png',
            altImagem: 'Grupo de estudantes em atividade acadêmica integrada',
            paragrafos: [
                'Visita técnica acompanhada por docentes e membros da Liga Acadêmica de Biotecnologia para conhecer fluxos automatizados de triagem, rastreabilidade de amostras e validação de ensaios.',
                'Os participantes recebem orientações prévias de vestimenta e biossegurança para circulação nas áreas técnicas.'
            ]
        },
        {
            id: 'roda-diagnostico-molecular',
            categoria: 'encontro',
            titulo: 'Roda de conversa: biotecnologia aplicada ao diagnóstico molecular',
            subtitulo: 'Encontro aberto com docentes e ligantes da LAB · Certificação de 2h',
            dataIso: '2026-12-09',
            horario: '19h30',
            local: 'Bloco C · Sala 12',
            autor: 'Liga Acadêmica de Biotecnologia',
            imagem: '',
            altImagem: '',
            paragrafos: [
                'Bate-papo científico sobre tendências atuais em testes moleculares rápidos, sequenciamento aplicado à clínica e perspectivas de atuação para estudantes de Biomedicina.',
                'Aberto a todos os períodos do curso, com espaço para tirar dúvidas sobre projetos de iniciação e atividades da liga.'
            ]
        },
        {
            id: 'workshop-bioinformatica',
            categoria: 'workshop',
            titulo: 'Workshop prático: bases de dados genômicos e alinhamento de sequências',
            subtitulo: 'Oficina introdutória mão na massa para estudantes · 25 vagas',
            dataIso: '2026-12-15',
            horario: '18h30–21h',
            local: 'Laboratório de Informática II',
            autor: 'Núcleo de Pesquisa LAB',
            imagem: '',
            altImagem: '',
            paragrafos: [
                'Workshop introdutório para explorar bancos públicos de sequências biológicas (NCBI/GenBank), interpretação de arquivos FASTA e alinhamento básico aplicado à pesquisa biomédica.',
                'Não é necessário conhecimento prévio de programação: todo o passo a passo será conduzido de forma guiada durante a oficina.'
            ]
        },
        {
            id: 'mostra-encerramento-lab',
            categoria: 'congresso',
            titulo: 'Mostra Científica de Encerramento 2026.2 da BioHub-LAB',
            subtitulo: 'Apresentação das ações do semestre, relatos de pesquisa e integração',
            dataIso: '2026-12-19',
            horario: '19h–22h',
            local: 'Auditório principal · UniALFA',
            autor: 'Coordenação Geral BioHub-LAB',
            imagem: '',
            altImagem: '',
            paragrafos: [
                'Evento especial de fechamento do semestre letivo com apresentação dos grupos de estudo da Liga Acadêmica de Biotecnologia, síntese dos projetos desenvolvidos e acolhimento de estudantes interessados no próximo ciclo.',
                'Momento pensado para celebrar as conquistas acadêmicas e aproximar toda a comunidade universitária.'
            ]
        }
    ];

    const inputBusca = document.getElementById('busca-encontros');
    const botaoLimparBusca = document.getElementById('btn-limpar-busca-encontros');

    const seletorOrdenacao = document.getElementById('seletor-ordenacao-encontros');
    const botaoOrdenacao = document.getElementById('btn-ordem-encontros');
    const textoOrdemAtual = document.getElementById('texto-ordem-encontros');
    const menuOrdenacao = document.getElementById('menu-ordem-encontros');
    const opcoesOrdenacao = Array.from(document.querySelectorAll('.opcao-ordenacao-encontros'));

    const botoesCategoria = Array.from(document.querySelectorAll('.pilula-categoria'));
    const botoesPeriodo = Array.from(document.querySelectorAll('.pilula-periodo'));

    const agendaEl = document.getElementById('agenda-encontros');
    const vazioEl = document.getElementById('vazio-encontros');
    const botaoResetar = document.getElementById('btn-resetar-filtros');
    const resumoResultadosEl = document.getElementById('resumo-resultados-encontros');

    // Elementos do modal
    const modalEl = document.getElementById('modal-encontro');
    const modalStatusEl = document.getElementById('modal-encontro-status');
    const modalCategoriaEl = document.getElementById('modal-encontro-categoria');
    const modalFiguraEl = document.getElementById('modal-encontro-figura');
    const modalImgEl = document.getElementById('modal-encontro-img');
    const modalTituloEl = document.getElementById('modal-encontro-titulo');
    const modalSubtituloEl = document.getElementById('modal-encontro-subtitulo');
    const modalDataEl = document.getElementById('modal-encontro-data');
    const modalHorarioEl = document.getElementById('modal-encontro-horario');
    const modalLocalEl = document.getElementById('modal-encontro-local');
    const modalAutorEl = document.getElementById('modal-encontro-autor');
    const modalDescricaoEl = document.getElementById('modal-encontro-descricao');
    const btnFecharTopo = document.getElementById('btn-fechar-modal-topo');
    const btnFecharRodape = document.getElementById('btn-fechar-modal-rodape');
    const btnCopiarLink = document.getElementById('btn-copiar-link-encontro');
    const textoCopiarLink = document.getElementById('texto-copiar-encontro');

    if (!agendaEl) return;

    function obterHojeIsoLocal() {
        const agora = new Date();
        const ano = agora.getFullYear();
        const mes = String(agora.getMonth() + 1).padStart(2, '0');
        const dia = String(agora.getDate()).padStart(2, '0');
        return `${ano}-${mes}-${dia}`;
    }

    const hojeIso = obterHojeIsoLocal();

    function normalizarTexto(valor) {
        if (!valor) return '';
        return String(valor)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase('pt-BR')
            .trim();
    }

    function decomporDataIso(iso) {
        if (!iso || typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
            return { ano: '2026', mesNumero: '01', mesIndice: 0, dia: '01' };
        }
        const [ano, mes, dia] = iso.split('-');
        const mesIndice = Math.max(0, Math.min(11, Number(mes) - 1));
        return {
            ano,
            mesNumero: String(mesIndice + 1).padStart(2, '0'),
            mesIndice,
            dia
        };
    }

    function formatarDataLonga(iso) {
        const { ano, mesIndice, dia } = decomporDataIso(iso);
        return `${dia} de ${MESES_NOMES[mesIndice].toLocaleLowerCase('pt-BR')} de ${ano}`;
    }

    function ehProximoEvento(evento) {
        return String(evento.dataIso || '') >= hojeIso;
    }

    function enriquecerEvento(evento) {
        const textoIndexado = normalizarTexto([
            evento.titulo,
            evento.subtitulo,
            evento.local,
            evento.horario,
            evento.autor,
            ROTULOS_CATEGORIA[evento.categoria] || '',
            ...(evento.paragrafos || [])
        ].join(' '));

        return {
            ...evento,
            textoBusca: textoIndexado
        };
    }

    let listaEventos = ENCONTROS_LOCAIS.map(enriquecerEvento);
    let gatilhoFocoAnterior = null;
    let idModalAberto = null;
    let temporizadorCopia = null;

    const estado = {
        termoBusca: '',
        ordenacao: 'proximos',
        categoria: 'todos',
        periodo: 'todos'
    };

    /* ---------- Ícones SVG seguros sem innerHTML ---------- */

    function criarSvg(largura, altura, caminhos) {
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

        caminhos.forEach((def) => {
            const el = document.createElementNS(SVG_NS, def.tag);
            Object.entries(def.attrs).forEach(([chave, valor]) => {
                el.setAttribute(chave, valor);
            });
            svg.appendChild(el);
        });

        return svg;
    }

    function criarIconeLocal() {
        return criarSvg(15, 15, [
            { tag: 'rect', attrs: { x: '3', y: '4', width: '18', height: '17', rx: '2.5' } },
            { tag: 'path', attrs: { d: 'M8 2v4M16 2v4M3 9.5h18' } }
        ]);
    }

    function criarIconeRelogio() {
        return criarSvg(15, 15, [
            { tag: 'circle', attrs: { cx: '12', cy: '12', r: '9' } },
            { tag: 'path', attrs: { d: 'M12 7v5l3 2' } }
        ]);
    }

    function criarIconeSetaDireita() {
        return criarSvg(18, 18, [
            { tag: 'path', attrs: { d: 'M5 12h14' } },
            { tag: 'path', attrs: { d: 'm13 6 6 6-6 6' } }
        ]);
    }

    /* ---------- Construção de Cartões e Grupos Mensais ---------- */

    function criarCardEncontro(evento) {
        const proximo = ehProximoEvento(evento);
        const { mesIndice, dia } = decomporDataIso(evento.dataIso);

        const article = document.createElement('article');
        article.className = `card-encontro${proximo ? '' : ' eh-realizado'}`;
        article.dataset.encontroId = evento.id;

        const dataBloco = document.createElement('time');
        dataBloco.className = 'card-encontro-data';
        if (evento.dataIso) {
            dataBloco.setAttribute('datetime', evento.dataIso);
        }

        const spanDia = document.createElement('span');
        spanDia.className = 'card-encontro-dia';
        spanDia.textContent = dia;

        const spanMes = document.createElement('span');
        spanMes.className = 'card-encontro-mes';
        spanMes.textContent = MESES_CURTOS[mesIndice];

        dataBloco.append(spanDia, spanMes);

        const corpo = document.createElement('div');
        corpo.className = 'card-encontro-corpo';

        const etiquetas = document.createElement('div');
        etiquetas.className = 'card-encontro-etiquetas';

        const seloStatus = document.createElement('span');
        seloStatus.className = `selo-status-encontro ${proximo ? 'proximo' : 'realizado'}`;
        seloStatus.textContent = proximo ? 'Próximo evento' : 'Realizado';

        const seloCat = document.createElement('span');
        seloCat.className = 'selo-categoria-encontro';
        seloCat.textContent = ROTULOS_CATEGORIA[evento.categoria] || 'Encontro';

        etiquetas.append(seloStatus, seloCat);

        const h3 = document.createElement('h3');
        h3.className = 'card-encontro-titulo';
        h3.textContent = evento.titulo;

        const resumo = document.createElement('p');
        resumo.className = 'card-encontro-resumo';
        resumo.textContent = evento.subtitulo || '';

        const metaUl = document.createElement('ul');
        metaUl.className = 'card-encontro-meta';

        if (evento.local) {
            const liLocal = document.createElement('li');
            liLocal.append(criarIconeLocal(), document.createTextNode(evento.local));
            metaUl.appendChild(liLocal);
        }

        if (evento.horario) {
            const liHora = document.createElement('li');
            liHora.append(criarIconeRelogio(), document.createTextNode(evento.horario));
            metaUl.appendChild(liHora);
        }

        corpo.append(etiquetas, h3);
        if (evento.subtitulo) {
            corpo.appendChild(resumo);
        }
        corpo.appendChild(metaUl);

        const botaoAcao = document.createElement('button');
        botaoAcao.type = 'button';
        botaoAcao.className = 'card-encontro-acao';
        botaoAcao.setAttribute('aria-label', `Ver detalhes de ${evento.titulo}`);
        botaoAcao.appendChild(criarIconeSetaDireita());

        botaoAcao.addEventListener('click', (ev) => {
            ev.stopPropagation();
            abrirModalEncontro(evento, botaoAcao);
        });

        article.addEventListener('click', () => {
            const selecao = window.getSelection ? String(window.getSelection()) : '';
            if (selecao.length > 0) return;
            abrirModalEncontro(evento, botaoAcao);
        });

        article.append(dataBloco, corpo, botaoAcao);
        return article;
    }

    function criarSecaoMes(chaveAnoMes, itensDoMes, sufixoId) {
        const [ano, mesStr] = chaveAnoMes.split('-');
        const mesIndice = Math.max(0, Math.min(11, Number(mesStr) - 1));
        const idHeading = `mes-${chaveAnoMes}-${sufixoId}`;

        const secao = document.createElement('section');
        secao.className = 'grupo-mes-encontros';
        secao.setAttribute('aria-labelledby', idHeading);

        const cabecalho = document.createElement('header');
        cabecalho.className = 'cabecalho-mes-encontros';

        const spanNumero = document.createElement('span');
        spanNumero.className = 'mes-numero';
        spanNumero.setAttribute('aria-hidden', 'true');
        spanNumero.textContent = String(mesIndice + 1).padStart(2, '0');

        const divisor = document.createElement('span');
        divisor.className = 'mes-divisor';
        divisor.setAttribute('aria-hidden', 'true');

        const textos = document.createElement('div');
        textos.className = 'mes-textos';

        const spanAno = document.createElement('span');
        spanAno.className = 'mes-ano';
        spanAno.textContent = ano;

        const h2Mes = document.createElement('h2');
        h2Mes.className = 'mes-nome';
        h2Mes.id = idHeading;
        h2Mes.textContent = MESES_NOMES[mesIndice];

        textos.append(spanAno, h2Mes);
        cabecalho.append(spanNumero, divisor, textos);

        const listaCards = document.createElement('div');
        listaCards.className = 'lista-cards-encontros';
        itensDoMes.forEach((evento) => {
            listaCards.appendChild(criarCardEncontro(evento));
        });

        secao.append(cabecalho, listaCards);
        return secao;
    }

    function agruparPorMes(eventosOrdenados) {
        const grupos = [];
        const mapa = new Map();

        eventosOrdenados.forEach((evento) => {
            const { ano, mesNumero } = decomporDataIso(evento.dataIso);
            const chave = `${ano}-${mesNumero}`;
            if (!mapa.has(chave)) {
                const novoGrupo = { chave, itens: [] };
                mapa.set(chave, novoGrupo);
                grupos.push(novoGrupo);
            }
            mapa.get(chave).itens.push(evento);
        });

        return grupos;
    }

    function compararDataAsc(a, b) {
        return String(a.dataIso).localeCompare(String(b.dataIso));
    }

    function compararDataDesc(a, b) {
        return String(b.dataIso).localeCompare(String(a.dataIso));
    }

    function renderizarAgenda() {
        const temBusca = estado.termoBusca.length > 0;
        if (botaoLimparBusca) {
            botaoLimparBusca.hidden = !temBusca;
        }

        const filtrados = listaEventos.filter((evento) => {
            if (estado.categoria !== 'todos' && evento.categoria !== estado.categoria) {
                return false;
            }

            if (estado.periodo === 'proximos' && !ehProximoEvento(evento)) {
                return false;
            }

            if (estado.periodo === 'realizados' && ehProximoEvento(evento)) {
                return false;
            }

            if (temBusca && !evento.textoBusca.includes(estado.termoBusca)) {
                return false;
            }

            return true;
        });

        agendaEl.replaceChildren();

        if (filtrados.length === 0) {
            agendaEl.hidden = true;
            if (vazioEl) vazioEl.hidden = false;
            if (resumoResultadosEl) {
                resumoResultadosEl.textContent = 'Nenhum encontro encontrado para os filtros aplicados.';
            }
            return;
        }

        agendaEl.hidden = false;
        if (vazioEl) vazioEl.hidden = true;

        const fragmento = document.createDocumentFragment();

        if (estado.ordenacao === 'proximos') {
            const futuros = filtrados.filter(ehProximoEvento).sort(compararDataAsc);
            const passados = filtrados.filter((ev) => !ehProximoEvento(ev)).sort(compararDataDesc);

            agruparPorMes(futuros).forEach((grupo) => {
                fragmento.appendChild(criarSecaoMes(grupo.chave, grupo.itens, 'futuro'));
            });

            if (futuros.length > 0 && passados.length > 0) {
                const divisorHistorico = document.createElement('p');
                divisorHistorico.className = 'divisor-historico-encontros';
                divisorHistorico.textContent = 'Histórico de encontros realizados';
                fragmento.appendChild(divisorHistorico);
            }

            agruparPorMes(passados).forEach((grupo) => {
                fragmento.appendChild(criarSecaoMes(grupo.chave, grupo.itens, 'historico'));
            });
        } else {
            const comparador = estado.ordenacao === 'cronologica' ? compararDataAsc : compararDataDesc;
            const ordenados = [...filtrados].sort(comparador);
            agruparPorMes(ordenados).forEach((grupo) => {
                fragmento.appendChild(criarSecaoMes(grupo.chave, grupo.itens, estado.ordenacao));
            });
        }

        agendaEl.appendChild(fragmento);

        if (resumoResultadosEl) {
            resumoResultadosEl.textContent = filtrados.length === 1
                ? '1 encontro exibido na agenda.'
                : `${filtrados.length} encontros exibidos na agenda.`;
        }
    }

    /* ---------- Modal Acessível de Detalhes ---------- */

    function atualizarQueryId(id) {
        if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
            return;
        }
        try {
            const url = new URL(window.location.href);
            if (id) {
                url.searchParams.set('id', id);
            } else {
                url.searchParams.delete('id');
            }
            window.history.replaceState({}, '', url);
        } catch {
            // Ignora ambientes restritos que bloqueiam replaceState
        }
    }

    function abrirModalEncontro(evento, elementoGatilho = null) {
        if (!modalEl || !evento) return;

        gatilhoFocoAnterior = elementoGatilho || document.activeElement;
        idModalAberto = evento.id;

        const proximo = ehProximoEvento(evento);

        if (modalStatusEl) {
            modalStatusEl.className = `selo-status-encontro ${proximo ? 'proximo' : 'realizado'}`;
            modalStatusEl.textContent = proximo ? 'Próximo evento' : 'Evento realizado';
        }

        if (modalCategoriaEl) {
            modalCategoriaEl.textContent = ROTULOS_CATEGORIA[evento.categoria] || 'Encontro';
        }

        if (modalFiguraEl && modalImgEl) {
            if (evento.imagem) {
                modalFiguraEl.hidden = false;
                modalImgEl.src = evento.imagem;
                modalImgEl.alt = evento.altImagem || evento.titulo;
                modalImgEl.onerror = () => {
                    modalFiguraEl.hidden = true;
                };
            } else {
                modalFiguraEl.hidden = true;
                modalImgEl.removeAttribute('src');
                modalImgEl.alt = '';
            }
        }

        if (modalTituloEl) {
            modalTituloEl.textContent = evento.titulo;
        }

        if (modalSubtituloEl) {
            modalSubtituloEl.textContent = evento.subtitulo || '';
            modalSubtituloEl.hidden = !evento.subtitulo;
        }

        if (modalDataEl) {
            modalDataEl.textContent = formatarDataLonga(evento.dataIso);
            modalDataEl.setAttribute('datetime', evento.dataIso || '');
        }

        if (modalHorarioEl) {
            modalHorarioEl.textContent = evento.horario || 'Consulte a descrição';
        }

        if (modalLocalEl) {
            modalLocalEl.textContent = evento.local || 'A confirmar pela LAB';
        }

        if (modalAutorEl) {
            modalAutorEl.textContent = evento.autor || 'Liga Acadêmica de Biotecnologia';
        }

        if (modalDescricaoEl) {
            modalDescricaoEl.replaceChildren();
            const paragrafos = Array.isArray(evento.paragrafos) && evento.paragrafos.length > 0
                ? evento.paragrafos
                : ['Confira os detalhes deste encontro promovido pela Liga Acadêmica de Biotecnologia (LAB).'];

            paragrafos.forEach((texto) => {
                const p = document.createElement('p');
                p.textContent = texto;
                modalDescricaoEl.appendChild(p);
            });
        }

        if (btnCopiarLink && textoCopiarLink) {
            btnCopiarLink.classList.remove('copiado');
            textoCopiarLink.textContent = 'Copiar link do encontro';
        }

        atualizarQueryId(evento.id);

        if (typeof modalEl.showModal === 'function') {
            if (!modalEl.open) modalEl.showModal();
        } else {
            modalEl.setAttribute('open', '');
        }

        if (btnFecharTopo) {
            btnFecharTopo.focus();
        }
    }

    function fecharModalEncontro() {
        if (!modalEl || !modalEl.open) return;
        modalEl.close();
    }

    if (modalEl) {
        modalEl.addEventListener('close', () => {
            idModalAberto = null;
            atualizarQueryId(null);
            if (gatilhoFocoAnterior && typeof gatilhoFocoAnterior.focus === 'function') {
                gatilhoFocoAnterior.focus();
            }
        });

        // Fecha ao clicar no backdrop externo à caixa do modal
        modalEl.addEventListener('click', (ev) => {
            if (ev.target === modalEl) {
                fecharModalEncontro();
            }
        });
    }

    if (btnFecharTopo) {
        btnFecharTopo.addEventListener('click', fecharModalEncontro);
    }

    if (btnFecharRodape) {
        btnFecharRodape.addEventListener('click', fecharModalEncontro);
    }

    if (btnCopiarLink && textoCopiarLink) {
        btnCopiarLink.addEventListener('click', async () => {
            const urlCompartilhar = new URL(window.location.href);
            if (idModalAberto) {
                urlCompartilhar.searchParams.set('id', idModalAberto);
            }

            try {
                await navigator.clipboard.writeText(urlCompartilhar.toString());
                btnCopiarLink.classList.add('copiado');
                textoCopiarLink.textContent = 'Link copiado!';
                clearTimeout(temporizadorCopia);
                temporizadorCopia = setTimeout(() => {
                    btnCopiarLink.classList.remove('copiado');
                    textoCopiarLink.textContent = 'Copiar link do encontro';
                }, 2400);
            } catch {
                textoCopiarLink.textContent = 'Copie o endereço da barra do navegador';
            }
        });
    }

    /* ---------- Controles: Busca, Ordenação, Pílulas e Reset ---------- */

    function atualizarUIOrdenacao() {
        const rotulo = ROTULOS_ORDENACAO[estado.ordenacao] || ROTULOS_ORDENACAO.proximos;

        if (textoOrdemAtual) {
            textoOrdemAtual.textContent = rotulo;
        }

        if (botaoOrdenacao) {
            botaoOrdenacao.setAttribute('aria-label', `Ordenar agenda: ${rotulo}`);
        }

        opcoesOrdenacao.forEach((opcao) => {
            const ativo = (opcao.dataset.valor || 'proximos') === estado.ordenacao;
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
            (op) => (op.dataset.valor || 'proximos') === estado.ordenacao
        );
        if (selecionada) selecionada.focus();
    }

    if (inputBusca) {
        inputBusca.addEventListener('input', () => {
            estado.termoBusca = normalizarTexto(inputBusca.value);
            renderizarAgenda();
        });
    }

    if (botaoLimparBusca && inputBusca) {
        botaoLimparBusca.addEventListener('click', () => {
            inputBusca.value = '';
            estado.termoBusca = '';
            renderizarAgenda();
            inputBusca.focus();
        });
    }

    if (botaoOrdenacao && menuOrdenacao) {
        botaoOrdenacao.addEventListener('click', () => {
            if (menuOrdenacao.hidden) {
                abrirMenuOrdenacao();
            } else {
                fecharMenuOrdenacao(false);
            }
        });

        botaoOrdenacao.addEventListener('keydown', (ev) => {
            if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
                ev.preventDefault();
                abrirMenuOrdenacao();
            }
        });
    }

    opcoesOrdenacao.forEach((opcao, indice) => {
        function selecionarOpcao() {
            estado.ordenacao = opcao.dataset.valor || 'proximos';
            atualizarUIOrdenacao();
            fecharMenuOrdenacao(true);
            renderizarAgenda();
        }

        opcao.addEventListener('click', selecionarOpcao);

        opcao.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                selecionarOpcao();
                return;
            }

            if (ev.key === 'ArrowDown') {
                ev.preventDefault();
                const proxima = opcoesOrdenacao[(indice + 1) % opcoesOrdenacao.length];
                if (proxima) proxima.focus();
            } else if (ev.key === 'ArrowUp') {
                ev.preventDefault();
                const anterior = opcoesOrdenacao[(indice - 1 + opcoesOrdenacao.length) % opcoesOrdenacao.length];
                if (anterior) anterior.focus();
            } else if (ev.key === 'Tab') {
                fecharMenuOrdenacao(false);
            }
        });
    });

    botoesCategoria.forEach((botao) => {
        botao.addEventListener('click', () => {
            estado.categoria = botao.dataset.categoria || 'todos';
            botoesCategoria.forEach((b) => {
                const ativo = b === botao;
                b.classList.toggle('ativa', ativo);
                b.setAttribute('aria-pressed', String(ativo));
            });
            renderizarAgenda();
        });
    });

    botoesPeriodo.forEach((botao) => {
        botao.addEventListener('click', () => {
            estado.periodo = botao.dataset.periodo || 'todos';
            botoesPeriodo.forEach((b) => {
                const ativo = b === botao;
                b.classList.toggle('ativa', ativo);
                b.setAttribute('aria-pressed', String(ativo));
            });
            renderizarAgenda();
        });
    });

    if (botaoResetar) {
        botaoResetar.addEventListener('click', () => {
            if (inputBusca) inputBusca.value = '';
            estado.termoBusca = '';
            estado.categoria = 'todos';
            estado.periodo = 'todos';

            botoesCategoria.forEach((b) => {
                const ativo = b.dataset.categoria === 'todos';
                b.classList.toggle('ativa', ativo);
                b.setAttribute('aria-pressed', String(ativo));
            });

            botoesPeriodo.forEach((b) => {
                const ativo = b.dataset.periodo === 'todos';
                b.classList.toggle('ativa', ativo);
                b.setAttribute('aria-pressed', String(ativo));
            });

            renderizarAgenda();
        });
    }

    document.addEventListener('click', (ev) => {
        if (seletorOrdenacao && !seletorOrdenacao.contains(ev.target)) {
            fecharMenuOrdenacao(false);
        }
    });

    document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') {
            if (menuOrdenacao && !menuOrdenacao.hidden) {
                fecharMenuOrdenacao(true);
            } else if (inputBusca && document.activeElement === inputBusca && inputBusca.value !== '') {
                inputBusca.value = '';
                estado.termoBusca = '';
                renderizarAgenda();
            }
        }
    });

    /* ---------- Integração com GET /api/posts?tipo=encontro ---------- */

    function inferirCategoriaPost(titulo, texto) {
        const combinado = normalizarTexto(`${titulo} ${texto}`);
        if (/\b(workshop|oficina|minicurso|pratica|bancada)\b/.test(combinado)) {
            return 'workshop';
        }
        if (/\b(visita|imersao|externa|excursao)\b/.test(combinado)) {
            return 'visita';
        }
        if (/\b(congresso|simposio|jornada|mostra|seminario)\b/.test(combinado)) {
            return 'congresso';
        }
        return 'encontro';
    }

    function extrairHorarioTexto(local, texto) {
        const fonte = `${local || ''} ${texto || ''}`;
        const match = fonte.match(/\b(\d{1,2}h(?:\d{2})?(?:\s*[–-]\s*\d{1,2}h(?:\d{2})?)?|\d{1,2}:\d{2})\b/i);
        return match ? match[1] : '';
    }

    function converterPostApiParaEncontro(post) {
        const textoBruto = String(post.texto || '').trim();
        const paragrafos = textoBruto
            .split(/\n{2,}|\r?\n/)
            .map((linha) => linha.trim())
            .filter(Boolean);

        const primeiraLinha = paragrafos[0] || '';
        const subtitulo = primeiraLinha.length > 125
            ? `${primeiraLinha.slice(0, 122).trimEnd()}...`
            : primeiraLinha;

        const dataIso = post.data_evento
            || (typeof post.criado_em === 'string' ? post.criado_em.slice(0, 10) : hojeIso);

        return enriquecerEvento({
            id: String(post.id),
            categoria: inferirCategoriaPost(post.titulo, textoBruto),
            titulo: String(post.titulo || 'Encontro BioHub'),
            subtitulo,
            dataIso,
            horario: extrairHorarioTexto(post.local, textoBruto),
            local: String(post.local || 'UniALFA'),
            autor: post.autor_nome ? `Publicado por ${post.autor_nome}` : 'Liga Acadêmica de Biotecnologia',
            imagem: post.foto_url || '',
            altImagem: String(post.titulo || 'Imagem do encontro da LAB'),
            paragrafos: paragrafos.length > 0 ? paragrafos : [textoBruto]
        });
    }

    async function carregarEncontrosApi() {
        // Evita erro de CORS no console quando o HTML é aberto diretamente via file://
        if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
            return;
        }

        const rodandoLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
        const baseApi = rodandoLocal ? 'http://127.0.0.1:5000' : '';

        try {
            const resposta = await fetch(`${baseApi}/api/posts?tipo=encontro`);
            if (!resposta.ok) return;
            const posts = await resposta.json();
            if (!Array.isArray(posts) || posts.length === 0) return;

            const idsExistentes = new Set(listaEventos.map((ev) => String(ev.id)));
            let adicionou = false;

            posts.forEach((post) => {
                if (!post || !post.id || idsExistentes.has(String(post.id))) return;
                listaEventos.unshift(converterPostApiParaEncontro(post));
                idsExistentes.add(String(post.id));
                adicionou = true;
            });

            if (adicionou) {
                renderizarAgenda();
            }
        } catch {
            // Mantém a agenda local caso o servidor Flask não esteja ativo no ambiente de desenvolvimento
        }
    }

    /* ---------- Inicialização + Deep-link (?q= e ?id=) ---------- */

    const paramsUrl = new URLSearchParams(window.location.search);
    const buscaInicial = paramsUrl.get('q') || '';
    const idInicial = paramsUrl.get('id') || '';

    if (inputBusca && buscaInicial) {
        inputBusca.value = buscaInicial;
        estado.termoBusca = normalizarTexto(buscaInicial);
    }

    atualizarUIOrdenacao();
    renderizarAgenda();

    carregarEncontrosApi().finally(() => {
        if (!idInicial) return;
        const alvo = listaEventos.find((ev) => String(ev.id) === String(idInicial));
        if (alvo) {
            const cardBotao = agendaEl.querySelector(`[data-encontro-id="${CSS.escape(String(alvo.id))}"] .card-encontro-acao`);
            abrirModalEncontro(alvo, cardBotao);
        }
    });
});
