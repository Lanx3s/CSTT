/* ===== Движок анимаций сайта =====
   Ничего не знает о React и данных: работает поверх готовой DOM-разметки.
   • фон: северное сияние, зерно, летящие искры, прогресс прокрутки
   • появление блоков при прокрутке (data-rv) с «лесенкой»
   • наклон карточек за курсором, блик, магнитные кнопки, волна при клике
   • полоса прокрутки сверху, параллакс героя на главной
   Все эффекты отключаются при prefers-reduced-motion. Состояние хранится
   в data-атрибутах, поэтому React его не затирает при перерисовке. */

const fine=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* что плавно проявляется при появлении в окне */
const RV='.bx,.mrow,.fsm,.fbig,.evhero,.tcard,.rcard,.nrow,.nmini,.card,.tcd,.pcd,.pcard,.mcard,.bm,.rk1,.tp1,.ev1,.aw,.gf2,.hw,.regbtn,.adbn,.ach1,.tr1,.fr,.frow,.spl,.mtile,.vc,.grp,.gsl,.swb,.sw5-b,.stt,.thd,.mhd,.pf-h,.prof2,.post .pbody>*,.pgrid>*,.tbl tbody tr,.rkr,.pr,.cmp-r,.lu2-p,.hero-chip,.sec,.pnav a,.orgban,.auth,.fm>*,.sup-l,.sup-c,.wnr,.crumb,.tabs,.toolbar,.pills,.empty,.hex';
/* что наклоняется за курсором (только небольшие карточки) */
const TILT='.fx-none';
const MAG='.fx-none';
const RIP='.fx-none';

