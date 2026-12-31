window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP;
  var KEY='impeccur_db_v2', OLD_KEY='impeccur_bookings_v1', TZ='Europe/Madrid';

  var SERVICES = [
    {id:'corte',name:'Corte de caballero',dur:35,price:15},
    {id:'fade',name:'Taper fade · Low fade',dur:35,price:15},
    {id:'cejas',name:'Corte + cejas',dur:35,price:18},
    {id:'barba',name:'Corte + arreglo de barba',dur:65,price:23},
    {id:'jubilado',name:'Jubilado · Corte',dur:30,price:10}
  ];

  var BARBERS = [
    {id:'yoharison',name:'Yoharison',role:'Encargado',pin:'1111'},
    {id:'albert',name:'Albert',role:'Barbero',pin:'2222'}
  ];

  var HOURS = {
    Mon:[[600,840],[960,1230]],Tue:[[600,840],[960,1230]],Wed:[[600,840],[960,1230]],
    Thu:[[600,840],[960,1230]],Fri:[[600,840],[960,1230]],Sat:[[600,840],[960,1230]],
    Sun:[[660,1080]]
  };

  var REWARD = {stamps:5, discount:15};
  var CANCEL_HOURS = 2;

  /* ---------- utilidades de fecha (Europe/Madrid) ---------- */
  function pad(n){return (n<10?'0':'')+n}
  function partsInTZ(ms, opts){
    var p={};
    new Intl.DateTimeFormat('en-GB', Object.assign({timeZone:TZ}, opts)).formatToParts(new Date(ms)).forEach(function(x){p[x.type]=x.value});
    return p;
  }
  function today(){
    var p=partsInTZ(Date.now(), {year:'numeric',month:'2-digit',day:'2-digit'});
    return p.year+'-'+p.month+'-'+p.day;
  }
  function nowMin(){
    var p=partsInTZ(Date.now(), {hour:'2-digit',minute:'2-digit',hour12:false});
    return ((+p.hour)%24)*60+(+p.minute);
  }
  function nowIso(){return new Date().toISOString()}
  function toMin(hhmm){var a=String(hhmm).split(':');return (+a[0])*60+(+a[1])}
  function fmt(min){return pad(Math.floor(min/60))+':'+pad(min%60)}
  function addDays(date,n){
    var d=new Date(date+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10);
  }
  function dow(date){return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(date+'T12:00:00Z').getUTCDay()]}
  function tzOffset(ms){
    var p=partsInTZ(ms,{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
    var asUTC=Date.UTC(+p.year,+p.month-1,+p.day,(+p.hour)%24,+p.minute,+p.second);
    return asUTC-ms;
  }
  function madridMs(date,time){
    var d=date.split('-').map(Number), t=String(time).split(':').map(Number);
    var guess=Date.UTC(d[0],d[1]-1,d[2],t[0],t[1]);
    var off=tzOffset(guess), ts=guess-off, off2=tzOffset(ts);
    if(off2!==off) ts=guess-off2;
    return ts;
  }
  function startMs(b){return madridMs(b.date,b.time)}
  function endMs(b){return startMs(b)+b.dur*60000}
  function niceDate(date){
    var s=new Intl.DateTimeFormat('es-ES',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
    return s.charAt(0).toUpperCase()+s.slice(1);
  }
  function dayLabel(date){
    if(date===today()) return 'Hoy';
    if(date===addDays(today(),1)) return 'Mañana';
    return niceDate(date);
  }
  function fmtDateTime(iso){
    try{
      return new Intl.DateTimeFormat('es-ES',{timeZone:TZ,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(iso)).replace(',',' ·');
    }catch(e){return iso}
  }
  function fmtTime(iso){
    try{return new Intl.DateTimeFormat('es-ES',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(iso))}catch(e){return ''}
  }
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function genId(prefix){return prefix+'-'+Math.random().toString(36).slice(2,8).toUpperCase()}

  /* ---------- servicios / barberos ---------- */
  function serviceById(id){for(var i=0;i<SERVICES.length;i++)if(SERVICES[i].id===id)return SERVICES[i];return null}
  function barberById(id){for(var i=0;i<BARBERS.length;i++)if(BARBERS[i].id===id)return BARBERS[i];return null}

  /* ---------- estado base / persistencia ---------- */
  function defaultRules(){
    return {
      confirmation:{on:true},
      reminder24:{on:true,hours:24},
      reminder2:{on:true,hours:2},
      postVisit:{on:true},
      reactivation:{on:true,days:30},
      change:{on:true}
    };
  }
  function defaultTemplates(){
    return {
      confirmation:'¡Listo, {nombre}! Tu cita en {negocio} está confirmada.\n\n{servicio} con {barbero}\n{cuando}\nPrecio: {precio}\n\nPuedes gestionar o cambiar tu cita desde "Mi cuenta" en nuestra web.\nCalle de Emilio Ferrari 14, Madrid',
      reminder24:'Hola {nombre}, te recordamos tu cita de mañana:\n\n{servicio} con {barbero}\n{cuando}\n\nSi no puedes venir, puedes reprogramarla o cancelarla desde "Mi cuenta". ¡Te esperamos!',
      reminder2:'Hola {nombre}, hoy es tu día. Tu {servicio} con {barbero} es a las {hora}. ¡Te esperamos en {negocio}!',
      postVisit:'¡Gracias por tu visita, {nombre}!\n\nEsperamos que disfrutes tu {servicio}.\n{restantes}\n\n¿Nos dejas una reseña? ¡Gracias!\nHasta la próxima.',
      reactivation:'Hola {nombre}, hace {dias} días que no te vemos por {negocio}. ¿Te damos un retoque?\n\nLlevas {sellos}. {restantes}\nReserva en un par de clics desde "Mi cuenta" en nuestra web.',
      rescheduled:'Hola {nombre}, tu cita se ha actualizado.\n\nNueva cita: {servicio} con {barbero}\n{cuando}\n\nSi te surge algo, gestiónala desde "Mi cuenta".',
      cancelled:'Hola {nombre}, tu cita de {servicio} ({cuando}) ha sido cancelada. Cuando quieras, reserva otro hueco desde nuestra web.'
    };
  }
  function seedReviews(){
    var t0=today();
    function at(n){ return new Date(madridMs(addDays(t0,-n),'12:00')).toISOString(); }
    var rows=[
      ['rev_y1','yoharison','Carlos M.','barba','Corte + arreglo de barba',5,'Maravilloso el trabajo, excelente profesional, recomendable al 100%.',2],
      ['rev_a1','albert','Miguel T.','corte','Corte de caballero',5,'Excelente atención y servicio.',1],
      ['rev_a2','albert','Diego N.','fade','Taper fade · Low fade',5,'El taper fade que pedí, clavado. Muy buen rollo y cero esperas.',4],
      ['rev_y2','yoharison','Javier R.','corte','Corte de caballero',5,'Como siempre, el mejor. Llevo años viniendo y nunca falla.',6],
      ['rev_a3','albert','Pablo H.','corte','Corte de caballero',5,'Trato de diez y un acabado que no había conseguido en ningún otro sitio.',9],
      ['rev_y3','yoharison','Andrés L.','corte','Corte de caballero',5,'Profesional, educado y amable. Una alegría visitar la barbería.',11],
      ['rev_a4','albert','Marta S.','corte','Corte de caballero',5,'Reservé por la web y todo fue rodado. Rapidez y precisión.',15],
      ['rev_y4','yoharison','Sergio P.','fade','Taper fade · Low fade',5,'Me hizo un degradado impecable y me asesoró súper bien. Se nota que sabe lo que hace.',18],
      ['rev_a5','albert','Iván R.','fade','Taper fade · Low fade',5,'Le enseñé una foto y lo bordó. Repetiré seguro.',22],
      ['rev_y5','yoharison','Laura G.','corte','Corte de caballero',5,'Paso cada tres semanas. Puntual, limpio y el resultado siempre perfecto.',25],
      ['rev_a6','albert','Rubén A.','barba','Corte + arreglo de barba',5,'Corte y barba muy cuidados, se nota el mimo en cada detalle.',30],
      ['rev_y6','yoharison','Álvaro D.','barba','Corte + arreglo de barba',5,'Corte y barba espectacular. Sales como nuevo.',33],
      ['rev_y7','yoharison','Nuria C.','nino','Corte de niño',5,'Muy atento con mi hijo, le tuvo paciencia y le quedó el corte genial.',41],
      ['rev_a7','albert','Elena V.','corte','Corte de caballero',5,'Limpio, puntual y muy profesional. Un 10.',45],
      ['rev_y8','yoharison','Irene M.','cejas','Corte + cejas',5,'Detallista a más no poder. Las cejas quedaron finísimas.',52],
      // reseñas no tan perfectas: también están y también cuentan
      ['rev_y9','yoharison','Samuel R.','fade','Taper fade · Low fade',5,'Increíble lo que hace con el pelo rizado. Muy buen consejo para mantenerlo.',4],
      ['rev_y10','yoharison','Fernando L.','corte','Corte de caballero',4,'Gran corte y trato cercano. Como siempre, contento.',7],
      ['rev_y11','yoharison','Cristina B.','corte','Corte de caballero',4,'Muy buen resultado, aunque la cita empezó algo tarde.',14],
      ['rev_y12','yoharison','Marcos T.','fade','Taper fade · Low fade',1,'Tuve que esperar casi media hora y el corte no fue lo que pedí. Me lo rehizo otro día, pero la experiencia no fue buena.',21,'Lo sentimos mucho, Marcos. Hablamos contigo y te lo dejamos a tu gusto al día siguiente; tomamos nota para que no vuelva a pasar. — Yoharison'],
      ['rev_a8','albert','Lucas M.','corte','Corte de caballero',4,'Muy bien el corte, aunque el local estaba a tope y tardó bastante.',8],
      ['rev_a9','albert','Adrián F.','fade','Taper fade · Low fade',4,'Buen trabajo con el degradado. Correcto y amable.',12],
      ['rev_a10','albert','Óscar P.','corte','Corte de caballero',3,'El corte correcto, pero no terminó de convencerme el flequillo. Para gustos.',19,'Gracias por decírnoslo, Óscar. La próxima vez nos lo dices y lo ajustamos sin problema. — Albert'],
      ['rev_a11','albert','Hugo C.','corte','Corte de caballero',2,'Tardé demasiado en entrar y el resultado no fue el que buscaba. Atención normal.',27,'Lo lamentamos, Hugo. Trabajamos con cita para evitar esperas y tomaremos nota; si vuelves, te lo dejamos como querías. — Albert']
    ];
    return rows.map(function(r){
      var o={id:r[0],barberId:r[1],author:r[2],serviceId:r[3],serviceName:r[4],rating:r[5],text:r[6],createdAt:at(r[7]),verified:true,source:'google'};
      if(r[8]) o.reply=r[8];
      return o;
    });
  }
  function blank(){
    return {version:2, seeded:false, customers:[], bookings:[], blocks:[], messages:[], reviews:[], rules:defaultRules(), templates:defaultTemplates()};
  }
  function normalize(db){
    if(!db || typeof db!=='object') db=blank();
    ['customers','bookings','blocks','messages'].forEach(function(k){if(!Array.isArray(db[k])) db[k]=[]});
    if(!Array.isArray(db.reviews)) db.reviews=seedReviews();
    var dr=defaultRules(), dt=defaultTemplates();
    db.rules=Object.assign(dr, db.rules||{});
    Object.keys(dr).forEach(function(k){ if(typeof db.rules[k]!=='object'||db.rules[k]===null) db.rules[k]=dr[k]; else db.rules[k]=Object.assign({}, dr[k], db.rules[k]); });
    db.templates=Object.assign(dt, db.templates||{});
    Object.keys(dt).forEach(function(k){ if(typeof db.templates[k]!=='string') db.templates[k]=dt[k]; });
    return db;
  }
  function _write(db){ try{ localStorage.setItem(KEY, JSON.stringify(db)); }catch(e){ console.error('IMP store: no se pudo guardar', e); } }

  var subs=[];
  function on(fn){ if(typeof fn==='function') subs.push(fn); }
  function _notifySubs(){ subs.forEach(function(fn){ try{fn()}catch(e){console.error(e)} }); }
  function afterChange(){
    if(IMP.auto && !afterChange._in){
      afterChange._in=true;
      try{ IMP.auto.tick(true); }catch(e){ console.error(e); }
      finally{ afterChange._in=false; }
    }
    _notifySubs();
  }

  function load(){
    var raw=null;
    try{ raw=localStorage.getItem(KEY); }catch(e){}
    var db=null;
    if(raw){ try{ db=JSON.parse(raw); }catch(e){ db=null; } }
    if(db){ return normalize(db); }
    db=blank();
    migrateV1(db);
    if(!db.seeded && !db.customers.length){ seedIfNeeded(db); }
    db.seeded=true;
    _write(db);
    return db;
  }

  function reset(){
    try{ localStorage.removeItem(KEY); }catch(e){}
    var db=load();
    if(IMP.auto){ try{ IMP.auto.tick(true); }catch(e){} }
    _notifySubs();
    return db;
  }

  /* ---------- clientes ---------- */
  function findCustByEmailDb(db,email){
    email=String(email||'').trim().toLowerCase();
    for(var i=0;i<db.customers.length;i++) if(db.customers[i].email.toLowerCase()===email) return db.customers[i];
    return null;
  }
  function findCustByIdDb(db,id){
    for(var i=0;i<db.customers.length;i++) if(db.customers[i].id===id) return db.customers[i];
    return null;
  }
  function findBooking(db,id){
    for(var i=0;i<db.bookings.length;i++) if(db.bookings[i].id===id) return db.bookings[i];
    return null;
  }

  /* ---------- sellos ---------- */
  function applyStampDb(db, cust, delta, reason, opts){
    opts=opts||{};
    var at=opts.at||nowIso();
    cust.stamps=Math.max(0, (cust.stamps||0)+delta);
    if(!Array.isArray(cust.stampLog)) cust.stampLog=[];
    cust.stampLog.push({at:at, delta:delta, reason:reason, by:opts.by||'system', bookingId:opts.bookingId||null});
    return cust.stamps;
  }
  function stampsProgress(stamps){
    stamps=Math.max(0, stamps||0);
    var rewards=Math.floor(stamps/REWARD.stamps);
    var dots=rewards>0?REWARD.stamps:stamps%REWARD.stamps;
    var remaining=REWARD.stamps-(stamps%REWARD.stamps);
    return {stamps:stamps, rewards:rewards, dots:dots, rewardAvailable:rewards>0, remaining:rewards>0?0:remaining};
  }

  /* ---------- motor de huecos ---------- */
  function busyIntervalsDb(db, date, barberId, excludeId){
    var out=[];
    db.bookings.forEach(function(b){
      if(b.date===date && b.barberId===barberId && b.id!==excludeId && (b.status==='confirmed'||b.status==='completed')){
        out.push([toMin(b.time), toMin(b.time)+b.dur]);
      }
    });
    db.blocks.forEach(function(k){
      if(k.date===date && (!k.barberId || k.barberId===barberId)) out.push([toMin(k.start), toMin(k.end)]);
    });
    return out;
  }
  function fitsDb(db, date, barberId, startMin, dur, excludeId){
    var end=startMin+dur, busy=busyIntervalsDb(db,date,barberId,excludeId);
    for(var i=0;i<busy.length;i++){ if(startMin<busy[i][1] && end>busy[i][0]) return false; }
    return true;
  }
  function slotsForDb(db, date, barberId, serviceId, excludeId){
    var svc=serviceById(serviceId); if(!svc) return [];
    var dur=svc.dur, spans=HOURS[dow(date)]||[], t0=today(), nmin=nowMin(), out=[];
    var busy=busyIntervalsDb(db,date,barberId,excludeId);
    spans.forEach(function(sp){
      for(var t=sp[0]; t+dur<=sp[1]; t+=30){
        var st='free';
        if(date<t0 || (date===t0 && t<=nmin)) st='past';
        else {
          for(var i=0;i<busy.length;i++){ if(t<busy[i][1] && t+dur>busy[i][0]){ st='taken'; break; } }
        }
        out.push({time:fmt(t),status:st,taken:st==='taken',disabled:st!=='free'});
      }
    });
    return out;
  }
  function slotAtDb(db,date,barberId,serviceId,time,excludeId){
    var slots=slotsForDb(db,date,barberId,serviceId,excludeId);
    for(var i=0;i<slots.length;i++) if(slots[i].time===time) return slots[i];
    return null;
  }
  function canBookSlotDb(db,date,barberId,serviceId,time,excludeId){
    var s=slotAtDb(db,date,barberId,serviceId,time,excludeId);
    return !!(s && s.status==='free');
  }

  /* ---------- política de cambios del cliente ---------- */
  function canModify(b){
    if(!b || b.status!=='confirmed') return false;
    return startMs(b)-Date.now() >= CANCEL_HOURS*3600*1000;
  }

  /* ---------- mutaciones de reservas ---------- */
  function createBooking(data){
    var db=load();
    var svc=serviceById(data.serviceId), bar=barberById(data.barberId);
    if(!svc||!bar) return {ok:false,error:'Servicio o barbero no válido.'};
    var name=String(data.name||'').trim(), email=String(data.email||'').trim().toLowerCase(), phone=String(data.phone||'').trim();
    if(!name) return {ok:false,error:'Escribe tu nombre.'};
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return {ok:false,error:'Revisa el correo electrónico.'};
    if(!data.date||!data.time) return {ok:false,error:'Elige fecha y hora.'};
    if(!canBookSlotDb(db,data.date,bar.id,svc.id,data.time,null)) return {ok:false,error:'Ese hueco ya no está disponible. Elige otro.'};
    var c=findCustByEmailDb(db,email);
    if(!c){
      c={id:genId('c'),name:name,email:email,phone:phone,createdAt:nowIso(),stamps:0,stampLog:[],notes:''};
      db.customers.push(c);
    } else {
      if(name) c.name=name;
      if(phone) c.phone=phone;
    }
    var now=nowIso();
    var b={
      id:genId('IMP'), customerId:c.id, serviceId:svc.id, serviceName:svc.name, dur:svc.dur,
      price:svc.price, listPrice:svc.price, barberId:bar.id, barberName:bar.name, barberRole:bar.role,
      date:data.date, time:data.time, end:fmt(toMin(data.time)+svc.dur),
      status:'confirmed', rewardApplied:false, stampAwarded:false, notes:'',
      createdAt:now, updatedAt:now,
      history:[{at:now,type:'created',by:data.by||'client',detail:'Reserva creada'+(data.by==='staff'?' desde recepción':'')}]
    };
    db.bookings.push(b);
    _write(db);
    afterChange();
    return {ok:true,booking:b,customer:c};
  }

  function rescheduleBooking(id, changes, by){
    var db=load(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='confirmed') return {ok:false,error:'Solo se pueden reprogramar citas confirmadas.'};
    if(by==='client' && !canModify(b)) return {ok:false,error:'Ya no puedes cambiar esta cita (límite: 2 h antes).'};
    var barId=changes.barberId||b.barberId, bar=barberById(barId);
    if(!bar) return {ok:false,error:'Barbero no válido.'};
    if(!changes.date||!changes.time) return {ok:false,error:'Elige fecha y hora.'};
    if(!canBookSlotDb(db,changes.date,barId,b.serviceId,changes.time,id)) return {ok:false,error:'Ese hueco ya no está disponible.'};
    var now=nowIso();
    var oldLabel=b.date+' '+b.time;
    b.date=changes.date; b.time=changes.time; b.barberId=barId; b.barberName=bar.name; b.barberRole=bar.role;
    b.end=fmt(toMin(changes.time)+b.dur); b.updatedAt=now;
    b.history.push({at:now,type:'rescheduled',by:by||'client',detail:'Movida de '+oldLabel+' a '+b.date+' '+b.time});
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  function cancelBooking(id, by, reason){
    var db=load(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='confirmed') return {ok:false,error:'Solo se pueden cancelar citas confirmadas.'};
    if(by==='client' && !canModify(b)) return {ok:false,error:'Ya no puedes cancelar esta cita (límite: 2 h antes).'};
    var now=nowIso(), c=findCustByIdDb(db,b.customerId);
    if(b.rewardApplied && c){
      applyStampDb(db,c,REWARD.stamps,'Devolución de recompensa al cancelar',{bookingId:b.id,by:by||'client',at:now});
      b.rewardApplied=false; b.price=b.listPrice;
    }
    b.status='cancelled'; b.cancelledAt=now; b.updatedAt=now;
    b.history.push({at:now,type:'cancelled',by:by||'client',detail:'Cancelada'+(reason?' · '+reason:'')});
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  function completeBooking(id, by){
    var db=load(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='confirmed') return {ok:false,error:'Solo se pueden completar citas confirmadas.'};
    var now=nowIso(), c=findCustByIdDb(db,b.customerId);
    b.status='completed'; b.completedAt=now; b.updatedAt=now;
    var detail='Completada';
    if(!b.rewardApplied){
      b.stampAwarded=true;
      if(c){ applyStampDb(db,c,1,'Visita completada · '+b.serviceName,{bookingId:b.id,by:by||'staff',at:now}); }
      detail+=' · +1 sello';
    } else {
      b.stampAwarded=false;
      detail+=' · con recompensa aplicada';
    }
    b.history.push({at:now,type:'completed',by:by||'staff',detail:detail});
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  function noShowBooking(id, by){
    var db=load(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='confirmed') return {ok:false,error:'Solo se puede marcar como no presentada una cita confirmada.'};
    var now=nowIso(), c=findCustByIdDb(db,b.customerId);
    if(b.rewardApplied && c){
      applyStampDb(db,c,REWARD.stamps,'Devolución de recompensa (no presentada)',{bookingId:b.id,by:by||'staff',at:now});
      b.rewardApplied=false; b.price=b.listPrice;
    }
    b.status='noshow'; b.updatedAt=now;
    b.history.push({at:now,type:'noshow',by:by||'staff',detail:'No presentada'});
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  function reopenBooking(id, by){
    var db=load(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='completed') return {ok:false,error:'Solo se pueden reabrir citas completadas.'};
    var now=nowIso(), c=findCustByIdDb(db,b.customerId);
    if(b.stampAwarded && c){
      applyStampDb(db,c,-1,'Reapertura de cita',{bookingId:b.id,by:by||'encargado',at:now});
    }
    b.stampAwarded=false; b.status='confirmed'; delete b.completedAt; b.updatedAt=now;
    b.history.push({at:now,type:'reopened',by:by||'encargado',detail:'Cita reabierta'});
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  function reactivateBooking(id, by){
    var db=load(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='cancelled') return {ok:false,error:'Solo se pueden reactivar citas canceladas.'};
    if(startMs(b)<=Date.now()) return {ok:false,error:'La cita ya está en el pasado.'};
    if(!canBookSlotDb(db,b.date,b.barberId,b.serviceId,b.time,null)) return {ok:false,error:'El hueco original ya está ocupado. Crea una cita nueva.'};
    var now=nowIso();
    b.status='confirmed'; delete b.cancelledAt; b.updatedAt=now;
    b.history.push({at:now,type:'reactivated',by:by||'encargado',detail:'Cita reactivada'});
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  function applyReward(bookingId, by){
    var db=load(), b=findBooking(db,bookingId);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='confirmed') return {ok:false,error:'Aplica la recompensa sobre una cita confirmada.'};
    if(b.rewardApplied) return {ok:false,error:'Esta cita ya tiene la recompensa aplicada.'};
    var c=findCustByIdDb(db,b.customerId), p=c?stampsProgress(c.stamps):null;
    if(!c||!p.rewardAvailable) return {ok:false,error:'El cliente no tiene ninguna recompensa disponible.'};
    var now=nowIso();
    b.rewardApplied=true; b.price=Math.max(0,b.listPrice-REWARD.discount); b.updatedAt=now;
    applyStampDb(db,c,-REWARD.stamps,'Canje de recompensa · '+b.serviceName,{bookingId:b.id,by:by||'encargado',at:now});
    b.history.push({at:now,type:'reward',by:by||'encargado',detail:'Recompensa aplicada (-'+REWARD.discount+' €)'});
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  function adjustStamps(customerId, delta, reason, by){
    var db=load(), c=findCustByIdDb(db,customerId);
    if(!c) return {ok:false,error:'Cliente no encontrado.'};
    applyStampDb(db,c,delta,reason||'Ajuste manual',{by:by||'encargado'});
    _write(db);
    afterChange();
    return {ok:true,customer:c};
  }

  function updateCustomer(id, patch){
    var db=load(), c=findCustByIdDb(db,id);
    if(!c) return {ok:false,error:'Cliente no encontrado.'};
    if(patch.name!=null && String(patch.name).trim()) c.name=String(patch.name).trim();
    if(patch.phone!=null) c.phone=String(patch.phone).trim();
    if(patch.notes!=null) c.notes=String(patch.notes);
    _write(db);
    afterChange();
    return {ok:true,customer:c};
  }

  function setBookingNote(id, text, by){
    var db=load(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    b.notes=String(text||''); b.updatedAt=nowIso();
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  /* ---------- bloqueos ---------- */
  function addBlock(data){
    var db=load();
    if(!data.date) return {ok:false,error:'Indica la fecha.'};
    var s=toMin(data.start), e=toMin(data.end);
    if(!(e>s)) return {ok:false,error:'La hora de fin debe ser posterior al inicio.'};
    if(data.start<'00:00'||data.end>'23:59') return {ok:false,error:'Horario no válido.'};
    var bar=data.barberId||null;
    if(bar && !barberById(bar)) return {ok:false,error:'Barbero no válido.'};
    var k={id:genId('blk'), barberId:bar, date:data.date, start:data.start, end:data.end, reason:String(data.reason||'').trim()||'No disponible', createdAt:nowIso()};
    db.blocks.push(k);
    _write(db);
    afterChange();
    return {ok:true,block:k};
  }
  function removeBlock(id){
    var db=load(), before=db.blocks.length;
    db.blocks=db.blocks.filter(function(k){return k.id!==id});
    if(db.blocks.length===before) return {ok:false,error:'Bloqueo no encontrado.'};
    _write(db);
    afterChange();
    return {ok:true};
  }

  /* ---------- consultas ---------- */
  function customerStatsDb(db, customerId){
    var visits=0, spent=0, noshows=0, last=null, upcoming=null, now=Date.now();
    db.bookings.forEach(function(b){
      if(b.customerId!==customerId) return;
      if(b.status==='completed'){
        visits++; spent+=b.price;
        if(!last || (b.date+' '+b.time)>(last.date+' '+last.time)) last=b;
      }
      if(b.status==='noshow') noshows++;
      if(b.status==='confirmed' && startMs(b)>now){
        if(!upcoming || startMs(b)<startMs(upcoming)) upcoming=b;
      }
    });
    return {visits:visits, spent:spent, noshows:noshows, last:last, upcoming:upcoming};
  }
  function customerBookingsDb(db, customerId){
    return db.bookings.filter(function(b){return b.customerId===customerId}).sort(function(a,b){
      var ka=a.date+' '+a.time, kb=b.date+' '+b.time;
      return ka<kb?1:ka>kb?-1:0;
    });
  }

  /* ---------- reseñas ---------- */
  function reviewsFor(barberId){
    var db=load();
    return db.reviews.filter(function(r){return barberId ? r.barberId===barberId : true}).slice().sort(function(a,b){
      var ka=String(a.createdAt||''), kb=String(b.createdAt||'');
      if(ka!==kb) return ka<kb?1:-1;
      return String(a.id)<String(b.id)?1:-1;
    });
  }
  function reviewSummary(barberId){
    var arr=reviewsFor(barberId), count=arr.length, total=0, dist={5:0,4:0,3:0,2:0,1:0}, verified=0, recommend=0, svc={};
    arr.forEach(function(r){
      var rt=Math.max(1,Math.min(5,parseInt(r.rating,10)||5));
      total+=rt; dist[rt]++;
      if(r.verified) verified++;
      if(rt>=4) recommend++;
      var sn=r.serviceName||'Corte de caballero';
      svc[sn]=(svc[sn]||0)+1;
    });
    var avg=count?total/count:0, top=null, topN=0;
    Object.keys(svc).forEach(function(k){ if(svc[k]>topN){ top=k; topN=svc[k]; } });
    return {
      barberId:barberId||null, count:count, total:total, rating:avg,
      ratingLabel:(Math.round(avg*10)/10).toFixed(1).replace('.',','),
      distribution:[5,4,3,2,1].map(function(s){return {stars:s,count:dist[s],pct:count?Math.round(dist[s]/count*100):0}}),
      verified:verified, verifiedPct:count?Math.round(verified/count*100):0,
      recommendPct:count?Math.round(recommend/count*100):0,
      topService:top, topServiceCount:topN
    };
  }
  function addReview(data){
    data=data||{};
    var db=load(), bar=barberById(data.barberId);
    if(!bar) return {ok:false,error:'Elige un barbero.'};
    var rating=parseInt(data.rating,10);
    if(!(rating>=1 && rating<=5)) return {ok:false,error:'Elige una puntuación de 1 a 5 estrellas.'};
    if(!Array.isArray(db.reviews)) db.reviews=seedReviews();
    var author=String(data.author||'').trim().replace(/\s+/g,' ');
    if(author.length<2) return {ok:false,error:'Escribe tu nombre o iniciales (mínimo 2 letras).'};
    if(author.length>40) author=author.slice(0,40);
    var text=String(data.text||'').trim().replace(/\s+/g,' ');
    if(text.length<8) return {ok:false,error:'Cuéntanos un poco más de tu visita (mínimo 8 caracteres).'};
    if(text.length>320) text=text.slice(0,320);
    var svc=serviceById(data.serviceId);
    var serviceName=svc?svc.name:(String(data.serviceName||'').trim()||'Corte de caballero');
    var r={id:genId('rev'), barberId:bar.id, author:author, serviceId:svc?svc.id:(data.serviceId||''), serviceName:serviceName, rating:rating, text:text, createdAt:nowIso(), verified:false, source:'web'};
    db.reviews.push(r);
    _write(db);
    afterChange();
    return {ok:true, review:r};
  }

  /* ---------- ICS ---------- */
  function icsEsc(s){return String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n')}
  function icsStamp(ms){return new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')}
  function icsHref(b){
    var lines=[
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//IMPECCUR//Barberia//ES','CALSCALE:GREGORIAN','BEGIN:VEVENT',
      'UID:'+b.id+'@impeccur.demo','DTSTAMP:'+icsStamp(Date.now()),
      'DTSTART:'+icsStamp(startMs(b)),'DTEND:'+icsStamp(endMs(b)),
      'SUMMARY:'+icsEsc('IMPECCUR · '+b.serviceName),
      'LOCATION:'+icsEsc('Calle de Emilio Ferrari 14, 28017 Madrid'),
      'DESCRIPTION:'+icsEsc('Cita con '+b.barberName+' · '+b.price+' € · Ref '+b.id),
      'END:VEVENT','END:VCALENDAR'
    ];
    return 'data:text/calendar;charset=utf-8,'+encodeURIComponent(lines.join('\r\n'));
  }

  /* ---------- migración v1 ---------- */
  function migrateV1(db){
    var raw=null;
    try{ raw=localStorage.getItem(OLD_KEY); }catch(e){}
    if(!raw) return;
    var arr=[]; try{ arr=JSON.parse(raw)||[] }catch(e){ arr=[] }
    if(!Array.isArray(arr) || !arr.length) return;
    arr.forEach(function(o){
      if(!o || !o.date || !o.time) return;
      var email=String((o.cust&&o.cust.email)||'').trim().toLowerCase();
      if(!email) return;
      var c=findCustByEmailDb(db,email);
      if(!c){
        c={id:genId('c'),name:(o.cust&&o.cust.name)||'Cliente',email:email,phone:(o.cust&&o.cust.phone)||'',createdAt:o.createdAt||nowIso(),stamps:0,stampLog:[],notes:''};
        db.customers.push(c);
      }
      var svc=SERVICES.filter(function(s){return s.name===o.svc||s.id===o.svc})[0]||SERVICES[0];
      var bar=barberById(o.bar)||BARBERS[0];
      var dur=o.dur||svc.dur;
      var st=o.status==='done'?'completed':'confirmed';
      var createdAt=o.createdAt||nowIso();
      var b={id:o.id||genId('IMP'),customerId:c.id,serviceId:svc.id,serviceName:svc.name,dur:dur,price:(o.price!=null?o.price:svc.price),listPrice:(o.price!=null?o.price:svc.price),barberId:bar.id,barberName:bar.name,barberRole:bar.role,date:o.date,time:o.time,end:fmt(toMin(o.time)+dur),status:st,rewardApplied:false,stampAwarded:false,notes:'',createdAt:createdAt,updatedAt:createdAt,history:[{at:createdAt,type:'created',by:'client',detail:'Reserva importada'}]};
      if(st==='completed'){
        var cms=madridMs(o.date,o.time)+dur*60000;
        b.completedAt=new Date(cms).toISOString();
        b.stampAwarded=true;
        applyStampDb(db,c,1,'Visita completada · '+svc.name,{at:b.completedAt,by:'system',bookingId:b.id});
        b.history.push({at:b.completedAt,type:'completed',by:'staff',detail:'Completada · +1 sello'});
      }
      db.bookings.push(b);
    });
    if(db.customers.length){
      db.seeded=true;
      try{ localStorage.removeItem(OLD_KEY); }catch(e){}
    }
  }

  /* ---------- datos semilla ---------- */
  function seedIfNeeded(db){
    if(db.seeded) return;
    db.seeded=true;
    if(!Array.isArray(db.reviews) || !db.reviews.length) db.reviews=seedReviews();
    var t0=today();

    var demoCustomers=[
      {id:'c_carlos',name:'Carlos Martín',email:'carlos@demo.es',phone:'+34 600 111 222',notes:'Degradado bajo, le gusta el 1,5 a los lados.'},
      {id:'c_javier',name:'Javier Ruiz',email:'javier@demo.es',phone:'+34 600 333 444',notes:'Prefiere cita a última hora.'},
      {id:'c_andres',name:'Andrés López',email:'andres@demo.es',phone:'+34 600 555 666',notes:''},
      {id:'c_miguel',name:'Miguel Torres',email:'miguel@demo.es',phone:'+34 600 777 888',notes:''},
      {id:'c_diego',name:'Diego Navarro',email:'diego@demo.es',phone:'+34 600 999 000',notes:''}
    ];
    demoCustomers.forEach(function(c){
      db.customers.push({id:c.id,name:c.name,email:c.email,phone:c.phone,createdAt:new Date(madridMs(addDays(t0,-90),'10:00')).toISOString(),stamps:0,stampLog:[],notes:c.notes});
    });

    function addSeedBooking(custId, svcId, barId, date, time, status, createdAtIso){
      var svc=serviceById(svcId), bar=barberById(barId), c=findCustByIdDb(db,custId);
      var createdAt=createdAtIso||new Date(Date.now()-3*3600*1000).toISOString();
      var b={id:genId('IMP'),customerId:custId,serviceId:svc.id,serviceName:svc.name,dur:svc.dur,price:svc.price,listPrice:svc.price,barberId:bar.id,barberName:bar.name,barberRole:bar.role,date:date,time:time,end:fmt(toMin(time)+svc.dur),status:status,rewardApplied:false,stampAwarded:false,notes:'',createdAt:createdAt,updatedAt:createdAt,history:[{at:createdAt,type:'created',by:'client',detail:'Reserva creada'}]};
      if(status==='completed'){
        var cms=madridMs(date,time)+svc.dur*60000;
        b.completedAt=new Date(cms).toISOString(); b.updatedAt=b.completedAt;
        b.stampAwarded=true;
        applyStampDb(db,c,1,'Visita completada · '+svc.name,{at:b.completedAt,by:'staff',bookingId:b.id});
        b.history.push({at:b.completedAt,type:'completed',by:'staff',detail:'Completada · +1 sello'});
      }
      db.bookings.push(b);
      return b;
    }
    function pastCreated(date){return new Date(madridMs(addDays(date,-2),'10:00')).toISOString()}

    // Historial de Carlos (3 sellos)
    addSeedBooking('c_carlos','corte','albert',addDays(t0,-42),'11:00','completed',pastCreated(addDays(t0,-42)));
    addSeedBooking('c_carlos','barba','yoharison',addDays(t0,-27),'11:30','completed',pastCreated(addDays(t0,-27)));
    addSeedBooking('c_carlos','corte','albert',addDays(t0,-12),'12:00','completed',pastCreated(addDays(t0,-12)));
    // Javier: 5 visitas -> recompensa disponible
    addSeedBooking('c_javier','corte','yoharison',addDays(t0,-75),'11:00','completed',pastCreated(addDays(t0,-75)));
    addSeedBooking('c_javier','fade','albert',addDays(t0,-59),'12:00','completed',pastCreated(addDays(t0,-59)));
    addSeedBooking('c_javier','barba','yoharison',addDays(t0,-43),'11:30','completed',pastCreated(addDays(t0,-43)));
    addSeedBooking('c_javier','corte','albert',addDays(t0,-26),'11:00','completed',pastCreated(addDays(t0,-26)));
    addSeedBooking('c_javier','cejas','albert',addDays(t0,-9),'12:30','completed',pastCreated(addDays(t0,-9)));
    // Andrés: 1 visita hace 34 días -> reactivación
    addSeedBooking('c_andres','corte','albert',addDays(t0,-34),'11:00','completed',pastCreated(addDays(t0,-34)));

    // Próxima cita de Carlos: primer hueco válido a partir de mañana por la tarde
    (function(){
      var svc=serviceById('barba'), bar=barberById('yoharison');
      for(var d=1; d<=7; d++){
        var date=addDays(t0,d), slots=slotsForDb(db,date,bar.id,svc.id,null);
        var pick=null;
        for(var i=0;i<slots.length;i++){ if(slots[i].status==='free' && toMin(slots[i].time)>=16*60){ pick=slots[i]; break; } }
        if(!pick){ for(var j=0;j<slots.length;j++){ if(slots[j].status==='free'){ pick=slots[j]; break; } } }
        if(pick){ addSeedBooking('c_carlos',svc.id,bar.id,date,pick.time,'confirmed',new Date(Date.now()-3*3600*1000).toISOString()); break; }
      }
    })();

    // Citas de hoy: una futura por barbero o, si ya no quedan huecos, una completada anterior
    function latestPastToday(barId, svcId){
      var dur=serviceById(svcId).dur, spans=HOURS[dow(t0)]||[], nmin=nowMin();
      for(var si=spans.length-1; si>=0; si--){
        var sp=spans[si];
        for(var t=sp[1]-dur; t>=sp[0]; t-=30){
          if(t+dur<=nmin && fitsDb(db,t0,barId,t,dur,null)) return fmt(t);
        }
      }
      return null;
    }
    function firstFreeToday(barId, svcId){
      var slots=slotsForDb(db,t0,barId,svcId,null);
      for(var i=0;i<slots.length;i++) if(slots[i].status==='free') return slots[i].time;
      return null;
    }
    [['c_miguel','albert'],['c_diego','yoharison']].forEach(function(pair){
      var free=firstFreeToday(pair[1],'corte');
      if(free){ addSeedBooking(pair[0],'corte',pair[1],t0,free,'confirmed',new Date(Date.now()-3600*1000).toISOString()); return; }
      var pastT=latestPastToday(pair[1],'corte');
      if(pastT){ addSeedBooking(pair[0],'corte',pair[1],t0,pastT,'completed',pastCreated(t0)); }
    });

    // Un bloqueo de ejemplo dentro de 2 días
    var blockDate=addDays(t0,2);
    db.blocks.push({id:genId('blk'),barberId:'albert',date:blockDate,start:'16:00',end:'17:00',reason:'Gestión personal',createdAt:nowIso()});
  }

  window.IMP.store = {
    KEY:KEY, SERVICES:SERVICES, BARBERS:BARBERS, HOURS:HOURS, REWARD:REWARD, CANCEL_HOURS:CANCEL_HOURS, NEGOCIO:'IMPECCUR', TZ:TZ,
    load:load, _write:_write, reset:reset, on:on, _notifySubs:_notifySubs,
    today:today, nowMin:nowMin, toMin:toMin, fmt:fmt, addDays:addDays, dow:dow, madridMs:madridMs, niceDate:niceDate, dayLabel:dayLabel,
    fmtDateTime:fmtDateTime, fmtTime:fmtTime, esc:esc, genId:genId, nowIso:nowIso,
    serviceById:serviceById, barberById:barberById,
    findCustomerByEmail:function(email){return findCustByEmailDb(load(),email)},
    customerById:function(id){return findCustByIdDb(load(),id)},
    customerStats:function(id){return customerStatsDb(load(),id)},
    customerBookings:function(id){return customerBookingsDb(load(),id)},
    bookings:function(){return load().bookings.slice()},
    bookingsOn:function(barberId,date){return load().bookings.filter(function(b){return b.date===date && (!barberId || b.barberId===barberId)}).sort(function(a,b){return a.time<b.time?-1:a.time>b.time?1:0})},
    bookingById:function(id){return findBooking(load(),id)},
    slotsFor:function(date,barberId,serviceId,excludeId){return slotsForDb(load(),date,barberId,serviceId,excludeId)},
    canBookSlot:function(date,barberId,serviceId,time,excludeId){return canBookSlotDb(load(),date,barberId,serviceId,time,excludeId)},
    canModify:canModify, startMs:startMs, endMs:endMs,
    createBooking:createBooking, rescheduleBooking:rescheduleBooking, cancelBooking:cancelBooking,
    completeBooking:completeBooking, noShowBooking:noShowBooking, reopenBooking:reopenBooking, reactivateBooking:reactivateBooking,
    applyReward:applyReward, adjustStamps:adjustStamps, updateCustomer:updateCustomer, setBookingNote:setBookingNote,
    blocks:function(){return load().blocks.slice().sort(function(a,b){return (a.date+a.start)<(b.date+b.start)?-1:1})},
    addBlock:addBlock, removeBlock:removeBlock,
    reviews:reviewsFor, reviewSummary:reviewSummary, addReview:addReview,
    stampsProgress:stampsProgress, icsHref:icsHref
  };
})();
