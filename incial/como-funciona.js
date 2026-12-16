/* SISVET — Página "Como funciona"
   Comportamentos: menu móvel, tema claro/escuro sincronizado,
   header translúcido ao rolar, navegação suave e busca rápida na página. */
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
  var botaoMenu = document.querySelector('.menu-toggle');
  var menu = document.getElementById('menu-principal');

  function alternarMenu(abrir) {
    if (!botaoMenu || !menu) return;
    menu.classList.toggle('aberto', abrir);
    if (topo) topo.classList.toggle('menu-aberto', abrir);
    botaoMenu.setAttribute('aria-expanded', String(abrir));
    botaoMenu.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    var icone = botaoMenu.querySelector('i');
    if (icone) {
      icone.className = abrir ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
    }
  }

  if (botaoMenu && menu) {
    botaoMenu.addEventListener('click', function () {
      alternarMenu(!menu.classList.contains('aberto'));
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) alternarMenu(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('aberto')) {
        alternarMenu(false);
        botaoMenu.focus();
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

  /* ---------- 4. Busca rápida na página ---------- */
  var btnBusca = document.getElementById('btn-busca');
  var barraBusca = document.getElementById('barra-busca');
  var campoBusca = document.getElementById('campo-busca-cf');
  var btnFecharBusca = document.getElementById('btn-fechar-busca');
  var statusBusca = document.getElementById('busca-status');
  var blocosBusca = Array.prototype.slice.call(
    document.querySelectorAll('.como-funciona-card, .como-funciona-etapa, .como-funciona-beneficio, .como-funciona-faq details')
  );

  function limparBusca() {
    blocosBusca.forEach(function (el) { el.classList.remove('busca-destaque'); });
    if (statusBusca) statusBusca.textContent = '';
  }

  function alternarBusca(abrir) {
    if (!barraBusca || !btnBusca) return;
    barraBusca.hidden = !abrir;
    btnBusca.setAttribute('aria-expanded', String(abrir));
    if (abrir && campoBusca) {
      campoBusca.focus();
    } else {
      if (campoBusca) campoBusca.value = '';
      limparBusca();
    }
  }

  if (btnBusca && barraBusca) {
    btnBusca.addEventListener('click', function () {
      alternarBusca(barraBusca.hidden);
    });
  }

  if (btnFecharBusca) {
    btnFecharBusca.addEventListener('click', function () {
      alternarBusca(false);
      if (btnBusca) btnBusca.focus();
    });
  }

  if (campoBusca) {
    campoBusca.addEventListener('input', function () {
      var termo = campoBusca.value.trim().toLowerCase();
      limparBusca();
      if (!termo) return;

      var encontrados = blocosBusca.filter(function (el) {
        return el.textContent.toLowerCase().indexOf(termo) !== -1;
      });

      encontrados.forEach(function (el) {
        el.classList.add('busca-destaque');
        if (el.tagName === 'DETAILS') el.open = true;
      });

      if (statusBusca) {
        statusBusca.textContent = encontrados.length
          ? encontrados.length + (encontrados.length === 1 ? ' item encontrado' : ' itens encontrados')
          : 'Nenhum resultado encontrado';
      }

      if (encontrados.length > 0) {
        encontrados[0].scrollIntoView({
          behavior: mediaMovimentoReduzido.matches ? 'auto' : 'smooth',
          block: 'center'
        });
      }
    });
  }
})();
