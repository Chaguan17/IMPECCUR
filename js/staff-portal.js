window.IMP = window.IMP || {};
/* Portal del equipo: agenda del día, clientes, bloqueos, caja y avisos de WhatsApp.
   Se abre desde el pie de la web o directamente en /#panel. */
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store, U = IMP.ui, esc = S.esc, icon = U.icon, money = U.money, plural = U.plural;
  var SESSION_KEY='impeccur_staff_id';
  var STATUS={confirmed:'Confirmada',completed:'Hecha',cancelled:'Cancelada',noshow:'No vino'};
  var PX=1.55;                       // píxeles por minuto en la agenda
  var ASLEEP=30;                     // días sin venir para considerar que un cliente se ha enfriado
  var wide=window.matchMedia('(min-width:980px)');

  var st={}, shellFor=null, live=null, snap={};
  function resetState(){
    Object.assign(st,{pickId:st.pickId||'yoharison',pin:'',pinErr:'',view:'agenda',date:S.today(),scope:'all',mode:'dia',past:false,
      clientId:null,q:'',seg:'todos',week:0,box:'bandeja',sentAll:false,block:null,table:false});
  }
  resetState();

  function $(id){return document.getElementById(id)}
  function root(){return $('staff-portal')}
  function main(){return $('staff-main')}
  function actor(){ return S.barberById(st.barberId) || {id:'system',role:'Barbero',name:'Equipo'} }
  function isEnc(){ return actor().role==='Encargado' }
  function custOf(b){ return S.customerById(b.customerId) || {id:'',name:'Cliente',phone:'',stamps:0} }
  function startMin(b){ return S.toMin(b.time) }
  function endMin(b){ return S.toMin(b.time)+b.dur }
  function active(b){ return b.status==='confirmed'||b.status==='completed' }
  function digits(s){ return String(s||'').replace(/\D/g,'') }
  function fail(res){ U.toast(res.error||'No se ha podido hacer.',{err:true}); }
  function openSheet(o){ var s=U.sheet(Object.assign({root:root(),onClose:function(){live=null}},o)); return s; }

  /* ════════════ entrada con PIN ════════════ */
  function loginHtml(){
    var b=S.barberById(st.pickId);
    return '<div class="pl-brand">IMPECCUR</div>'+
      '<div class="pl-tools"><button type="button" class="ib" data-a="close" aria-label="Cerrar">'+icon('x')+'</button></div>'+
      '<main class="pl-main"><div class="lg">'+
        '<h2>¿Quién eres?</h2>'+
        '<div class="lg-who">'+S.BARBERS.map(function(x){
          return '<button type="button" class="lg-b" data-a="pick" data-id="'+x.id+'" aria-pressed="'+(st.pickId===x.id)+'">'+U.avatar(x.name)+'<b>'+esc(x.name)+'</b><span>'+esc(x.role)+'</span></button>';
        }).join('')+'</div>'+
        '<p class="lg-lab" id="lg-lab">'+(st.pinErr?'<span class="lg-err" role="alert">'+esc(st.pinErr)+'</span>':'Tu PIN, '+esc(b.name))+'</p>'+
        '<div class="lg-dots'+(st.pinErr?' is-err':'')+'" role="img" aria-label="'+st.pin.length+' de 4 cifras">'+[0,1,2,3].map(function(i){return '<i'+(i<st.pin.length?' class="on"':'')+'></i>'}).join('')+'</div>'+
        '<div class="lg-pad">'+['1','2','3','4','5','6','7','8','9','','0','<'].map(function(k){
          return k===''?'<span></span>':'<button type="button" data-a="key" data-k="'+(k==='<'?'del':k)+'"'+(k==='<'?' aria-label="Borrar"':'')+'>'+(k==='<'?icon('back'):k)+'</button>';
        }).join('')+'</div>'+
        '<p class="lg-demo">Demo: el PIN de '+esc(b.name)+' es '+esc(b.pin)+'.</p>'+
      '</div></main>';
  }
  function key(k){
    if(k==='del') st.pin=st.pin.slice(0,-1);
    else if(st.pin.length<4) st.pin+=k;
    st.pinErr='';
    if(st.pin.length<4){ render(); return; }
    var b=S.barberById(st.pickId);
    if(st.pin!==b.pin){ st.pin=''; st.pinErr='Ese no es el PIN de '+b.name+'.'; render(); return; }
    resetState(); st.barberId=b.id;
    try{ sessionStorage.setItem(SESSION_KEY,b.id); }catch(e){}
    remember(); render();
  }
  document.addEventListener('keydown',function(e){
    if(!U.isOpen('panel') || st.barberId || e.ctrlKey || e.metaKey || e.altKey) return;
    if(/^\d$/.test(e.key)) key(e.key); else if(e.key==='Backspace') key('del');
  });

  /* ════════════ agenda ════════════ */
  function agendaHtml(){
    var enc=isEnc(), date=st.date, t0=S.today(), scope=enc?st.scope:actor().id;
    var ids=scope==='all'?S.BARBERS.map(function(b){return b.id}):[scope], list=[];
    ids.forEach(function(id){ list=list.concat(S.bookingsOn(id,date)); });
    var act=list.filter(active), done=act.filter(function(b){return b.status==='completed'}), soon=act.filter(function(b){return b.status==='confirmed'});
    var sum=function(a){return a.reduce(function(n,b){return n+b.price},0)};
    var shut=S.closedReason(date,scope==='all'?null:scope);

    var facts=[];
    if(act.length) facts.push('<b>'+plural(act.length,'cita','citas')+'</b>'+(done.length&&soon.length?', '+plural(done.length,'hecha','hechas'):''));
    if(done.length||soon.length) facts.push((done.length?'<b>'+money(sum(done))+'</b> hechos':'')+(done.length&&soon.length?' y ':'')+(soon.length?'<b>'+money(sum(soon))+'</b> por venir':''));

    var h='<div class="vw ag">'+
      '<div class="vw-head"><div><h2>'+esc(U.cap(S.longDate(date)))+'</h2><p class="vw-sub">'+(facts.map(function(f){return '<span>'+f+'</span>'}).join('')||(shut?'Cerrado':'Sin citas todavía'))+'</p></div>'+
        '<div class="vw-acts">'+
          (date!==t0?'<button type="button" class="bt bt-s" data-a="today">Hoy</button>':'')+
          '<span class="ib cal">'+icon('calendar')+'<input type="date" value="'+date+'" data-c="goto" data-a="cal" aria-label="Ir a una fecha"></span>'+
          '<button type="button" class="bt bt-main bt-s only-wide" data-a="new">'+icon('plus')+'Nueva cita</button>'+
        '</div></div>'+
      weekHtml(date,scope)+
      '<div class="ag-bar">'+
        (enc?'<div class="seg seg-s">'+[{id:'all',name:'Todos'}].concat(S.BARBERS).map(function(b){return '<button type="button" data-a="scope" data-id="'+b.id+'" aria-pressed="'+(scope===b.id)+'">'+esc(b.name)+'</button>'}).join('')+'</div>':'')+
        '<div class="seg seg-s"><button type="button" data-a="mode" data-id="dia" aria-pressed="'+(st.mode==='dia')+'">Día</button><button type="button" data-a="mode" data-id="semana" aria-pressed="'+(st.mode==='semana')+'">Semana</button></div>'+
      '</div>';

    if(st.mode==='semana') return h+weekViewHtml(ids)+'</div>'+fab();

    h+='<div class="ag-cols"><div class="ag-side">'+(date===t0&&!shut?nowHtml(ids):'')+lateHtml(list)+'</div><div class="ag-main">';
    if(shut && !act.length){
      var k=S.blocks().filter(function(b){return b.date===date && (!b.barberId||b.barberId===scope)})[0];
      h+='<div class="empty2"><p><b>Cerrado.</b> '+esc(shut==='Cerrado'?'Ese día no se abre.':shut+'.')+'</p>'+(k&&enc?'<button type="button" class="bt bt-s" data-a="unblock" data-id="'+(k.group||k.id)+'">Abrir ese día</button>':'')+'</div>';
    } else h+=timelineHtml(date,ids,act);
    h+=goneHtml(list)+'</div></div>';
    return h+'</div>'+fab();
  }
  function fab(){ return '<button type="button" class="fab only-narrow" data-a="new">'+icon('plus')+'Nueva cita</button>'; }

  function weekHtml(date,scope){
    var w=S.weekStart(date), t0=S.today(), stt=S.rangeStats(w,S.addDays(w,6)), h='';
    stt.days.forEach(function(d){
      var o=scope==='all'?S.BARBERS.reduce(function(a,b){var x=d.barbers[b.id];return {booked:a.booked+x.booked,open:a.open+x.open,n:a.n+x.nDone+x.nSoon}},{booked:0,open:0,n:0}):{booked:d.barbers[scope].booked,open:d.barbers[scope].open,n:d.barbers[scope].nDone+d.barbers[scope].nSoon};
      var f=o.open?Math.min(100,Math.round(100*o.booked/o.open)):0, nm=S.longDate(d.date);
      h+='<button type="button" class="wk-d'+(d.date===t0?' is-today':'')+(o.open?'':' is-shut')+'" data-a="day" data-day="'+d.date+'" aria-pressed="'+(d.date===date)+'" aria-label="'+esc(nm)+(o.open?', '+plural(o.n,'cita','citas')+', '+f+' % ocupado':', cerrado')+'">'+
        '<span>'+nm.slice(0,3)+'</span><b>'+(+d.date.slice(8))+'</b><i><u style="width:'+f+'%"></u></i></button>';
    });
    return '<div class="wk"><button type="button" class="ib" data-a="shift" data-d="-7" aria-label="Semana anterior">'+icon('left')+'</button><div class="wk-days">'+h+'</div><button type="button" class="ib" data-a="shift" data-d="7" aria-label="Semana siguiente">'+icon('right')+'</button></div>';
  }

  /* Quién está en la silla y quién viene ahora */
  function chair(id){
    var n=S.nowMin(), cur=null, next=null;
    S.bookingsOn(id,S.today()).forEach(function(b){
      if(b.status!=='confirmed') return;
      if(startMin(b)<=n){ if(n<endMin(b)+15) cur=b; } else if(!next) next=b;
    });
    return {cur:cur,next:next};
  }
  function inMin(m){ return m<=0?'ya':'en '+U.dur(m); }
  function nowHtml(ids){
    var n=S.nowMin();
    return '<div class="nw">'+ids.map(function(id){
      var bar=S.barberById(id), c=chair(id), b=c.cur, x=c.next, me=ids.length===1;
      if(b){
        var left=endMin(b)-n;
        return '<div class="nw-r is-on"><span class="pole"></span><button type="button" class="nw-m" data-a="open" data-id="'+b.id+'">'+
          '<span class="nw-k">'+(me?'En la silla':esc(bar.name)+', en la silla')+'</span><b>'+esc(custOf(b).name)+'</b>'+
          '<span>'+esc(U.shortSvc(b))+'. '+(left>0?'Acaba a las '+b.end+', quedan '+U.dur(left):'Tenía que acabar a las '+b.end)+'.</span></button>'+
          '<button type="button" class="bt bt-main bt-s" data-a="done" data-id="'+b.id+'">Completar</button></div>';
      }
      var work=S.workSpans(S.today(),id), open=work.some(function(w){return n>=w[0]&&n<w[1]}), later=work.filter(function(w){return w[0]>n})[0];
      var until=x?startMin(x):open?work.filter(function(w){return n>=w[0]&&n<w[1]})[0][1]:n;   // hasta cuándo está libre
      var head=open?'Libre':later?(work[0]===later?'Empieza a las ':'Descanso hasta las ')+S.fmt(later[0]):'Jornada terminada';
      return '<div class="nw-r">'+(x?'<button type="button" class="nw-m" data-a="open" data-id="'+x.id+'">':'<div class="nw-m">')+
          '<span class="nw-k">'+(me?head:esc(bar.name)+', '+head.charAt(0).toLowerCase()+head.slice(1))+'</span>'+
          (x?'<b>'+esc(custOf(x).name)+'</b><span>'+esc(U.shortSvc(x))+' a las '+x.time+', '+inMin(startMin(x)-n)+'.</span>':'<span>No tiene más citas hoy.</span>')+
        (x?'</button>':'</div>')+
        (open&&until-n>=30?'<button type="button" class="bt bt-s" data-a="new" data-bar="'+id+'" data-day="'+S.today()+'" data-now="1">'+icon('plus')+'Sin cita</button>':'')+'</div>';
    }).join('')+'</div>';
  }

  /* Citas que ya pasaron y nadie ha cerrado */
  function lateHtml(list){
    var now=Date.now(), on={};
    if(st.date===S.today()) S.BARBERS.forEach(function(b){ var c=chair(b.id).cur; if(c) on[c.id]=1; });
    var late=list.filter(function(b){return b.status==='confirmed' && S.endMs(b)<now && !on[b.id]}).sort(function(a,b){return startMin(a)-startMin(b)});
    if(!late.length) return '';
    return '<div class="nt"><p><b>'+plural(late.length,'cita sin cerrar','citas sin cerrar')+'</b></p>'+late.map(function(b){
      return '<div class="nt-r"><button type="button" class="nt-m" data-a="open" data-id="'+b.id+'">'+esc(custOf(b).name)+'<span>'+b.time+' con '+esc(b.barberName)+'</span></button>'+
        '<button type="button" class="bt bt-s" data-a="done" data-id="'+b.id+'">Vino</button><button type="button" class="bt bt-s" data-a="noshow" data-id="'+b.id+'">No vino</button></div>';
    }).join('')+'</div>';
  }

  /* Escala vertical del día: el descanso del mediodía va comprimido */
  function scale(date, bookings, from){
    var spans=S.HOURS[S.dow(date)]||[], lo=spans.length?spans[0][0]:600, hi=spans.length?spans[spans.length-1][1]:1230, segs=[], cur, y=0;
    bookings.forEach(function(b){ lo=Math.min(lo,Math.floor(startMin(b)/30)*30); hi=Math.max(hi,Math.ceil(endMin(b)/30)*30); });
    if(from!=null) lo=Math.max(lo,from);
    cur=lo;
    function add(a,b,shut){
      if(b<=a) return;
      if(shut && bookings.some(function(x){return startMin(x)<b && endMin(x)>a})) shut=false;
      var h=shut?44:(b-a)*PX; segs.push({a:a,b:b,y:y,h:h,shut:shut}); y+=h;
    }
    spans.forEach(function(s){ add(cur,Math.max(cur,s[0]),true); add(Math.max(cur,s[0]),Math.max(cur,s[1]),false); cur=Math.max(cur,s[1]); });
    add(cur,hi,true);
    return {lo:lo,hi:hi,h:y,segs:segs,y:function(m){
      if(m<=lo) return 0;
      for(var i=0;i<segs.length;i++){ var s=segs[i]; if(m<=s.b) return s.y+(m-s.a)/(s.b-s.a)*s.h; }
      return y;
    }};
  }

  function timelineHtml(date,ids,act){
    var t0=S.today(), isToday=date===t0, n=S.nowMin(), from=null, hidden=0;
    if(isToday && !st.past && !wide.matches){      // en el móvil, hoy empieza "por donde vamos"
      from=Math.floor(n/30)*30;
      act.forEach(function(b){ if(startMin(b)<=n && endMin(b)>n) from=Math.min(from,startMin(b)); });
      hidden=act.filter(function(b){return startMin(b)<from}).length;
      if(!hidden) from=null;
    }
    var shown=from==null?act:act.filter(function(b){return startMin(b)>=from}), sc=scale(date,shown,from);
    if(from!=null && sc.lo>=sc.hi-30) return '<div class="empty2"><p>Ya no queda agenda por hoy.</p><button type="button" class="bt bt-s" data-a="past">Ver las '+hidden+' citas del día</button></div>';

    var h='', solo=ids.length===1;
    if(from!=null) h+='<button type="button" class="tl-past" data-a="past">'+(hidden===1?'Ver la cita anterior':'Ver las '+hidden+' citas anteriores')+'</button>';
    else if(isToday && st.past && !wide.matches) h+='<button type="button" class="tl-past" data-a="past">Empezar desde ahora</button>';
    if(!solo) h+='<div class="tl-heads"><span></span>'+ids.map(function(id){return '<span>'+esc(S.barberById(id).name)+'</span>'}).join('')+'</div>';
    h+='<div class="tl'+(solo?' is-solo':'')+'" style="height:'+Math.round(sc.h)+'px;--n:'+ids.length+'">';
    // horas
    sc.segs.forEach(function(s){
      if(s.shut){ h+='<div class="tl-shut" style="top:'+s.y+'px;height:'+s.h+'px"><span>Descanso hasta las '+S.fmt(s.b)+'</span></div>'; return; }
      for(var m=Math.ceil(s.a/60)*60;m<=s.b;m+=60) if(m<s.b||s.b===sc.hi) h+='<div class="tl-h" style="top:'+(s.y+(m-s.a)*PX)+'px"><span>'+S.fmt(m)+'</span></div>';
    });
    // columnas
    h+='<div class="tl-cols">'+ids.map(function(id){
      var c='<div class="tl-col">';
      S.blocks().forEach(function(k){
        if(k.date!==date || (k.barberId && k.barberId!==id)) return;
        var a=Math.max(S.toMin(k.start),sc.lo), b=Math.min(S.toMin(k.end),sc.hi); if(b<=a) return;
        c+='<div class="tl-k" style="top:'+sc.y(a)+'px;height:'+(sc.y(b)-sc.y(a)-3)+'px"><span>'+esc(k.reason)+'</span></div>';
      });
      if(date>=t0) S.freeSpans(date,id).forEach(function(f){       // ratos libres: tocar para apuntar una cita
        var a=isToday?Math.max(f[0],Math.ceil((n+1)/5)*5):f[0], b=f[1];
        a=Math.max(a,sc.lo);
        if(b-a<30) return;
        c+='<button type="button" class="tl-free" data-a="gap" data-bar="'+id+'" data-from="'+a+'" data-to="'+b+'" style="top:'+(sc.y(a)+1)+'px;height:'+(sc.y(b)-sc.y(a)-5)+'px" aria-label="Libre de '+S.fmt(a)+' a '+S.fmt(b)+' con '+esc(S.barberById(id).name)+'. Apuntar cita"><span>'+icon('plus')+'Libre '+U.dur(b-a)+'</span></button>';
      });
      shown.forEach(function(b){ if(b.barberId===id) c+=apHtml(b,sc,solo,isToday,n); });
      return c+'</div>';
    }).join('')+'</div>';
    if(isToday && n>sc.lo && n<sc.hi) h+='<div class="tl-now" id="tl-now" style="top:'+sc.y(n)+'px"><span>'+S.fmt(n)+'</span></div>';
    return h+'</div>';
  }
  function apHtml(b,sc,solo,isToday,n){
    var c=custOf(b), y=sc.y(startMin(b)), hh=sc.y(endMin(b))-y-3, on=isToday&&b.status==='confirmed'&&startMin(b)<=n&&n<endMin(b);
    var late=b.status==='confirmed'&&S.endMs(b)<Date.now(), p=S.stampsProgress(c.stamps), gift=b.rewardApplied||(b.status==='confirmed'&&p.rewardAvailable);
    var note=b.notes||c.prefs||c.notes||'';
    return '<button type="button" class="ap '+(b.status==='completed'?'is-done':on?'is-on':late?'is-late':'is-soon')+(hh<50?' is-low':'')+'" data-a="open" data-id="'+b.id+'" style="top:'+y+'px;height:'+hh+'px">'+
      (on?'<span class="pole"></span>':'')+
      '<b>'+(b.status==='completed'?icon('check'):'')+esc(c.name)+'</b>'+
      '<span class="ap-s">'+b.time+' '+esc(solo?b.serviceName+', '+money(b.price):U.shortSvc(b))+(gift?icon('gift'):'')+'</span>'+
      ((solo&&note&&hh>=70)||(note&&hh>=95)?'<span class="ap-n">'+esc(note)+'</span>':'')+
      (solo&&note&&hh<70?'<span class="ap-side">'+esc(note)+'</span>':'')+
    '</button>';
  }
  function goneHtml(list){
    var g=list.filter(function(b){return !active(b)}).sort(function(a,b){return startMin(a)-startMin(b)});
    if(!g.length) return '';
    var nc=g.filter(function(b){return b.status==='cancelled'}).length, nn=g.length-nc;
    return '<details class="more"><summary>'+[nc?plural(nc,'cancelada','canceladas'):'',nn?plural(nn,'cliente no vino','clientes no vinieron'):''].filter(Boolean).join(' y ')+'</summary>'+g.map(rowHtml).join('')+'</details>';
  }
  function rowHtml(b){
    return '<button type="button" class="rw" data-a="open" data-id="'+b.id+'"><span class="rw-t">'+b.time+'</span><span class="rw-m"><b>'+esc(custOf(b).name)+'</b><span>'+esc(b.serviceName)+' con '+esc(b.barberName)+'</span></span>'+pill(b)+'</button>';
  }
  function pill(b){ return '<span class="pill is-'+b.status+'">'+STATUS[b.status]+'</span>'; }

  function weekViewHtml(ids){
    var w=S.weekStart(st.date), t0=S.today(), h='<div class="wv">';
    for(var d=0;d<7;d++){
      var date=S.addDays(w,d), list=[], nm=S.longDate(date);
      ids.forEach(function(id){ list=list.concat(S.bookingsOn(id,date).filter(active)); });
      list.sort(function(a,b){return startMin(a)-startMin(b)});
      h+='<div class="wv-d'+(date===t0?' is-today':'')+'"><button type="button" class="wv-h" data-a="jump" data-day="'+date+'"><b>'+U.cap(nm.split(',')[0])+' '+(+date.slice(8))+'</b><span>'+(list.length?plural(list.length,'cita','citas'):S.closedReason(date,ids.length>1?null:ids[0])?'Cerrado':'Sin citas')+'</span></button>'+
        list.map(function(b){
          return '<button type="button" class="wv-i is-'+b.status+'" data-a="open" data-id="'+b.id+'"><span>'+b.time+'</span><b>'+esc(custOf(b).name)+'</b>'+(ids.length>1?'<i>'+esc(b.barberName.charAt(0))+'</i>':'')+'</button>';
        }).join('')+'</div>';
    }
    return h+'</div>';
  }

  /* ════════════ hoja de una cita ════════════ */
  function contactHtml(c){
    if(!c.phone) return '';
    return '<button type="button" class="bt bt-s" data-a="wa" data-id="'+c.id+'">'+icon('chat')+'WhatsApp</button><button type="button" class="bt bt-s" data-a="call" data-id="'+c.id+'">'+icon('phone')+'Llamar</button>';
  }
  function contact(kind,id){
    var c=S.customerById(id); if(!c) return;
    var num=digits(c.phone); if(num.length===9) num='34'+num;
    if(c.demo){ U.toast('Cliente de ejemplo. Con uno real se abriría '+(kind==='wa'?'su chat de WhatsApp.':'la llamada al '+c.phone+'.')); return; }
    if(kind==='wa') window.open('https://wa.me/'+num+'?text='+encodeURIComponent('Hola '+U.first(c.name)+', soy '+actor().name+' de '+S.NEGOCIO+'.'),'_blank','noopener');
    else location.href='tel:+'+num;
  }
  function likesHtml(c){
    return (c.prefs?'<blockquote class="lk-q"><p>'+esc(c.prefs)+'</p><cite>Lo ha escrito '+esc(U.first(c.name))+'</cite></blockquote>':'')+
      (c.notes?'<p class="lk-n"><b>Nota del equipo:</b> '+esc(c.notes)+'</p>':'');
  }
  function bookingBody(b){
    var c=custOf(b), p=S.stampsProgress(c.stamps), ins=S.insights(c.id), last=ins.last, conf=b.status==='confirmed';
    if(last && last.id===b.id) last=S.customerBookings(c.id).filter(function(x){return x.status==='completed'&&x.id!==b.id})[0];
    var h='<div class="ac">'+contactHtml(c)+'<button type="button" class="bt bt-s" data-a="ficha" data-id="'+c.id+'">'+icon('user')+'Ficha</button></div>';
    var likes=likesHtml(c);
    h+='<div class="bx">'+(likes||'<p class="dim">Sin notas sobre cómo le gusta el corte.</p>')+
      '<p class="dim">'+(last?'La última vez: '+esc(U.svcName(last.serviceId))+' con '+esc(last.barberName)+', '+U.ago(last.date)+'.':'Es su primera visita.')+'</p></div>';
    h+='<div class="kv"><span>'+esc(b.serviceName)+'<small>'+U.dur(b.dur)+' con '+esc(b.barberName)+'</small></span><b>'+(b.rewardApplied?'<s>'+money(b.listPrice)+'</s> ':'')+money(b.price)+'</b></div>';
    if(conf && b.rewardApplied) h+='<div class="gf">'+icon('gift')+'<p>Descuento de '+money(S.REWARD.discount)+' aplicado.</p><button type="button" class="lk" data-a="unreward" data-id="'+b.id+'">Quitar</button></div>';
    else if(conf && p.rewardAvailable) h+='<div class="gf">'+icon('gift')+'<p>Tiene un descuento de '+money(S.REWARD.discount)+' por sus '+S.REWARD.stamps+' sellos.</p><button type="button" class="bt bt-s" data-a="reward" data-id="'+b.id+'">Aplicar</button></div>';
    h+='<label class="fl" for="bk-note">Nota para esta cita</label><textarea class="tx" id="bk-note" rows="2" data-c="note" data-id="'+b.id+'" placeholder="Por ejemplo: viene con prisa, trae foto del corte…">'+esc(b.notes||'')+'</textarea>';
    var log=(b.history||[]).slice().reverse();
    if(log.length) h+='<details class="more"><summary>Movimientos de la cita</summary><ul class="lg-l">'+log.map(function(l){
      var by=l.by==='client'?'el cliente':(S.barberById(l.by)||{}).name||'el equipo';
      return '<li>'+esc(l.detail)+'<span>'+esc(S.fmtDateTime(l.at))+', '+esc(by)+'</span></li>';
    }).join('')+'<li class="dim">Referencia '+esc(b.id)+'</li></ul></details>';
    return h;
  }
  function bookingFoot(b){
    var enc=isEnc(), d='" data-id="'+b.id+'"';
    if(b.status==='confirmed'){
      var here=b.date<=S.today(), past=S.startMs(b)<=Date.now(), due=S.startMs(b)-Date.now()<20*60000;   // "Completar" destaca solo cuando toca
      return (due?'<button type="button" class="bt bt-main" data-a="done'+d+'>Completar, '+money(b.price)+'</button>':'')+
        '<div class="ft-r"><button type="button" class="bt" data-a="move'+d+'>Mover</button>'+(here&&!due?'<button type="button" class="bt" data-a="done'+d+'>Completar</button>':'')+(past?'<button type="button" class="bt" data-a="noshow'+d+'>No vino</button>':'')+'<button type="button" class="bt bt-danger" data-a="cancel'+d+'>Cancelar cita</button></div>';
    }
    if(b.status==='completed') return enc?'<button type="button" class="bt" data-a="reopen'+d+'>Reabrir la cita</button>':'';
    if(b.status==='noshow') return '<button type="button" class="bt" data-a="reopen'+d+'>Sí que vino: reabrir</button>';
    return enc&&S.startMs(b)>Date.now()?'<button type="button" class="bt" data-a="react'+d+'>Reactivar la cita</button>':'';
  }
  function openBooking(id){
    var b=S.bookingById(id); if(!b) return;
    var s=openSheet({on:acts});
    live=function(){
      var x=S.bookingById(id); if(!x){ s.close(); return; }
      s.set({title:custOf(x).name,sub:esc(S.whenText(x.date))+', de '+x.time+' a '+x.end+pill(x),body:bookingBody(x),foot:bookingFoot(x)});
    };
    live();
  }

  /* ════════════ nueva cita y mover ════════════ */
  function newBooking(o){
    o=o||{};
    var me=actor(), enc=isEnc(), c=o.customerId?S.customerById(o.customerId):null, ins=c?S.insights(c.id):null;
    var nb={c:c,q:'',fresh:false,name:'',phone:'',notes:''};
    var pk=U.Picker({serviceId:o.serviceId||(ins&&ins.usual?ins.usual.serviceId:'corte'),barberId:enc?(o.barberId||(ins&&ins.usual?ins.usual.barberId:'any')):me.id,
      fixBarber:!enc,any:enc,anyLabel:'Cualquiera',tight:true,date:o.date||null,time:o.time||null,walkIn:true,days:28});
    function who(){
      if(nb.c) return '<div class="who">'+U.avatar(nb.c.name)+'<p><b>'+esc(nb.c.name)+'</b><span>'+esc(nb.c.phone||nb.c.email||'Sin teléfono')+'</span></p><button type="button" class="lk" data-a="nb-clear">Cambiar</button></div>';
      if(nb.fresh) return '<div class="fg"><div><label class="fl" for="nb-name">Nombre</label><input class="tx" id="nb-name" data-i="nb-name" value="'+esc(nb.name)+'" autocomplete="off"></div>'+
        '<div><label class="fl" for="nb-phone">Teléfono (opcional)</label><input class="tx" id="nb-phone" type="tel" data-i="nb-phone" value="'+esc(nb.phone)+'" placeholder="600 00 00 00" autocomplete="off"></div></div><button type="button" class="lk" data-a="nb-clear">Buscar un cliente que ya existe</button>';
      return '<input class="tx" id="nb-q" data-i="nb-q" value="" placeholder="Nombre o teléfono" aria-label="Buscar cliente" autocomplete="off"><div id="nb-res">'+results()+'</div>';
    }
    function results(){
      var q=U.clean(nb.q.trim()), dig=q.replace(/\D/g,''); if(!q) return '';
      var hit=S.load().customers.filter(function(x){return U.clean(x.name).indexOf(q)>=0 || (dig.length>=3 && digits(x.phone).indexOf(dig)>=0)}).slice(0,5);
      return hit.map(function(x){return '<button type="button" class="rw" data-a="nb-pick" data-id="'+x.id+'">'+U.avatar(x.name)+'<span class="rw-m"><b>'+esc(x.name)+'</b><span>'+esc(x.phone)+'</span></span></button>'}).join('')+
        '<button type="button" class="rw rw-new" data-a="nb-new"><span class="avt">'+icon('plus')+'</span><span class="rw-m"><b>Cliente nuevo</b><span>'+esc(nb.q.trim())+'</span></span></button>';
    }
    function draw(){
      var ok=pk.ready() && (nb.c || (nb.fresh && nb.name.trim()));
      s.set({body:'<div class="pk"><h4>Cliente</h4>'+who()+'</div>'+pk.html()+'<label class="fl" for="nb-note">Nota (opcional)</label><input class="tx" id="nb-note" data-i="nb-note" value="" autocomplete="off">',
        foot:'<p class="ft-s">'+(pk.ready()?esc(pk.text()):'Elige una hora')+(nb.c||nb.fresh&&nb.name.trim()?'':'. Falta el cliente')+'</p><button type="button" class="bt bt-main" data-a="nb-ok"'+(ok?'':' disabled')+'>Crear cita'+(pk.svc()?', '+money(pk.svc().price):'')+'</button>'});
    }
    var on={
      'nb-q':function(d,el){ nb.q=el.value; U.paint($('nb-res'),results()); },
      'nb-name':function(d,el){ nb.name=el.value; drawFoot(); }, 'nb-phone':function(d,el){ nb.phone=el.value; }, 'nb-note':function(d,el){ nb.notes=el.value; },
      'nb-pick':function(d){ nb.c=S.customerById(d.id); nb.fresh=false; if(!o.serviceId){ var i=S.insights(d.id); if(i.usual) pk.on['pk-svc']({id:i.usual.serviceId}); } draw(); },
      'nb-new':function(){ var q=nb.q.trim(), num=/^[\d+\s]+$/.test(q); nb.fresh=true; nb.name=num?'':q; nb.phone=num?q:''; draw(); var f=$(num?'nb-name':'nb-phone'); if(f) f.focus(); },
      'nb-clear':function(){ nb.c=null; nb.fresh=false; nb.q=''; draw(); var f=$('nb-q'); if(f) f.focus(); },
      'nb-ok':function(){
        var res=S.createBooking(Object.assign(pk.value(),{customerId:nb.c?nb.c.id:null,name:nb.name,phone:nb.phone,notes:nb.notes,by:'staff',actor:me.id}));
        if(!res.ok){ fail(res); draw(); return; }
        s.close(); st.date=res.booking.date; st.view='agenda'; render();
        U.toast('Cita creada: '+U.first(res.customer.name)+', '+U.whenIn(res.booking)+'.',{action:'Ver',onAction:function(){openBooking(res.booking.id)}});
      }
    };
    function drawFoot(){ var b=s.el.querySelector('[data-a="nb-ok"]'); if(b) b.disabled=!(pk.ready()&&nb.name.trim()); }
    Object.keys(pk.on).forEach(function(k){ on[k]=function(d){ pk.on[k](d); draw(); }; });
    var s=openSheet({title:'Nueva cita',on:on}); draw(); pk.reveal(s.el);
    if(!nb.c && wide.matches) $('nb-q').focus();
  }
  function moveBooking(id){
    var b=S.bookingById(id); if(!b) return;
    var pk=U.Picker({serviceId:b.serviceId,barberId:b.barberId,excludeId:b.id,fixService:true,fixBarber:!isEnc(),date:b.date<S.today()?S.today():b.date,days:28,now:b});
    function draw(){ s.set({body:pk.html(),foot:'<p class="ft-s">'+(pk.ready()?esc(pk.text()):pk.same()?'Esa es la hora que ya tiene':'Elige la nueva hora')+'</p><button type="button" class="bt bt-main" data-a="mv-ok"'+(pk.ready()?'':' disabled')+'>Mover la cita</button>'}); }
    var on={'mv-ok':function(){
      var res=S.rescheduleBooking(id,pk.value(),actor().id); if(!res.ok){ fail(res); draw(); return; }
      s.close(); st.date=res.booking.date; render();
      U.toast('Movida: '+U.whenIn(res.booking)+' con '+res.booking.barberName+'. Se avisa al cliente (simulado).',{action:'Deshacer',onAction:function(){ var r=S.rescheduleBooking(id,res.prev,actor().id); if(r.ok){ st.date=r.booking.date; render(); U.toast('La cita vuelve a su hora.'); } else fail(r); }});
    }};
    Object.keys(pk.on).forEach(function(k){ on[k]=function(d){ pk.on[k](d); draw(); }; });
    var s=openSheet({title:'Mover la cita de '+U.first(custOf(b).name),sub:'Ahora: '+esc(U.whenIn(b))+' con '+esc(b.barberName),on:on}); draw(); pk.reveal(s.el);
  }

  /* ════════════ clientes ════════════ */
  function people(){
    var enc=isEnc(), me=actor().id, t0=S.today();
    var all=S.overview().filter(function(o){return enc || o.barbers[me]});     // cada barbero ve a quien ha atendido
    all.forEach(function(o){
      o.reward=S.stampsProgress(o.c.stamps).rewardAvailable;
      o.asleep=!o.upcoming && o.last && S.daysBetween(o.last.date,t0)>=ASLEEP;
    });
    return all.sort(function(a,b){return a.c.name.localeCompare(b.c.name,'es')});
  }
  var SEGS=[['todos','Todos',function(){return true}],['cita','Con cita',function(o){return !!o.upcoming}],['premio','Con descuento',function(o){return o.reward}],['frio','Más de un mes sin venir',function(o){return o.asleep}]];
  function clientsHtml(){
    var all=people(), sel=st.clientId&&S.customerById(st.clientId);
    if(!sel) st.clientId=null;
    return '<div class="vw cl2'+(sel?' has-sel':'')+'"><div class="cl-l">'+
      '<div class="vw-head"><div><h2>Clientes</h2></div></div>'+
      '<div class="srch">'+icon('search')+'<input class="tx" id="cl-q" type="search" data-i="q" value="'+esc(st.q)+'" placeholder="Buscar por nombre o teléfono" aria-label="Buscar cliente" autocomplete="off"></div>'+
      '<div class="chs" data-keep="segs">'+SEGS.map(function(s){return '<button type="button" class="chp" data-a="seg" data-id="'+s[0]+'" aria-pressed="'+(st.seg===s[0])+'">'+s[1]+' <i>'+all.filter(s[2]).length+'</i></button>'}).join('')+'</div>'+
      '<div class="cl-rows" id="cl-rows" data-keep="rows">'+clientRows(all)+'</div></div>'+
      '<div class="cl-d">'+(sel?fichaHtml(sel):'<div class="empty2 only-wide"><p>Elige un cliente para ver su ficha.</p></div>')+'</div></div>';
  }
  function clientRows(all){
    all=all||people();
    var q=U.clean(st.q.trim()), dig=q.replace(/\D/g,''), seg=SEGS.filter(function(s){return s[0]===st.seg})[0]||SEGS[0], MAX=80;
    var list=all.filter(seg[2]).filter(function(o){return !q || U.clean(o.c.name+' '+o.c.email).indexOf(q)>=0 || (dig.length>=3 && digits(o.c.phone).indexOf(dig)>=0)});
    if(st.seg==='frio') list.sort(function(a,b){return a.last.date<b.last.date?1:-1});
    if(st.seg==='cita') list.sort(function(a,b){return S.startMs(a.upcoming)-S.startMs(b.upcoming)});
    if(!list.length) return '<div class="empty2"><p>'+(q?'Nadie coincide con «'+esc(st.q.trim())+'».':'No hay clientes en esta lista.')+'</p></div>';
    return list.slice(0,MAX).map(function(o){
      var c=o.c, p=S.stampsProgress(c.stamps);
      return '<button type="button" class="rw" data-a="client" data-id="'+c.id+'" aria-current="'+(st.clientId===c.id)+'">'+U.avatar(c.name)+
        '<span class="rw-m"><b>'+esc(c.name)+'</b><span>'+(o.upcoming?'Viene '+esc(U.whenIn(o.upcoming)):o.last?'Último corte '+U.ago(o.last.date):'Todavía no ha venido')+'</span></span>'+
        (o.reward?'<span class="tg">'+icon('gift')+money(S.REWARD.discount)+'</span>':'<span class="mn" aria-label="'+plural(p.dots,'sello','sellos')+' de '+S.REWARD.stamps+'">'+dots(p.dots)+'</span>')+'</button>';
    }).join('')+(list.length>MAX?'<p class="dim cl-more">Y '+(list.length-MAX)+' más. Escribe un nombre para encontrarlos.</p>':'');
  }
  function dots(n){ var h=''; for(var i=0;i<S.REWARD.stamps;i++) h+='<i'+(i<n?' class="on"':'')+'></i>'; return h; }

  /* La ficha cuenta al cliente en una frase, no en casillas */
  function story(c){
    var s=S.customerStats(c.id), i=S.insights(c.id), t=[], u=i.usual;
    if(!s.visits) return 'Todavía no ha venido.';
    t.push(plural(s.visits,'visita','visitas')+(i.first&&s.visits>1?' desde '+S.longDate(i.first.date).split(' de ')[1]:'')+'.');
    if(i.cadence) t.push('Suele venir cada '+i.cadence+' días.');
    if(u&&u.n>1) t.push('Lo normal es '+U.svcName(u.serviceId)+' con '+S.barberById(u.barberId).name+'.');
    if(s.noshows) t.push('No se presentó '+plural(s.noshows,'vez','veces')+'.');
    if(isEnc()) t.push('Ha gastado '+money(s.spent)+'.');
    return t.join(' ');
  }
  function fichaHtml(c){
    var enc=isEnc(), s=S.customerStats(c.id), hist=S.customerBookings(c.id).filter(function(b){return !(s.upcoming&&b.id===s.upcoming.id)});
    return '<div class="fc"><button type="button" class="lk only-narrow fc-back" data-a="back">'+icon('left')+'Clientes</button>'+
      '<div class="fc-h">'+U.avatar(c.name,'avt-l')+'<div><h3>'+esc(c.name)+'</h3><p class="dim">'+esc(c.phone||'Sin teléfono')+(enc&&c.email?'<br>'+esc(c.email):'')+'</p></div></div>'+
      '<div class="ac"><button type="button" class="bt bt-main bt-s" data-a="new" data-client="'+c.id+'">'+icon('plus')+'Nueva cita</button>'+contactHtml(c)+'</div>'+
      '<p class="fc-s">'+esc(story(c))+'</p>'+
      (s.upcoming?'<button type="button" class="nx" data-a="open" data-id="'+s.upcoming.id+'"><span>Próxima cita</span><b>'+esc(S.whenText(s.upcoming.date,s.upcoming.time))+'</b><span>'+esc(s.upcoming.serviceName)+' con '+esc(s.upcoming.barberName)+'</span></button>':'')+
      '<h4>Cómo le gusta</h4>'+(c.prefs?'<blockquote class="lk-q"><p>'+esc(c.prefs)+'</p><cite>Lo ha escrito él desde su cuenta</cite></blockquote>':'')+
      '<textarea class="tx" id="fc-notes" rows="3" aria-label="Nota del equipo" placeholder="Nota del equipo: número de máquina, piel, conversación… El cliente no la ve.">'+esc(c.notes||'')+'</textarea>'+
      '<button type="button" class="bt bt-s" data-a="notes" data-id="'+c.id+'">Guardar nota</button>'+
      '<div class="fc-c">'+IMP.loyalty.card(c)+'</div>'+
      (enc?'<div class="ac"><button type="button" class="bt bt-s" data-a="stamp" data-id="'+c.id+'" data-d="1">Dar un sello</button><button type="button" class="bt bt-s" data-a="stamp" data-id="'+c.id+'" data-d="-1"'+(c.stamps?'':' disabled')+'>Quitar un sello</button></div>':'')+
      '<h4>Historial</h4>'+(hist.length?hist.map(function(b){
        return '<button type="button" class="rw" data-a="open" data-id="'+b.id+'"><span class="rw-m"><b>'+esc(b.serviceName)+'</b><span>'+esc(U.cap(S.longDate(b.date).replace(',','')))+' con '+esc(b.barberName)+'</span></span>'+(b.status==='completed'?'<span class="rw-p">'+money(b.price)+'</span>':pill(b))+'</button>';
      }).join(''):'<p class="dim">Sin visitas todavía.</p>')+
      '<details class="more"><summary>Movimientos de sellos</summary>'+IMP.loyalty.log(c)+'</details></div>';
  }
  function stampSheet(id,delta){
    var c=S.customerById(id), why=delta>0?['Ha traído a un amigo','Ha dejado una reseña','Es su cumpleaños','Se nos olvidó dárselo']:['Se le dio de más','Ajuste manual'];
    var s=openSheet({title:(delta>0?'Dar un sello a ':'Quitar un sello a ')+U.first(c.name),sub:'¿Por qué?',cls:'sh-ask',foot:why.map(function(w,i){return '<button type="button" class="bt" data-a="why" data-n="'+i+'">'+w+'</button>'}).join(''),
      on:{why:function(d){ s.close(); var r=S.adjustStamps(id,delta,why[+d.n],actor().id); if(r.ok) U.toast(delta>0?'Sello añadido. Ya tiene '+r.customer.stamps+'.':'Sello quitado.',{action:'Deshacer',onAction:function(){S.adjustStamps(id,-delta,'Corrección',actor().id)}}); else fail(r); }}});
  }

  /* ════════════ bloqueos ════════════ */
  function blk(){ return st.block||(st.block={who:'',from:st.date<S.today()?S.today():st.date,to:'',part:'todo',start:'16:00',end:'17:00',reason:'Descanso'}); }
  var PARTS=[['todo','Todo el día'],['manana','Mañana'],['tarde','Tarde'],['horas','Horas']], REASONS=['Descanso','Vacaciones','Festivo','Gestión personal'];
  function blockList(){
    var k=blk(), out=[], last=k.to&&k.to>k.from?k.to:k.from;
    for(var d=k.from,i=0;d<=last&&i<62;d=S.addDays(d,1),i++){
      var h=S.HOURS[S.dow(d)]||[]; if(!h.length) continue;
      var a=h[0][0], b=h[h.length-1][1];
      if(k.part==='manana') b=h.length>1?h[0][1]:14*60;
      if(k.part==='tarde') a=h.length>1?h[1][0]:14*60;
      out.push({barberId:k.who||null,date:d,start:k.part==='horas'?k.start:S.fmt(a),end:k.part==='horas'?k.end:S.fmt(b),reason:k.reason});
    }
    return out;
  }
  function blocksHtml(){
    var k=blk(), t0=S.today(), list=blockList(), hit=[];
    list.forEach(function(x){ hit=hit.concat(S.blockConflicts(x)); });
    var h='<div class="vw bl"><div class="vw-head"><div><h2>Bloqueos</h2><p class="vw-sub">Cierra un rato, un día o unas vacaciones. Nadie podrá reservar en ese hueco.</p></div></div>'+
      '<div class="bl-2"><form class="bx bl-f" data-f="block">'+
        '<h3 class="h4">¿Quién no está?</h3><div class="seg">'+[{id:'',name:'Todos'}].concat(S.BARBERS).map(function(b){return '<button type="button" data-a="b-who" data-id="'+b.id+'" aria-pressed="'+(k.who===b.id)+'">'+esc(b.name)+'</button>'}).join('')+'</div>'+
        '<div class="fg"><div><label class="fl" for="b-from">Desde el día</label><input class="tx" id="b-from" type="date" min="'+t0+'" value="'+k.from+'" data-c="b-from"></div>'+
        '<div><label class="fl" for="b-to">Hasta el día (opcional)</label><input class="tx" id="b-to" type="date" min="'+k.from+'" value="'+k.to+'" data-c="b-to"></div></div>'+
        '<h3 class="h4">¿Cuánto rato?</h3><div class="seg">'+PARTS.map(function(p){return '<button type="button" data-a="b-part" data-id="'+p[0]+'" aria-pressed="'+(k.part===p[0])+'">'+p[1]+'</button>'}).join('')+'</div>'+
        (k.part==='horas'?'<div class="fg"><div><label class="fl" for="b-start">De</label><input class="tx" id="b-start" type="time" step="900" value="'+k.start+'" data-c="b-start"></div><div><label class="fl" for="b-end">A</label><input class="tx" id="b-end" type="time" step="900" value="'+k.end+'" data-c="b-end"></div></div>':'')+
        '<h3 class="h4">Motivo</h3><div class="chs">'+REASONS.map(function(r){return '<button type="button" class="chp" data-a="b-why" data-id="'+r+'" aria-pressed="'+(k.reason===r)+'">'+r+'</button>'}).join('')+'</div>'+
        (hit.length&&k.seen?'<div class="nt"><p><b>Hay '+plural(hit.length,'cita','citas')+' en ese hueco.</b> El bloqueo no las cancela: muévelas o avisa a los clientes.</p>'+hit.slice(0,6).map(rowHtml).join('')+(hit.length>6?'<p class="dim">Y '+(hit.length-6)+' más.</p>':'')+'</div>':'')+
        '<button type="submit" class="bt bt-main">Bloquear'+(list.length>1?' '+list.length+' días':'')+'</button></form>';
    var by={}, order=[];
    S.blocks().forEach(function(b){ if(b.date<t0) return; var g=b.group||b.id; if(!by[g]){ by[g]=[]; order.push(g); } by[g].push(b); });
    h+='<div class="bl-l"><h3 class="h4">Próximos</h3>'+(order.length?order.map(function(g){
      var a=by[g][0], z=by[g][by[g].length-1], all=!!(S.closedReason(a.date,a.barberId));
      return '<div class="rw is-flat"><span class="rw-m"><b>'+esc(a.date===z.date?U.cap(S.longDate(a.date).replace(',','')):'Del '+S.longDate(a.date).split(', ')[1]+' al '+S.longDate(z.date).split(', ')[1])+'</b><span>'+esc(a.barberId?S.barberById(a.barberId).name:'Toda la barbería')+', '+(all?'todo el día':'de '+a.start+' a '+a.end)+'. '+esc(a.reason)+'.</span></span><button type="button" class="bt bt-s" data-a="unblock" data-id="'+g+'">Quitar</button></div>';
    }).join(''):'<p class="dim">No hay ningún bloqueo a la vista.</p>')+'</div></div></div>';
    return h;
  }

  /* ════════════ caja ════════════ */
  function cajaHtml(){
    var t0=S.today(), from=S.addDays(S.weekStart(t0),st.week*7), to=S.addDays(from,6), cur=st.week===0;
    var r=S.rangeStats(from,to), T=r.total, delta=null;
    if(cur){                                   // misma altura de la semana pasada
      var limit=Date.now()-7*864e5, base=0, p0=S.addDays(from,-7);
      S.bookings().forEach(function(b){ if(b.status==='completed' && b.date>=p0 && b.date<from && S.startMs(b)<=limit) base+=b.price; });
      if(base>=50) delta=Math.round(100*(T.done-base)/base);
    }
    var max=0; r.days.forEach(function(d){ var v=0; S.BARBERS.forEach(function(b){v+=d.barbers[b.id].done+d.barbers[b.id].soon}); d.v=v; max=Math.max(max,v); });
    var step=max>600?200:max>300?100:50, top=Math.max(step,Math.ceil(max/step)*step), ticks=[];
    for(var t=0;t<=top;t+=step) ticks.push(t);
    function pc(v){return (100*v/top).toFixed(2)+'%'}
    var h='<div class="vw cj"><div class="vw-head"><div><h2>Caja</h2><p class="vw-sub">Del '+esc(S.longDate(from).split(', ')[1])+' al '+esc(S.longDate(to).split(', ')[1])+'</p></div>'+
      '<div class="seg seg-s"><button type="button" data-a="week" data-d="0" aria-pressed="'+cur+'">Esta semana</button><button type="button" data-a="week" data-d="-1" aria-pressed="'+!cur+'">La pasada</button></div></div>'+
      '<div class="cj-top"><p class="cj-n">'+money(T.done)+'</p><p class="cj-t">'+(cur?'hechos hasta ahora':'hechos en la semana')+(delta==null?'':', <b class="'+(delta<0?'dn':'up')+'">'+(delta>0?'+':delta<0?'−':'')+Math.abs(delta)+' %</b> que la semana pasada a estas alturas')+'.'+(cur&&T.soon?' Quedan '+money(T.soon)+' en citas confirmadas.':'')+'</p></div>'+
      '<div class="cj-2"><figure class="bx ch"><figcaption><h3 class="h4">Ingresos por día</h3><div class="ch-k">'+S.BARBERS.map(function(b){return '<span><i class="k-'+b.id+'"></i>'+esc(b.name)+'</span>'}).join('')+(cur&&T.soon?'<span><i class="k-soon"></i>Por venir</span>':'')+'</div></figcaption>'+
      (st.table?tableHtml(r):'<div class="ch-p"><div class="ch-y">'+ticks.map(function(v){return '<span style="bottom:'+pc(v)+'">'+v+(v===top?' €':'')+'</span>'}).join('')+'</div><div class="ch-a"><div class="ch-g">'+ticks.map(function(v){return '<u style="bottom:'+pc(v)+'"></u>'}).join('')+'</div>'+
        r.days.map(function(d,ix){
          var nm=S.longDate(d.date), seg='', tip='<b>'+esc(U.cap(nm.replace(',','')))+'</b>', shut=S.closedReason(d.date,null);
          ['done','soon'].forEach(function(w){ S.BARBERS.forEach(function(b){ var v=d.barbers[b.id][w]; if(v) seg+='<i class="k-'+b.id+(w==='soon'?' is-soon':'')+'" style="height:'+pc(v)+'"></i>'; }); });
          S.BARBERS.forEach(function(b){ var x=d.barbers[b.id]; if(x.done||x.soon) tip+='<span><i class="k-'+b.id+'"></i><em>'+money(x.done+x.soon)+'</em>'+esc(b.name)+(x.soon?(x.done?', '+money(x.soon)+' por venir':', por venir'):'')+'</span>'; });
          if(!d.v) tip+='<span>'+(shut?esc(shut):'Sin citas')+'</span>';
          return '<button type="button" class="ch-c'+(ix>4?' is-r':ix<2?' is-l':'')+(d.date===t0?' is-today':'')+'" data-a="jump" data-day="'+d.date+'" aria-label="'+esc(nm)+', '+money(d.v)+'. Abrir la agenda de ese día"><span class="ch-b">'+seg+'</span><span class="ch-x">'+nm.slice(0,3)+'</span><span class="ch-t">'+tip+'</span></button>';
        }).join('')+'</div></div>')+
      '<button type="button" class="lk" data-a="table">'+(st.table?'Ver gráfico':'Ver en tabla')+'</button></figure>';

    h+='<div class="bx"><h3 class="h4">Por barbero</h3>'+S.BARBERS.map(function(b){
      var x=r.barbers[b.id], o=x.open?Math.round(100*x.booked/x.open):0;
      return '<div class="pb"><p><b>'+esc(b.name)+'</b><em>'+money(x.done)+'</em></p><div class="mt"><i class="k-'+b.id+'" style="width:'+Math.min(100,o)+'%"></i></div><p class="dim">'+plural(x.nDone,'corte hecho','cortes hechos')+', '+o+' % de la jornada ocupada'+(x.noshow?', '+plural(x.noshow,'cliente no vino','clientes no vinieron'):'')+'</p></div>';
    }).join('')+'</div>';
    var sv=S.SERVICES.map(function(s){return {n:U.cap(U.svcName(s.id)),v:r.services[s.id]||0}}).filter(function(s){return s.v}).sort(function(a,b){return b.v-a.v}), sm=sv.length?sv[0].v:1;
    h+='<div class="bx"><h3 class="h4">Lo que más se pide</h3>'+sv.map(function(s){return '<div class="sv"><span>'+esc(s.n)+'</span><div class="mt"><i style="width:'+(100*s.v/sm)+'%"></i></div><em>'+s.v+'</em></div>'}).join('')+'</div>';

    // dónde hay dinero por ganar
    var fit=0; if(cur) for(var d=t0;d<=to;d=S.addDays(d,1)) S.BARBERS.forEach(function(b){ S.freeSpans(d,b.id).forEach(function(f){ var a=d===t0?Math.max(f[0],S.nowMin()):f[0]; if(f[1]-a>=35) fit+=Math.floor((f[1]-a)/35); }); });
    var cold=people().filter(function(o){return o.asleep}).length, ideas=[];
    if(fit) ideas.push('<div class="rw is-flat"><span class="rw-m"><b>Caben unos '+fit+' cortes más esta semana</b><span>Serían unos '+money(fit*15)+' a precio de corte normal.</span></span><button type="button" class="bt bt-s" data-a="go" data-v="agenda">Ver agenda</button></div>');
    if(cold) ideas.push('<div class="rw is-flat"><span class="rw-m"><b>'+plural(cold,'cliente lleva','clientes llevan')+' más de un mes sin venir</b><span>Un mensaje suele bastar para que vuelvan.</span></span><button type="button" class="bt bt-s" data-a="cold">Ver quiénes</button></div>');
    if(ideas.length) h+='<div class="bx"><h3 class="h4">Dónde hay margen</h3>'+ideas.join('')+'</div>';
    return h+'</div></div>';
  }
  function tableHtml(r){
    return '<div class="tb"><table><thead><tr><th scope="col">Día</th>'+S.BARBERS.map(function(b){return '<th scope="col">'+esc(b.name)+'</th>'}).join('')+'<th scope="col">Por venir</th></tr></thead><tbody>'+r.days.map(function(d){
      var s=0; S.BARBERS.forEach(function(b){s+=d.barbers[b.id].soon});
      return '<tr><th scope="row">'+esc(U.cap(S.longDate(d.date).split(' de ')[0].replace(',','')))+'</th>'+S.BARBERS.map(function(b){return '<td>'+money(d.barbers[b.id].done)+'</td>'}).join('')+'<td>'+(s?money(s):'')+'</td></tr>';
    }).join('')+'</tbody></table></div>';
  }

  /* ════════════ avisos de WhatsApp ════════════ */
  function msgHtml(m){
    var c=S.customerById(m.customerId)||{name:'Cliente'}, sent=m.status==='sent';
    return '<details class="ms"><summary>'+U.avatar(c.name)+'<span class="rw-m"><b>'+esc(c.name)+'</b><span>'+esc(IMP.auto.LABELS[m.rule]||m.rule)+'</span></span><span class="ms-t">'+esc(S.fmtDateTime(sent?m.sentAt||m.dueAt:m.dueAt).replace(' · ',', '))+'</span></summary>'+
      '<div class="ms-b">'+esc(m.body)+'</div>'+(sent?'':'<button type="button" class="bt bt-s" data-a="send" data-id="'+esc(m.id)+'">Enviar ahora</button>')+'</details>';
  }
  function avisosHtml(){
    var db=S.load(), sched=db.messages.filter(function(m){return m.status!=='sent'}).sort(function(a,b){return a.dueAt<b.dueAt?-1:1}), sent=db.messages.filter(function(m){return m.status==='sent'}).sort(function(a,b){return (b.sentAt||'')<(a.sentAt||'')?-1:1});
    var h='<div class="vw avs"><div class="vw-head"><div><h2>Avisos de WhatsApp</h2><p class="vw-sub">Envío simulado: en la demo los mensajes se crean aquí, pero no salen a ningún móvil. Para enviarlos de verdad hace falta conectar WhatsApp Business y el permiso de cada cliente.</p></div></div>'+
      '<div class="seg"><button type="button" data-a="box" data-id="bandeja" aria-pressed="'+(st.box==='bandeja')+'">Mensajes</button><button type="button" data-a="box" data-id="reglas" aria-pressed="'+(st.box==='reglas')+'">Cuándo se envían</button></div>';
    if(st.box==='bandeja'){
      var MAX=12;
      h+='<div class="cj-2"><div><h3 class="h4">Van a salir ('+sched.length+')</h3>'+(sched.length?sched.slice(0,st.sentAll?999:MAX).map(msgHtml).join(''):'<p class="dim">No hay ninguno programado.</p>')+'</div>'+
        '<div><h3 class="h4">Enviados ('+sent.length+')</h3>'+(sent.length?sent.slice(0,st.sentAll?999:MAX).map(msgHtml).join(''):'<p class="dim">Todavía no se ha enviado ninguno.</p>')+'</div></div>'+
        (Math.max(sent.length,sched.length)>MAX?'<button type="button" class="bt" data-a="sentall">'+(st.sentAll?'Ver solo los primeros':'Ver todos')+'</button>':'');
      return h+'</div>';
    }
    h+='<div class="rl">'+IMP.auto.RULES.map(function(r){
      var cur=db.rules[r.id]||{on:false};
      return '<div class="bx'+(cur.on?'':' is-off')+'"><label class="sw"><span><b>'+esc(r.name)+'</b><small>'+esc(r.desc)+'</small></span><input type="checkbox" role="switch" data-c="rule" data-id="'+r.id+'"'+(cur.on?' checked':'')+'><i></i></label>'+
        (r.param?'<label class="pr"><input class="tx" type="number" min="1" max="240" value="'+(cur[r.param]||r.def)+'" data-c="param" data-id="'+r.id+'"> '+esc(r.paramLabel.toLowerCase())+'</label>':'')+
        IMP.auto.TEMPLATES.filter(function(t){return t.rule===r.id}).map(function(t){
          return '<details class="more"><summary>Cambiar el texto'+(r.id==='change'?': '+esc(t.name.toLowerCase()):'')+'</summary><textarea class="tx" id="tpl-'+t.key+'" rows="6">'+esc(db.templates[t.key]||'')+'</textarea><button type="button" class="bt bt-s" data-a="tpl" data-id="'+t.key+'">Guardar texto</button></details>';
        }).join('')+'</div>';
    }).join('')+'</div><p class="dim">En los textos puedes usar <code>{nombre}</code> <code>{servicio}</code> <code>{barbero}</code> <code>{fecha}</code> <code>{hora}</code> <code>{cuando}</code> <code>{precio}</code> <code>{sellos}</code> <code>{restantes}</code> <code>{dias}</code> <code>{negocio}</code>.</p>';
    return h+'</div>';
  }

  /* ════════════ armazón ════════════ */
  var NAV=[['agenda','Agenda','calendar'],['clientes','Clientes','users'],['bloqueos','Bloqueos','ban',1],['caja','Caja','bars',1],['avisos','Avisos','chat',1]];
  function render(){
    var el=root(); if(!el || !U.isOpen('panel')) return;
    var me=st.barberId&&S.barberById(st.barberId);
    if(!me){ shellFor=null; U.paint(el,loginHtml()); return; }
    var enc=isEnc(), nav=NAV.filter(function(n){return enc||!n[3]});
    if(!nav.some(function(n){return n[0]===st.view})) st.view='agenda';
    if(shellFor!==me.id){
      shellFor=me.id;
      el.innerHTML='<div class="pl-brand">IMPECCUR</div><div class="pl-tools"><button type="button" class="me" data-a="me">'+U.avatar(me.name)+'<span>'+esc(me.name)+'</span></button><button type="button" class="ib" data-a="close" aria-label="Cerrar el portal">'+icon('x')+'</button></div>'+
        '<nav class="pl-nav" aria-label="Secciones">'+nav.map(function(n){return '<button type="button" data-a="go" data-v="'+n[0]+'">'+icon(n[2])+'<span>'+n[1]+'</span></button>'}).join('')+'</nav><main class="pl-main" id="staff-main"></main>';
      wantNow=true;
    }
    el.querySelectorAll('.pl-nav button').forEach(function(b){ if(b.dataset.v===st.view) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
    U.paint(main(), st.view==='agenda'?agendaHtml():st.view==='clientes'?clientsHtml():st.view==='bloqueos'?blocksHtml():st.view==='caja'?cajaHtml():avisosHtml());
    if(wantNow){                                 // en el ordenador, baja hasta la hora actual solo si no se ve
      wantNow=false; main().scrollTop=0;
      var now=$('tl-now'), y=now&&wide.matches?now.getBoundingClientRect().top-main().getBoundingClientRect().top:0, H=main().clientHeight;
      if(y>H*.8) main().scrollTop=y-H*.45;
    }
    if(live) live();
  }
  var wantNow=false;
  function to(view){ st.view=view; wantNow=true; render(); }

  /* Novedades que llegan desde otra pestaña (por ejemplo, el cliente reservando en la web) */
  function remember(){ snap={}; S.bookings().forEach(function(b){snap[b.id]=(b.history||[]).length}); }
  function external(){
    if(!st.barberId) return;
    var enc=isEnc(), hot=null;
    S.bookings().forEach(function(b){
      var n=(b.history||[]).length, l=n&&b.history[n-1];
      if(n>(snap[b.id]||0) && l && l.by==='client' && (enc||b.barberId===st.barberId)) hot={b:b,type:l.type};
    });
    remember();
    if(!hot) return;
    var nm=custOf(hot.b).name, verb={created:'Nueva reserva',rescheduled:'Cambio de hora',cancelled:'Cita cancelada',reward:'Descuento aplicado'}[hot.type]||'Cambio';
    U.toast(verb+' desde la web: '+nm+', '+U.whenIn(hot.b)+' con '+hot.b.barberName+'.',{live:true,ms:12000,action:'Ver',onAction:function(){ st.date=hot.b.date; if(enc) st.scope='all'; to('agenda'); openBooking(hot.b.id); }});
  }

  /* ════════════ acciones ════════════ */
  var acts={
    close:function(){ U.leave(); },
    pick:function(d){ st.pickId=d.id; st.pin=''; st.pinErr=''; render(); },
    key:function(d){ key(d.k); },
    me:function(){
      var me=actor(), s=openSheet({title:me.name,sub:esc(me.role),cls:'sh-ask',foot:'<button type="button" class="bt" data-a="out">Cambiar de barbero</button>'+(isEnc()&&IMP.demo?'<button type="button" class="bt bt-danger" data-a="reset">Reiniciar los datos de ejemplo</button>':''),
        on:{out:function(){ s.close(true); try{sessionStorage.removeItem(SESSION_KEY)}catch(e){} st.barberId=null; resetState(); render(); },
            reset:function(){ U.ask({root:root(),title:'¿Reiniciar la demo?',text:'Se borran las citas, clientes y mensajes que hayas creado y vuelven los de ejemplo.',ok:'Reiniciar',danger:true,onOk:function(){ S.reset(); resetState(); remember(); render(); U.toast('Demo reiniciada.'); }}); }}});
    },
    go:function(d){ st.clientId=null; if(d.v==='agenda'&&st.view!=='agenda') st.date=S.today(); to(d.v); },
    cold:function(){ st.seg='frio'; st.clientId=null; st.q=''; to('clientes'); },

    today:function(){ st.date=S.today(); st.past=false; to('agenda'); },
    day:function(d){ st.date=d.day; st.past=false; render(); },
    jump:function(d){ st.date=d.day; st.mode='dia'; st.past=false; to('agenda'); },
    shift:function(d){ st.date=S.addDays(st.date,+d.d); st.past=false; render(); },
    cal:function(d,el){ try{ el.showPicker(); }catch(e){} },
    goto:function(d,el){ if(/^\d{4}-\d{2}-\d{2}$/.test(el.value)){ st.date=el.value; st.past=false; render(); } },
    scope:function(d){ st.scope=d.id; render(); },
    mode:function(d){ st.mode=d.id; render(); },
    past:function(){ st.past=!st.past; render(); },

    open:function(d){ openBooking(d.id); },
    'new':function(d){ newBooking({customerId:d.client,barberId:d.bar,date:d.day||(d.client?null:st.date>=S.today()?st.date:null),time:d.now?'now':null}); },
    gap:function(d,el,e){                                    // la hora sale del punto exacto donde se toca
      var a=+d.from, b=+d.to, m=a;
      if(e.detail){ var r=el.getBoundingClientRect(); m=a+(e.clientY-r.top)/r.height*(b-a); m=m-a<30?a:Math.floor(m/30)*30; }
      var free=S.slotsFor(st.date,d.bar,'corte').filter(function(s){return s.status==='free'&&S.toMin(s.time)<b&&S.toMin(s.time)>=a}).map(function(s){return S.toMin(s.time)});
      var t=free.filter(function(x){return x<=m}).pop(); if(t==null) t=free[0];
      newBooking({barberId:d.bar,date:st.date,time:t!=null?S.fmt(t):null});
    },
    done:function(d){
      var r=S.completeBooking(d.id,actor().id); if(!r.ok) return fail(r);
      U.closeSheet();
      U.toast(U.first(custOf(r.booking).name)+' listo, '+money(r.booking.price)+'. '+(r.booking.stampAwarded?'Suma un sello.':'Ha usado su descuento.'),{action:'Deshacer',onAction:function(){ var x=S.reopenBooking(d.id,actor().id); if(!x.ok) fail(x); }});
    },
    noshow:function(d){
      var r=S.noShowBooking(d.id,actor().id); if(!r.ok) return fail(r);
      U.closeSheet();
      U.toast(U.first(custOf(r.booking).name)+' no vino. No suma sello.',{action:'Deshacer',onAction:function(){ var x=S.reopenBooking(d.id,actor().id); if(!x.ok) fail(x); }});
    },
    cancel:function(d){
      var b=S.bookingById(d.id), nm=U.first(custOf(b).name);
      U.ask({root:root(),title:'¿Cancelar la cita de '+nm+'?',text:esc(U.cap(U.whenIn(b)))+' con '+esc(b.barberName)+'. Se le avisa por WhatsApp (simulado).',ok:'Cancelar la cita',danger:true,alt:'Mejor la muevo',onAlt:function(){moveBooking(d.id)},onBack:function(){openBooking(d.id)},
        onOk:function(){ var r=S.cancelBooking(d.id,actor().id,'por la barbería'); if(r.ok) U.toast('Cita cancelada. El hueco vuelve a estar libre.'); else fail(r); }});
    },
    reopen:function(d){ var r=S.reopenBooking(d.id,actor().id); if(r.ok) U.toast('Cita reabierta.'); else fail(r); },
    react:function(d){ var r=S.reactivateBooking(d.id,actor().id); if(r.ok) U.toast('Cita reactivada.'); else fail(r); },
    move:function(d){ moveBooking(d.id); },
    note:function(d,el){ S.setBookingNote(d.id,el.value.trim(),actor().id); U.toast('Nota guardada.'); },
    reward:function(d){ var r=S.applyReward(d.id,actor().id); if(r.ok) U.toast('Descuento aplicado. La cita queda en '+money(r.booking.price)+'.'); else fail(r); },
    unreward:function(d){ var r=S.removeReward(d.id,actor().id); if(r.ok) U.toast('Descuento quitado. Recupera sus sellos.'); else fail(r); },
    wa:function(d){ contact('wa',d.id); }, call:function(d){ contact('tel',d.id); },
    ficha:function(d){ U.closeSheet(true); st.clientId=d.id; st.q=''; st.seg='todos'; to('clientes'); },

    q:function(d,el){ st.q=el.value; U.paint($('cl-rows'),clientRows()); },
    seg:function(d){ st.seg=d.id; render(); $('cl-rows').scrollTop=0; },
    client:function(d){ st.clientId=d.id; if(!wide.matches) wantNow=true; render(); },
    back:function(){ st.clientId=null; wantNow=true; render(); },
    notes:function(d){ S.updateCustomer(d.id,{notes:$('fc-notes').value.trim()}); U.toast('Nota guardada.'); },
    stamp:function(d){ stampSheet(d.id,+d.d); },

    'b-who':function(d){ blk().who=d.id; blk().seen=true; render(); }, 'b-part':function(d){ blk().part=d.id; blk().seen=true; render(); }, 'b-why':function(d){ blk().reason=d.id; render(); },
    'b-from':function(d,el){ var k=blk(); k.seen=true; if(el.value){ k.from=el.value; if(k.to && k.to<k.from) k.to=''; } render(); }, 'b-to':function(d,el){ blk().to=el.value; render(); },
    'b-start':function(d,el){ blk().start=el.value||'16:00'; render(); }, 'b-end':function(d,el){ blk().end=el.value||'17:00'; render(); },
    block:function(){
      var k=blk(), n=blockList().reduce(function(a,x){return a+S.blockConflicts(x).length},0);
      if(n && !k.seen){ k.seen=true; render(); U.toast('Ojo: hay '+plural(n,'cita','citas')+' en ese hueco. Revísalas y vuelve a pulsar Bloquear.',{ms:7000}); return; }
      var r=S.addBlocks(blockList()); if(!r.ok) return fail(r);
      st.block=null; render();
      U.toast(r.blocks.length>1?r.blocks.length+' días bloqueados.':'Bloqueado.',{action:'Deshacer',onAction:function(){S.removeBlock(r.blocks[0].group)}});
    },
    unblock:function(d){ var r=S.removeBlock(d.id); if(r.ok) U.toast('Bloqueo quitado: ya se puede reservar.',{action:'Deshacer',onAction:function(){S.addBlocks(r.removed)}}); else fail(r); },

    week:function(d){ st.week=+d.d; render(); },
    table:function(){ st.table=!st.table; render(); },

    box:function(d){ st.box=d.id; render(); },
    sentall:function(){ st.sentAll=!st.sentAll; render(); },
    send:function(d){ var r=IMP.auto.sendNow(d.id); if(r.ok) U.toast('Mensaje enviado (simulado).'); else fail(r); },
    rule:function(d,el){ IMP.auto.setRule(d.id,el.checked,null); },
    param:function(d,el){ IMP.auto.setRule(d.id,(S.load().rules[d.id]||{}).on,el.value); U.toast('Guardado.'); },
    tpl:function(d){ IMP.auto.setTemplate(d.id,$('tpl-'+d.id).value); U.toast('Texto guardado.'); }
  };

  U.bind(root(),acts);
  U.register('panel',{el:root,render:render,external:external});
  if(wide.addEventListener) wide.addEventListener('change',function(){render()});

  IMP.staff={
    open:function(){
      var saved=null; try{ saved=sessionStorage.getItem(SESSION_KEY); }catch(e){}
      if(saved && S.barberById(saved)) st.barberId=saved;
      resetState(); shellFor=null; remember();
      U.go('panel');
    },
    close:function(){ U.leave(); }
  };
  try{ var s0=sessionStorage.getItem(SESSION_KEY); if(s0 && S.barberById(s0)) st.barberId=s0; }catch(e){}
  remember();
  window.openStaffPortal=function(){ IMP.staff.open(); return false; };
})();
