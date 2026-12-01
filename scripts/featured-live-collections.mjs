import {readFileSync} from 'node:fs';

const {collections} = JSON.parse(readFileSync(new URL('../live/featured-collections.json', import.meta.url), 'utf8'));
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const money = value => value.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});

export function featuredLiveCollections() {
  return collections.map(collection => {
    const track = collection.id + '-track';
    const cards = collection.cards.map((option,index) => {
      if(collection.theme==='acai'&&index>0)return '';
      const url = new URL(option.url || collection.url);
      url.search = new URLSearchParams({sku: option.sku, utm_source: 'pagina_live', utm_medium: 'referral', utm_campaign: 'LiveshopBG', utm_content: option.key});
      const href = esc(url.href);
      const acai=collection.theme==='acai';
      const final = acai?Math.round(option.price*90)/100:option.price;
      const percent = Math.round((1 - final / option.oldPrice) * 1000) / 10;
      const thumbnails=collection.theme==='acai'?'<div class="acai-variants"><p>Cor: <strong data-acai-color aria-live="polite">'+esc(option.label)+'</strong></p><div class="acai-thumbnails" role="group" aria-label="Cores do Açaí Bowl">'+collection.cards.map((variant,i)=>{
        const destination=new URL(variant.url||collection.url);destination.search=new URLSearchParams({sku:variant.sku,utm_source:'pagina_live',utm_medium:'referral',utm_campaign:'LiveshopBG',utm_content:variant.key});
        return '<button type="button" class="acai-thumbnail" aria-label="Selecionar '+esc(variant.label)+'" aria-pressed="'+(i===0)+'" data-acai-key="'+esc(variant.key)+'" data-color="'+esc(variant.label)+'" data-image="'+esc(variant.image)+'" data-href="'+esc(destination.href)+'" data-price="'+variant.price+'" data-original="'+(variant.oldPrice||variant.price)+'"><img src="'+esc(variant.image)+'" width="64" height="64" alt="" loading="lazy" draggable="false"></button>';
      }).join('')+'</div></div>':'';
      return `<article class="product banni-card" data-featured-collection="${collection.id}" data-discount="${acai?10:0}" data-base-price="${option.price}" data-original-price="${option.oldPrice || option.price}" data-product-name="${esc(collection.name)}" data-variant-key="${option.key}" data-stock="in_stock"><a class="product-photo-link" href="${href}" target="_blank" rel="noopener noreferrer" draggable="false"><div class="product-image">${option.oldPrice > final ? `<span class="badge catalog-saving-badge">Economize ${money(option.oldPrice - final)}</span><span class="catalog-total-discount">−${percent.toLocaleString('pt-BR')}%</span>` : ""}<img src="${esc(option.image)}" alt="${esc(collection.name + ' — ' + option.label)}" width="400" height="400" loading="lazy" decoding="async" draggable="false"></div></a>${thumbnails}<div class="product-info"><h3>${esc(collection.name)}</h3><p class="banni-color">${esc(option.label)}</p>${acai||option.oldPrice > final ? `<p class="old"><span class="sr">Preço original: </span><s>${money(acai?option.price:option.oldPrice)}</s></p>` : ""}<p class="price">${money(final)}</p>${acai?'<p class="acai-coupon-note">Preço com 10% de desconto usando o cupom <strong data-live-acai-coupon>__LIVE_COUPON__</strong></p><p class="acai-copy-status" role="status" aria-live="polite"></p>':''}<a ${acai?'data-acai-buy ' : ''}class="product-cta" href="${href}" target="_blank" rel="noopener noreferrer">${acai?'Compra o Açaí Bowl':'Ver na loja'}</a></div></article>`;
    }).join('\n');
    return `<section class="product-row black-color-row featured-collection featured-${collection.theme}" id="${collection.id}" style="--collection-scene:url('${collection.background}')" aria-labelledby="${collection.id}-title"><div class="product-row-heading"><div><p class="black-row-number">${collection.eyebrow}</p><h3 class="category-title" id="${collection.id}-title">${collection.title}<span class="black-row-count">${collection.cards.length} cores</span></h3><p class="collection-description">${collection.description}</p></div>${collection.theme==='acai'?'':`<div class="row-navigation"><button class="row-arrow" type="button" data-direction="-1" aria-controls="${track}" aria-label="Ver cores anteriores de ${collection.title}">‹</button><button class="row-arrow" type="button" data-direction="1" aria-controls="${track}" aria-label="Ver próximas cores de ${collection.title}">›</button></div>`}</div><div class="product-track" id="${track}" tabindex="0" role="group" aria-label="Cores de ${collection.title}">${cards}</div></section>`;
  }).join('\n');
}
