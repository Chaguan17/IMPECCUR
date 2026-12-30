window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store;

  var RULES = [
    {id:'confirmation', name:'Confirmación de cita', desc:'WhatsApp automático al cliente en cuanto reserva.', template:'confirmation'},
    {id:'reminder24', name:'Recordatorio 24 h antes', desc:'Aviso el día anterior a la cita.', param:'hours', paramLabel:'Horas antes', def:24},
    {id:'reminder2', name:'Recordatorio 2 h antes', desc:'Aviso el mismo día de la cita.', param:'hours', paramLabel:'Horas antes', def:2},
    {id:'postVisit', name:'Mensaje post-visita', desc:'Al marcar la cita como completada: gracias, reseña y sellos.', template:'postVisit'},
    {id:'reactivation', name:'Reactivación', desc:'Para clientes sin visita reciente y sin cita próxima.', param:'days', paramLabel:'Días sin visita', def:30},
    {id:'change', name:'Avisos de cambio', desc:'Aviso al cliente al cancelar o reprogramar una cita.'}
  ];
  var TEMPLATES = [
    {key:'confirmation', name:'Confirmación', rule:'confirmation'},
    {key:'reminder24', name:'Recordatorio 24 h antes', rule:'reminder24'},
    {key:'reminder2', name:'Recordatorio 2 h antes', rule:'reminder2'},
    {key:'postVisit', name:'Post-visita', rule:'postVisit'},
    {key:'reactivation', name:'Reactivación', rule:'reactivation'},
    {key:'rescheduled', name:'Cita reprogramada', rule:'change'},
    {key:'cancelled', name:'Cita cancelada', rule:'change'}
  ];
  var LABELS = {confirmation:'Confirmación', reminder24:'Recordatorio 24 h', reminder2:'Recordatorio 2 h', postVisit:'Post-visita', reactivation:'Reactivación', change:'Aviso de cambio'};

  function ruleById(id){for(var i=0;i<RULES.length;i++) if(RULES[i].id===id) return RULES[i]; return null}

  function applyVars(tpl, vars){
    return String(tpl||'').replace(/\{(\w+)\}/g, function(m, k){ return vars[k]!=null ? vars[k] : m; });
  }
  function firstName(name){return String(name||'cliente').trim().split(/\s+/)[0]}
  function sellosLabel(n){return (n||0)+' sello'+((n||0)===1?'':'s')}
  function restantesSentence(stamps){
    var p=S.stampsProgress(stamps);
    if(p.rewardAvailable) return '¡Tienes '+(p.rewards>1?p.rewards+' recompensas listas':'una recompensa lista')+' para '+S.REWARD.discount+' € de descuento!';
    return 'Te '+(p.remaining===1?'falta':'faltan')+' '+p.remaining+' sello'+(p.remaining===1?'':'s')+' para '+S.REWARD.discount+' € de descuento.';
  }
  function varsFor(b, c, extra){
    var v={
      nombre:firstName(c.name),
      servicio:b.serviceName,
      barbero:b.barberName,
      fecha:S.niceDate(b.date),
      hora:b.time,
      cuando:S.niceDate(b.date)+' · '+b.time+' h',
      precio:b.price+' €',
      sellos:sellosLabel(c.stamps||0),
      restantes:restantesSentence(c.stamps||0),
      negocio:S.NEGOCIO,
      dias:''
    };
    if(extra) Object.keys(extra).forEach(function(k){v[k]=extra[k]});
    return v;
  }

  function buildWants(db, now){
    var wants={}, rules=db.rules||{}, tpl=db.templates||{};
    function custOf(b){
      for(var i=0;i<db.customers.length;i++) if(db.customers[i].id===b.customerId) return db.customers[i];
      return null;
    }
    function want(id, rule, b, c, dueMs, body){
      if(!c) return;
      wants[id]={rule:rule, bookingId:b?b.id:null, customerId:c.id, to:c.phone||'', dueAt:new Date(dueMs).toISOString(), body:body};
    }
    db.bookings.forEach(function(b){
      var c=custOf(b); if(!c) return;
      var start=S.startMs(b);
      if(rules.confirmation && rules.confirmation.on && b.createdAt){
        var cMs=Date.parse(b.createdAt)||now;
        want('conf:'+b.id,'confirmation',b,c,cMs,applyVars(tpl.confirmation,varsFor(b,c)));
      }
      if(b.status==='confirmed' && start>now){
        if(rules.reminder24 && rules.reminder24.on){
          var h24=(+rules.reminder24.hours)||24;
          want('r24:'+b.id,'reminder24',b,c,start-h24*3600*1000,applyVars(tpl.reminder24,varsFor(b,c)));
        }
        if(rules.reminder2 && rules.reminder2.on){
          var h2=(+rules.reminder2.hours)||2;
          want('r2:'+b.id,'reminder2',b,c,start-h2*3600*1000,applyVars(tpl.reminder2,varsFor(b,c)));
        }
      }
      if(rules.postVisit && rules.postVisit.on && b.status==='completed' && b.completedAt){
        var v=varsFor(b,c);
        if(b.rewardApplied){
          v.restantes='Hoy no sumas sello por la recompensa aplicada.';
        } else {
          v.restantes='Sello conseguido. Ya llevas '+sellosLabel(c.stamps||0)+'. '+restantesSentence(c.stamps||0);
        }
        want('post:'+b.id,'postVisit',b,c,Date.parse(b.completedAt)||now,applyVars(tpl.postVisit,v));
      }
      if(rules.change && rules.change.on){
        (b.history||[]).forEach(function(h, idx){
          if(!h || !h.at) return;
          var at=Date.parse(h.at)||now;
          if(h.type==='rescheduled'){
            want('chg:'+b.id+':'+idx,'change',b,c,at,applyVars(tpl.rescheduled,varsFor(b,c)));
          } else if(h.type==='cancelled'){
            want('can:'+b.id+':'+idx,'change',b,c,at,applyVars(tpl.cancelled,varsFor(b,c)));
          }
        });
      }
    });
    if(rules.reactivation && rules.reactivation.on){
      var days=(+rules.reactivation.days)||30;
      db.customers.forEach(function(c){
        var last=null, hasUpcoming=false;
        db.bookings.forEach(function(b){
          if(b.customerId!==c.id) return;
          if(b.status==='completed' && (!last || (b.date+' '+b.time)>(last.date+' '+last.time))) last=b;
          if(b.status==='confirmed' && S.startMs(b)>now) hasUpcoming=true;
        });
        if(!last || hasUpcoming) return;
        var dueMs=S.madridMs(S.addDays(last.date, days),'11:00');
        var v=varsFor(last,c,{dias:days});
        // Usa el estado de sellos actual del cliente (no el de la última cita)
        v.sellos=sellosLabel(c.stamps||0);
        v.restantes=restantesSentence(c.stamps||0);
        want('reac:'+c.id+':'+last.date,'reactivation',last,c,dueMs,applyVars(tpl.reactivation,v));
      });
    }
    return wants;
  }

  function tick(silent){
    if(tick._in) return;
    tick._in=true;
    try{
      var db=S.load(), now=Date.now();
      var wants=buildWants(db, now);
      var byId={}; db.messages.forEach(function(m){byId[m.id]=m});
      var changed=false;
      Object.keys(wants).forEach(function(id){
        var w=wants[id], cur=byId[id];
        if(!cur){
          var dueMs=Date.parse(w.dueAt); if(isNaN(dueMs)) dueMs=now;
          var isDue=dueMs<=now;
          db.messages.push(Object.assign({id:id}, w, {status:isDue?'sent':'scheduled', sentAt:isDue?new Date(now).toISOString():null, createdAt:new Date(now).toISOString()}));
          changed=true;
        } else if(cur.status==='scheduled'){
          if(cur.dueAt!==w.dueAt || cur.body!==w.body || cur.to!==w.to){ cur.dueAt=w.dueAt; cur.body=w.body; cur.to=w.to; changed=true; }
          var ms=Date.parse(w.dueAt);
          if(!isNaN(ms) && ms<=now){ cur.status='sent'; cur.sentAt=new Date(now).toISOString(); changed=true; }
        }
      });
      db.messages=db.messages.filter(function(m){
        if(m.status==='sent') return true;
        if(wants[m.id]) return true;
        changed=true; return false;
      });
      if(changed){
        S._write(db);
        if(!silent) S._notifySubs();
      }
      return db.messages;
    } finally { tick._in=false; }
  }

  function sendNow(id){
    var db=S.load(), m=null;
    db.messages.forEach(function(x){if(x.id===id) m=x});
    if(!m || m.status!=='scheduled') return {ok:false,error:'El mensaje ya no está programado.'};
    m.status='sent'; m.sentAt=new Date().toISOString();
    S._write(db);
    tick(false);
    S._notifySubs();
    return {ok:true};
  }
  function setRule(id, on, val){
    var db=S.load(), r=db.rules[id];
    if(!r) return;
    r.on=!!on;
    if(val!=null && val!=='') r[ruleById(id).param]=Math.max(1, Math.round(+val)||ruleById(id).def);
    S._write(db);
    tick(false);
    S._notifySubs();
  }
  function setTemplate(key, text){
    var db=S.load();
    if(typeof db.templates[key]!=='string') return;
    db.templates[key]=String(text||'');
    S._write(db);
    tick(false);
    S._notifySubs();
  }
  function messagesFor(bookingId){
    return S.load().messages.filter(function(m){return m.bookingId===bookingId}).sort(function(a,b){return (a.dueAt||'')<(b.dueAt||'')?-1:1});
  }
  function stats(){
    var list=S.load().messages, sent=0, scheduled=0;
    list.forEach(function(m){ if(m.status==='sent') sent++; else scheduled++; });
    return {sent:sent, scheduled:scheduled, total:list.length};
  }

  IMP.auto = {RULES:RULES, TEMPLATES:TEMPLATES, LABELS:LABELS, ruleById:ruleById, tick:tick, sendNow:sendNow, setRule:setRule, setTemplate:setTemplate, messagesFor:messagesFor, stats:stats, applyVars:applyVars, restantesSentence:restantesSentence};

  tick(false);
  setInterval(function(){ tick(false); }, 30000);
})();
