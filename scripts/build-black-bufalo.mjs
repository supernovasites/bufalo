import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {featuredLiveCollections} from './featured-live-collections.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
let html=await fs.readFile(root+'live/index.html','utf8');
html=html.replace(/<section class="product-row black-color-row featured-collection\b[\s\S]*?<\/section>/g,'');
if(html.includes('<section class="black-bufalo"')){const start=html.indexOf('<section class="black-bufalo"');const end=html.indexOf('<section class="live-category-group" id="live-chopeiras"',start);html=html.slice(0,start)+html.slice(end);html=html.replace('<a href="#black-bufalo">Black Búfalo</a>','').replace('<link rel="stylesheet" href="black-bufalo.css?v=20261027">','');}
// The retired color groups must not return when rebuilding the live catalog.
const target='<section class="live-category-group" id="live-chopeiras"';
if(!html.includes(target))throw Error('Chopeiras section not found');
html=html.replaceAll('<a href="#black-bufalo">Black Búfalo</a>','');
html=html.replace(target,featuredLiveCollections()+'\n'+target);
if(!html.includes('href="black-bufalo.css'))html=html.replace('</head>','<link rel="stylesheet" href="black-bufalo.css?v=20261027"></head>');
html=html.replace(/<link rel="stylesheet" href="featured-collections\.css[^"]*">/g,'');
html=html.replace('</head>','<link rel="stylesheet" href="featured-collections.css?v=20261201-acai-restored"></head>');
await fs.copyFile(root+'live/featured-collections.css',root+'dist/live/featured-collections.css');
await fs.writeFile(root+'live/index.html',html);
await fs.writeFile(root+'dist/live/index.html',html);
console.log('Coleções em destaque atualizadas; grupos Black Búfalo removidos.');
