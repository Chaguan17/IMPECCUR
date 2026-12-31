window.IMP = window.IMP || {};
/* Piezas que comparten el panel de cliente y el del equipo:
   iconos, hojas (paneles que suben desde abajo), avisos con "Deshacer", selector de día y hora, y enlaces directos. */
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store, esc = S.esc;

  /* ---------- iconos (trazo, 24×24) ---------- */
  var ICONS = {
    calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/>',
    users:'<circle cx="9" cy="8.2" r="3.3"/><path d="M3 19.5c.6-3.6 3-5.3 6-5.3s5.4 1.7 6 5.3M15.8 5.2a3.2 3.2 0 0 1 0 6M17.6 14.6c1.9.7 3.1 2.3 3.4 4.9"/>',
    ban:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    bars:'<path d="M5 20v-8M12 20V4M19 20v-5"/>',
    chat:'<path d="M6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4.2A2.5 2.5 0 0 1 4 13.5v-7A2.5 2.5 0 0 1 6.5 4z"/>',
    plus:'<path d="M12 5v14M5 12h14"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
    left:'<path d="M14.5 5.5L8 12l6.5 6.5"/>', right:'<path d="M9.5 5.5L16 12l-6.5 6.5"/>', down:'<path d="M5.5 9.5L12 16l6.5-6.5"/>',
    check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    phone:'<path d="M7.2 3.8l2.3.2 1.3 4-2 1.7a12 12 0 0 0 5.5 5.5l1.7-2 4 1.3.2 2.3c0 1.6-1.2 2.9-2.8 2.9C10.5 19.7 4.3 13.5 4.3 6.6c0-1.6 1.3-2.8 2.9-2.8z"/>',
    pin:'<path d="M12 21s-6.8-6-6.8-11.2a6.8 6.8 0 0 1 13.6 0C18.8 15 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    logout:'<path d="M14 4.5H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h7M10.5 12H20M16.5 8.5L20 12l-3.5 3.5"/>',
    gift:'<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9S10.8 4 8.3 4a2.1 2.1 0 0 0-1.9 2.4C6.7 8.3 12 9 12 9zM12 9s1.2-5 3.7-5a2.1 2.1 0 0 1 1.9 2.4C17.3 8.3 12 9 12 9z"/>',
    scissors:'<circle cx="6.5" cy="6.5" r="2.7"/><circle cx="6.5" cy="17.5" r="2.7"/><path d="M8.8 8L20 17.5M8.8 16L20 6.5"/>',
    home:'<path d="M4 11l8-7 8 7v7.5A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5zM9.5 20v-6h5v6"/>',
    user:'<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20c.8-4.2 3.7-6.2 7.5-6.2s6.7 2 7.5 6.2"/>',
    repeat:'<path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19M16 3l3 3-3 3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5M8 21l-3-3 3-3"/>',
    back:'<path d="M9 5.5h10a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9L3 12zM11.5 9.5l5 5M16.5 9.5l-5 5"/>'
  };
  function icon(n){ return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[n]||'')+'</svg>'; }

  /* ---------- textos ---------- */
  function money(n){ return Number(n||0).toLocaleString('es-ES',{useGrouping:'always'})+'\u00a0€'; }
  function dur(m){ var h=Math.floor(m/60), r=m%60; return (h?h+'\u00a0h':'')+(h&&r?' ':'')+(r||!h?r+'\u00a0min':''); }
  function plural(n,one,many){ return n+' '+(n===1?one:many); }
  function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
  function first(name){ return String(name||'').trim().split(/\s+/)[0]; }
  function initials(name){ var p=String(name||'?').trim().split(/\s+/); return ((p[0]||'?').charAt(0)+(p.length>1?p[p.length-1].charAt(0):'')).toUpperCase(); }
  function ago(date){
    var n=S.daysBetween(date,S.today());
    if(n<=0) return 'hoy';
    if(n===1) return 'ayer';
    if(n<21) return 'hace '+n+' días';
    if(n<60) return 'hace '+Math.round(n/7)+' semanas';
    return 'hace '+Math.round(n/30)+' meses';
  }
  /* "hoy a las 16:00", dentro de una frase */
  function whenIn(b){
    var t0=S.today();
    if(b.date===t0) return 'hoy a las '+b.time;
    if(b.date===S.addDays(t0,1)) return 'mañana a las '+b.time;
    return 'el '+S.longDate(b.date).replace(',','')+' a las '+b.time;
  }
  /* Lo mismo a partir de una fecha ISO: "hoy a las 16:00", "mañana a las 11:30", "el 18 de enero a las 11:00" */
  function whenIso(iso){
    var p={}; new Intl.DateTimeFormat('en-GB',{timeZone:S.TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(iso)).forEach(function(x){p[x.type]=x.value});
    return whenIn({date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute});
  }
  function shortSvc(b){ return (S.serviceById(b.serviceId)||{}).short||b.serviceName; }
  function svcName(id){ return (S.serviceById(id)||{}).say||'corte'; }
  function avatar(name,cls){ return '<span class="avt'+(cls?' '+cls:'')+'" aria-hidden="true">'+esc(initials(name))+'</span>'; }
  function clean(s){ return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); }

  /* ---------- pintar y escuchar ---------- */
  function keyOf(n){
    if(n.id) return '#'+n.id;
    var d=n.dataset, k=Object.keys(d); return k.length?k.map(function(x){return x+'='+d[x]}).join('|'):null;
  }
  /* Desplegables abiertos: los apunta (sin lista) o los vuelve a abrir (con ella) */
  function openDetails(el, list){
    var seen={}, out={};
    el.querySelectorAll('details').forEach(function(d){
      var t=(d.querySelector('summary')||d).textContent, k=t+'#'+(seen[t]=(seen[t]||0)+1);
      if(list){ if(list[k]) d.open=true; } else if(d.open) out[k]=1;
    });
    return out;
  }
  /* Cambia el contenido sin perder el foco, lo que se está escribiendo ni el desplazamiento de las tiras marcadas con data-keep */
  function paint(el, html){
    var a=document.activeElement, key=a&&a!==el&&el.contains(a)?keyOf(a):null, sel=null, keep={};
    if(key && /^(INPUT|TEXTAREA)$/.test(a.tagName)){ try{ sel=[a.selectionStart,a.selectionEnd]; }catch(e){} }
    var typed=[];
    el.querySelectorAll('[data-keep]').forEach(function(n){ keep[n.dataset.keep]=[n.scrollLeft,n.scrollTop]; });
    el.querySelectorAll('textarea[id],input[id]').forEach(function(n){ if(n.type!=='checkbox' && n.value!==n.defaultValue) typed.push([n.id,n.value,n.defaultValue]); });
    var open=openDetails(el);
    el.innerHTML=html;
    openDetails(el,open);
    typed.forEach(function(t){ var n=document.getElementById(t[0]); if(n && el.contains(n) && n.defaultValue===t[2]) n.value=t[1]; });
    el.querySelectorAll('[data-keep]').forEach(function(n){ var k=keep[n.dataset.keep]; if(k){ n.scrollLeft=k[0]; n.scrollTop=k[1]; } });
    if(!key) return;
    var all=el.querySelectorAll('a,button,input,select,textarea,summary,[tabindex]');
    for(var i=0;i<all.length;i++) if(keyOf(all[i])===key){
      all[i].focus({preventScroll:true});
      if(sel && sel[0]!=null){ try{ all[i].setSelectionRange(sel[0],sel[1]); }catch(e){} }
      break;
    }
  }
  /* Un solo escuchador por zona: data-a (clic), data-i (escribir), data-c (cambiar) y data-f (enviar formulario) */
  function bind(el, on){
    function run(attr, e){
      var t=e.target&&e.target.closest?e.target.closest('[data-'+attr+']'):null;
      if(!t || !el.contains(t)) return;
      var fn=on[t.dataset[attr]];
      if(typeof fn==='function'){ if(attr==='f') e.preventDefault(); fn(t.dataset, t, e); }
    }
    el.addEventListener('click', function(e){ run('a',e); });
    el.addEventListener('input', function(e){ run('i',e); });
    el.addEventListener('change', function(e){ run('c',e); });
    el.addEventListener('submit', function(e){ run('f',e); });
  }

  /* ---------- hojas: suben desde abajo en el móvil, salen por la derecha en el ordenador ---------- */
  var sheetNow=null;
  function focusables(el){ return [].filter.call(el.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex="0"]'),function(n){return !n.disabled && n.offsetParent!==null}); }
  /* o: {root, title, sub, body, foot, on:{accion:fn}, cls, onClose} */
  function sheet(o){
    closeSheet(true); hush();          // un aviso pendiente no debe tapar los botones de la hoja
    var host=document.createElement('div'), back=document.activeElement;
    host.className='sh'+(o.cls?' '+o.cls:'');
    host.innerHTML='<div class="sh-bg" data-a="x"></div>'+
      '<div class="sh-box" role="dialog" aria-modal="true" aria-labelledby="sh-title" tabindex="-1">'+
        '<div class="sh-head"><div class="sh-ttl"><h3 id="sh-title"></h3><p class="sh-sub"></p></div><button type="button" class="ib" data-a="x" aria-label="Cerrar">'+icon('x')+'</button></div>'+
        '<div class="sh-body"></div><div class="sh-foot"></div>'+
      '</div>';
    var box=host.querySelector('.sh-box');
    var me={
      el:host,
      set:function(p){
        if(p.title!=null) host.querySelector('#sh-title').textContent=p.title;
        if(p.sub!=null){ var sb=host.querySelector('.sh-sub'); sb.innerHTML=p.sub; sb.hidden=!p.sub; }
        if(p.body!=null) paint(host.querySelector('.sh-body'),p.body);
        if(p.foot!=null){ var f=host.querySelector('.sh-foot'); paint(f,p.foot); f.hidden=!p.foot; }
        return me;
      },
      close:function(silent){
        if(sheetNow!==me) return;
        sheetNow=null; host.remove();
        if(!silent && back && document.contains(back) && back.focus) back.focus({preventScroll:true});
        if(o.onClose) o.onClose();
      }
    };
    bind(host, Object.assign({x:function(){me.close()}}, o.on||{}));
    o.root.appendChild(host);
    sheetNow=me; addCushion();
    me.set({title:o.title||'',sub:o.sub||'',body:o.body||'',foot:o.foot||''});
    var auto=o.focus&&host.querySelector(o.focus);
    (auto||box).focus({preventScroll:true});
    return me;
  }
  function closeSheet(silent){ if(sheetNow) sheetNow.close(silent); }

  /* Pregunta clara en vez del cuadro gris del navegador */
  function ask(o){
    var done=false, s=sheet({root:o.root,title:o.title,cls:'sh-ask',
      body:o.text?'<p class="sh-text">'+o.text+'</p>':'',
      foot:(o.alt?'<button type="button" class="bt bt-main" data-a="alt">'+esc(o.alt)+'</button>':'')+
        '<button type="button" class="bt '+(o.danger?'bt-danger':'bt-main')+'" data-a="ok">'+esc(o.ok)+'</button>'+
        '<button type="button" class="bt" data-a="x">'+esc(o.no||'Volver')+'</button>',
      on:{ok:function(){done=true;s.close();o.onOk()},alt:function(){done=true;s.close();o.onAlt()}},
      onClose:function(){ if(!done && o.onBack) o.onBack(); }
    });
    return s;
  }

  /* ---------- avisos breves, con "Deshacer" cuando se puede ---------- */
  var toastTimer=null;
  function hush(){ var box=document.querySelector('.tt'); clearTimeout(toastTimer); if(box) box.innerHTML=''; }
  function toast(text, o){
    o=o||{};
    var box=document.querySelector('.tt');
    if(!box){ box=document.createElement('div'); box.className='tt'; box.setAttribute('role','status'); box.setAttribute('aria-live','polite'); document.body.appendChild(box); }
    clearTimeout(toastTimer);
    box.classList.toggle('is-top',!!sheetNow);   // con una hoja abierta sale arriba, lejos de sus botones
    box.innerHTML='<div class="tt-in'+(o.err?' is-err':'')+(o.live?' is-live':'')+'"><span></span>'+(o.action?'<button type="button"></button>':'')+'</div>';
    box.querySelector('span').textContent=text;
    if(o.action){
      var b=box.querySelector('button'); b.textContent=o.action;
      b.onclick=function(){ box.innerHTML=''; o.onAction(); };
    }
    toastTimer=setTimeout(function(){ box.innerHTML=''; }, o.ms||(o.action?7000:4500));
  }

  /* ---------- selector de servicio, barbero, día y hora ---------- */
  /* o: {serviceId, barberId ('any' = me da igual), date, time, excludeId, fixService, fixBarber, any, walkIn, days} */
  function Picker(o){
    var p=Object.assign({days:21,barberId:'any'},o), who=p.time&&p.barberId!=='any'?p.barberId:null, asked=p.time==='now';
    if(!p.any && p.barberId==='any') p.barberId=S.BARBERS[0].id;

    function free(date){ return p.serviceId?S.slotsFor(date,p.barberId,p.serviceId,p.excludeId).filter(function(s){return s.status==='free'}):[]; }
    function settle(){            // si la hora elegida ya no encaja con lo demás, se suelta
      if(!p.time || p.time==='now') return;
      var s=free(p.date).filter(function(x){return x.time===p.time})[0];
      if(s) who=s.barberId; else { p.time=null; who=null; }
    }
    function firstOpen(from){ for(var d=0;d<p.days;d++){ var x=S.addDays(from,d); if(free(x).length) return x; } return null; }
    if(!p.date && p.serviceId) p.date=firstOpen(S.today())||S.today();

    p.svc=function(){ return S.serviceById(p.serviceId); };
    p.barber=function(){ return S.barberById(who||(p.barberId==='any'?null:p.barberId)); };
    p.ready=function(){ return !!(p.serviceId && p.date && p.time && p.barber()) && !p.same(); };
    p.same=function(){ var n=p.now; return !!(n && p.date===n.date && p.time===n.time && p.barber() && p.barber().id===n.barberId); };   // al cambiar: es la hora que ya tenía
    p.value=function(){ return {serviceId:p.serviceId,barberId:p.barber().id,date:p.date,time:p.time==='now'?S.fmt(S.nowMin()):p.time,walkIn:p.time==='now'}; };
    p.text=function(){ return p.time==='now'?'Ahora mismo con '+p.barber().name:S.whenText(p.date,p.time)+' con '+p.barber().name; };

    p.on={
      'pk-svc':function(d){ p.serviceId=d.id; if(!p.date) p.date=firstOpen(S.today())||S.today(); settle(); },
      'pk-bar':function(d){ p.barberId=d.id; who=null; settle(); },
      'pk-day':function(d){ p.date=d.day; p.time=null; who=null; },
      'pk-time':function(d){ p.time=d.time; who=d.bar; }
    };

    p.html=function(){
      var h='', t0=S.today();
      if(!p.fixService){
        h+='<div class="pk"><h4>Servicio</h4>'+(p.tight?'<div class="chs">'+S.SERVICES.map(function(s){
          return '<button type="button" class="chp" data-a="pk-svc" data-id="'+s.id+'" aria-pressed="'+(p.serviceId===s.id)+'">'+esc(s.short)+' <i>'+money(s.price)+'</i></button>';
        }).join('')+'</div></div>':'<div class="pk-svcs">'+S.SERVICES.map(function(s){
          return '<button type="button" class="pk-svc" data-a="pk-svc" data-id="'+s.id+'" aria-pressed="'+(p.serviceId===s.id)+'"><b>'+esc(s.name)+'</b><span>'+dur(s.dur)+'</span><em>'+money(s.price)+'</em></button>';
        }).join('')+'</div></div>');
      }
      if(!p.fixBarber){
        h+='<div class="pk"><h4>Barbero</h4><div class="seg">'+(p.any?[{id:'any',name:p.anyLabel||'Me da igual'}]:[]).concat(S.BARBERS).map(function(b){
          return '<button type="button" data-a="pk-bar" data-id="'+b.id+'" aria-pressed="'+(p.barberId===b.id)+'">'+esc(b.name)+'</button>';
        }).join('')+'</div></div>';
      }
      if(!p.serviceId) return h+'<p class="pk-hint">Elige un servicio y verás los huecos.</p>';

      h+='<div class="pk"><h4>Día</h4><div class="pk-days" data-keep="days">';
      for(var d=0;d<p.days;d++){
        var date=S.addDays(t0,d), n=free(date).length, shut=!n&&S.closedReason(date,p.barberId==='any'?null:p.barberId), dt=S.longDate(date);
        h+='<button type="button" class="pk-day" data-a="pk-day" data-day="'+date+'" aria-pressed="'+(p.date===date)+'"'+(n?'':' disabled')+
          ' aria-label="'+esc(dt)+(n?', '+plural(n,'hueco','huecos'):shut?', cerrado':', completo')+'">'+
          '<span>'+(d===0?'Hoy':dt.slice(0,3))+'</span><b>'+(+date.slice(8))+'</b><i>'+(n?dt.split(' de ')[1].slice(0,3):shut?'Cerrado':'Lleno')+'</i></button>';
      }
      h+='</div></div>';

      var list=free(p.date), now='', why='';
      if(p.walkIn && p.date===t0){   // en el local: pasa ahora mismo, sin esperar a la siguiente hora en punto
        var bar=p.barberId==='any'?null:p.barberId, nm=S.fmt(S.nowMin());
        var ids=bar?[bar]:S.BARBERS.map(function(b){return b.id}), svc=p.svc();
        var ok=ids.filter(function(x){return S.workSpans(t0,x).some(function(w){return S.nowMin()>=w[0]&&S.nowMin()<w[1]}) && !S.clash(t0,x,nm,svc.dur)})[0];
        now=ok?'<button type="button" class="pk-time is-now" data-a="pk-time" data-time="now" data-bar="'+ok+'" aria-pressed="'+(p.time==='now')+'">Ahora</button>':'';
        if(!ok && p.time==='now'){ p.time=null; who=null; }
        if(!ok && bar && asked) why=S.clash(t0,bar,nm,svc.dur);
        if(why) why='<p class="pk-hint">Ahora mismo no cabe: '+esc(why)+'.</p>';
      }
      h+='<div class="pk"><h4>Hora</h4>'+why;
      if(!list.length && !now){
        var nx=firstOpen(S.addDays(p.date,1));
        h+='<p class="pk-hint">'+(S.closedReason(p.date,p.barberId==='any'?null:p.barberId)?'Ese día está cerrado.':'Ese día está completo.')+(nx?' <button type="button" class="lk" data-a="pk-day" data-day="'+nx+'">Ver el '+esc(S.longDate(nx).replace(',',''))+'</button>':'')+'</p>';
      } else {
        [['Mañana',0,14*60],['Tarde',14*60,24*60]].forEach(function(g,ix){
          var it=list.filter(function(s){var m=S.toMin(s.time);return m>=g[1]&&m<g[2]});
          var isNow=now && (S.nowMin()<14*60?ix===0:ix===1);
          if(!it.length && !isNow) return;
          h+='<p class="pk-part">'+g[0]+'</p><div class="pk-times">'+(isNow?now:'')+it.map(function(s){
            return '<button type="button" class="pk-time" data-a="pk-time" data-time="'+s.time+'" data-bar="'+s.barberId+'" aria-pressed="'+(p.time===s.time)+'">'+s.time+'</button>';
          }).join('')+'</div>';
        });
      }
      return h+'</div>';
    };
    /* Deja a la vista el día elegido */
    p.reveal=function(el){
      var s=el.querySelector('.pk-days'), a=s&&s.querySelector('[aria-pressed="true"]');
      if(a) s.scrollLeft=a.offsetLeft-s.offsetLeft-(s.clientWidth-a.offsetWidth)/2;
    };
    settle();
    return p;
  }

  /* ---------- enlaces directos (/#cuenta y /#panel) y botón Atrás ----------
     Al abrir un panel se añade una entrada al historial, y otra (el "cojín") la primera vez que se abre una hoja.
     Así, Atrás cierra primero la hoja y después el panel, sin salir de la web. */
  var panels={}, current=null, scrollY0=0;
  var pushed=false, cushion=false, leaving=false, strip=false;
  function hash(){ try{ return location.hash.slice(1); }catch(e){ return ''; } }
  function clearHash(){ history.replaceState(null,'',location.pathname+location.search); }
  function setHash(name){ if(hash()!==name){ try{ pushed=true; location.hash=name; }catch(e){ pushed=false; } } }
  function addCushion(){
    if(cushion || !current || window.IMP_PREVIEW) return;
    try{ history.pushState({imp:'hoja'},''); cushion=true; }catch(e){}
  }
  function register(name, p){ panels[name]=p; }
  function show(name){
    if(current===name){ panels[name].render(); return; }
    if(current) hide();
    scrollY0=window.scrollY||0;
    current=name; panels[name].back=document.activeElement;
    panels[name].el().classList.add('on');
    document.documentElement.classList.add('pl-open');
    panels[name].render();
    panels[name].el().focus({preventScroll:true});
  }
  function hide(){
    if(!current) return;
    var p=panels[current]; current=null;
    closeSheet(true); hush();
    p.el().classList.remove('on');
    document.documentElement.classList.remove('pl-open');
    window.scrollTo({top:scrollY0,behavior:'instant'});
    if(p.back && document.contains(p.back) && p.back.focus) p.back.focus({preventScroll:true});
  }
  function go(name){
    show(name);
    if(!window.IMP_PREVIEW && !leaving) setHash(name);     // si el historial aún está volviendo, se apunta al llegar (popstate)
  }
  function leave(){
    var back=(pushed?1:0)+(cushion?1:0);
    strip=!pushed; pushed=cushion=false;
    hide();
    if(window.IMP_PREVIEW || leaving) return;
    if(back){ leaving=true; history.go(-back); } else if(hash()) clearHash();
  }
  window.addEventListener('popstate', function(){
    if(leaving){
      leaving=false;
      if(current) setHash(current); else if(strip && panels[hash()]) clearHash();
      return;
    }
    if(!cushion) return;                                    // de lo demás se ocupa hashchange
    cushion=false;
    if(sheetNow) closeSheet(); else leave();
  });
  window.addEventListener('hashchange', function(){
    if(leaving) return;                                     // aviso atrasado de un panel que ya se está cerrando: lo resuelve popstate
    var h=hash();
    if(panels[h]) show(h); else { pushed=cushion=false; hide(); }
  });
  function start(){ if(panels[hash()]) show(hash()); }

  document.addEventListener('keydown', function(e){
    if(!current) return;
    if(e.key==='Escape'){ e.preventDefault(); if(sheetNow) closeSheet(); else leave(); return; }
    if(e.key==='Tab'){          // el foco no se escapa detrás del panel o de la hoja
      var zone=sheetNow?sheetNow.el.querySelector('.sh-box'):panels[current].el(), f=focusables(zone);
      if(!f.length) return;
      var a=document.activeElement, i=f.indexOf(a);
      if(e.shiftKey && i<=0){ e.preventDefault(); f[f.length-1].focus(); }
      else if(!e.shiftKey && (i===f.length-1 || !zone.contains(a))){ e.preventDefault(); f[0].focus(); }
    }
  });

  /* Repintar el panel abierto cuando cambian los datos (aquí o en otra pestaña) */
  function refresh(){ if(current) panels[current].render(true); }
  S.on(refresh);
  setInterval(function(){ if(current && !sheetNow && !document.hidden) refresh(); }, 30000);   // el reloj de "quedan 12 min"
  window.addEventListener('storage', function(e){
    if(e.key!==S.KEY) return;
    if(current && panels[current].external) panels[current].external();
    refresh();
  });

  IMP.ui = {
    icon:icon, money:money, dur:dur, plural:plural, cap:cap, first:first, initials:initials, ago:ago, whenIn:whenIn, whenIso:whenIso, shortSvc:shortSvc, svcName:svcName, avatar:avatar, clean:clean,
    paint:paint, bind:bind, sheet:sheet, closeSheet:closeSheet, hasSheet:function(){return !!sheetNow}, ask:ask, toast:toast, Picker:Picker,
    register:register, go:go, leave:leave, start:start, isOpen:function(n){return current===n}
  };
})();
