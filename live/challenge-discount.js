(() => {
  const root = document.querySelector('.manada-challenge');
  if (!root) return;
  for (const panel of root.querySelectorAll('.challenge-panel')) {
    const id = panel.id.replace(/^puzzle-/, '');
    const discount = Number(document.documentElement.getAttribute('data-challenge-' + id + '-discount'));
    const controls = panel.querySelector('.challenge-controls');
    const tab = document.getElementById('tab-' + id);
    if (!controls || !tab || !Number.isInteger(discount) || discount < 1 || discount > 100) continue;
    const note = document.createElement('p');
    note.className = 'challenge-discount-note';
    note.append(document.createTextNode(tab.textContent.trim() + ': '));
    const value = document.createElement('strong');
    value.textContent = discount + '% de desconto';
    note.append(value, document.createTextNode(' ao concluir.'));
    controls.before(note);
  }
})();
