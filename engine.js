/* Krimi-Engine: liest window.CASE und baut daraus das Spiel. */
{
const C = window.CASE, $ = (s, r = document) => r.querySelector(s), KEY = 'krimi-' + C.id;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fresh = () => ({v:1, on:false, n:3, names:[], min:90, marks:true, snd:true, sec:0, pen:0, tab:'ort', scene:C.scenes[0].id, solved:{}, found:C.start.slice(), seen:[], news:0, hints:{}, wrong:0, acc:{}, done:false, board:null, tile:null});
let S = fresh(), setup = {n:3, min:90, marks:true, names:(C.names||[]).slice()}, paused = false;
const heil=o=>!(o&&o.on&&(!C.scenes.some(s=>s.id===o.scene)||!o.solved||!Array.isArray(o.names)||!Array.isArray(o.found)||o.found.some(i=>!C.items[i])||o.board&&(!Array.isArray(o.board.n)||!Array.isArray(o.board.l)||o.board.n.some(n=>n.item&&!C.items[n.item]))));
const mem = {get(){try{const o=JSON.parse(localStorage.getItem(KEY));return heil(o)?o:null}catch(e){return null}}, set(){try{localStorage.setItem(KEY, JSON.stringify(S))}catch(e){}}};
const save = () => mem.set();
const K = window.KINO && C.kino ? window.KINO : null;

/* ---------- Ton ---------- */
let AC;
function snd(k){ if(!S.snd) return; try{ AC = AC || new (window.AudioContext||window.webkitAudioContext)(); const t = AC.currentTime;
  const b = (f,d,at=0,v=.12,ty='triangle') => {const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.001,t+at+d);o.connect(g).connect(AC.destination);o.start(t+at);o.stop(t+at+d)};
  if(k==='tick') b(1900,.03,0,.05,'square'); if(k==='bad'){b(150,.25,0,.16,'sawtooth')} if(k==='open'){if(K){K.fx('schlag',{vol:.5,rate:1.25,wet:.3});try{navigator.vibrate&&navigator.vibrate([25,60,40])}catch(e){}}b(320,.08,0,.2,'square');b(620,.12,.09,.12);b(930,.35,.2,.12)} if(k==='pin') b(240,.06,0,.2);
 }catch(e){} }
let tt; function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),Math.max(2200,m.length*75))}const still=()=>$('#toast').classList.remove('on');
function dlg(h, wire){const d=$('#dlg');d.innerHTML='<div class="db" role="dialog" aria-modal="true">'+h+'</div>';d.classList.add('on');wire&&wire(d);const f=$('button,input,textarea',d);f&&f.focus()}
// Auf dem Handy folgt jedem Fingertipp noch ein Klick. Hat der Tipp gerade erst ein Fenster geoeffnet, darf dieser Klick darin nichts ausloesen.
let sperr=0;const ruhe=()=>{sperr=performance.now()+700};for(const t of['pointerdown','pointerup','click'])addEventListener(t,e=>{if(e.isTrusted&&performance.now()<sperr){e.stopImmediatePropagation();e.preventDefault()}},true);
let zdrin=null;addEventListener('pointerdown',e=>{zdrin=!!(e.target.closest&&e.target.closest('#dlg,#sheet'))},true);
addEventListener('click',e=>{const d=zdrin;zdrin=null;if(d===false&&e.detail&&e.target.closest&&e.target.closest('#dlg,#sheet')){e.stopImmediatePropagation();e.preventDefault()}},true);
const shut = () => {$('#dlg').classList.remove('on');$('#dlg').innerHTML=''};
$('#dlg').addEventListener('click', e => {if(e.target.id==='dlg'||e.target.closest('[data-x]')) shut()});

/* ---------- Leuchtfeuer ---------- */
const nm = i => S.names[i] || 'Spieler '+(i+1);
let lampT = [];
function lamps(root){lampT.forEach(clearInterval);lampT=[];root.querySelectorAll('.lamp').forEach(l=>{const n=+l.dataset.n;let s=n*2+4;const len=n*2+7;lampT.push(setInterval(()=>{s=(s+1)%len;l.classList.toggle('on',s<n*2&&s%2===0)},330))})}

/* ---------- Start ---------- */
function start(){if(K)K.hush();
  if(K)K.stop();
  const old = mem.get(), go = old && old.on;
  const P=C.plakat;
  const einst=`
  <fieldset class="fs"><legend>Wie viele spielen mit?</legend><div class="seg" id="sn">${[2,3,4,5,6].map(n=>`<button aria-pressed="${n===setup.n}" data-n="${n}">${n}</button>`).join('')}</div></fieldset>
  <fieldset class="fs"><legend>Eure Namen</legend><div class="names" id="nms"></div></fieldset>
  <fieldset class="fs"><legend>Zeit</legend><div class="seg" id="sm">${[[60,'60 Min.'],[90,'90 Min.'],[120,'120 Min.'],[0,'Ohne']].map(([m,t])=>`<button aria-pressed="${m===setup.min}" data-n="${m}">${t}</button>`).join('')}</div></fieldset>
  <fieldset class="fs"><legend>Spuren am Tatort</legend><div class="seg" id="sk"><button aria-pressed="${setup.marks}" data-n="1">Markiert</button><button aria-pressed="${!setup.marks}" data-n="0">Selbst suchen</button></div></fieldset>
  ${K?`<fieldset class="fs"><legend>Ton</legend><div class="row" style="margin:0"><button class="btn" id="tt">Ton testen</button><span class="mut" id="ttx" role="status">Mit Ton macht es viel mehr Spaß.</span></div></fieldset>`:''}`;
  const weiter=go?`<p class="row"><button class="btn ${P?'rand':'go'}" id="resume">${old.done?'Letzten Fall ansehen':'Weiterspielen'}</button><span class="mut">${old.n} Ermittler, ${Math.floor((old.sec+old.pen)/60)} Minuten</span></p>`:'';
  const regeln=`<h2 style="font-size:26px;margin:32px 0 8px">So spielt ihr</h2>
  <p>Ein Gerät liegt in der Mitte. Ihr sucht gemeinsam den Tatort ab, knackt Schlösser und sammelt Beweise. <b>Alles, was ihr für die Rätsel braucht, findet ihr am Tatort selbst.</b> Wenn ihr trotzdem hängt, gibt es unter „Hilfe“ Tipps.</p>
  <p>Am Board pinnt ihr Verdächtige an, markiert sie und verbindet sie mit Fäden. Wenn alles passt, erhebt ihr gemeinsam Anklage.</p>`;
  // Nur im iPhone-Browser: dort gibt es Vollbild nur ueber den Home-Bildschirm
  const voll=/iPhone|iPod/.test(navigator.userAgent)&&!navigator.standalone&&top===self&&document.querySelector('link[rel=manifest]')?`<p class="voll"><b>Lieber im Vollbild?</b> Tippt in Safari auf „Teilen“ (manchmal erst auf „…“), dann auf „Zum Home-Bildschirm“. Danach startet ihr über Veras Bild.</p>`:'';
  const los=`<button class="btn go" id="go">Fall ${go?'neu ':''}beginnen</button>`;
  $('#root').innerHTML = P?`<div id="start" class="kino"><div class="plk"><div class="pl"><img src="img/${C.cover}.jpg" alt="${P.alt}"><i class="blink"></i><i class="licht"></i><i class="dunst"></i></div>
    <figure class="gesucht"><img src="img/${P.gesucht}.jpg" alt="${P.galt}"><figcaption><b>${P.g1}</b>${P.g2}</figcaption></figure></div>
  <div class="stbox"><h1>${C.title}</h1><p class="tz">${C.teaser}</p>${weiter}<p class="lo">${los}</p>${voll}
  <h2 class="uh">${P.ct}</h2><div class="cast">${P.cast.map(([n,t])=>`<figure><img src="img/d_kopf_${n.toLowerCase()}.jpg" alt="${n}"><figcaption><b>${n}</b>${t}</figcaption></figure>`).join('')}</div>${P.plus?`<div class="plus"><img src="img/${P.plus[0]}.jpg" alt="${P.plus[1]}"><p>Und <b>${P.plus[1]}</b> ${P.plus[2]}</p></div>`:''}
  <h2 class="uh">Vor dem Start</h2><div class="einst">${einst}</div>${regeln}<p class="lo"><button class="btn go" onclick="document.querySelector('#go').click()">Fall ${go?'neu ':''}beginnen</button></p></div></div>`
  :`<div id="start"><div class="hero" style="background-image:url(img/${C.cover}.jpg)"></div><div class="stbox"><h1>${C.title}</h1><p>${C.teaser}</p>${weiter}${einst}<p class="lo" style="margin:24px 0">${los}</p>${regeln}</div></div>`;
  const names=()=>{$('#nms').innerHTML=Array.from({length:setup.n},(_,i)=>`<input id="nm${i}" maxlength="14" aria-label="Name ${i+1}" placeholder="Spieler ${i+1}" value="${esc(setup.names[i]||'')}">`).join('')};names();
  $('#nms').oninput=e=>setup.names[+e.target.id.slice(2)]=e.target.value;
  const seg=(id,f)=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;f(+b.dataset.n);$(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))};
  seg('#sn',n=>{setup.n=n;names()});seg('#sm',m=>setup.min=m);seg('#sk',k=>setup.marks=!!k);
  if(K&&C.kino.intro.v)K.vor(C.kino.intro.v);
  if(K)$('#tt').onclick=()=>{K.init({on:()=>S.snd,free:()=>false});S.snd=true;const x=$('#ttx');x.textContent='Lädt …';K.probe().then(z=>{x.textContent=z==='running'?'Hört ihr die Kuh? Wenn nicht: lauter stellen.':'Der Browser blockt den Ton. Tippt noch einmal.'})};
  $('#go').onclick=()=>{const f=()=>{vBoard.h=[];S={...fresh(),n:setup.n,min:setup.min,marks:setup.marks,names:setup.names.slice(0,setup.n).map(x=>(x||'').trim()),on:true};S.board=defBoard();save();shut();if(K){K.init({on:()=>S.snd,free:()=>!cur&&!$('#dlg').classList.contains('on')});intro();K.film(C.kino.intro,()=>{const o=$('#ok');if(!o)return;o.focus({preventScroll:true});},C.kino.ruf)}else intro()};
    go&&!old.done?dlg('<h2>Neu beginnen?</h2><p>Der angefangene Fall wird dabei gelöscht.</p><div class="row"><button class="btn go" id="yes">Neu beginnen</button><button class="btn" data-x>Abbrechen</button></div>',()=>$('#yes').onclick=f):f()};
  if(go)$('#resume').onclick=()=>{S={...fresh(),...old};S.board=S.board||defBoard();if(K)K.init({on:()=>S.snd,free:()=>!cur&&!$('#dlg').classList.contains('on')});S.sec||S.done?app():intro()};
}
function intro(){vor(C.scenes[0]);
  $('#root').innerHTML=`<div class="pg">${C.plakat?`<div class="kopf" style="background-image:url(img/d_nacht.jpg)"></div>`:''}<div class="w" style="max-width:660px"><h1 style="font-size:40px;margin:14px 0 16px">${C.introT}</h1>${K&&C.kino.stimmen?`<p style="margin:0 0 12px">${stBtn}</p>`:""}${C.intro}<p class="row" style="margin-top:20px"><button class="btn go" id="ok" style="flex:1">${C.suspects[0].k?'Zu den Verdächtigen':'Tatort betreten'}</button></p></div></div>`;
  if(K)stimme('intro',$('#vb'));$('#ok').onclick=()=>{K&&K.hush();C.suspects[0].k?runde():app()};
}
/* Vorstellungsrunde: die Verdächtigen ploppen nacheinander auf */
function runde(){ruhe();
  scrollTo(0,0);$('#root').innerHTML=`<div class="pg rd"><div class="w" style="max-width:900px"><h1>Einer von ihnen war es</h1><p class="rdt">Diese sechs hatten eine Schlüsselkarte. Merkt euch die Gesichter!</p><div class="riege">${C.suspects.map((p,i)=>`<figure style="--i:${i};--r:${[-1.6,1.3,1,-1.2,-.8,1.6][i%6]}deg"><img src="img/${p.img}.jpg" alt="${p.n}"><figcaption><b>${p.n}</b><i>${p.r}, ${p.age}</i>${p.k}</figcaption></figure>`).join('')}</div><p class="mut">Ihre Aussagen findet ihr später unter „Beweise“.</p><p class="row"><button class="btn go" id="ok" style="flex:1">Tatort betreten</button></p></div></div>`;
  const pg=$('.rd');pg.scrollTop=0;C.suspects.forEach((p,i)=>setTimeout(()=>pg.isConnected&&snd('pin'),matchMedia('(prefers-reduced-motion:reduce)').matches?1e9:350+i*420));
  $('#ok').onclick=()=>app();
}

