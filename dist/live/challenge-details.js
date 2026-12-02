(() => {
  const root = document.querySelector('.manada-challenge');
  if (!root) return;
  const places = {
    tote: 'Alter do Chão · Pará',
    nag: 'Lençóis Maranhenses · Maranhão',
    outdoor: 'Cânion Itaimbezinho · Aparados da Serra',
    mestre: 'Vila Germânica · Blumenau, Santa Catarina',
    mochila: 'Cataratas do Iguaçu · Paraná'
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
