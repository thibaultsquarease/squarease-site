/* ============================================================
   SQUARease — interactions
   WebGL water · Lenis smooth scroll · GSAP ScrollTrigger
   ============================================================ */

/* ---------------------------------------------------------
   1. WEBGL ANIMATED WATER BACKGROUND (scroll-driven "video")
   --------------------------------------------------------- */
const WaterBG = (() => {
  const canvas = document.getElementById('water');
  const gl = canvas.getContext('webgl', { antialias:false, alpha:false, premultipliedAlpha:false, powerPreference:'high-performance', desynchronized:true });
  if (!gl) return { setScroll(){}, setMouse(){} };

  const vert = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.0,1.0); }`;

  // Caustic water — palette matched to the deep-blue inspiration image
  const frag = `
  precision highp float;
  uniform vec2  u_res;
  uniform float u_time;
  uniform float u_scroll;   // 0..1 page progress
  uniform vec2  u_mouse;    // 0..1
  #define TAU 6.28318530718
  #define ITER 4

  void main(){
    vec2 uv = gl_FragCoord.xy / u_res.xy;
    vec2 suv = uv;
    // gentle vertical drift with scroll -> feels like a scrubbed video
    suv.y += u_scroll * 0.6;

    float t = u_time * 0.1167 + u_scroll * 1.6;
    vec2 p = mod(suv * TAU * 1.4, TAU) - 250.0;
    vec2 i = vec2(p);
    float c = 1.0;
    float inten = 0.0045;

    for (int n = 0; n < ITER; n++){
      float tt = t * (1.0 - (3.5 / float(n + 1)));
      i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
      c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
    }
    c /= float(ITER);
    c = 1.17 - pow(c, 1.4);
    float glow = pow(abs(c), 8.0);

    // palette
    vec3 abyss = vec3(0.016, 0.027, 0.059);
    vec3 deep  = vec3(0.027, 0.086, 0.20);
    vec3 blue  = vec3(0.083, 0.243, 0.47);
    vec3 azure = vec3(0.31, 0.56, 0.84);
    vec3 foam  = vec3(0.85, 0.95, 1.0);

    vec3 col = mix(abyss, deep, smoothstep(0.0,0.4,glow));
    col = mix(col, blue,  smoothstep(0.25,0.75,glow));
    col = mix(col, azure, smoothstep(0.6,1.1,glow));
    col = mix(col, foam,  smoothstep(1.0,1.7,glow));

    // diagonal light like the reference: bright top-left, dark bottom-right
    float diag = 1.0 - clamp(0.55*uv.x + 0.85*(1.0-uv.y), 0.0, 1.0);
    col *= 0.35 + 0.95 * diag;

    // subtle interactive light around cursor
    float md = distance(uv, u_mouse);
    col += azure * 0.10 * smoothstep(0.35, 0.0, md);

    // deepen as we scroll down (dive into the abyss)
    col *= 1.0 - u_scroll * 0.35;

    gl_FragColor = vec4(col, 1.0);
  }`;

  function compile(type, src){
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog); gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uScroll = gl.getUniformLocation(prog, 'u_scroll');
  const uMouse = gl.getUniformLocation(prog, 'u_mouse');

  let scroll = 0, targetScroll = 0;
  let mouse = [0.5, 0.5], targetMouse = [0.5, 0.5];
  // Render the soft water at reduced resolution -> big GPU savings, invisible blur.
  const RES = Math.min(window.devicePixelRatio || 1, 1) * 0.6;

  function resize(){
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * RES); canvas.height = Math.round(h * RES);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 150); }); resize();

  const start = performance.now();
  function render(now){
    scroll += (targetScroll - scroll) * 0.06;
    mouse[0] += (targetMouse[0] - mouse[0]) * 0.06;
    mouse[1] += (targetMouse[1] - mouse[1]) * 0.06;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, (now - start) / 1000);
    gl.uniform1f(uScroll, scroll);
    gl.uniform2f(uMouse, mouse[0], mouse[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);

  return {
    setScroll(v){ targetScroll = v; },
    setMouse(x, y){ targetMouse = [x, y]; }
  };
})();

/* ---------------------------------------------------------
   2. CUSTOM CURSOR (magnetic + label states)
   --------------------------------------------------------- */
(() => {
  const cursor = document.getElementById('cursor');
  const dot = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');
  const label = document.getElementById('cursorLabel');
  if (window.matchMedia('(max-width:900px)').matches) return;

  let mx = innerWidth/2, my = innerHeight/2;
  let rx = mx, ry = my;

  window.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`;
    WaterBG.setMouse(e.clientX/innerWidth, 1 - e.clientY/innerHeight);
  });

  (function loop(){
    rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
    ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  })();

  const labels = { view:'Voir', link:'', wave:'◆', wave2:'' };
  document.querySelectorAll('[data-cursor]').forEach(el => {
    el.addEventListener('mouseenter', () => {
      cursor.classList.add('is-hover');
      const t = el.getAttribute('data-cursor');
      label.textContent = labels[t] ?? '';
    });
    el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
  });
  window.addEventListener('mousedown', () => cursor.classList.add('is-down'));
  window.addEventListener('mouseup', () => cursor.classList.remove('is-down'));
})();