/* ---------- Rahmen ---------- */
const IC={ort:'<path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4"/><circle cx="12" cy="12" r="4"/>',bew:'<path d="M4 7h6l2 2h8v10H4z"/>',kart:'<rect x="4" y="5" width="10" height="15" rx="1.5"/><path d="M10 5l1-2 9 3-4 13-2-.6"/>',board:'<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="9" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M8.4 7.4l7 1.2M7 9.4l2.2 6.2M16.5 11l-4.8 5.2"/>',ank:'<path d="M12 4v16M7 20h10M5 8h14M5 8l-2.5 6h5zM19 8l-2.5 6h5z"/>'};
const TABS=[['ort','Tatort'],['bew','Beweise'],['board','Board'],['ank','Anklage']];
function app(){ruhe();
  $('#root').innerHTML=`<div id="app"><header class="top"><h2>${C.title}</h2><button class="btn sm" id="hint">Hilfe</button><button class="clk" id="clk" aria-label="Uhr und Menü"></button></header><main id="main"></main><nav class="nav" id="nav"></nav></div>`;
  $('#nav').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)};$('#hint').onclick=hintDlg;$('#clk').onclick=menu;
  tick();tab(S.done?'ank':S.tab);
}
function nav(){$('#nav').innerHTML=TABS.map(([k,t])=>`<button data-t="${k}" ${S.tab===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${t}${k==='bew'&&S.news?`<b>${S.news}</b>`:k==='ank'&&!S.done&&C.order.every(l=>S.solved[l])?'<b>!</b>':''}</button>`).join('')}
function tab(k){still();if(K)K.hush();if(!TABS.some(t=>t[0]===k))k='ort';S.tab=k;if(k==='bew')S.news=0;save();nav();lampT.forEach(clearInterval);if(K&&k!=='ort')K.duck(.4);({ort:vOrt,bew:vBew,board:vBoard,ank:vAnk})[k]()}
const mmss=s=>{const a=Math.abs(s);return (s<0?'+':'')+Math.floor(a/60)+':'+String(Math.floor(a%60)).padStart(2,'0')};
function tick(){const c=$('#clk');if(!c)return;const used=S.sec+S.pen,l=S.min?S.min*60-used:used;c.textContent=paused?'Pause':mmss(l);c.classList.toggle('over',!!S.min&&l<300)}
setInterval(()=>{if(S.on&&!S.done&&!paused&&!document.hidden&&$('#app')){S.sec++;tick();if(S.sec%5===0)save();if(S.min&&!S.um&&S.sec+S.pen>=S.min*60)S.um=1,toast('Die Zeit ist um. Ihr dürft weiterermitteln, aber der Ruf leidet.')}},1000);
function menu(){paused=true;tick();dlg(`<h2>Pause</h2><p>Die Uhr steht. Euer Stand ist auf diesem Gerät gespeichert.</p><div class="opts"><button class="btn go" id="m1">Weiter ermitteln</button><button class="btn" id="m2">Ton ${S.snd?'ausschalten':'einschalten'}</button><button class="btn" id="m3">Spuren ${S.marks?'nicht mehr markieren':'markieren'}</button><button class="btn" id="m4">Zur Startseite</button></div>${C.credits?`<p class="mut" style="font-size:13px;margin-top:14px">${C.credits}</p>`:''}`,()=>{
  $('#m1').onclick=()=>{paused=false;tick();shut()};$('#m2').onclick=()=>{S.snd=!S.snd;save();paused=false;tick();shut();if(K){K.stop();K.hush();if(S.snd)K.init({on:()=>S.snd,free:()=>!cur&&!$('#dlg').classList.contains('on')});if(S.tab==='ort')vOrt()}};$('#m3').onclick=()=>{S.marks=!S.marks;save();paused=false;tick();shut();if(S.tab==='ort')vOrt()};$('#m4').onclick=()=>{paused=false;save();shut();start()}})}
$('#dlg').addEventListener('click',e=>{if(paused&&!$('#dlg').classList.contains('on')){paused=false;tick()}});
function openLocks(){return C.order.filter(l=>!S.solved[l]&&(C.locks[l].need||[]).every(x=>S.solved[x]))}
function hintDlg(){const L=openLocks();
  if(!L.length)return dlg('<h2>Alle Schlösser sind offen</h2><p>'+C.lastHint+'</p><button class="btn go" data-x>Gut</button>');
  dlg(`<h2>Wobei hängt ihr?</h2><p class="mut">Der erste Tipp ist frei. Der zweite kostet 2 Minuten, die Lösung 5 Minuten.</p><div class="opts">${L.map(l=>`<button class="btn" data-l="${l}">${C.locks[l].name}</button>`).join('')}</div>`,d=>d.onclick=e=>{const b=e.target.closest('[data-l]');if(b)hintFor(b.dataset.l)})}
function hintFor(l){const H=C.locks[l].hints,k=S.hints[l]=Math.max(1,S.hints[l]||0);save();
  dlg(`<h2>${C.locks[l].name}</h2>${H.slice(0,k).map(h=>`<p>${h}</p>`).join('')}<div class="opts">${k<3?`<button class="btn" id="mo">${k===1?'Zweiter Tipp (+2 Min.)':'Lösung zeigen (+5 Min.)'}</button>`:''}<button class="btn go" data-x>Danke</button></div>`,d=>{d.onclick=null;const m=$('#mo');if(m)m.onclick=()=>{S.hints[l]++;S.pen+=S.hints[l]===2?120:300;tick();hintFor(l)}})}

