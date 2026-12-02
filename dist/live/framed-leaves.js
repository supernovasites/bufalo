(() => {
  const page = document.body;
  if (!page || page.querySelector('.page-leaves') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'banner-leaves page-leaves';
  layer.setAttribute('aria-hidden','true');
  const colors = ['#a0a46a','#bf9b55','#74865a','#c1af73'];
  for (let i=0;i<12;i++) {
    const leaf = document.createElement('span');
    leaf.className = 'banner-leaf';
    const styles = {
      '--leaf-left':((i*31+7)%100)+'%',
      '--leaf-size':(10+i%4*2)+'px',
      '--leaf-color':colors[i%colors.length],
      '--leaf-duration':(14+i%6*1.7)+'s',
      '--leaf-delay':(-i*2.9)+'s',
      '--leaf-drift':((i%2?1:-1)*(28+i*7))+'px',
      '--leaf-start':(i*29)+'deg',
      '--leaf-end':(i*29+(i%2?350:-350))+'deg'
    };
    for (const [key,value] of Object.entries(styles)) leaf.style.setProperty(key,value);
    layer.append(leaf);
  }
  const menu = document.querySelector('nav.live-catalog-nav');
  const footer = document.querySelector('.purchase-bar');
  const resize = () => {
    const height = window.innerHeight;
    const menuRect = menu?.getBoundingClientRect();
    const footerRect = footer?.getBoundingClientRect();
    const top = menuRect?.height ? Math.max(0,Math.min(height,menuRect.bottom)) : 0;
    const bottom = footerRect?.height ? Math.max(0,Math.min(height,height-footerRect.top)) : 0;
    layer.style.setProperty('--leaves-top',top+'px');
    layer.style.setProperty('--leaves-bottom',bottom+'px');
    layer.style.setProperty('--leaf-drop',Math.max(0,height-top-bottom)+80+'px');
  };
  page.append(layer);
  resize();
  window.addEventListener('resize',resize,{passive:true});
  window.visualViewport?.addEventListener('resize',resize,{passive:true});
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(resize);
    if (menu) observer.observe(menu);
    if (footer) observer.observe(footer);
  }
})();