let started=false;
export const initFx=()=>{
  if(started)return;started=true;
  const root=document.documentElement;
  if(reduce()){root.dataset.fx='off';return}
  root.dataset.fx='on';

  /* ---------- фон ---------- */
  const bg=document.createElement('div');bg.className='fxbg';bg.setAttribute('aria-hidden','true');
  bg.innerHTML='<i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="grid"></i><i class="grain"></i><canvas></canvas>';
  document.body.prepend(bg);
  const bar=document.createElement('div');bar.className='fxbar';document.body.appendChild(bar);

  /* искры */
  const cv=bg.querySelector('canvas'),cx=cv.getContext('2d');let W=0,H=0,dpr=1;const P=[];
  const size=()=>{dpr=Math.min(2,devicePixelRatio||1);W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px'};
  size();addEventListener('resize',size);
  const mk=(init)=>({x:Math.random()*W,y:init?Math.random()*H:H+20,r:(Math.random()*1.8+.5)*dpr,v:(Math.random()*.35+.12)*dpr,d:(Math.random()-.5)*.25*dpr,a:Math.random()*.5+.15,t:Math.random()*6.28});
  const N=innerWidth<760?22:46;for(let i=0;i<N;i++)P.push(mk(true));
  let run=true;document.addEventListener('visibilitychange',()=>{run=!document.hidden;if(run)requestAnimationFrame(tick)});
  const col=()=>getComputedStyle(root).getPropertyValue('--r').trim()||'#ff2b3d';let rc=col(),rcT=0;
  function tick(t){
    if(!run)return;
    if(t-rcT>2000){rc=col();rcT=t}
    cx.clearRect(0,0,W,H);
    for(const p of P){p.y-=p.v;p.x+=p.d+Math.sin(p.t+=.012)*.25*dpr;if(p.y<-20){Object.assign(p,mk(false))}
      cx.globalAlpha=p.a*(p.y/H*.9+.1);cx.fillStyle=rc;cx.shadowColor=rc;cx.shadowBlur=8*dpr;cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.283);cx.fill()}
    requestAnimationFrame(tick)}
  requestAnimationFrame(tick);

  /* ---------- прогресс прокрутки ---------- */
  const prog=()=>{const h=root.scrollHeight-innerHeight;bar.style.transform=`scaleX(${h>0?Math.min(1,scrollY/h):0})`;root.style.setProperty('--sy',String(Math.min(scrollY,900)))};
  addEventListener('scroll',prog,{passive:true});prog();

  /* ---------- появление при прокрутке ---------- */
  const io=new IntersectionObserver(es=>{
    let k=0;
    for(const e of es){if(!e.isIntersecting)continue;const el=e.target;io.unobserve(el);
      el.style.setProperty('--d',Math.min(k++,14)*55+'ms');el.dataset.rv='in'}
  },{rootMargin:'0px 0px -5% 0px',threshold:0});
  const seen=new WeakSet();
  const scan=(node)=>{
    const list=node.nodeType===1?[...(node.matches&&node.matches(RV)?[node]:[]),...node.querySelectorAll(RV)]:[];
    for(const el of list){if(seen.has(el)||el.closest('.adm,.fxbg'))continue;seen.add(el);
      const r=el.getBoundingClientRect();
      el.dataset.rv='';io.observe(el)}
  };
  let q=new Set(),sched=0;
  const flush=()=>{sched=0;const a=[...q];q=new Set();a.forEach(n=>n.isConnected&&scan(n))};
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1)q.add(n);if(!sched&&q.size)sched=requestAnimationFrame(flush)})
    .observe(document.getElementById('root'),{childList:true,subtree:true});
  scan(document.getElementById('root'));

  /* ---------- указатель: наклон, магнит ---------- */
  const near=(t,sel)=>t&&t.closest?t.closest(sel):null;
  let tiltEl=null,magEl=null;
  const reset=el=>{if(!el)return;el.style.removeProperty('--rx');el.style.removeProperty('--ry');el.removeAttribute('data-tilt')};
  const resetMag=el=>{if(!el)return;el.style.removeProperty('--tx');el.style.removeProperty('--ty')};
  const heroPar=(x,y)=>{const h=document.querySelector('.hero');if(!h)return;h.style.setProperty('--px',((x/innerWidth)*2-1).toFixed(3));h.style.setProperty('--py',((y/innerHeight)*2-1).toFixed(3))};
  let last=null,qd=false;
  const onMove=()=>{qd=false;const ev=last;if(!ev)return;const t=ev.target;
    const tl=near(t,TILT);
    if(tiltEl&&tiltEl!==tl){reset(tiltEl);tiltEl=null}
    if(tl&&!tl.closest('.adm')){const r=tl.getBoundingClientRect(),px=(ev.clientX-r.left)/r.width-.5,py=(ev.clientY-r.top)/r.height-.5,m=r.width>520?2.2:6;
      tl.style.setProperty('--rx',(-py*m).toFixed(2)+'deg');tl.style.setProperty('--ry',(px*m).toFixed(2)+'deg');tl.dataset.tilt='1';tiltEl=tl}
    const mg=near(t,MAG);
    if(magEl&&magEl!==mg){resetMag(magEl);magEl=null}
    if(mg){const r=mg.getBoundingClientRect(),dx=ev.clientX-(r.left+r.width/2),dy=ev.clientY-(r.top+r.height/2);
      mg.style.setProperty('--tx',(dx*.18).toFixed(1)+'px');mg.style.setProperty('--ty',(dy*.28).toFixed(1)+'px');magEl=mg}
    heroPar(ev.clientX,ev.clientY)};
  addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;
    last=e;if(!qd){qd=true;requestAnimationFrame(onMove)}},{passive:true});
  document.addEventListener('pointerleave',()=>{reset(tiltEl);resetMag(magEl);tiltEl=magEl=null},true);
  document.addEventListener('pointerout',e=>{if(tiltEl&&!tiltEl.contains(e.relatedTarget)){reset(tiltEl);tiltEl=null}if(magEl&&!magEl.contains(e.relatedTarget)){resetMag(magEl);magEl=null}},true);

  /* ---------- волна при нажатии ---------- */
  document.addEventListener('pointerdown',e=>{
    const el=near(e.target,RIP);if(!el||el.disabled||el.closest('.adm'))return;
    const r=el.getBoundingClientRect(),d=Math.max(r.width,r.height)*2.2,s=document.createElement('span');
    s.className='rip';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
    el.appendChild(s);setTimeout(()=>s.remove(),750)});
};

/* ---------- счётчик «от нуля до значения» для React-компонентов ---------- */
export const countTo=(el,to,ms=1400)=>{
  if(!el)return;if(reduce()||!isFinite(to)){el.textContent=String(to);return}
  const t0=performance.now(),ease=x=>1-Math.pow(1-x,4);
  const step=t=>{const k=Math.min(1,(t-t0)/ms);el.textContent=String(Math.round(to*ease(k)));if(k<1)requestAnimationFrame(step)};
  requestAnimationFrame(step)};
