/* ============================================================
   SQUARease — shared engine for all pages
   Injects chrome (nav / footer / cursor / water bg / loader)
   then boots Lenis + GSAP ScrollTrigger interactions.
   Every feature is guarded by element presence so the same
   file works on all 15 pages.
   ============================================================ */

/* -------------------------------------------------- SITE MAP */
const NAV = [
  ['studio.html', 'Agence'],
  ['services.html', 'Services'],
  ['projets.html', 'Projets'],
  ['journal.html', 'Journal'],
  ['contact.html', 'Contact'],
];
const FOOTER = {
  "L'agence": [['studio.html',"L'agence"],['approche.html','Notre approche'],['equipe.html','Équipe'],['journal.html','Journal']],
  Expertise: [['services.html','Services'],['projets.html','Projets'],['tarifs.html','Tarifs & offres'],['faq.html','FAQ']],
  Projets: [['projet-montcornet.html','Château de Montcornet'],['projet-simmoginer.html','S’IMMOGINER'],['projets.html','Tous les projets']],
  Contact: [['contact.html','Nous écrire'],['mentions-legales.html','Mentions légales']],
};
const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

/* -------------------------------------------------- INJECT CHROME */
function inject(){
  const body = document.body;

  // cursor
  const cur = document.createElement('div');
  cur.className = 'cursor'; cur.id = 'cursor';
  cur.innerHTML = `<div class="cursor__dot" id="cursorDot"></div>
    <div class="cursor__ring" id="cursorRing"><span class="cursor__label" id="cursorLabel"></span></div>`;
  body.appendChild(cur);

  // subtle grain texture over the solid/gradient backgrounds
  const gr = document.createElement('div'); gr.className = 'grain';
  body.prepend(gr);

  // (loading screen removed — page renders immediately, hero shows its poster while the video loads)

  // nav
  const nav = document.createElement('header'); nav.className = 'nav'; nav.id = 'nav';
  nav.innerHTML = `
    <a href="index.html" class="nav__logo" data-cursor="wave"><img class="nav__logo-img" src="assets/logos/brandmark-blanc.svg" alt="" /><img class="nav__logo-word" src="assets/logos/wordmark-1l-blanc.svg" alt="SQUARease" /></a>
    <nav class="nav__links">
      ${NAV.map(([h,l])=>`<a href="${h}" class="${h===here?'is-active':''}" data-cursor="link">${l}</a>`).join('')}
    </nav>
    <button class="nav__burger" id="burger" aria-label="Menu"><span></span><span></span></button>`;
  body.appendChild(nav);

  // fullscreen menu
  const menu = document.createElement('div'); menu.className = 'menu'; menu.id = 'menu';
  const allLinks = [['index.html','Accueil'], ...NAV, ['approche.html','Approche'], ['equipe.html','Équipe'], ['tarifs.html','Tarifs'], ['faq.html','FAQ']];
  menu.innerHTML = `<div class="menu__inner"><nav class="menu__links">
    ${allLinks.map(([h,l],idx)=>`<a href="${h}" data-cursor="link"><span class="menu__idx">0${idx+1}</span>${l}</a>`).join('')}
    </nav>
    <div class="menu__aside">
      <p class="menu__k">Contact</p>
      <a href="mailto:info@squarease.com" data-cursor="wave">info@squarease.com</a>
      <p class="menu__k">Réseaux</p>
      <div class="menu__soc"><a href="#" data-cursor="link">Instagram</a><a href="#" data-cursor="link">Behance</a><a href="#" data-cursor="link">LinkedIn</a></div>
    </div></div>`;
  body.appendChild(menu);

  // footer
  const foot = document.createElement('footer'); foot.className = 'sitefoot';
  foot.innerHTML = `
    <div class="sitefoot__top">
      <a href="index.html" class="sitefoot__brand" data-cursor="wave"><img class="foot-mark" src="assets/logos/brandmark-blanc.svg" alt="" /><img class="foot-word" src="assets/logos/wordmark-1l-blanc.svg" alt="SQUARease" /></a>
      <p class="sitefoot__tag">Studio de création digitale — expériences web à couper le souffle.</p>
    </div>
    <div class="sitefoot__cols">
      ${Object.entries(FOOTER).map(([title,links])=>`
        <div class="sitefoot__col"><p class="sitefoot__k">${title}</p>
        ${links.map(([h,l])=>`<a href="${h}" data-cursor="link">${l}</a>`).join('')}</div>`).join('')}
    </div>
    <div class="sitefoot__bottom">
      <span>© 2026 SQUARease Studio</span>
      <span>Conçu avec ◆ à Lille</span>
      <a href="contact.html" data-cursor="link">Démarrer un projet →</a>
    </div>`;
  body.appendChild(foot);
}

