import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {modelCard,groupModels} from './grouped-live-products.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const data=JSON.parse(readFileSync(path.join(root,'live/catalog-data.json'),'utf8'));
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const slugify=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const byUrl=new Map(data.products.map(p=>[p.url,{...p,cards:p.cards.filter(option=>option.stock==='in_stock'&&option.imageAvailable!==false&&Boolean(option.image))}]));
let rowCount=0,cardCount=0;
function rowsFor(category){const challengeId={'live-cutelaria':'outdoor','live-mochilas':'mochila'}[category.id];const products=groupModels(category.products.map(url=>byUrl.get(url)).filter(Boolean)).map(product=>challengeId?{...product,challengeId}:product);return [{id:category.id+'-produtos',name:'Modelos e variações',products}];}
function rowHtml(row){rowCount++;cardCount+=row.products.length;return `<section class="product-row" aria-labelledby="${row.id}"><div class="product-row-heading"><h3 class="category-title" id="${row.id}">Modelos e variações</h3></div><div class="product-track model-grid" role="group" aria-label="Modelos e variações">${row.products.map(p=>modelCard(p)).join('\n')}</div></section>`;}
const navigation=`<p class="live-menu-label">Ache Fácil</p><nav class="live-catalog-nav" tabindex="0" aria-label="Categorias da live">${data.categories.map(c=>`<a href="#${c.id}">${escape(c.title)}</a>`).join('')}</nav>`;
const groups=data.categories.map(category=>{
 const rows=rowsFor(category);
 const count=category.products.reduce((n,url)=>n+(byUrl.get(url)?.cards.length||0),0);
 const nav=rows.length>1?`<nav class="live-subcategory-nav" aria-label="Modelos de ${escape(category.title)}">${rows.map(r=>`<a href="#${r.id}">${escape(r.name)}</a>`).join('')}</nav>`:'';
 return `<section class="live-category-group" id="${category.id}" data-category-source="${escape(category.url)}" aria-labelledby="${category.id}-title"><header class="live-category-header"><p class="eyebrow">${count} opções</p><h2 id="${category.id}-title">${escape(category.title)}</h2><p><a href="${escape(category.url)}" target="_blank" rel="noopener noreferrer" aria-label="Ver ${escape(category.title)} na loja">Ver na loja ↗</a></p></header>${nav}${rows.map(rowHtml).join('\n')}</section>`;
}).join('\n');
const catalog=`<section class="selection" aria-labelledby="products-title"><div class="selection-head"><div><p class="eyebrow">FAVORITOS DA MANADA</p><h2 id="products-title">Escolha sua próxima companhia.</h2></div><p class="selection-note">Seleção da live · preços da loja</p></div>\n${groups}</section>`;
const target=path.join(root,'live/index.html');
let html=readFileSync(target,'utf8');
html=html.replace(/<p class="live-menu-label">[^<]*<\/p>/g,'');
html=html.replace(/<nav class="live-catalog-nav"[^>]*>[\s\S]*?<\/nav>/g,'');
html=html.replace('<div class="wrap">',navigation+'<div class="wrap">');
const start=html.indexOf('<section class="selection"');
if(start<0)throw new Error('Catalog section not found');
let depth=0,end=-1;
const sections=/<\/?section\b[^>]*>/g;sections.lastIndex=start;
for(let m;(m=sections.exec(html));){depth+=m[0].startsWith('</')?-1:1;if(depth===0){end=sections.lastIndex;break;}}
if(end<0)throw new Error('Catalog section not closed');
html=html.slice(0,start)+catalog+html.slice(end);
html=html.replace(/<script\b[^>]*src="category-groups\.js[^\"]*"[^>]*><\/script>/g,'');
html=html.replace(/href="category-groups\.css[^\"]*"/,'href="category-groups.css?v=20261013-mobile-copy"');
writeFileSync(target,html);
copyFileSync(target,path.join(root,'dist/live/index.html'));
for(const file of ['model-cards.css','model-cards.js','model-cards-challenges.js','product-challenges.js','product-challenge-offers.css'])copyFileSync(path.join(root,'live',file),path.join(root,'dist/live',file));
console.log(JSON.stringify({categories:data.categories.length,rows:rowCount,cards:cardCount,uniqueModels:data.products.length}));

await import('./build-black-bufalo.mjs');