/* Эффекты: мягкий снег с глубиной, салют и 3D-кубок (three.js подгружается только на странице итогов) */
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const loop=(c,draw)=>{const g=c.getContext('2d');let W,H,f,last=performance.now();
  const size=()=>{const d=Math.min(devicePixelRatio||1,2);W=c.clientWidth;H=c.clientHeight;c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0)};
  const run=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;g.clearRect(0,0,W,H);draw(g,W,H,dt,t/1000);f=requestAnimationFrame(run)};
  size();addEventListener('resize',size);f=requestAnimationFrame(run);
  return()=>{cancelAnimationFrame(f);removeEventListener('resize',size)}};
export const snow=c=>{if(calm())return;
  const s=document.createElement('canvas');s.width=s.height=32;const x=s.getContext('2d'),r=x.createRadialGradient(16,16,0,16,16,16);
  r.addColorStop(0,'#fff');r.addColorStop(.35,'#dcebffaa');r.addColorStop(1,'#dcebff00');x.fillStyle=r;x.fillRect(0,0,32,32);
  const P=Array.from({length:innerWidth<700?70:160},()=>({x:Math.random(),y:Math.random(),z:Math.random()**2,p:Math.random()*6}));
  return loop(c,(g,W,H,dt,t)=>{const wind=Math.sin(t*.13)*14;P.forEach(p=>{
    p.y+=dt*(18+p.z*55)/H;p.x+=dt*(wind*(.3+p.z)+Math.sin(t*.7+p.p)*8)/W;if(p.y>1.02){p.y=-.02;p.x=Math.random()}p.x=(p.x+1)%1;
    const d=2+p.z*7;g.globalAlpha=.18+(1-p.z)*.28;g.drawImage(s,p.x*W,p.y*H,d,d)})})};
export const fireworks=c=>{let P=[];const boom=()=>{const w=c.clientWidth,h=c.clientHeight;
    [0,1,2,3].forEach(n=>setTimeout(()=>{const x=w*(.12+Math.random()*.76),y=h*(.15+Math.random()*.4),col=['#ffd791','#ff4433','#bcd8ff','#fff'][n];
      for(let i=0;i<90;i++){const a=Math.random()*6.283,v=40+Math.random()*190;P.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1.6,col})}},n*260))};
  const stop=loop(c,(g,W,H,dt)=>{g.globalCompositeOperation='lighter';P=P.filter(p=>(p.l-=dt)>0);P.forEach(p=>{p.vx*=.975;p.vy=p.vy*.975+70*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    g.globalAlpha=Math.min(1,p.l);g.strokeStyle=p.col;g.lineWidth=1.6;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*.07,p.y-p.vy*.07);g.stroke()})});
  return {boom,stop}};
export const trophy=el=>{let dead=false,end=()=>{};
  Promise.all([import('three'),import('three/examples/jsm/environments/RoomEnvironment.js')]).then(([T,{RoomEnvironment}])=>{if(dead)return;
    const R=new T.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=T.ACESFilmicToneMapping;el.appendChild(R.domElement);
    const S=new T.Scene(),C=new T.PerspectiveCamera(32,1,.1,100),pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
    const gold=new T.MeshStandardMaterial({color:0xd9a84e,metalness:1,roughness:.22,side:T.DoubleSide}),dark=new T.MeshStandardMaterial({color:0x14141a,metalness:.8,roughness:.3});
    const G=new T.Group(),add=(geo,m,y=0)=>{const o=new T.Mesh(geo,m);o.position.y=y;G.add(o);return o};
    add(new T.LatheGeometry([[0,-.55],[.5,-.52],[.46,-.42],[.14,-.3],[.1,.15],[.2,.24],[.1,.33],[.55,.55],[.82,1],[.9,1.55],[.96,1.6],[.9,1.64],[.82,1.55],[.74,1.05],[.48,.66],[0,.52]].map(p=>new T.Vector2(...p)),96),gold);
    [-1,1].forEach(k=>{const h=add(new T.TorusGeometry(.38,.055,20,64,Math.PI*1.25),gold,1.12);h.position.x=k*.88;h.rotation.z=k>0?-Math.PI*.62:Math.PI*.37});
    add(new T.CylinderGeometry(.62,.72,.5,8),dark,-.82);add(new T.CylinderGeometry(.74,.74,.06,8),gold,-1.1);S.add(G);
    const rim=new T.PointLight(0xff2a1f,40),cool=new T.PointLight(0x5b8cff,30);rim.position.set(-3,1,-1);cool.position.set(3,2,-1);S.add(rim,cool);
    const n=500,a=new Float32Array(n*3);for(let i=0;i<n*3;i++)a[i]=(Math.random()-.5)*8;const bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(a,3));
    const dust=new T.Points(bg,new T.PointsMaterial({color:0xffd791,size:.022,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false}));S.add(dust);
    let mx=0,my=0,f;const mv=e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5};
    const size=()=>{const w=el.clientWidth,h=el.clientHeight;R.setSize(w,h);C.aspect=w/h;C.position.z=w/h<.8?9:7;C.updateProjectionMatrix()};
    const run=t=>{G.rotation.y=calm()?.5:t*.00035+mx;G.position.y=calm()?-.2:-.2+Math.sin(t*.001)*.06;dust.rotation.y=t*.00004;C.position.x+=(mx*1.2-C.position.x)*.04;C.position.y+=(.6-my-C.position.y)*.04;C.lookAt(0,.2,0);R.render(S,C);f=requestAnimationFrame(run)};
    size();addEventListener('resize',size);addEventListener('pointermove',mv);f=requestAnimationFrame(run);
    end=()=>{cancelAnimationFrame(f);removeEventListener('resize',size);removeEventListener('pointermove',mv);S.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});pm.dispose();R.dispose();R.forceContextLoss();R.domElement.remove()};
  }).catch(e=>console.warn('3D недоступно',e));
  return()=>{dead=true;end()}};
