import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const db = createClient(
  'https://fbtazspzewrgoadtxgnh.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZidGF6c3B6ZXdyZ29hZHR4Z25oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyODY0NTIsImV4cCI6MjEwODg2MjQ1Mn0.7X86tjZmM_6la-vthlNrGu0Wbdl7KsbrqPcBBXqM8tI'
);

const lista = document.getElementById('lista-artigos');
const estadoEl = document.getElementById('artigos-estado');
const formPesquisa = document.getElementById('form-pesquisa');
const pesquisaInput = document.getElementById('titulo_pesquisa');
const selArea = document.getElementById('filtro-area');
const selOrdem = document.getElementById('filtro-ordem');
const btnLimpar = document.getElementById('filtro-limpar');

const seletorArea = document.getElementById('seletor-area');
const btnArea = document.getElementById('btn-filtro-area');
const menuArea = document.getElementById('menu-filtro-area');

const seletorOrdem = document.getElementById('seletor-ordem');
const btnOrdem = document.getElementById('btn-filtro-ordem');
const menuOrdem = document.getElementById('menu-filtro-ordem');

const painelOverlay = document.getElementById('painel-artigo-overlay');
const painelFechar = document.getElementById('painel-artigo-fechar');
const painelCancelar = document.getElementById('painel-artigo-cancelar');
const painelCapa = document.getElementById('painel-artigo-capa');
const painelImg = document.getElementById('painel-artigo-img');
const painelIcone = document.getElementById('painel-artigo-icone');
const painelCategoria = document.getElementById('painel-artigo-categoria');
const painelData = document.getElementById('painel-artigo-data');
const painelTitulo = document.getElementById('painel-artigo-titulo');
const painelResumo = document.getElementById('painel-artigo-resumo');
const painelConfirmar = document.getElementById('painel-artigo-confirmar');

let artigosCache = [];
let ultimoFoco = null;

