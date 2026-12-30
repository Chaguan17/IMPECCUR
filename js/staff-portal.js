window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store;
  var SESSION_KEY='impeccur_staff_id';
  var STATUS={confirmed:'Confirmada',completed:'Completada',cancelled:'Cancelada',noshow:'No presentada'};
  var state={barberId:null, pickId:'yoharison', pin:'', loginErr:'', tab:'agenda', date:S.today(), filter:'all',
    moveId:null, moveDate:null, moveBarber:null, clientId:null, msg:null, sentAll:false};

  function $(id){return document.getElementById(id)}
  function actor(){ return S.barberById(state.barberId) || {id:'system', role:'Barbero', name:'Equipo'} }
  function isEnc(){ return actor().role==='Encargado' }
  function setFlash(text, err){ state.msg={text:text, err:!!err}; }
  function flash(){ if(!state.msg) return ''; return '<p class="p-flash'+(state.msg.err?' err':'')+'">'+S.esc(state.msg.text)+'</p>' }
  function statusBadge(st){ return '<span class="status-badge '+st+'">'+(STATUS[st]||st)+'</span>' }
  function custOf(db,id){ for(var i=0;i<db.customers.length;i++) if(db.customers[i].id===id) return db.customers[i]; return null; }
  function byTime(a,b){ return a._t-b._t || String(a.barberName||'').localeCompare(String(b.barberName||'')) }

  /* ---------------- login ---------------- */
  function loginHtml(){
    var html='<h3>Accede a tu cuenta</h3><form onsubmit="IMP.staff.login(event)"><div class="barber-pick">';
    S.BARBERS.forEach(function(b){
      html+='<button type="button" class="bp'+(state.pickId===b.id?' active':'')+'" data-barber="'+b.id+'" onclick="IMP.staff.pick(\''+b.id+'\')"><div class="nm">'+S.esc(b.name)+'</div><div class="rl">'+S.esc(b.role)+'</div></button>';
    });
    html+='</div><div class="pin-row"><input type="password" inputmode="numeric" id="staff-pin" maxlength="4" placeholder="PIN" autocomplete="off" value="'+S.esc(state.pin)+'" oninput="IMP.staff.onPin(this)"></div>';
    html+='<p class="p-error">'+S.esc(state.loginErr||'')+'</p>';
    html+='<button type="submit" class="btn-sm primary" style="margin-top:10px">Entrar</button></form>';
    html+='<p class="p-muted" style="margin-top:10px">PIN de demo: Yoharison (encargado) · 1111 &nbsp;|&nbsp; Albert (barbero) · 2222</p>';
    return html;
  }

  /* ---------------- agenda ---------------- */
  function movePanel(b, barber){
    var date=state.moveDate||b.date;
    var barId=state.moveBarber||b.barberId;
    var slots=S.slotsFor(date,barId,b.serviceId,b.id);
    var enc=barber.role==='Encargado';
    var html='<div class="move-panel"><div class="p-muted">Mover cita · mismo servicio ('+S.esc(b.serviceName)+', '+b.dur+' min)</div><div class="p-row" style="margin-top:8px">';
    if(enc){
      html+='<select class="p-select" onchange="IMP.staff.moveBarber(\''+b.id+'\',this.value)">';
      S.BARBERS.forEach(function(x){ html+='<option value="'+x.id+'"'+(x.id===barId?' selected':'')+'>'+S.esc(x.name)+'</option>'; });
      html+='</select>';
    }
    html+='<input type="date" class="p-input" style="max-width:160px" min="'+S.today()+'" value="'+date+'" onchange="IMP.staff.moveDate(\''+b.id+'\',this.value)"></div>';
    if(!slots.length){
      html+='<p class="p-muted" style="margin-top:8px">No hay huecos este día para ese barbero.</p>';
    } else {
      html+='<div class="slot-grid" style="margin-top:10px">';
      slots.forEach(function(sl){
        if(sl.status==='free') html+='<button type="button" class="slot" onclick="IMP.staff.doMove(\''+b.id+'\',\''+sl.time+'\')">'+sl.time+'</button>';
        else html+='<div class="slot '+(sl.taken?'taken':'disabled')+'">'+sl.time+'</div>';
      });
      html+='</div>';
    }
    html+='<div class="p-row" style="margin-top:10px"><button type="button" class="btn-sm" onclick="IMP.staff.cancelMove()">Cerrar</button></div></div>';
    return html;
  }

  function bookingCard(b, barber, db){
    var c=custOf(db,b.customerId), enc=barber.role==='Encargado', cid=b.customerId;
    var p=c?S.stampsProgress(c.stamps):null;
    var canReward=!!(c && p && p.rewardAvailable && b.status==='confirmed' && !b.rewardApplied);
    var html='<div class="agenda-card st-'+b.status+'">';
    html+='<div class="agenda-top"><div>'+
      '<div class="agenda-time">'+b.time+'–'+b.end+' · '+S.esc(b.serviceName)+'</div>'+
      '<div class="agenda-meta">'+b.price+' €'+(b.rewardApplied?' <span class="mini-tag">recompensa −'+S.REWARD.discount+' €</span>':'')+' · '+b.dur+' min · '+S.esc(b.barberName)+'</div>'+
      '<div class="agenda-client">'+S.esc(c?c.name:'Cliente')+(c&&c.phone?' · <a href="tel:'+S.esc(c.phone.replace(/[^\d+]/g,''))+'">'+S.esc(c.phone)+'</a>':'')+'</div>'+
      (b.notes?'<div class="agenda-note">Nota: '+S.esc(b.notes)+'</div>':'')+
      (enc&&c&&c.notes?'<div class="agenda-note">Ficha: '+S.esc(c.notes)+'</div>':'')+
      '<div class="agenda-meta">Ref '+S.esc(b.id)+'</div>'+
    '</div>'+statusBadge(b.status)+'</div>';

    var acts='';
    if(b.status==='confirmed'){
      acts+='<button type="button" class="btn-sm primary" onclick="IMP.staff.complete(\''+b.id+'\')">Completar</button>';
      acts+='<button type="button" class="btn-sm" onclick="IMP.staff.noShow(\''+b.id+'\')">No vino</button>';
      acts+='<button type="button" class="btn-sm" onclick="IMP.staff.startMove(\''+b.id+'\')">'+(state.moveId===b.id?'Cerrar':'Mover')+'</button>';
      acts+='<button type="button" class="btn-sm" onclick="IMP.staff.note(\''+b.id+'\')">Nota</button>';
      if(canReward) acts+='<button type="button" class="btn-sm gold" onclick="IMP.staff.reward(\''+b.id+'\')">Canjear recompensa (−'+S.REWARD.discount+' €)</button>';
      acts+='<button type="button" class="btn-sm danger" onclick="IMP.staff.cancel(\''+b.id+'\')">Cancelar</button>';
    } else if(b.status==='completed' && enc){
      acts+='<button type="button" class="btn-sm" onclick="IMP.staff.reopen(\''+b.id+'\')">Reabrir</button>';
    } else if(b.status==='cancelled' && enc){
      acts+='<button type="button" class="btn-sm" onclick="IMP.staff.reactivate(\''+b.id+'\')">Reactivar</button>';
    }
    if(c && p && p.rewardAvailable && b.status==='confirmed' && !b.rewardApplied && enc){
      html+='<div class="agenda-note gold">Recompensa disponible: '+p.rewards+' × '+S.REWARD.discount+' € de descuento.</div>';
    }
    if(acts) html+='<div class="agenda-actions">'+acts+'</div>';
    if(state.moveId===b.id) html+=movePanel(b,barber);
    return html+'</div>';
  }

  function blockCard(k, enc){
    var who=k.barberId?(S.barberById(k.barberId)||{}).name:'Toda la barbería';
    return '<div class="agenda-card block-card"><div class="agenda-top"><div>'+
      '<div class="agenda-time">'+k.start+'–'+k.end+' · Bloqueado</div>'+
      '<div class="agenda-meta">'+S.esc(who)+' · '+S.esc(k.reason)+'</div>'+
      '</div>'+(enc?'<button type="button" class="btn-sm danger" onclick="IMP.staff.removeBlock(\''+k.id+'\')">Quitar</button>':'')+'</div></div>';
  }

  function agendaHtml(barber){
    var enc=barber.role==='Encargado', date=state.date, db=S.load();
    var filter=enc?state.filter:barber.id;
    var barIds=filter==='all'?['yoharison','albert']:[filter];
    var items=[], bookings=[];
    barIds.forEach(function(bid){
      S.bookingsOn(bid,date).forEach(function(b){ bookings.push(b); items.push({kind:'b', _t:S.toMin(b.time), barberName:b.barberName, b:b}); });
    });
    db.blocks.forEach(function(k){
      if(k.date!==date) return;
      if(enc ? (filter==='all' || !k.barberId || k.barberId===filter) : (!k.barberId || k.barberId===barber.id)){
        items.push({kind:'k', _t:S.toMin(k.start), k:k});
      }
    });
    items.sort(byTime);
    var total=0, done=0, exp=0;
    bookings.forEach(function(b){
      if(b.status==='cancelled') return;
      total++;
      if(b.status==='completed') done+=b.price;
      if(b.status==='confirmed') exp+=b.price;
    });

    var html='<div class="p-row agenda-nav">'+
      '<button type="button" class="btn-sm" onclick="IMP.staff.shiftDate(-1)" aria-label="Día anterior">‹</button>'+
      '<input type="date" class="p-input" style="max-width:160px" value="'+date+'" onchange="IMP.staff.goDate(this.value)">'+
      '<button type="button" class="btn-sm" onclick="IMP.staff.shiftDate(1)" aria-label="Día siguiente">›</button>'+
      '<button type="button" class="btn-sm" onclick="IMP.staff.goToday()">Hoy</button>'+
      '<span class="agenda-daylabel">'+S.esc(S.dayLabel(date))+' · '+S.esc(S.niceDate(date))+'</span>'+
    '</div>';
    html+='<div class="p-row" style="margin-bottom:10px">';
    if(enc){
      html+='<select class="p-select" onchange="IMP.staff.setFilter(this.value)">'+
        '<option value="all"'+(filter==='all'?' selected':'')+'>Todos los barberos</option>'+
        S.BARBERS.map(function(x){return '<option value="'+x.id+'"'+(filter===x.id?' selected':'')+'>'+S.esc(x.name)+'</option>'}).join('')+
      '</select>';
    }
    html+='<span class="stat-inline">'+total+' cita'+(total===1?'':'s')+' · Realizado: '+done+' € · Previsto: '+exp+' €</span></div>';

    if(!items.length){
      html+='<div class="empty">Sin citas ni bloqueos para este día.</div>';
      return html;
    }
    items.forEach(function(it){
      html+= it.kind==='b' ? bookingCard(it.b, barber, db) : blockCard(it.k, enc);
    });
    return html;
  }

  /* ---------------- próximos 7 días ---------------- */
  function upcomingHtml(barber){
    var enc=barber.role==='Encargado', t0=S.today(), html='';
    var db=S.load(), any=false;
    for(var d=0; d<=7; d++){
      var date=S.addDays(t0,d);
      var list=db.bookings.filter(function(b){
        if(b.date!==date) return false;
        if(!enc && b.barberId!==barber.id) return false;
        if(b.status==='cancelled'||b.status==='noshow') return false;
        return true;
      }).sort(function(a,b){return S.toMin(a.time)-S.toMin(b.time)});
      if(!list.length) continue;
      any=true;
      html+='<div class="up-day"><div class="up-dayhead"><strong>'+S.esc(S.dayLabel(date))+'</strong> · '+S.esc(S.niceDate(date))+
        '<button type="button" class="btn-sm" style="float:right" onclick="IMP.staff.jumpTo(\''+date+'\')">Abrir día</button></div>';
      list.forEach(function(b){
        var c=custOf(db,b.customerId);
        html+='<div class="up-row"><span class="up-time">'+b.time+'–'+b.end+'</span><span class="up-main">'+S.esc(b.serviceName)+' · '+S.esc(c?c.name:'Cliente')+'</span><span class="up-barber">'+S.esc(b.barberName)+'</span>'+statusBadge(b.status)+'</div>';
      });
      html+='</div>';
    }
    return any?html:'<div class="empty">No hay citas en los próximos 7 días.</div>';
  }

  /* ---------------- clientes ---------------- */
  function clientsHtml(){
    if(state.clientId){
      var c=S.customerById(state.clientId);
      if(!c){ state.clientId=null; }
      else {
        var db=S.load(), st=S.customerStats(c.id), p=S.stampsProgress(c.stamps);
        var html='<div class="p-row"><button type="button" class="btn-sm" onclick="IMP.staff.backClients()">‹ Volver a clientes</button></div>';
        html+='<div class="ficha-head"><h3>'+S.esc(c.name)+'</h3><div class="p-muted">'+S.esc(c.email)+(c.phone?' · '+S.esc(c.phone):'')+'</div></div>';
        html+='<div class="stat-row">'+
          '<div class="stat"><strong>'+st.visits+'</strong><span>visita'+(st.visits===1?'':'s')+'</span></div>'+
          '<div class="stat"><strong>'+st.spent+' €</strong><span>gastado</span></div>'+
          '<div class="stat"><strong>'+st.noshows+'</strong><span>no-show'+(st.noshows===1?'':'s')+'</span></div>'+
          '<div class="stat"><strong>'+(st.upcoming?S.niceDate(st.upcoming.date):'—')+'</strong><span>próxima cita</span></div>'+
        '</div>';
        html+=IMP.loyalty.card(c);
        html+='<div class="p-row" style="margin-top:8px">'+
          '<button type="button" class="btn-sm" onclick="IMP.staff.adjustStamps(\''+c.id+'\',1)">+1 sello (referido / reseña / cumpleaños)</button>'+
          '<button type="button" class="btn-sm" onclick="IMP.staff.adjustStamps(\''+c.id+'\',-1)">−1 sello</button>'+
        '</div>';
        html+='<h3 class="p-title" style="margin-top:20px">Notas del cliente</h3>'+
          '<textarea class="p-textarea" id="staff-client-notes" rows="3" placeholder="Preferencias, alergias, estilo...">'+S.esc(c.notes||'')+'</textarea>'+
          '<div class="p-row" style="margin-top:8px"><button type="button" class="btn-sm primary" onclick="IMP.staff.saveClientNotes(\''+c.id+'\')">Guardar nota</button></div>';
        var hist=S.customerBookings(c.id);
        html+='<h3 class="p-title" style="margin-top:20px">Historial de citas</h3>';
        if(!hist.length) html+='<p class="p-muted">Sin citas registradas.</p>';
        else {
          html+='<div class="hist-list">';
          hist.forEach(function(b){
            html+='<div class="hist-row"><div><strong>'+S.esc(S.niceDate(b.date))+' · '+b.time+'</strong><br><span class="p-muted">'+S.esc(b.serviceName)+' · '+S.esc(b.barberName)+' · '+b.price+' €</span></div><div>'+statusBadge(b.status)+'</div></div>';
          });
          html+='</div>';
        }
        html+='<h3 class="p-title" style="margin-top:20px">Movimientos de sellos</h3>'+IMP.loyalty.log(c);
        return html;
      }
    }
    var db2=S.load();
    var customers=db2.customers.slice().sort(function(a,b){return a.name.localeCompare(b.name,'es')});
    var html2='<input type="text" class="p-input" id="staff-client-q" placeholder="Buscar por nombre, correo o teléfono…" oninput="IMP.staff.filterClients(this.value)">';
    if(!customers.length) return html2+'<div class="empty">Todavía no hay clientes.</div>';
    html2+='<div class="client-list" style="margin-top:12px">';
    customers.forEach(function(c){
      var st=S.customerStats(c.id), p=S.stampsProgress(c.stamps);
      var search=(c.name+' '+c.email+' '+c.phone).toLowerCase();
      html2+='<button type="button" class="client-row" data-search="'+S.esc(search)+'" onclick="IMP.staff.openClient(\''+c.id+'\')">'+
        '<div class="client-row-main"><strong>'+S.esc(c.name)+'</strong><span class="p-muted">'+S.esc(c.email)+(c.phone?' · '+S.esc(c.phone):'')+'</span></div>'+
        '<div class="client-row-meta">'+
          '<span class="mini-tag">'+st.visits+' visita'+(st.visits===1?'':'s')+'</span>'+
          '<span class="mini-tag">'+st.spent+' €</span>'+
          '<span class="mini-tag'+(p.rewardAvailable?' gold':'')+'">'+(p.rewardAvailable?'Recompensa lista':p.stamps+' sello'+(p.stamps===1?'':'s'))+'</span>'+
          (st.upcoming?'<span class="mini-tag">Próx. '+S.esc(S.niceDate(st.upcoming.date))+'</span>':'')+
        '</div>'+
      '</button>';
    });
    return html2+'</div>';
  }

  /* ---------------- bloqueos ---------------- */
  function blocksHtml(){
    var db=S.load(), t0=S.today();
    var html='<form class="panel-box" onsubmit="IMP.staff.addBlock(event)">'+
      '<div class="p-muted" style="margin-bottom:8px">Bloquear una franja para un barbero o para toda la barbería (ausencias, descansos, gestiones).</div>'+
      '<div class="form-grid">'+
        '<div><label class="p-label" for="blk-barber">Barbero</label><select class="p-select" id="blk-barber"><option value="">Toda la barbería</option>'+S.BARBERS.map(function(b){return '<option value="'+b.id+'">'+S.esc(b.name)+'</option>'}).join('')+'</select></div>'+
        '<div><label class="p-label" for="blk-date">Fecha</label><input class="p-input" id="blk-date" type="date" min="'+t0+'" value="'+state.date+'"></div>'+
        '<div><label class="p-label" for="blk-start">Desde</label><input class="p-input" id="blk-start" type="time" step="1800" value="16:00"></div>'+
        '<div><label class="p-label" for="blk-end">Hasta</label><input class="p-input" id="blk-end" type="time" step="1800" value="17:00"></div>'+
      '</div>'+
      '<label class="p-label" for="blk-reason" style="margin-top:8px">Motivo</label><input class="p-input" id="blk-reason" type="text" placeholder="Gestión personal, descanso, ausencia…">'+
      '<div style="margin-top:10px"><button type="submit" class="btn-sm primary">Añadir bloqueo</button></div>'+
    '</form>';
    html+='<h3 class="p-title" style="margin-top:20px">Bloqueos</h3>';
    if(!db.blocks.length) return html+'<p class="p-muted">No hay bloqueos.</p>';
    html+='<div class="appt-list">';
    db.blocks.slice().sort(function(a,b){return (a.date+a.start)<(b.date+b.start)?-1:1}).forEach(function(k){
      html+=blockCard(k,true);
    });
    return html+'</div>';
  }

  /* ---------------- automatización ---------------- */
  function waMsg(m, scheduled){
    var db=S.load(), c=custOf(db,m.customerId);
    var when=scheduled?S.fmtDateTime(m.dueAt):S.fmtDateTime(m.sentAt||m.dueAt);
    var html='<div class="wa-msg'+(scheduled?' scheduled':'')+'">'+
      '<div class="wa-head"><span>'+S.esc(IMP.auto.LABELS[m.rule]||m.rule)+' · '+(scheduled?'Programado · ':'Enviado · ')+S.esc(when)+'</span>'+
      '<span>'+S.esc(c?c.name:'Cliente')+(m.to?' · '+S.esc(m.to):'')+'</span></div>'+
      '<div class="wa-body">'+S.esc(m.body)+'</div>'+
      (scheduled?'<div class="agenda-actions" style="margin-top:8px"><button type="button" class="btn-sm" onclick="IMP.staff.sendNow(\''+m.id+'\')">Enviar ahora (demo)</button></div>':'')+
    '</div>';
    return html;
  }
  function autoHtml(){
    var db=S.load(), msgs=db.messages||[], enc=isEnc();
    if(!enc) return '';
    var scheduled=msgs.filter(function(m){return m.status!=='sent'}).sort(function(a,b){return a.dueAt<b.dueAt?-1:1});
    var sent=msgs.filter(function(m){return m.status==='sent'}).sort(function(a,b){return (b.sentAt||'')<(a.sentAt||'')?-1:1});
    var html='<div class="panel-box note-box"><div class="p-muted"><strong>WhatsApp — envío simulado.</strong> Esta demo no conecta con ningún proveedor real: los mensajes se generan y "envían" en el propio navegador (también al reabrir la página si estaban pendientes). Para envíos reales con la web cerrada hace falta un backend (WhatsApp Business Cloud API / Twilio) y consentimiento RGPD.</div></div>';
    html+='<div class="stat-row">'+
      '<div class="stat"><strong>'+sent.length+'</strong><span>enviados (simulado)</span></div>'+
      '<div class="stat"><strong>'+scheduled.length+'</strong><span>programados</span></div>'+
    '</div>';
    html+='<h3 class="p-title" style="margin-top:20px">Reglas automáticas</h3>';
    IMP.auto.RULES.forEach(function(r){
      var cur=db.rules[r.id]||{on:false};
      html+='<div class="rule-box'+(cur.on?'':' off')+'">'+
        '<div class="rule-head">'+
          '<label class="rule-toggle"><input type="checkbox" class="chk"'+(cur.on?' checked':'')+' onchange="IMP.staff.toggleRule(\''+r.id+'\',this.checked)"><span class="rule-name">'+S.esc(r.name)+'</span></label>'+
          (r.param?'<span class="rule-param"><input type="number" class="p-input p-num" min="1" max="240" value="'+(cur[r.param]||r.def)+'" onchange="IMP.staff.setParam(\''+r.id+'\',this.value)"><span class="p-muted">'+S.esc(r.paramLabel)+'</span></span>':'')+
        '</div>'+
        '<div class="p-muted">'+S.esc(r.desc)+'</div>';
      var tpls=IMP.auto.TEMPLATES.filter(function(t){return t.rule===r.id});
      tpls.forEach(function(t){
        html+='<details class="tpl-box"><summary>Editar mensaje · '+S.esc(t.name)+'</summary>'+
          '<textarea class="p-textarea" id="tpl-'+t.key+'" rows="5">'+S.esc(db.templates[t.key]||'')+'</textarea>'+
          '<div class="p-row" style="margin-top:8px"><button type="button" class="btn-sm" onclick="IMP.staff.saveTemplate(\''+t.key+'\')">Guardar mensaje</button></div>'+
        '</details>';
      });
      html+='</div>';
    });
    html+='<p class="p-muted" style="margin-top:8px">Variables: <code>{nombre}</code> <code>{servicio}</code> <code>{barbero}</code> <code>{fecha}</code> <code>{hora}</code> <code>{cuando}</code> <code>{precio}</code> <code>{sellos}</code> <code>{restantes}</code> <code>{dias}</code> <code>{negocio}</code></p>';

    html+='<h3 class="p-title" style="margin-top:22px">Bandeja de salida · Programados ('+scheduled.length+')</h3>';
    html+=scheduled.length?'<div class="wa-list">'+scheduled.map(function(m){return waMsg(m,true)}).join('')+'</div>':'<p class="p-muted">No hay mensajes programados.</p>';

    html+='<h3 class="p-title" style="margin-top:22px">Enviados ('+sent.length+')</h3>';
    if(!sent.length){ html+='<p class="p-muted">Todavía no se ha enviado ningún mensaje.</p>'; }
    else {
      var show=state.sentAll?sent:sent.slice(0,15);
      html+='<div class="wa-list">'+show.map(function(m){return waMsg(m,false)}).join('')+'</div>';
      if(sent.length>15){
        html+='<div class="p-row" style="margin-top:8px"><button type="button" class="btn-sm" onclick="IMP.staff.toggleSentAll()">'+(state.sentAll?'Ver solo los últimos 15':'Ver todos ('+sent.length+')')+'</button></div>';
      }
    }
    html+='<h3 class="p-title" style="margin-top:26px">Datos de la demo</h3>'+
      '<div class="p-row"><button type="button" class="btn-sm danger" onclick="IMP.staff.resetDemo()">Reiniciar datos demo</button><span class="p-muted">Borra las citas, clientes y mensajes creados y vuelve a los datos de ejemplo.</span></div>';
    return html;
  }

  /* ---------------- render ---------------- */
  function render(){
    var loginEl=$('staff-login'), board=$('staff-board');
    if(!loginEl||!board) return;
    var barber=state.barberId?S.barberById(state.barberId):null;
    if(!barber){
      board.style.display='none'; board.innerHTML='';
      loginEl.style.display='block'; loginEl.innerHTML=loginHtml();
      return;
    }
    loginEl.style.display='none'; loginEl.innerHTML='';
    board.style.display='block';
    var enc=barber.role==='Encargado';
    var tabs=[['agenda','Agenda'],['proximos','Próximos 7 días']];
    if(enc) tabs.push(['clientes','Clientes'],['bloqueos','Bloqueos'],['automatizacion','Automatización']);
    if(!tabs.some(function(t){return t[0]===state.tab})) state.tab='agenda';
    var content = state.tab==='agenda'?agendaHtml(barber) : state.tab==='proximos'?upcomingHtml(barber) : state.tab==='clientes'?clientsHtml() : state.tab==='bloqueos'?blocksHtml() : autoHtml();
    board.innerHTML=
      '<div class="staff-head"><div class="p-userbar" style="border:0;padding:0;margin:0"><div><span class="p-hello">'+S.esc(barber.name)+'</span><span class="p-muted"> · '+S.esc(barber.role)+'</span></div>'+
      '<button type="button" class="btn-sm" onclick="IMP.staff.logout()">Salir</button></div></div>'+
      '<div class="p-tabs">'+tabs.map(function(t){return '<button type="button" class="p-tab'+(state.tab===t[0]?' active':'')+'" onclick="IMP.staff.tab(\''+t[0]+'\')">'+t[1]+'</button>'}).join('')+'</div>'+
      '<div class="p-body">'+flash()+content+'</div>';
  }

  IMP.staff={
    open:function(){
      var p=$('staff-portal'); if(!p) return;
      p.style.display='grid';
      var saved=null; try{ saved=sessionStorage.getItem(SESSION_KEY); }catch(e){}
      state.barberId = saved && S.barberById(saved) ? saved : null;
      state.pickId = state.pickId||'yoharison'; state.pin=''; state.loginErr='';
      state.tab='agenda'; state.date=S.today(); state.filter='all';
      state.moveId=null; state.clientId=null; state.msg=null; state.sentAll=false;
      render();
    },
    close:function(){ var p=$('staff-portal'); if(p) p.style.display='none'; },
    pick:function(id){ state.pickId=id; state.loginErr=''; render(); },
    onPin:function(el){ state.pin=String(el.value||'').replace(/\D/g,'').slice(0,4); el.value=state.pin; },
    login:function(e){
      if(e && e.preventDefault) e.preventDefault();
      var b=S.barberById(state.pickId);
      if(!b){ state.loginErr='Elige un perfil.'; render(); return; }
      if(String(state.pin)!==String(b.pin)){
        state.loginErr='PIN incorrecto. En la demo: Yoharison 1111 · Albert 2222.';
        render(); return;
      }
      state.barberId=b.id; state.loginErr=''; state.pin=''; state.tab='agenda'; state.date=S.today(); state.filter='all';
      try{ sessionStorage.setItem(SESSION_KEY,b.id); }catch(err){}
      state.msg=null;
      render();
    },
    logout:function(){
      try{ sessionStorage.removeItem(SESSION_KEY); }catch(e){}
      state.barberId=null; state.pin=''; state.msg=null; state.tab='agenda';
      render();
    },
    tab:function(t){ state.tab=t; state.moveId=null; state.msg=null; render(); },

    shiftDate:function(delta){ state.date=S.addDays(state.date,delta); state.moveId=null; state.msg=null; render(); },
    goDate:function(v){ if(/^\d{4}-\d{2}-\d{2}$/.test(v||'')){ state.date=v; state.moveId=null; state.msg=null; render(); } },
    goToday:function(){ state.date=S.today(); state.moveId=null; state.msg=null; render(); },
    setFilter:function(v){ state.filter=(v==='yoharison'||v==='albert')?v:'all'; state.moveId=null; render(); },
    jumpTo:function(date){ state.tab='agenda'; state.date=date; state.moveId=null; state.msg=null; render(); },

    complete:function(id){
      var res=S.completeBooking(id, actor().id);
      if(!res.ok){ setFlash(res.error,true); render(); return; }
      setFlash('Cita completada. Se ha generado el WhatsApp post-visita (simulado) y el sello si corresponde.');
      render();
    },
    noShow:function(id){
      if(!window.confirm('¿Marcar la cita como no presentada? El cliente no suma sello.')) return;
      var res=S.noShowBooking(id, actor().id);
      setFlash(res.ok?'Cita marcada como no presentada.':(res.error||'Error'), !res.ok); render();
    },
    cancel:function(id){
      if(!window.confirm('¿Cancelar esta cita? Se avisará al cliente por WhatsApp (simulado).')) return;
      var res=S.cancelBooking(id, actor().id, 'Cancelada por la barbería');
      setFlash(res.ok?'Cita cancelada. Aviso al cliente generado (simulado).':(res.error||'Error'), !res.ok); render();
    },
    reward:function(id){
      if(!window.confirm('¿Aplicar la recompensa? Se descontarán '+S.REWARD.stamps+' sellos y '+S.REWARD.discount+' € del precio de esta cita.')) return;
      var res=S.applyReward(id, actor().id);
      setFlash(res.ok?'Recompensa aplicada. Precio actualizado a '+res.booking.price+' €.':(res.error||'Error'), !res.ok); render();
    },
    note:function(id){
      var b=S.bookingById(id); if(!b) return;
      var txt=window.prompt('Nota para esta cita:', b.notes||'');
      if(txt===null) return;
      S.setBookingNote(id, txt, actor().id);
      setFlash('Nota guardada.'); render();
    },
    reopen:function(id){
      if(!isEnc()) return;
      if(!window.confirm('¿Reabrir la cita? Se devolverá el sello si se había sumado.')) return;
      var res=S.reopenBooking(id, actor().id);
      setFlash(res.ok?'Cita reabierta.':(res.error||'Error'), !res.ok); render();
    },
    reactivate:function(id){
      if(!isEnc()) return;
      var res=S.reactivateBooking(id, actor().id);
      setFlash(res.ok?'Cita reactivada.':(res.error||'Error'), !res.ok); render();
    },
    startMove:function(id){
      var b=S.bookingById(id); if(!b) return;
      if(state.moveId===id){ state.moveId=null; }
      else { state.moveId=id; state.moveDate=b.date; state.moveBarber=b.barberId; }
      state.msg=null; render();
    },
    moveDate:function(id,v){ state.moveId=id; state.moveDate=v; render(); },
    moveBarber:function(id,v){ state.moveId=id; state.moveBarber=v; render(); },
    cancelMove:function(){ state.moveId=null; state.moveDate=null; state.moveBarber=null; render(); },
    doMove:function(id,time){
      var b=S.bookingById(id); if(!b) return;
      var res=S.rescheduleBooking(id,{date:state.moveDate||b.date, time:time, barberId:state.moveBarber||b.barberId}, actor().id);
      if(!res.ok){ setFlash(res.error||'No se pudo mover.',true); render(); return; }
      state.moveId=null; state.moveDate=null; state.moveBarber=null;
      setFlash('Cita movida a '+S.niceDate(res.booking.date)+' · '+time+' con '+res.booking.barberName+'. Aviso al cliente generado (simulado).');
      render();
    },
    removeBlock:function(id){
      if(!isEnc()) return;
      if(!window.confirm('¿Quitar este bloqueo?')) return;
      var res=S.removeBlock(id);
      setFlash(res.ok?'Bloqueo eliminado.':(res.error||'Error'), !res.ok); render();
    },
    addBlock:function(e){
      if(e && e.preventDefault) e.preventDefault();
      if(!isEnc()) return;
      var res=S.addBlock({barberId:$('blk-barber').value||null, date:$('blk-date').value, start:$('blk-start').value, end:$('blk-end').value, reason:$('blk-reason').value});
      setFlash(res.ok?'Bloqueo añadido.':(res.error||'Error'), !res.ok); render();
    },

    openClient:function(id){ state.clientId=id; state.msg=null; render(); },
    backClients:function(){ state.clientId=null; state.msg=null; render(); },
    filterClients:function(q){
      q=String(q||'').trim().toLowerCase();
      document.querySelectorAll('#staff-board .client-row').forEach(function(el){
        el.style.display=!q || (el.dataset.search||'').indexOf(q)>=0 ? '' : 'none';
      });
    },
    saveClientNotes:function(id){
      var el=$('staff-client-notes'); if(!el) return;
      S.updateCustomer(id,{notes:el.value});
      setFlash('Nota del cliente guardada.'); render();
    },
    adjustStamps:function(id,delta){
      if(!isEnc()) return;
      var reason=window.prompt(delta>0?'Motivo del sello extra (referido, reseña Google, cumpleaños…):':'Motivo del ajuste negativo:','Ajuste manual');
      if(reason===null) return;
      var res=S.adjustStamps(id, delta, String(reason||'Ajuste manual'), actor().id);
      setFlash(res.ok?(delta>0?'Sello añadido.':'Sello descontado.'):(res.error||'Error'), !res.ok); render();
    },

    toggleRule:function(id,checked){
      if(!isEnc()) return;
      IMP.auto.setRule(id, checked, null);
      setFlash('Regla actualizada.'); render();
    },
    setParam:function(id,val){
      if(!isEnc()) return;
      var db=S.load(), r=db.rules[id];
      IMP.auto.setRule(id, r?r.on:false, val);
      setFlash('Ajuste guardado.'); render();
    },
    saveTemplate:function(key){
      if(!isEnc()) return;
      var el=$('tpl-'+key); if(!el) return;
      IMP.auto.setTemplate(key, el.value);
      setFlash('Mensaje guardado.'); render();
    },
    sendNow:function(id){
      if(!isEnc()) return;
      var res=IMP.auto.sendNow(id);
      setFlash(res.ok?'Mensaje enviado (simulado).':(res.error||'Error'), !res.ok); render();
    },
    toggleSentAll:function(){ state.sentAll=!state.sentAll; render(); },
    resetDemo:function(){
      if(!isEnc()) return;
      if(!window.confirm('¿Reiniciar los datos de la demo? Se borrarán las citas, clientes y mensajes creados.')) return;
      S.reset();
      state.date=S.today(); state.clientId=null; state.tab='agenda'; state.moveId=null; state.sentAll=false;
      setFlash('Datos demo reiniciados.');
      render();
    }
  };

  window.openStaffPortal=function(){ IMP.staff.open(); return false; };

  window.addEventListener('storage', function(e){
    if(e.key===S.KEY){
      var p=$('staff-portal');
      if(p && p.style.display==='grid') render();
    }
  });
})();