/* ---------------------------------------------------------
   3. CLOCK
   --------------------------------------------------------- */
(() => {
  const el = document.getElementById('clock');
  const tick = () => {
    const d = new Date();
    el.textContent = d.toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
  };
  tick(); setInterval(tick, 1000);
})();

/* ---------------------------------------------------------
   4. PRELOADER  (count + word cycle, then reveal)
   --------------------------------------------------------- */
function runPreloader(onDone){
  const loader = document.getElementById('loader');
  const fill = document.getElementById('loaderFill');
  const count = document.getElementById('loaderCount');
  const words = document.getElementById('loaderWords');
  document.body.classList.add('lock');

  const tl = gsap.timeline({ onComplete: () => { document.body.classList.remove('lock'); onDone && onDone(); } });

  // cycle words
  gsap.set(words.children, { yPercent: 100 });
  tl.to({}, { duration: 0.15 });
  words.querySelectorAll('span').forEach((w, i) => {
    tl.to(w, { yPercent: 0, duration: 0.4, ease: 'power3.out' }, 0.15 + i * 0.28)
      .to(w, { yPercent: -100, duration: 0.4, ease: 'power3.in' }, 0.15 + i * 0.28 + 0.28);
  });

  // counter + bar
  const obj = { v: 0 };
  tl.to(obj, {
    v: 100, duration: 1.5, ease: 'power2.inOut',
    onUpdate(){ const n = Math.round(obj.v); count.textContent = n; fill.style.width = n + '%'; }
  }, 0.1);

  // exit
  tl.to('.loader__inner', { yPercent: 30, opacity: 0, duration: 0.6, ease: 'power3.in' }, '+=0.1')
    .to(loader, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=0.2')
    .set(loader, { display: 'none' });

  return tl;
}

/* ---------------------------------------------------------
   5. MAIN — Lenis + GSAP ScrollTrigger
   --------------------------------------------------------- */
window.addEventListener('load', () => {
  // Safety net: whatever happens below, never leave the page locked/blank.
  const failSafe = setTimeout(() => {
    document.body.classList.remove('lock');
    const l = document.getElementById('loader');
    if (l && getComputedStyle(l).display !== 'none') l.style.display = 'none';
  }, 6000);

  const hasGSAP = typeof gsap !== 'undefined';
  if (!hasGSAP){ document.body.classList.remove('lock'); document.getElementById('loader').style.display='none'; return; }
  gsap.registerPlugin(ScrollTrigger);

  /* ---- Lenis smooth scroll (optional — falls back to native) ---- */
  let lenis = null;
  try {
    if (typeof Lenis !== 'undefined') {
      lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      lenis.on('scroll', ({ scroll, limit }) => WaterBG.setScroll(limit ? scroll / limit : 0));
    }
  } catch(e){ lenis = null; console.warn('Lenis indisponible, scroll natif utilisé.', e); }

  // Native-scroll fallback: keep the water shader in sync with scroll progress.
  if (!lenis) {
    window.addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      WaterBG.setScroll(max > 0 ? window.scrollY / max : 0);
    }, { passive: true });
  }

  /* ---- helper: split a block of text into masked lines ---- */
  function splitLines(el){
    const text = el.textContent.trim();
    const words = text.split(' ');
    el.textContent = '';
    // build word spans then group visually into lines after layout
    const frag = document.createDocumentFragment();
    words.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w'; s.style.display = 'inline-block';
      s.textContent = w + (i < words.length - 1 ? ' ' : '');
      frag.appendChild(s);
    });
    el.appendChild(frag);
    // group by top offset -> lines
    const spans = [...el.querySelectorAll('.w')];
    const lines = []; let cur = null, top = null;
    spans.forEach(s => {
      const t = s.offsetTop;
      if (top === null || Math.abs(t - top) > 4){ cur = []; lines.push(cur); top = t; }
      cur.push(s);
    });
    el.textContent = '';
    const inners = [];
    lines.forEach((ln, idx) => {
      const line = document.createElement('span'); line.className = 'l-line';
      const inner = document.createElement('span'); inner.className = 'l-inner' + (idx > 2 ? ' dim' : '');
      ln.forEach(s => inner.appendChild(s));
      line.appendChild(inner); el.appendChild(line); inners.push(inner);
    });
    return inners;
  }

  /* ---- HERO intro (after preloader) ---- */
  function heroIntro(){
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.hero__title .word', { yPercent: 115, duration: 1.3, stagger: 0.12 })
      .from('.hero__sub .reveal-up', { yPercent: 110, opacity: 0, duration: 1 }, '-=0.9')
      .from('.hero__meta .reveal-up', { yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.1 }, '-=0.9')
      .from('.nav', { yPercent: -100, opacity: 0, duration: 0.9 }, '-=1.0')
      .from('.hero__scroll', { opacity: 0, y: 20, duration: 0.8 }, '-=0.6');
  }

  /* ---- kick off preloader NOW so later setup can never block it ---- */
  runPreloader(() => { clearTimeout(failSafe); heroIntro(); ScrollTrigger.refresh(); });

  try {

  /* ---- generic reveal-up on scroll ---- */
  gsap.utils.toArray('.reveal-up').forEach(el => {
    if (el.closest('.hero')) return;
    gsap.from(el, {
      yPercent: 110, opacity: 0, duration: 1, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 90%' }
    });
  });

  /* ---- masked line reveals ---- */
  gsap.utils.toArray('[data-splitlines]').forEach(el => {
    const inners = splitLines(el);
    gsap.set(inners, { yPercent: 110 });
    gsap.to(inners, {
      yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12,
      scrollTrigger: { trigger: el, start: 'top 80%' }
    });
  });

  /* ---- MARQUEE (loops + reacts to scroll velocity) ---- */
  const marquee = document.getElementById('marquee');
  const mq = gsap.to(marquee, { xPercent: -50, duration: 20, ease: 'none', repeat: -1 });
  const mqScale = gsap.quickTo(mq, 'timeScale', { duration: 0.4, ease: 'power2.out' });
  ScrollTrigger.create({
    trigger: '.marquee', start: 'top bottom', end: 'bottom top',
    onUpdate: self => mqScale(1 + Math.min(Math.abs(self.getVelocity() / 400), 4))
  });

  /* ---- WORKS horizontal scroll (pinned) ---- */
  const track = document.getElementById('worksTrack');
  const pin = document.getElementById('worksPin');
  function setHorizontal(){
    const dist = track.scrollWidth - window.innerWidth;
    return gsap.to(track, {
      x: -dist, ease: 'none',
      scrollTrigger: {
        trigger: '.works', start: 'top top', end: () => '+=' + dist,
        pin: pin, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1
      }
    });
  }
  setHorizontal();

  // parallax depth on cards (based on data-speed) while moving horizontally
  gsap.utils.toArray('.card').forEach(card => {
    const speed = parseFloat(card.dataset.speed || '1');
    const img = card.querySelector('.card__media img');
    if (img) gsap.to(img, {
      xPercent: (1 - speed) * 18, ease: 'none',
      scrollTrigger: { trigger: '.works', start: 'top top', end: () => '+=' + (track.scrollWidth - window.innerWidth), scrub: true }
    });
    // subtle vertical float driven by horizontal progress (safe: never leaves card hidden)
    gsap.fromTo(card, { yPercent: (speed - 1) * 40 }, {
      yPercent: (1 - speed) * 40, ease: 'none',
      scrollTrigger: { trigger: '.works', start: 'top top', end: () => '+=' + (track.scrollWidth - window.innerWidth), scrub: true }
    });
  });

  /* ---- LIVE website previews (real iframe, scrolls through page on hover) ---- */
  const BASEW = 1440; // logical desktop width the sites are rendered at
  gsap.utils.toArray('.card--live').forEach(card => {
    const frame = card.querySelector('.card__frame');
    const iframe = card.querySelector('iframe');
    const deskH = +card.dataset.deskh || 4000;
    let hoverTween = null;

    function fit(){
      const fw = frame.clientWidth, fh = frame.clientHeight;
      const scale = fw / BASEW;
      gsap.set(iframe, { width: BASEW, height: deskH, scale: scale, transformOrigin: 'top left', y: 0 });
      card._travel = Math.max(0, deskH * scale - fh);
    }
    fit();
    window.addEventListener('resize', () => { clearTimeout(card._rz); card._rz = setTimeout(fit, 200); });

    card.addEventListener('mouseenter', () => {
      const dur = Math.max(2.5, card._travel / 210); // ~consistent scroll speed
      hoverTween && hoverTween.kill();
      hoverTween = gsap.to(iframe, { y: -card._travel, duration: dur, ease: 'none' });
    });
    card.addEventListener('mouseleave', () => {
      hoverTween && hoverTween.kill();
      gsap.to(iframe, { y: 0, duration: 1, ease: 'power2.out' });
    });
    card.addEventListener('click', () => window.open(card.dataset.href, '_blank', 'noopener'));
  });

  /* ---- FEATURE parallax image + counters ---- */
  gsap.to('[data-parallax-img] img', {
    yPercent: -14, ease: 'none',
    scrollTrigger: { trigger: '.feature', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  gsap.utils.toArray('.stat__num').forEach(el => {
    const end = +el.dataset.count;
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 88%', once: true,
      onEnter: () => gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate(){ el.textContent = Math.round(o.v); } })
    });
  });

  /* ---- CONTACT title reveal ---- */
  gsap.from('.contact__title .word', {
    yPercent: 115, duration: 1.2, ease: 'expo.out', stagger: 0.12,
    scrollTrigger: { trigger: '.contact', start: 'top 70%' }
  });
  gsap.from('.contact__mail', {
    opacity: 0, y: 30, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: '.contact', start: 'top 55%' }
  });

  /* ---- simple parallax on tagged elements ---- */
  gsap.utils.toArray('[data-parallax]').forEach(el => {
    const amt = parseFloat(el.dataset.parallax);
    gsap.to(el, { yPercent: -amt * 100, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---- anchor smooth scroll via Lenis ---- */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length > 1){
        e.preventDefault();
        const target = document.querySelector(id);
        if (!target) return;
        if (lenis) lenis.scrollTo(id, { offset: 0, duration: 1.4 });
        else target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  } catch(err){ console.warn('Setup animations partiel:', err); }

  setTimeout(() => ScrollTrigger.refresh(), 1600);
});