function normalizar(texto = '') {
  return String(texto)
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function formatarData(timestamp) {
  if (!timestamp) return '';
  const data = new Date(String(timestamp).replace(' ', 'T'));
  if (Number.isNaN(data.getTime())) return '';

  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
    .format(data)
    .replace(/ de (\d{4})$/, ' $1');
}

function atualizarEstado(mensagem) {
  if (!estadoEl) return;
  if (!mensagem) {
    estadoEl.textContent = '';
    estadoEl.hidden = true;
    return;
  }
  estadoEl.textContent = mensagem;
  estadoEl.hidden = false;
}

function aplicarCapaArtigo(imgEl, iconeEl, imagemUrl, altTexto) {
  if (!imgEl || !iconeEl) return;
  const url = imagemUrl ? String(imagemUrl).trim() : '';

  const mostrarFrasco = () => {
    imgEl.hidden = true;
    imgEl.removeAttribute('src');
    imgEl.alt = '';
    iconeEl.hidden = false;
  };

  if (!url) {
    imgEl.onerror = null;
    mostrarFrasco();
    return;
  }

  imgEl.hidden = false;
  iconeEl.hidden = true;
  imgEl.alt = altTexto;
  imgEl.onerror = () => {
    imgEl.onerror = null;
    mostrarFrasco();
  };
  imgEl.src = url;
}

function abrirPainelArtigo(infoBanco) {
  if (!painelOverlay) return;

  const titulo = infoBanco.titulo ? infoBanco.titulo.trim() : '';
  const areaLimpa = infoBanco.categoria ? infoBanco.categoria.trim() : '';
  const destino = infoBanco.link_artigo ? String(infoBanco.link_artigo).trim() : '';

  if (painelCapa && painelImg) {
    painelCapa.hidden = false;
    aplicarCapaArtigo(
      painelImg,
      painelIcone,
      infoBanco.imagem,
      titulo ? `Capa do artigo: ${titulo}` : 'Capa do artigo'
    );
  }

  if (painelCategoria) {
    painelCategoria.textContent = areaLimpa;
  }

  if (painelData) {
    painelData.textContent = formatarData(infoBanco.created_at);
    if (infoBanco.created_at) {
      painelData.setAttribute('datetime', infoBanco.created_at);
    } else {
      painelData.removeAttribute('datetime');
    }
  }

  if (painelTitulo) {
    painelTitulo.textContent = titulo;
  }

  if (painelResumo) {
    painelResumo.textContent = infoBanco.sub_titulo ?? '';
  }

  if (painelConfirmar) {
    const linkValido = destino && destino !== '#';
    painelConfirmar.href = linkValido ? destino : '#';
    painelConfirmar.classList.toggle('desabilitado', !linkValido);
    painelConfirmar.setAttribute('aria-disabled', String(!linkValido));

    if (linkValido && /^https?:\/\//i.test(destino)) {
      painelConfirmar.target = '_blank';
      painelConfirmar.rel = 'noopener noreferrer';
      painelConfirmar.textContent = 'Confirmar e acessar link →';
    } else if (linkValido) {
      painelConfirmar.removeAttribute('target');
      painelConfirmar.removeAttribute('rel');
      painelConfirmar.textContent = 'Confirmar e acessar link →';
    } else {
      painelConfirmar.removeAttribute('target');
      painelConfirmar.removeAttribute('rel');
      painelConfirmar.textContent = 'Link indisponível';
    }
  }

  ultimoFoco = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  painelOverlay.hidden = false;
  document.body.classList.add('painel-aberto');
  painelFechar?.focus();
}

function fecharPainelArtigo() {
  if (!painelOverlay || painelOverlay.hidden) return;
  painelOverlay.hidden = true;
  document.body.classList.remove('painel-aberto');
  if (ultimoFoco && typeof ultimoFoco.focus === 'function') {
    ultimoFoco.focus();
  }
  ultimoFoco = null;
}

function criarCard(infoBanco) {
  const card = document.createElement('article');
  card.className = 'cartao-artigo';
  card.innerHTML = `
    <a href="#" class="cartao-artigo-link">
      <div class="cartao-artigo-capa">
        <img src="" alt="" loading="lazy">
        <span class="artigo-capa-icone" aria-hidden="true" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3v6.5L4.5 18A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.8-3L15 9.5V3"/><path d="M8 3h8"/><path d="M7 15h10"/></svg>
        </span>
      </div>
      <div class="cartao-artigo-info">
        <div>
          <h3></h3>
          <p class="cartao-artigo-resumo"></p>
          <p class="cartao-artigo-autor">Profissional convidado</p>
          <p class="cartao-artigo-meta">
            <span></span>
            <time datetime=""></time>
          </p>
        </div>
      </div>
    </a>
  `;

  const areaLimpa = infoBanco.categoria ? infoBanco.categoria.trim() : '';
  const titulo = infoBanco.titulo ? infoBanco.titulo.trim() : '';
  const link = card.querySelector('a');
  const img = card.querySelector('img');
  const icone = card.querySelector('.artigo-capa-icone');
  const timeEl = card.querySelector('time');

  card.querySelector('h3').textContent = titulo;
  card.querySelector('.cartao-artigo-resumo').textContent = infoBanco.sub_titulo ?? '';

  const destino = infoBanco.link_artigo ? String(infoBanco.link_artigo).trim() : '#';
  link.href = destino || '#';
  link.addEventListener('click', (evento) => {
    evento.preventDefault();
    abrirPainelArtigo(infoBanco);
  });

  aplicarCapaArtigo(
    img,
    icone,
    infoBanco.imagem,
    titulo ? `Capa do artigo: ${titulo}` : 'Capa do artigo'
  );
  card.querySelector('.cartao-artigo-meta span').textContent = areaLimpa ? `${areaLimpa} · ` : '';

  timeEl.textContent = formatarData(infoBanco.created_at);
  if (infoBanco.created_at) {
    timeEl.setAttribute('datetime', infoBanco.created_at);
  }

  card.dataset.area = normalizar(areaLimpa);
  card.dataset.data = infoBanco.created_at ? String(infoBanco.created_at) : '';
  card.dataset.titulo = titulo;

  return card;
}

function criarOpcaoMenu(valor, rotulo, subtitulo) {
  const li = document.createElement('li');
  li.className = 'opcao-ordenacao';
  li.setAttribute('role', 'option');
  li.tabIndex = -1;
  li.dataset.valor = valor;
  li.setAttribute('aria-selected', 'false');

  li.innerHTML = `
    <span class="opcao-ordenacao-icone" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
      </svg>
    </span>
    <span class="opcao-ordenacao-textos">
      <strong></strong>
      <small></small>
    </span>
    <span class="opcao-ordenacao-check" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 6 9 17l-5-5"></path>
      </svg>
    </span>
  `;

  li.querySelector('strong').textContent = rotulo;
  const smallEl = li.querySelector('small');
  if (subtitulo) {
    smallEl.textContent = subtitulo;
  } else {
    smallEl.remove();
  }

  return li;
}

function atualizarDropbox(selectEl, btnEl, menuEl) {
  if (!selectEl || !btnEl || !menuEl) return;
  const valor = selectEl.value;
  const opcaoSelect = [...selectEl.options].find((opt) => opt.value === valor);
  if (opcaoSelect) {
    btnEl.textContent = opcaoSelect.textContent;
  }

  menuEl.querySelectorAll('.opcao-ordenacao').forEach((item) => {
    const ativo = item.dataset.valor === valor;
    item.classList.toggle('ativo', ativo);
    item.setAttribute('aria-selected', String(ativo));
  });
}

function fecharMenusFiltro(excetoMenu = null) {
  [
    { menu: menuArea, btn: btnArea },
    { menu: menuOrdem, btn: btnOrdem },
  ].forEach(({ menu, btn }) => {
    if (!menu || menu === excetoMenu || menu.hidden) return;
    menu.hidden = true;
    btn?.setAttribute('aria-expanded', 'false');
  });
}

function abrirMenuFiltro(btnEl, menuEl) {
  if (!menuEl) return;
  fecharMenusFiltro(menuEl);
  menuEl.hidden = false;
  btnEl?.setAttribute('aria-expanded', 'true');
  const selecionada = menuEl.querySelector('.opcao-ordenacao.ativo') || menuEl.querySelector('.opcao-ordenacao');
  selecionada?.focus();
}

function configurarDropbox(containerEl, selectEl, btnEl, menuEl) {
  if (!containerEl || !selectEl || !btnEl || !menuEl) return;

  btnEl.addEventListener('click', () => {
    if (menuEl.hidden) {
      abrirMenuFiltro(btnEl, menuEl);
    } else {
      fecharMenusFiltro();
    }
  });

  btnEl.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowDown' || evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      abrirMenuFiltro(btnEl, menuEl);
    }
  });

  menuEl.addEventListener('click', (evento) => {
    const opcao = evento.target.closest('.opcao-ordenacao');
    if (!opcao) return;
    selectEl.value = opcao.dataset.valor ?? '';
    atualizarDropbox(selectEl, btnEl, menuEl);
    fecharMenusFiltro();
    btnEl.focus();
    aplicarFiltros();
  });

  menuEl.addEventListener('keydown', (evento) => {
    const opcoes = [...menuEl.querySelectorAll('.opcao-ordenacao')];
    if (!opcoes.length) return;
    const indice = opcoes.indexOf(document.activeElement);

    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      opcoes[(indice + 1) % opcoes.length].focus();
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      opcoes[(indice - 1 + opcoes.length) % opcoes.length].focus();
    } else if (evento.key === 'Enter' || evento.key === ' ') {
      const focoAtual = document.activeElement.closest('.opcao-ordenacao');
      if (focoAtual) {
        evento.preventDefault();
        focoAtual.click();
      }
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      fecharMenusFiltro();
      btnEl.focus();
    }
  });
}

