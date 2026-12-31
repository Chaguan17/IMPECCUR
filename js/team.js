window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store;
  var DAYS = 14;
  var REF_SVC = 'corte'; // duración de referencia (35 min) para la disponibilidad
  var state = { barber: null, date: null };
  var grid = null, panel = null;

  function $(id){ return document.getElementById(id); }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function cap(s){ s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function barberById(id){
    var list = S.BARBERS;
    for(var i = 0; i < list.length; i++) if(list[i].id === id) return list[i];
    return null;
  }
  function ratingLabel(barberId){
    try{
      if(IMP.reviews && IMP.reviews.summary) return IMP.reviews.summary(barberId).ratingLabel;
    }catch(e){}
    return '5,0';
  }
  function initialOf(b){ return b && b.name ? b.name.charAt(0).toUpperCase() : '?'; }
  function freeSlots(date, barberId){
    if(!date || !barberId) return [];
    var slots = S.slotsFor(date, barberId, REF_SVC);
    var out = [];
    for(var i = 0; i < slots.length; i++) if(slots[i].status === 'free') out.push(slots[i]);
    return out;
  }
  function countLabel(n){
    if(n <= 0) return 'Completo';
    return n === 1 ? '1 hueco' : n + ' huecos';
  }
  function dayParts(date, index){
    var dt = new Date(date + 'T12:00:00Z');
    var dow = cap(new Intl.DateTimeFormat('es-ES', {weekday:'short', timeZone:'UTC'}).format(dt)).replace(/\.$/, '');
    var mon = cap(new Intl.DateTimeFormat('es-ES', {month:'short', timeZone:'UTC'}).format(dt)).replace(/\.$/, '');
    var top = index === 0 ? 'Hoy' : (index === 1 ? 'Mañana' : dow);
    return { top: top, num: String(dt.getUTCDate()), month: mon };
  }
  function buildDays(barberId){
    var t0 = S.today(), days = [];
    for(var i = 0; i < DAYS; i++){
      var d = S.addDays(t0, i);
      var free = freeSlots(d, barberId);
      days.push({ date: d, index: i, free: free, count: free.length });
    }
    return days;
  }
  function nextSlot(barberId){
    var t0 = S.today();
    for(var i = 0; i < DAYS; i++){
      var d = S.addDays(t0, i);
      var free = freeSlots(d, barberId);
      if(free.length) return { date: d, time: free[0].time, count: free.length };
    }
    return null;
  }

  function cardFor(barberId){
    if(!grid) return null;
    var cards = grid.querySelectorAll('[data-team-barber]');
    for(var i = 0; i < cards.length; i++){
      if(cards[i].getAttribute('data-team-barber') === barberId) return cards[i];
    }
    return null;
  }
  function refreshCards(){
    if(!grid) return;
    var cards = grid.querySelectorAll('[data-team-barber]');
    for(var i = 0; i < cards.length; i++){
      var card = cards[i];
      var id = card.getAttribute('data-team-barber');
      var out = card.querySelector('[data-team-next]');
      if(out){
        var next = nextSlot(id);
        out.textContent = next
          ? 'Próximo hueco · ' + S.dayLabel(next.date) + ' ' + next.time
          : 'Sin huecos en los próximos ' + DAYS + ' días';
      }
      var open = state.barber === id && panel && !panel.hidden;
      card.classList.toggle('is-open', !!open);
      card.setAttribute('aria-expanded', open ? 'true' : 'false');
      var badge = card.querySelector('[data-team-badge]');
      if(badge) badge.textContent = open ? 'Ocultar' : 'Ver huecos';
    }
  }

  function renderSlots(){
    var slotsEl = panel.querySelector('#team-slots');
    var titleEl = panel.querySelector('#team-slots-title');
    if(!slotsEl) return;
    var free = freeSlots(state.date, state.barber);
    if(titleEl){
      titleEl.textContent = state.date ? S.dayLabel(state.date) : 'Elige un día';
    }
    if(!free.length){
      slotsEl.innerHTML = '<p class="team-empty">No quedan huecos libres este día. Prueba con otra fecha.</p>';
      return;
    }
    var html = '';
    for(var i = 0; i < free.length; i++){
      var t = free[i].time;
      html += '<button type="button" class="team-slot" data-team-time="' + esc(t) + '" aria-label="Reservar a las ' + esc(t) + '">' + esc(t) + '</button>';
    }
    slotsEl.innerHTML = html;
  }

  function renderPanel(){
    var b = barberById(state.barber);
    if(!panel || !b) return;
    var days = buildDays(state.barber);
    var cur = null;
    for(var i = 0; i < days.length; i++){
      if(days[i].date === state.date && days[i].count > 0){ cur = days[i]; break; }
    }
    if(!cur){
      for(var j = 0; j < days.length; j++){
        if(days[j].count > 0){ cur = days[j]; break; }
      }
      state.date = cur ? cur.date : null;
    }
    var daysHtml = '';
    for(var k = 0; k < days.length; k++){
      var d = days[k], parts = dayParts(d.date, d.index);
      var active = d.date === state.date;
      var aria = parts.top + ' ' + parts.num + ' ' + parts.month + ': ' + countLabel(d.count);
      daysHtml += '<button type="button" class="team-day' + (active ? ' is-active' : '') + '" data-team-date="' + esc(d.date) + '"' +
        (d.count ? '' : ' disabled') + ' aria-pressed="' + (active ? 'true' : 'false') + '" aria-label="' + esc(aria) + '">' +
        '<span class="team-day-top">' + esc(parts.top) + '</span>' +
        '<span class="team-day-num">' + esc(parts.num) + '</span>' +
        '<span class="team-day-month">' + esc(parts.month) + '</span>' +
        '<span class="team-day-free">' + esc(countLabel(d.count)) + '</span>' +
      '</button>';
    }

    panel.innerHTML =
      '<div class="team-avail-in">' +
        '<div class="team-avail-head">' +
          '<div class="team-avail-who">' +
            '<span class="team-av" aria-hidden="true">' + esc(initialOf(b)) + '</span>' +
            '<div>' +
              '<h3>Agenda de ' + esc(b.name) + '</h3>' +
              '<p>' + esc(b.role) + ' · ' + esc(ratingLabel(b.id)) + ' ★ · próximos ' + DAYS + ' días</p>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="team-close" data-team-close aria-label="Cerrar disponibilidad">✕</button>' +
        '</div>' +
        '<div class="team-days" role="group" aria-label="Fechas disponibles de ' + esc(b.name) + '">' + daysHtml + '</div>' +
        '<div class="team-slots-head">' +
          '<b id="team-slots-title">Elige un día</b>' +
          '<span>Huecos libres · corte 35 min</span>' +
        '</div>' +
        '<div class="team-slots" id="team-slots"></div>' +
        '<p class="team-avail-note">Huecos libres para un corte de 35 min. Pulsa una hora para reservar con ' + esc(b.name) + '; después eliges el servicio y pagas en la demo.</p>' +
      '</div>';
    renderSlots();
  }

  function openPanel(barberId){
    var b = barberById(barberId);
    if(!b || !panel) return;
    if(state.barber === barberId && !panel.hidden){ closePanel(); return; }
    state.barber = barberId;
    state.date = null;
    panel.setAttribute('aria-label', 'Disponibilidad de ' + b.name);
    renderPanel();
    panel.hidden = false;
    refreshCards();
    // En móvil el panel puede quedar fuera de pantalla: lo acercamos sin dar saltos.
    try{
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      panel.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }catch(e){}
  }

  function closePanel(refocus){
    if(!panel || panel.hidden) return;
    var prev = state.barber;
    panel.hidden = true;
    state.barber = null;
    state.date = null;
    if(panel) panel.innerHTML = '';
    refreshCards();
    if(refocus && prev){
      var card = cardFor(prev);
      if(card) try{ card.focus({preventScroll:true}); }catch(e){ card.focus(); }
    }
  }

  function selectDate(date){
    state.date = date;
    var days = panel.querySelectorAll('[data-team-date]');
    for(var i = 0; i < days.length; i++){
      var on = days[i].getAttribute('data-team-date') === date;
      days[i].classList.toggle('is-active', on);
      days[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    renderSlots();
  }

  function bookSlot(time){
    if(!state.barber || !state.date || !time) return;
    if(IMP.book && IMP.book.open) IMP.book.open(null, state.barber, null, state.date, time);
  }

  function init(){
    grid = $('team-grid');
    panel = $('team-avail');
    if(!grid || !panel || !S || !S.BARBERS) return;

    grid.addEventListener('click', function(e){
      var card = e.target && e.target.closest ? e.target.closest('[data-team-barber]') : null;
      if(!card) return;
      openPanel(card.getAttribute('data-team-barber'));
    });
    panel.addEventListener('click', function(e){
      var t = e.target;
      if(!t || !t.closest) return;
      if(t.closest('[data-team-close]')){ closePanel(true); return; }
      var day = t.closest('[data-team-date]');
      if(day && !day.disabled){ selectDate(day.getAttribute('data-team-date')); return; }
      var slot = t.closest('[data-team-time]');
      if(slot){ bookSlot(slot.getAttribute('data-team-time')); }
    });
    panel.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ e.preventDefault(); closePanel(true); }
    });

    if(S.on){
      S.on(function(){
        refreshCards();
        if(state.barber && panel && !panel.hidden) renderPanel();
      });
    }

    refreshCards();
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  IMP.team = {
    days: DAYS,
    referenceService: REF_SVC,
    open: function(barberId){ openPanel(barberId); },
    close: function(){ closePanel(false); },
    get: function(){ return { barber: state.barber, date: state.date, open: !!(panel && !panel.hidden) }; }
  };
})();
