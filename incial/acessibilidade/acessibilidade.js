// =========================================================
// SISVET — Interações da Barra de Navegação (Tema e Menu)
// =========================================================

document.addEventListener('DOMContentLoaded', () => {
  const html = document.documentElement;
  const btnTema = document.getElementById('btn-tema');
  const menuToggle = document.querySelector('.menu-toggle');
  const menuPrincipal = document.getElementById('menu-principal');

  // 1. Alternância de tema claro/escuro (sincronizada com 'sisvet-tema')
  function atualizarBotaoTema(tema) {
    if (!btnTema) return;
    const escuro = tema === 'dark';
    btnTema.setAttribute('aria-pressed', String(escuro));
    btnTema.setAttribute('aria-label', escuro ? 'Ativar modo claro' : 'Ativar modo escuro');

    const icone = btnTema.querySelector('i');
    if (icone) {
      icone.className = escuro ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }
  }

  atualizarBotaoTema(html.getAttribute('data-theme') || 'light');

  if (btnTema) {
    btnTema.addEventListener('click', () => {
      const atual = html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const proximo = atual === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', proximo);

      try {
        localStorage.setItem('sisvet-tema', proximo);
      } catch (e) {
        // Ignora bloqueio de armazenamento
      }

      atualizarBotaoTema(proximo);
    });
  }

  // 2. Menu mobile responsivo
  function fecharMenu() {
    if (!menuToggle || !menuPrincipal) return;
    menuPrincipal.classList.remove('aberto');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menu');

    const icone = menuToggle.querySelector('i');
    if (icone) {
      icone.className = 'fa-solid fa-bars';
    }
  }

  if (menuToggle && menuPrincipal) {
    menuToggle.addEventListener('click', () => {
      const aberto = menuPrincipal.classList.toggle('aberto');
      menuToggle.setAttribute('aria-expanded', String(aberto));
      menuToggle.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');

      const icone = menuToggle.querySelector('i');
      if (icone) {
        icone.className = aberto ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuPrincipal.classList.contains('aberto')) {
        fecharMenu();
        menuToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        menuPrincipal.classList.contains('aberto') &&
        !menuPrincipal.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        fecharMenu();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && menuPrincipal.classList.contains('aberto')) {
        fecharMenu();
      }
    });
  }
});
