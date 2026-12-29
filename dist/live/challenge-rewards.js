(() => {
  const root = document.querySelector('.photo-gallery');
  if (!root) return;
  const challenges = [
    {id:'boasfestas',label:'1 · Boas Festas',name:'Copos e canecas Búfalo',price:null,photo:'desafio-1-20261229.webp',scene:'Réveillon na orla de Belém',url:'https://loja.bufalogrowler.com.br/copos-bg',collection:[
      {name:'Copo Ravi',src:'https://cdn.awsli.com.br/800x800/1237/1237589/produto/186946123/ravi-laranja-u5khx1zljw.png'},
      {name:'Copo Tulipa Confraria',src:'https://cdn.awsli.com.br/800x800/1237/1237589/produto/404548346/-editar-tulipa-6f78af0b-64io327t6y.png'},
      {name:'Copo Niliravi',src:'https://cdn.awsli.com.br/800x800/1237/1237589/produto/346610020/626e866faf82468789fff065cdc9f65b-iye753vb0j.jpeg'},
      {name:'Caneca Banni',src:'https://cdn.awsli.com.br/800x800/1237/1237589/produto/343244491/caneca-banni-preto-qa6h6aabj1.png'},
      {name:'Caneca Bhadawari',src:'https://cdn.awsli.com.br/800x800/1237/1237589/produto/153342503/5cfac809834948e8ae9cebbab0aff148-zk8yacgaqm.png'}
    ]},
    {id:'tote',label:'Desafio 2',price:1100.0,name:'Pandhar 20L Soft Cooler Petróleo',photo:'desafio-2-20261229.webp',scene:'Amanhecer em um barco amazônico',url:'https://loja.bufalogrowler.com.br/pandhar',productImage:'pandhar-20l-petroleo-product.png'},
    {id:'nag',label:'Desafio 3',unavailable:true,price:2950.0,name:'Nag PRO 6 Cooler 42L com Rodinhas',photo:'desafio-3-20261229.webp',scene:'Marina em uma enseada tropical',url:'https://loja.bufalogrowler.com.br/nagpro',productImage:'nagpro6-product.png'},
    {id:'outdoor',label:'Desafio 4',unavailable:true,photo:'desafio-4-20261229.webp',scene:'Acampamento na floresta',price:null,name:'Kit Cimo Trio de Força AX',url:'https://loja.bufalogrowler.com.br/cutelaria',productImage:'trio-cimo-product.png'},
    {id:'mestre',label:'Desafio 5',photo:'desafio-5-20261229.webp',scene:'Réveillon na Baía de Guanabara',price:1830.0,name:'Kit Mestre Búfalo Growler On TAP 7L',url:'https://loja.bufalogrowler.com.br/chopeiras',productImage:'mestre-product.png'},
    {id:'mochila',label:'Desafio 6',price:341,name:'Mochila Marajó Dry 25L · Verde',photo:'desafio-6-20261229.webp',scene:'Cachoeira na mata tropical',url:'https://loja.bufalogrowler.com.br/mochilas',productImage:'mochila-marajo-verde.webp'}
  ];
  root.classList.add('manada-challenge');
  root.innerHTML = '<div class="challenge-tabs" role="tablist" aria-label="Escolha seu desafio">'+challenges.map((c,i)=>'<button type="button" role="tab" id="tab-'+c.id+'" aria-controls="puzzle-'+c.id+'" aria-selected="'+(i===0)+'" tabindex="'+(i===0?0:-1)+'">'+c.label+'</button>').join('')+'</div>'+challenges.map((c,i)=>'<div role="tabpanel" id="puzzle-'+c.id+'" aria-labelledby="tab-'+c.id+'"'+(i?' hidden':'')+'></div>').join('');
  const tabs=[...root.querySelectorAll('[role="tab"]')];

  const tablist = root.querySelector('.challenge-tabs');
  tablist.hidden = false;
  tablist.style.flexWrap = 'wrap';
  tabs[1].classList.add('challenge-next');
  const select=index=>{

    tabs.forEach((button,i)=>{button.setAttribute('aria-selected',String(i===index));button.tabIndex=i===index?0:-1;root.querySelector('#puzzle-'+challenges[i].id).hidden=i!==index;});
    const activeBoard = root.querySelector('#puzzle-'+challenges[index].id+' .puzzle-board');
    activeBoard.after(tablist);
  };
  tabs.forEach((button,i)=>{button.addEventListener('click',()=>select(i));button.addEventListener('keydown',event=>{let next;if(event.key==='ArrowRight')next=(i+1)%tabs.length;else if(event.key==='ArrowLeft')next=(i+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();select(next);tabs[next].focus();});});
  const liveCoupon = document.getElementById('code')?.textContent.trim();
  challenges.forEach(config=>{
    const configured = document.documentElement.getAttribute('data-challenge-'+config.id+'-coupon');
    const coupon = /^[A-Za-z0-9_-]{3,24}$/.test(configured || '') ? configured : (config.id === 'boasfestas' ? '' : liveCoupon);
    const configuredDiscount = Number(document.documentElement.getAttribute('data-challenge-'+config.id+'-discount'));
    const discount = Number.isInteger(configuredDiscount) && configuredDiscount >= 1 && configuredDiscount <= 100 ? configuredDiscount : 0;
    mount(root.querySelector('#puzzle-'+config.id),{...config,coupon,discount});
  });
  select(0);
  async function submitCompletion(body, retry=true) {
    try {
      const response=await fetch('/live/api/completions',{
        method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true
      });
      if(response.ok) document.dispatchEvent(new Event('live:puzzle-complete'));
      else if(response.status>=500) throw Error('Falha ao registrar partida');
    } catch {
      if(retry) setTimeout(()=>submitCompletion(body,false),1500);
    }
  }
  function mount(host,config){
  const coupon = /^[A-Z0-9_-]{3,24}$/.test(config.coupon || '') ? config.coupon : '';
  const discount = coupon ? config.discount : 0;
  const offerPrice = config.price == null ? null : Math.round(config.price * (100 - discount)) / 100;
  const money = value => value.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
  let order = Array.from({length: 9}, (_, index) => index);
  let selectedIndex = null;
  let moves = 0;
  let solved = false;
  let initial, swaps;

  host.classList.add('challenge-panel');
  host.innerHTML = `
    <div class="challenge-heading">
      <span class="challenge-kicker">DESAFIO DA MANADA</span>
      <div class="puzzle-title-row"><h2>${config.id === 'boasfestas' ? 'Desafio Boas Festas' : 'Descubra cupons nos desafios!'}</h2>
        <span class="puzzle-total" data-puzzle-count="${config.id}" hidden></span>
      </div>

    </div>
    <div class="puzzle-board" role="group" aria-label="${config.scene || 'Quebra-cabeça da Búfalo'}"></div>
    <div class="challenge-controls">
      <span class="move-count" aria-live="polite">0 movimentos</span>
      <div class="challenge-control-actions"></div>
    </div>
    <p class="challenge-status" role="status" aria-live="polite">Escolha a primeira peça.</p>
    <div class="challenge-reward reward-highlight" hidden>
      <span class="reward-label">DESAFIO CONCLUÍDO</span>
      <strong class="reward-headline"><span class="reward-discount">${discount ? discount + '% OFF' : 'Desafio concluído'}</span></strong>
      ${config.unavailable ? `<div class="product-info"><p>Use o cupom nos produtos disponíveis desta categoria.</p>${coupon ? `<div class="reward-coupon"><code>${coupon}</code><button type="button">Copiar cupom</button></div>` : ''}<a class="product-cta growler-cta reward-buy" href="${config.url}" target="_blank" rel="noopener noreferrer">Ver produtos disponíveis</a></div>` : `
      <article class="product growler-card reward-product" data-discount="${discount}" data-base-price="${config.price ?? ''}" data-product-name="${config.name}">
        <a class="growler-photo-link" href="${config.url}" target="_blank" rel="noopener noreferrer">
          ${config.collection ? `<div class="product-image cup-collection" role="img" aria-label="${config.collection.map(item=>item.name).join(', ')}">
            ${config.collection.map(item=>`<img src="${item.src}" alt="" loading="lazy" width="400" height="400">`).join('')}
          </div>` : `<div class="product-image"><img src="${config.productImage}" alt="${config.name}" width="400" height="400" loading="lazy"></div>`}
        </a>
        <div class="product-info">
          <h3>${config.name}</h3>
          ${discount && config.price != null ? `<p class="old"><s>${money(config.price)}</s></p>` : ''}
          <p class="price">${offerPrice == null ? (coupon ? "Use seu cupom na loja" : "Confira os copos na loja") : money(offerPrice)}</p>
          ${coupon ? `<div class="reward-coupon"><code>${coupon}</code><button type="button">Copiar cupom</button></div>` : ''}
          <a class="product-cta growler-cta reward-buy" href="${config.url}" target="_blank" rel="noopener noreferrer">${config.collection ? 'Ver copos na loja' : 'Comprar agora'}</a>
        </div>
      </article>
      `}
      <small>Preços e disponibilidade da loja.</small>
    </div>
  `;

  const board = host.querySelector('.puzzle-board');
  const moveCount = host.querySelector('.move-count');
  const status = host.querySelector('.challenge-status');
  const reward = host.querySelector('.challenge-reward');
  const copyButton = reward.querySelector('button');

  function isSolved() {
    return order.every((tile, index) => tile === index);
  }

  function render(focusIndex = null) {
    board.replaceChildren();
    order.forEach((tile, position) => {
      const button = document.createElement('button');
      const column = tile % 3;
      const row = Math.floor(tile / 3);
      button.type = 'button';
      button.className = 'puzzle-piece';
      button.style.backgroundImage = 'url("' + config.photo + '")';
      button.style.backgroundPosition = (column * 50) + '% ' + (row * 50) + '%';
      button.setAttribute('aria-label', 'Peça ' + (tile + 1) + ', posição ' + (position + 1));
      button.setAttribute('aria-pressed', String(position === selectedIndex));
      if (position === selectedIndex) button.classList.add('is-selected');
      button.addEventListener('click', () => choose(position));
      board.append(button);
    });
    if (focusIndex !== null) board.children[focusIndex]?.focus();
  }

  function choose(index) {
    if (solved) return;
    if (selectedIndex === null) {
      selectedIndex = index;
      status.textContent = 'Agora escolha a peça que trocará de posição.';
      render(index);
      return;
    }

    if (selectedIndex === index) {
      selectedIndex = null;
      status.textContent = 'Seleção cancelada. Escolha a primeira peça.';
      render(index);
      return;
    }

    swaps.push([selectedIndex,index]);
    [order[selectedIndex], order[index]] = [order[index], order[selectedIndex]];
    selectedIndex = null;
    moves += 1;
    moveCount.textContent = moves + (moves === 1 ? ' movimento' : ' movimentos');

    if (moves > 13) {
      shuffle('tente denovo');
      return;
    }

    if (isSolved()) {
      solved = true;
      board.classList.add('is-solved');
      status.textContent = 'Imagem completa em ' + moves + (moves === 1 ? ' movimento. ' : ' movimentos. ') + (config.rewardPending ? 'Desafio concluído!' : 'Sua recompensa foi desbloqueada.');
      reward.hidden = false;
      if (window.crypto?.randomUUID) {
        submitCompletion(JSON.stringify({challenge:config.id,run:crypto.randomUUID(),initial,swaps}));
      }
      render();
      return;
    }


    status.textContent = 'Boa troca. Continue montando a imagem.';
    render(index);
  }

  function shuffle(message = 'Escolha a primeira peça.') {
    do {
      for (let index = order.length - 1; index > 0; index--) {
        const target = Math.floor(Math.random() * (index + 1));
        [order[index], order[target]] = [order[target], order[index]];
      }
    } while (isSolved());
    initial=order.slice();
    swaps=[];

    selectedIndex = null;
    moves = 0;
    solved = false;
    moveCount.textContent = '0 movimentos';
    status.textContent = message;
    reward.hidden = true;
    if(copyButton) copyButton.textContent = 'Copiar cupom';
    board.classList.remove('is-solved');
    render();
  }


  copyButton?.addEventListener('click', async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(coupon);
      copied = true;
    } catch {
      const field = document.createElement('textarea');
      field.value = coupon;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      copied = document.execCommand('copy');
      field.remove();
    }
    copyButton.textContent = copied ? coupon + ' copiado' : 'Selecione e copie ' + coupon;
    status.textContent = copied
      ? 'Cupom ' + coupon + ' copiado. Agora é só usar na sua compra.'
      : 'Não foi possível copiar automaticamente. Selecione o código ' + coupon + ' acima.';
  });

  const preload = new Image();
  preload.src = config.photo;
  shuffle();

  }
})();
