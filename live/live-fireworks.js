(() => {
  const hero = document.querySelector('.live-photo-hero');
  const canvas = hero?.querySelector('.live-fireworks');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const media = matchMedia('(max-width:740px)');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'live-fx-toggle';
  let playing = !reduce.matches;
  hero.append(toggle);
  function setPlaying(on) {
    playing = on;
    toggle.textContent = on ? 'Pausar fogos' : 'Ativar fogos';
    canvas.hidden = !on;
    sync();
  }
  toggle.addEventListener('click', () => setPlaying(!playing));
  reduce.addEventListener('change', () => setPlaying(!reduce.matches));
  let visible = false, frame = 0, next = 0, left = true, bursts = [];
  function resize() {
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(hero.clientWidth * scale);
    canvas.height = Math.round(hero.clientHeight * scale);
  }
  function launch(now) {
    const x = (left ? .16 : .84) + (Math.random() - .5) * .06;
    left = !left;
    const y = .435 + Math.random() * .12;
    const rays = Array.from({length:56}, (_,i) => {
      const angle = (i + Math.random()) * 2 * Math.PI / 56;
      const speed = .07 + Math.random() * .112;
      return {dx:Math.cos(angle)*speed, dy:Math.sin(angle)*speed, life:1200+Math.random()*750};
    });
    bursts.push({x,y,rays,start:now});
  }
  function draw(now) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0,0,w,h);
    if (now >= next) {
      launch(now);
      next = now + (left ? 2400 + Math.random()*1300 : 650 + Math.random()*450);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const b of bursts) {
      const age = now - b.start;
      const x = b.x*w, y = b.y*h;
      const glow = ctx.createRadialGradient(x,y,0,x,y,w*.105);
      glow.addColorStop(0,'#fff0ae');
      glow.addColorStop(1,'rgba(255,140,25,0)');
      ctx.globalAlpha = Math.max(0,1-age/490)*.76;
      ctx.fillStyle = glow;
      ctx.fillRect(x-w*.11,y-w*.11,w*.22,w*.22);
      for (const r of b.rays) {
        const t = age / r.life;
        if (t >= 1) continue;
        const u = Math.max(0,t-.085);
        const pos = v => [x+w*r.dx*(1-(1-v)**3),y+w*(r.dy*(1-(1-v)**3)+.115*v*v)];
        const [px,py] = pos(t);
        ctx.globalAlpha = (1-t)**1.45;
        ctx.strokeStyle = '#ffac42';
        ctx.lineWidth = w*.0025;
        ctx.beginPath();
        ctx.moveTo(...pos(u));
        ctx.lineTo(px,py);
        ctx.stroke();
        ctx.fillStyle = '#fff1c5';
        ctx.beginPath();
        ctx.arc(px,py,w*.003,0,2*Math.PI);
        ctx.fill();
      }
    }
    bursts = bursts.filter(b => now-b.start < 1950);
    frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    bursts = [];
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if (!playing || !visible || !media.matches || document.hidden) return;
    resize();
    next = performance.now() + 350;
    left = true;
    frame = requestAnimationFrame(draw);
  }
  setPlaying(playing);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);
  media.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  new ResizeObserver(() => { if (visible && media.matches) resize(); }).observe(hero);
})();