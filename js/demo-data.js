window.IMP = window.IMP || {};
/* ════════════════════════════════════════════════════════════════════
   DATOS DE EJEMPLO DE LA DEMO
   Clientes, citas, festivos y bloqueos inventados, repartidos alrededor de "hoy".
   - Se rehacen solos cada día: la agenda nunca sale vacía ni caducada.
   - Los clientes que se crean a mano (y sus citas) se conservan.
   - Para pasar a producción basta con quitar este archivo de index.html.
   ════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store, X = S._x;

  /* Clientes con papel propio: salen en "Entrar como…" y protagonizan la agenda de hoy */
  var CAST = [
    {id:'c_carlos',name:'Carlos Martín',email:'carlos@demo.es',phone:'+34 600 111 222',notes:'Degradado bajo, le gusta el 1,5 a los lados.',prefs:'Low fade, y arriba solo repasar las puntas. La barba marcada a navaja.'},
    {id:'c_javier',name:'Javier Ruiz',email:'javier@demo.es',phone:'+34 600 333 444',notes:'Prefiere cita a última hora.',prefs:''},
    {id:'c_andres',name:'Andrés López',email:'andres@demo.es',phone:'+34 600 555 666',notes:'',prefs:''},
    {id:'c_miguel',name:'Miguel Torres',email:'miguel@demo.es',phone:'+34 600 777 888',notes:'Remolino en la coronilla: dejarlo un dedo más largo.',prefs:'Corte clásico, nada muy corto.'},
    {id:'c_diego',name:'Diego Navarro',email:'diego@demo.es',phone:'+34 600 999 000',notes:'',prefs:'Taper fade, como la última vez.'}
  ];
  /* Habituales: nombre, nota del barbero y lo que suelen pedir */
  var REGULARS = [
    ['Sergio Gómez','Taper fade, sin tocar el flequillo.','fade'],
    ['Adrián Peña','Piel sensible: nada de alcohol después de la cuchilla.','cejas'],
    ['Luis Fernando Reyes','Barba cuadrada, línea muy marcada.','barba'],
    ['Mateo Castillo','','fade'],
    ['Rubén Ortega','Viene en la pausa del trabajo, va justo de tiempo.','corte'],
    ['Hugo Serrano','','corte'],
    ['Kevin Rosario','Low fade con un diseño pequeño a la derecha.','fade'],
    ['Álvaro Molina','Suele venir con su hijo Leo.','corte'],
    ['Marcos Gil','','barba'],
    ['Pablo Herrera','Medio fade, un 2 a los lados.','fade'],
    ['Samuel Ortiz','','cejas'],
    ['Antonio Vega','Todo a tijera.','jubilado'],
    ['Manuel Rubio','Le gusta venir por la mañana.','jubilado'],
    ['Nicolás Duarte','','fade'],
    ['Iván Cabrera','Barba a navaja con toalla caliente.','barba']
  ];
  var FIRST = 'Alejandro,Bruno,César,Cristian,Daniel,David,Eduardo,Emilio,Enrique,Fernando,Francisco,Gabriel,Gonzalo,Guillermo,Héctor,Ignacio,Ismael,Jaime,Joel,Jorge,José Luis,Juan,Julio,Leonardo,Lucas,Mario,Martín,Omar,Óscar,Pedro,Rafael,Raúl,Ricardo,Roberto,Rodrigo,Saúl,Tomás,Víctor,Walter,Yeison'.split(',');
  var LAST = 'Aguilar,Alonso,Benítez,Blanco,Calvo,Campos,Cano,Cortés,Cruz,Delgado,Díaz,Domínguez,Esteban,Fernández,Flores,Fuentes,Gallego,García,Garrido,Guerrero,Hernández,Iglesias,Jiménez,León,Lozano,Marín,Medina,Méndez,Mora,Moreno,Muñoz,Núñez,Pascual,Ramírez,Ramos,Rey,Romero,Sánchez,Santana,Suárez,Vargas,Vidal'.split(',');
  /* Festivos de fecha fija en Madrid (mes-día) */
  var HOLIDAYS = {'01-01':'Año Nuevo','01-06':'Reyes','05-01':'Día del Trabajo','05-02':'Comunidad de Madrid','05-15':'San Isidro','08-15':'La Asunción','10-12':'Fiesta Nacional','11-01':'Todos los Santos','11-09':'La Almudena','12-06':'La Constitución','12-08':'La Inmaculada','12-25':'Navidad'};
  var BUSY = {Sun:.82,Mon:.5,Tue:.55,Wed:.62,Thu:.72,Fri:.86,Sat:.92};   // cómo de llena está cada jornada
  var AHEAD = [1,.74,.62,.52,.42,.34,.28,.22];                            // hoy, mañana, pasado…
  var PAST = 14, NEXT = 7;

  /* Números "al azar" siempre iguales: la demo se ve igual cada vez que se abre el mismo día */
  function random(seed){
    return function(){
      seed=(seed+0x6D2B79F5)|0;
      var t=Math.imul(seed^(seed>>>15),1|seed);
      t=(t+Math.imul(t^(t>>>7),61|t))^t;
      return ((t^(t>>>14))>>>0)/4294967296;
    };
  }
  function iso(ms){ return new Date(ms).toISOString(); }
  function holiday(date){ return HOLIDAYS[date.slice(5)]||''; }
  function plain(s){ return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ /g,'.'); }

  /* ---------- limpiar la demo anterior sin tocar lo creado a mano ---------- */
  function clean(db){
    var cast={}, gone={}, legacy=!db.demoDate;
    CAST.forEach(function(c){cast[c.id]=1});
    db.customers=db.customers.filter(function(c){ if(c.demo||cast[c.id]){ gone[c.id]=1; return false; } return true; });
    db.bookings=db.bookings.filter(function(b){return !gone[b.customerId]});
    db.messages=db.messages.filter(function(m){return !gone[m.customerId]});
    db.blocks=db.blocks.filter(function(k){
      return !k.demo && !(legacy && k.barberId==='albert' && k.start==='16:00' && k.end==='17:00' && k.reason==='Gestión personal');
    });
  }

  function refresh(db){
    var t0=S.today(), now=Date.now(), rnd=random(20270103), n=0, byId={}, pool=[], seen={};
    clean(db);

    function id(prefix){ var s=''; for(var i=0;i<6;i++) s+='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.charAt(Math.floor(rnd()*32)); return prefix+'-'+s; }
    function between(a,b){ return a+Math.floor(rnd()*(b-a+1)); }
    function customer(o){
      var c=Object.assign({stamps:0,stampLog:[],notes:'',prefs:'',createdAt:iso(S.madridMs(S.addDays(t0,-90),'10:00')),demo:true},o);
      db.customers.push(c); byId[c.id]=c; return c;
    }
    function booking(c,svcId,barId,date,min,extra){
      var svc=S.serviceById(svcId), bar=S.barberById(barId), time=S.fmt(min), start=S.madridMs(date,time);
      var made=start>now?now-between(60,70*60)*60000:start-between(6*60,96*60)*60000, local=rnd()<.28;
      var b=Object.assign({
        id:id('IMP'),customerId:c.id,serviceId:svc.id,serviceName:svc.name,dur:svc.dur,price:svc.price,listPrice:svc.price,
        barberId:bar.id,barberName:bar.name,barberRole:bar.role,date:date,time:time,end:S.fmt(min+svc.dur),
        status:'confirmed',source:local?'local':'web',rewardApplied:false,stampAwarded:false,notes:'',
        createdAt:iso(made),updatedAt:iso(made),
        history:date<S.addDays(t0,-2)?[]:[{at:iso(made),type:'created',by:local?barId:'client',detail:local?'Apuntada desde el local':'Reservada en la web'}],
        demo:true
      },extra||{});
      db.bookings.push(b); return b;
    }
    /* Día laborable más cercano hacia atrás o hacia delante (evita festivos) */
    function workday(date,step){ while(holiday(date)) date=S.addDays(date,step); return date; }

    /* 1 · Festivos y un bloqueo de ejemplo */
    for(var d=-PAST; d<=NEXT+7; d++){
      var day=S.addDays(t0,d), h=S.HOURS[S.dow(day)];
      if(holiday(day)) db.blocks.push({id:id('blk'),barberId:null,date:day,start:S.fmt(h[0][0]),end:S.fmt(h[h.length-1][1]),reason:'Festivo, '+holiday(day),createdAt:iso(now),demo:true});
    }
    var bd=workday(S.addDays(t0,2),1); if(S.dow(bd)==='Sun') bd=workday(S.addDays(bd,1),1);
    db.blocks.push({id:id('blk'),barberId:'albert',date:bd,start:'16:00',end:'17:00',reason:'Gestión personal',createdAt:iso(now),demo:true});

    /* 2 · Clientes */
    CAST.forEach(customer);
    var used={}; CAST.forEach(function(c){used[c.name]=1});
    REGULARS.forEach(function(r){used[r[0]]=1; pool.push({name:r[0],notes:r[1],fav:r[2]})});
    while(pool.length<215){
      var nm=FIRST[between(0,FIRST.length-1)]+' '+LAST[between(0,LAST.length-1)];
      if(used[nm]) continue; used[nm]=1;
      var r=rnd(); pool.push({name:nm,notes:'',fav:r<.38?'fade':r<.66?'corte':r<.87?'barba':r<.97?'cejas':'jubilado'});
    }
    pool=pool.map(function(p){
      n++;
      return {c:customer({id:'c_d'+n,name:p.name,notes:p.notes,email:plain(p.name)+'@example.com',phone:'+34 600 000 '+('00'+n).slice(-3)}),fav:p.fav,bar:rnd()<.55?'yoharison':'albert',every:between(8,14)};
    });
    function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=between(0,i), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
    var asleep=pool.splice(60,11);                      // clientes que hace tiempo que no vienen
    var regulars=shuffle(pool.splice(0,REGULARS.length));
    pool=regulars.concat(shuffle(pool));                // los habituales con nota, los primeros en salir en la agenda de hoy

    /* 3 · Historial fijo de los protagonistas (coincide con lo que dice la pantalla de entrada) */
    [['c_carlos','corte','albert',-42,'11:00'],['c_carlos','barba','yoharison',-27,'11:30'],['c_carlos','corte','albert',-12,'12:00'],
     ['c_javier','corte','yoharison',-75,'11:00'],['c_javier','fade','albert',-59,'12:00'],['c_javier','barba','yoharison',-43,'11:30'],['c_javier','corte','albert',-26,'11:00'],['c_javier','cejas','albert',-11,'12:30'],
     ['c_andres','corte','albert',-32,'11:00'],['c_miguel','corte','albert',-24,'13:00'],['c_diego','fade','yoharison',-19,'12:00']
    ].forEach(function(v){ booking(byId[v[0]],v[1],v[2],workday(S.addDays(t0,v[3]),-1),S.toMin(v[4])); });

    /* Próxima cita de Carlos: a partir de mañana, por la tarde y con Yoharison */
    for(d=1; d<=9; d++){
      var cd=S.addDays(t0,d), free=X.slotsForDb(db,cd,'yoharison','barba',null).filter(function(s){return s.status==='free'});
      if(!free.length) continue;
      var pm=free.filter(function(s){return S.toMin(s.time)>=16*60})[0]||free[0];
      booking(byId.c_carlos,'barba','yoharison',cd,S.toMin(pm.time)); break;
    }

    /* 4 · Dos semanas pasadas, hoy y la semana que viene */
    var firstNames={};
    function who(date,barId,min){
      var names=firstNames[date]=firstNames[date]||{};
      for(var i=0;i<pool.length;i++){
        var p=pool[i], nm=p.c.name.split(' ')[0];
        if(names[nm]) continue;                         // sin dos tocayos el mismo día
        if((seen[p.c.id]||[]).some(function(d){return Math.abs(S.daysBetween(d,date))<p.every})) continue;
        if(p.fav==='jubilado' && min>=14*60) continue;
        if(p.bar!==barId && rnd()<.6) continue;
        names[nm]=1; pool.splice(i,1); pool.push(p); return p;
      }
      return null;
    }
    function fill(date,barId,load){
      S.HOURS[S.dow(date)].forEach(function(sp){
        var t=sp[0];
        while(t+30<=sp[1]){
          var p=rnd()<load*(t<11*60?.85:t>=18*60?1.1:1)?who(date,barId,t):null, dur=p?S.serviceById(p.fav).dur:0;
          if(p && t+dur<=sp[1] && X.fitsDb(db,date,barId,t,dur,null)){
            booking(p.c,p.fav,barId,date,t); (seen[p.c.id]=seen[p.c.id]||[]).push(date); t+=dur;
          } else t=sp[0]+(Math.floor((t-sp[0])/30)+1)*30;
        }
      });
    }
    var order=[0]; for(d=1;d<=PAST;d++){ if(d<=NEXT) order.push(d); order.push(-d); }   // primero hoy y lo más cercano
    order.forEach(function(d){
      var date=S.addDays(t0,d); if(holiday(date)) return;
      var load=d===0?.92:BUSY[S.dow(date)]*(d>0?AHEAD[d]:1);
      fill(date,'yoharison',load); fill(date,'albert',load*.94);
    });

    /* 5 · Visitas más antiguas, para que las fichas tengan historia */
    function older(p,from,visits){
      var back=from;
      for(var k=0;k<visits;k++){
        back=workday(S.addDays(back,-between(p.every,p.every+8)),-1);
        var min=[660,690,720,750][between(0,3)], svc=S.serviceById(p.fav);
        if(X.fitsDb(db,back,p.bar,min,svc.dur,null)) booking(p.c,p.fav,p.bar,back,min);
      }
    }
    pool.forEach(function(p){ if(rnd()<.75) older(p,S.addDays(t0,-PAST-1),between(1,4)); });
    asleep.forEach(function(p){ older(p,S.addDays(t0,-between(24,52)),between(1,3)); });

    /* 6 · Hoy: Diego y Miguel son los siguientes, Javier viene a última hora */
    function today(barId){ return db.bookings.filter(function(b){return b.demo&&b.date===t0&&b.barberId===barId}).sort(function(a,b){return a.time<b.time?-1:1}); }
    function soon(barId){ return today(barId).filter(function(b){return S.startMs(b)>now}); }
    function give(b,custId,svcId){
      if(!b) return;
      var svc=S.serviceById(svcId); if(svc.dur>b.dur) return;
      b.customerId=custId; b.serviceId=svc.id; b.serviceName=svc.name; b.dur=svc.dur; b.price=b.listPrice=svc.price; b.end=S.fmt(S.toMin(b.time)+svc.dur);
    }
    function fits35(b){ return b.dur>=35; }
    var yo=soon('yoharison').filter(fits35), al=soon('albert').filter(fits35);
    give(yo[0]||today('yoharison').filter(fits35).pop(),'c_diego','fade');
    give(al[0]||today('albert').filter(fits35).pop(),'c_miguel','corte');
    if(al.length>1) give(al[al.length-1],'c_javier','corte');
    else for(d=1; d<=NEXT; d++){   // si hoy ya no cabe, el próximo día abierto
      var nd=S.addDays(t0,d), fr=X.slotsForDb(db,nd,'albert','corte',null).filter(function(s){return s.status==='free'});
      if(fr.length){ booking(byId.c_javier,'corte','albert',nd,S.toMin(fr[fr.length-1].time)); break; }
    }
    if(yo.length>2){   // una cancelación de última hora: deja un hueco que se puede rellenar o reactivar
      var gone=yo[2], at=iso(now-between(35,140)*60000);
      gone.status='cancelled'; gone.cancelledAt=at; gone.updatedAt=at; gone.history.push({at:at,type:'cancelled',by:'client',detail:'Cancelada'});
    }

    /* 7 · Cerrar en orden todo lo que ya ha pasado: visitas, sellos, ausencias y canjes */
    var open=null;
    db.bookings.filter(function(b){return b.demo&&b.status==='confirmed'}).sort(function(a,b){return S.startMs(a)-S.startMs(b)}).forEach(function(b){
      var end=S.endMs(b), c=byId[b.customerId], cast=c.id.indexOf('c_d')!==0 || c.id==='c_diego', at=iso(end), recent=b.date>=S.addDays(t0,-PAST);
      if(end>now) return;
      // Una cita de primera hora queda sin cerrar a propósito, para enseñar el aviso "¿Vino?"
      if(!open && !cast && b.date===t0 && b.barberId==='albert' && end<now-20*60000){ open=b; b.keep=true; return; }
      var r=rnd();
      if(!cast && recent && r<.035){ b.status='noshow'; b.updatedAt=at; b.history.push({at:at,type:'noshow',by:b.barberId,detail:'No presentada'}); return; }
      if(!cast && recent && r<.075){ b.status='cancelled'; b.cancelledAt=b.updatedAt=iso(S.startMs(b)-5*3600000); b.history.push({at:b.cancelledAt,type:'cancelled',by:'client',detail:'Cancelada'}); return; }
      if(!cast && c.stamps>=S.REWARD.stamps && r<.7){
        b.rewardApplied=true; b.price=Math.max(0,b.listPrice-S.REWARD.discount);
        X.applyStampDb(db,c,-S.REWARD.stamps,'Canje de recompensa · '+b.serviceName,{at:iso(S.startMs(b)),by:b.barberId,bookingId:b.id});
      }
      finish(db,b,c,at);
    });
    db.demoDate=t0;
    return db;
  }

  function finish(db,b,c,at){
    b.status='completed'; b.completedAt=at; b.updatedAt=at;
    if(!b.rewardApplied && c){
      b.stampAwarded=true;
      X.applyStampDb(db,c,1,'Visita completada · '+b.serviceName,{at:at,by:b.barberId,bookingId:b.id});
    }
    if(b.history.length) b.history.push({at:at,type:'completed',by:b.barberId,detail:'Completada'+(b.stampAwarded?' · +1 sello':'')});
  }

  /* El reloj avanza: las citas de ejemplo que terminaron hace 10 min se cierran solas, como en un día normal */
  function advance(db){
    var now=Date.now(), any=false;
    db.bookings.forEach(function(b){
      if(!b.demo || b.keep || b.status!=='confirmed' || S.endMs(b)+600000>now) return;
      var c=db.customers.filter(function(x){return x.id===b.customerId})[0];
      finish(db,b,c,iso(S.endMs(b))); any=true;
    });
    return any;
  }

  IMP.demo = {refresh:refresh, advance:advance, CAST:CAST};
})();
