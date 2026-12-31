window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP;

  /* ════════════════════════════════════════════════════════════════════
     DIRECTO DE KICK
     Cambia CHANNEL por el canal que quieras mostrar (sin @ ni URL).
     Ejemplo: var CHANNEL = 'impeccur';
     - El vídeo usa el reproductor oficial: https://player.kick.com/CANAL
     - El chat usa la vista popout (solo chat): https://kick.com/popout/CANAL/chat
     ════════════════════════════════════════════════════════════════════ */
  var CHANNEL = 'edil354';

  /* Tamaño por defecto (grande) y presets en píxeles (ancho total, alto, ancho del chat).
     La sección no muestra controles: el tamaño solo se cambia desde la API IMP.stream. */
  var DEFAULTS = { w: 1120, h: 620, cw: 340 };
  var PRESETS = {
    small:  { w: 720,  h: 420, cw: 260 },
    medium: { w: 960,  h: 500, cw: 300 },
    large:  { w: 1120, h: 620, cw: 340 }
  };
  var LIMITS = {
    w:  { min: 640,  max: 1120 },
    h:  { min: 320,  max: 680 },
    cw: { min: 240,  max: 420 }
  };
  var KEY = 'impeccur_stream_v2';

  function $(id){ return document.getElementById(id); }
  function clamp(v, min, max){
    v = Number(v);
    if(!isFinite(v)) return min;
    return Math.max(min, Math.min(max, Math.round(v)));
  }
  function sanitize(s){
    s = s || {};
    return {
      w: clamp(s.w == null ? DEFAULTS.w : s.w, LIMITS.w.min, LIMITS.w.max),
      h: clamp(s.h == null ? DEFAULTS.h : s.h, LIMITS.h.min, LIMITS.h.max),
      cw: clamp(s.cw == null ? DEFAULTS.cw : s.cw, LIMITS.cw.min, LIMITS.cw.max)
    };
  }
  function load(){
    try{
      var raw = localStorage.getItem(KEY);
      if(raw) return sanitize(JSON.parse(raw));
    }catch(e){}
    return sanitize(DEFAULTS);
  }
  function save(state){
    try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){}
  }

  var state = load();

  /* Pinta el estado en la escena. Sin controles visibles en la página. */
  function apply(next, persist){
    var stage = $('stream-stage');
    if(!stage) return state;
    state = sanitize(next);
    stage.style.setProperty('--stream-w', state.w + 'px');
    stage.style.setProperty('--stream-h', state.h + 'px');
    stage.style.setProperty('--chat-w', state.cw + 'px');

    if(persist) save(state);
    return state;
  }

  /* Carga los dos iframes (solo vídeo + solo chat) apuntando al canal. */
  function initEmbed(){
    var slug = String(CHANNEL || '').replace(/^@/, '').trim();
    if(!slug) return;
    var link = $('stream-channel-link');
    var video = $('stream-video');
    var chat = $('stream-chat-frame');
    if(link) link.href = 'https://kick.com/' + encodeURIComponent(slug);
    if(video){
      video.title = 'Directo de ' + slug + ' en Kick';
      video.src = 'https://player.kick.com/' + encodeURIComponent(slug) + '?autoplay=true&muted=true';
      video.addEventListener('load', function(){ if(video.parentNode) video.parentNode.classList.add('is-loaded'); });
    }
    if(chat){
      chat.title = 'Chat del directo de ' + slug + ' en Kick';
      chat.src = 'https://kick.com/popout/' + encodeURIComponent(slug) + '/chat';
      chat.addEventListener('load', function(){ if(chat.parentNode) chat.parentNode.classList.add('is-loaded'); });
    }
    var names = document.querySelectorAll('[data-stream-channel]');
    for(var i = 0; i < names.length; i++) names[i].textContent = slug;
  }

  function init(){
    initEmbed();
    apply(state, false);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* API para ajustar el tamaño desde consola: IMP.stream.set(900, 500, 300) */
  IMP.stream = {
    channel: CHANNEL,
    presets: PRESETS,
    limits: LIMITS,
    defaults: DEFAULTS,
    get: function(){ return { w: state.w, h: state.h, cw: state.cw }; },
    set: function(w, h, cw){ apply({ w: w, h: h, cw: cw }, true); return { w: state.w, h: state.h, cw: state.cw }; },
    reset: function(){ apply(DEFAULTS, true); return { w: state.w, h: state.h, cw: state.cw }; }
  };
})();