/* ---------- Tatort ---------- */
let torch=[50,45];
/* Rundumblick: Panorama-Betrachter mit Standpunkten */
const PV={at:{},tex:{},sup:null};
const pvOk=()=>{if(PV.sup===null){try{PV.sup=!!document.createElement('canvas').getContext('webgl')}catch(e){PV.sup=false}}return PV.sup};
const D2=Math.PI/180;
function pvGL(cv){const g=cv.getContext('webgl',{antialias:false,alpha:false});if(!g)return null;
  const sh=(t,x)=>{const o=g.createShader(t);g.shaderSource(o,x);g.compileShader(o);return o};
  const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}'));
  g.attachShader(p,sh(g.FRAGMENT_SHADER,`precision highp float;varying vec2 v;uniform sampler2D A,B;uniform float m,yaw,pit,asp,ta,tb,dk,tm,fl,fk;uniform vec2 T;
  float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float staub(vec2 p){float s=0.;for(int i=0;i<3;i++){float f=float(i),z=5.+f*3.5;vec2 q=p*z+vec2(tm*(.05+.03*f),sin(tm*.13+f*2.)*.5-tm*.035);vec2 c=floor(q);float a=h1(c+f*17.3),b=h1(c+f*17.3+7.1);vec2 o=vec2(.25+.5*a+.13*sin(tm*.7+a*30.),.25+.5*b+.13*cos(tm*.6+b*30.));float d=length(fract(q)-o);s+=step(.5,h1(c+f*3.7))*smoothstep(.055+.02*a,.0,d)*(.45+.55*sin(tm*.9+a*40.));}return max(s,0.);}
  vec3 pick(sampler2D s,float t){vec3 d=normalize(vec3(v.x*asp*t,1.,v.y*t));float c=cos(pit),k=sin(pit);d=vec3(d.x,d.y*c-d.z*k,d.y*k+d.z*c);float y=atan(d.x,d.y)+yaw;float e=asin(clamp(d.z,-1.,1.));return texture2D(s,vec2(fract(y/6.2831853+.5),clamp((48.-degrees(e))/100.,.001,.999))).rgb;}
  void main(){vec3 c=pick(A,ta);if(m>0.)c=mix(c,pick(B,tb),m);float lu=dot(c,vec3(.3,.6,.1));c*=1.-fk*smoothstep(.25,.75,lu);float su=fl>=0.?staub(vec2(v.x*asp*ta+yaw,v.y*ta+pit)):0.;if(dk<.5)c+=su*(.09+.5*lu)*vec3(1.,.93,.78);if(dk>0.){float r=length((v-T)*vec2(asp,1.));float l=smoothstep(.62,.12,r);c=(c+su*l*.4)*(.035+1.12*l+max(fl,0.)*.75)*mix(vec3(.75,.85,1.15),vec3(1.06,1.,.9),l);}gl_FragColor=vec4(c,1.);}`));
  g.linkProgram(p);g.useProgram(p);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
  const u={};for(const n of['A','B','m','yaw','pit','asp','ta','tb','dk','T','tm','fl','fk'])u[n]=g.getUniformLocation(p,n);g.uniform1i(u.A,0);g.uniform1i(u.B,1);return{g,u,max:g.getParameter(g.MAX_TEXTURE_SIZE)}}
