window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP;
  var KEY='impeccur_db_v2', OLD_KEY='impeccur_bookings_v1', TZ='Europe/Madrid';

  /* name: en la carta · short: en la agenda · say: dentro de una frase o de un WhatsApp */
  var SERVICES = [
    {id:'corte',name:'Corte de caballero',short:'Corte',say:'corte de caballero',dur:35,price:15},
    {id:'fade',name:'Taper fade · Low fade',short:'Fade',say:'taper o low fade',dur:35,price:15},
    {id:'cejas',name:'Corte + cejas',short:'Corte + cejas',say:'corte + cejas',dur:35,price:18},
    {id:'barba',name:'Corte + arreglo de barba',short:'Corte + barba',say:'corte + arreglo de barba',dur:65,price:23},
    {id:'jubilado',name:'Jubilado · Corte',short:'Jubilado',say:'corte de jubilado',dur:30,price:10}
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
  var STEP = 30;     // rejilla de horas que se ofrecen (minutos)
  var PACK = true;   // ofrecer también la hora justo al acabar otra cita (10:35, 11:10…) para no perder huecos

  /* ---------- almacenamiento: localStorage o, si el navegador lo bloquea, memoria ---------- */
  var mem={}, ls=null;
  try{ localStorage.setItem('__imp','1'); localStorage.removeItem('__imp'); ls=localStorage; }catch(e){ ls=null; }
  var kv={
    get:function(k){ if(ls){ try{ return ls.getItem(k); }catch(e){} } return mem[k]==null?null:mem[k]; },
    set:function(k,v){ if(ls){ try{ ls.setItem(k,v); return; }catch(e){ console.error('IMP store: sin espacio, sigo en memoria', e); ls=null; } } mem[k]=v; },
    del:function(k){ if(ls){ try{ ls.removeItem(k); }catch(e){} } delete mem[k]; }
  };

  /* ---------- utilidades de fecha (Europe/Madrid) ---------- */
  function pad(n){return (n<10?'0':'')+n}
  var _fmts={}, _msCache={};
  function fmtES(k, opts){ return _fmts[k]||(_fmts[k]=new Intl.DateTimeFormat('es-ES', opts)); }
  function partsInTZ(ms, opts){
    var k=JSON.stringify(opts), p={};
    var f=_fmts[k]||(_fmts[k]=new Intl.DateTimeFormat('en-GB', Object.assign({timeZone:TZ}, opts)));
    f.formatToParts(new Date(ms)).forEach(function(x){p[x.type]=x.value});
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
    var key=date+'T'+time; if(_msCache[key]!=null) return _msCache[key];
    var d=date.split('-').map(Number), t=String(time).split(':').map(Number);
    var guess=Date.UTC(d[0],d[1]-1,d[2],t[0],t[1]);
    var off=tzOffset(guess), ts=guess-off, off2=tzOffset(ts);
    if(off2!==off) ts=guess-off2;
    return (_msCache[key]=ts);
  }
  function startMs(b){return madridMs(b.date,b.time)}
  function endMs(b){return startMs(b)+b.dur*60000}
  function niceDate(date){
    var s=fmtES('nice',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
    return s.charAt(0).toUpperCase()+s.slice(1);
  }
  function dayLabel(date){
    if(date===today()) return 'Hoy';
    if(date===addDays(today(),1)) return 'Mañana';
    return niceDate(date);
  }
  function longDate(date){
    return fmtES('long',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
  }
  /* "Hoy a las 16:00", "Mañana a las 16:00", "Viernes 8 de enero a las 16:00" */
  function whenText(date,time){
    var t0=today(), d=date===t0?'Hoy':date===addDays(t0,1)?'Mañana':longDate(date).replace(',','');
    return d.charAt(0).toUpperCase()+d.slice(1)+(time?' a las '+time:'');
  }
  function weekStart(date){ return addDays(date, -((new Date(date+'T12:00:00Z').getUTCDay()+6)%7)); }
  function daysBetween(a,b){ return Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5); }
  function fmtDateTime(iso){
    try{
      return fmtES('dt',{timeZone:TZ,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(iso)).replace(',',' ·');
    }catch(e){return iso}
  }
  function fmtTime(iso){
    try{return fmtES('t',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(iso))}catch(e){return ''}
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
      postVisit:{on:true,minutes:30},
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
    return {version:2, customers:[], bookings:[], blocks:[], messages:[], reviews:seedReviews(), rules:defaultRules(), templates:defaultTemplates()};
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
  /* La última base leída se queda en memoria. Se compara con la guardada como mucho una vez por segundo,
     al volver a la pestaña, cuando otra pestaña avisa de un cambio y siempre antes de modificar algo (fresh). */
  var _raw=null, _db=null, _at=0;
  function _write(db){ var s=JSON.stringify(db); kv.set(KEY,s); _raw=s; _db=db; _at=Date.now(); }
  window.addEventListener('storage', function(e){ if(e.key===KEY || e.key===null) _at=0; });
  document.addEventListener('visibilitychange', function(){ _at=0; });
  function fresh(){ _at=0; return load(); }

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
    var now=Date.now();
    if(_db && now>=_at && now-_at<1000) return _db;
    var raw=kv.get(KEY), db=null, t0=today();
    if(raw && raw===_raw && _db && (!IMP.demo || _db.demoDate===t0)){ _at=now; return _db; }
    if(raw){ try{ db=JSON.parse(raw); }catch(e){ db=null; } }
    var dirty=!db;
    db=normalize(db);
    if(dirty) migrateV1(db);
    // Datos de ejemplo (js/demo-data.js): se rehacen cada día para que la agenda nunca salga vacía
    if(IMP.demo && db.demoDate!==t0){ IMP.demo.refresh(db); dirty=true; }
    if(dirty) _write(db); else { _raw=raw; _db=db; _at=now; }
    return db;
  }

  function reset(){
    kv.del(KEY); _raw=null; _db=null; _at=0;
    var db=load();
    if(IMP.auto){ try{ IMP.auto.tick(true); }catch(e){} }
    _notifySubs();
    return db;
  }

  /* ---------- clientes ---------- */
  function findCustByEmailDb(db,email){
    email=String(email||'').trim().toLowerCase();
    if(!email) return null;   // las citas dadas por teléfono pueden no tener correo
    for(var i=0;i<db.customers.length;i++) if(String(db.customers[i].email||'').toLowerCase()===email) return db.customers[i];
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
    function statusAt(t){
      if(date<t0 || (date===t0 && t<=nmin)) return 'past';
      for(var i=0;i<busy.length;i++){ if(t<busy[i][1] && t+dur>busy[i][0]) return 'taken'; }
      return 'free';
    }
    spans.forEach(function(sp){
      var starts={}, t;
      for(t=sp[0]; t+dur<=sp[1]; t+=STEP) starts[t]=statusAt(t);
      // Con cortes de 35 min y rejilla de 30, cada cita bloqueaba una hora entera.
      // Se ofrece además el minuto en que acaba la cita anterior, si cabe el servicio.
      if(PACK) busy.forEach(function(b){
        var e=Math.ceil(b[1]/5)*5;
        if(e>=sp[0] && e+dur<=sp[1] && starts[e]==null && statusAt(e)==='free') starts[e]='free';
      });
      Object.keys(starts).map(Number).sort(function(a,b){return a-b}).forEach(function(m){
        var st=starts[m];
        out.push({time:fmt(m),status:st,taken:st==='taken',disabled:st!=='free',barberId:barberId});
      });
    });
    return out;
  }
  /* Huecos libres con cualquier barbero: el primero que pueda a cada hora */
  function slotsAnyDb(db, date, serviceId, excludeId){
    var by={};
    BARBERS.forEach(function(bar){
      slotsForDb(db,date,bar.id,serviceId,excludeId).forEach(function(s){
        if(!by[s.time] || (by[s.time].status!=='free' && s.status==='free')) by[s.time]=s;
      });
    });
    return Object.keys(by).sort().map(function(k){return by[k]});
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
  /* data.by: 'client' (web) o 'staff' (el barbero la apunta: por teléfono, WhatsApp o en el local).
     Desde el local el correo es opcional, se puede pasar customerId, y walkIn:true vale para "pasa ahora mismo". */
  function createBooking(data){
    var db=fresh(), staff=data.by==='staff';
    var svc=serviceById(data.serviceId), bar=barberById(data.barberId);
    if(!svc||!bar) return {ok:false,error:'Servicio o barbero no válido.'};
    var name=String(data.name||'').trim(), email=String(data.email||'').trim().toLowerCase(), phone=String(data.phone||'').trim();
    var c=data.customerId?findCustByIdDb(db,data.customerId):null;
    if(!c){
      if(!name) return {ok:false,error:staff?'Escribe el nombre del cliente.':'Escribe tu nombre.'};
      if((email||!staff) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return {ok:false,error:'Revisa el correo electrónico.'};
    }
    if(!data.date||!data.time) return {ok:false,error:'Elige fecha y hora.'};
    if(staff && data.walkIn){
      var clash=clashDb(db,data.date,bar.id,toMin(data.time),svc.dur,null);
      if(data.date!==today()) return {ok:false,error:'Solo se puede pasar sin cita hoy.'};
      if(clash) return {ok:false,error:'No cabe: '+clash+'.'};
    } else if(!canBookSlotDb(db,data.date,bar.id,svc.id,data.time,null)) return {ok:false,error:'Ese hueco ya no está disponible. Elige otro.'};
    if(!c) c=findCustByEmailDb(db,email);
    if(!c){
      c={id:genId('c'),name:name,email:email,phone:phone,createdAt:nowIso(),stamps:0,stampLog:[],notes:''};
      db.customers.push(c);
    } else if(!data.customerId){
      if(name) c.name=name;
      if(phone) c.phone=phone;
    }
    var now=nowIso();
    var b={
      id:genId('IMP'), customerId:c.id, serviceId:svc.id, serviceName:svc.name, dur:svc.dur,
      price:svc.price, listPrice:svc.price, barberId:bar.id, barberName:bar.name, barberRole:bar.role,
      date:data.date, time:data.time, end:fmt(toMin(data.time)+svc.dur),
      status:'confirmed', source:staff?'local':'web', rewardApplied:false, stampAwarded:false, notes:String(data.notes||'').trim(),
      createdAt:now, updatedAt:now,
      history:[{at:now,type:'created',by:data.actor||data.by||'client',detail:staff?'Apuntada desde el local':'Reservada en la web'}]
    };
    db.bookings.push(b);
    _write(db);
    afterChange();
    return {ok:true,booking:b,customer:c};
  }
  /* Con qué choca una franja: "Miguel tiene cita a las 11:30" · "bloqueo de 16:00 a 17:00" */
  function clashDb(db, date, barberId, startMin, dur, excludeId){
    var end=startMin+dur, i, b, k, c;
    for(i=0;i<db.bookings.length;i++){
      b=db.bookings[i];
      if(b.date!==date || b.barberId!==barberId || b.id===excludeId || (b.status!=='confirmed'&&b.status!=='completed')) continue;
      if(startMin<toMin(b.time)+b.dur && end>toMin(b.time)){ c=findCustByIdDb(db,b.customerId); return (c?c.name.split(' ')[0]:'otro cliente')+' tiene cita a las '+b.time; }
    }
    for(i=0;i<db.blocks.length;i++){
      k=db.blocks[i];
      if(k.date===date && (!k.barberId || k.barberId===barberId) && startMin<toMin(k.end) && end>toMin(k.start)) return 'hay un bloqueo de '+k.start+' a '+k.end;
    }
    return '';
  }

  function rescheduleBooking(id, changes, by){
    var db=fresh(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='confirmed') return {ok:false,error:'Solo se pueden reprogramar citas confirmadas.'};
    if(by==='client' && !canModify(b)) return {ok:false,error:'Ya no puedes cambiar esta cita (límite: 2 h antes).'};
    var barId=changes.barberId||b.barberId, bar=barberById(barId);
    if(!bar) return {ok:false,error:'Barbero no válido.'};
    if(!changes.date||!changes.time) return {ok:false,error:'Elige fecha y hora.'};
    if(!canBookSlotDb(db,changes.date,barId,b.serviceId,changes.time,id)) return {ok:false,error:'Ese hueco ya no está disponible.'};
    var now=nowIso(), prev={date:b.date,time:b.time,barberId:b.barberId};
    var oldLabel=niceDate(b.date)+' '+b.time;
    b.date=changes.date; b.time=changes.time; b.barberId=barId; b.barberName=bar.name; b.barberRole=bar.role;
    b.end=fmt(toMin(changes.time)+b.dur); b.updatedAt=now;
    b.history.push({at:now,type:'rescheduled',by:by||'client',detail:'Movida de '+oldLabel+' a '+niceDate(b.date)+' '+b.time});
    _write(db);
    afterChange();
    return {ok:true,booking:b,prev:prev};
  }

  function cancelBooking(id, by, reason){
    var db=fresh(), b=findBooking(db,id);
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
    var db=fresh(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='confirmed') return {ok:false,error:'Solo se pueden completar citas confirmadas.'};
    if(b.date>today()) return {ok:false,error:'Esta cita es de otro día. Muévela a hoy antes de completarla.'};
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
    var db=fresh(), b=findBooking(db,id);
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
    var db=fresh(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='completed' && b.status!=='noshow') return {ok:false,error:'Solo se pueden reabrir citas completadas o marcadas como no presentadas.'};
    if(b.status==='noshow'){
      var clash=clashDb(db,b.date,b.barberId,toMin(b.time),b.dur,b.id);
      if(clash) return {ok:false,error:'No se puede reabrir: '+clash+'.'};
    }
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
    var db=fresh(), b=findBooking(db,id);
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
    var db=fresh(), b=findBooking(db,bookingId);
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

  function removeReward(bookingId, by){
    var db=fresh(), b=findBooking(db,bookingId);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    if(b.status!=='confirmed' || !b.rewardApplied) return {ok:false,error:'Esta cita no tiene ningún descuento que quitar.'};
    var now=nowIso(), c=findCustByIdDb(db,b.customerId);
    b.rewardApplied=false; b.price=b.listPrice; b.updatedAt=now;
    if(c) applyStampDb(db,c,REWARD.stamps,'Descuento guardado para otra visita',{bookingId:b.id,by:by||'client',at:now});
    b.history.push({at:now,type:'reward',by:by||'client',detail:'Descuento retirado'});
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  function adjustStamps(customerId, delta, reason, by){
    var db=fresh(), c=findCustByIdDb(db,customerId);
    if(!c) return {ok:false,error:'Cliente no encontrado.'};
    applyStampDb(db,c,delta,reason||'Ajuste manual',{by:by||'encargado'});
    _write(db);
    afterChange();
    return {ok:true,customer:c};
  }

  function updateCustomer(id, patch){
    var db=fresh(), c=findCustByIdDb(db,id);
    if(!c) return {ok:false,error:'Cliente no encontrado.'};
    if(patch.name!=null && String(patch.name).trim()) c.name=String(patch.name).trim();
    if(patch.phone!=null) c.phone=String(patch.phone).trim();
    if(patch.notes!=null) c.notes=String(patch.notes);         // nota interna del equipo: el cliente no la ve
    if(patch.prefs!=null) c.prefs=String(patch.prefs).trim();   // lo que el cliente cuenta sobre su corte
    if(patch.wa!=null) c.wa=!!patch.wa;                         // acepta avisos por WhatsApp
    _write(db);
    afterChange();
    return {ok:true,customer:c};
  }

  function setBookingNote(id, text, by){
    var db=fresh(), b=findBooking(db,id);
    if(!b) return {ok:false,error:'Cita no encontrada.'};
    b.notes=String(text||''); b.updatedAt=nowIso();
    _write(db);
    afterChange();
    return {ok:true,booking:b};
  }

  /* ---------- bloqueos ---------- */
  function blockConflicts(data){
    if(!data.date||!data.start||!data.end) return [];
    var s=toMin(data.start), e=toMin(data.end);
    return load().bookings.filter(function(b){
      return b.status==='confirmed' && b.date===data.date && (!data.barberId || b.barberId===data.barberId) && toMin(b.time)<e && toMin(b.time)+b.dur>s;
    }).sort(function(a,b){return a.time<b.time?-1:1});
  }
  /* Uno o varios días a la vez (vacaciones). Los que se crean juntos comparten "group" y se quitan juntos. */
  function addBlocks(list){
    if(!list || !list.length) return {ok:false,error:'Indica la fecha.'};
    for(var i=0;i<list.length;i++){
      var d=list[i];
      if(!d.date) return {ok:false,error:'Indica la fecha.'};
      if(!(toMin(d.end)>toMin(d.start))) return {ok:false,error:'La hora de fin debe ser posterior al inicio.'};
      if(d.barberId && !barberById(d.barberId)) return {ok:false,error:'Barbero no válido.'};
    }
    var db=fresh(), group=genId('grp'), out=list.map(function(d){
      return {id:genId('blk'), group:group, barberId:d.barberId||null, date:d.date, start:d.start, end:d.end, reason:String(d.reason||'').trim()||'No disponible', createdAt:nowIso()};
    });
    db.blocks=db.blocks.concat(out);
    _write(db);
    afterChange();
    return {ok:true,blocks:out};
  }
  function addBlock(data){ var r=addBlocks([data]); return r.ok?{ok:true,block:r.blocks[0]}:r; }
  function removeBlock(idOrGroup){
    var db=fresh(), gone=db.blocks.filter(function(k){return k.id===idOrGroup || k.group===idOrGroup});
    if(!gone.length) return {ok:false,error:'Bloqueo no encontrado.'};
    db.blocks=db.blocks.filter(function(k){return gone.indexOf(k)<0});
    _write(db);
    afterChange();
    return {ok:true,removed:gone};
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
  /* Todos los clientes con su resumen, en una sola pasada (para la lista del equipo) */
  function overviewDb(db){
    var ix={}, now=Date.now(), out=db.customers.map(function(c){ return ix[c.id]={c:c,visits:0,last:null,upcoming:null,barbers:{}}; });
    db.bookings.forEach(function(b){
      var o=ix[b.customerId]; if(!o) return;
      o.barbers[b.barberId]=1;
      if(b.status==='completed'){ o.visits++; if(!o.last || b.date+b.time>o.last.date+o.last.time) o.last=b; }
      else if(b.status==='confirmed' && startMs(b)>now && (!o.upcoming || startMs(b)<startMs(o.upcoming))) o.upcoming=b;
    });
    return out;
  }
  function customerBookingsDb(db, customerId){
    return db.bookings.filter(function(b){return b.customerId===customerId}).sort(function(a,b){
      var ka=a.date+' '+a.time, kb=b.date+' '+b.time;
      return ka<kb?1:ka>kb?-1:0;
    });
  }

  function median(a){ if(!a.length) return null; a=a.slice().sort(function(x,y){return x-y}); return a[Math.floor((a.length-1)/2)]; }

  /* Costumbres del cliente: lo que suele pedir, con quién, a qué hora y cada cuántos días */
  function insightsDb(db, customerId){
    var done=customerBookingsDb(db,customerId).filter(function(b){return b.status==='completed'});
    var combos={}, best=null, gaps=[], i;
    done.forEach(function(b,ix){
      var k=b.serviceId+'|'+b.barberId;
      if(!combos[k]) combos[k]={serviceId:b.serviceId,barberId:b.barberId,n:0,ix:ix};
      combos[k].n++;
    });
    Object.keys(combos).forEach(function(k){ var c=combos[k]; if(!best || c.n>best.n || (c.n===best.n && c.ix<best.ix)) best=c; });
    for(i=0;i<done.length-1;i++){ var g=daysBetween(done[i+1].date,done[i].date); if(g>0) gaps.push(g); }
    return {
      last:done[0]||null, first:done[done.length-1]||null, usual:best,
      cadence:median(gaps), minute:median(done.map(function(b){return toMin(b.time)}))
    };
  }

  /* Próximos huecos a la hora habitual del cliente, uno por día */
  function suggestDb(db, customerId, o){
    var ins=insightsDb(db,customerId), svc=o.serviceId, bar=o.barberId, out=[], t0=today();
    var target=ins.minute!=null?ins.minute:12*60, from=o.from && o.from>t0?o.from:t0;
    for(var d=0; d<28 && out.length<(o.n||3); d++){
      var date=addDays(from,d), free=(bar==='any'?slotsAnyDb(db,date,svc,null):slotsForDb(db,date,bar,svc,null)).filter(function(s){
        return s.status==='free' && (date!==t0 || toMin(s.time)>=nowMin()+30);
      });
      if(!free.length) continue;
      free.sort(function(a,b){return Math.abs(toMin(a.time)-target)-Math.abs(toMin(b.time)-target)});
      out.push({date:date,time:free[0].time,barberId:free[0].barberId});
    }
    return out;
  }

  /* Resta tramos: horario de apertura menos bloqueos (y citas) = tiempo libre */
  function minus(spans, cuts){
    var out=spans.map(function(s){return s.slice()});
    cuts.forEach(function(c){
      var n=[];
      out.forEach(function(s){
        if(c[1]<=s[0]||c[0]>=s[1]){ n.push(s); return; }
        if(c[0]>s[0]) n.push([s[0],c[0]]);
        if(c[1]<s[1]) n.push([c[1],s[1]]);
      });
      out=n;
    });
    return out;
  }
  function sumSpans(a){ return a.reduce(function(n,s){return n+s[1]-s[0]},0); }
  function blocksOnDb(db, date, barberId){
    return db.blocks.filter(function(k){return k.date===date && (!k.barberId || k.barberId===barberId)});
  }
  /* Ratos de trabajo de un barbero ese día (apertura menos bloqueos) */
  function workSpansDb(db, date, barberId){
    return minus(HOURS[dow(date)]||[], blocksOnDb(db,date,barberId).map(function(k){return [toMin(k.start),toMin(k.end)]}));
  }
  /* Ratos libres de un barbero ese día (apertura menos bloqueos y citas) */
  function freeSpansDb(db, date, barberId){ return minus(HOURS[dow(date)]||[], busyIntervalsDb(db,date,barberId,null)); }
  /* Si la barbería (o ese barbero) no trabaja en todo el día, el motivo; si no, '' */
  function closedReasonDb(db, date, barberId){
    var ids=barberId?[barberId]:BARBERS.map(function(b){return b.id});
    for(var i=0;i<ids.length;i++) if(workSpansDb(db,date,ids[i]).length) return '';
    var k=blocksOnDb(db,date,ids[0])[0];
    return k?k.reason:'Cerrado';
  }

  /* Números de un periodo, por barbero, por día y por servicio */
  function rangeStatsDb(db, from, to){
    var st={from:from,to:to,days:[],barbers:{},services:{},total:null};
    function zero(){return {done:0,soon:0,nDone:0,nSoon:0,noshow:0,cancelled:0,booked:0,open:0}}
    st.total=zero();
    BARBERS.forEach(function(b){st.barbers[b.id]=zero()});
    var ix={};
    for(var d=from; d<=to; d=addDays(d,1)){
      var day={date:d,barbers:{}};
      BARBERS.forEach(function(b){
        day.barbers[b.id]=zero();
        var m=sumSpans(workSpansDb(db,d,b.id));
        [day.barbers[b.id],st.barbers[b.id],st.total].forEach(function(o){o.open+=m});
      });
      st.days.push(day); ix[d]=day;
    }
    db.bookings.forEach(function(b){
      var day=ix[b.date]; if(!day || !day.barbers[b.barberId]) return;
      [day.barbers[b.barberId],st.barbers[b.barberId],st.total].forEach(function(o){
        if(b.status==='completed'){ o.done+=b.price; o.nDone++; o.booked+=b.dur; }
        else if(b.status==='confirmed'){ o.soon+=b.price; o.nSoon++; o.booked+=b.dur; }
        else if(b.status==='noshow') o.noshow++;
        else o.cancelled++;
      });
      if(b.status==='completed'||b.status==='confirmed') st.services[b.serviceId]=(st.services[b.serviceId]||0)+1;
    });
    return st;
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
    var db=fresh(), bar=barberById(data.barberId);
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
    var raw=kv.get(OLD_KEY);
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
    if(db.customers.length) kv.del(OLD_KEY);
  }

  window.IMP.store = {
    KEY:KEY, SERVICES:SERVICES, BARBERS:BARBERS, HOURS:HOURS, REWARD:REWARD, CANCEL_HOURS:CANCEL_HOURS, NEGOCIO:'IMPECCUR', TZ:TZ,
    load:load, fresh:fresh, _write:_write, reset:reset, on:on, _notifySubs:_notifySubs,
    kv:kv,
    today:today, nowMin:nowMin, toMin:toMin, fmt:fmt, addDays:addDays, daysBetween:daysBetween, weekStart:weekStart, dow:dow, madridMs:madridMs,
    niceDate:niceDate, dayLabel:dayLabel, longDate:longDate, whenText:whenText,
    fmtDateTime:fmtDateTime, fmtTime:fmtTime, esc:esc, genId:genId, nowIso:nowIso,
    serviceById:serviceById, barberById:barberById,
    findCustomerByEmail:function(email){return findCustByEmailDb(load(),email)},
    customerById:function(id){return findCustByIdDb(load(),id)},
    customerStats:function(id){return customerStatsDb(load(),id)},
    customerBookings:function(id){return customerBookingsDb(load(),id)},
    bookings:function(){return load().bookings.slice()},
    bookingsOn:function(barberId,date){return load().bookings.filter(function(b){return b.date===date && (!barberId || b.barberId===barberId)}).sort(function(a,b){return a.time<b.time?-1:a.time>b.time?1:0})},
    bookingById:function(id){return findBooking(load(),id)},
    slotsFor:function(date,barberId,serviceId,excludeId){return barberId==='any'?slotsAnyDb(load(),date,serviceId,excludeId):slotsForDb(load(),date,barberId,serviceId,excludeId)},
    suggestSlots:function(customerId,o){return suggestDb(load(),customerId,o)},
    insights:function(customerId){return insightsDb(load(),customerId)},
    freeSpans:function(date,barberId){return freeSpansDb(load(),date,barberId)},
    workSpans:function(date,barberId){return workSpansDb(load(),date,barberId)},
    closedReason:function(date,barberId){return closedReasonDb(load(),date,barberId)},
    clash:function(date,barberId,time,dur){return clashDb(load(),date,barberId,toMin(time),dur,null)},
    rangeStats:function(from,to){return rangeStatsDb(load(),from,to)},
    overview:function(){return overviewDb(load())},
    canBookSlot:function(date,barberId,serviceId,time,excludeId){return canBookSlotDb(load(),date,barberId,serviceId,time,excludeId)},
    canModify:canModify, startMs:startMs, endMs:endMs,
    createBooking:createBooking, rescheduleBooking:rescheduleBooking, cancelBooking:cancelBooking,
    completeBooking:completeBooking, noShowBooking:noShowBooking, reopenBooking:reopenBooking, reactivateBooking:reactivateBooking,
    applyReward:applyReward, removeReward:removeReward, adjustStamps:adjustStamps, updateCustomer:updateCustomer, setBookingNote:setBookingNote,
    blocks:function(){return load().blocks.slice().sort(function(a,b){return (a.date+a.start)<(b.date+b.start)?-1:1})},
    addBlock:addBlock, addBlocks:addBlocks, removeBlock:removeBlock, blockConflicts:blockConflicts,
    reviews:reviewsFor, reviewSummary:reviewSummary, addReview:addReview,
    stampsProgress:stampsProgress, icsHref:icsHref,
    _x:{fitsDb:fitsDb, slotsForDb:slotsForDb, applyStampDb:applyStampDb, workSpansDb:workSpansDb}   // para js/demo-data.js
  };
})();
