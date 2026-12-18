(() => {
  'use strict';
  const snapshots = {
    '/produtos/chopeira/':'chopeira','/produtos/cooler/':'cooler',
    '/produtos/copos/':'copos','/produtos/garrafas/':'garrafas',
    '/produtos/mundocarabinho/':'mundocarabinho',
    '/campanhas/black26/':'black26','/campanhas/boasfestas26/':'boasfestas26',
    '/campanhas/boasfestas26/colecoes26/':'colecoes26',
    '/campanhas/boasfestas26/duonatal/':'duonatal',
    '/campanhas/boasfestas26/tulipaconfraria26/':'tulipaconfraria26',
    '/campanhas/cirio/':'cirio','/chegou/ontap/':'ontap',
    '/reserva/acaibowl/':'acaibowl','/manadaone/':'manadaone'
  };
  const aliases = {
    '/chopeira/':'/produtos/chopeira/','/cooler/':'/produtos/cooler/',
    '/copos/':'/produtos/copos/','/garrafas/':'/produtos/garrafas/',
    '/mundocarabinho/':'/produtos/mundocarabinho/',
    '/black26/':'/campanhas/black26/','/boasfestas26/':'/campanhas/boasfestas26/',
    '/colecoes26/':'/campanhas/boasfestas26/colecoes26/',
    '/duonatal/':'/campanhas/boasfestas26/duonatal/',
    '/tulipaconfraria26/':'/campanhas/boasfestas26/tulipaconfraria26/',
    '/cirio/':'/campanhas/cirio/','/ontap/':'/chegou/ontap/',
    '/acaibowl/':'/reserva/acaibowl/','/blog/artigo/':'/blog/artigo.html',
    '/live/encerrada/':'/live/encerrada.html',
    '/manadaone/encerrada/':'/manadaone/encerrada.html'
  };
  function pagePath(page) {
    if (typeof page !== 'string' || !/^\/(?!\/)/.test(page) || /[?#\\\\]/.test(page) || page.split('/').some(part=>part==='.'||part==='..') || /%(?:2e|2f|5c)/i.test(page)) return null;
    const path = page.replace(/\/index\.html$/, '/');
    const normalized = path.endsWith('/') || /\.html$/.test(path) ? path : path + '/';
    const resolved = aliases[normalized] || normalized;
    if (/(?:^|\/)(?:admin|painel|api)(?:\/|$)/i.test(resolved)) return null;
    return resolved;
  }
  function describe(page) {
    const path = pagePath(page);
    return {path, image:path && snapshots[path] ? '/painel/previews/' + snapshots[path] + '.webp?v=20261201' : null};
  }
  function create(page, title) {
    const preview = document.createElement('span');
    preview.className = 'page-ranking-preview';
    preview.setAttribute('aria-hidden','true');
    const info = describe(page);
    function frame() {
      if (!info.path) { preview.textContent = 'Prévia indisponível'; return; }
      const iframe = document.createElement('iframe');
      iframe.className = 'page-ranking-frame';
      iframe.title = 'Miniatura de ' + title;
      iframe.setAttribute('sandbox','');
      iframe.setAttribute('inert','');
      iframe.tabIndex = -1;
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer';
      // Scripts stay disabled: previews never emit analytics, popups or mutations.
      iframe.src = info.path;
      preview.replaceChildren(iframe);
    }
    if (info.image) {
      const image = document.createElement('img');
      image.src = info.image;
      image.alt = 'Miniatura da página ' + title;
      image.width = 640; image.height = 450;
      image.loading = 'lazy'; image.decoding = 'async';
      image.addEventListener('error',frame,{once:true});
      preview.append(image);
    } else frame();
    return preview;
  }
  window.BufaloPagePreviews = Object.freeze({create,describe});
})();