function popularAreas(artigos) {
  if (!selArea) return;

  const valorAtual = selArea.value;
  selArea.length = 1;

  const areasMap = new Map();
  artigos.forEach((item) => {
    if (item.areaOriginal) {
      const chave = normalizar(item.areaOriginal);
      if (!areasMap.has(chave)) {
        areasMap.set(chave, item.areaOriginal);
      }
    }
  });

  const areasOrdenadas = [...areasMap.entries()].sort((a, b) =>
    a[1].localeCompare(b[1], 'pt-BR')
  );

  areasOrdenadas.forEach(([chave, rotulo]) => {
    const opcao = document.createElement('option');
    opcao.value = chave;
    opcao.textContent = rotulo;
    selArea.appendChild(opcao);
  });

  if ([...selArea.options].some((opt) => opt.value === valorAtual)) {
    selArea.value = valorAtual;
  }

  if (menuArea) {
    const itensMenu = [criarOpcaoMenu('todas', 'Todas as áreas', 'Exibir todas as publicações')];
    areasOrdenadas.forEach(([chave, rotulo]) => {
      itensMenu.push(criarOpcaoMenu(chave, rotulo));
    });
    menuArea.replaceChildren(...itensMenu);
    atualizarDropbox(selArea, btnArea, menuArea);
  }
}

