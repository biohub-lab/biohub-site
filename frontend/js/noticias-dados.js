'use strict';

/**
 * BioHub-LAB — Catálogo unificado de notícias (noticias-dados.js)
 * Centraliza os dados das matérias para que tanto a listagem (noticias.html)
 * quanto a página de leitura completa (noticia.html?id=...) funcionem sem
 * precisar criar um novo arquivo HTML para cada notícia publicada.
 */
(function registrarCatalogoNoticias() {
    const NOTICIAS = [
        {
            id: 'destaque',
            destaque: true,
            editoria: 'Ciência e inovação',
            editoriaDestaque: 'CIÊNCIA & INOVAÇÃO',
            titulo: 'Avanços da biotecnologia abrem novos caminhos para a pesquisa e a saúde',
            resumo: 'Conheça algumas das áreas de pesquisa que estão impulsionando novas descobertas e ampliando as possibilidades da ciência.',
            dataIso: '2026-11-20',
            dataCurta: '20 nov 2026',
            dataLonga: '20 de novembro de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-destaque.jpg',
            altImagem: 'Pesquisadora trabalhando em um laboratório de biotecnologia',
            legendaImagem: 'Imagem ilustrativa para esta matéria do BioHub.',
            lead: 'A biotecnologia reúne diferentes áreas do conhecimento para desenvolver soluções que podem contribuir com a pesquisa científica, a saúde e a qualidade de vida.',
            secoes: [
                {
                    subtitulo: 'Pesquisa que conecta áreas',
                    paragrafos: [
                        'Laboratórios, universidades e centros de pesquisa trabalham com ferramentas cada vez mais avançadas para compreender processos biológicos. Essa integração permite investigar novas possibilidades em diagnóstico, prevenção e desenvolvimento de tecnologias.'
                    ]
                },
                {
                    subtitulo: 'O papel da comunidade acadêmica',
                    paragrafos: [
                        'A participação de estudantes em atividades científicas ajuda a aproximar o conhecimento teórico da prática. Projetos, encontros e iniciativas de divulgação científica também fortalecem a troca de experiências.'
                    ]
                },
                {
                    subtitulo: 'Conhecimento em movimento',
                    paragrafos: [
                        'No BioHub, a proposta é compartilhar informações sobre ciência e biotecnologia e aproximar a comunidade acadêmica de temas que fazem parte da transformação da área.'
                    ]
                }
            ],
            nota: 'Esta é uma matéria demonstrativa, criada com informações genéricas já apresentadas no site, para testar o formato das páginas de notícias.',
            leiaTambemId: 'diagnostico'
        },
        {
            id: 'congresso',
            destaque: false,
            editoria: 'Eventos acadêmicos',
            titulo: 'Inscrições abertas para o III Congresso de Biomedicina',
            resumo: 'Estudantes e pesquisadores podem participar do encontro e acompanhar a programação científica.',
            resumoDetalhe: 'Submissão de trabalhos científicos até 20 de novembro. Estudantes e pesquisadores podem acompanhar a programação científica.',
            dataIso: '2026-10-10',
            dataCurta: '10 out 2026',
            dataLonga: '10 de outubro de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/Congresso de Biomedicina UniALFA.png',
            altImagem: 'Estudantes reunidos em um auditório durante um congresso',
            legendaImagem: 'Imagem ilustrativa para esta matéria do BioHub.',
            lead: 'O III Congresso de Biomedicina chega como uma oportunidade de reunir estudantes, pesquisadores e profissionais interessados nas novidades da área.',
            secoes: [
                {
                    subtitulo: 'Um espaço para compartilhar conhecimento',
                    paragrafos: [
                        'A programação do congresso é apresentada como um ambiente de troca de experiências, contato com diferentes temas da Biomedicina e aproximação com a produção científica.'
                    ]
                },
                {
                    subtitulo: 'Submissão de trabalhos',
                    paragrafos: [
                        'De acordo com as informações divulgadas no BioHub, o prazo para submissão de trabalhos científicos vai até 20 de novembro. Os participantes interessados devem acompanhar os canais oficiais da organização para consultar orientações e critérios.'
                    ]
                },
                {
                    subtitulo: 'Participe',
                    paragrafos: [
                        'A iniciativa busca incentivar o envolvimento da comunidade acadêmica e valorizar a divulgação de pesquisas. Novas informações sobre a programação podem ser acrescentadas à medida que forem disponibilizadas pela organização.'
                    ]
                }
            ],
            nota: 'Esta é uma matéria demonstrativa, criada com informações genéricas já apresentadas no site, para testar o formato das páginas de notícias.',
            leiaTambemId: 'processo-seletivo'
        },
        {
            id: 'diagnostico',
            destaque: false,
            editoria: 'Pesquisa e tecnologia',
            titulo: 'Novas tecnologias ampliam possibilidades no diagnóstico laboratorial',
            resumo: 'Ferramentas modernas ajudam a tornar análises mais precisas e fortalecem a pesquisa biomédica.',
            dataIso: '2026-10-08',
            dataCurta: '08 out 2026',
            dataLonga: '08 de outubro de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-laboratorio.jpg',
            altImagem: 'Pesquisador realizando análise em laboratório',
            legendaImagem: 'Imagem ilustrativa para esta matéria do BioHub.',
            lead: 'O desenvolvimento de novas tecnologias tem ampliado as possibilidades de análise em laboratórios e contribuído para o avanço da pesquisa biomédica.',
            secoes: [
                {
                    subtitulo: 'Tecnologia aplicada à análise',
                    paragrafos: [
                        'Equipamentos, métodos e ferramentas digitais podem apoiar diferentes etapas do trabalho laboratorial. O uso adequado desses recursos contribui para processos mais organizados e análises cada vez mais consistentes.'
                    ]
                },
                {
                    subtitulo: 'Integração com a pesquisa',
                    paragrafos: [
                        'A atualização constante dos conhecimentos é importante para estudantes e profissionais que acompanham as transformações do diagnóstico laboratorial. A formação acadêmica também tem papel importante nesse processo.'
                    ]
                },
                {
                    subtitulo: 'Formação e atualização',
                    paragrafos: [
                        'A troca de experiências entre pesquisadores, docentes e estudantes ajuda a divulgar boas práticas e a aproximar a comunidade das inovações que surgem na área.'
                    ]
                }
            ],
            nota: 'Esta é uma matéria demonstrativa, criada com informações genéricas já apresentadas no site, para testar o formato das páginas de notícias.',
            leiaTambemId: 'destaque'
        },
        {
            id: 'sala-estudos',
            destaque: false,
            editoria: 'Universidade',
            titulo: 'Nova sala de estudos colaborativos é inaugurada no campus',
            resumo: 'O espaço busca incentivar a troca de conhecimento e a integração entre estudantes.',
            dataIso: '2026-10-08',
            dataCurta: '08 out 2026',
            dataLonga: '08 de outubro de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/Espaço UniALFA de Estudo Colaborativo.png',
            altImagem: 'Estudantes em espaço de estudo universitário',
            legendaImagem: 'Imagem ilustrativa para esta matéria do BioHub.',
            lead: 'Um novo espaço de estudos colaborativos foi apresentado no campus com a proposta de incentivar a convivência acadêmica e a aprendizagem em grupo.',
            secoes: [
                {
                    subtitulo: 'Aprender em conjunto',
                    paragrafos: [
                        'Ambientes colaborativos favorecem a discussão de ideias, a organização de atividades e a construção coletiva do conhecimento. A iniciativa também estimula a integração entre estudantes de diferentes períodos.'
                    ]
                },
                {
                    subtitulo: 'Um espaço para a comunidade',
                    paragrafos: [
                        'A proposta é oferecer um local em que os alunos possam estudar, trocar referências e desenvolver atividades acadêmicas em conjunto.'
                    ]
                },
                {
                    subtitulo: 'Conexão com a vida universitária',
                    paragrafos: [
                        'A inauguração reforça a importância de espaços que apoiem a rotina dos estudantes e contribuam para uma experiência universitária mais participativa.'
                    ]
                }
            ],
            nota: 'Esta é uma matéria demonstrativa, criada com informações genéricas já apresentadas no site, para testar o formato das páginas de notícias.',
            leiaTambemId: 'congresso'
        },
        {
            id: 'processo-seletivo',
            destaque: false,
            editoria: 'Liga acadêmica',
            titulo: 'BioHub divulga resultado do processo seletivo para novos membros',
            resumo: 'Confira as informações sobre a seleção e os próximos passos para os novos integrantes.',
            dataIso: '2026-09-15',
            dataCurta: '15 set 2026',
            dataLonga: '15 de setembro de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/Resultado do Processo Seletivo UniALFA 2026.2.png',
            altImagem: 'Estudante utilizando micropipeta em laboratório',
            legendaImagem: 'Imagem ilustrativa para esta matéria do BioHub.',
            lead: 'A Liga Acadêmica de Biotecnologia divulgou o resultado do processo seletivo para novos membros do ciclo 2026.2.',
            secoes: [
                {
                    subtitulo: 'Novos integrantes',
                    paragrafos: [
                        'O processo seletivo representa uma oportunidade para estudantes se aproximarem das atividades da Liga e participarem de iniciativas relacionadas à Biotecnologia.'
                    ]
                },
                {
                    subtitulo: 'Próximos passos',
                    paragrafos: [
                        'Os estudantes selecionados devem acompanhar os comunicados da organização para receber orientações sobre integração, atividades e calendário.'
                    ]
                },
                {
                    subtitulo: 'Participação acadêmica',
                    paragrafos: [
                        'A Liga busca incentivar o contato com a pesquisa, a troca de conhecimento e a participação em ações acadêmicas. A chegada de novos membros contribui para dar continuidade a essas atividades.'
                    ]
                }
            ],
            nota: 'Esta é uma matéria demonstrativa, criada com informações genéricas já apresentadas no site, para testar o formato das páginas de notícias.',
            leiaTambemId: 'sala-estudos'
        },
        {
            id: 'vacinas',
            destaque: false,
            editoria: 'Pesquisa e saúde',
            titulo: 'Pesquisas buscam aprimorar o desenvolvimento de vacinas',
            resumo: 'Estudos científicos investigam novas estratégias para desenvolver imunizantes e ampliar a proteção da população.',
            dataIso: '2026-09-02',
            dataCurta: '02 de setembro de 2026',
            dataLonga: '02 de setembro de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-laboratorio.jpg',
            altImagem: 'Imagem ilustrativa relacionada à notícia',
            legendaImagem: 'Imagem ilustrativa para esta matéria demonstrativa do BioHub.',
            lead: 'A pesquisa em vacinas envolve diferentes etapas, desde a compreensão dos agentes infecciosos até a avaliação de respostas do organismo.',
            secoes: [
                {
                    subtitulo: 'Pesquisa multidisciplinar',
                    paragrafos: [
                        'O desenvolvimento de vacinas reúne conhecimentos de biologia, imunologia, biotecnologia e áreas clínicas. A colaboração entre equipes é essencial para avaliar novas abordagens.'
                    ]
                },
                {
                    subtitulo: 'Da bancada à população',
                    paragrafos: [
                        'Estudos laboratoriais e etapas de avaliação contribuem para analisar segurança e eficácia. Cada fase exige acompanhamento técnico e critérios científicos.'
                    ]
                },
                {
                    subtitulo: 'Divulgação científica',
                    paragrafos: [
                        'A comunicação clara sobre os avanços e limites das pesquisas ajuda a aproximar a população do conhecimento científico.'
                    ]
                }
            ],
            nota: 'Esta é uma notícia fictícia e demonstrativa, criada para testar a navegação e a paginação do BioHub.',
            leiaTambemId: 'destaque'
        },
        {
            id: 'bioinformatica',
            destaque: false,
            editoria: 'Tecnologia',
            titulo: 'Bioinformática ganha espaço na análise de dados biológicos',
            resumo: 'Ferramentas computacionais ajudam pesquisadores a organizar e interpretar grandes volumes de informações biológicas.',
            dataIso: '2026-08-28',
            dataCurta: '28 de agosto de 2026',
            dataLonga: '28 de agosto de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-laboratorio.jpg',
            altImagem: 'Imagem ilustrativa relacionada à notícia',
            legendaImagem: 'Imagem ilustrativa para esta matéria demonstrativa do BioHub.',
            lead: 'A bioinformática combina recursos da computação, matemática e ciências biológicas para apoiar a análise de dados produzidos em pesquisas.',
            secoes: [
                {
                    subtitulo: 'Dados e descobertas',
                    paragrafos: [
                        'Sequências genéticas e outros dados biológicos podem ser estudados com ferramentas computacionais que ajudam a identificar padrões e formular hipóteses.'
                    ]
                },
                {
                    subtitulo: 'Formação em novas ferramentas',
                    paragrafos: [
                        'O contato com recursos digitais amplia as possibilidades de formação de estudantes interessados em pesquisa e inovação.'
                    ]
                },
                {
                    subtitulo: 'Ciência integrada',
                    paragrafos: [
                        'A integração entre áreas permite que resultados sejam interpretados com mais contexto e compartilhados entre diferentes equipes.'
                    ]
                }
            ],
            nota: 'Esta é uma notícia fictícia e demonstrativa, criada para testar a navegação e a paginação do BioHub.',
            leiaTambemId: 'destaque'
        },
        {
            id: 'microbiologia',
            destaque: false,
            editoria: 'Ciência',
            titulo: 'Microbiologia destaca a importância do estudo dos microrganismos',
            resumo: 'Pesquisas com microrganismos contribuem para diferentes campos, da saúde à indústria e ao meio ambiente.',
            dataIso: '2026-08-19',
            dataCurta: '19 de agosto de 2026',
            dataLonga: '19 de agosto de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-laboratorio.jpg',
            altImagem: 'Imagem ilustrativa relacionada à notícia',
            legendaImagem: 'Imagem ilustrativa para esta matéria demonstrativa do BioHub.',
            lead: 'Os microrganismos estão presentes em diversos ambientes e desempenham funções importantes em processos naturais e aplicações biotecnológicas.',
            secoes: [
                {
                    subtitulo: 'Diversidade microscópica',
                    paragrafos: [
                        'Bactérias, fungos, vírus e outros agentes são estudados por diferentes abordagens, que ajudam a compreender suas características e interações.'
                    ]
                },
                {
                    subtitulo: 'Aplicações em diferentes áreas',
                    paragrafos: [
                        'O conhecimento microbiológico pode apoiar pesquisas em saúde, produção de alimentos, processos industriais e monitoramento ambiental.'
                    ]
                },
                {
                    subtitulo: 'Aprendizado contínuo',
                    paragrafos: [
                        'A observação, a experimentação e a análise crítica fazem parte da formação de quem estuda microbiologia.'
                    ]
                }
            ],
            nota: 'Esta é uma notícia fictícia e demonstrativa, criada para testar a navegação e a paginação do BioHub.',
            leiaTambemId: 'destaque'
        },
        {
            id: 'semana-ciencia',
            destaque: false,
            editoria: 'Liga acadêmica',
            titulo: 'Liga Acadêmica prepara atividades para a semana de ciência',
            resumo: 'A programação demonstrativa reúne atividades de divulgação científica e integração entre estudantes.',
            dataIso: '2026-08-12',
            dataCurta: '12 de agosto de 2026',
            dataLonga: '12 de agosto de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-universidade.jpg',
            altImagem: 'Imagem ilustrativa relacionada à notícia',
            legendaImagem: 'Imagem ilustrativa para esta matéria demonstrativa do BioHub.',
            lead: 'A Liga Acadêmica de Biotecnologia prepara uma semana de atividades voltadas à divulgação científica e à aproximação dos estudantes com temas atuais.',
            secoes: [
                {
                    subtitulo: 'Programação acadêmica',
                    paragrafos: [
                        'A proposta inclui momentos de conversa, apresentações e troca de experiências sobre assuntos relacionados à Biotecnologia.'
                    ]
                },
                {
                    subtitulo: 'Participação dos estudantes',
                    paragrafos: [
                        'Atividades acadêmicas colaborativas ajudam a desenvolver comunicação, organização e trabalho em equipe.'
                    ]
                },
                {
                    subtitulo: 'Acompanhe as novidades',
                    paragrafos: [
                        'As informações de horários e inscrições devem ser conferidas nos comunicados oficiais da Liga.'
                    ]
                }
            ],
            nota: 'Esta é uma notícia fictícia e demonstrativa, criada para testar a navegação e a paginação do BioHub.',
            leiaTambemId: 'destaque'
        },
        {
            id: 'diagnostico-precoce',
            destaque: false,
            editoria: 'Eventos acadêmicos',
            titulo: 'Diagnóstico precoce é tema de encontro sobre biomarcadores',
            resumo: 'Tema de palestra da agenda do BioHub, biomarcadores ajudam a ilustrar a conexão entre pesquisa e prática clínica.',
            dataIso: '2026-08-05',
            dataCurta: '05 de agosto de 2026',
            dataLonga: '05 de agosto de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-congresso.jpg',
            altImagem: 'Imagem ilustrativa relacionada à notícia',
            legendaImagem: 'Imagem ilustrativa para esta matéria demonstrativa do BioHub.',
            lead: 'Os biomarcadores são características biológicas que podem ser medidas e estudadas em diferentes contextos de saúde. O tema aproxima pesquisa básica, tecnologia e prática clínica.',
            secoes: [
                {
                    subtitulo: 'O que são biomarcadores',
                    paragrafos: [
                        'Esses indicadores podem ser moléculas, características celulares ou outros sinais que auxiliam na investigação de processos biológicos.'
                    ]
                },
                {
                    subtitulo: 'Pesquisa e diagnóstico',
                    paragrafos: [
                        'O estudo de biomarcadores pode contribuir para o desenvolvimento de métodos de avaliação e acompanhamento, conforme a evidência científica disponível.'
                    ]
                },
                {
                    subtitulo: 'Debate acadêmico',
                    paragrafos: [
                        'Encontros e palestras permitem discutir conceitos, aplicações e desafios relacionados ao tema.'
                    ]
                }
            ],
            nota: 'Esta é uma notícia fictícia e demonstrativa, criada para testar a navegação e a paginação do BioHub.',
            leiaTambemId: 'destaque'
        },
        {
            id: 'formacao',
            destaque: false,
            editoria: 'Formação',
            titulo: 'Atividades práticas aproximam estudantes da rotina de laboratório',
            resumo: 'Experiências práticas complementam o aprendizado e estimulam o contato com procedimentos científicos.',
            dataIso: '2026-07-29',
            dataCurta: '29 de julho de 2026',
            dataLonga: '29 de julho de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-laboratorio.jpg',
            altImagem: 'Imagem ilustrativa relacionada à notícia',
            legendaImagem: 'Imagem ilustrativa para esta matéria demonstrativa do BioHub.',
            lead: 'A vivência em laboratório é parte importante da formação em áreas ligadas à Biotecnologia e à Biomedicina.',
            secoes: [
                {
                    subtitulo: 'Aprender fazendo',
                    paragrafos: [
                        'A prática permite relacionar conceitos estudados em sala de aula com procedimentos, equipamentos e rotinas de pesquisa.'
                    ]
                },
                {
                    subtitulo: 'Segurança e responsabilidade',
                    paragrafos: [
                        'O trabalho em laboratório exige atenção aos protocolos, organização e acompanhamento de profissionais responsáveis.'
                    ]
                },
                {
                    subtitulo: 'Construção de experiência',
                    paragrafos: [
                        'A participação em atividades práticas contribui para desenvolver habilidades técnicas e pensamento científico.'
                    ]
                }
            ],
            nota: 'Esta é uma notícia fictícia e demonstrativa, criada para testar a navegação e a paginação do BioHub.',
            leiaTambemId: 'destaque'
        },
        {
            id: 'colaboracao',
            destaque: false,
            editoria: 'Universidade',
            titulo: 'Projetos colaborativos fortalecem a produção de conhecimento',
            resumo: 'A colaboração entre estudantes e pesquisadores favorece a troca de experiências e ideias.',
            dataIso: '2026-07-16',
            dataCurta: '16 de julho de 2026',
            dataLonga: '16 de julho de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-universidade.jpg',
            altImagem: 'Imagem ilustrativa relacionada à notícia',
            legendaImagem: 'Imagem ilustrativa para esta matéria demonstrativa do BioHub.',
            lead: 'A construção do conhecimento científico envolve diálogo, cooperação e compartilhamento de experiências entre pessoas e instituições.',
            secoes: [
                {
                    subtitulo: 'Troca de experiências',
                    paragrafos: [
                        'Projetos em grupo permitem reunir diferentes perspectivas e distribuir responsabilidades durante as etapas de trabalho.'
                    ]
                },
                {
                    subtitulo: 'Integração acadêmica',
                    paragrafos: [
                        'A colaboração aproxima estudantes, docentes e pesquisadores, criando oportunidades de aprendizado e desenvolvimento de projetos.'
                    ]
                },
                {
                    subtitulo: 'Conhecimento compartilhado',
                    paragrafos: [
                        'Apresentar resultados e discutir desafios contribui para o amadurecimento das pesquisas.'
                    ]
                }
            ],
            nota: 'Esta é uma notícia fictícia e demonstrativa, criada para testar a navegação e a paginação do BioHub.',
            leiaTambemId: 'destaque'
        },
        {
            id: 'selecao',
            destaque: false,
            editoria: 'Vida acadêmica',
            titulo: 'Participação em ligas acadêmicas amplia oportunidades de aprendizado',
            resumo: 'Ligas acadêmicas oferecem oportunidades de envolvimento em atividades, projetos e debates científicos.',
            dataIso: '2026-07-03',
            dataCurta: '03 de julho de 2026',
            dataLonga: '03 de julho de 2026',
            autor: 'Redação BioHub',
            imagem: 'img/noticia-liga.jpg',
            altImagem: 'Imagem ilustrativa relacionada à notícia',
            legendaImagem: 'Imagem ilustrativa para esta matéria demonstrativa do BioHub.',
            lead: 'A participação em uma liga acadêmica pode complementar a formação universitária por meio de atividades organizadas por estudantes e orientadores.',
            secoes: [
                {
                    subtitulo: 'Além da sala de aula',
                    paragrafos: [
                        'Projetos, encontros e ações de divulgação permitem explorar assuntos de interesse e desenvolver novas habilidades.'
                    ]
                },
                {
                    subtitulo: 'Trabalho em equipe',
                    paragrafos: [
                        'A organização das atividades estimula planejamento, comunicação e colaboração entre os integrantes.'
                    ]
                },
                {
                    subtitulo: 'Engajamento acadêmico',
                    paragrafos: [
                        'Acompanhar os processos seletivos e comunicados da Liga é uma forma de conhecer as oportunidades disponíveis.'
                    ]
                }
            ],
            nota: 'Esta é uma notícia fictícia e demonstrativa, criada para testar a navegação e a paginação do BioHub.',
            leiaTambemId: 'destaque'
        }
    ];

    function formatarDataLongaIso(dataIso) {
        if (!dataIso) return '';
        const partes = String(dataIso).split('-').map(Number);
        if (partes.length !== 3 || partes.some(Number.isNaN)) return String(dataIso);
        const data = new Date(partes[0], partes[1] - 1, partes[2]);
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        }).format(data);
    }

    function formatarDataCurtaIso(dataIso) {
        if (!dataIso) return '';
        const partes = String(dataIso).split('-').map(Number);
        if (partes.length !== 3 || partes.some(Number.isNaN)) return String(dataIso);
        const data = new Date(partes[0], partes[1] - 1, partes[2]);
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
            .format(data)
            .replace('.', '');
    }

    /**
     * Converte um objeto vindo da API (/api/posts) no formato da página dinâmica,
     * permitindo que novas notícias criadas na Área da Liga abram em noticia.html?id=<id>
     * sem criar novos arquivos HTML.
     */
    function converterPostApiParaNoticia(post) {
        const textoBruto = String(post.texto || '').trim();
        const paragrafos = textoBruto
            .split(/\n\s*\n|\r?\n/)
            .map((trecho) => trecho.trim())
            .filter(Boolean);

        const primeiroParagrafo = paragrafos[0] || '';
        const restantes = paragrafos.slice(1);
        const resumoCurto = primeiroParagrafo.length > 180
            ? `${primeiroParagrafo.slice(0, 177).trim()}...`
            : primeiroParagrafo;

        const dataIso = String(post.data || '').slice(0, 10);

        return {
            id: String(post.id),
            destaque: false,
            editoria: 'Notícias BioHub',
            titulo: String(post.titulo || 'Notícia BioHub'),
            resumo: resumoCurto || 'Confira os detalhes desta publicação da Liga Acadêmica de Biotecnologia.',
            dataIso,
            dataCurta: formatarDataCurtaIso(dataIso),
            dataLonga: formatarDataLongaIso(dataIso),
            autor: String(post.autor || 'Liga Acadêmica de Biotecnologia'),
            imagem: post.foto ? String(post.foto) : '',
            altImagem: post.titulo ? `Imagem da notícia: ${post.titulo}` : 'Imagem da notícia',
            legendaImagem: post.foto ? 'Registro publicado pela Liga Acadêmica de Biotecnologia.' : '',
            lead: primeiroParagrafo,
            secoes: restantes.length > 0 ? [{ subtitulo: '', paragrafos: restantes }] : [],
            nota: '',
            leiaTambemId: 'destaque'
        };
    }

    function normalizarId(idBruto) {
        if (!idBruto) return '';
        return String(idBruto).trim().replace(/^noticia-/, '');
    }

    function obterPorId(idBruto) {
        const chave = normalizarId(idBruto);
        if (!chave) return null;
        return NOTICIAS.find((item) => item.id === chave) || null;
    }

    window.BioHubNoticiasDados = {
        listarTodas: () => NOTICIAS.slice(),
        obterDestaque: () => NOTICIAS.find((item) => item.destaque) || NOTICIAS[0],
        listarUltimas: () => NOTICIAS.filter((item) => !item.destaque),
        obterPorId,
        normalizarId,
        converterPostApiParaNoticia
    };
})();