const pvImg=n=>PV.tex[n]||(PV.tex[n]=new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>{delete PV.tex[n];no()};i.src='img/'+n+'.jpg'}));
const vor=w=>{const P=C.pano&&C.pano[w.id];if(P&&pvOk())P.img.reduce((q,n)=>q.then(()=>pvImg(n)),Promise.resolve()).catch(()=>{})}; // Raumbilder schon im Voraus laden
function vPano(sc,P){
  const vp=$('#vp'),H=sc.spots,V=PV.at[sc.id]||(PV.at[sc.id]={i:0,yaw:0,pit:sc.dark?-16:-6,f:null});
  vp.classList.add('pv');vp.innerHTML=`<div class="stage pano" id="stage" role="group" aria-label="${sc.alt}. Rundumblick, mit den Pfeiltasten drehen." tabindex="0" style="background-image:url(img/${sc.img}.jpg)"><canvas></canvas>${Object.keys(H).map(k=>`<i class="ring" data-k="${k}"></i>`).join('')}<button class="geh" aria-label="Zum anderen Standpunkt gehen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3c2 0 3 2 3 4.500S10 12 10 13H6.500c0-1.500-1.500-3-1.500-5.500S6 3 8 3zM6.700 14.500h3.200c.2 2-.4 3-1.600 3s-1.800-1-1.600-3zM16 6.500c2 0 3 2 3 4.500s-1.500 4-1.500 5.500H14c0-1-1-2-1-5s1-5 3-5zM14.100 18h3.200c.2 2-.4 3-1.600 3s-1.800-1-1.600-3z"/></svg>Weitergehen</button></div>`;
  const st=$('#stage'),cv=st.querySelector('canvas'),ge=st.querySelector('.geh'),R=pvGL(cv);if(!R){PV.sup=false;return vOrt()}
  cv.addEventListener('webglcontextlost',()=>{if(cv.isConnected){alive=false;setTimeout(()=>cv.isConnected&&vOrt(),300)}});
  const{g,u}=R;let w=1,h=1,dirty=true,alive=true,vx=0,vy=0,tq=[0,0],anim=null,trans=null,lf=0,lz=0;
  const tex=[g.createTexture(),g.createTexture()];let cur0=0;
  const put=(slot,im)=>{g.activeTexture(g.TEXTURE0+slot);g.bindTexture(g.TEXTURE_2D,tex[slot]);let q=im;if(im.width>R.max){q=document.createElement('canvas');q.width=R.max;q.height=Math.round(im.height*R.max/im.width);q.getContext('2d').drawImage(im,0,0,q.width,q.height)}g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,q);for(const[a,b]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b)};
  const size=()=>{w=vp.clientWidth;h=vp.clientHeight;const r=Math.min(devicePixelRatio||1,2);cv.width=Math.max(1,w*r|0);cv.height=Math.max(1,h*r|0);g.viewport(0,0,cv.width,cv.height);dirty=true};
  if(V.f===null)V.f=vp.clientWidth>vp.clientHeight?56:62;
  const lim=()=>{V.f=Math.max(28,Math.min(74,V.f));const e=V.f/2;V.pit=Math.max(-52+e,Math.min(48-e,V.pit));V.yaw=((V.yaw+180)%360+360)%360-180};
  const T=()=>Math.tan(V.f/2*D2);
  const proj=(y,p)=>{const a=(y-V.yaw)*D2,e=p*D2,c=Math.cos(V.pit*D2),k=Math.sin(V.pit*D2);const x=Math.sin(a)*Math.cos(e),yy=Math.cos(a)*Math.cos(e),z=Math.sin(e);const f=yy*c+z*k,z2=-yy*k+z*c;return[x,f,z2]};
  const scr=(y,p)=>{const[x,f,z]=proj(y,p),t=T();if(f<=.02)return null;return[w/2*(1+x/f/t/(w/h)),h/2*(1-z/f/t)]};
  const ray=(X,Y)=>{const t=T(),x=(X/w*2-1)*t*w/h,z=(1-Y/h*2)*t,n=Math.hypot(x,1,z),c=Math.cos(V.pit*D2),k=Math.sin(V.pit*D2);const a=x/n,b=(c-z*k)/n,d=(k+z*c)/n;return[Math.atan2(a,b)/D2+V.yaw,Math.asin(d)/D2]};
  const wrap=a=>((a+180)%360+360)%360-180;
  const box=k=>P.h[V.i][k],mid=k=>{const b=box(k);return[(b[0]+b[2])/2,(b[1]+b[3])/2]};
  const gd=()=>{const a=P.p[V.i],b=P.p[1-V.i],dx=b[0]-a[0],dy=b[1]-a[1],r=Math.hypot(dx,dy);return[Math.atan2(dx,dy)/D2,Math.atan2(P.f-a[2],r)/D2]};
  function over(){for(const r of st.querySelectorAll('.ring')){const k=r.dataset.k;if(!box(k)){r.style.display='none';continue}const[y,p]=mid(k),q=scr(y,p);let X,Y,ed=!q||q[0]<20||q[0]>w-20||q[1]<20||q[1]>h-20;if(ed){const d=wrap(y-V.yaw);X=q&&q[0]>20&&q[0]<w-20?q[0]:d>0?w-18:18;Y=q?Math.max(18,Math.min(h-18,q[1])):h/2}else[X,Y]=q;r.classList.toggle('ed',ed);r.style.transform=`translate(${X}px,${Y}px)`}
    ge.disabled=!!trans||!other}
  function draw(){g.uniform1f(u.yaw,V.yaw*D2);g.uniform1f(u.pit,V.pit*D2);g.uniform1f(u.asp,w/h);let ta=T(),tb=ta,m=0;if(trans){const e=trans.k;ta=T()*(trans.b?1+.25*e:1-.42*e);tb=T()*(trans.b?.75+.25*e:1.3-.3*e);m=Math.max(0,Math.min(1,(e-.35)/.5))}g.uniform1f(u.ta,ta);g.uniform1f(u.tb,tb);g.uniform1f(u.m,m);g.uniform1f(u.dk,sc.dark?1:0);const fxon=K&&!calm,now=performance.now()/1000;g.uniform1f(u.tm,now%600);g.uniform1f(u.fl,fxon?K.flash:-1);g.uniform1f(u.fk,fxon&&!sc.dark?.035+.03*Math.sin(now*7.3)*Math.sin(now*3.1)+.02*Math.sin(now*17):0);if(K)K.look(V.yaw);g.uniform2f(u.T,tq[0],tq[1]);g.uniform1i(u.A,cur0);g.uniform1i(u.B,1-cur0);g.drawArrays(g.TRIANGLES,0,3);over()}
  function loop(t){if(!alive||!cv.isConnected){alive=false;if(!cv.isConnected&&!g.isContextLost()){const x=g.getExtension('WEBGL_lose_context');x&&x.loseContext()}return}
    if(anim){const e=Math.min(1,(t-anim.t0)/anim.d),q=1-(1-e)**3;V.yaw=anim.y0+anim.dy*q;V.pit=anim.p0+anim.dp*q;dirty=true;if(e===1){const f=anim.end;anim=null;lim();f&&f()}}
    if(!drag&&(Math.abs(vx)>.02||Math.abs(vy)>.02)){V.yaw+=vx;V.pit+=vy;vx*=.92;vy*=.92;lim();dirty=true}
    if(trans){trans.k=Math.min(1,(t-trans.t0)/700);dirty=true;if(trans.k===1){V.i=1-V.i;cur0=1-cur0;trans=null;prep();front()}}
    if(K&&!calm&&!cur&&ready&&(t-lf>31||K.flash)){lf=t;dirty=true}
    if(ready&&t-lz>400)dirty=true; // Safari verwirft ein einmal gezeichnetes Bild sonst manchmal: regelmaessig auffrischen
    if(dirty&&ready){dirty=false;lz=t;draw()}requestAnimationFrame(loop)}
  const turn=(y,p,end)=>{const dy=wrap(y-V.yaw);if(calm){V.yaw+=dy;V.pit=p;lim();dirty=true;end&&end();return}anim={t0:performance.now(),d:420,y0:V.yaw,dy,p0:V.pit,dp:p-V.pit,end}};
  let ready=false,other=false;
  const prep=()=>{other=false;pvImg(P.img[1-V.i]).then(i=>{if(alive){put(1-cur0,i);other=true;dirty=true}}).catch(()=>{})};
  const front=()=>{let a=0,b=0,n=0;for(const k in H)if(box(k)){const[y]=mid(k);a+=Math.sin(y*D2);b+=Math.cos(y*D2);n++}if(n)turn(Math.atan2(a,b)/D2,sc.dark?-14:-8)};
  const walk=()=>{if(!other||trans)return;snd('tick');if(K)K.fx('schritte',{vol:.35,max:1.5});const[y]=gd(),b=Math.abs(wrap(y-V.yaw))>95,f=()=>{if(calm){V.i=1-V.i;cur0=1-cur0;prep();front()}else trans={t0:performance.now(),k:0,b}};b?f():turn(y,-6,f)};
  ge.onclick=e=>{e.stopPropagation();walk()};ge.onpointerdown=e=>e.stopPropagation();
  const hit=(X,Y)=>{const[y,p]=ray(X,Y),mi=24/h*V.f;let best=null,ba=1e9;for(const k in H){const b=box(k);if(!b)continue;const hw=Math.max((b[2]-b[0])/2,mi),hh=Math.max((b[1]-b[3])/2,mi),[cy,cp]=mid(k);if(Math.abs(wrap(y-cy))<=hw&&Math.abs(p-cp)<=hh&&hw*hh<ba){ba=hw*hh;best=k}}return best};
  const go=k=>{snd('tick');const s=H[k];if(s.item)openItem(s.item);else $('#say').textContent=s.say};
  const pts=new Map;let drag=null,pinch=0;
  st.onpointerdown=e=>{const r=st.getBoundingClientRect();pts.set(e.pointerId,[e.clientX,e.clientY]);try{st.setPointerCapture(e.pointerId)}catch(_){}anim=null;vx=vy=0;if(pts.size===1)drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,mv:0};else{const a=[...pts.values()];pinch=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(drag)drag.mv=99}};
  st.onpointermove=e=>{const r=st.getBoundingClientRect();if(sc.dark&&e.pointerType==='mouse'){tq=[(e.clientX-r.left)/w*2-1,1-(e.clientY-r.top)/h*2];dirty=true}
    if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);V.f*=pinch/d;pinch=d;lim();dirty=true;return}
    if(!drag)return;drag.mv=Math.max(drag.mv,Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy));if(drag.mv<7)return;const k=V.f/h;vx=-(e.clientX-drag.x)*k/Math.max(.4,Math.cos(V.pit*D2));vy=(e.clientY-drag.y)*k;V.yaw+=vx;V.pit+=vy;drag.x=e.clientX;drag.y=e.clientY;drag.t=performance.now();lim();dirty=true};
  const up=e=>{const d=drag;pts.delete(e.pointerId);if(pts.size)return;drag=null;if(!d||e.type==='pointercancel'){vx=vy=0;return}if(d.mv>=7){if(performance.now()-(d.t||0)>90||calm)vx=vy=0;return}
    vx=vy=0;const r=st.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top,k=hit(X,Y);
    if(sc.dark){const t=tq,dd=Math.hypot((X/w*2-1-t[0])*w/h,1-Y/h*2-t[1]);if(e.pointerType!=='mouse'&&dd>.42){const[y,p]=ray(X,Y);turn(y,p);if(k)$('#say').textContent='Da glänzt etwas. Tippt noch einmal darauf.';return}}
    if(k)go(k);else $('#say').textContent=['Hier ist nichts Auffälliges.','Nur Staub und Schatten.','Das hilft euch nicht weiter.'][Math.floor(Math.random()*3)]};
  st.onpointerup=up;st.onpointercancel=up;st.onwheel=e=>{e.preventDefault();V.f*=e.deltaY>0?1.07:.93;lim();dirty=true};
  st.onkeydown=e=>{const m={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[e.key];if(m){e.preventDefault();V.yaw+=m[0];V.pit+=m[1];lim();dirty=true}};
  if(vOrt.ro)vOrt.ro.disconnect();vOrt.ro=new ResizeObserver(size);vOrt.ro.observe(vp);size();lim();
  pvImg(P.img[V.i]).then(i=>{if(!alive)return;put(cur0,i);ready=true;dirty=true;st.classList.add('da');prep()}).catch(()=>{if(!cv.isConnected)return;alive=false;if((PV.f=(PV.f||0)+1)<3)setTimeout(()=>cv.isConnected&&vOrt(),1200);else{PV.sup=false;vOrt()}});
  if(K){K.duck(1);const t=C.kino.ring&&C.kino.ring[sc.id];K.scene(sc.id,t&&!S.seen.includes(t)&&box(t)?{ring:mid(t)[0],ringing:()=>!S.seen.includes(t)}:{})}
  if(S.marks&&!sc.dark)st.classList.add('look','stay');
  $('#look').textContent=sc.dark?'Licht':'Spuren zeigen';$('#look').onclick=()=>{if(sc.dark){toast('Kein Strom. Zieht das Bild, die Taschenlampe leuchtet dorthin, wo ihr hinschaut.');return}st.classList.remove('look','stay');void st.offsetWidth;st.classList.add('look');if(S.marks)setTimeout(()=>st.classList.add('stay'),2300)};
  PV.aim=k=>{const[y,p]=mid(k);V.yaw=y;V.pit=p;vx=vy=0;anim=null;tq=[0,0];lim();dirty=true;const q=scr(y,p),r=st.getBoundingClientRect();return[r.left+q[0],r.top+q[1]]};PV.walk=walk;PV.V=()=>({...V,ready,other,trans:!!trans});
  requestAnimationFrame(loop);
}
function vOrt(){
  const sc=C.scenes.find(s=>s.id===S.scene), H=sc.spots, pano=C.pano&&C.pano[sc.id];
  $('#main').innerHTML=`<div class="sc"><div class="tabs">${C.scenes.map(s=>{const l=s.need&&!S.solved[s.need];return `<button data-s="${s.id}" ${l?`disabled aria-label="${s.name}, noch verschlossen"`:''} aria-pressed="${s.id===S.scene}">${s.name}</button>`}).join('')}</div>
  <div class="vp" id="vp"><div class="stage${sc.dark?' dark':''}" id="stage" role="group" aria-label="${sc.alt}" style="background-image:url(img/${sc.img}.jpg)">${Object.entries(H).map(([k,h])=>`<i class="ring" style="left:${(h.b[0]+h.b[2])/2}%;top:${(h.b[1]+h.b[3])/2}%"></i>`).join('')}${sc.dark?'<div class="dk"></div>':''}</div></div>
  <div class="bar"><p id="say">${sc.say}</p><button class="btn sm" id="look">Umsehen</button></div></div>`;
  $('.tabs').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){S.scene=b.dataset.s;save();vOrt()}};
  if(pano&&pvOk())return vPano(sc,pano);
  const vp=$('#vp'),st=$('#stage');
  const fit=()=>{const w=vp.clientWidth,h=vp.clientHeight;const W=w/h>1.1?Math.min(w,h*1.5):Math.max(w,h*1.5);st.style.width=W+'px';st.style.height=W/1.5+'px';st.style.setProperty('--r',Math.max(120,W*.13)+'px')};
  fit();vp.scrollLeft=(st.offsetWidth-vp.clientWidth)/2;if(vOrt.ro)vOrt.ro.disconnect();vOrt.ro=new ResizeObserver(fit);vOrt.ro.observe(vp);
  if(S.marks&&!sc.dark)st.classList.add('look','stay');
  $('.tabs').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){S.scene=b.dataset.s;save();vOrt()}};
  $('#look').onclick=()=>{if(sc.dark){toast('Zu dunkel. Leuchtet die Werkbank mit dem Finger ab.');return}st.classList.remove('look','stay');void st.offsetWidth;st.classList.add('look');if(S.marks)setTimeout(()=>st.classList.add('stay'),2300)};
  const at=e=>{const r=st.getBoundingClientRect();return[(e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100]};
  const hit=([x,y])=>{let best=null,ba=1e9;for(const[k,h]of Object.entries(H)){const b=h.b,cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,hw=Math.max((b[2]-b[0])/2,2.6),hh=Math.max((b[3]-b[1])/2,3.8);if(Math.abs(x-cx)<=hw&&Math.abs(y-cy)<=hh){const a=hw*hh;if(a<ba){ba=a;best=k}}}return best};
  const go=k=>{snd('tick');const h=H[k];if(h.item)openItem(h.item);else $('#say').textContent=h.say};
  if(sc.dark){const mv=e=>{torch=at(e);st.style.setProperty('--x',torch[0]+'%');st.style.setProperty('--y',torch[1]+'%');const r=vp.getBoundingClientRect(),px=(e.clientX-r.left)/r.width;if(px>.82)vp.scrollLeft+=9;if(px<.18)vp.scrollLeft-=9};
    st.style.setProperty('--x',torch[0]+'%');st.style.setProperty('--y',torch[1]+'%');let d0=null;
    st.onpointerdown=e=>{d0=[e.clientX,e.clientY,at(e),Math.hypot(at(e)[0]-torch[0],(at(e)[1]-torch[1])/1.5)<11];st.setPointerCapture(e.pointerId);mv(e)};st.onpointermove=mv;
    st.onpointerup=e=>{if(d0&&Math.hypot(e.clientX-d0[0],e.clientY-d0[1])<9){const k=hit(at(e));if(k&&(d0[3]||e.pointerType==='mouse'))go(k);else if(k)$('#say').textContent='Da glänzt etwas. Tippt noch einmal darauf.'}d0=null};
  }else st.onclick=e=>{const k=hit(at(e));if(k)go(k);else $('#say').textContent=['Hier ist nichts Auffälliges.','Nur Staub und Schatten.','Das hilft euch nicht weiter.'][Math.floor(Math.random()*3)]};
}

