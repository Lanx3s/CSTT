/* ===== Движок анимаций сайта =====
   Ничего не знает о React и данных: работает поверх готовой DOM-разметки.
   • фон: северное сияние, зерно, летящие искры, свечение за курсором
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
const TILT='.fsm,.fbig,.tcard,.rcard,.regbtn,.evhero,.pcd,.mcard,.card,.aw,.gf2,.hero-chip,.tcd,.adbn,.mtile,.spl,.pcard';
/* что подсвечивается пятном под курсором */
const GLOW='.bx,.mrow,.fsm,.fbig,.evhero,.tcard,.rcard,.nrow,.nmini,.card,.tcd,.pcd,.pcard,.mcard,.bm,.rk1,.tp1,.ev1,.aw,.gf2,.hw,.regbtn,.tk,.spl,.mtile,.thd,.hero-chip,.stt,.post,.auth';
const MAG='.btn,.regbtn .ic,.hero-cta a,.burger,.lang button,.sup-ic,.totop';
const RIP='button,.btn,.b,.hnav a,.regbtn,.spl,.tabs a,.pills a,a.ghost,.hero-cta a,.sup-ic,.rs';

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
  const glow=document.createElement('div');glow.className='fxcur';document.body.appendChild(glow);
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

  /* ---------- курсор, прогресс прокрутки ---------- */
  let mx=innerWidth/2,my=innerHeight/2,gx=mx,gy=my,raf=0;
  const hasFine=fine();
  if(!hasFine)glow.style.display='none';
  const loop=()=>{gx+=(mx-gx)*.16;gy+=(my-gy)*.16;glow.style.transform=`translate3d(${gx}px,${gy}px,0)`;raf=requestAnimationFrame(loop)};
  if(hasFine)raf=requestAnimationFrame(loop);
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

  /* ---------- указатель: блик, наклон, магнит ---------- */
  const near=(t,sel)=>t&&t.closest?t.closest(sel):null;
  let tiltEl=null,magEl=null;
  const reset=el=>{if(!el)return;el.style.removeProperty('--rx');el.style.removeProperty('--ry');el.removeAttribute('data-tilt')};
  const resetMag=el=>{if(!el)return;el.style.removeProperty('--tx');el.style.removeProperty('--ty')};
  const heroPar=(x,y)=>{const h=document.querySelector('.hero');if(!h)return;h.style.setProperty('--px',((x/innerWidth)*2-1).toFixed(3));h.style.setProperty('--py',((y/innerHeight)*2-1).toFixed(3))};
  let last=null,qd=false;
  const onMove=()=>{qd=false;const ev=last;if(!ev)return;const t=ev.target;
    const g=near(t,GLOW);if(g){const r=g.getBoundingClientRect();g.style.setProperty('--mx',(ev.clientX-r.left)+'px');g.style.setProperty('--my',(ev.clientY-r.top)+'px')}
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
    mx=e.clientX;my=e.clientY;last=e;if(!qd){qd=true;requestAnimationFrame(onMove)}},{passive:true});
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
