(() => {
  'use strict';
  const dashboard = document.getElementById('dashboard');
  const tabs = [...dashboard.querySelectorAll('[role="tab"]')];
  const panels = [...dashboard.querySelectorAll('[role="tabpanel"]')];
  function select(key, focus = false) {
    const selected = tabs.find(tab => tab.id === 'tab-' + key);
    if (!selected) return;
    tabs.forEach(tab => {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => {
      panel.hidden = panel.id !== selected.getAttribute('aria-controls');
      const frame = panel.querySelector('iframe');
      if (!panel.hidden && frame && !frame.hasAttribute('src')) frame.src = frame.dataset.src;
    });
    if (focus) selected.focus();
  }
  function clear() {
    dashboard.querySelectorAll('iframe').forEach(frame => frame.removeAttribute('src'));
    select('inicio');
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab.id.slice(4)));
    tab.addEventListener('keydown', event => {
      const keys = {ArrowRight:(index + 1) % tabs.length, ArrowLeft:(index + tabs.length - 1) % tabs.length, Home:0, End:tabs.length - 1};
      if (!(event.key in keys)) return;
      event.preventDefault();
      select(tabs[keys[event.key]].id.slice(4), true);
    });
  });
  dashboard.querySelectorAll('[data-panel-tab]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault(); select(link.dataset.panelTab, true);
  }));
  dashboard.querySelectorAll('iframe').forEach(frame => frame.addEventListener('load', async () => {
    // Return links and expired sessions must never nest the dashboard inside itself.
    let path;
    try { path = frame.contentWindow?.location.pathname.replace(/\/$/, ''); } catch { return; }
    if (!['/painel', '/painel/index.html'].includes(path)) return;
    frame.removeAttribute('src'); select('inicio');
    try {
      const response = await fetch('/painel/api/session', {cache:'no-store'});
      if(!response.ok)throw new Error('Não foi possível verificar sua sessão.');
      const session = await response.json();
      if (!session.authenticated) { showLogin(); message('Sua sessão expirou. Entre novamente.', true); }
    } catch { message('Não foi possível verificar sua sessão. Tente novamente.', true); }
  }));
  window.panelTabs = {reset:() => select('inicio'), clear};
  select('inicio');
})();