/* ---------- Detailblatt ---------- */
let cur=null;
const sheet=$('#sheet');
function closeSheet(){still();if(K)K.hush();lampT.forEach(clearInterval);lampT=[];sheet.classList.remove('on');sheet.innerHTML='';cur=null;if(S.tab==='bew')vBew();if(S.tab==='ort')vOrt();nav()}
sheet.addEventListener('click',e=>{if(e.target===sheet||e.target.closest('[data-close]'))closeSheet();const o=e.target.closest('[data-open]');if(o)openItem(o.dataset.open);const p=e.target.closest('[data-pin]');if(p){addPin(p.dataset.pin)}});
addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#dlg').classList.contains('on')){shut();if(paused){paused=false;tick()}}else if(cur)closeSheet()}});
function thumb(id){const it=C.items[id];return `<span class="thumb" ${it.img||it.th?`style="background-image:url(img/${it.img||it.th}.jpg)"`:''}>${it.img||it.th?'':'Akte'}</span>`}
function openItem(id){
  const it=C.items[id];cur=id;still();if(K){K.duck(.4);if(!S.seen.includes(id)){S.seen.push(id);if(it.voice)setTimeout(()=>{const v=$('#vb');cur===id&&v&&v.click()},500);if(C.kino.fx&&C.kino.fx[id])K.fx(...C.kino.fx[id])}}if(it.ev&&!S.found.includes(id)&&!it.lock){S.found.push(id);S.news++;toast('Neuer Beweis: '+it.t)}
  const solved=!it.lock||S.solved[it.lock],L=it.lock&&C.locks[it.lock];
  sheet.innerHTML=`<div class="sh" role="dialog" aria-modal="true" aria-label="${it.t}"><div class="shh"><h2>${it.t}</h2><button class="x" data-close aria-label="Schließen">×</button></div>
  ${it.spin&&K?`<div class="spin" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="348" aria-label="${it.spin.alt}. Mit den Pfeiltasten drehen." style="background-image:url(img/${it.spin.img}.jpg)"><span aria-hidden="true">⟲ Ziehen zum Drehen</span></div>`:it.img?`<img class="ph${L&&!solved?' lk':''}${id==='flaggen'?' wd':''}" src="img/${it.img}.jpg" alt="${it.alt||it.t}">`:''}<div class="in">${it.p?`<p>${it.p}</p>`:''}${it.uv?uvHTML(it):''}${it.doc||''}${(it.say||[]).map(([w,t])=>`<blockquote><b>${w}</b>„${t}“</blockquote>`).join('')}${it.tool==='chart'?chartHTML():''}${it.flagtab?`<div class="paper ftab">${[...it.flagtab].map(l=>`<figure><svg viewBox="0 0 120 120" role="img" aria-label="Signalflagge ${l}">${C.flags[l]}</svg>${l}</figure>`).join('')}</div>`:''}${it.lamps?`<h3 style="font-size:23px;margin:20px 0 6px">Leuchtfeuer</h3><p>So blinken die vier Feuer. Nach jedem Umlauf folgt eine lange Pause.</p><div class="lampen">${it.lamps.map(([n,k])=>`<div>${calm?`<span aria-hidden="true">${'● '.repeat(k)}</span>`:`<div class="lamp" data-n="${k}" role="img" aria-label="${n}, ${k} Blitze je Umlauf"></div>`}<b>${n}</b></div>`).join('')}</div>`:''}
  ${L&&!solved?`<div class="lock" id="lk"></div>`:''}${L&&solved?`<p><b>${L.done}</b></p><div class="got">${(L.gives||[]).map(g=>`<button data-open="${g}">${thumb(g)}${C.items[g].t}</button>`).join('')}</div>`:''}
  <div class="row">${K&&(it.voice||C.kino.lesen&&it.p)?stBtn:''}${S.found.includes(id)?`<button class="btn sm" data-pin="${id}">Ans Board pinnen</button>`:''}<button class="btn sm" data-close>Zurück</button></div></div></div>`;
  sheet.classList.add('on');sheet.scrollTop=0;save();
  if(K&&(it.voice||C.kino.lesen&&it.p))it.voice?stimme(it.voice,$('#vb'),{tel:1}):stimme('i_'+id,$('#vb'));
  if(it.spin&&K)K.spin($('.spin',sheet),it.spin);{const k=$('.kart',sheet),m=k&&$('img',k);if(m){const f=()=>{k.scrollLeft=1e5;k.scrollTop=1e5};m.complete?f():m.onload=f}}
  if(L&&!solved)LOCK[L.type]($('#lk'),L,it.lock);
  if(it.uv&&S.solved[it.uv.need])uvWire();if(it.tool==='chart')chartWire();if(it.lamps)lamps(sheet);$('.x',sheet).focus({preventScroll:true});
}
function solve(l){ruhe();const L=C.locks[l];S.solved[l]=1;(L.gives||[]).forEach(g=>{if(!S.found.includes(g)){S.found.push(g);S.news++}});snd('open');save();const c=cur;if(c&&C.items[c])openItem(c);toast(Object.keys(C.locks).every(k=>S.solved[k])?'Alle Schlösser sind geknackt! Vergleicht jetzt das Schließprotokoll mit den Alibis und geht dann auf „Anklage“.':L.toast);nav();{const w=C.scenes.find(x=>x.need===l);if(w)vor(w);const f=$('.got',sheet);if(f)f.scrollIntoView({block:'center'})}if(K&&!calm){const o=document.createElement('div');o.className='offen';o.textContent='Geknackt!';o.setAttribute('aria-hidden','true');sheet.append(o);setTimeout(()=>o.remove(),1500)}}
function bad(el){S.wrong++;snd('bad');el.classList.remove('bad');void el.offsetWidth;el.classList.add('bad');save()}
const nah=(el,L,v)=>{bad(el);let p=$('.nah',el);if(p)p.remove();if(L.near&&L.near[v]){p=document.createElement('p');p.className='nah';p.setAttribute('role','alert');p.textContent=L.near[v];el.append(p)}};
const riss=k=>{const z=(a,b)=>{const x=Math.sin(k*37.1+a*12.9+b*78.2)*43758.5;return(x-Math.floor(x))*2.6},P=[];for(let s=0;s<4;s++)for(let i=0;i<14;i++){const t=i/14*100,j=z(s+1,i);P.push([`${t}% ${j}%`,`${100-j}% ${t}%`,`${100-t}% ${100-j}%`,`${j}% ${100-t}%`][s])}return`polygon(${P.join()})`};
const LOCK={
  wheels(el,L,id){const v=L.sets.map(()=>0);el.innerHTML=`<div class="wheels">${L.sets.map((s,i)=>`<div class="wh"><button data-i="${i}" data-d="1" aria-label="Rad ${i+1} vor">▲</button><output id="w${i}">${s[0]}</output><button data-i="${i}" data-d="-1" aria-label="Rad ${i+1} zurück">▼</button></div>`).join('')}</div><button class="btn go" id="try">Öffnen</button>`;
    const set=(i,d)=>{const s=L.sets[i];v[i]=(v[i]+d+s.length)%s.length;$('#w'+i).textContent=s[v[i]];snd('tick')};
    let iv,t0;el.onpointerdown=e=>{const b=e.target.closest('[data-i]');if(!b)return;const f=()=>set(+b.dataset.i,+b.dataset.d);f();t0=setTimeout(()=>iv=setInterval(f,90),380)};
    const off=()=>{clearTimeout(t0);clearInterval(iv)};el.onpointerup=el.onpointerleave=el.onpointercancel=off;el.onkeydown=e=>{const b=e.target.closest('[data-i]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();set(+b.dataset.i,+b.dataset.d)}};
    $('#try').onclick=()=>{const w=L.sets.map((s,i)=>s[v[i]]).join('');w===L.a?solve(id):nah(el,L,w)}},
  pad(el,L,id){let v='';el.innerHTML=`<div class="lcd" aria-live="polite">____</div><div class="pad">${[1,2,3,4,5,6,7,8,9,'C',0,'OK'].map(k=>`<button data-k="${k}">${k}</button>`).join('')}</div>`;
    const d=()=>$('.lcd',el).textContent=v.padEnd(L.a.length,'_');d();el.onclick=e=>{const k=e.target.dataset.k;if(k==null)return;snd('tick');if(k==='C')v='';else if(k==='OK'){if(v===L.a)return solve(id);nah(el,L,v);v=''}else if(v.length<L.a.length)v+=k;d()}},
  pattern(el,L,id){el.innerHTML=`<svg class="pat" viewBox="0 0 300 300" role="img" aria-label="Wischmuster mit neun Punkten"><polyline id="pl" fill="none" stroke="#8fe3ff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>${Array.from({length:9},(_,i)=>`<circle cx="${50+i%3*100}" cy="${50+Math.floor(i/3)*100}" r="13" fill="#fff"/>`).join('')}</svg><p class="mut" style="margin:12px 0 0">Muster in einem Zug wischen. Oben ist Norden.</p>`;
    const s=$('.pat',el);let q=[],on=false;const c=i=>[50+i%3*100,50+Math.floor(i/3)*100];
    const add=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*300,y=(e.clientY-r.top)/r.height*300;for(let i=0;i<9;i++){const[a,b]=c(i);if(Math.hypot(x-a,y-b)<36&&!q.includes(i)){q.push(i);snd('tick')}}$('#pl').setAttribute('points',q.map(i=>c(i).join()).join(' ')+(on?` ${x},${y}`:''))};
    s.onpointerdown=e=>{on=true;q=[];s.setPointerCapture(e.pointerId);add(e)};s.onpointermove=e=>{if(on)add(e)};s.onpointerup=s.onpointercancel=()=>{if(!on)return;on=false;if(q.join('')===L.a)solve(id);else{if(q.length>1)bad(el);q=[];setTimeout(()=>$('#pl')&&$('#pl').setAttribute('points',''),350)}}},
  pipes(el,L,id){ // k = Kurve (0: Norden+Osten), g = gerade (0: Norden+Süden); r dreht im Uhrzeigersinn
    const T=L.T||'kkkkkgkggkkkkgkg',r=(L.r||[0,1,3,0,2,0,1,1,0,2,3,1,1,0,2,0]).slice(),Z=L.n||4;
    const con=i=>(T[i]==='k'?[0,1]:[0,2]).map(d=>(d+r[i])%4),N=[[-1,0],[0,1],[1,0],[0,-1]];
    el.innerHTML=`<div class="pipes" style="grid-template-columns:repeat(${Z},1fr)"></div>`;const g=$('.pipes',el);
    const flow=()=>{const on=new Set();let out=false;if(!con(0).includes(3))return[on,out];const q=[0];on.add(0);while(q.length){const i=q.pop();for(const d of con(i)){const y=Math.floor(i/Z)+N[d][0],x=i%Z+N[d][1];if(i===Z*Z-1&&d===1)out=true;if(y<0||x<0||y>=Z||x>=Z)continue;const j=y*Z+x;if(!on.has(j)&&con(j).includes((d+2)%4)){on.add(j);q.push(j)}}}return[on,out]};
    const draw=()=>{const[on,out]=flow();g.innerHTML=[...T].map((t,i)=>`<button data-i="${i}" aria-label="Schlauchstück Reihe ${Math.floor(i/Z)+1}, Spalte ${i%Z+1}${on.has(i)?', gefüllt':''}"><svg viewBox="0 0 100 100" style="transform:rotate(${r[i]*90}deg)">${[['#0c0d0e',34],['#5b6064',27],[on.has(i)?'#e2331d':'#2a2d30',13]].map(([c,w])=>`<path d="${t==='k'?'M50 -2V25Q50 50 75 50H102':'M50 -2V102'}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('')}</svg></button>`).join('');return out};
    draw();g.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;r[i]=(r[i]+1)%4;snd('tick');if(draw())setTimeout(()=>{if($('.pipes',el))solve(id)},350);else $(`[data-i="${i}"]`,g).focus()}},
  match(el,L,id){el.innerHTML=`<div class="mt">${C.suspects.map(p=>`<div><span>${p.n}</span><select id="mt-${p.id}" aria-label="Karte von ${p.n}"><option value="">Karte</option>${[1,2,3,4,5,6].map(i=>`<option>K${i}</option>`).join('')}</select></div>`).join('')}</div><button class="btn go" id="try" style="margin-top:14px">Kasten schließen</button>`;
    $('#try').onclick=()=>C.suspects.every(p=>$('#mt-'+p.id).value===L.a[p.id])?solve(id):bad(el)},
  riss(el,L,id){if(!S.tile){const p=[...Array(12).keys()];for(let i=11;i>0;i--){const j=Math.floor(Math.random()*(i+1));[p[i],p[j]]=[p[j],p[i]]}S.tile=p.map(k=>[k,1+Math.floor(Math.random()*3)]);save()}
    let sel=-1;el.innerHTML='<p>Zwei Schnipsel nacheinander antippen tauscht sie. Denselben zweimal antippen dreht ihn.</p><div class="riss"></div>';const g=$('.riss',el);
    const draw=()=>g.innerHTML=S.tile.map(([k,r],i)=>`<button data-i="${i}" aria-label="Schnipsel ${i+1}" aria-pressed="${i===sel}" style="clip-path:${riss(k)};background-image:url(img/${/\./.test(L.img)?L.img:L.img+'.svg'});background-position:${k%3*50}% ${Math.floor(k/3)*100/3}%;transform:rotate(${r*90}deg)"></button>`).join('');draw();
    g.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;snd('tick');if(sel<0)sel=i;else if(sel===i){S.tile[i][1]=(S.tile[i][1]+1)%4;sel=-1}else{[S.tile[i],S.tile[sel]]=[S.tile[sel],S.tile[i]];sel=-1}draw();save();if(S.tile.every(([k,r],j)=>k===j&&r===0)){g.classList.add('ok');solve(id)}}}
};
function uvHTML(it){const on=S.solved[it.uv.need];return `<div class="paper uvw" id="uv">${it.uv.doc}${on?`<div class="hid">${it.uv.hid}</div>`:''}</div>${on?'<p><b>Die UV-Lampe ist an.</b> Fahrt mit dem Finger langsam über das Papier.</p>':`<p>${it.uv.no}</p>`}`}
function uvWire(){const u=$('#uv'),h=$('.hid',u);u.onpointerdown=u.onpointermove=e=>{const r=u.getBoundingClientRect();h.style.setProperty('--x',e.clientX-r.left+'px');h.style.setProperty('--y',e.clientY-r.top+'px')}}
let brg=null;
function chartHTML(){const T=C.chart;brg=brg||T.map(()=>0);return `<div class="chart"><img src="img/chart.svg" alt="Seekarte Marnsund mit Gitter A bis H und 1 bis 8 und vier Leuchtfeuern"><svg viewBox="-40 -40 880 880" id="cl"></svg></div><p style="margin-top:12px">Stellt je Leuchtfeuer die Peilung ein. Die Linie zeigt, wo das Schiff gestanden haben kann.</p>${T.map((l,i)=>`<div class="sl"><label for="br${i}"><span>${l.n}</span><output id="bo${i}">${brg[i]}°</output></label><button data-b="${i}" data-d="-1" aria-label="${l.n} minus 1 Grad">−</button><input type="range" id="br${i}" min="0" max="359" value="${brg[i]}"><button data-b="${i}" data-d="1" aria-label="${l.n} plus 1 Grad">+</button></div>`).join('')}`}
function chartWire(){const draw=()=>{$('#cl').innerHTML=C.chart.map((l,i)=>{const a=brg[i]*Math.PI/180,x=l.x-Math.sin(a)*1300,y=l.y+Math.cos(a)*1300;return `<path d="M${l.x} ${l.y}L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${['#c4161c','#0b6b3a','#6a1fb0'][i]}" stroke-width="5"/>`}).join('');C.chart.forEach((l,i)=>{$('#bo'+i).textContent=String(brg[i]).padStart(3,'0')+'°'})};draw();
  C.chart.forEach((l,i)=>$('#br'+i).oninput=e=>{brg[i]=+e.target.value;draw()});sheet.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const i=+b.dataset.b;brg[i]=(brg[i]+ +b.dataset.d+360)%360;$('#br'+i).value=brg[i];draw()})}

