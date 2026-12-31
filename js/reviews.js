window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store;
  var AUTO_MS = 5500;
  var STAR_WORDS = {5:'Excelente', 4:'Muy bien', 3:'Correcto', 2:'Mejorable', 1:'Malo'};
  var serviceSelectFilled = false;
  var state = { filter: 'all', visible: false, hover: false, focus: false, reduce: false, timer: null };
  var els = {};

  function $(id){ return document.getElementById(id); }
  function esc(s){ return S && S.esc ? S.esc(s) : String(s == null ? '' : s); }
  function barberById(id){
    var list = S.BARBERS;
    for(var i = 0; i < list.length; i++) if(list[i].id === id) return list[i];
    return null;
  }
  function initialOf(name){ return String(name || '?').trim().charAt(0).toUpperCase() || '?'; }
  function starString(rating){
    var out = '';
    for(var i = 1; i <= 5; i++) out += i <= rating ? '★' : '<span class="off">★</span>';
    return out;
  }
  function ago(iso){
    var t = new Date(iso).getTime();
    if(isNaN(t)) return '';
    var d = Math.floor((Date.now() - t) / 86400000);
    if(d <= 0) return 'Hoy';
    if(d === 1) return 'Ayer';
    if(d < 30) return 'Hace ' + d + ' días';
    if(d < 365){
      var m = Math.floor(d / 30);
      return 'Hace ' + m + (m === 1 ? ' mes' : ' meses');
    }
    var y = Math.floor(d / 365);
    return 'Hace ' + y + (y === 1 ? ' año' : ' años');
  }
  function validateFilter(id){
    if(id === 'all') return 'all';
    return barberById(id) ? id : 'all';
  }

  /* ---------- tarjetas de calidad por barbero ---------- */
  function qualityHTML(){
    return S.BARBERS.map(function(b){
      var sum = S.reviewSummary(b.id);
      var pct = Math.max(0, Math.min(100, sum.rating / 5 * 100));
      var bars = sum.distribution.map(function(d){
        return '<span class="bq-bar-row">' +
          '<span class="bq-bar-k">' + d.stars + '★</span>' +
          '<span class="bq-bar"><i style="--w:' + d.pct + '%"></i></span>' +
          '<span class="bq-bar-v">' + d.pct + '%</span>' +
        '</span>';
      }).join('');
      var active = state.filter === b.id;
      return '<button type="button" class="bq' + (active ? ' is-active' : '') + '" data-bq="' + esc(b.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '" aria-label="Ver reseñas de ' + esc(b.name) + '">' +
        '<span class="bq-head">' +
          '<span class="bq-av" aria-hidden="true">' + esc(initialOf(b.name)) + '</span>' +
          '<span class="bq-who">' +
            '<span class="bq-role">' + esc(b.role) + '</span>' +
            '<span class="bq-name">' + esc(b.name) + '</span>' +
          '</span>' +
          '<span class="bq-score"><b>' + esc(sum.ratingLabel) + '</b><span class="bq-score-stars" aria-hidden="true">★★★★★</span></span>' +
        '</span>' +
        '<span class="bq-rating">' +
          '<span class="bq-stars" aria-hidden="true"><span class="bq-stars-bg">★★★★★</span><span class="bq-stars-fg" style="width:' + pct + '%">★★★★★</span></span>' +
          '<span class="bq-count" aria-label="' + esc(sum.ratingLabel) + ' de 5 estrellas, ' + sum.count + (sum.count === 1 ? ' reseña' : ' reseñas') + '">' + sum.count + (sum.count === 1 ? ' reseña' : ' reseñas') + '</span>' +
        '</span>' +
        '<span class="bq-metrics">' +
          '<span class="bq-metric"><b>' + sum.recommendPct + '%</b><em>recomiendan</em></span>' +
          '<span class="bq-metric"><b>' + sum.verifiedPct + '%</b><em>verificadas</em></span>' +
        '</span>' +
        '<span class="bq-bars" aria-hidden="true">' + bars + '</span>' +
        '<span class="bq-top"><span>Servicio estrella</span><b>' + esc(sum.topService || '—') + '</b></span>' +
      '</button>';
    }).join('');
  }

  /* ---------- filtros ---------- */
  function chipsHTML(){
    var total = S.reviews().length;
    var html = '<button type="button" class="rev-chip" data-rev-filter="all" aria-pressed="' + (state.filter === 'all' ? 'true' : 'false') + '">Todos <span>' + total + '</span></button>';
    S.BARBERS.forEach(function(b){
      var active = state.filter === b.id;
      html += '<button type="button" class="rev-chip" data-rev-filter="' + esc(b.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + esc(b.name) + ' <span>' + S.reviews(b.id).length + '</span></button>';
    });
    return html;
  }

  function syncFilterUi(){
    var bq = document.querySelectorAll('[data-bq]');
    for(var i = 0; i < bq.length; i++){
      var on = bq[i].getAttribute('data-bq') === state.filter;
      bq[i].classList.toggle('is-active', on);
      bq[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var chips = document.querySelectorAll('[data-rev-filter]');
    for(var j = 0; j < chips.length; j++){
      var onChip = chips[j].getAttribute('data-rev-filter') === state.filter;
      chips[j].setAttribute('aria-pressed', onChip ? 'true' : 'false');
    }
  }

  /* ---------- reseñas ---------- */
  function cardHTML(r){
    var b = barberById(r.barberId) || {name: 'Barbero'};
    var rating = Math.max(1, Math.min(5, parseInt(r.rating, 10) || 5));
    var badge = r.verified
      ? '<span class="r-badge">✓ Cliente verificado</span>'
      : '<span class="r-badge web">Reseña web</span>';
    var reply = r.reply ? '<div class="r-reply"><b>Respuesta de IMPECCUR</b><p>' + esc(r.reply) + '</p></div>' : '';
    return '<article class="r" role="listitem" data-review-id="' + esc(r.id) + '" data-review-barber="' + esc(r.barberId) + '" data-review-rating="' + rating + '">' +
      '<div class="r-top">' +
        '<span class="r-stars" role="img" aria-label="' + rating + ' de 5 estrellas"><span aria-hidden="true">' + starString(rating) + '</span></span>' +
        badge +
      '</div>' +
      '<p class="r-text">“' + esc(r.text) + '”</p>' +
      reply +
      '<div class="r-foot">' +
        '<span class="r-av" aria-hidden="true">' + esc(initialOf(r.author)) + '</span>' +
        '<span class="r-who"><b>' + esc(r.author) + '</b><span>' + esc(r.serviceName) + ' · con ' + esc(b.name) + ' · ' + esc(ago(r.createdAt)) + '</span></span>' +
      '</div>' +
    '</article>';
  }

  function currentList(){
    return state.filter === 'all' ? S.reviews() : S.reviews(state.filter);
  }

  function renderTrack(){
    var list = currentList();
    if(!els.track) return;
    els.track.innerHTML = list.length
      ? list.map(cardHTML).join('')
      : '<p class="rev-empty">Todavía no hay reseñas de este barbero. ¡Sé el primero en dejar la tuya!</p>';
    if(els.pos) els.pos.textContent = list.length ? list.length + (list.length === 1 ? ' reseña' : ' reseñas') : 'Sin reseñas';
    try{ els.track.scrollLeft = 0; }catch(e){}
    updateNav();
    restartAuto();
  }

  function updateNav(){
    if(!els.track || !els.prev || !els.next) return;
    var max = els.track.scrollWidth - els.track.clientWidth;
    var none = max <= 4;
    els.prev.disabled = none;
    els.next.disabled = none;
  }

  function stepWidth(){
    var card = els.track ? els.track.querySelector('.r') : null;
    if(!card) return 320;
    var gap = 12;
    try{ gap = parseFloat(getComputedStyle(els.track).columnGap || getComputedStyle(els.track).gap) || 12; }catch(e){}
    return card.getBoundingClientRect().width + gap;
  }

  function go(dir){
    if(!els.track) return;
    var max = els.track.scrollWidth - els.track.clientWidth;
    if(max <= 4) return;
    var step = stepWidth();
    var target = els.track.scrollLeft + dir * step;
    if(dir > 0 && els.track.scrollLeft >= max - 4) target = 0;
    if(dir < 0 && els.track.scrollLeft <= 4) target = max;
    target = Math.max(0, Math.min(max, target));
    try{ els.track.scrollTo({left: target, behavior: state.reduce ? 'auto' : 'smooth'}); }
    catch(e){ els.track.scrollLeft = target; }
  }

  /* ---------- rotación automática ---------- */
  function autoAllowed(){
    return !state.reduce && state.visible && !state.hover && !state.focus && !document.hidden;
  }
  function restartAuto(){
    if(state.timer){ clearInterval(state.timer); state.timer = null; }
    if(state.reduce) return;
    state.timer = setInterval(function(){
      if(!autoAllowed()) return;
      var max = els.track.scrollWidth - els.track.clientWidth;
      if(max <= 4) return;
      if(els.track.scrollLeft >= max - 6){
        try{ els.track.scrollTo({left: 0, behavior: state.reduce ? 'auto' : 'smooth'}); }
        catch(e){ els.track.scrollLeft = 0; }
      } else {
        go(1);
      }
    }, AUTO_MS);
  }

  function setFilter(id){
    state.filter = validateFilter(id);
    syncFilterUi();
    renderTrack();
  }

  /* ---------- nota del barbero en el resto de la web ---------- */
  function syncRatingTexts(){
    S.BARBERS.forEach(function(b){
      var label = b.role + ' · ' + S.reviewSummary(b.id).ratingLabel + ' ★';
      var team = document.querySelectorAll('[data-team-barber="' + b.id + '"] .team-role');
      for(var i = 0; i < team.length; i++) team[i].textContent = label;
      var cards = document.querySelectorAll('#book-barbers .barber-card[data-barber="' + b.id + '"] .role');
      for(var j = 0; j < cards.length; j++) cards[j].textContent = label;
    });
  }

  function renderAll(){
    if(!els.quality) return;
    els.quality.innerHTML = qualityHTML();
    if(els.filters) els.filters.innerHTML = chipsHTML();
    syncRatingTexts();
    if(els.local){
      var n = S.reviews().length, allSum = S.reviewSummary();
      els.local.textContent = n + (n === 1 ? ' valoración reciente' : ' valoraciones recientes') + ' · ' + allSum.ratingLabel + ' ★';
    }
    renderTrack();
  }

  /* ---------- formulario ---------- */
  function setStars(value, announce){
    var v = Math.max(1, Math.min(5, parseInt(value, 10) || 5));
    var labels = document.querySelectorAll('#rev-star-opts .rf-star');
    for(var i = 0; i < labels.length; i++){
      labels[i].classList.toggle('on', parseInt(labels[i].getAttribute('data-star'), 10) <= v);
    }
    if(els.starLabel) els.starLabel.textContent = v + ' de 5 · ' + STAR_WORDS[v];
    if(announce && els.msg) els.msg.textContent = '';
  }
  function currentStars(){
    var checked = document.querySelector('#rev-form input[name="rating"]:checked');
    return checked ? parseInt(checked.value, 10) : 5;
  }
  function fillServices(){
    if(serviceSelectFilled || !els.service) return;
    var html = S.SERVICES.map(function(s){
      return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>';
    }).join('');
    html += '<option value="nino">Corte de niño</option>';
    els.service.innerHTML = html;
    serviceSelectFilled = true;
  }
  function showMsg(text, isErr){
    if(!els.msg) return;
    els.msg.textContent = text || '';
    els.msg.classList.toggle('err', !!isErr);
  }

  function onSubmit(e){
    if(e && e.preventDefault) e.preventDefault();
    var res = S.addReview({
      author: els.author ? els.author.value : '',
      barberId: els.barber ? els.barber.value : '',
      serviceId: els.service ? els.service.value : '',
      rating: currentStars(),
      text: els.text ? els.text.value : ''
    });
    if(!res.ok){ showMsg(res.error, true); return; }
    state.filter = res.review.barberId;
    syncFilterUi();
    renderTrack();
    if(els.form) els.form.reset();
    setStars(5, false);
    var b = barberById(res.review.barberId);
    showMsg('¡Gracias! Tu reseña ya aparece en la lista de ' + (b ? b.name : 'el barbero') + ' y su nota se ha actualizado.', false);
    if(els.revWrap && els.revWrap.scrollIntoView){
      try{ els.revWrap.scrollIntoView({block: 'nearest', behavior: state.reduce ? 'auto' : 'smooth'}); }catch(err){}
    }
  }

  function init(){
    els.quality = $('barber-quality');
    els.filters = $('rev-filters');
    els.track = $('rev-track');
    els.wrap = $('rev-wrap');
    els.revWrap = $('rev-wrap');
    els.prev = $('rev-prev');
    els.next = $('rev-next');
    els.pos = $('rev-pos');
    els.local = $('rev-local-count');
    els.form = $('rev-form');
    els.author = $('rev-author');
    els.barber = $('rev-barber');
    els.service = $('rev-service');
    els.text = $('rev-text');
    els.msg = $('rev-form-msg');
    els.starLabel = $('rev-star-label');
    if(!els.quality || !els.track || !S || !S.BARBERS) return;

    state.reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    fillServices();

    if(els.quality){
      els.quality.addEventListener('click', function(e){
        var bq = e.target && e.target.closest ? e.target.closest('[data-bq]') : null;
        if(!bq) return;
        var id = bq.getAttribute('data-bq');
        setFilter(state.filter === id ? 'all' : id);
      });
    }
    if(els.filters){
      els.filters.addEventListener('click', function(e){
        var chip = e.target && e.target.closest ? e.target.closest('[data-rev-filter]') : null;
        if(!chip) return;
        setFilter(chip.getAttribute('data-rev-filter'));
      });
    }
    if(els.prev) els.prev.addEventListener('click', function(){ go(-1); restartAuto(); });
    if(els.next) els.next.addEventListener('click', function(){ go(1); restartAuto(); });
    if(els.track){
      els.track.addEventListener('pointerdown', restartAuto);
      els.track.addEventListener('touchstart', restartAuto, {passive: true});
    }
    var section = $('resenas');
    if(section){
      section.addEventListener('pointerenter', function(){ state.hover = true; });
      section.addEventListener('pointerleave', function(){ state.hover = false; });
      section.addEventListener('focusin', function(e){
        var kb = false;
        try{ kb = !!(e.target && e.target.matches && e.target.matches(':focus-visible')); }catch(err){}
        if(kb) state.focus = true;
      });
      section.addEventListener('focusout', function(e){
        if(!e.relatedTarget || !section.contains(e.relatedTarget)) state.focus = false;
      });
    }

    if(els.form){
      els.form.addEventListener('submit', onSubmit);
      var opts = document.getElementById('rev-star-opts');
      if(opts) opts.addEventListener('change', function(e){
        if(e.target && e.target.name === 'rating') setStars(e.target.value, true);
      });
      setStars(5, false);
    }

    if(window.IntersectionObserver && section){
      new IntersectionObserver(function(es, obs){
        for(var i = 0; i < es.length; i++){
          if(es[i].isIntersecting){ state.visible = true; obs.disconnect(); restartAuto(); }
        }
      }, {threshold: .2}).observe(section);
    } else {
      state.visible = true;
    }

    window.addEventListener('resize', updateNav);
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) restartAuto(); });

    if(S.on) S.on(renderAll);

    renderAll();
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  IMP.reviews = {
    filter: function(){ return state.filter; },
    setFilter: setFilter,
    next: function(){ go(1); restartAuto(); },
    prev: function(){ go(-1); restartAuto(); },
    refresh: renderAll,
    summary: function(barberId){ return S.reviewSummary(barberId); }
  };
})();
