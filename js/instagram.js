window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP;

  /* Reels publicados por @impeccur en Instagram.
     - hero: clip corto 16:9 sin audio para el fondo del hero.
     - video: reel completo (versión local ligera) para el reproductor de la sección.
     - poster: miniatura original del reel.
     Los datos (título, likes, comentarios, duración) son una foto fija de la demo. */
  var REELS = [
    {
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
    }
  ];
  IMP.reels = REELS;

  var PROFILE = 'https://www.instagram.com/impeccur/';
  var HERO_MS = 9000;
  var ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18zM17 13H7v-2h10v2zm0-3H7V8h10v2z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>'
  };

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

  /* ---------------- Hero: carrusel aleatorio de reels (fondo, sin controles) ---------------- */
  function initHero(){
    var hero = document.querySelector('.hero');
    var media = $('hero-media');
    if(!hero || !media || !REELS.length) return;

    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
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

  /* ---------------- Sección Instagram ---------------- */
  function initGallery(){
    var grid = $('ig-grid');
    if(!grid || !REELS.length) return;
    var html = '';
    for(var i=0;i<REELS.length;i++){
      var r = REELS[i];
      html += '<article class="ig-card">'+
        '<button type="button" class="ig-thumb" data-ig-open="'+i+'" aria-label="Ver vídeo: '+esc(r.title)+'">'+
          '<img src="'+esc(r.poster)+'" alt="" loading="lazy" decoding="async" style="object-position:'+esc(r.focus)+'">'+
          '<span class="ig-badge">'+ICON.ig+' Reel</span>'+
          '<span class="ig-play" aria-hidden="true">'+ICON.play+'</span>'+
          '<span class="ig-duration">'+esc(r.duration)+'</span>'+
        '</button>'+
        '<div class="ig-info">'+
          '<h3>'+esc(r.title)+'</h3>'+
          '<p class="ig-caption">'+esc(r.caption)+'</p>'+
          '<div class="ig-meta">'+
            '<span class="ic" title="Me gusta en Instagram">'+ICON.heart+esc(r.likes)+'</span>'+
            '<span class="ic" title="Comentarios en Instagram">'+ICON.comment+esc(r.comments)+'</span>'+
          '</div>'+
          '<a class="ig-link" href="'+esc(r.url)+'" target="_blank" rel="noopener">Ver en Instagram ↗</a>'+
        '</div>'+
      '</article>';
    }
    grid.innerHTML = html;

    var igCount = $('ig-count');
    if(igCount) igCount.textContent = String(REELS.length);
    grid.addEventListener('click', function(e){
      var b = e.target && e.target.closest ? e.target.closest('[data-ig-open]') : null;
      if(!b) return;
      openLightbox(parseInt(b.getAttribute('data-ig-open'),10));
    });
  }

  /* ---------------- Visor de reels (lightbox) ---------------- */
  var modalOpen = false, modalIdx = 0, lastFocus = null;
  var uiTimer = null, rafId = 0;
  function statsText(r){
    return r.duration+' · '+nfmt(r.likes,'me gusta','me gusta')+' · '+nfmt(r.comments,'comentario','comentarios');
  }
  function fmtTime(sec){
    if(!isFinite(sec) || sec < 0) return '0:00';
    var s = Math.floor(sec % 60), m = Math.floor(sec / 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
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
    var wasOpen = modalOpen;
    modalIdx = ((i % REELS.length) + REELS.length) % REELS.length;
    var r = REELS[modalIdx];
    if(!wasOpen) lastFocus = document.activeElement;
    modalOpen = true;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden','false');
    var panel = modal.querySelector('.ig-modal-panel');
    if(panel && panel.classList) panel.classList.toggle('is-landscape', !!r.landscape);
    document.body.classList.add('ig-lock');
    $('ig-modal-title').textContent = r.title;
    $('ig-modal-desc').textContent = r.desc;
    $('ig-modal-caption').textContent = r.caption;
    $('ig-modal-meta').textContent = statsText(r);
    $('ig-modal-link').href = r.url;
    $('ig-modal-index').textContent = (modalIdx+1)+' / '+REELS.length;

    stopTick();
    if(uiTimer){ clearTimeout(uiTimer); uiTimer = null; }
    var player = $('ig-player');
    if(player) player.classList.remove('show-ui');
    video.pause();
    video.muted = false;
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
    if(player) player.classList.remove('show-ui');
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
    if(prev) prev.addEventListener('click', function(){ openLightbox(modalIdx-1); });
    if(next) next.addEventListener('click', function(){ openLightbox(modalIdx+1); });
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
      if(e.key === 'ArrowLeft'){ e.preventDefault(); openLightbox(modalIdx-1); }
      else if(e.key === 'ArrowRight'){ e.preventDefault(); openLightbox(modalIdx+1); }
    });
  }

  IMP.ig = {
    open: openLightbox,
    close: closeLightbox,
    next: function(){ openLightbox(modalIdx+1); },
    prev: function(){ openLightbox(modalIdx-1); },
    isOpen: function(){ return modalOpen; }
  };

  function init(){
    initHero();
    initGallery();
    initLightbox();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
