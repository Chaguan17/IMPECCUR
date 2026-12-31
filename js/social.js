window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP;

  /* Contenido real de las redes de IMPECCUR.
     - Instagram: 4 reels publicados por @impeccur (también alimentan el carrusel del hero).
     - TikTok: 4 vídeos publicados por @impeccur.
     - Facebook: 3 vídeos de barbería publicados por Impeccur Barber.
     Los vídeos son copias locales para que la demo funcione sin depender de la carga de cada red;
     el enlace de cada tarjeta abre la publicación original. Títulos, descripciones, métricas y
     duraciones son una foto fija de la demo. */
  var POSTS = [
    /* ---------- Instagram ---------- */
    {
      network: 'instagram', id: 'ig-1',
      shortcode: 'DhQMxITxjz0',
      title: 'Degradado a navaja',
      desc: 'Repaso a navaja del degradado y definición de la línea.',
      caption: '#barberíamadrid #ciudadlineal #impeccur',
      duration: '0:27', seconds: 26.678, likes: 2, comments: 0,
      poster: 'assets/instagram/reel-1.jpg',
      hero: 'assets/videos/hero-1.mp4', heroPoster: 'assets/videos/hero-1.jpg',
      video: 'assets/videos/reel-1.mp4',
      url: 'https://www.instagram.com/reel/DhQMxITxjz0/',
      focus: '50% 50%', landscape: true
    },
    {
      network: 'instagram', id: 'ig-2',
      shortcode: 'DgVnDCVxtZo',
      title: 'Taper fade con máquina',
      desc: 'Degradado y perfilado con máquina, trimmer y navaja.',
      caption: '#barberíamadrid #ciudadlineal #barber',
      duration: '0:55', seconds: 54.774, likes: 0, comments: 2,
      poster: 'assets/instagram/reel-2.jpg',
      hero: 'assets/videos/hero-2.mp4', heroPoster: 'assets/videos/hero-2.jpg',
      video: 'assets/videos/reel-2.mp4',
      url: 'https://www.instagram.com/reel/DgVnDCVxtZo/',
      focus: '50% 50%'
    },
    {
      network: 'instagram', id: 'ig-3',
      shortcode: 'DgOJfLLR9Ow',
      title: 'Perfilado de línea',
      desc: 'Corte con máquina y definición de la línea en un fade.',
      caption: '#barberíamadrid #ciudadlineal',
      duration: '0:48', seconds: 47.875, likes: 0, comments: 0,
      poster: 'assets/instagram/reel-3.jpg',
      hero: 'assets/videos/hero-3.mp4', heroPoster: 'assets/videos/hero-3.jpg',
      video: 'assets/videos/reel-3.mp4',
      url: 'https://www.instagram.com/reel/DgOJfLLR9Ow/',
      focus: '50% 50%'
    },
    {
      network: 'instagram', id: 'ig-4',
      shortcode: 'DhQUljtxa3Y',
      title: 'Acabado de fade',
      desc: 'Degradado y acabado con máquina y peine.',
      caption: '#barberíamadrid #ciudadlineal #barber',
      duration: '0:50', seconds: 49.625, likes: 20, comments: 0,
      poster: 'assets/instagram/reel-4.jpg',
      hero: 'assets/videos/hero-4.mp4', heroPoster: 'assets/videos/hero-4.jpg',
      video: 'assets/videos/reel-4.mp4',
      url: 'https://www.instagram.com/reel/DhQUljtxa3Y/',
      focus: '50% 50%', landscape: true
    },

    /* ---------- TikTok ---------- */
    {
      network: 'tiktok', id: 'tt-1',
      title: 'Look fresco y moderno',
      desc: 'Corte sencillo, con estilo, para salir como nuevo.',
      caption: '#barberia #madrid #ciudadlineal',
      duration: '0:33', views: 2080,
      poster: 'assets/tiktok/tt-1.jpg',
      video: 'assets/tiktok/tt-1.mp4',
      url: 'https://www.tiktok.com/@impeccur/video/7482098506086239510',
      focus: '50% 38%'
    },
    {
      network: 'tiktok', id: 'tt-2',
      title: 'El taper fade en la silla',
      desc: 'Degradado y textura natural: así trabajamos el taper fade.',
      caption: '#taperfade #barberia #madrid',
      duration: '0:53', views: 3239,
      poster: 'assets/tiktok/tt-2.jpg',
      video: 'assets/tiktok/tt-2.mp4',
      url: 'https://www.tiktok.com/@impeccur/video/7474293070335380758',
      focus: '50% 38%'
    },
    {
      network: 'tiktok', id: 'tt-3',
      title: 'Rizos con degradado',
      desc: 'Línea limpia y rizos definidos, sin perder volumen.',
      caption: '#barber #viral',
      duration: '0:52', views: 498,
      poster: 'assets/tiktok/tt-3.jpg',
      video: 'assets/tiktok/tt-3.mp4',
      url: 'https://www.tiktok.com/@impeccur/video/7722137341044722966',
      focus: '50% 32%'
    },
    {
      network: 'tiktok', id: 'tt-4',
      title: 'Mullet moderno',
      desc: 'Mullet con degradado y remate a máquina en los laterales.',
      caption: '#barber #viral #madrid #mullet',
      duration: '0:49', views: 601,
      poster: 'assets/tiktok/tt-4.jpg',
      video: 'assets/tiktok/tt-4.mp4',
      url: 'https://www.tiktok.com/@impeccur/video/7721697054346513686',
      focus: '50% 38%'
    },

    /* ---------- Facebook ---------- */
    {
      network: 'facebook', id: 'fb-1',
      title: 'Lowfade con barba',
      desc: 'Degradado bajo y barba cuidada: el resultado, recién salido de la silla.',
      caption: '#madrid #barberia',
      duration: '0:55', silent: true,
      poster: 'assets/facebook/fb-1.jpg',
      video: 'assets/facebook/fb-1.mp4',
      url: 'https://www.facebook.com/Impeccur.Barber/videos/1759016962254223/',
      focus: '50% 50%'
    },
    {
      network: 'facebook', id: 'fb-2',
      title: 'El mejor Lowfade',
      desc: 'Perfilado a máquina y acabado del degradado, paso a paso.',
      caption: '#madrid #barberia',
      duration: '0:55', silent: true,
      poster: 'assets/facebook/fb-2.jpg',
      video: 'assets/facebook/fb-2.mp4',
      url: 'https://www.facebook.com/Impeccur.Barber/videos/1406421474777320/',
      focus: '50% 50%'
    },
    {
      network: 'facebook', id: 'fb-3',
      title: 'Los esperamos en la barbería',
      desc: '¡Hola! Vengan a lucir su mejor look. Así trabajamos en IMPECCUR.',
      caption: '#barberia',
      duration: '0:42', silent: true,
      poster: 'assets/facebook/fb-3.jpg',
      video: 'assets/facebook/fb-3.mp4',
      url: 'https://www.facebook.com/Impeccur.Barber/videos/2840383449653118/',
      focus: '50% 50%'
    }
  ];

  /* Metadatos y textos de cada red (pestañas, CTA, nota y visor). */
  var NETWORKS = {
    instagram: {
      name: 'Instagram', handle: '@impeccur',
      url: 'https://www.instagram.com/impeccur/',
      cta: 'Seguir en Instagram', link: 'Ver en Instagram', badge: 'Instagram',
      kicker: 'Instagram · @impeccur',
      sub: 'Lo último de @impeccur en Instagram. Pulsa un vídeo para verlo aquí mismo.',
      note: 'reels publicados por <a href="https://www.instagram.com/impeccur/" target="_blank" rel="noopener">@impeccur</a> en Instagram. Se reproducen en esta demo desde el navegador; el enlace de cada tarjeta abre la publicación original en Instagram.',
      modalNote: 'Vídeo publicado por @impeccur en Instagram. Se reproduce desde una copia local en alta calidad para que la demo funcione sin depender de la carga de Instagram.'
    },
    tiktok: {
      name: 'TikTok', handle: '@impeccur',
      url: 'https://www.tiktok.com/@impeccur',
      cta: 'Seguir en TikTok', link: 'Ver en TikTok', badge: 'TikTok',
      kicker: 'TikTok · @impeccur',
      sub: 'Vídeos cortos de la barbería en TikTok. Pulsa uno para verlo aquí mismo.',
      note: 'vídeos publicados por <a href="https://www.tiktok.com/@impeccur" target="_blank" rel="noopener">@impeccur</a> en TikTok (919 seguidores · 5.448 me gusta). Se reproducen en esta demo desde el navegador; el enlace de cada tarjeta abre la publicación original en TikTok.',
      modalNote: 'Vídeo publicado por @impeccur en TikTok. Se reproduce desde una copia local para que la demo funcione sin depender de la carga de TikTok.'
    },
    facebook: {
      name: 'Facebook', handle: 'Impeccur Barber',
      url: 'https://www.facebook.com/Impeccur.Barber',
      cta: 'Seguir en Facebook', link: 'Ver en Facebook', badge: 'Facebook',
      kicker: 'Facebook · Impeccur Barber',
      sub: 'Los cortes que subimos a Facebook. Pulsa un vídeo para verlo aquí mismo.',
      note: 'vídeos publicados por <a href="https://www.facebook.com/Impeccur.Barber" target="_blank" rel="noopener">Impeccur Barber</a> en Facebook (1.600 seguidores). Se reproducen en esta demo desde el navegador; el enlace de cada tarjeta abre la publicación original en Facebook.',
      modalNote: 'Vídeo publicado por Impeccur Barber en Facebook. Se reproduce desde una copia local para que la demo funcione sin depender de la carga de Facebook.'
    }
  };
  var NET_ORDER = ['instagram', 'tiktok', 'facebook'];
  var BY_NET = {};
  NET_ORDER.forEach(function(k){
    BY_NET[k] = POSTS.filter(function(p){ return p.network === k; });
  });
  var REELS = BY_NET.instagram; // compatibilidad: hero y API histórica
  IMP.reels = REELS;

  var HERO_MS = 9000;
  var ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM17 13H7v-2h10v2zm0-3H7V8h10v2z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.59c.27 0 .53.04.78.12V9.77a5.7 5.7 0 0 0-.78-.05 5.68 5.68 0 1 0 5.68 5.68V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.34 4.34 0 0 1-3.24-1.48z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.5-3.91 3.77-3.91 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.45 2.9h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94z"/></svg>'
  };
  NETWORKS.instagram.icon = ICON.ig;
  NETWORKS.tiktok.icon = ICON.tiktok;
  NETWORKS.facebook.icon = ICON.fb;

  function $(id){ return document.getElementById(id); }
  function esc(s){
    return String(s==null?'':s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function shuffle(a){
    for(var i=a.length-1;i>0;i--){
      var j=Math.floor(Math.random()*(i+1)), t=a[i];
      a[i]=a[j]; a[j]=t;
    }
    return a;
  }
  function nfmt(n, one, many){
    return n+' '+(n===1?one:many);
  }
  function thousands(n){
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function prefersReduced(){
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------------- Hero: carrusel aleatorio de reels (fondo, sin controles) ---------------- */
  function initHero(){
    var hero = document.querySelector('.hero');
    var media = $('hero-media');
    if(!hero || !media || !REELS.length) return;

    var reduce = prefersReduced();
    var order = shuffle(REELS.map(function(_,i){ return i; }));
    var N = order.length;
    var layers = [];
    for(var k = 0; k < 2; k++){
      var v = document.createElement('video');
      v.className = 'hero-video';
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted',''); v.setAttribute('playsinline',''); v.setAttribute('webkit-playsinline','');
      v.setAttribute('aria-hidden','true'); v.setAttribute('tabindex','-1');
      media.appendChild(v);
      layers.push(v);
    }

    var active = 0, idx = 0, paused = reduce, offscreen = false, held = false, timer = null;
    function itemAt(pos){ return REELS[order[pos]]; }

    function loadLayer(layer, pos){
      var r = itemAt(pos);
      layer.poster = r.heroPoster;
      layer.setAttribute('data-pos', String(pos));
      if(layer.getAttribute('src') !== r.hero){
        layer.setAttribute('src', r.hero);
        layer.load();
      }
    }
    function playLayer(layer){
      if(paused || held) return;
      var p = layer.play();
      if(p && p.catch) p.catch(function(){});
    }
    function clearTimer(){
      if(timer){ clearTimeout(timer); timer = null; }
    }
    function pauseAll(){
      clearTimer();
      for(var i = 0; i < layers.length; i++) layers[i].pause();
    }
    function schedule(){
      clearTimer();
      if(paused || held || N < 2) return;
      timer = setTimeout(function(){
        timer = null;
        go(idx + 1);
      }, HERO_MS);
    }
    function go(pos){
      pos = ((pos % N) + N) % N;
      if(pos === idx){
        try{ layers[active].currentTime = 0; }catch(e){}
        playLayer(layers[active]);
        schedule();
        return;
      }
      pauseAll();
      var nextIdx = 1 - active, next = layers[nextIdx], cur = layers[active];
      cur.classList.remove('active');
      loadLayer(next, pos);
      next.classList.add('active');
      active = nextIdx; idx = pos;
      playLayer(next);
      schedule();
      var following = (idx + 1) % N;
      if(following !== idx) loadLayer(layers[1 - active], following);
    }
    function applyHold(){
      held = offscreen || !!document.hidden;
      if(held){ pauseAll(); }
      else if(!paused){ playLayer(layers[active]); schedule(); }
    }
    function setPaused(p){
      paused = !!p;
      if(paused){ pauseAll(); }
      else { playLayer(layers[active]); schedule(); }
    }

    // Arranque: capa 0 visible, capa 1 precargando el siguiente
    var first = layers[0];
    loadLayer(first, 0);
    first.classList.add('active');
    if(N > 1) loadLayer(layers[1], 1);
    playLayer(first);
    schedule();

    layers[0].addEventListener('playing', function(){ media.classList.add('has-video'); });
    layers[1].addEventListener('playing', function(){ media.classList.add('has-video'); });

    if('IntersectionObserver' in window){
      new IntersectionObserver(function(entries){
        offscreen = !entries[0].isIntersecting;
        applyHold();
      }, {threshold: .05}).observe(hero);
    }
    document.addEventListener('visibilitychange', applyHold);

    IMP.hero = {
      duration: HERO_MS,
      order: order.slice(),
      current: function(){ return { index: idx, reel: itemAt(idx), src: layers[active].getAttribute('src') }; },
      next: function(){ go(idx + 1); },
      prev: function(){ go(idx - 1); },
      setPaused: setPaused,
      isPaused: function(){ return paused; }
    };
  }

  /* ---------------- Redes sociales: pestañas, rejilla y animación de la máquina ---------------- */
  var activeNetwork = 'instagram';
  var cutTimer = null;

  function listFor(key){ return BY_NET[key] || []; }

  function metaHtml(r){
    if(r.network === 'instagram'){
      return '<span class="ic" title="Me gusta en Instagram">'+ICON.heart+esc(r.likes)+'</span>'+
        '<span class="ic" title="Comentarios en Instagram">'+ICON.comment+esc(r.comments)+'</span>';
    }
    if(r.network === 'tiktok'){
      return '<span class="ic" title="Visualizaciones en TikTok">'+ICON.play+esc(thousands(r.views))+' visualizaciones</span>';
    }
    return '<span class="ic" title="Publicado en Facebook">'+ICON.fb+'Publicado en Facebook</span>';
  }

  function cardHtml(r, i){
    var n = NETWORKS[r.network];
    return '<article class="ig-card soc-card" data-network="'+esc(r.network)+'" data-post="'+esc(r.id)+'">'+
      '<button type="button" class="ig-thumb" data-ig-open="'+i+'" aria-label="Ver vídeo: '+esc(r.title)+'">'+
        '<img src="'+esc(r.poster)+'" alt="" loading="lazy" decoding="async" style="object-position:'+esc(r.focus)+'">'+
        '<span class="ig-badge">'+n.icon+esc(n.badge)+'</span>'+
        '<span class="ig-play" aria-hidden="true">'+ICON.play+'</span>'+
        '<span class="ig-duration">'+esc(r.duration)+'</span>'+
      '</button>'+
      '<div class="ig-info">'+
        '<h3>'+esc(r.title)+'</h3>'+
        '<p class="ig-caption">'+esc(r.caption)+'</p>'+
        '<div class="ig-meta">'+metaHtml(r)+'</div>'+
        '<a class="ig-link" href="'+esc(r.url)+'" target="_blank" rel="noopener">'+esc(n.link)+' ↗</a>'+
      '</div>'+
    '</article>';
  }

  function renderGrid(key, animateIn){
    var grid = $('ig-grid');
    if(!grid) return;
    var list = listFor(key), html = '';
    for(var i = 0; i < list.length; i++) html += cardHtml(list[i], i);
    grid.innerHTML = html;
    grid.setAttribute('data-network', key);
    grid.setAttribute('data-count', String(list.length));
    grid.classList.remove('soc-enter');
    if(animateIn && !prefersReduced()){
      void grid.offsetWidth;
      grid.classList.add('soc-enter');
    }
  }

  function setChrome(key){
    var n = NETWORKS[key], list = listFor(key);
    var tabs = document.querySelectorAll('.soc-tab');
    for(var i = 0; i < tabs.length; i++){
      var on = tabs[i].getAttribute('data-network') === key;
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[i].tabIndex = on ? 0 : -1;
    }
    var panel = $('soc-panel');
    if(panel) panel.setAttribute('aria-labelledby', 'soc-tab-' + key);
    var sub = $('soc-sub');
    if(sub) sub.textContent = n.sub;
    var follow = $('soc-follow');
    if(follow){ follow.href = n.url; follow.textContent = n.cta + ' ↗'; }
    var note = $('soc-note');
    if(note) note.innerHTML = '<span id="soc-count">'+list.length+'</span> ' + n.note;
  }

  /* Animación sutil al cambiar de red: una máquina de afeitar recorre la línea de las pestañas. */
  function playCut(){
    var wrap = document.querySelector('.soc-tabs-wrap');
    if(!wrap || prefersReduced()) return;
    if(cutTimer){ clearTimeout(cutTimer); cutTimer = null; }
    wrap.classList.remove('is-cutting');
    void wrap.offsetWidth;
    wrap.classList.add('is-cutting');
    cutTimer = setTimeout(function(){
      wrap.classList.remove('is-cutting');
      cutTimer = null;
    }, 880);
  }

  function showNetwork(key, opts){
    opts = opts || {};
    if(!NETWORKS[key]) return;
    if(!Object.prototype.hasOwnProperty.call(BY_NET, key)) return;
    var changed = key !== activeNetwork;
    activeNetwork = key;
    setChrome(key);
    renderGrid(key, changed && opts.animate !== false);
    if(changed && opts.animate !== false) playCut();
    if(opts.focus){
      var tab = $('soc-tab-' + key);
      if(tab){ try{ tab.focus({preventScroll:true}); }catch(e){ tab.focus(); } }
    }
  }

  function initSocial(){
    var grid = $('ig-grid');
    if(!grid) return;
    renderGrid(activeNetwork, false);
    grid.addEventListener('click', function(e){
      var b = e.target && e.target.closest ? e.target.closest('[data-ig-open]') : null;
      if(!b) return;
      openLightbox(parseInt(b.getAttribute('data-ig-open'), 10));
    });

    var tablist = $('soc-tabs');
    if(!tablist) return;
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('.soc-tab'));
    tablist.addEventListener('click', function(e){
      var b = e.target && e.target.closest ? e.target.closest('.soc-tab') : null;
      if(!b) return;
      showNetwork(b.getAttribute('data-network'), {animate:true});
    });
    tablist.addEventListener('keydown', function(e){
      var t = e.target && e.target.closest ? e.target.closest('.soc-tab') : null;
      if(!t) return;
      var idx = tabs.indexOf(t), next = -1;
      if(e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if(e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if(e.key === 'Home') next = 0;
      else if(e.key === 'End') next = tabs.length - 1;
      else return;
      e.preventDefault();
      var key = tabs[next].getAttribute('data-network');
      if(key !== activeNetwork) showNetwork(key, {animate:true, focus:true});
      else { try{ tabs[next].focus(); }catch(err){} }
    });
  }

  /* ---------------- Visor de vídeos (lightbox, común a las tres redes) ---------------- */
  var modalOpen = false, modalIdx = 0, lastFocus = null;
  var uiTimer = null, rafId = 0;
  function modalList(){ return listFor(activeNetwork); }
  function modalItem(){ return modalList()[modalIdx]; }
  function fmtTime(sec){
    if(!isFinite(sec) || sec < 0) return '0:00';
    var s = Math.floor(sec % 60), m = Math.floor(sec / 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function statsText(r){
    if(r.network === 'instagram'){
      return r.duration+' · '+nfmt(r.likes,'me gusta','me gusta')+' · '+nfmt(r.comments,'comentario','comentarios');
    }
    if(r.network === 'tiktok'){
      return r.duration+' · '+thousands(r.views)+' visualizaciones · @impeccur';
    }
    return r.duration+' · Publicado en Facebook';
  }
  function syncVideoUi(){
    var video = $('ig-video'), play = $('ig-vplay'), mute = $('ig-vmute');
    if(!video || !play) return;
    var playing = !video.paused && !video.ended;
    play.innerHTML = playing ? ICON.pause : ICON.play;
    play.setAttribute('aria-label', playing ? 'Pausar vídeo' : 'Reproducir vídeo');
    play.setAttribute('title', playing ? 'Pausar' : 'Reproducir');
    if(mute){
      var muted = video.muted || video.volume === 0;
      mute.innerHTML = muted ? ICON.mute : ICON.vol;
      mute.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar vídeo');
      mute.setAttribute('title', muted ? 'Activar sonido' : 'Silenciar');
    }
    var player = $('ig-player');
    if(player && player.classList) player.classList.toggle('is-paused', !playing);
  }
  function updateSeek(){
    var video = $('ig-video'), seek = $('ig-vseek');
    if(!video || !seek) return;
    var d = video.duration;
    var ratio = (isFinite(d) && d > 0) ? Math.min(1, Math.max(0, video.currentTime / d)) : 0;
    var pct = (ratio * 100).toFixed(2) + '%';
    if(document.activeElement !== seek){
      seek.value = String(Math.round(ratio * 1000));
      seek.style.setProperty('--p', pct);
    }
    seek.setAttribute('aria-valuetext', fmtTime(video.currentTime) + ' de ' + fmtTime(d));
  }
  function stopTick(){
    if(rafId){ cancelAnimationFrame(rafId); rafId = 0; }
  }
  function tick(){
    rafId = 0;
    if(!modalOpen) return;
    var video = $('ig-video');
    if(!video) return;
    updateSeek();
    if(!video.paused && !video.ended) rafId = requestAnimationFrame(tick);
  }
  function startTick(){
    stopTick();
    rafId = requestAnimationFrame(tick);
  }
  function showVideoUi(autoHide){
    var player = $('ig-player');
    if(!player) return;
    player.classList.add('show-ui');
    if(uiTimer){ clearTimeout(uiTimer); uiTimer = null; }
    var video = $('ig-video');
    if(autoHide !== false && video && !video.paused && !video.ended){
      uiTimer = setTimeout(function(){
        uiTimer = null;
        var ui = $('ig-video-ui'), active = document.activeElement;
        if(ui && active && ui.contains(active)) return;
        var cur = $('ig-player');
        if(cur && !modalOpen) return;
        if(video && (video.paused || video.ended)) return;
        if(cur) cur.classList.remove('show-ui');
      }, 2400);
    }
  }
  function togglePlay(){
    var video = $('ig-video');
    if(!video || !video.src) return;
    if(video.paused || video.ended){
      var p = video.play();
      if(p && p.catch) p.catch(function(){});
    } else {
      video.pause();
    }
  }
  function toggleMute(){
    var r = modalItem();
    if(r && r.silent) return;
    var video = $('ig-video');
    if(!video) return;
    video.muted = !video.muted;
    if(!video.muted && video.volume === 0) video.volume = 1;
    syncVideoUi();
    showVideoUi();
  }
  function openLightbox(i){
    var modal = $('ig-modal'), video = $('ig-video');
    if(!modal || !video) return;
    var list = modalList();
    if(!list.length) return;
    var wasOpen = modalOpen;
    modalIdx = ((i % list.length) + list.length) % list.length;
    var r = list[modalIdx], n = NETWORKS[r.network];
    if(!wasOpen) lastFocus = document.activeElement;
    modalOpen = true;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden','false');
    var panel = modal.querySelector('.ig-modal-panel');
    if(panel && panel.classList) panel.classList.toggle('is-landscape', !!r.landscape);
    document.body.classList.add('ig-lock');
    $('ig-modal-kicker').textContent = n.kicker;
    $('ig-modal-title').textContent = r.title;
    $('ig-modal-desc').textContent = r.desc;
    $('ig-modal-caption').textContent = r.caption;
    $('ig-modal-meta').textContent = statsText(r);
    $('ig-modal-note').textContent = n.modalNote;
    var link = $('ig-modal-link');
    link.href = r.url;
    link.textContent = n.link + ' ↗';
    $('ig-modal-index').textContent = (modalIdx + 1) + ' / ' + list.length;

    stopTick();
    if(uiTimer){ clearTimeout(uiTimer); uiTimer = null; }
    var player = $('ig-player');
    if(player){
      player.classList.remove('show-ui');
      player.classList.toggle('is-silent', !!r.silent);
    }
    video.pause();
    video.muted = !!r.silent; // los clips de Facebook son solo vídeo
    video.poster = r.poster;
    video.preload = 'auto';
    video.src = r.video;
    try{ video.currentTime = 0; }catch(e){}
    var seek = $('ig-vseek');
    if(seek){ seek.value = '0'; seek.style.setProperty('--p', '0%'); }
    syncVideoUi();
    var p = video.play();
    if(p && p.catch) p.catch(function(){
      // Si el navegador bloquea el autoplay con sonido, arrancamos silenciado.
      if(video.paused){
        video.muted = true;
        syncVideoUi();
        var p2 = video.play();
        if(p2 && p2.catch) p2.catch(function(){});
      }
    });
    if(!wasOpen){
      var closeBtn = modal.querySelector('.ig-modal-close');
      if(closeBtn) setTimeout(function(){ try{ closeBtn.focus({preventScroll:true}); }catch(e){ closeBtn.focus(); } }, 30);
    }
  }
  function closeLightbox(){
    if(!modalOpen) return;
    var modal = $('ig-modal'), video = $('ig-video'), player = $('ig-player');
    modalOpen = false;
    if(uiTimer){ clearTimeout(uiTimer); uiTimer = null; }
    stopTick();
    if(video){ video.pause(); video.removeAttribute('src'); video.removeAttribute('poster'); try{ video.load(); }catch(e){} }
    if(player){ player.classList.remove('show-ui'); player.classList.remove('is-silent'); }
    var seek = $('ig-vseek');
    if(seek){ seek.value = '0'; seek.style.setProperty('--p', '0%'); }
    syncVideoUi();
    if(modal){ modal.classList.remove('open'); modal.setAttribute('aria-hidden','true'); }
    document.body.classList.remove('ig-lock');
    if(lastFocus && lastFocus.focus){ try{ lastFocus.focus({preventScroll:true}); }catch(e){ lastFocus.focus(); } }
  }
  function initLightbox(){
    var modal = $('ig-modal');
    if(!modal) return;
    modal.addEventListener('click', function(e){
      var t = e.target;
      if(t && t.closest && t.closest('[data-ig-close]')){ closeLightbox(); }
    });
    var prev = $('ig-modal-prev'), next = $('ig-modal-next'), close = $('ig-modal-close');
    if(prev) prev.addEventListener('click', function(){ openLightbox(modalIdx - 1); });
    if(next) next.addEventListener('click', function(){ openLightbox(modalIdx + 1); });
    if(close) close.addEventListener('click', closeLightbox);

    var video = $('ig-video'), player = $('ig-player'), ui = $('ig-video-ui');
    var playBtn = $('ig-vplay'), muteBtn = $('ig-vmute'), seek = $('ig-vseek');
    if(video){
      video.addEventListener('click', togglePlay);
      video.addEventListener('play', function(){ syncVideoUi(); startTick(); showVideoUi(true); });
      video.addEventListener('playing', function(){ syncVideoUi(); startTick(); });
      video.addEventListener('pause', function(){
        syncVideoUi(); stopTick(); updateSeek();
        if(modalOpen && video.paused && !video.ended) showVideoUi(false);
      });
      video.addEventListener('ended', function(){ syncVideoUi(); stopTick(); updateSeek(); showVideoUi(false); });
      video.addEventListener('timeupdate', updateSeek);
      video.addEventListener('seeked', updateSeek);
      video.addEventListener('loadedmetadata', function(){ updateSeek(); syncVideoUi(); });
      video.addEventListener('volumechange', syncVideoUi);
    }
    if(playBtn) playBtn.addEventListener('click', togglePlay);
    if(muteBtn) muteBtn.addEventListener('click', toggleMute);
    if(seek){
      seek.addEventListener('input', function(){
        var v = $('ig-video');
        if(!v || !isFinite(v.duration) || v.duration <= 0) return;
        var ratio = Math.max(0, Math.min(1, Number(seek.value) / 1000));
        try{ v.currentTime = ratio * v.duration; }catch(e){}
        seek.style.setProperty('--p', (ratio * 100).toFixed(2) + '%');
        seek.setAttribute('aria-valuetext', fmtTime(ratio * v.duration) + ' de ' + fmtTime(v.duration));
      });
    }
    if(player){
      var wake = function(){ if(modalOpen) showVideoUi(true); };
      player.addEventListener('pointermove', wake);
      player.addEventListener('pointerdown', wake);
      player.addEventListener('mouseenter', wake);
      player.addEventListener('focusin', function(){ showVideoUi(false); });
      player.addEventListener('focusout', function(e){
        if(e.relatedTarget && player.contains(e.relatedTarget)) return;
        var v = $('ig-video');
        if(modalOpen && v && !v.paused && !v.ended) showVideoUi(true);
      });
    }

    document.addEventListener('keydown', function(e){
      if(!modalOpen) return;
      if(e.key === 'Escape'){ e.preventDefault(); closeLightbox(); return; }
      if(e.key === 'Tab'){ showVideoUi(false); return; }
      var t = e.target;
      var tag = (t && t.tagName) || '';
      var inUi = !!(ui && t && ui.contains && ui.contains(t));
      if(e.key === ' ' || e.key === 'Spacebar' || e.key === 'k' || e.key === 'K'){
        if(inUi || tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault(); togglePlay(); return;
      }
      if(e.key === 'm' || e.key === 'M'){
        if(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        toggleMute(); return;
      }
      if(inUi || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if(e.key === 'ArrowLeft'){ e.preventDefault(); openLightbox(modalIdx - 1); }
      else if(e.key === 'ArrowRight'){ e.preventDefault(); openLightbox(modalIdx + 1); }
    });
  }

  IMP.ig = {
    open: openLightbox,
    close: closeLightbox,
    next: function(){ openLightbox(modalIdx + 1); },
    prev: function(){ openLightbox(modalIdx - 1); },
    isOpen: function(){ return modalOpen; }
  };
  IMP.social = {
    posts: POSTS,
    networks: NETWORKS,
    order: NET_ORDER.slice(),
    list: listFor,
    active: function(){ return activeNetwork; },
    show: function(key){ showNetwork(key, {animate:true}); },
    open: openLightbox,
    close: closeLightbox
  };

  function init(){
    initHero();
    initSocial();
    initLightbox();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
