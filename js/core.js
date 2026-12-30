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
  // Degradado interactivo
  (function(){
    var N=[
      ['Buzzcut',[[0,.5],[1,.3]]],
      ['Low fade',[[0,1],[.6,.95],[.85,.5],[1,.05]]],
      ['Mid fade',[[0,1],[.4,.9],[.7,.35],[1,.03]]],
      ['Taper fade',[[0,1],[.75,.92],[1,.45]]],
      ['Mullet',[[0,1],[.8,1],[1,.9]]]];
    var g=document.getElementById('g'),rg=document.getElementById('rg'),st=document.getElementById('st'),mul=document.getElementById('mul');
    N.forEach(function(n,i){var s=document.createElement('span');s.textContent=n[0].split(' ')[0];s.id='s'+i;st.appendChild(s)});
    function draw(){
      var i=+rg.value,n=N[i];
      g.innerHTML=n[1].map(function(s){return '<stop offset="'+s[0]+'" stop-color="#c9a24b" stop-opacity="'+s[1]+'"/>'}).join('');
      mul.setAttribute('opacity',i===4?1:0);
      document.getElementById('pn').textContent=n[0];
      document.getElementById('pm').textContent='35 min · 15 €';
      N.forEach(function(_,k){document.getElementById('s'+k).className=k===i?'a':''});
    }
    rg.addEventListener('input',draw);draw();
  })();
  // Alineación (escena 3D del equipo)
  (function(){
    var st=document.getElementById('stage');if(!st)return;
    var SK=['#f1c9a5','#d9a273','#a8704a','#6b4429'],HC=['#1b1410','#3a2416','#7a5230','#c9a24b','#2a2a2a'],
    JC=[['#5aa9e6','#fff'],['#c0392b','#fff'],['#f2ede4','#0a0a0a'],['#1f8a4c','#fff'],['#111','#e8cf8a']],HS=['fade','short','long'],
    TEAM=[['Yoharison','Encargado',10],['Albert','Barbero',7]];
    var R=function(a){return a[Math.floor(Math.random()*a.length)]};
    var HB={fade:'M73 78 Q70 28 100 28 Q130 28 127 78 Q118 62 100 62 Q82 62 73 78Z',short:'M73 86 Q70 28 100 28 Q130 28 127 86 Q118 80 100 80 Q82 80 73 86Z',long:'M70 112 Q64 26 100 26 Q136 26 130 112 L120 100 Q100 90 80 100Z'};
    var HF={fade:'M73 54 Q72 28 100 28 Q128 28 127 54 Q118 44 100 44 Q82 44 73 54Z',short:'M72 58 Q70 26 100 26 Q130 26 128 58 Q118 42 100 42 Q82 42 72 58Z',long:'M72 58 Q70 26 100 26 Q130 26 128 58 Q118 42 100 42 Q82 42 72 58Z M72 58 L66 112 L82 96Z M128 58 L134 112 L118 96Z'};
    function base(p){var c=p.jc,s=p.sk;return `<rect x='26' y='180' width='14' height='80' rx='7' fill='${s}'/><rect x='160' y='180' width='14' height='80' rx='7' fill='${s}'/><path d='M34 260 L40 150 Q46 120 100 112 Q154 120 160 150 L166 260Z' fill='${c[0]}'/><rect x='88' y='94' width='24' height='26' fill='${s}'/><circle cx='73' cy='68' r='5' fill='${s}'/><circle cx='127' cy='68' r='5' fill='${s}'/><ellipse cx='100' cy='66' rx='27' ry='33' fill='${s}'/>`}
    function back(p){return `<svg class='bk' viewBox='0 0 200 260'>${base(p)}<path d='${HB[p.hs]}' fill='${p.hc}'/><text x='100' y='146' text-anchor='middle' font-family='Inter,sans-serif' font-size='13' font-weight='700' letter-spacing='2' fill='${p.jc[1]}'>${p.t[0].toUpperCase()}</text><text x='100' y='208' text-anchor='middle' font-family='Inter,sans-serif' font-size='64' font-weight='700' fill='${p.jc[1]}'>${p.t[2]}</text></svg>`}
    function front(p){return `<svg class='fr' viewBox='0 0 200 260'>${base(p)}<path d='M88 118 L100 136 L112 118Z' fill='${p.sk}'/><path d='${HF[p.hs]}' fill='${p.hc}'/>${p.bd?`<path d='M76 72 Q78 102 100 104 Q122 102 124 72 Q116 92 100 92 Q84 92 76 72Z' fill='${p.hc}'/>`:''}<circle cx='90' cy='64' r='2.6' fill='#1a1410'/><circle cx='110' cy='64' r='2.6' fill='#1a1410'/><path d='M84 57 L96 56 M104 56 L116 57' stroke='${p.hc}' stroke-width='2.4' stroke-linecap='round'/><path d='M92 82 Q100 87 108 82' stroke='#7a3b30' stroke-width='2' fill='none' stroke-linecap='round'/><text x='100' y='206' text-anchor='middle' font-family='Inter,sans-serif' font-size='40' font-weight='700' fill='${p.jc[1]}' opacity='.9'>${p.t[2]}</text></svg>`}
    var tok=0,reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
    function present(){
      var my=++tok,p={sk:R(SK),hc:R(HC),jc:R(JC),hs:R(HS),bd:Math.random()<.5,t:R(TEAM)};
      st.innerHTML=`<div class='hint'>TOCA PARA EL SIGUIENTE</div><div class='floor'></div><div class='walk'><div class='fig'>${back(p)}${front(p)}</div></div><div class='info'><h3>${p.t[0]}</h3><div class='d'>${p.t[1]} · Nº ${p.t[2]} · 5,0 ★</div><button type='button' class='btn fill' onclick='IMP.book.open(null,\''+p.t[0].toLowerCase()+'\')'>Reservar con ${p.t[0]}</button></div>`;
      var w=st.querySelector('.walk'),f=st.querySelector('.fig'),i=st.querySelector('.info');
      if(reduce){f.classList.add('turn');i.classList.add('show');return}
      w.classList.add('in');
      setTimeout(function(){if(my===tok)f.classList.add('turn')},1600);
      setTimeout(function(){if(my===tok)i.classList.add('show')},2600);
    }
    st.addEventListener('click',present);
    st.innerHTML=`<div class='hint'>TOCA PARA PRESENTAR</div>`;
    new IntersectionObserver(function(es,o){if(es[0].isIntersecting){o.disconnect();present()}},{threshold:.5}).observe(st);
  })();
  // Cabeza 3D
  (function(){
    if(!window.THREE)return;
    var T=THREE,tool=document.querySelector('.tool'),svg=tool.querySelector('svg'),rg=document.getElementById('rg');
    var cv=document.createElement('canvas');
    cv.style.cssText='width:100%;max-width:300px;aspect-ratio:1;display:block;margin:0 auto;touch-action:pan-y;cursor:grab';
    tool.insertBefore(cv,svg);svg.style.display='none';
    var r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
    r.setPixelRatio(Math.min(devicePixelRatio||1,2));r.setSize(300,300,false);
    var sc=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,50);cam.position.set(0,.15,6.4);
    sc.add(new T.AmbientLight(0xffffff,.55));
    var dl=new T.DirectionalLight(0xfff0d0,.9);dl.position.set(2,3,4);sc.add(dl);
    var rim=new T.DirectionalLight(0xc9a24b,.8);rim.position.set(-3,1,-3);sc.add(rim);
    var g=new T.Group();sc.add(g);
    var skin=new T.MeshStandardMaterial({color:0xc89270,roughness:.7});
    var head=new T.Mesh(new T.SphereGeometry(1,48,36),skin);head.scale.set(.85,1.1,.95);g.add(head);
    var nose=new T.Mesh(new T.SphereGeometry(.13,16,12),skin);nose.position.set(0,-.12,.97);nose.scale.set(.8,1.2,1);g.add(nose);
    var dk=new T.MeshStandardMaterial({color:0x1a1410});
    [-1,1].forEach(function(s){var e=new T.Mesh(new T.SphereGeometry(.07,12,10),dk);e.position.set(s*.3,.18,.87);e.scale.set(1,.7,.5);g.add(e);var b=new T.Mesh(new T.BoxGeometry(.28,.045,.05),dk);b.position.set(s*.3,.34,.85);b.rotation.z=s*-.08;g.add(b);});
    var mo=new T.Mesh(new T.BoxGeometry(.3,.04,.05),new T.MeshStandardMaterial({color:0x7a3b30}));mo.position.set(0,-.5,.86);g.add(mo);
    [-1,1].forEach(function(s){var e=new T.Mesh(new T.SphereGeometry(.17,16,12),skin);e.position.set(s*.84,-.05,-.02);e.scale.set(.5,1,.8);g.add(e);});
    var neck=new T.Mesh(new T.CylinderGeometry(.36,.42,1.1,24),skin);neck.position.set(0,-1.3,-.05);g.add(neck);
    var P=[[.6,.35,-.5,.5,-.2,-.2,0],[1,0,-.1,.4,-.5,-.5,.07],[1,0,.2,.65,-.5,-.5,.07],[1,.25,-.35,-.05,-.55,-.6,.09],[1,1,-1,-.9,.15,-.95,.06]];
    var K=['uTop','uBot','uLo','uHi','uCutF','uCutB','uVol'],U={};
    K.forEach(function(k,i){U[k]={value:P[1][i]}});
    var hair=new T.Mesh(new T.SphereGeometry(1,64,48),new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
      vertexShader:'varying vec3 vP;varying vec3 vN;uniform float uVol;void main(){vP=position;vN=normalize(normalMatrix*normal);vec3 pp=position+normal*uVol*smoothstep(0.3,0.9,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(pp,1.0);}',
      fragmentShader:'uniform float uTop,uBot,uLo,uHi,uCutF,uCutB;varying vec3 vP;varying vec3 vN;void main(){float y=vP.y,z=vP.z;float c=z<0.0?uCutB:uCutF;if(y<c)discard;if(z>0.35&&y<0.55)discard;float a=mix(uBot,uTop,smoothstep(uLo,uHi,y));a*=0.88+0.12*sin(atan(vP.x,vP.z)*90.0+y*30.0);if(a<0.04)discard;float l=0.55+0.45*dot(vN,normalize(vec3(0.4,0.6,0.8)));gl_FragColor=vec4(vec3(0.11,0.08,0.06)*(0.6+l*0.8),a);}'}));
    hair.scale.set(.885,1.15,.99);g.add(hair);
    g.position.y=.35;g.rotation.x=.08;
    var drag=false,lx=0;
    cv.addEventListener('pointerdown',function(e){drag=true;lx=e.clientX;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'});
    cv.addEventListener('pointermove',function(e){if(drag){g.rotation.y+=(e.clientX-lx)*.012;lx=e.clientX}});
    ['pointerup','pointercancel'].forEach(function(n){cv.addEventListener(n,function(){drag=false;cv.style.cursor='grab'})});
    var rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    (function loop(){
      var t=P[+rg.value];
      K.forEach(function(k,i){U[k].value+=(t[i]-U[k].value)*.12});
      if(!drag&&!rm)g.rotation.y+=.006;
      r.render(sc,cam);requestAnimationFrame(loop);
    })();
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