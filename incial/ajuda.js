/* SISVET — Página "Ajuda"
   Comportamentos: menu móvel, tema claro/escuro sincronizado, header translúcido
   ao rolar, navegação suave e pesquisa em tempo real nas perguntas frequentes. */
(function () {
  'use strict';

  var mediaMovimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  var topo = document.querySelector('.topo');

  function atualizarAlturaHeader() {
    if (!topo) return;
    document.documentElement.style.setProperty('--altura-header', topo.offsetHeight + 'px');
  }

  function atualizarEstadoScrollHeader() {
    if (!topo) return;
    topo.classList.toggle('rolado', window.scrollY > 16);
  }

  if (topo) {
    atualizarAlturaHeader();
    atualizarEstadoScrollHeader();
    window.addEventListener('scroll', atualizarEstadoScrollHeader, { passive: true });
    window.addEventListener('resize', atualizarAlturaHeader, { passive: true });
    if ('ResizeObserver' in window) {
      new ResizeObserver(atualizarAlturaHeader).observe(topo);
    }
  }

  /* ---------- 1. Menu móvel ---------- */
  var botao = document.querySelector('.menu-toggle');
  var menu = document.getElementById('menu-principal');

  function alternarMenu(abrir) {
    if (!botao || !menu) return;
    menu.classList.toggle('aberto', abrir);
    if (topo) topo.classList.toggle('menu-aberto', abrir);
    botao.setAttribute('aria-expanded', String(abrir));
    botao.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    var icone = botao.querySelector('i');
    if (icone) {
      icone.className = abrir ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
    }
  }

  if (botao && menu) {
    botao.addEventListener('click', function () {
      alternarMenu(!menu.classList.contains('aberto'));
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) alternarMenu(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('aberto')) {
        alternarMenu(false);
        botao.focus();
      }
    });

    var mediaDesktop = window.matchMedia('(min-width: 1081px)');
    var aoMudarTela = function (e) {
      if (e.matches) alternarMenu(false);
    };
    if (mediaDesktop.addEventListener) mediaDesktop.addEventListener('change', aoMudarTela);
    else if (mediaDesktop.addListener) mediaDesktop.addListener(aoMudarTela);
  }

  /* ---------- 2. Tema claro/escuro ---------- */
  var btnTema = document.getElementById('btn-tema');
  var CHAVE_TEMA = 'sisvet-tema';

  function aplicarTema(tema, salvar) {
    var modoEscuro = tema === 'dark';
    document.documentElement.setAttribute('data-theme', modoEscuro ? 'dark' : 'light');

    if (btnTema) {
      btnTema.setAttribute('aria-pressed', String(modoEscuro));
      btnTema.setAttribute('aria-label', modoEscuro ? 'Ativar modo claro' : 'Ativar modo escuro');
      btnTema.setAttribute('title', modoEscuro ? 'Mudar para modo claro' : 'Mudar para modo escuro');
      var iconeTema = btnTema.querySelector('i');
      if (iconeTema) {
        iconeTema.className = modoEscuro ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
      }
    }

    if (salvar) {
      try {
        localStorage.setItem(CHAVE_TEMA, modoEscuro ? 'dark' : 'light');
      } catch (e) {}
    }
  }

  (function inicializarTema() {
    var salvo = null;
    try {
      salvo = localStorage.getItem(CHAVE_TEMA);
    } catch (e) {
      salvo = null;
    }
    aplicarTema(salvo === 'dark' ? 'dark' : 'light', false);
  })();

  if (btnTema) {
    btnTema.addEventListener('click', function () {
      var atual = document.documentElement.getAttribute('data-theme');
      aplicarTema(atual === 'dark' ? 'light' : 'dark', true);
    });
  }

  window.addEventListener('storage', function (e) {
    if (e.key === CHAVE_TEMA && (e.newValue === 'dark' || e.newValue === 'light')) {
      aplicarTema(e.newValue, false);
    }
  });

  /* ---------- 3. Navegação suave ---------- */
  var suportaCrossDocVT =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('view-transition-name', 'none') &&
    'onpagereveal' in window;

  if (!suportaCrossDocVT && !mediaMovimentoReduzido.matches) {
    document.body.classList.add('transicao-entrada');
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var link = e.target.closest('a[href]');
    if (!link) return;

  if (link.closest('.rodape') && link.getAttribute('href') === '#') {
    e.preventDefault();
    return;
  }

    var href = link.getAttribute('href');
    if (!href) return;

  if (href.charAt(0) === '#') return;

    if (!suportaCrossDocVT && !mediaMovimentoReduzido.matches) {
      var urlDestino;
      try {
        urlDestino = new URL(link.href, window.location.href);
      } catch (err) {
        return;
      }
      if (urlDestino.origin === window.location.origin && urlDestino.pathname !== window.location.pathname) {
        e.preventDefault();
        document.body.classList.add('saindo-pagina');
        setTimeout(function () {
          window.location.href = urlDestino.href;
        }, 200);
      }
    }
  });

  window.addEventListener('pageshow', function () {
    document.body.classList.remove('saindo-pagina');
  });

  /* ---------- 4. Pesquisa ---------- */
  var campo = document.getElementById('ajuda-campo');
  var limpar = document.getElementById('ajuda-limpar');
  var contagem = document.getElementById('ajuda-contagem');
  var verResultados = document.getElementById('ajuda-ver');
  var vazio = document.getElementById('ajuda-vazio');
  var itens = Array.prototype.slice.call(document.querySelectorAll('.ajuda-item'));
  var grupos = Array.prototype.slice.call(document.querySelectorAll('.ajuda-grupo'));
  if (!campo) return;

  function normalizar(texto) {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  var textos = itens.map(function (item) { return normalizar(item.textContent); });

  function filtrar() {
    var termos = normalizar(campo.value).split(/\s+/).filter(Boolean);
    var total = 0;

    itens.forEach(function (item, i) {
      var corresponde = termos.every(function (t) { return textos[i].indexOf(t) !== -1; });
      item.hidden = !corresponde;
      if (corresponde) total++;
    });

    grupos.forEach(function (grupo) {
      grupo.hidden = !grupo.querySelector('.ajuda-item:not([hidden])');
    });

    limpar.hidden = campo.value === '';
    vazio.hidden = !(termos.length && total === 0);
    verResultados.hidden = !termos.length;
    contagem.textContent = !termos.length ? '' :
      total === 0 ? 'Nenhum resultado encontrado.' :
      total + (total === 1 ? ' pergunta encontrada.' : ' perguntas encontradas.');
  }

  function limparBusca(devolverFoco) {
    campo.value = '';
    filtrar();
    if (devolverFoco) campo.focus();
  }

  campo.addEventListener('input', filtrar);
  campo.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && campo.value) { e.preventDefault(); limparBusca(false); }
  });
  limpar.addEventListener('click', function () { limparBusca(true); });

  document.querySelectorAll('[data-busca]').forEach(function (b) {
    b.addEventListener('click', function () {
      campo.value = b.getAttribute('data-busca');
      filtrar();
      campo.focus();
    });
  });

  document.querySelectorAll('[data-ir-busca]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (menu) alternarMenu(false);
      campo.scrollIntoView({
        behavior: mediaMovimentoReduzido.matches ? 'auto' : 'smooth',
        block: 'center'
      });
      campo.focus();
    });
  });

  document.addEventListener('click', function (e) {
    if (campo.value && e.target.closest('.ajuda-categorias a, #ajuda-ver-categorias')) limparBusca(false);
  });

  filtrar();
})();