/* ---------- Beweise & Personen ---------- */
function vBew(){$('#main').innerHTML=`<div class="pg"><div class="w"><h2 style="font-size:30px">Personen</h2><p class="mut">Tippt eine Person an, um ihre Aussage zu lesen.</p><div class="pers">${C.suspects.map(p=>`<button data-p="${p.id}"><img src="img/${p.img}.jpg" alt="${p.n}"><b>${p.n}</b><span>${p.r}</span></button>`).join('')}</div>
  <h2 style="font-size:30px;margin-top:28px">Beweise</h2><div class="evs">${S.found.map(id=>`<button class="ev" data-open="${id}">${thumb(id)}<span>${C.items[id].t}</span></button>`).join('')}</div></div></div>`;
  $('#main').onclick=e=>{const o=e.target.closest('[data-open]');if(o&&S.tab==='bew')openItem(o.dataset.open);const p=e.target.closest('[data-p]');if(p)person(p.dataset.p)}}
const stimme=(n,b,o)=>{if(!K||!b)return;const z=()=>{b.setAttribute('aria-pressed',K.saying===n);b.querySelector('span').textContent=K.saying===n?'Stopp':'Anhören'};b.onclick=()=>{if(!S.snd)return toast('Der Ton ist aus. Einschalten: oben auf die Uhr tippen.');K.saying===n?K.hush():K.say(n,z,o);z()};return()=>{K.say(n,z,o);z()}};
const stBtn='<button class="btn sm vb" id="vb" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12"/></svg><span>Anhören</span></button>';
function person(id){const p=C.suspects.find(x=>x.id===id);cur='p';sheet.innerHTML=`<div class="sh" role="dialog" aria-modal="true" aria-label="${p.n}"><div class="shh"><h2>${p.n}</h2><button class="x" data-close aria-label="Schließen">×</button></div><div class="in"><p>${p.r}, ${p.age} Jahre. ${p.info}</p><div class="paper"><h3>Aussage, ${C.stTime}</h3>${p.st}</div><div class="row" style="margin-top:14px">${K&&C.kino.stimmen?stBtn:''}<button class="btn sm" data-close>Zurück</button></div></div></div>`;sheet.classList.add('on');sheet.scrollTop=0;if(K&&C.kino.stimmen){K.duck(.4);const f=stimme(id,$('#vb'));if(!S.seen.includes('p_'+id)){S.seen.push('p_'+id);save();f&&f()}}}

/* ---------- Ermittlungsboard ---------- */
function defBoard(){const P=innerHeight>innerWidth*1.15,W=P?1000:1300,H=P?1300:1000,X=P?[50,425,800]:[120,575,1030],Y=P?[60,1060]:[70,740];
  const n=[{id:'opfer',k:'v',x:X[1],y:P?560:400}];C.suspects.forEach((p,i)=>n.push({id:p.id,k:'p',x:X[i%3],y:Y[Math.floor(i/3)]+(i%3===1?-14:10),s:''}));return{W,H,n,l:[],z:0,x:0,y:0}}