/* Объёмный новогодний декор: хвоя, стеклянные шары, гирлянда. Координаты в пикселях экрана */
export const decor3d=(el,parts={},size=1)=>{let dead=false,end=()=>{};
  Promise.all([import('three'),import('three/examples/jsm/environments/RoomEnvironment.js')]).then(([T,{RoomEnvironment}])=>{if(dead)return;
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,R=new T.WebGLRenderer({antialias:true,alpha:true}),H=Math.round(300*size);
  R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=T.ACESFilmicToneMapping;el.appendChild(R.domElement);
  const S=new T.Scene(),C=new T.OrthographicCamera(-1,1,1,-1,1,3000),pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.03).texture;S.environmentIntensity=.55;
  const sun=new T.DirectionalLight(0xfff0dd,1.6);sun.position.set(-1,1,2);S.add(sun);
  const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'#ffffff66');gr.addColorStop(1,'#fff0');g.fillStyle=gr;g.fillRect(0,0,64,64);const glowTex=new T.CanvasTexture(cv);
  const needle=new T.ConeGeometry(1.1,1,4);needle.translate(0,.5,0);
  const green=new T.MeshStandardMaterial({roughness:.65}),bark=new T.MeshStandardMaterial({color:0x2b1b10,roughness:1}),wire=new T.MeshStandardMaterial({color:0x0c1a10,roughness:.8}),gold=new T.MeshStandardMaterial({color:0xd8ab55,metalness:1,roughness:.3});
  let root,balls=[],lights=[];
  const V=(x,y,z=0)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a),UP=V(0,1,0);
  const tube=(c,r,m)=>root.add(new T.Mesh(new T.TubeGeometry(c,60,r,6),m));
  const needles=(curve,n,len)=>{const M=new T.InstancedMesh(needle,green,n),o=new T.Object3D(),col=new T.Color();
    for(let i=0;i<n;i++){const t=Math.random(),p=curve.getPoint(t),d=curve.getTangent(t),side=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).cross(d).normalize();
      o.position.copy(p);o.quaternion.setFromUnitVectors(UP,side.add(d.multiplyScalar(.9)).normalize());o.scale.set(1,len*rnd(.6,1.1)*(1-t*.35),1);o.updateMatrix();M.setMatrixAt(i,o.matrix);
      M.setColorAt(i,Math.random()<.07?col.set(0xcfe0e6):col.setHSL(rnd(.34,.4),rnd(.35,.55),rnd(.09,.22)))}root.add(M)};
  const branch=(x,y,k,s)=>{[[260,-40,0],[190,-120,20],[110,-175,-20],[330,-5,-30]].forEach(([dx,dy,z])=>{
    const c=new T.QuadraticBezierCurve3(V(x,y),V(x+k*dx*.55*s,y+dy*.2*s,z),V(x+k*dx*s,y+dy*s,z));tube(c,3*s,bark);needles(c,700,30*s);
    for(let i=1;i<6;i++){const t=i/6.5,p=c.getPoint(t),q=p.clone().add(V(k*rnd(30,80)*s,(i%2?1:-1)*rnd(20,55)*s,rnd(-30,30)));const tw=new T.LineCurve3(p,q);tube(tw,1.4*s,bark);needles(tw,170,24*s)}})};
  const ball=(x,y,len,r,color,rough)=>{const G=new T.Group();G.position.set(x,y,30);
    const t=new T.Mesh(new T.CylinderGeometry(.6,.6,len,4),gold);t.position.y=-len/2;
    const b=new T.Mesh(new T.SphereGeometry(r,48,32),new T.MeshPhysicalMaterial({color,metalness:.85,roughness:rough,clearcoat:1,clearcoatRoughness:.05}));b.position.y=-len-r;
    const cap=new T.Mesh(new T.CylinderGeometry(r*.24,r*.27,r*.3,16),gold);cap.position.y=-len;
    G.add(t,b,cap);root.add(G);balls.push({G,x,a:0,v:rnd(-.3,.3)})};
  const garland=W=>{const n=Math.max(2,Math.round(W/320)),step=W/n;
    for(let i=0;i<n;i++){const x=-W/2+i*step,c=new T.QuadraticBezierCurve3(V(x,H/2-4),V(x+step/2,H/2-46),V(x+step,H/2-4));tube(c,1.4,wire);
      for(let j=1;j<8;j++){const p=c.getPoint(j/8),col=[0xffb04a,0xff5a3c,0xffd68a][j%3];
        const b=new T.Mesh(new T.SphereGeometry(4.5,16,12),new T.MeshBasicMaterial({color:col}));b.scale.y=1.7;b.position.set(p.x,p.y-9,0);
        const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col,blending:T.AdditiveBlending,depthWrite:false}));sp.position.copy(b.position);
        const cap=new T.Mesh(new T.CylinderGeometry(3,3,5,8),wire);cap.position.set(p.x,p.y-1,0);root.add(b,cap,sp);lights.push({sp,p:rnd(0,6)})}}};
  const free=()=>root&&root.traverse(o=>{if(o.geometry&&o.geometry!==needle&&!o.isSprite)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()});
  const build=()=>{const W=el.clientWidth;free();root&&S.remove(root);root=new T.Group();S.add(root);balls=[];lights=[];
    R.setSize(W,H);C.left=-W/2;C.right=W/2;C.top=H/2;C.bottom=-H/2;C.position.z=1000;C.updateProjectionMatrix();
    const s=Math.max(.42,Math.min(.9,W/1550))*size,top=H/2,L=-W/2,Rt=W/2;parts.lights&&garland(W);if(parts.branches){branch(L-10,top-8,1,s);branch(Rt+10,top-8,-1,s)};
    parts.balls&&[[40,70,26,0x8e0f14,.12],[105,35,20,0xc99a45,.22],[170,55,17,0xb9c4cc,.35],[235,20,13,0x8e0f14,.1]].forEach(([dx,len,r,c,q])=>{
      ball(L+dx*s,top-8,len*s*.5+6,r*s,c,q);ball(Rt-dx*s,top-8,(95-len)*s*.5+8,r*s,c,q)})};
  let mx=1e9,f,last=0;const sc=()=>{el.style.opacity=scrollY>60?0:''};addEventListener('scroll',sc,{passive:true});sc();const mv=e=>{mx=e.clientY<H?e.clientX-el.clientWidth/2:1e9};
  const run=t=>{f=requestAnimationFrame(run);if(t-last<32||document.hidden)return;const dt=Math.min(.05,(t-last)/1000);last=t;
    balls.forEach(b=>{if(Math.abs(mx-b.x)<35)b.v+=(b.x>mx?1:-1)*dt*4;b.v+=(-b.a*9+Math.sin(t*.001+b.x)*.12)*dt;b.v*=.985;b.a+=b.v*dt;b.G.rotation.z=b.a});
    lights.forEach(l=>{const k=.75+Math.sin(t*.0022+l.p)*.25;l.sp.scale.setScalar(46*k);l.sp.material.opacity=k});R.render(S,C)};
  build();addEventListener('resize',build);addEventListener('pointermove',mv);
  if(calm){lights.forEach(l=>l.sp.scale.setScalar(40));R.render(S,C)}else f=requestAnimationFrame(run);
  end=()=>{cancelAnimationFrame(f);removeEventListener('resize',build);removeEventListener('scroll',sc);removeEventListener('pointermove',mv);free();pm.dispose();R.dispose();R.forceContextLoss();R.domElement.remove()};
  }).catch(e=>console.warn('декор недоступен',e));
  return()=>{dead=true;end()}};

