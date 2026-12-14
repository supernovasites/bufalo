import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const base='campanhas/boasfestas26/colecoes26/';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const data=JSON.parse(read(base+'colecoes.json'));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function render(p,c){
 const id=`product-${c.id}-${p.product_index===5?'guara':'ravi'}`;
 const url=new URL(p.url);if(p.sku&&!p.illustrative)url.searchParams.set('sku',p.sku);
 for(const [k,v] of Object.entries({utm_source:'bufalo',utm_medium:'landing_page',utm_campaign:'boasfestas26',utm_content:'colecoes26'}))url.searchParams.set(k,v);
 const href=esc(url.href),unavailable=p.available===false;
 const availabilityNote=unavailable&&p.show_offer?'<p class="gift-color-note">Indisponível nesta cor no momento. Consulte outras opções na loja.</p>':'';
 const note=p.illustrative?'<p class="gift-color-note">Imagem ilustrativa da cor. Confira as cores e a disponibilidade na loja.</p>':'';
 const offer=unavailable&&!p.show_offer?`<p class="gift-unavailable">Indisponível nesta cor no momento</p><a class="gift-buy gift-check" href="${href}">Consultar na loja</a>`:`<div class="duo-price-offer"><p class="price-original"><span class="price-sr-only">Preço na loja: </span><s>${money(p.price)}</s></p><p class="price">${money(Math.round(p.price*90)/100)}</p><p class="price-condition">Com o cupom BOASFESTAS10</p><button class="card-coupon-copy" type="button" aria-label="Copiar cupom BOASFESTAS10"><span>Copiar cupom</span><strong>BOASFESTAS10 · 10% OFF</strong></button></div><span class="card-coupon-status" role="status" aria-live="polite"></span><a class="gift-buy buy-link" href="${href}">${p.illustrative?'Ver produto na loja':'Comprar com desconto'}</a>`;
 return `        <article class="gift-card duo-card${unavailable?' is-unavailable':''}" ${unavailable&&!p.show_offer?'':'data-product-card '}data-product-index="${p.product_index}"${p.sku?` data-sku="${esc(p.sku)}"`:''} data-availability="${unavailable?'out_of_stock':p.illustrative?'check_store':'in_stock'}"${p.illustrative?' data-color-illustrative="true"':''} aria-labelledby="${id}">\n          <a class="gift-photo product-photo" href="${href}" aria-label="Ver ${p.name} ${p.capacity}, ${c.name}"><img src="${esc(p.image)}" alt="Copo ${p.name} ${p.capacity} na cor ${c.name}${p.illustrative?' — simulação de cor':''}" width="600" height="600" loading="lazy" decoding="async"></a>\n          <div class="gift-info product-copy"><p class="gift-color"><span class="color-dot" style="--swatch:${c.hex}" aria-hidden="true"></span>${c.name}</p><h3 id="${id}">${p.name}</h3><p class="gift-capacity">${p.capacity}</p>${note}${availabilityNote}${offer}</div>\n        </article>`;
}
let html=read(base+'index.html');
for(const c of data.collections){
 const cups=c.products.filter(p=>[5,6].includes(p.product_index));
 if(cups.length!==2)throw Error(`Expected Guará and Ravi in ${c.id}`);
 for(const p of cups){if(p.illustrative&&!fs.existsSync(path.join(root,base,p.image)))throw Error(`Missing generated image ${p.image}`);}
 const re=new RegExp(`<section class="color-collection" id="colecao-${c.id}"[\\s\\S]*?</section>`);
 html=html.replace(re,block=>{
  block=block.replace(/\s*<article\b(?=[^>]*data-product-index="[56]")[\s\S]*?<\/article>/g,'');
  block=block.replace(/style="--product-count:[^"]+"/g,'').replace(/data-color="[^"]+"/,`data-color="${c.id}" style="--product-count:${c.products.length};--desktop-columns:${Math.min(c.products.length,5)}"`);
  block=block.replace(/aria-label="Produtos da coleção [^"]+"/,`aria-label="Produtos da coleção ${c.name}: ${c.products.map(p=>p.name).join(', ')}"`);
  return block.replace(/\n      <\/div>\n    <\/section>/,'\n'+cups.map(p=>render(p,c)).join('\n')+'\n      </div>\n    </section>');
 });
}
const json=read(base+'colecoes.json');
for(const prefix of ['','dist/']){fs.mkdirSync(path.join(root,prefix,base),{recursive:true});fs.writeFileSync(path.join(root,prefix,base,'index.html'),html);fs.writeFileSync(path.join(root,prefix,base,'colecoes.json'),json);}
console.log('Updated 18 cup cards across nine color collections.');
