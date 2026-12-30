window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store;
  var SESSION_KEY='impeccur_client_email';
  var STATUS={confirmed:'Confirmada',completed:'Completada',cancelled:'Cancelada',noshow:'No presentada'};
  var DEMO=[
    {email:'carlos@demo.es',label:'Carlos Martín',desc:'3 sellos · próxima cita'},
    {email:'javier@demo.es',label:'Javier Ruiz',desc:'Recompensa lista'},
    {email:'andres@demo.es',label:'Andrés López',desc:'Sin próxima cita'}
  ];
  var state={tab:'proximas', moveId:null, moveDate:null, msg:null};

  function $(id){return document.getElementById(id)}
  function getEmail(){try{return (localStorage.getItem(SESSION_KEY)||'').toLowerCase()}catch(e){return ''}}
  function setEmail(e){try{ if(e) localStorage.setItem(SESSION_KEY,String(e).toLowerCase()); else localStorage.removeItem(SESSION_KEY); }catch(err){}}
  function current(){ var e=getEmail(); return e?S.findCustomerByEmail(e):null; }
  function flash(){
    if(!state.msg) return '';
    return '<p class="p-flash'+(state.msg.err?' err':'')+'">'+S.esc(state.msg.text)+'</p>';
  }
  function setFlash(text, err){ state.msg={text:text, err:!!err}; }
  function nextNotice(bookingId){
    var list=S.load().messages.filter(function(m){return m.bookingId===bookingId && m.status==='scheduled'});
    list.sort(function(a,b){return a.dueAt<b.dueAt?-1:1});
    return list[0]||null;
  }
  function noticeLine(b){
    var m=nextNotice(b.id);
    if(!m) return '';
    return '<div class="agenda-meta">WhatsApp programado ('+(IMP.auto.LABELS[m.rule]||m.rule)+'): '+S.esc(S.fmtDateTime(m.dueAt))+' · simulado</div>';
  }

  function renderLogin(body){
    var demo=S.DEMO||DEMO;
    var demoHtml='';
    demo.forEach(function(d){
      var c=S.findCustomerByEmail(d.email);
      if(!c) return;
      demoHtml+='<button type="button" class="demo-client" onclick="IMP.client.loginAs(\''+d.email+'\')"><span class="demo-name">'+S.esc(d.label)+'</span><span class="demo-desc">'+S.esc(d.desc)+'</span></button>';
    });
    body.innerHTML=
      '<div class="p-pad">'+
      '<h3 class="p-title">Entra en tu cuenta</h3>'+
      '<p class="p-muted">Accede con el correo que usaste al reservar. En esta demo no hay contraseña.</p>'+
      '<form class="p-form" onsubmit="IMP.client.login(event)">'+
        '<label for="cl-login-email">Correo electrónico</label>'+
        '<input class="p-input" id="cl-login-email" type="email" placeholder="tucorreo@ejemplo.com" autocomplete="email" required>'+
        '<p class="p-error" id="cl-login-err"></p>'+
        '<div><button class="btn-sm primary" type="submit">Entrar</button></div>'+
      '</form>'+
      (demoHtml?'<div class="cl-demo"><div class="p-muted" style="margin-bottom:6px">Clientes demo (un clic):</div>'+demoHtml+'</div>':'')+
      '</div>';
  }

  function upcomingHtml(c){
    var now=Date.now();
    var list=S.customerBookings(c.id).filter(function(b){return b.status==='confirmed' && S.startMs(b)>now}).sort(function(a,b){return S.startMs(a)-S.startMs(b)});
    if(!list.length){
      return '<div class="empty">No tienes citas próximas.<br><br><button type="button" class="btn-sm primary" onclick="IMP.client.book()">Reservar cita</button></div>';
    }
    var html='';
    list.forEach(function(b){
      var can=S.canModify(b);
      html+='<div class="agenda-card">'+
        '<div class="agenda-top"><div>'+
          '<div class="agenda-time">'+S.esc(S.dayLabel(b.date))+' · '+b.time+'–'+b.end+'</div>'+
          '<div class="agenda-svc">'+S.esc(b.serviceName)+'</div>'+
          '<div class="agenda-meta">con '+S.esc(b.barberName)+' ('+S.esc(b.barberRole)+') · '+b.price+' €'+(b.rewardApplied?' <span class="mini-tag">recompensa aplicada</span>':'')+' · Ref '+S.esc(b.id)+'</div>'+
        '</div><span class="status-badge confirmed">Confirmada</span></div>'+
        noticeLine(b)+
        (can?'':'<div class="agenda-meta">Ya no se puede cambiar online (menos de 2 h). Llama a la barbería.</div>')+
        '<div class="agenda-actions">'+
          (can?'<button type="button" class="btn-sm" onclick="IMP.client.startMove(\''+b.id+'\')">Reprogramar</button>':'')+
          (can?'<button type="button" class="btn-sm danger" onclick="IMP.client.cancel(\''+b.id+'\')">Cancelar</button>':'')+
          '<a class="btn-sm" href="'+S.icsHref(b)+'" download="impeccur-'+S.esc(b.id)+'.ics">Calendario</a>'+
        '</div>'+
        (state.moveId===b.id?movePanel(b):'')+
      '</div>';
    });
    html+='<div class="p-muted" style="margin-top:10px">Puedes cancelar o reprogramar hasta 2 h antes de la cita.</div>';
    return html;
  }

  function movePanel(b){
    var date=state.moveDate||b.date;
    var slots=S.slotsFor(date,b.barberId,b.serviceId,b.id);
    var html='<div class="move-panel"><div class="p-muted">Mismo servicio y barbero ('+S.esc(b.barberName)+'). Elige nueva fecha y hora:</div>'+
      '<div class="p-row" style="margin-top:8px"><input type="date" class="p-input" style="max-width:170px" min="'+S.today()+'" value="'+date+'" onchange="IMP.client.moveDate(\''+b.id+'\',this.value)"></div>';
    if(!slots.length){
      html+='<p class="p-muted" style="margin-top:8px">No hay huecos este día. Prueba otra fecha.</p>';
    } else {
      html+='<div class="slot-grid" style="margin-top:10px">';
      slots.forEach(function(s){
        if(s.status==='free') html+='<button type="button" class="slot" onclick="IMP.client.doMove(\''+b.id+'\',\''+s.time+'\')">'+s.time+'</button>';
        else html+='<div class="slot '+(s.taken?'taken':'disabled')+'">'+s.time+'</div>';
      });
      html+='</div>';
    }
    html+='<div class="p-row" style="margin-top:10px"><button type="button" class="btn-sm" onclick="IMP.client.cancelMove()">Cerrar</button></div></div>';
    return html;
  }

  function historyHtml(c){
    var now=Date.now();
    var list=S.customerBookings(c.id).filter(function(b){ return b.status==='completed'||b.status==='cancelled'||b.status==='noshow'||(b.status==='confirmed'&&S.startMs(b)<=now); });
    if(!list.length) return '<div class="empty">Todavía no hay visitas en tu historial.</div>';
    var st=S.customerStats(c.id);
    var html='<div class="hist-summary">'+
      '<div><strong>'+st.visits+'</strong><span>visita'+(st.visits===1?'':'s')+'</span></div>'+
      '<div><strong>'+st.spent+' €</strong><span>gastado</span></div>'+
      '<div><strong>'+S.stampsProgress(c.stamps).stamps+'</strong><span>sello'+(c.stamps===1?'':'s')+'</span></div>'+
    '</div>';
    list.forEach(function(b){
      var extra=(b.status==='completed' && b.stampAwarded)?' · +1 sello':'';
      html+='<div class="agenda-card">'+
        '<div class="agenda-top"><div>'+
          '<div class="agenda-time">'+S.esc(S.niceDate(b.date))+' · '+b.time+'</div>'+
          '<div class="agenda-svc">'+S.esc(b.serviceName)+'</div>'+
          '<div class="agenda-meta">con '+S.esc(b.barberName)+' · '+b.price+' €'+extra+' · Ref '+S.esc(b.id)+'</div>'+
        '</div><span class="status-badge '+b.status+'">'+(STATUS[b.status]||b.status)+'</span></div>'+
        '<div class="agenda-actions"><button type="button" class="btn-sm" onclick="IMP.client.repeat(\''+b.id+'\')">Repetir esta cita</button></div>'+
      '</div>';
    });
    return html;
  }

  function dataHtml(c){
    return flash()+
      '<form class="p-form" onsubmit="IMP.client.saveData(event)">'+
        '<label for="cl-name">Nombre completo</label><input class="p-input" id="cl-name" type="text" value="'+S.esc(c.name)+'" required>'+
        '<label for="cl-phone">Teléfono (WhatsApp)</label><input class="p-input" id="cl-phone" type="tel" value="'+S.esc(c.phone)+'">'+
        '<label>Correo electrónico (identidad de la cuenta)</label><input class="p-input" type="email" value="'+S.esc(c.email)+'" disabled>'+
        '<div><button class="btn-sm primary" type="submit">Guardar datos</button></div>'+
      '</form>'+
      '<h3 class="p-title" style="margin-top:22px">Movimientos de sellos</h3>'+
      IMP.loyalty.log(c);
  }

  function render(){
    var body=$('client-body'); if(!body) return;
    var c=current();
    if(!c){
      if(getEmail()) setEmail('');
      renderLogin(body);
      return;
    }
    var p=S.stampsProgress(c.stamps);
    var tabs=[['proximas','Próximas'],['historial','Historial'],['datos','Mis datos']];
    var html='<div class="p-pad" style="padding-bottom:0">'+
      '<div class="p-userbar"><div><span class="p-hello">Hola, '+S.esc(c.name.split(' ')[0])+'</span><span class="p-muted"> · '+S.esc(c.email)+'</span></div>'+
      '<button type="button" class="btn-sm" onclick="IMP.client.logout()">Cerrar sesión</button></div>'+
      IMP.loyalty.card(c)+
      flash()+
    '</div>'+
    '<div class="p-tabs">'+tabs.map(function(t){return '<button type="button" class="p-tab'+(state.tab===t[0]?' active':'')+'" onclick="IMP.client.tab(\''+t[0]+'\')">'+t[1]+'</button>'}).join('')+'</div>'+
    '<div class="p-body">'+
      (state.tab==='proximas'?upcomingHtml(c):state.tab==='historial'?historyHtml(c):dataHtml(c))+
    '</div>';
    body.innerHTML=html;
  }

  IMP.client={
    open:function(tab){
      var p=$('client-portal'); if(!p) return;
      if(tab) state.tab=tab;
      state.moveId=null; state.moveDate=null; state.msg=null;
      p.style.display='grid';
      render();
    },
    close:function(){ var p=$('client-portal'); if(p) p.style.display='none'; },
    tab:function(t){ state.tab=t; state.moveId=null; state.moveDate=null; state.msg=null; render(); },
    login:function(e){
      if(e && e.preventDefault) e.preventDefault();
      var em=String(($('cl-login-email')||{}).value||'').trim().toLowerCase();
      var err=$('cl-login-err');
      var c=S.findCustomerByEmail(em);
      if(!c){
        if(err) err.textContent='No hay ninguna cuenta con ese correo. Reserva tu primera cita y la crearemos automáticamente.';
        return;
      }
      setEmail(c.email);
      state.tab='proximas'; state.msg=null; state.moveId=null;
      render();
    },
    loginAs:function(email){
      var c=S.findCustomerByEmail(email);
      if(!c) return;
      setEmail(c.email);
      state.tab='proximas'; state.msg=null; state.moveId=null;
      render();
    },
    logout:function(){ setEmail(''); state.tab='proximas'; state.msg=null; state.moveId=null; render(); },
    book:function(){ this.close(); IMP.book.open(); },
    startMove:function(id){
      var b=S.bookingById(id); if(!b) return;
      state.moveId=id; state.moveDate=b.date; state.msg=null; render();
    },
    cancelMove:function(){ state.moveId=null; state.moveDate=null; render(); },
    moveDate:function(id,date){
      state.moveId=id; state.moveDate=date; render();
    },
    doMove:function(id,time){
      var b=S.bookingById(id); if(!b) return;
      var date=state.moveDate||b.date;
      var res=S.rescheduleBooking(id,{date:date,time:time},'client');
      if(!res.ok){ setFlash(res.error||'No se pudo mover la cita.', true); render(); return; }
      state.moveId=null; state.moveDate=null;
      setFlash('Cita movida a '+(S.niceDate(date))+' a las '+time+'. Te hemos avisado por WhatsApp (simulado).');
      render();
    },
    cancel:function(id){
      var b=S.bookingById(id); if(!b) return;
      if(!window.confirm('¿Cancelar tu cita de '+b.serviceName+' ('+S.niceDate(b.date)+' · '+b.time+')?')) return;
      var res=S.cancelBooking(id,'client','');
      if(!res.ok){ setFlash(res.error||'No se pudo cancelar la cita.', true); render(); return; }
      setFlash('Cita cancelada. Te hemos enviado un WhatsApp (simulado) con la confirmación.');
      render();
    },
    repeat:function(id){
      var b=S.bookingById(id); if(!b) return;
      this.close();
      IMP.book.open(null, b.barberId, b.serviceId);
    },
    saveData:function(e){
      if(e && e.preventDefault) e.preventDefault();
      var c=current(); if(!c) return;
      var res=S.updateCustomer(c.id,{name:$('cl-name').value, phone:$('cl-phone').value});
      if(!res.ok){ setFlash(res.error||'No se pudieron guardar los datos.', true); render(); return; }
      setFlash('Datos guardados.');
      render();
    }
  };

  window.addEventListener('storage', function(e){
    if(e.key===S.KEY){
      var p=$('client-portal');
      if(p && p.style.display==='grid') render();
    }
  });
})();