let bm='move',from=null;
const REL=['hatte Streit mit','deckt','lügt über','Motiv','Alibi','gehört zu','erpresst','?'];
function vBoard(){const B=S.board,BW=B.W,BH=B.H;$('#main').onclick=null;from=null;$('#main').innerHTML=`<div class="bd"><div class="bv" id="bv"><div class="bw" id="bw" style="width:${BW}px;height:${BH}px"></div></div><div class="bt"><button class="btn sm" id="b1">Verbinden</button><button class="btn sm" id="b7">Entfernen</button><button class="btn sm" id="b8">Rückgängig</button><button class="btn sm" id="b2">Notiz</button><button class="btn sm" id="b3">Beweis</button><button class="btn sm" id="b4" aria-label="Vergrößern">+</button><button class="btn sm" id="b5" aria-label="Verkleinern">−</button><button class="btn sm" id="b6">Alles zeigen</button></div></div>`;
  const v=$('#bv'),fitAll=()=>{B.z=Math.min(v.clientWidth/BW,v.clientHeight/BH);tf()};
  const lim=()=>{const w=BW*B.z,h=BH*B.z,cw=v.clientWidth,ch=v.clientHeight;B.x=w<cw?(cw-w)/2:Math.min(0,Math.max(cw-w,B.x));B.y=h<ch?(ch-h)/2:Math.min(0,Math.max(ch-h,B.y))};
  const tf=()=>{lim();$('#bw').style.transform=`translate(${B.x}px,${B.y}px) scale(${B.z})`};
  const zoom=(f,cx=v.clientWidth/2,cy=v.clientHeight/2)=>{const z=Math.max(.25,Math.min(1.6,B.z*f)),k=z/B.z;B.x=cx-(cx-B.x)*k;B.y=cy-(cy-B.y)*k;B.z=z;tf();save()};
  const size=n=>n.k==='n'?[75,48]:[75,86];
  const lines=()=>{const g=id=>B.n.find(n=>n.id===id);let s='<defs><marker id="ar" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto-start-reverse"><path d="M0 0L9 4.5 0 9z" fill="#b3120a"/></marker></defs>',lab='';
    B.l.forEach((l,i)=>{const a=g(l.a),b=g(l.b);if(!a||!b)return;let[x1,y1,x2,y2]=[a.x+size(a)[0],a.y+size(a)[1],b.x+size(b)[0],b.y+size(b)[1]];const d=Math.hypot(x2-x1,y2-y1)||1,ux=(x2-x1)/d,uy=(y2-y1)/d,o=q=>{const[w,h]=size(q);return Math.min((w+8)/Math.max(Math.abs(ux),.01),(h+10)/Math.max(Math.abs(uy),.01))};
      const A=Math.min(o(a),d/2-4),E=Math.min(o(b),d/2-4);x1+=ux*A;y1+=uy*A;x2-=ux*E;y2-=uy*E;const rep=B.l.slice(0,i).filter(m=>(m.a===l.a&&m.b===l.b)||(m.a===l.b&&m.b===l.a)).length,nx=-uy*rep*46,ny=ux*rep*46,mx=(x1+x2)/2+nx,my=(y1+y2)/2+ny;
      s+=`<path d="M${x1} ${y1}Q${mx+nx} ${my+ny} ${x2} ${y2}" fill="none" stroke="#0005" stroke-width="5" transform="translate(3 6)"/><path d="M${x1} ${y1}Q${mx+nx} ${my+ny} ${x2} ${y2}" fill="none" stroke="#c3140a" stroke-width="4" marker-end="url(#ar)" ${l.d==='2'?'marker-start="url(#ar)"':''}/><path class="hit" data-l="${i}" d="M${x1} ${y1}Q${mx+nx} ${my+ny} ${x2} ${y2}"/>`;lab+=`<button class="lb" data-l="${i}" style="left:${mx}px;top:${my}px">${bm==='cut'?'<b>✕</b> ':''}${esc(l.t||'?')}</button>`});
    $('#bw svg').innerHTML=s;$('#labs').innerHTML=lab};
  const draw=()=>{$('#bw').innerHTML='<svg></svg>'+B.n.map(n=>{const r=((n.id.charCodeAt(0)*7+n.id.length*5)%9-4)*.7,st=`left:${n.x}px;top:${n.y}px;rotate:${r}deg`;
      if(n.k==='n')return `<div class="nd note" data-n="${n.id}" style="${st}">${esc(n.t)}</div>`;
      const p=n.k==='p'&&C.suspects.find(q=>q.id===n.id),im=p?p.img:n.k==='v'?C.victimImg:C.items[n.item].img||C.items[n.item].th,t=p?p.n:n.k==='v'?C.victim:C.items[n.item].t;
      return `<div class="nd pol" data-n="${n.id}" style="${st}"><i style="${im?`background-image:url(img/${im}.jpg)`:'background:repeating-linear-gradient(#0000 0 13px,#8a8474 13px 15px) 0 14px/100% 92px no-repeat #f3eedd'}"></i>${t}${n.k==='v'?'<span class="st t">'+(C.vTag||'Opfer')+'</span>':n.s?`<span class="st ${n.s}">${{v:'Verdächtig',e:'Entlastet',t:'Täter'}[n.s]}</span>`:''}</div>`}).join('')+'<div id="labs"></div>';lines()};
  draw();if(!B.z)fitAll();else tf();{let q=innerWidth>innerHeight;const ro=new ResizeObserver(()=>{if(!v.isConnected)return ro.disconnect();const n=innerWidth>innerHeight;if(n!==q){q=n;fitAll()}});ro.observe(v)}
  const hist=vBoard.h=vBoard.h||[];const snap=()=>{hist.push(JSON.stringify([B.n,B.l]));if(hist.length>30)hist.shift();$('#b8').disabled=false};
  const mode=m=>{bm=m;from=null;[['#b1','link','Verbinden'],['#b7','cut','Entfernen']].forEach(([q,k,t])=>{$(q).classList.toggle('on',m===k);$(q).textContent=m===k?'Fertig':t});v.classList.toggle('cut',m==='cut');v.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));lines();if(m==='link')toast('Tippt nacheinander zwei Karten an.');if(m==='cut')toast('Tippt auf Fäden, Notizen oder Beweise.')};$('#b8').disabled=!hist.length;mode('move');
  $('#b1').onclick=()=>mode(bm==='link'?'move':'link');$('#b7').onclick=()=>mode(bm==='cut'?'move':'cut');$('#b8').onclick=()=>{if(!hist.length)return;[B.n,B.l]=JSON.parse(hist.pop());$('#b8').disabled=!hist.length;save();draw();snd('pin')};$('#b4').onclick=()=>zoom(1.3);$('#b5').onclick=()=>zoom(1/1.3);$('#b6').onclick=()=>{fitAll();save()};
  const mid=()=>[(v.clientWidth/2-B.x)/B.z-75+Math.random()*60-30,(v.clientHeight/2-B.y)/B.z-50+Math.random()*60-30];
  const note=n=>dlg(`<h2>Notiz</h2><textarea class="inp" id="nt" rows="3" maxlength="90" aria-label="Notiztext">${n?esc(n.t):''}</textarea><div class="row" style="margin-top:12px"><button class="btn go" id="ns">Anpinnen</button>${n?'<button class="btn" id="nd">Löschen</button>':''}<button class="btn" data-x>Abbrechen</button></div>`,()=>{$('#ns').onclick=()=>{const t=$('#nt').value.trim();if(!t)return;snap();if(n)n.t=t;else{const[x,y]=frei(...mid());B.n.push({id:'n'+Date.now(),k:'n',x:Math.max(20,Math.min(BW-155,x)),y:Math.max(20,Math.min(BH-190,y)),t})}save();shut();draw();snd('pin')};if(n)$('#nd').onclick=()=>{del(n.id);shut()}});
  const del=id=>{snap();B.n=B.n.filter(n=>n.id!==id);B.l=B.l.filter(l=>l.a!==id&&l.b!==id);save();draw()};
  $('#b2').onclick=()=>note();$('#b3').onclick=()=>{const L=S.found.filter(i=>!B.n.some(n=>n.item===i));dlg(`<h2>Welcher Beweis?</h2><div class="opts" style="max-height:55vh;overflow:auto">${L.map(i=>`<button class="btn" data-i="${i}">${C.items[i].t}</button>`).join('')||'<p>Alle gefundenen Beweise hängen schon.</p>'}<button class="btn" data-x>Abbrechen</button></div>`,d=>d.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{shut();snap();addPin(b.dataset.i,mid());draw()}))};
  const cutL=l=>{snap();B.l=B.l.filter(q=>q!==l);save();draw();snd('pin')};
  const link=(l,isNew)=>dlg(`<h2>Verbindung</h2><p class="mut">Was verbindet die beiden?</p><div class="row" id="rl">${(C.rel||REL).map(r=>`<button class="btn sm ${l.t===r?'go':''}" data-r="${r}">${r}</button>`).join('')}</div><p style="margin:12px 0"><input class="inp" id="lt" maxlength="26" placeholder="Eigener Text" aria-label="Eigener Text" value="${esc(l.t||'')}"></p><div class="seg" id="ld"><button data-d="1" aria-pressed="${l.d!=='2'}">Ein Pfeil</button><button data-d="2" aria-pressed="${l.d==='2'}">Beide Richtungen</button></div><div class="row" style="margin-top:14px"><button class="btn go" id="ls">Faden spannen</button>${isNew?'':'<button class="btn" id="lr">Umdrehen</button><button class="btn" id="lx">Löschen</button>'}</div>`,()=>{let d=l.d||'1';$('#rl').onclick=e=>{if(e.target.dataset.r)$('#lt').value=e.target.dataset.r};$('#ld').onclick=e=>{if(e.target.dataset.d){d=e.target.dataset.d;$('#ld').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===e.target))}};
      $('#ls').onclick=()=>{snap();l.t=$('#lt').value.trim()||'?';l.d=d;if(isNew)B.l.push(l);save();shut();mode('move');draw();snd('pin')};if(!isNew){$('#lr').onclick=()=>{snap();[l.a,l.b]=[l.b,l.a];save();shut();draw()};$('#lx').onclick=()=>{cutL(l);shut()}}});
  const tapN=id=>{const n=B.n.find(q=>q.id===id);
    if(bm==='link'){if(!from){from=id;$(`[data-n="${id}"]`).classList.add('sel');return}if(from===id)return;const l={a:from,b:id,t:'',d:'1'};return link(l,true)}
    if(bm==='cut'){if(n.k==='n'||n.k==='i'){del(id);snd('pin');return}return toast('Personen bleiben hängen.')}
    if(n.k==='n')return note(n);if(n.k==='i')return dlg(`<h2>${C.items[n.item].t}</h2><div class="opts"><button class="btn go" id="q1">Beweis ansehen</button><button class="btn" id="q2">Vom Board nehmen</button></div>`,()=>{$('#q1').onclick=()=>{shut();openItem(n.item)};$('#q2').onclick=()=>{shut();del(id)}});
    if(n.k==='v')return toast(C.vTap||'Das Opfer. Nicht mehr verdächtig.');
    const p=C.suspects.find(q=>q.id===id);dlg(`<h2>${p.n}</h2><div class="opts">${[['','Neutral'],['v','Verdächtig'],['e','Entlastet'],['t','Täter']].map(([k,t])=>`<button class="btn ${n.s===k?'go':''}" data-s="${k}">${t}</button>`).join('')}<button class="btn" id="q1">Aussage lesen</button></div>`,d=>{d.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{snap();n.s=b.dataset.s;save();shut();draw();snd('pin')});$('#q1').onclick=()=>{shut();person(id)}})};
  const pts=new Map();let dr=null,pin=null;
  v.onpointerdown=e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);const lb=e.target.closest('[data-l]'),nd=e.target.closest('.nd');dr={x:e.clientX,y:e.clientY,bx:B.x,by:B.y,mv:false,lb:lb&&+lb.dataset.l,nd:nd&&nd.dataset.n};if(nd){const n=B.n.find(q=>q.id===dr.nd);dr.nx=n.x;dr.ny=n.y}v.setPointerCapture(e.pointerId);if(pts.size===2){const[a,b]=[...pts.values()];pin=Math.hypot(a[0]-b[0],a[1]-b[1]);dr.mv=true;dr.nd=null;dr.lb=null}};
  v.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),r=v.getBoundingClientRect();zoom(d/pin,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top);pin=d;return}
    if(!dr)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;if(!dr.mv&&Math.hypot(dx,dy)<7)return;dr.mv=true;if(dr.nd&&bm==='move'){if(!dr.sn){dr.sn=1;snap()}const n=B.n.find(q=>q.id===dr.nd);n.x=Math.max(20,Math.min(BW-155,dr.nx+dx/B.z));n.y=Math.max(20,Math.min(BH-190,dr.ny+dy/B.z));const el=$(`[data-n="${dr.nd}"]`);el.style.left=n.x+'px';el.style.top=n.y+'px';lines()}else if(dr.lb==null){B.x=dr.bx+dx;B.y=dr.by+dy;tf()}};
  v.onpointerup=v.onpointercancel=e=>{pts.delete(e.pointerId);if(!dr)return;const q=dr;if(!pts.size)dr=null;if(pts.size===1){dr=null;return}if(e.type==='pointercancel')return;save();if(!q.mv){if(q.lb!=null)bm==='cut'?cutL(B.l[q.lb]):link(B.l[q.lb],false);else if(q.nd)tapN(q.nd)}};
  v.onwheel=e=>{e.preventDefault();const r=v.getBoundingClientRect();zoom(e.deltaY<0?1.1:1/1.1,e.clientX-r.left,e.clientY-r.top)};
}
// freier Platz am Board, moeglichst nah an der Wunschstelle; ist alles voll, dann dort, wo es am wenigsten verdeckt
function frei(x,y){const B=S.board;let best=[1e9,x,y];for(let b=24;b<=B.H-190;b+=16)for(let a=20;a<=B.W-155;a+=16){let u=0;for(const n of B.n)u+=Math.max(0,168-Math.abs(a-n.x))*Math.max(0,222-Math.abs(b-n.y));const c=u*4+Math.hypot(a-x,b-y);if(c<best[0])best=[c,a,b]}return[best[1],best[2]]}
function addPin(item,xy){const B=S.board;if(B.n.some(n=>n.item===item))return toast('Hängt schon am Board.');if(!xy)(vBoard.h=vBoard.h||[]).push(JSON.stringify([B.n,B.l]));const [x,y]=frei(...(xy||[B.W/2,B.H/2]));B.n.push({id:'i'+item,k:'i',item,x:Math.max(20,Math.min(B.W-155,x)),y:Math.max(20,Math.min(B.H-190,y))});save();snd('pin');toast('Ans Board gepinnt.')}