function ordenarArtigos(itens) {
  const ordem = selOrdem ? selOrdem.value : 'recentes';

  return itens.slice().sort((a, b) => {
    if (ordem === 'az') {
      return a.titulo.localeCompare(b.titulo, 'pt-BR');
    }
    if (ordem === 'antigos') {
      return a.data.localeCompare(b.data);
    }
    return b.data.localeCompare(a.data);
  });
}

function aplicarFiltros() {
  const termo = normalizar(pesquisaInput ? pesquisaInput.value : '');
  const areaSelecionada = selArea ? selArea.value : 'todas';

  const ordenados = ordenarArtigos(artigosCache);
  let totalVisiveis = 0;

  ordenados.forEach((item) => {
    const combinaTexto =
      !termo ||
      normalizar(item.titulo).includes(termo) ||
      normalizar(item.sub_titulo).includes(termo);

    const combinaArea =
      areaSelecionada === 'todas' || item.areaNormalizada === areaSelecionada;

    const visivel = combinaTexto && combinaArea;
    item.element.classList.toggle('hide', !visivel);
    if (visivel) totalVisiveis += 1;
  });

  if (lista) {
    lista.replaceChildren(...ordenados.map((item) => item.element));
    lista.hidden = totalVisiveis === 0;
  }

  if (totalVisiveis === 0) {
    atualizarEstado(
      artigosCache.length === 0
        ? 'Nenhum artigo publicado ainda.'
        : 'Nenhum artigo encontrado para os filtros selecionados.'
    );
  } else {
    atualizarEstado('');
  }
}

async function carregarArtigos() {
  if (lista) lista.hidden = true;
  atualizarEstado('Carregando artigos...');

  const { data, error } = await db
    .from('artigos')
    .select('titulo, sub_titulo, link_artigo, imagem, categoria, cliques, created_at')
    .order('id', { ascending: false });

  if (error) {
    console.error('Erro ao carregar artigos:', error);
    atualizarEstado('Não foi possível carregar os artigos no momento. Tente novamente em instantes.');
    return;
  }

  artigosCache = (data || []).map((item) => {
    const areaOriginal = item.categoria ? item.categoria.trim() : '';
    const cardElement = criarCard(item);

    return {
      titulo: item.titulo ?? '',
      sub_titulo: item.sub_titulo ?? '',
      areaOriginal,
      areaNormalizada: normalizar(areaOriginal),
      data: item.created_at ? String(item.created_at) : '',
      element: cardElement,
    };
  });

  popularAreas(artigosCache);
  aplicarFiltros();
}

pesquisaInput?.addEventListener('input', aplicarFiltros);
selArea?.addEventListener('change', aplicarFiltros);
selOrdem?.addEventListener('change', aplicarFiltros);

configurarDropbox(seletorArea, selArea, btnArea, menuArea);
configurarDropbox(seletorOrdem, selOrdem, btnOrdem, menuOrdem);

document.addEventListener('click', (evento) => {
  if (
    !seletorArea?.contains(evento.target) &&
    !seletorOrdem?.contains(evento.target)
  ) {
    fecharMenusFiltro();
  }
});

btnLimpar?.addEventListener('click', () => {
  if (pesquisaInput) pesquisaInput.value = '';
  if (selArea) selArea.value = 'todas';
  if (selOrdem) selOrdem.value = 'recentes';
  atualizarDropbox(selArea, btnArea, menuArea);
  atualizarDropbox(selOrdem, btnOrdem, menuOrdem);
  fecharMenusFiltro();
  aplicarFiltros();
});

formPesquisa?.addEventListener('submit', (evento) => {
  evento.preventDefault();
  aplicarFiltros();
});

painelFechar?.addEventListener('click', fecharPainelArtigo);
painelCancelar?.addEventListener('click', fecharPainelArtigo);

painelOverlay?.addEventListener('click', (evento) => {
  if (evento.target === painelOverlay) {
    fecharPainelArtigo();
  }
});

painelConfirmar?.addEventListener('click', (evento) => {
  if (painelConfirmar.classList.contains('desabilitado')) {
    evento.preventDefault();
    return;
  }
  if (painelConfirmar.target === '_blank') {
    fecharPainelArtigo();
  }
});

document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && painelOverlay && !painelOverlay.hidden) {
    fecharPainelArtigo();
  }
});

carregarArtigos();
