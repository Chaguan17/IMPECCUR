window.IMP = window.IMP || {};
(function(){
  'use strict';
  var IMP = window.IMP, S = IMP.store;
  var SESSION_KEY = 'impeccur_client_email';

  function $(id){return document.getElementById(id)}
  function setErr(msg){
    var el=$('book-error');
    if(!el) return;
    el.textContent=msg||'';
    el.style.display=msg?'block':'none';
  }
  function clearErr(){setErr('')}

  IMP.book = {
    svc:null, bar:null, date:null, time:null, n:1,

    open: function(e, barberId, serviceId, date, time){
      if(e && e.preventDefault) e.preventDefault();
      var m=$('book-modal');
      if(!m){console.error('IMP: book-modal no encontrado'); return}
      m.style.display='grid';
      clearErr();
      var el=$('book-date');
      var t0=S.today();
      var chosenDate=(date && date>=t0)?date:'';
      if(el){
        el.min=t0;
        if(chosenDate) el.value=chosenDate;
        else if(!el.value || el.value<t0) el.value=t0;
        this.date=el.value;
      } else {
        this.date=chosenDate||t0;
      }
      this.time=null;
      this.renderServices();
      if(serviceId) this.pickService(serviceId);
      if(barberId) this.pickBarber(barberId);
      if(chosenDate && time && barberId) this.time=time;
      this.n=1;
      this.show(1);
    },

    close: function(){
      var m=$('book-modal'); if(m){m.style.display='none'}
    },

    show: function(n){
      for(var i=1;i<=5;i++){
        var el=$('step-'+i);
        if(el) el.classList.toggle('active', i===n);
      }
      this.n=n;
      var nx=$('book-next'), bk=$('book-back');
      if(nx) nx.style.display = n<5 ? 'inline-block' : 'none';
      if(bk) bk.style.display = n>1 && n<5 ? 'inline-block' : 'none';
      if(n!==4) clearErr();
      if(n===3){ this.renderSlots(); }
      if(n===4){ this.renderPay(); }
    },

    prevStep: function(){ if(this.n>1){ this.show(this.n-1); } },

    nextStep: function(){
      if(this.n>=5) return;
      var err=this.stepError();
      if(err){ setErr(err); return; }
      clearErr();
      this.show(this.n+1);
    },

    stepError: function(){
      if(this.n===1) return this.svc ? '' : 'Elige un servicio.';
      if(this.n===2) return this.bar ? '' : 'Elige un barbero.';
      if(this.n===3){
        if(!this.date || !this.time) return 'Elige día y hora.';
        return '';
      }
      if(this.n===4){
        var nm=$('book-name'), em=$('book-email');
        if(!nm || !nm.value.trim()) return 'Escribe tu nombre completo.';
        if(!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) return 'Escribe un correo electrónico válido.';
        return '';
      }
      return '';
    },

    keepTimeIfFree: function(time){
      if(!time || !this.bar || !this.svc || !this.date) return null;
      var slots=S.slotsFor(this.date, this.bar.id, this.svc.id);
      for(var i=0;i<slots.length;i++){
        if(slots[i].time===time && slots[i].status==='free') return time;
      }
      return null;
    },

    pickService: function(id){
      var keep=this.time;
      this.svc=null;
      for(var i=0;i<S.SERVICES.length;i++){ if(S.SERVICES[i].id===id){ this.svc=S.SERVICES[i]; break; } }
      this.time=this.keepTimeIfFree(keep);
      document.querySelectorAll('#book-services .book-card').forEach(function(c){ c.classList.toggle('is-active', c.dataset.svc===id); });
    },

    pickBarber: function(id){
      var keep=this.time;
      this.bar=null;
      for(var i=0;i<S.BARBERS.length;i++){ if(S.BARBERS[i].id===id){ this.bar=S.BARBERS[i]; break; } }
      this.time=this.keepTimeIfFree(keep);
      document.querySelectorAll('#book-barbers .book-card').forEach(function(c){ c.classList.toggle('is-active', c.dataset.barber===id); });
    },

    pickTime: function(time){
      this.time=time;
      document.querySelectorAll('#book-slots .slot').forEach(function(s){
        s.classList.toggle('is-active', s.dataset.time===time);
      });
    },

    renderServices: function(){
      var box=$('book-services'); if(!box) return;
      box.innerHTML='';
      S.SERVICES.forEach(function(s){
        var c=document.createElement('div');
        c.className='book-card';
        c.dataset.svc=s.id;
        c.onclick=function(){ IMP.book.pickService(s.id); };
        c.innerHTML='<div class="bk">'+S.esc(s.name)+'</div><div class="role">'+s.dur+' min</div><div class="price">'+s.price+' €</div>';
        box.appendChild(c);
      });
    },

    renderSlots: function(){
      var box=$('book-slots'); if(!box) return;
      if(!this.bar || !this.svc || !this.date){
        box.innerHTML='<p class="book-note" style="grid-column:1/-1">Elige servicio, barbero y fecha primero.</p>';
        return;
      }
      var slots=S.slotsFor(this.date, this.bar.id, this.svc.id);
      box.innerHTML='';
      if(!slots.length){
        box.innerHTML='<p class="book-note" style="grid-column:1/-1">No hay huecos para este día. Prueba otra fecha.</p>';
        return;
      }
      var self=this;
      slots.forEach(function(s){
        var el=document.createElement('div');
        el.className='slot'+(s.taken?' taken':(s.disabled?' disabled':''))+(self.time===s.time?' is-active':'');
        el.dataset.time=s.time;
        el.textContent=s.time;
        if(s.status==='free'){
          el.onclick=function(){ IMP.book.pickTime(s.time); };
        }
        box.appendChild(el);
      });
    },

    onDateChange: function(){
      this.date=$('book-date').value;
      this.time=null;
      clearErr();
      this.renderSlots();
    },

    renderPay: function(){
      var box=$('book-pay-box'); if(!box) return;
      var s=this.svc, b=this.bar;
      var summary='<div class="book-sum">'+
        '<div><strong>'+S.esc(s.name)+'</strong><br><span>'+S.niceDate(this.date)+' · '+this.time+' · '+s.dur+' min</span></div>'+
        '<div class="book-sum-price">'+s.price+' €</div></div>';
      box.innerHTML=summary+
        '<div class="stripe-note" style="margin:0">Pago con tarjeta <strong>simulado</strong> (demo): no se cobra nada real y no se piden datos bancarios. La reserva queda confirmada al pulsar el botón.</div>';
      var c=null;
      try{ c=S.findCustomerByEmail(localStorage.getItem(SESSION_KEY)||''); }catch(e){}
      if(!c && this.bar){ /* sin sesión: campos vacíos */ }
      var nm=$('book-name'), em=$('book-email'), ph=$('book-phone');
      if(c){
        if(nm && !nm.value) nm.value=c.name;
        if(em && !em.value) em.value=c.email;
        if(ph && !ph.value) ph.value=c.phone;
      }
    },

    pay: function(){
      var self=this;
      if(this.stepError()){ setErr(this.stepError()); return; }
      var btn=$('book-pay-btn');
      if(!btn || btn.disabled) return;
      var old=btn.textContent;
      btn.textContent='Procesando…';
      btn.disabled=true;
      clearErr();
      setTimeout(function(){
        var res=S.createBooking({
          serviceId:self.svc.id, barberId:self.bar.id, date:self.date, time:self.time,
          name:$('book-name').value, email:$('book-email').value, phone:$('book-phone').value,
          by:'client'
        });
        btn.textContent=old;
        btn.disabled=false;
        if(!res.ok){
          setErr(res.error||'No se pudo completar la reserva.');
          if(/hueco/i.test(res.error||'')){ self.time=null; }
          return;
        }
        try{ localStorage.setItem(SESSION_KEY, res.customer.email); }catch(e){}
        var bk=res.booking;
        $('book-ref').textContent='Ref: '+bk.id;
        $('book-summary').innerHTML='<strong>'+S.esc(bk.serviceName)+'</strong> · '+bk.time+'–'+bk.end+' · '+S.niceDate(bk.date)+'<br>con <strong>'+S.esc(bk.barberName)+'</strong> ('+S.esc(bk.barberRole)+') · '+bk.price+' €';
        var actions=$('book-success-actions');
        if(actions){
          actions.innerHTML=
            '<a class="btn-sm primary" href="'+S.icsHref(bk)+'" download="impeccur-'+bk.id+'.ics">Añadir al calendario</a>'+
            '<button type="button" class="btn-sm" onclick="IMP.book.close();IMP.client.open(\'proximas\')">Ver mis citas</button>'+
            '<button type="button" class="btn-sm" onclick="IMP.book.close()">Cerrar</button>';
        }
        self.show(5);
      }, 600);
    }
  };
})();