/* -------------------------------------------------- WATER WEBGL */
function WaterBG(){
  const canvas = document.getElementById('water');
  const gl = canvas.getContext('webgl', { antialias:false, alpha:false, powerPreference:'high-performance', desynchronized:true });
  if (!gl) return { setScroll(){}, setMouse(){} };
  const vert = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.0,1.0); }`;
  const frag = `precision highp float; uniform vec2 u_res; uniform float u_time; uniform float u_scroll; uniform vec2 u_mouse;
  #define TAU 6.28318530718
  #define ITER 4
  void main(){
    vec2 uv = gl_FragCoord.xy / u_res.xy; vec2 suv = uv; suv.y += u_scroll * 0.6;
    float t = u_time * 0.1167 + u_scroll * 1.6;
    vec2 p = mod(suv * TAU * 1.4, TAU) - 250.0; vec2 i = vec2(p); float c = 1.0; float inten = 0.0045;
    for (int n=0;n<ITER;n++){ float tt=t*(1.0-(3.5/float(n+1))); i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
      c+=1.0/length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten))); }
    c/=float(ITER); c=1.17-pow(c,1.4); float glow=pow(abs(c),8.0);
    vec3 abyss=vec3(0.106,0.129,0.251),deep=vec3(0.137,0.165,0.302),blue=vec3(0.224,0.337,0.451),azure=vec3(0.45,0.58,0.72),foam=vec3(0.90,0.93,0.98);
    vec3 crimson=vec3(0.77,0.07,0.30);
    vec3 col=mix(abyss,deep,smoothstep(0.0,0.4,glow)); col=mix(col,blue,smoothstep(0.25,0.75,glow)); col=mix(col,azure,smoothstep(0.6,1.1,glow)); col=mix(col,foam,smoothstep(1.0,1.7,glow));
    float diag=1.0-clamp(0.55*uv.x+0.85*(1.0-uv.y),0.0,1.0); col*=0.42+0.9*diag;
    float md=distance(uv,u_mouse); col=mix(col,crimson,0.18*smoothstep(0.32,0.0,md));
    col*=1.0-u_scroll*0.30; gl_FragColor=vec4(col,1.0);
  }`;
  const cmp=(t,s)=>{const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);return sh;};
  const pr=gl.createProgram(); gl.attachShader(pr,cmp(gl.VERTEX_SHADER,vert)); gl.attachShader(pr,cmp(gl.FRAGMENT_SHADER,frag)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const uRes=gl.getUniformLocation(pr,'u_res'),uTime=gl.getUniformLocation(pr,'u_time'),uScroll=gl.getUniformLocation(pr,'u_scroll'),uMouse=gl.getUniformLocation(pr,'u_mouse');
  let scroll=0,tScroll=0,mouse=[.5,.5],tMouse=[.5,.5]; const RES=Math.min(devicePixelRatio||1,1)*0.6;
  function resize(){const w=innerWidth,h=innerHeight;canvas.width=Math.round(w*RES);canvas.height=Math.round(h*RES);canvas.style.width=w+'px';canvas.style.height=h+'px';gl.viewport(0,0,canvas.width,canvas.height);}
  let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(resize,150);});resize();
  const start=performance.now();
  (function loop(now){scroll+=(tScroll-scroll)*.06;mouse[0]+=(tMouse[0]-mouse[0])*.06;mouse[1]+=(tMouse[1]-mouse[1])*.06;
    gl.uniform2f(uRes,canvas.width,canvas.height);gl.uniform1f(uTime,(now-start)/1000);gl.uniform1f(uScroll,scroll);gl.uniform2f(uMouse,mouse[0],mouse[1]);
    gl.drawArrays(gl.TRIANGLES,0,3);requestAnimationFrame(loop);})(start);
  return { setScroll(v){tScroll=v;}, setMouse(x,y){tMouse=[x,y];} };
}

/* -------------------------------------------------- CURSOR */
function initCursor(water){
  const cursor=document.getElementById('cursor'),dot=document.getElementById('cursorDot'),ring=document.getElementById('cursorRing'),label=document.getElementById('cursorLabel');
  if(matchMedia('(max-width:900px)').matches) return;
  let mx=innerWidth/2,my=innerHeight/2,rx=mx,ry=my;
  addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;dot.style.transform=`translate(${mx}px,${my}px) translate(-50%,-50%)`;water.setMouse(e.clientX/innerWidth,1-e.clientY/innerHeight);});
  (function l(){rx+=(mx-rx)*.18;ry+=(my-ry)*.18;ring.style.transform=`translate(${rx}px,${ry}px) translate(-50%,-50%)`;requestAnimationFrame(l);})();
  const labels={view:'Voir',link:'',wave:'◆'};
  const bind=el=>{el.addEventListener('mouseenter',()=>{cursor.classList.add('is-hover');label.textContent=labels[el.dataset.cursor]??'';});el.addEventListener('mouseleave',()=>cursor.classList.remove('is-hover'));};
  document.querySelectorAll('[data-cursor]').forEach(bind);
  addEventListener('mousedown',()=>cursor.classList.add('is-down'));addEventListener('mouseup',()=>cursor.classList.remove('is-down'));
}

/* -------------------------------------------------- MENU */
function initMenu(){
  const burger=document.getElementById('burger'),menu=document.getElementById('menu');
  if(!burger) return;
  burger.addEventListener('click',()=>{const open=document.body.classList.toggle('menu-open');
    if(open) gsap.fromTo('.menu__links a',{yPercent:120,opacity:0},{yPercent:0,opacity:1,duration:.7,stagger:.05,ease:'expo.out',delay:.15});});
  menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>document.body.classList.remove('menu-open')));
}

/* -------------------------------------------------- PRELOADER */
function preloader(done){
  const loader=document.getElementById('loader'); document.body.classList.add('lock');
  if(document.body.dataset.page==='home'){
    const fill=document.getElementById('loaderFill'),count=document.getElementById('loaderCount'),words=document.getElementById('loaderWords');
    const tl=gsap.timeline({onComplete:()=>{document.body.classList.remove('lock');done&&done();}});
    gsap.set(words.children,{yPercent:100});
    words.querySelectorAll('span').forEach((w,i)=>{tl.to(w,{yPercent:0,duration:.4,ease:'power3.out'},.15+i*.28).to(w,{yPercent:-100,duration:.4,ease:'power3.in'},.15+i*.28+.28);});
    const o={v:0}; tl.to(o,{v:100,duration:1.5,ease:'power2.inOut',onUpdate(){const n=Math.round(o.v);count.textContent=n;fill.style.width=n+'%';}},.1);
    tl.to('.loader__inner,.loader__bar',{opacity:0,duration:.4},'+=.05').to(loader,{yPercent:-100,duration:.9,ease:'expo.inOut'},'-=.15').set(loader,{display:'none'});
    return tl;
  } else {
    const tl=gsap.timeline({onComplete:()=>{document.body.classList.remove('lock');done&&done();}});
    tl.to('.loader__mini',{opacity:1,duration:.3}).to(loader,{yPercent:-100,duration:.8,ease:'expo.inOut'},'+=.2').set(loader,{display:'none'});
    return tl;
  }
}

/* -------------------------------------------------- BOOT */
inject();
const water = { setScroll(){}, setMouse(){} }; // background is now solid/gradient (no WebGL)

// nav gains a solid backdrop once scrolled
(function navScroll(){
  const n = document.getElementById('nav'); if(!n) return;
  const upd = () => n.classList.toggle('scrolled', (window.scrollY || document.documentElement.scrollTop) > 60);
  addEventListener('scroll', upd, { passive:true }); upd();
})();

addEventListener('load',()=>{
  const failSafe=setTimeout(()=>{document.body.classList.remove('lock');const l=document.getElementById('loader');if(l)l.style.display='none';},6000);
  if(typeof gsap==='undefined'){document.body.classList.remove('lock');const l=document.getElementById('loader');if(l)l.style.display='none';return;}
  gsap.registerPlugin(ScrollTrigger);
  initCursor(water); initMenu();

  // clock in nav removed; init smooth scroll
  let lenis=null;
  try{ if(typeof Lenis!=='undefined'){ lenis=new Lenis({duration:1.15,easing:t=>Math.min(1,1.001-Math.pow(2,-10*t)),smoothWheel:true});
    lenis.on('scroll',ScrollTrigger.update); gsap.ticker.add(t=>lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0);
    lenis.on('scroll',({scroll,limit})=>water.setScroll(limit?scroll/limit:0)); } }catch(e){lenis=null;}
  if(!lenis){ addEventListener('scroll',()=>{const m=document.documentElement.scrollHeight-innerHeight;water.setScroll(m>0?scrollY/m:0);},{passive:true}); }

  const splitLines=el=>{
    const words=el.textContent.trim().split(/\s+/); el.textContent='';
    const frag=document.createDocumentFragment();
    // real spaces (text nodes) BETWEEN inline-block words -> gives break opportunities so lines wrap naturally
    words.forEach((w,i)=>{ const s=document.createElement('span'); s.className='w'; s.style.display='inline-block'; s.textContent=w; frag.appendChild(s); if(i<words.length-1) frag.appendChild(document.createTextNode(' ')); });
    el.appendChild(frag);
    const spans=[...el.querySelectorAll('.w')]; const lines=[];let cur=null,top=null;
    spans.forEach(s=>{const t=s.offsetTop;if(top===null||Math.abs(t-top)>4){cur=[];lines.push(cur);top=t;}cur.push(s);});
    el.textContent=''; const inners=[];
    lines.forEach(ln=>{ const line=document.createElement('span'); line.className='l-line'; const inner=document.createElement('span'); inner.className='l-inner';
      ln.forEach((s,idx)=>{ inner.appendChild(s); if(idx<ln.length-1) inner.appendChild(document.createTextNode(' ')); });
      line.appendChild(inner); el.appendChild(line); inners.push(inner); });
    return inners;
  };

  function heroIntro(){
    const tl=gsap.timeline({defaults:{ease:'expo.out'}});
    if(document.querySelector('.hero__title .word')) tl.from('.hero__title .word',{yPercent:115,duration:1.3,stagger:.12});
    if(document.querySelector('.hero__logo')) tl.from('.hero__logo',{yPercent:18,opacity:0,scale:.92,duration:1.3},0);
    if(document.querySelector('.phero__title .word')) tl.from('.phero__title .word',{yPercent:115,duration:1.15,stagger:.1},0);
    tl.from('.nav',{yPercent:-100,opacity:0,duration:.9},'-=1.0');
    if(document.querySelector('[data-hero-fade]')) tl.from('[data-hero-fade]',{y:24,opacity:0,duration:1,stagger:.08},'-=.7');
    return tl;
  }

  document.body.classList.remove('lock'); heroIntro(); ScrollTrigger.refresh();

  try {
    gsap.utils.toArray('.reveal-up').forEach(el=>{ if(el.closest('.hero')) return;
      gsap.from(el,{yPercent:110,opacity:0,duration:1,ease:'expo.out',scrollTrigger:{trigger:el,start:'top 92%'}}); });

    gsap.utils.toArray('[data-splitlines]').forEach(el=>{ const inn=splitLines(el); gsap.set(inn,{yPercent:110});
      gsap.to(inn,{yPercent:0,duration:1.1,ease:'expo.out',stagger:.12,scrollTrigger:{trigger:el,start:'top 82%'}}); });

    gsap.utils.toArray('[data-fade]').forEach(el=>{
      gsap.from(el,{y:40,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 88%'}}); });

    gsap.utils.toArray('[data-stagger]').forEach(grp=>{
      gsap.from(grp.children,{y:50,opacity:0,duration:.9,ease:'power3.out',stagger:.09,scrollTrigger:{trigger:grp,start:'top 85%'}}); });

    // image reveal (clip)
    gsap.utils.toArray('[data-img-reveal]').forEach(fig=>{
      const img=fig.querySelector('img');
      gsap.fromTo(fig,{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0% 0 0 0)',duration:1.3,ease:'expo.out',scrollTrigger:{trigger:fig,start:'top 88%'}});
      if(img) gsap.fromTo(img,{scale:1.35},{scale:1,duration:1.6,ease:'expo.out',scrollTrigger:{trigger:fig,start:'top 88%'}});
    });

    // parallax images
    gsap.utils.toArray('[data-parallax-img]').forEach(box=>{ const img=box.querySelector('img'); if(!img)return;
      gsap.fromTo(img,{yPercent:-12},{yPercent:12,ease:'none',scrollTrigger:{trigger:box,start:'top bottom',end:'bottom top',scrub:true}}); });

    // HERO video: pinned scroll-scrub — scrolling ADVANCES the video (no zoom),
    // and the hero content fades out gently, finishing exactly with the video.
    const hv=document.getElementById('heroVideo');
    if(hv){
      hv.pause();
      const heroContent=[...document.querySelectorAll('.hero__logo,.hero__sub,.hero__scroll,.hero__meta')];
      // Create the pin/scrub immediately so scrolling always drives the hero.
      // The video frame follows once its metadata is available (duration read live).
      ScrollTrigger.create({
        trigger:'.hero', start:'top top', end:()=>'+='+Math.round(window.innerHeight*(window.innerWidth<=768?0.9:1.7)),
        pin:true, scrub:1, anticipatePin:1, invalidateOnRefresh:true,
        onUpdate:self=>{
          const p=self.progress;
          const dur=(hv.duration && isFinite(hv.duration)) ? hv.duration : 5.2;
          if(hv.readyState>=1){ const t=p*(dur-0.05); if(Math.abs(hv.currentTime-t)>0.01) hv.currentTime=t; }
          if(p>0.001){ const o=Math.max(0, 1 - Math.pow(p,1.5)); for(const el of heroContent){ if(el) el.style.opacity=o; } }
          else { for(const el of heroContent){ if(el) el.style.opacity=''; } }
        }
      });
      // nudge the browser to load/decode the video so seeking works
      try{ hv.load(); }catch(e){}
      hv.addEventListener('loadedmetadata', ()=>ScrollTrigger.refresh(), { once:true });
    }

    // counters
    gsap.utils.toArray('.stat__num,[data-count]').forEach(el=>{ const end=+el.dataset.count; if(!end)return; const o={v:0};
      ScrollTrigger.create({trigger:el,start:'top 90%',once:true,onEnter:()=>gsap.to(o,{v:end,duration:1.6,ease:'power2.out',onUpdate(){el.textContent=Math.round(o.v);}})}); });

    // marquee
    const marquee=document.getElementById('marquee');
    if(marquee){ const mq=gsap.to(marquee,{xPercent:-50,duration:22,ease:'none',repeat:-1}); const mqS=gsap.quickTo(mq,'timeScale',{duration:.4});
      ScrollTrigger.create({trigger:marquee.parentElement,start:'top bottom',end:'bottom top',onUpdate:s=>mqS(1+Math.min(Math.abs(s.getVelocity()/400),4))}); }

    // works horizontal
    const track=document.getElementById('worksTrack'),pin=document.getElementById('worksPin');
    if(track&&pin){ const dist=()=>track.scrollWidth-innerWidth;
      gsap.to(track,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'.works',start:'top top',end:()=>'+='+dist(),pin:pin,scrub:1,invalidateOnRefresh:true,anticipatePin:1}});
      gsap.utils.toArray('.card').forEach(card=>{ const sp=parseFloat(card.dataset.speed||'1'); const img=card.querySelector('.card__media img');
        if(img) gsap.to(img,{xPercent:(1-sp)*18,ease:'none',scrollTrigger:{trigger:'.works',start:'top top',end:()=>'+='+dist(),scrub:true}});
        gsap.fromTo(card,{yPercent:(sp-1)*40},{yPercent:(1-sp)*40,ease:'none',scrollTrigger:{trigger:'.works',start:'top top',end:()=>'+='+dist(),scrub:true}}); }); }

    // live previews — full-page iframe; on hover, auto-scroll through the whole site.
    // (Sites embedded here can neutralise their 100vh hero via the window.self!==window.top trick.)
    const BASEW=1440;
    gsap.utils.toArray('.card--live, .live-embed').forEach(card=>{
      const frame=card.querySelector('.card__frame,.live-embed__frame'),iframe=card.querySelector('iframe'),deskH=+card.dataset.deskh||4000; let hv=null;
      const fit=()=>{ const fw=frame.clientWidth, fh=frame.clientHeight, sc=fw/BASEW;
        gsap.set(iframe,{ width:BASEW, height:deskH, scale:sc, transformOrigin:'top left', y:0 });
        card._t=Math.max(0, deskH*sc - fh); };
      fit(); addEventListener('resize',()=>{clearTimeout(card._rz);card._rz=setTimeout(fit,200);});
      card.addEventListener('mouseenter',()=>{ const d=Math.max(3, card._t/180); hv&&hv.kill();
        hv=gsap.to(iframe,{ y:-card._t, duration:d, ease:'none' }); });
      card.addEventListener('mouseleave',()=>{ hv&&hv.kill(); gsap.to(iframe,{ y:0, duration:1, ease:'power2.out' }); });
      if(card.dataset.href) card.addEventListener('click',()=>window.open(card.dataset.href,'_blank','noopener'));
    });

    // FAQ accordion
    gsap.utils.toArray('.faq__item').forEach(item=>{ const q=item.querySelector('.faq__q');
      q.addEventListener('click',()=>{ const open=item.classList.contains('open');
        document.querySelectorAll('.faq__item.open').forEach(o=>{o.classList.remove('open');});
        if(!open) item.classList.add('open'); }); });

    // simple parallax
    gsap.utils.toArray('[data-parallax]').forEach(el=>{const a=parseFloat(el.dataset.parallax);
      gsap.to(el,{yPercent:-a*100,ease:'none',scrollTrigger:{trigger:el,start:'top bottom',end:'bottom top',scrub:true}});});

    // anchor smooth
    document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href');if(id.length>1){const t=document.querySelector(id);if(t){e.preventDefault();lenis?lenis.scrollTo(id):t.scrollIntoView({behavior:'smooth'});}}}));

  } catch(err){ console.warn('Setup partiel:',err); }

  setTimeout(()=>ScrollTrigger.refresh(),1500);
  clearTimeout(failSafe);
});
