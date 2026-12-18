(()=>{'use strict';
if(parent===window)return;
const main=document.querySelector('main');
function fit(){const width=382.2,height=main.offsetHeight;if(!height)return;const scale=Math.min(1,innerWidth/width,innerHeight/height);main.style.setProperty('--form-scale',String(scale));}
document.documentElement.classList.add('embedded');
if(typeof ResizeObserver==='function')new ResizeObserver(fit).observe(main);
addEventListener('resize',fit);addEventListener('load',fit);fit();
})();
