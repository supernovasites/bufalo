(() => {
  const root = document.querySelector('.manada-challenge');
  if (!root) return;
  const places = {
    boasfestas: 'Réveillon na orla de Belém',
    tote: 'Amanhecer em um barco amazônico',
    nag: 'Marina em uma enseada tropical',
    outdoor: 'Acampamento na floresta',
    mestre: 'Réveillon na Baía de Guanabara',
    mochila: 'Cachoeira na mata tropical'
  };
  for (const panel of root.querySelectorAll('.challenge-panel')) {
    const id = panel.id.replace(/^puzzle-/, '');
    const discount = Number(document.documentElement.getAttribute('data-challenge-' + id + '-discount'));
    const controls = panel.querySelector('.challenge-controls');
    const tab = document.getElementById('tab-' + id);
    if (!controls || !tab) continue;
    const note = document.createElement('p');
    note.className = 'challenge-discount-note';
    if (Number.isInteger(discount) && discount >= 1 && discount <= 100) {
      note.append(document.createTextNode(tab.textContent.trim() + ': '));
      const value = document.createElement('strong');
      value.textContent = discount + '% de desconto';
      note.append(value, document.createTextNode(' ao concluir.'));
    }
    const reward = panel.querySelector('.challenge-reward');
    const board = panel.querySelector('.puzzle-board');
    board?.setAttribute('aria-label', 'Quebra-cabeça do ' + tab.textContent.trim());
    if (places[id] && reward) {
      const scene = document.createElement('p');
      scene.className = 'challenge-scenery';
      scene.append(document.createTextNode('Cenário inspirado em '));
      const name = document.createElement('strong');
      name.textContent = places[id];
      scene.append(name, document.createTextNode('.'));
      reward.prepend(scene);
    }
    if (note.childNodes.length) controls.before(note);
  }
})();