/* ---------- Anklage ---------- */
function vAnk(){$('#main').onclick=null;if(S.done)return ending();const left=C.order.filter(l=>!S.solved[l]);
  if(left.length){$('#main').innerHTML=`<div class="pg"><div class="w" style="max-width:640px"><h2 style="font-size:34px;margin:10px 0 14px">Noch zu früh für eine Anklage</h2><p>${C.early||'Der Staatsanwalt winkt ab.'} Es fehlen noch Beweise: <b>${left.length} von ${C.order.length}</b> Rätseln sind offen.</p><p class="mut">Unter „Hilfe“ seht ihr, was ihr jetzt schon knacken könnt.</p></div></div>`;return}
  $('#main').innerHTML=`<div class="pg"><div class="w" style="max-width:640px"><h2 style="font-size:34px;margin:10px 0 14px">Eure Anklage</h2><p>Einigt euch auf jede Antwort. Eine falsche Anklage kostet 10 Minuten.</p><form id="af">${C.accuse.map((q,i)=>`<fieldset class="qa"><legend>${q.q}</legend>${q.o.map((o,j)=>`<label><input type="radio" id="q${i}-${j}" name="q${i}" value="${j}" ${S.acc[i]===j?'checked':''}>${o}</label>`).join('')}</fieldset>`).join('')}<button class="btn go" style="width:100%;font-size:19px">Anklage erheben</button></form></div></div>`;
  $('#af').onchange=e=>{S.acc[+e.target.name.slice(1)]=+e.target.value;save()};
  $('#af').onsubmit=e=>{e.preventDefault();if(C.accuse.some((q,i)=>S.acc[i]==null))return toast('Es fehlt noch eine Antwort.');const ok=C.accuse.filter((q,i)=>S.acc[i]===q.a).length;
    const los=()=>{if(ok===C.accuse.length){S.done=true;S.on=true;save();snd('open');if(!K)return ending();K.stop();K.duck(1);return K.film(C.kino.ende,()=>{ending();K.confetti(document.body,5000)})}S.wrong++;S.pen+=600;save();tick();snd('bad');dlg(`<h2>${C.wrongT||'Das hält vor Gericht nicht'}</h2><p><b>${ok} von ${C.accuse.length}</b> Punkten sind schlüssig. Geht die Alibis noch einmal einzeln durch.</p><button class="btn go" data-x>Weiter ermitteln</button>`)};K?K.suspense(C.kino.warte,los):los()}}
function ending(){nav();const used=S.sec+S.pen,h=Object.values(S.hints).reduce((a,b)=>a+Math.max(0,b-1),0),sc=(S.min&&used>S.min*60?1:0)+(h>2?1:0)+(h>5?1:0)+(S.wrong>12?1:0);
  $('#main').innerHTML=`<div class="pg end"><div class="w" style="max-width:680px"><img src="img/${C.endImg||C.cover}.jpg" alt="${C.endAlt||''}"><div class="big">Fall gelöst</div><p><b>${['Meisterhaft ermittelt.','Starke Teamarbeit.','Solide Arbeit.','Knapp, aber verdient.'][Math.min(3,sc)]}</b></p>${C.ending}${C.letter&&K&&C.kino.brief?`<p>${stBtn}</p>`:''}${C.letter?`<div class="paper letter">${C.letter}</div>`:''}${C.loesung?`<details class="loes"><summary>So war es wirklich</summary>${C.loesung}</details>`:''}<p>Ermittelt haben: ${Array.from({length:S.n},(_,i)=>esc(nm(i))).join(', ')}</p><div class="stats"><div><b>${Math.floor(used/60)}</b>Minuten</div><div><b>${h}</b>bezahlte Tipps</div><div><b>${S.wrong}</b>Fehlversuche</div></div><button class="btn go" id="again">Zur Startseite</button></div></div>`;tick();if(K&&C.kino.brief&&$('#vb')){const v=stimme('brief',$('#vb')),l=$('.letter');if(window.IntersectionObserver){const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();setTimeout(()=>$('#again')&&S.snd&&$('#vb')&&$('#vb').getAttribute('aria-pressed')!=='true'&&v(),500)}},{threshold:.35});o.observe(l)}}$('#again').onclick=()=>{K&&K.hush();start();ruhe()}}

/* ---------- Boot ---------- */
window.__game={get S(){return S},C,PV};
const boot=d=>{if(d&&d.on){S={...fresh(),...d};S.board=S.board||defBoard();app()}else start()};
const hot=window.claude&&window.claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>S.on&&$('#app')?S:null);
if(hot&&hot.ready)hot.ready(boot);else boot(null);
}
