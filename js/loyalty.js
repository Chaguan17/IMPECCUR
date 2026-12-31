window.IMP = window.IMP || {};
/* Club IMPECCUR: la tarjeta de sellos que ven el cliente y el equipo */
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store, U = IMP.ui;

  function statusText(p){
    if(p.rewardAvailable) return (p.rewards>1?p.rewards+' descuentos':'Descuento')+' de '+S.REWARD.discount+' € '+(p.rewards>1?'listos':'listo')+' para usar.';
    return p.remaining===1?'Un corte más y tienes '+S.REWARD.discount+' € de descuento.':'Te faltan '+p.remaining+' cortes para '+S.REWARD.discount+' € de descuento.';
  }
  function card(customer){
    var p=S.stampsProgress(customer.stamps), N=S.REWARD.stamps, h='';
    for(var i=0;i<N;i++) h+='<span class="sc-s'+(i<p.dots?' on':'')+'">'+U.icon(i===N-1?'gift':'scissors')+'</span>';
    return '<div class="sc'+(p.rewardAvailable?' is-full':'')+'"><p class="sc-h"><b>Club IMPECCUR</b><span>'+(p.rewardAvailable?p.stamps+' sellos':p.dots+' de '+N+' sellos')+'</span></p>'+
      '<div class="sc-d" role="img" aria-label="'+p.dots+' de '+N+' sellos">'+h+'</div>'+
      '<p class="sc-t">'+S.esc(statusText(p))+'</p>'+
      '<p class="sc-r">Cada visita suma un sello. La que pagas con descuento, no.</p></div>';
  }
  function log(customer){
    var list=(customer.stampLog||[]).slice().sort(function(a,b){return (a.at||'')<(b.at||'')?1:-1});
    if(!list.length) return '<p class="dim">Todavía no hay movimientos.</p>';
    return '<ul class="lg-l">'+list.map(function(l){
      return '<li><b class="'+(l.delta>0?'up':'dn')+'">'+(l.delta>0?'+'+l.delta:'−'+Math.abs(l.delta))+'</b> '+S.esc(String(l.reason||'').replace(' · ',': '))+'<span>'+S.esc(S.fmtDateTime(l.at).replace(' · ',', '))+'</span></li>';
    }).join('')+'</ul>';
  }

  IMP.loyalty = {card:card, statusText:statusText, log:log};
})();
