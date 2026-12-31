(function(){
  // Letrero vivo (hora de Madrid)
  (function(){
    var S=[[600,840],[960,1230]],D=[[660,1080]];
    var f=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false});
    var p={};f.formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
    var m=(+p.hour%24)*60+(+p.minute),sun=p.weekday==='Sun';
    var sl=sun?D:S,sg=document.getElementById('sign'),sm=document.getElementById('sm');
    var h=function(n){return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
    var cur=sl.filter(function(s){return m>=s[0]&&m<s[1]})[0];
    if(cur){sg.className='sign on';sg.querySelector('b').textContent='ABIERTO';sm.textContent='Hasta las '+h(cur[1]);}
    else{
      sg.className='sign off';sg.querySelector('b').textContent='CERRADO';
      var nx=sl.filter(function(s){return s[0]>m})[0];
      sm.textContent=nx?'Abre hoy a las '+h(nx[0]):'Abre mañana a las '+(p.weekday==='Sat'?h(660):h(600));
    }
  })();
  // Contador + reveal + fondo según scroll
  (function(){
    var c=document.getElementById('cnt'),done=false;
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting)return;e.target.classList.add('in');
      if(e.target.contains(c)&&!done){done=true;var t0=performance.now();
        (function a(t){var k=Math.min((t-t0)/1400,1);c.textContent=Math.round(460*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(a)})(t0)}
    })},{threshold:.2});
    document.querySelectorAll('.rv').forEach(function(e){io.observe(e)});
    var b=document.body;
    addEventListener('scroll',function(){
      var k=Math.min(scrollY/(document.body.scrollHeight-innerHeight||1),1);
      var v=Math.round(10+k*26);b.style.background='rgb('+v+','+Math.round(v-1)+','+Math.round(v-3)+')';
    },{passive:true});
  })();
})();