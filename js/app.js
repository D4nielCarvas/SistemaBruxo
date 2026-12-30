window.CitrusApp = window.CitrusApp || {};

(function () {
  'use strict';

  const MODULE_TITLES = {
    recommendations: 'Recomendação Rápida',
    reports: 'Relatórios Mensais',
    proposals: 'Propostas Comerciais',
    clients: 'Clientes & Histórico',
    profile: 'Meu Perfil'
  };

  let currentModule = 'recommendations';
  let currentTheme = 'light';

  function applyTheme(theme) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    if (currentTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    const desktopBtn = document.getElementById('btn-theme-desktop');
    const mobileBtn = document.getElementById('btn-theme-mobile');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (desktopBtn) {
      desktopBtn.textContent = currentTheme === 'dark' ? '☀️ Modo Claro' : '🌙 Modo Escuro';
    }
    if (mobileBtn) {
      mobileBtn.textContent = currentTheme === 'dark' ? '☀️' : '🌙';
    }
    if (themeMeta) {
      themeMeta.setAttribute('content', currentTheme === 'dark' ? '#143D19' : '#1B5E20');
    }
  }

  async function toggleTheme() {
    const next = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    await window.CitrusApp.Storage.saveTheme(next);
  }

  async function updateConsultantBadge() {
    const profile = await window.CitrusApp.Storage.getProfile();
    const nameEl = document.getElementById('sidebar-consultant-name');
    const cityEl = document.getElementById('sidebar-consultant-city');
    if (nameEl) nameEl.textContent = profile.fullName || 'Consultor';
    if (cityEl) cityEl.textContent = profile.originCity || '';
  }

  function updateConnectionStatus() {
    const bar = document.getElementById('connection-status-bar');
    const text = document.getElementById('connection-status-text');
    if (!bar || !text) return;

    if (navigator.onLine) {
      bar.className = 'connection-bar connection-online no-print';
      text.textContent = 'Online';
    } else {
      bar.className = 'connection-bar connection-offline no-print';
      text.textContent = 'Modo Offline — dados salvos localmente';
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;
    navigator.serviceWorker.register('./sw.js').catch(function () {
      // Silencioso caso o navegador bloqueie SW em contexto local restrito
    });
  }

  async function navigateTo(moduleName) {
    if (!MODULE_TITLES[moduleName]) return;
    currentModule = moduleName;

    document.querySelectorAll('[data-module]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-module') === moduleName);
    });

    const mobileTitle = document.getElementById('mobile-module-title');
    if (mobileTitle) mobileTitle.textContent = MODULE_TITLES[moduleName];

    const container = document.getElementById('app-content');
    if (!container) return;

    const Modules = window.CitrusApp.Modules;
    if (moduleName === 'recommendations') await Modules.Recommendations.render(container);
    else if (moduleName === 'reports') await Modules.Reports.render(container);
    else if (moduleName === 'proposals') await Modules.Proposals.render(container);
    else if (moduleName === 'clients') await Modules.Clients.render(container);
    else if (moduleName === 'profile') await Modules.Profile.render(container);

    window.scrollTo(0, 0);
  }

  async function init() {
    updateConnectionStatus();
    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);
    registerServiceWorker();

    await window.CitrusApp.Storage.initIfNeeded();
    const savedTheme = await window.CitrusApp.Storage.getTheme();
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

    const desktopThemeBtn = document.getElementById('btn-theme-desktop');
    const mobileThemeBtn = document.getElementById('btn-theme-mobile');
    if (desktopThemeBtn) desktopThemeBtn.addEventListener('click', toggleTheme);
    if (mobileThemeBtn) mobileThemeBtn.addEventListener('click', toggleTheme);

    await updateConsultantBadge();

    document.querySelectorAll('[data-module]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigateTo(btn.getAttribute('data-module'));
      });
    });

    const mobileProfileBtn = document.getElementById('btn-mobile-profile');
    if (mobileProfileBtn) {
      mobileProfileBtn.addEventListener('click', function () {
        navigateTo('profile');
      });
    }

    await navigateTo(currentModule);
  }

  window.CitrusApp.updateConsultantBadge = updateConsultantBadge;
  window.CitrusApp.navigateTo = navigateTo;

  document.addEventListener('DOMContentLoaded', init);
})();