/* парящие 3D-объекты на фоне шоу итогов */
export const objects3d=(el,kind='mix',count=26,accent='#d7191f')=>{let dead=false,end=()=>{};
  Promise.all([import('three'),import('three/examples/jsm/environments/RoomEnvironment.js')]).then(([T,{RoomEnvironment}])=>{if(dead)return;
    const still=matchMedia('(prefers-reduced-motion:reduce)').matches,R=new T.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.toneMapping=T.ACESFilmicToneMapping;el.appendChild(R.domElement);
    const S=new T.Scene(),C=new T.PerspectiveCamera(45,1,.1,100),pm=new T.PMREMGenerator(R);C.position.z=14;S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
    const M=c=>new T.MeshStandardMaterial({color:c,metalness:.9,roughness:.22}),mats=[M(accent),M(0xd8a94f),M(0xc5ced8)];
    const star=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.22:.5;star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
    const geo={box:new T.BoxGeometry(.7,.7,.7),rx:new T.BoxGeometry(.73,.73,.12),ry:new T.BoxGeometry(.12,.73,.73),ball:new T.SphereGeometry(.42,32,24),star:new T.ExtrudeGeometry(star,{depth:.14,bevelSize:.04,bevelThickness:.05}),cry:new T.OctahedronGeometry(.5),disc:new T.CylinderGeometry(.42,.42,.09,40),rim:new T.TorusGeometry(.42,.06,12,48)};
    const make={gifts:(g,m,m2)=>g.add(new T.Mesh(geo.box,m),new T.Mesh(geo.rx,m2),new T.Mesh(geo.ry,m2)),balls:(g,m)=>g.add(new T.Mesh(geo.ball,m)),stars:(g,m)=>g.add(new T.Mesh(geo.star,m)),crystals:(g,m)=>{const o=new T.Mesh(geo.cry,m);o.scale.y=1.5;g.add(o)},medals:(g,m,m2)=>{const d=new T.Mesh(geo.disc,m);d.rotation.x=Math.PI/2;g.add(d,new T.Mesh(geo.rim,m2))}},keys=Object.keys(make);
    const items=Array.from({length:count},(_,i)=>{const g=new T.Group();make[kind==='mix'?keys[i%keys.length]:kind]?.(g,mats[i%3],mats[(i+1)%3]);
      const side=i%2?1:-1;g.position.set(side*(5+Math.random()*7),Math.random()*16-8,Math.random()*7-5);g.rotation.set(Math.random()*6,Math.random()*6,0);S.add(g);return {g,v:.3+Math.random()*.6,side,x:Math.abs(g.position.x)}});
    let f,last=performance.now(),mx=0;const mv=e=>{mx=e.clientX/innerWidth-.5};
    const size=()=>{const w=el.clientWidth,h=el.clientHeight;R.setSize(w,h);C.aspect=w/h;C.updateProjectionMatrix()};
    const run=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;items.forEach(o=>{o.g.position.y+=o.v*dt;if(o.g.position.y>8.5)o.g.position.y=-8.5;o.g.position.x=o.side*o.x*Math.min(1,C.aspect/1.7);o.g.rotation.x+=dt*o.v*.6;o.g.rotation.y+=dt*o.v});C.position.x+=(mx*2-C.position.x)*.03;R.render(S,C);if(!still)f=requestAnimationFrame(run)};
    size();addEventListener('resize',size);addEventListener('pointermove',mv);f=requestAnimationFrame(run);
    end=()=>{cancelAnimationFrame(f);removeEventListener('resize',size);removeEventListener('pointermove',mv);Object.values(geo).forEach(o=>o.dispose());mats.forEach(o=>o.dispose());pm.dispose();R.dispose();R.forceContextLoss();R.domElement.remove()};
  }).catch(e=>console.warn('объекты недоступны',e));
  return()=>{dead=true;end()}};
