/* ===== Движок анимаций сайта =====
   Работает поверх готовой разметки: частицы на фоне, появление блоков при прокрутке,
   полоса прогресса, параллакс героя и волна при нажатии на кнопки.
   Эффектов при наведении на игроков, логотипы и турниры намеренно нет.
   Всё отключается при prefers-reduced-motion. */
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* что плавно проявляется при появлении в окне */
const RV='.bx,.mrow,.fsm,.fbig,.evhero,.tcard,.rcard,.nrow,.nmini,.card,.tcd,.pcd,.pcard,.mcard,.bm,.rk1,.tp1,.ev1,.aw,.gf2,.hw,.regbtn,.adbn,.ach1,.tr1,.fr,.frow,.spl,.mtile,.vc,.grp,.gsl,.swb,.sw5-b,.stt,.thd,.mhd,.pf-h,.prof2,.post .pbody>*,.pgrid>*,.tbl tbody tr,.rkr,.pr,.cmp-r,.lu2-p,.hero-chip,.sec,.pnav a,.orgban,.auth,.fm>*,.sup-l,.sup-c,.wnr,.crumb,.tabs,.toolbar,.pills,.empty,.hex';
const RIP='button.b,.btn,a.b,.burger,.tabs button,.pills button,.regbtn';

let started=false;
export const initFx=()=>{
  if(started)return;started=true;
  const root=document.documentElement;
  if(reduce()){root.dataset.fx='off';return}
  root.dataset.fx='on';

  /* ---------- фон ---------- */
  const bg=document.createElement('div');bg.className='fxbg';bg.setAttribute('aria-hidden','true');
  bg.innerHTML='<i class="lines"></i><canvas></canvas>';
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
      cx.globalAlpha=p.a*(p.y/H*.7+.1);cx.fillStyle=rc;cx.fillRect(p.x,p.y,p.r*1.4,p.r*1.4)}
    requestAnimationFrame(tick)}
  requestAnimationFrame(tick);

  /* ---------- прогресс прокрутки ---------- */
  const prog=()=>{const h=root.scrollHeight-innerHeight;bar.style.transform=`scaleX(${h>0?Math.min(1,scrollY/h):0})`};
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
      el.dataset.rv='';io.observe(el)}
  };
  let q=new Set(),sched=0;
  const flush=()=>{sched=0;const a=[...q];q=new Set();a.forEach(n=>n.isConnected&&scan(n))};
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1)q.add(n);if(!sched&&q.size)sched=requestAnimationFrame(flush)})
    .observe(document.getElementById('root'),{childList:true,subtree:true});
  scan(document.getElementById('root'));

  const near=(t,sel)=>t&&t.closest?t.closest(sel):null;
  /* ---------- параллакс персонажа на главной ---------- */
  let last=null,qd=false;
  const onMove=()=>{qd=false;const h=document.querySelector('.hero');if(!h||!last)return;
    h.style.setProperty('--px',((last.clientX/innerWidth)*2-1).toFixed(3));h.style.setProperty('--py',((last.clientY/innerHeight)*2-1).toFixed(3))};
  addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;last=e;if(!qd){qd=true;requestAnimationFrame(onMove)}},{passive:true});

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
