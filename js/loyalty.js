window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store;

  function dotsHtml(p){
    var html='<div class="stamp-dots" aria-hidden="true">';
    for(var i=0;i<S.REWARD.stamps;i++){
      html+='<span class="stamp'+(i<p.dots?' on':'')+'">'+(i<p.dots?'★':'')+'</span>';
    }
    return html+'</div>';
  }
  function statusText(p){
    if(p.rewardAvailable){
      return 'Recompensa lista: '+S.REWARD.discount+' € de descuento en tu próxima visita'+(p.rewards>1?' (x'+p.rewards+')':'')+'.';
    }
    return 'Te '+(p.remaining===1?'falta':'faltan')+' '+p.remaining+' sello'+(p.remaining===1?'':'s')+' para '+S.REWARD.discount+' € de descuento.';
  }
  function card(customer, opts){
    opts=opts||{};
    var p=S.stampsProgress(customer.stamps);
    var html='<div class="stamp-card'+(opts.cls?' '+opts.cls:'')+'">';
    html+='<div class="stamp-head"><span class="stamp-title">Club IMPECCUR</span><span class="stamp-count">'+p.stamps+' sello'+(p.stamps===1?'':'s')+'</span></div>';
    html+=dotsHtml(p);
    html+='<div class="stamp-status'+(p.rewardAvailable?' reward':'')+'">'+S.esc(statusText(p))+'</div>';
    if(!opts.hideRules){
      html+='<div class="stamp-rules">1 sello por visita completada · 5 sellos = '+S.REWARD.discount+' € de descuento. La cita canjeada no suma sello.</div>';
    }
    return html+'</div>';
  }
  function log(customer){
    var list=(customer.stampLog||[]).slice().sort(function(a,b){return (a.at||'')<(b.at||'')?1:-1});
    if(!list.length) return '<p class="p-muted">Todavía no hay movimientos de sellos.</p>';
    var html='<div class="stamp-log">';
    list.forEach(function(l){
      var sign=l.delta>0?'+'+l.delta:String(l.delta);
      html+='<div class="stamp-log-row"><span class="stamp-log-delta'+(l.delta>0?' plus':' minus')+'">'+sign+'</span><span class="stamp-log-reason">'+S.esc(l.reason||'')+'</span><span class="stamp-log-at">'+S.esc(S.fmtDateTime(l.at))+'</span></div>';
    });
    return html+'</div>';
  }

  IMP.loyalty = {card:card, dotsHtml:dotsHtml, statusText:statusText, log:log};
})();
