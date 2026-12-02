(() => {
  const hero = document.querySelector('.live-photo-hero');
  if (!hero || hero.querySelector('.banner-leaves') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'banner-leaves';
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
  const resize = () => layer.style.setProperty('--leaf-drop',Math.ceil(hero.getBoundingClientRect().height+80)+'px');
  hero.append(layer);
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
  else window.addEventListener('resize',resize,{passive:true});
})();
