window.IMP = window.IMP || {};
/* Área de cliente: próxima cita, Club IMPECCUR, "lo de siempre", cortes anteriores y perfil.
   Se abre desde "Ya soy cliente" o directamente en /#cuenta. */
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store, U = IMP.ui, esc = S.esc, icon = U.icon, money = U.money, plural = U.plural;
  var SESSION_KEY='impeccur_client_email';
  var MAPS='https://maps.google.com/?daddr=Calle%20de%20Emilio%20Ferrari%2014%2C%20Madrid%2C%2028017';
  var DEMO=[
    {email:'carlos@demo.es',label:'Carlos Martín',desc:'Con cita y 3 sellos'},
    {email:'javier@demo.es',label:'Javier Ruiz',desc:'Con 15 € de descuento'},
    {email:'andres@demo.es',label:'Andrés López',desc:'Sin cita, hace un mes que no viene'}
  ];
  var LIKES=['Low fade','Taper fade','A tijera','Barba a navaja','Cejas','Sin cuchilla'];
  var st={view:'inicio',err:'',email:''}, shell=false;

  function $(id){return document.getElementById(id)}
  function root(){return $('client-portal')}
  function me(){ var e=S.kv.get(SESSION_KEY); return e?S.findCustomerByEmail(e):null; }
  function setMe(e){ if(e) S.kv.set(SESSION_KEY,String(e).toLowerCase()); else S.kv.del(SESSION_KEY); }
  function fail(res){ U.toast(res.error||'No se ha podido hacer.',{err:true}); }
  function openSheet(o){ return U.sheet(Object.assign({root:root()},o)); }
  function upcoming(c){ var now=Date.now(); return S.customerBookings(c.id).filter(function(b){return b.status==='confirmed' && S.endMs(b)>now}).sort(function(a,b){return S.startMs(a)-S.startMs(b)}); }
  function hasGift(c){ return S.stampsProgress(c.stamps).rewardAvailable; }

  /* ════════════ entrada ════════════ */
  function loginHtml(){
    var demo=DEMO.filter(function(d){return IMP.demo && S.findCustomerByEmail(d.email)});
    return '<div class="lg lg-c"><h2>Entra en tu cuenta</h2><p class="vw-sub">Con el correo que usaste al reservar.</p>'+
      '<form data-f="login" novalidate><label class="fl" for="cl-email">Correo electrónico</label>'+
      '<input class="tx" id="cl-email" type="email" inputmode="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" value="'+esc(st.email)+'">'+
      (st.err?'<p class="lg-err" role="alert">'+esc(st.err)+'</p>':'')+
      '<button type="submit" class="bt bt-main">Entrar</button></form>'+
      (st.err?'<button type="button" class="bt" data-a="first">Reservar mi primera cita</button>':'')+
      (demo.length?'<div class="lg-as"><p class="dim">En la demo no hay contraseña. Prueba con un cliente de ejemplo:</p>'+demo.map(function(d){
        return '<button type="button" class="rw" data-a="as" data-id="'+d.email+'">'+U.avatar(d.label)+'<span class="rw-m"><b>'+esc(d.label)+'</b><span>'+esc(d.desc)+'</span></span>'+icon('right')+'</button>';
      }).join('')+'</div>':'')+'</div>';
  }

  /* ════════════ inicio ════════════ */
  function hello(c,list){
    var b=list[0], ins=S.insights(c.id);
    if(b){
      var left=Math.round((S.startMs(b)-Date.now())/60000);
      if(left<=0) return 'Te toca ahora. ¡A la silla!';
      if(b.date===S.today()) return left<=180?'Nos vemos en '+U.dur(left)+'.':'Nos vemos hoy a las '+b.time+'.';
      return 'Nos vemos '+U.whenIn(b)+'.';
    }
    if(hasGift(c)) return 'Tienes '+money(S.REWARD.discount)+' de descuento esperándote.';
    if(ins.last) return 'Tu último corte fue '+U.ago(ins.last.date)+'. ¿Toca repaso?';
    return 'Reserva tu primer corte cuando quieras.';
  }
  function ticket(b,c){
    var today=b.date===S.today(), can=S.canModify(b), msg=IMP.auto.messagesFor(b.id).filter(function(m){return m.status==='scheduled'})[0];
    return '<article class="tk'+(today?' is-today':'')+'">'+(today?'<span class="pole pole-h"></span>':'')+
      '<div class="tk-t"><p class="tk-k">Tu próxima cita</p><h3>'+esc(S.whenText(b.date,b.time))+'</h3>'+
        '<div class="tk-r"><p><b>'+esc(b.serviceName)+'</b><span>con '+esc(b.barberName)+', hasta las '+b.end+'</span></p><p class="tk-p">'+(b.rewardApplied?'<s>'+money(b.listPrice)+'</s>':'')+money(b.price)+'</p></div>'+
        (b.notes?'<p class="dim">Tu nota: '+esc(b.notes)+'</p>':'')+
      '</div><div class="tk-b">'+
        (can?'<button type="button" class="bt bt-main" data-a="move" data-id="'+b.id+'">Cambiar</button>':'')+
        '<a class="bt" href="'+MAPS+'" target="_blank" rel="noopener">'+icon('pin')+'Mapa</a>'+
        '<a class="bt" href="'+S.icsHref(b)+'" download="impeccur-'+esc(b.id)+'.ics">'+icon('calendar')+'Calendario</a>'+
      '</div></article>'+
      '<p class="tk-f">'+(can?'Puedes cambiarla o <button type="button" class="lk" data-a="cancel" data-id="'+b.id+'">cancelarla</button> hasta '+S.CANCEL_HOURS+' h antes.':'Faltan menos de '+S.CANCEL_HOURS+' h: para cambiarla, llama a la barbería.')+
        (msg&&c.wa!==false?' Te lo recordamos por WhatsApp '+esc(U.whenIso(msg.dueAt))+' (simulado).':'')+'</p>';
  }
  function club(c,list){
    var p=S.stampsProgress(c.stamps), used=list.filter(function(b){return b.rewardApplied})[0], target=list.filter(function(b){return !b.rewardApplied})[0], h=IMP.loyalty.card(c);
    if(used) h+='<p class="cb-f">'+money(S.REWARD.discount)+' de descuento aplicados a tu cita. <button type="button" class="lk" data-a="ungift" data-id="'+used.id+'">Guardarlos para otra</button></p>';
    else if(p.rewardAvailable && target) h+='<button type="button" class="bt bt-main cb-b" data-a="gift" data-id="'+target.id+'">'+icon('gift')+'Usarlo en mi cita</button>';
    else if(p.rewardAvailable) h+='<button type="button" class="bt bt-main cb-b" data-a="book">'+icon('gift')+'Reservar y usarlo</button>';
    return '<div class="cb">'+h+'</div>';
  }
  /* "Lo de siempre": el servicio, el barbero y la hora habituales, a un toque */
  function usual(c,list){
    var i=S.insights(c.id), u=i.usual; if(!u) return '';
    var svc=S.serviceById(u.serviceId), bar=S.barberById(u.barberId), t0=S.today(), from=t0, why='';
    if(i.cadence && i.cadence>=7){
      var base=list.length?list[list.length-1].date:i.last.date, due=S.addDays(base,i.cadence);
      if(due>S.addDays(t0,2)) from=S.addDays(due,-1);
      why='Sueles venir cada '+i.cadence+' días'+(due>t0?', te tocaría sobre el '+S.longDate(due).split(', ')[1]:'')+'.';
    } else if(list.length) from=S.addDays(list[list.length-1].date,14);
    var opts=S.suggestSlots(c.id,{serviceId:svc.id,barberId:bar.id,from:from,n:3});
    if(!opts.length) return '';
    return '<div class="us"><h3 class="h4">'+(list.length?'Y para la siguiente, ¿lo de siempre?':'¿Lo de siempre?')+'</h3>'+
      '<p class="us-t"><b>'+esc(U.cap(U.svcName(svc.id)))+' con '+esc(bar.name)+'</b>, '+money(svc.price)+'. <span class="dim">'+esc(why)+'</span></p>'+
      '<div class="us-o">'+opts.map(function(o){
        var d=S.longDate(o.date);
        return '<button type="button" data-a="quick" data-svc="'+svc.id+'" data-bar="'+o.barberId+'" data-day="'+o.date+'" data-time="'+o.time+'"><span>'+(o.date===t0?'Hoy':o.date===S.addDays(t0,1)?'Mañana':esc(U.cap(d.slice(0,3)))+' '+(+o.date.slice(8))+' '+esc(d.split(' de ')[1].slice(0,3)))+'</span><b>'+o.time+'</b></button>';
      }).join('')+'</div><button type="button" class="lk" data-a="book" data-svc="'+svc.id+'" data-bar="'+bar.id+'">Otro día u otra hora</button></div>';
  }
  function homeHtml(c){
    var list=upcoming(c), rest=list.slice(1);
    return '<div class="hm"><div class="hm-h"><h2>Hola, '+esc(U.first(c.name))+'</h2><p>'+esc(hello(c,list))+'</p></div>'+
      '<div class="hm-l">'+(list.length?ticket(list[0],c):'')+
        rest.map(function(b){ return '<div class="rw is-flat"><span class="rw-m"><b>'+esc(S.whenText(b.date,b.time))+'</b><span>'+esc(b.serviceName)+' con '+esc(b.barberName)+', '+money(b.price)+'</span></span>'+(S.canModify(b)?'<button type="button" class="bt bt-s" data-a="move" data-id="'+b.id+'">Cambiar</button><button type="button" class="ib" data-a="cancel" data-id="'+b.id+'" aria-label="Cancelar esta cita">'+icon('x')+'</button>':'')+'</div>'; }).join('')+
        usual(c,list)+
        (list.length?'':'<button type="button" class="bt bt-main hm-b" data-a="book">Reservar cita</button>')+
      '</div><div class="hm-r">'+club(c,list)+'</div></div>';
  }

  /* ════════════ mis cortes ════════════ */
  function cutsHtml(c){
    var now=Date.now(), list=S.customerBookings(c.id).filter(function(b){return b.status!=='confirmed' || S.endMs(b)<=now}), i=S.insights(c.id), s=S.customerStats(c.id), year='', h='';
    if(!list.length) return '<div class="hm-h"><h2>Mis cortes</h2><p>Aquí verás cada visita, con el barbero y el servicio, para repetirla cuando quieras.</p></div><button type="button" class="bt bt-main hm-b" data-a="book">Reservar cita</button>';
    var line=plural(s.visits,'corte','cortes')+' con nosotros'+(i.first?' desde '+S.longDate(i.first.date).split(' de ')[1]:'')+'.'+(i.cadence?' Vienes más o menos cada '+i.cadence+' días.':'');
    list.forEach(function(b){
      var y=b.date.slice(0,4); if(y!==year){ year=y; h+='<h3 class="h4">'+y+'</h3>'; }
      var ok=b.status==='completed';
      h+='<div class="ct'+(ok?'':' is-no')+'"><p class="ct-d"><b>'+(+b.date.slice(8))+'</b>'+esc(S.longDate(b.date).split(' de ')[1].slice(0,3))+'</p>'+
        '<p class="ct-m"><b>'+esc(b.serviceName)+'</b><span>con '+esc(b.barberName)+(ok?', '+money(b.price)+(b.rewardApplied?' con descuento':''):b.status==='cancelled'?'. Cancelada':b.status==='noshow'?'. No viniste':'. Pendiente de cerrar')+'</span></p>'+
        '<button type="button" class="bt bt-s" data-a="book" data-svc="'+b.serviceId+'" data-bar="'+b.barberId+'">'+icon('repeat')+'Repetir</button></div>';
    });
    return '<div class="hm-h"><h2>Mis cortes</h2><p>'+esc(line)+'</p></div><div class="cts">'+h+'</div><details class="more"><summary>Movimientos de sellos</summary>'+IMP.loyalty.log(c)+'</details>';
  }

  /* ════════════ mi perfil ════════════ */
  function profileHtml(c){
    return '<div class="hm-h"><h2>Mi perfil</h2><p>Cuéntanos cómo te gusta y tu barbero lo verá antes de empezar.</p></div>'+
      '<form class="pf" data-f="save"><div class="bx"><label class="fl fl-b" for="pf-prefs">Mi corte</label>'+
        '<textarea class="tx" id="pf-prefs" rows="3" placeholder="Por ejemplo: low fade, dos dedos por arriba y la barba marcada.">'+esc(c.prefs||'')+'</textarea>'+
        '<div class="chs">'+LIKES.map(function(l){return '<button type="button" class="chp" data-a="like" data-id="'+l+'">+ '+l+'</button>'}).join('')+'</div></div>'+
      '<div class="bx"><label class="fl" for="pf-name">Nombre</label><input class="tx" id="pf-name" value="'+esc(c.name)+'" autocomplete="name">'+
        '<label class="fl" for="pf-phone">Teléfono</label><input class="tx" id="pf-phone" type="tel" value="'+esc(c.phone)+'" autocomplete="tel">'+
        '<label class="fl" for="pf-mail">Correo, con el que entras</label><input class="tx" id="pf-mail" type="email" value="'+esc(c.email)+'" disabled></div>'+
      '<div class="bx"><label class="sw"><span><b>Avisos por WhatsApp</b><small>Confirmación, recordatorio el día antes y cambios en tu cita.</small></span><input type="checkbox" role="switch" data-c="wa"'+(c.wa!==false?' checked':'')+'><i></i></label></div>'+
      '<button type="submit" class="bt bt-main">Guardar</button></form>'+
      '<button type="button" class="lk pf-out" data-a="out">Cerrar sesión</button>';
  }

  /* ════════════ hojas: reservar, cambiar y cancelar ════════════ */
  function bookSheet(o){
    var c=me(); if(!c) return; o=o||{};
    var gift=hasGift(c), use=gift, note='', i=S.insights(c.id);
    var pk=U.Picker({serviceId:o.svc||(i.usual?i.usual.serviceId:'corte'),barberId:o.bar||'any',any:true,date:o.day||null,time:o.time||null});
    if(o.time) pk.on['pk-time']({time:o.time,bar:o.bar});
    function draw(){
      var svc=pk.svc(), total=svc.price-(use?Math.min(svc.price,S.REWARD.discount):0);
      s.set({body:pk.html()+(gift?'<label class="sw sw-g"><span><b>Usar mi descuento de '+money(S.REWARD.discount)+'</b><small>Gasta '+S.REWARD.stamps+' sellos. Esta visita no suma.</small></span><input type="checkbox" role="switch" data-c="use"'+(use?' checked':'')+'><i></i></label>':'')+
          '<label class="fl" for="bs-note">¿Algo que deba saber tu barbero? (opcional)</label><input class="tx" id="bs-note" data-i="note" value="" autocomplete="off" placeholder="Por ejemplo: llevo una foto del corte">',
        foot:'<p class="ft-s">'+(pk.ready()?esc(pk.text()):'Elige la hora que mejor te venga')+'</p><button type="button" class="bt bt-main" data-a="ok"'+(pk.ready()?'':' disabled')+'>Confirmar cita, '+money(total)+'</button><p class="ft-n">Pago simulado: en la demo no se cobra nada.</p>'});
    }
    var on={note:function(d,el){note=el.value}, use:function(d,el){use=el.checked;draw()}, ok:function(){
      var r=S.createBooking(Object.assign(pk.value(),{customerId:c.id,notes:note,by:'client'}));
      if(!r.ok){ fail(r); draw(); return; }
      if(use) S.applyReward(r.booking.id,'client');
      s.close(); go('inicio');
      U.toast('Reservado: '+U.whenIn(r.booking)+' con '+r.booking.barberName+'.');
    }};
    Object.keys(pk.on).forEach(function(k){ on[k]=function(d){pk.on[k](d);draw()}; });
    var s=openSheet({title:o.time?'¿Confirmamos?':'Reservar cita',on:on}); draw(); pk.reveal(s.el);
  }
  /* Reserva rápida: ya está todo elegido, solo falta decir que sí */
  function quickSheet(d){
    var c=me(), svc=S.serviceById(d.svc), bar=S.barberById(d.bar), gift=hasGift(c), use=gift;
    function draw(){
      s.set({body:'<div class="qk"><p class="qk-w">'+esc(S.whenText(d.day,d.time))+'</p><p>'+esc(svc.name)+' con '+esc(bar.name)+', '+U.dur(svc.dur)+'</p></div>'+
        (gift?'<label class="sw sw-g"><span><b>Usar mi descuento de '+money(S.REWARD.discount)+'</b><small>Gasta '+S.REWARD.stamps+' sellos. Esta visita no suma.</small></span><input type="checkbox" role="switch" data-c="use"'+(use?' checked':'')+'><i></i></label>':''),
        foot:'<button type="button" class="bt bt-main" data-a="ok">Confirmar, '+money(svc.price-(use?Math.min(svc.price,S.REWARD.discount):0))+'</button><button type="button" class="bt" data-a="other">Elegir otra hora</button><p class="ft-n">Pago simulado: en la demo no se cobra nada.</p>'});
    }
    var s=openSheet({title:'¿Te reservamos este hueco?',cls:'sh-ask',on:{use:function(x,el){use=el.checked;draw()},other:function(){bookSheet({svc:d.svc,bar:d.bar,day:d.day})},ok:function(){
      var r=S.createBooking({customerId:c.id,serviceId:svc.id,barberId:bar.id,date:d.day,time:d.time,by:'client'});
      if(!r.ok){ fail(r); s.close(); render(); return; }
      if(use) S.applyReward(r.booking.id,'client');
      s.close(); go('inicio'); U.toast('Reservado: '+U.whenIn(r.booking)+' con '+bar.name+'.');
    }}});
    draw();
  }
  function moveSheet(id){
    var b=S.bookingById(id); if(!b) return;
    var pk=U.Picker({serviceId:b.serviceId,barberId:b.barberId,any:true,excludeId:id,fixService:true,date:b.date,now:b});
    function draw(){ s.set({body:pk.html(),foot:'<p class="ft-s">'+(pk.ready()?esc(pk.text()):pk.same()?'Esa es la hora que ya tienes':'Elige la nueva hora')+'</p><button type="button" class="bt bt-main" data-a="ok"'+(pk.ready()?'':' disabled')+'>Cambiar mi cita</button>'}); }
    var on={ok:function(){
      var r=S.rescheduleBooking(id,pk.value(),'client'); if(!r.ok){ fail(r); draw(); return; }
      s.close(); go('inicio'); U.toast('Cita cambiada: '+U.whenIn(r.booking)+' con '+r.booking.barberName+'.');
    }};
    Object.keys(pk.on).forEach(function(k){ on[k]=function(d){pk.on[k](d);draw()}; });
    var s=openSheet({title:'Cambiar mi cita',sub:'Ahora es '+esc(U.whenIn(b))+' con '+esc(b.barberName),on:on}); draw(); pk.reveal(s.el);
  }

  /* ════════════ armazón ════════════ */
  var NAV=[['inicio','Inicio','home'],['cortes','Mis cortes','scissors'],['perfil','Mi perfil','user']];
  function render(){
    var el=root(); if(!el || !U.isOpen('cuenta')) return;
    var c=me();
    if(!c && S.kv.get(SESSION_KEY)) setMe('');
    if(shell!==(c?c.id:'login')){
      shell=c?c.id:'login';
      el.innerHTML='<div class="pl-brand">IMPECCUR</div><div class="pl-tools"><button type="button" class="ib" data-a="close" aria-label="Volver a la web">'+icon('x')+'</button></div>'+
        (c?'<nav class="pl-nav" aria-label="Mi cuenta">'+NAV.map(function(n){return '<button type="button" data-a="go" data-v="'+n[0]+'">'+icon(n[2])+'<span>'+n[1]+'</span></button>'}).join('')+'<button type="button" class="nv-b" data-a="book">'+icon('plus')+'<span>Reservar</span></button></nav>':'')+
        '<main class="pl-main" id="client-main"></main>';
    }
    el.querySelectorAll('.pl-nav [data-v]').forEach(function(b){ if(b.dataset.v===st.view) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
    U.paint($('client-main'), c?'<div class="vw cu">'+(st.view==='cortes'?cutsHtml(c):st.view==='perfil'?profileHtml(c):homeHtml(c))+'</div>':loginHtml());
  }
  function go(v){ st.view=v; render(); $('client-main').scrollTop=0; }
  function enter(email){
    var c=S.findCustomerByEmail(email);
    if(!c){ st.err='No encontramos ninguna cuenta con ese correo. Se crea sola con tu primera reserva.'; st.email=email; render(); return; }
    st.err=''; st.email=''; setMe(c.email); go('inicio');
  }

  var acts={
    close:function(){ U.leave(); },
    login:function(){ var v=$('cl-email').value.trim(); if(!v){ st.err='Escribe tu correo para entrar.'; render(); return; } enter(v); },
    as:function(d){ enter(d.id); },
    first:function(){ U.leave(); IMP.book.open(); },
    out:function(){ setMe(''); st.view='inicio'; render(); },
    go:function(d){ go(d.v); },
    book:function(d){ bookSheet({svc:d.svc,bar:d.bar}); },
    quick:quickSheet,
    move:function(d){ moveSheet(d.id); },
    cancel:function(d){
      var b=S.bookingById(d.id); if(!b) return;
      U.ask({root:root(),title:'¿Cancelar tu cita?',text:esc(U.cap(U.whenIn(b)))+' con '+esc(b.barberName)+'.'+(b.rewardApplied?' Recuperas tus '+S.REWARD.stamps+' sellos.':''),alt:'Cambiarla de día',onAlt:function(){moveSheet(d.id)},ok:'Sí, cancelar',danger:true,
        onOk:function(){ var r=S.cancelBooking(d.id,'client',''); if(r.ok) U.toast('Cita cancelada. Cuando quieras, aquí tienes tus huecos.'); else fail(r); }});
    },
    gift:function(d){ var r=S.applyReward(d.id,'client'); if(r.ok) U.toast('Descuento aplicado: tu cita se queda en '+money(r.booking.price)+'.',{action:'Deshacer',onAction:function(){S.removeReward(d.id,'client')}}); else fail(r); },
    ungift:function(d){ var r=S.removeReward(d.id,'client'); if(r.ok) U.toast('Guardado para otra visita.'); else fail(r); },
    like:function(d){ var t=$('pf-prefs'), v=t.value.trim(); if(U.clean(v).indexOf(U.clean(d.id))<0) t.value=v?v.replace(/[.,;]?$/,', ')+d.id.toLowerCase():d.id; t.focus(); },
    save:function(){ var c=me(), r=S.updateCustomer(c.id,{name:$('pf-name').value,phone:$('pf-phone').value,prefs:$('pf-prefs').value}); if(r.ok) U.toast('Guardado. Tu barbero ya lo ve.'); else fail(r); },
    wa:function(d,el){ S.updateCustomer(me().id,{wa:el.checked}); U.toast(el.checked?'Te avisaremos por WhatsApp.':'No te mandaremos más avisos.'); }
  };
  U.bind(root(),acts);
  U.register('cuenta',{el:root,render:render});

  IMP.client={
    open:function(tab){ st.view={historial:'cortes',datos:'perfil',cortes:'cortes',perfil:'perfil'}[tab]||'inicio'; st.err=''; shell=false; U.go('cuenta'); },
    close:function(){ U.leave(); }
  };
})();
