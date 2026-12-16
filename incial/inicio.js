/* SISVET — Página Inicial ("inicial")
   Comportamentos: menu móvel, tema claro/escuro, header translúcido ao rolar,
   navegação suave, carrossel hero contínuo com crossfade sobreposto,
   indicador Elastic/Worm sincronizado em loop infinito e controle de pausa. */
(function () {
  'use strict';

  /* ---------- Constantes nomeadas do carrossel e animações ---------- */
  var AUTOPLAY_INTERVAL_MS = 10000;
  var CROSSFADE_MS = 1100;
  var CROSSFADE_REDUCED_MS = 250;
  var WORM_HEAD_MS = 450;
  var WORM_TAIL_DELAY_MS = 150;
  var WORM_EASING = 'cubic-bezier(0.65, 0, 0.35, 1)';

  var mediaMovimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  var topo = document.querySelector('.topo');
  var cleanupCallbacks = [];

  function registrarLimpeza(fn) {
    cleanupCallbacks.push(fn);
  }

  function executarLimpezaGeral() {
    while (cleanupCallbacks.length) {
      var fn = cleanupCallbacks.pop();
      try {
        fn();
      } catch (e) {}
    }
  }

  window.addEventListener('pagehide', executarLimpezaGeral);
  window.addEventListener('beforeunload', executarLimpezaGeral);

  /* ---------- 0. Altura dinâmica do header e estado ao rolar ---------- */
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
    registrarLimpeza(function () {
      window.removeEventListener('scroll', atualizarEstadoScrollHeader);
      window.removeEventListener('resize', atualizarAlturaHeader);
    });
    if ('ResizeObserver' in window) {
      var headerObserver = new ResizeObserver(atualizarAlturaHeader);
      headerObserver.observe(topo);
      registrarLimpeza(function () {
        headerObserver.disconnect();
      });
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

  /* ---------- 2. Modo claro (padrão na 1ª visita) e modo escuro ---------- */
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

  /* ---------- 3. Navegação suave a partir do header e links internos ---------- */
  function configurarNavegacaoSuave() {
    var suportaCrossDocVT =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('view-transition-name', 'none') &&
      'onpagereveal' in window;

    if (!suportaCrossDocVT && !mediaMovimentoReduzido.matches) {
      document.body.classList.add('transicao-entrada');
    }

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }

      var link = e.target.closest('a[href]');
      if (!link) return;
      if (link.target && link.target !== '_self') return;

      var href = link.getAttribute('href');
      if (!href || href.indexOf('mailto:') === 0 || href.indexOf('tel:') === 0) return;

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
  }

  configurarNavegacaoSuave();

  /* ---------- 4. Carrossel Hero: Crossfade Sobreposto + Indicador Elastic/Worm ---------- */
  var carrossel = document.getElementById('hero-carrossel');
  var trilhaTextos = document.getElementById('carrossel-trilha');
  var bgSlides = Array.prototype.slice.call(document.querySelectorAll('.carrossel-bg-slide'));
  var textSlides = Array.prototype.slice.call(document.querySelectorAll('.carrossel-slide'));
  var btnAnt = document.getElementById('carrossel-ant');
  var btnProx = document.getElementById('carrossel-prox');
  var btnPausa = document.getElementById('carrossel-pausa');

  var wormIndicador = document.getElementById('worm-indicador');
  var wormClip = document.getElementById('worm-trilha-clip');
  var wormSlots = Array.prototype.slice.call(document.querySelectorAll('.worm-slot'));
  var wormPilula = document.getElementById('worm-pilula');
  var wormClone = document.getElementById('worm-pilula-clone');
  var wormProgresso = document.getElementById('worm-progresso');

  if (carrossel && bgSlides.length > 0 && textSlides.length === bgSlides.length) {
    var totalSlides = bgSlides.length;
    var indiceAtual = 0;
    var emTransicao = false;
    var pausadoUsuario = false;
    var cicloId = 0;
    var animacaoPreenchimento = null;
    var rafPreenchimento = null;
    var animacoesAtivas = [];
    var geometriaSlots = [];
    var larguraTrilha = 0;

    /* Pré-carrega e decodifica todas as imagens de fundo para zero flash */
    (function preCarregarTodasImagens() {
      bgSlides.forEach(function (bgSlide, idx) {
        if (idx === 0) return;
        var img = bgSlide.querySelector('img.carrossel-img');
        if (!img || !img.src) return;
        var pre = new Image();
        pre.src = img.src;
        if (typeof pre.decode === 'function') {
          pre.decode().catch(function () {});
        }
      });
    })();

    function cancelarAnimacoesTransicao() {
      while (animacoesAtivas.length) {
        var anim = animacoesAtivas.pop();
        try {
          anim.cancel();
        } catch (e) {}
      }
    }

    function pararPreenchimento() {
      if (animacaoPreenchimento) {
        try {
          animacaoPreenchimento.cancel();
        } catch (e) {}
        animacaoPreenchimento = null;
      }
      if (rafPreenchimento !== null) {
        cancelAnimationFrame(rafPreenchimento);
        rafPreenchimento = null;
      }
    }

    function atualizarEstadoPausa(pausar) {
      pausadoUsuario = Boolean(pausar);

      if (btnPausa) {
        btnPausa.setAttribute('aria-pressed', String(pausadoUsuario));
        btnPausa.setAttribute(
          'aria-label',
          pausadoUsuario
            ? 'Retomar rotação automática do carrossel'
            : 'Pausar rotação automática do carrossel'
        );
        btnPausa.setAttribute('title', pausadoUsuario ? 'Retomar carrossel' : 'Pausar carrossel');
        var icone = btnPausa.querySelector('i');
        if (icone) {
          icone.className = pausadoUsuario ? 'fa-solid fa-play' : 'fa-solid fa-pause';
        }
      }

      if (wormIndicador) {
        wormIndicador.classList.toggle('pausado', pausadoUsuario);
      }

      if (trilhaTextos) {
        trilhaTextos.setAttribute('aria-live', pausadoUsuario ? 'polite' : 'off');
      }

      if (animacaoPreenchimento) {
        if (pausadoUsuario || document.hidden) {
          animacaoPreenchimento.pause();
        } else if (!emTransicao) {
          animacaoPreenchimento.play();
        }
      }
    }

    /* Mede posições exatas dos slots na trilha */
    function medirGeometriaWorm() {
      if (!wormClip || !wormSlots.length) return;
      var clipRect = wormClip.getBoundingClientRect();
      larguraTrilha = clipRect.width;
      geometriaSlots = wormSlots.map(function (slot) {
        var traco = slot.querySelector('.worm-slot-traco') || slot;
        var r = traco.getBoundingClientRect();
        return {
          left: r.left - clipRect.left,
          right: r.right - clipRect.left,
          width: r.width
        };
      });

      if (!emTransicao && geometriaSlots[indiceAtual] && wormPilula) {
        posicionarPilulaNoSlot(wormPilula, indiceAtual);
      }
    }

    function posicionarPilulaNoSlot(el, idx) {
      var g = geometriaSlots[idx];
      if (!el || !g) return;
      el.style.left = g.left + 'px';
      el.style.width = g.width + 'px';
    }

    function atualizarEstadoAriaSlots(novoIdx) {
      wormSlots.forEach(function (slot, idx) {
        var ativo = idx === novoIdx;
        slot.classList.toggle('ativo', ativo);
        slot.setAttribute('aria-current', String(ativo));
      });
    }

    /* Anima apenas a opacidade do slide que entra POR CIMA do que sai */
    function executarCrossfade(deIdx, paraIdx, cicloEsperado) {
      var duracao = mediaMovimentoReduzido.matches ? CROSSFADE_REDUCED_MS : CROSSFADE_MS;
      var bgSai = bgSlides[deIdx];
      var bgEntra = bgSlides[paraIdx];
      var txtSai = textSlides[deIdx];
      var txtEntra = textSlides[paraIdx];

      bgSlides.forEach(function (el, idx) {
        el.classList.remove('ativo', 'saindo');
        if (idx !== deIdx && idx !== paraIdx) {
          el.style.opacity = '';
          el.style.visibility = '';
        }
      });

      textSlides.forEach(function (el, idx) {
        el.classList.remove('ativo', 'saindo');
        el.setAttribute('aria-hidden', String(idx !== paraIdx));
        if (idx !== deIdx && idx !== paraIdx) {
          el.style.opacity = '';
          el.style.visibility = '';
        }
      });

      bgSai.classList.add('saindo');
      bgEntra.classList.add('ativo');
      txtSai.classList.add('saindo');
      txtEntra.classList.add('ativo');

      if (typeof bgEntra.animate !== 'function') {
        bgSai.classList.remove('saindo');
        txtSai.classList.remove('saindo');
        return Promise.resolve();
      }

      var animBg = bgEntra.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: duracao, easing: 'ease-in-out', fill: 'forwards' }
      );
      var animTxt = txtEntra.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: Math.min(duracao, 650), easing: 'ease-in-out', fill: 'forwards' }
      );
      var animTxtSai = txtSai.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: Math.min(duracao * 0.55, 380), easing: 'ease-in-out', fill: 'forwards' }
      );

      animacoesAtivas.push(animBg, animTxt, animTxtSai);

      return Promise.all([
        animBg.finished.catch(function () {}),
        animTxt.finished.catch(function () {}),
        animTxtSai.finished.catch(function () {})
      ]).then(function () {
        if (cicloId !== cicloEsperado) return;
        bgSai.classList.remove('saindo');
        txtSai.classList.remove('saindo');
        try {
          animBg.cancel();
          animTxt.cancel();
          animTxtSai.cancel();
        } catch (e) {}
      });
    }

    /* Anima borda frontal (head) e traseira (tail) de forma independente */
    function animarSegmentoElastico(el, inicio, fim, invertido) {
      var headAnim = el.animate(
        [
          { left: inicio.left + 'px', width: inicio.width + 'px' },
          {
            left: (invertido ? fim.left : inicio.left) + 'px',
            width: (invertido ? (inicio.right - fim.left) : (fim.right - inicio.left)) + 'px'
          }
        ],
        {
          duration: WORM_HEAD_MS,
          easing: WORM_EASING,
          fill: 'forwards'
        }
      );

      var tailAnim = el.animate(
        [
          {
            left: (invertido ? fim.left : inicio.left) + 'px',
            width: (invertido ? (inicio.right - fim.left) : (fim.right - inicio.left)) + 'px'
          },
          { left: fim.left + 'px', width: fim.width + 'px' }
        ],
        {
          duration: WORM_HEAD_MS,
          delay: WORM_TAIL_DELAY_MS,
          easing: WORM_EASING,
          fill: 'forwards'
        }
      );

      animacoesAtivas.push(headAnim, tailAnim);

      return Promise.all([
        headAnim.finished.catch(function () {}),
        tailAnim.finished.catch(function () {})
      ]).then(function () {
        try {
          headAnim.cancel();
          tailAnim.cancel();
        } catch (e) {}
      });
    }

    /* Transição Elastic/Worm incluindo wrap-around contínuo (4->1 e 1->4) */
    function executarTransicaoWorm(deIdx, paraIdx, direcao, cicloEsperado) {
      atualizarEstadoAriaSlots(paraIdx);
      medirGeometriaWorm();

      if (
        !wormPilula ||
        !geometriaSlots[deIdx] ||
        !geometriaSlots[paraIdx] ||
        mediaMovimentoReduzido.matches ||
        typeof wormPilula.animate !== 'function'
      ) {
        posicionarPilulaNoSlot(wormPilula, paraIdx);
        if (wormProgresso) wormProgresso.style.transform = 'scaleX(0)';
        return Promise.resolve();
      }

      /* Mantém pílula totalmente preenchida durante o deslocamento elástico */
      if (wormProgresso) {
        wormProgresso.style.transform = 'scaleX(1)';
      }

      var gOrigem = geometriaSlots[deIdx];
      var gDestino = geometriaSlots[paraIdx];
      var ehWrapDireita = direcao === 'next' && deIdx === totalSlides - 1 && paraIdx === 0;
      var ehWrapEsquerda = direcao === 'prev' && deIdx === 0 && paraIdx === totalSlides - 1;

      /* Wrap-around infinito do 4º para o 1º (ou 1º para 4º) */
      if ((ehWrapDireita || ehWrapEsquerda) && wormClone) {
        var folga = 6;
        wormClone.hidden = false;

        var saidaFim = ehWrapDireita
          ? { left: larguraTrilha + folga, right: larguraTrilha + folga + gOrigem.width, width: gOrigem.width }
          : { left: -gOrigem.width - folga, right: -folga, width: gOrigem.width };

        var entradaInicio = ehWrapDireita
          ? { left: -gDestino.width - folga, right: -folga, width: gDestino.width }
          : { left: larguraTrilha + folga, right: larguraTrilha + folga + gDestino.width, width: gDestino.width };

        posicionarPilulaNoSlot(wormPilula, deIdx);
        wormClone.style.left = entradaInicio.left + 'px';
        wormClone.style.width = entradaInicio.width + 'px';

        return Promise.all([
          animarSegmentoElastico(wormPilula, gOrigem, saidaFim, ehWrapEsquerda),
          animarSegmentoElastico(wormClone, entradaInicio, gDestino, ehWrapEsquerda)
        ]).then(function () {
          if (cicloId !== cicloEsperado) return;
          posicionarPilulaNoSlot(wormPilula, paraIdx);
          wormClone.hidden = true;
          if (wormProgresso) wormProgresso.style.transform = 'scaleX(0)';
        });
      }

      /* Deslocamento contínuo entre slots adjacentes ou selecionados */
      var invertido = paraIdx < deIdx;
      return animarSegmentoElastico(wormPilula, gOrigem, gDestino, invertido).then(function () {
        if (cicloId !== cicloEsperado) return;
        posicionarPilulaNoSlot(wormPilula, paraIdx);
        if (wormProgresso) wormProgresso.style.transform = 'scaleX(0)';
      });
    }

    /* Relógio mestre: o preenchimento de 10s dispara a próxima troca ao finalizar */
    function iniciarPreenchimento(cicloEsperado) {
      pararPreenchimento();
      if (!wormProgresso) return;

      wormProgresso.style.transform = 'scaleX(0)';

      if (typeof wormProgresso.animate === 'function') {
        animacaoPreenchimento = wormProgresso.animate(
          [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
          {
            duration: AUTOPLAY_INTERVAL_MS,
            easing: 'linear',
            fill: 'forwards'
          }
        );

        if (document.hidden || pausadoUsuario) {
          animacaoPreenchimento.pause();
        }

        animacaoPreenchimento.finished
          .then(function () {
            if (cicloId !== cicloEsperado || pausadoUsuario) return;
            var proximoIdx = (indiceAtual + 1) % totalSlides;
            trocarParaSlide(proximoIdx, 'next');
          })
          .catch(function () {
            /* Cancelado intencionalmente em interação manual ou cleanup */
          });
      } else {
        /* Fallback rAF com suporte a pausa por visibilitychange e botão de pausa */
        var acumulado = 0;
        var ultimoTick = performance.now();

        function passoRaf(agora) {
          if (cicloId !== cicloEsperado) return;
          if (!document.hidden && !pausadoUsuario) {
            acumulado += agora - ultimoTick;
          }
          ultimoTick = agora;
          var progresso = Math.min(acumulado / AUTOPLAY_INTERVAL_MS, 1);
          wormProgresso.style.transform = 'scaleX(' + progresso + ')';

          if (progresso >= 1 && !pausadoUsuario) {
            var proximoIdx = (indiceAtual + 1) % totalSlides;
            trocarParaSlide(proximoIdx, 'next');
          } else {
            rafPreenchimento = requestAnimationFrame(passoRaf);
          }
        }

        rafPreenchimento = requestAnimationFrame(passoRaf);
      }
    }

    /* Orquestra Crossfade + Worm simultaneamente e inicia o próximo ciclo de 10s */
    function trocarParaSlide(novoIndice, direcao) {
      var alvoIdx = (novoIndice + totalSlides) % totalSlides;
      if (alvoIdx === indiceAtual || emTransicao) return;

      emTransicao = true;
      cicloId += 1;
      var cicloAtual = cicloId;
      var anteriorIdx = indiceAtual;
      indiceAtual = alvoIdx;

      pararPreenchimento();
      cancelarAnimacoesTransicao();
      if (wormClone) wormClone.hidden = true;

      var promessaCrossfade = executarCrossfade(anteriorIdx, alvoIdx, cicloAtual);
      var promessaWorm = executarTransicaoWorm(anteriorIdx, alvoIdx, direcao, cicloAtual);

      promessaWorm.then(function () {
        if (cicloId !== cicloAtual) return;
        emTransicao = false;
        iniciarPreenchimento(cicloAtual);
      });

      promessaCrossfade.catch(function () {});
    }

    /* Botão Pausar / Retomar */
    if (btnPausa) {
      btnPausa.addEventListener('click', function () {
        atualizarEstadoPausa(!pausadoUsuario);
      });
    }

    /* Controles manuais (ignoram cliques durante transição em andamento) */
    if (btnAnt) {
      btnAnt.addEventListener('click', function () {
        if (emTransicao) return;
        trocarParaSlide(indiceAtual - 1, 'prev');
      });
    }

    if (btnProx) {
      btnProx.addEventListener('click', function () {
        if (emTransicao) return;
        trocarParaSlide(indiceAtual + 1, 'next');
      });
    }

    wormSlots.forEach(function (slot) {
      slot.addEventListener('click', function () {
        if (emTransicao) return;
        var alvo = parseInt(slot.getAttribute('data-ir-slide'), 10);
        if (isNaN(alvo) || alvo === indiceAtual) return;
        var dir = (indiceAtual === totalSlides - 1 && alvo === 0)
          ? 'next'
          : (indiceAtual === 0 && alvo === totalSlides - 1)
            ? 'prev'
            : (alvo > indiceAtual ? 'next' : 'prev');
        trocarParaSlide(alvo, dir);
      });
    });

    /* Teclado no carrossel */
    carrossel.addEventListener('keydown', function (e) {
      if (emTransicao) return;
      if (e.key === 'ArrowLeft') {
        trocarParaSlide(indiceAtual - 1, 'prev');
      } else if (e.key === 'ArrowRight') {
        trocarParaSlide(indiceAtual + 1, 'next');
      }
    });

    /* Deslize (swipe) em telas sensíveis ao toque */
    var toqueInicioX = 0;
    var toqueInicioY = 0;

    carrossel.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) {
        toqueInicioX = e.touches[0].clientX;
        toqueInicioY = e.touches[0].clientY;
      }
    }, { passive: true });

    carrossel.addEventListener('touchend', function (e) {
      if (emTransicao || e.changedTouches.length !== 1) return;
      var deltaX = e.changedTouches[0].clientX - toqueInicioX;
      var deltaY = e.changedTouches[0].clientY - toqueInicioY;

      if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX < 0) trocarParaSlide(indiceAtual + 1, 'next');
        else trocarParaSlide(indiceAtual - 1, 'prev');
      }
    }, { passive: true });

    /* Pausa e retoma o preenchimento ao ocultar/reexibir a aba */
    var aoMudarVisibilidade = function () {
      if (!animacaoPreenchimento) return;
      if (document.hidden) {
        animacaoPreenchimento.pause();
      } else if (!emTransicao && !pausadoUsuario) {
        animacaoPreenchimento.play();
      }
    };
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    registrarLimpeza(function () {
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);
    });

    /* Recalcula geometria dos traços sem layout shift */
    if ('ResizeObserver' in window && wormClip) {
      var wormObserver = new ResizeObserver(medirGeometriaWorm);
      wormObserver.observe(wormClip);
      registrarLimpeza(function () {
        wormObserver.disconnect();
      });
    }
    window.addEventListener('resize', medirGeometriaWorm, { passive: true });
    registrarLimpeza(function () {
      window.removeEventListener('resize', medirGeometriaWorm);
      cicloId += 1;
      pararPreenchimento();
      cancelarAnimacoesTransicao();
    });

    /* Inicialização sem flash */
    atualizarEstadoAriaSlots(0);
    medirGeometriaWorm();
    iniciarPreenchimento(cicloId);
  }

  /* ---------- 5. Busca rápida na página ---------- */
  var btnBusca = document.getElementById('btn-busca');
  var barraBusca = document.getElementById('barra-busca');
  var campoBusca = document.getElementById('campo-busca-inicio');
  var btnFecharBusca = document.getElementById('btn-fechar-busca');
  var statusBusca = document.getElementById('busca-status');
  var alvosBusca = Array.prototype.slice.call(document.querySelectorAll('[data-busca-texto]'));

  function limparDestaquesBusca() {
    alvosBusca.forEach(function (el) {
      el.classList.remove('busca-destaque');
    });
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
      limparDestaquesBusca();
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
      limparDestaquesBusca();
      if (!termo) return;

      var encontrados = alvosBusca.filter(function (el) {
        var texto = (el.getAttribute('data-busca-texto') + ' ' + el.textContent).toLowerCase();
        return texto.indexOf(termo) !== -1;
      });

      encontrados.forEach(function (el) {
        el.classList.add('busca-destaque');
      });

      if (statusBusca) {
        statusBusca.textContent = encontrados.length
          ? encontrados.length + (encontrados.length === 1 ? ' seção encontrada' : ' seções encontradas')
          : 'Nenhum trecho encontrado';
      }

      if (encontrados.length > 0) {
        encontrados[0].scrollIntoView({
          behavior: mediaMovimentoReduzido.matches ? 'auto' : 'smooth',
          block: 'center'
        });
      }
    });

    campoBusca.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        alternarBusca(false);
        if (btnBusca) btnBusca.focus();
      }
    });
  }

  /* ---------- 6. Elementos surgindo ao rolar ---------- */
  var itensRevelar = Array.prototype.slice.call(document.querySelectorAll('.revelar'));
  if ('IntersectionObserver' in window && !mediaMovimentoReduzido.matches) {
    var observador = new IntersectionObserver(function (entradas, obs) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add('visivel');
          obs.unobserve(entrada.target);
        }
      });
    }, { threshold: 0.12 });

    itensRevelar.forEach(function (item) {
      observador.observe(item);
    });
  } else {
    itensRevelar.forEach(function (item) {
      item.classList.add('visivel');
    });
  }

  /* ---------- 7. Rodapé: bloqueia apenas links provisórios (#) ---------- */
  var rodape = document.querySelector('.rodape');
  if (rodape) {
    rodape.addEventListener('click', function (e) {
      var link = e.target.closest('a[href]');
      if (link && link.getAttribute('href') === '#') {
        e.preventDefault();
      }
    });
  }
})();
