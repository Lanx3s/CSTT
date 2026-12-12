/* ЗАЛ СЛАВЫ: витрина чемпионов турниров CSTT.
   Центр страницы — «пьедестал»: кубок в луче света, чемпион, итоги турнира, состав, MVP. Издания переключаются
   стрелками, клавишами ← →, свайпом или лентой турниров ниже. Внизу — зачёт титулов по командам и игрокам.
   Данные берутся из турниров (победитель, MVP, кубок) и достижений команд; ничего вводить отдельно не нужно. */
import {useState,useEffect,useRef,useMemo} from 'react';
import {html} from '../lib/html.js';
import {TR,MS,TROPH,team,player} from '../lib/data.js';
import {lang} from '../lib/i18n.js';
import {TeamLogo,PlayerPic,Flag} from '../components/common.js';

/* ---------- данные ---------- */
const endTs=o=>{const re=/(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?/g,s=String(o.d||'');let m,last=null,yr=0;while((m=re.exec(s))){last=m;if(m[3])yr=+m[3]}if(!last)return 0;return new Date(+last[3]||yr||new Date().getFullYear(),+last[2]-1,+last[1]).getTime()};
const yearOf=o=>{const m=String(o.d||'').match(/20\d\d/g);return m?m[m.length-1]:''};
const editions=()=>TR.filter(o=>o.s==='fin'&&o.winner!=null).map(o=>({o,w:team(o.winner)})).filter(e=>!e.w.tbd).sort((a,b)=>endTs(b.o)-endTs(a.o)||b.o.id-a.o.id);

const details=e=>{
  const {o,w}=e,tr=TROPH.find(x=>x.tour===o.id&&x.team===w.id);
  const roster=tr&&tr.pl.length?tr.pl.map(player).filter(Boolean):w.pl.slice(0,5);
  const mine=MS.filter(m=>m.tour===o.id&&m.st==='fin'&&m.s1!==m.s2&&(m.a===w.id||m.b===w.id)).sort((x,y)=>((x.ts||0)-(y.ts||0))||(x.id-y.id));
  const W=mine.filter(m=>(m.s1>m.s2?m.a:m.b)===w.id).length,fin=mine.filter(m=>m.stage==='Grand Final').pop()||mine[mine.length-1]||null;
  let f=null;if(fin){const sd=fin.a===w.id,op=sd?fin.b:fin.a;f={my:sd?fin.s1:fin.s2,op:sd?fin.s2:fin.s1,opp:op!=null?team(op):null,id:fin.id}}
  return {tr,roster,W,L:mine.length-W,f,prize:(tr&&tr.prize)||(o.prizes[0]&&o.prizes[0][1])||'',mvp:o.mvp!=null?player(o.mvp):null,year:yearOf(o)}};

const wins=(n,ru)=>ru?(n%10===1&&n%100!==11?'победа':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'победы':'побед'):(n===1?'win':'wins');
const money=s=>{const n=Number(String(s).replace(/[^\d.]/g,''));return isFinite(n)?n:0};

/* ---------- золотой кубок (если у турнира нет своего фото кубка) ---------- */
const Cup=({big})=>html`<svg class=${'hl-cupsvg'+(big?' big':'')} viewBox="0 0 200 270" aria-hidden="true">
<defs><linearGradient id="hg1" x1="0" x2="1"><stop offset="0" stop-color="#8a6516"/><stop offset=".22" stop-color="#f6e08b"/><stop offset=".5" stop-color="#d4af37"/><stop offset=".78" stop-color="#fff1b0"/><stop offset="1" stop-color="#8a6516"/></linearGradient>
<linearGradient id="hg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset=".5" stop-color="#d4af37"/><stop offset="1" stop-color="#7a5710"/></linearGradient>
<linearGradient id="hg3" x1="0" x2="1"><stop offset="0" stop-color="#5a0b10"/><stop offset=".5" stop-color="#d4141c"/><stop offset="1" stop-color="#5a0b10"/></linearGradient></defs>
<ellipse cx="100" cy="262" rx="70" ry="6" fill="#000" opacity=".5"/>
<path d="M56 236h88l10 18H46z" fill="url(#hg1)"/><rect x="46" y="254" width="108" height="8" rx="2" fill="url(#hg3)"/>
<path d="M88 190h24v22l8 6v18H80v-18l8-6z" fill="url(#hg1)"/><ellipse cx="100" cy="204" rx="19" ry="5" fill="url(#hg2)"/>
<path d="M44 58C6 54 6 120 54 126" fill="none" stroke="url(#hg1)" stroke-width="9" stroke-linecap="round"/><path d="M156 58c38-4 38 62-10 68" fill="none" stroke="url(#hg1)" stroke-width="9" stroke-linecap="round"/>
<path d="M38 36h124c0 70-24 126-62 142C62 162 38 106 38 36z" fill="url(#hg1)"/>
<ellipse cx="100" cy="36" rx="62" ry="10" fill="url(#hg2)"/><ellipse cx="100" cy="36" rx="52" ry="6.5" fill="#3b2a07"/>
<path d="M58 52c4 52 18 92 38 112-22-24-34-62-38-112z" fill="#fff" opacity=".35"/>
<path d="M100 74l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z" fill="url(#hg3)" stroke="#fff1b0" stroke-width="1.4"/></svg>`;
const MiniCup=()=>html`<svg class="hl-mini" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5a5 5 0 0 1-10 0z M5 4H3v2a3 3 0 0 0 3 3 M19 4h2v2a3 3 0 0 1-3 3 M12 13v4 M8 21h8 M10 17h4v4h-4z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>`;

/* ---------- эффекты: тлеющие искры + золотой салют при смене чемпиона ---------- */
const Sparks=({burst,anchor})=>{
  const cv=useRef(null),fx=useRef({burst:0});
  useEffect(()=>{
    const c=cv.current;if(!c)return;const ctx=c.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W=0,H=0,dpr=Math.min(2,devicePixelRatio||1),raf=0,ps=[],bs=[],on=true;
    const size=()=>{const r=c.parentElement.getBoundingClientRect();W=r.width;H=r.height;c.width=W*dpr;c.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)};
    const COL=['#f6e08b','#d4af37','#ffd75e','#d4141c','#fff'];
    const mk=()=>({x:Math.random()*W,y:H+Math.random()*40,r:.6+Math.random()*1.8,v:.2+Math.random()*.6,s:Math.random()*6.28,c:COL[(Math.random()*3)|0],a:.25+Math.random()*.6});
    const init=()=>{size();const n=W<700?22:46;ps=Array.from({length:n},()=>{const p=mk();p.y=Math.random()*H;return p})};
    const shoot=()=>{const a=anchor&&anchor.current,pr=c.getBoundingClientRect(),ar=a?a.getBoundingClientRect():null,ox=ar?ar.left-pr.left+ar.width/2:W/2,oy=ar?ar.top-pr.top+ar.height*.32:H/3;
      for(let i=0;i<90;i++){const an=-Math.PI/2+(Math.random()-.5)*2.4,sp=3+Math.random()*7;bs.push({x:ox,y:oy,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp,w:3+Math.random()*4,h:2+Math.random()*3,rot:Math.random()*6.28,vr:(Math.random()-.5)*.4,c:COL[(Math.random()*COL.length)|0],life:1})}};
    const step=()=>{if(!on)return;ctx.clearRect(0,0,W,H);
      for(const p of ps){p.y-=p.v;p.x+=Math.sin(p.s+=.012)*.35;if(p.y<-10){Object.assign(p,mk())}ctx.globalAlpha=p.a*(.6+.4*Math.sin(p.s*3));ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill()}
      for(let i=bs.length-1;i>=0;i--){const b=bs[i];b.vy+=.16;b.vx*=.992;b.x+=b.vx;b.y+=b.vy;b.rot+=b.vr;b.life-=.011;if(b.life<=0||b.y>H+20){bs.splice(i,1);continue}ctx.save();ctx.globalAlpha=Math.max(0,b.life);ctx.translate(b.x,b.y);ctx.rotate(b.rot);ctx.fillStyle=b.c;ctx.fillRect(-b.w/2,-b.h/2,b.w,b.h);ctx.restore()}
      ctx.globalAlpha=1;raf=requestAnimationFrame(step)};
    init();fx.current.shoot=shoot;
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>init()):null;ro&&ro.observe(c.parentElement);
    if(reduce){ctx.globalAlpha=.5;ps.forEach(p=>{ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill()})}else raf=requestAnimationFrame(step);
    return()=>{on=false;cancelAnimationFrame(raf);ro&&ro.disconnect()}},[]);
  useEffect(()=>{if(burst&&fx.current.shoot&&!matchMedia('(prefers-reduced-motion: reduce)').matches)fx.current.shoot()},[burst]);
  return html`<canvas class="hl-fx" ref=${cv} aria-hidden="true"></canvas>`};

/* ---------- страница ---------- */
export const Hall=({id})=>{
  const ru=lang==='ru',E=useMemo(editions,[]),start=Math.max(0,E.findIndex(e=>String(e.o.id)===String(id)));
  const [i,si]=useState(start),[dir,sd]=useState(1),[tick,st]=useState(0),ped=useRef(null),tl=useRef(null),tx=useRef(null);
  const go=n=>{if(!E.length)return;const k=(n+E.length)%E.length;if(k===i)return;sd(n>i||(i===E.length-1&&k===0)?1:-1);si(k);st(x=>x+1);history.replaceState(null,'','#/hall/'+E[k].o.id)};
  useEffect(()=>{const h=e=>{if(e.target&&/input|textarea|select/i.test(e.target.tagName))return;if(e.key==='ArrowLeft')go(i-1);if(e.key==='ArrowRight')go(i+1)};addEventListener('keydown',h);return()=>removeEventListener('keydown',h)},[i,E.length]);
  useEffect(()=>{const n=tl.current;if(!n)return;const a=n.querySelector('.on');if(a)n.scrollTo({left:a.offsetLeft-(n.clientWidth-a.offsetWidth)/2,behavior:'smooth'})},[i]);
  const D=useMemo(()=>E.map(details),[E]);

  /* зачёт: команды и игроки */
  const teams=useMemo(()=>{const m=new Map();E.forEach((e,k)=>{const r=m.get(e.w.id)||{w:e.w,n:0,ys:[],last:k};r.n++;if(D[k].year)r.ys.push(D[k].year);r.last=Math.min(r.last,k);m.set(e.w.id,r)});return [...m.values()].sort((a,b)=>b.n-a.n||a.last-b.last)},[E,D]);
  const players=useMemo(()=>{const m=new Map(),g=p=>m.get(p.id)||(m.set(p.id,{p,t:0,mvp:0}),m.get(p.id));E.forEach((e,k)=>{D[k].roster.forEach(p=>{g(p).t++});if(D[k].mvp)g(D[k].mvp).mvp++});return [...m.values()].filter(x=>x.t>0||x.mvp>0).sort((a,b)=>b.t-a.t||b.mvp-a.mvp||a.p.nick.localeCompare(b.p.nick)).slice(0,6)},[E,D]);
  const prize=E.reduce((s,e)=>s+money(e.o.pr),0);

  const hero=html`<header class="hl-hero"><div class="hl-orn"><i></i><b>★</b><i></i></div><h1 class="hl-title">${ru?'ЗАЛ СЛАВЫ':'HALL OF FAME'}</h1><p class="hl-lead">${ru?'Имена тех, кто побеждал на турнирах CSTT. Каждый кубок — навсегда.':'The names of those who won CSTT events. Every cup is forever.'}</p>
${E.length>0&&html`<div class="hl-kpi"><span><b>${E.length}</b>${ru?'турниров сыграно':'events won'}</span><span><b>${teams.length}</b>${ru?'чемпионов':'champions'}</span>${prize>0&&html`<span><b>$${prize.toLocaleString('en-US')}</b>${ru?'призовых разыграно':'prize money'}</span>`}</div>`}</header>`;

  if(!E.length)return html`<div class="hall"><${Sparks}/>${hero}<section class="hl-stage hl-empty"><div class="hl-ped"><div class="hl-cup"><${Cup} big=${1}/></div></div><div class="hl-info"><span class="hl-badge">${ru?'Пьедестал свободен':'The pedestal is empty'}</span><h2 class="hl-team">${ru?'Первый чемпион ещё не определён':'No champion yet'}</h2><p class="hl-lead l">${ru?'Как только завершится первый турнир, здесь появятся кубок, победитель и история победы.':'Once the first event ends, the cup, the winner and the story of the win will appear here.'}</p></div></section></div>`;

  const e=E[i],d=D[i],o=e.o,w=e.w,fl=d.f;
  const swipe={onTouchStart:ev=>{tx.current=ev.touches[0].clientX},onTouchEnd:ev=>{if(tx.current==null)return;const dx=ev.changedTouches[0].clientX-tx.current;tx.current=null;if(Math.abs(dx)>50)go(i+(dx<0?1:-1))}};
  return html`<div class="hall" style=${o.col?{'--tc':o.col}:null}>
<${Sparks} burst=${tick} anchor=${ped}/>
${hero}
<section class="hl-stage" ...${swipe} aria-live="polite">
<div class="hl-flash" key=${'f'+tick}></div>
${E.length>1&&html`<button type="button" key="al" class="hl-ar l" onClick=${()=>go(i-1)} aria-label=${ru?'Предыдущий чемпион':'Previous champion'}>‹</button><button type="button" key="ar" class="hl-ar r" onClick=${()=>go(i+1)} aria-label=${ru?'Следующий чемпион':'Next champion'}>›</button>`}
<div class=${'hl-slide '+(dir>0?'fw':'bw')} key=${'s'+i}>
<div class="hl-ped" ref=${ped}><div class="hl-beam"></div><div class="hl-cup">${o.trophy?html`<img class="hl-cupimg" src=${o.trophy} alt=""/>`:html`<${Cup} big=${1}/>`}</div><div class="hl-plate"><span>${o.n}</span><em>${d.year||''}</em></div></div>
<div class="hl-info">
<span class="hl-badge"><b>★</b>${ru?'Чемпион':'Champion'}${d.year?' · '+d.year:''}</span>
<a class="hl-tm" href=${'#/team/'+w.id}><span class="hl-med"><${TeamLogo} x=${w} s=${84}/></span><h2 class="hl-team">${w.name}</h2></a>
<a class="hl-tn" href=${'#/tournament/'+o.id}>${o.n}${o.tier?html`<em>${o.tier}</em>`:null}</a>
<div class="hl-facts">
${o.d&&html`<div><small>${ru?'Даты':'Dates'}</small><b>${o.d}</b></div>`}
${d.prize&&html`<div><small>${ru?'Награда':'Prize'}</small><b class="g">${d.prize}</b></div>`}
${o.pr&&html`<div><small>${ru?'Призовой фонд':'Prize pool'}</small><b>${o.pr}</b></div>`}
${fl&&html`<div><small>${ru?'Финал':'Final'}</small><b><a href=${'#/match/'+fl.id}>${fl.my}:${fl.op}</a>${fl.opp&&!fl.opp.tbd?html`<span class="hl-vs">${'\u00a0'+(ru?'против ':'vs ')+fl.opp.name}</span>`:null}</b></div>`}
${d.W>0&&html`<div><small>${ru?'Путь к титулу':'Road to the title'}</small><b>${d.W+' '+wins(d.W,ru)}${d.L===0?html`<span class="hl-und">${'\u00a0· '+(ru?'без поражений':'undefeated')}</span>`:' · '+d.L+' '+(ru?'пор.':'losses')}</b></div>`}
${o.loc&&html`<div><small>${ru?'Место':'Location'}</small><b>${o.loc}</b></div>`}
</div>
${d.roster.length>0&&html`<div class="hl-ros"><small>${ru?'Состав-победитель':'Winning roster'}</small><div>${d.roster.map(p=>html`<a class="hl-pl" key=${p.id} href=${'#/player/'+p.id}><span class="hl-ph"><${PlayerPic} p=${p}/></span><b><${Flag} x=${p}/>${p.nick}</b></a>`)}</div></div>`}
${d.mvp&&html`<a class="hl-mvp" href=${'#/player/'+d.mvp.id}><span class="hl-ph"><${PlayerPic} p=${d.mvp}/></span><span><small>MVP ${ru?'турнира':'of the event'}</small><b><${Flag} x=${d.mvp}/>${d.mvp.nick}</b></span></a>`}
</div></div>
${E.length>1&&html`<div class="hl-dots" role="tablist">${E.map((x,k)=>html`<button type="button" key=${x.o.id} class=${k===i?'on':''} onClick=${()=>go(k)} aria-label=${x.o.n}></button>`)}</div>`}
</section>
${E.length>1&&html`<nav class="hl-tl" ref=${tl} aria-label=${ru?'Все чемпионы':'All champions'}>${E.map((x,k)=>html`<button type="button" key=${x.o.id} class=${'hl-ti'+(k===i?' on':'')} onClick=${()=>go(k)}><small>${D[k].year||'—'}</small><b>${x.o.n}</b><span><${TeamLogo} x=${x.w} s=${18}/>${x.w.tag||x.w.name}</span></button>`)}</nav>`}
<div class="hl-two">
<section class="hl-box"><h3>${ru?'Зачёт титулов · команды':'Titles · teams'}</h3><ol class="hl-lb">${teams.map((x,k)=>html`<li key=${x.w.id} class=${'r'+(k+1)}><span class="hl-rk">${k+1}</span><a href=${'#/team/'+x.w.id}><${TeamLogo} x=${x.w} s=${30}/><b>${x.w.name}</b></a><span class="hl-cups" title=${x.ys.join(', ')}>${x.n<=6?Array.from({length:x.n},(_,j)=>html`<${MiniCup} key=${j}/>`):html`<${MiniCup}/><b>×${x.n}</b>`}</span></li>`)}</ol></section>
<section class="hl-box"><h3>${ru?'Зачёт титулов · игроки':'Titles · players'}</h3><ol class="hl-lb">${players.map((x,k)=>html`<li key=${x.p.id} class=${'r'+(k+1)}><span class="hl-rk">${k+1}</span><a href=${'#/player/'+x.p.id}><span class="hl-ph s"><${PlayerPic} p=${x.p}/></span><b>${x.p.nick}</b>${x.mvp>0&&html`<em class="hl-mv">MVP ×${x.mvp}</em>`}</a><span class="hl-cups">${x.t>0?(x.t<=6?Array.from({length:x.t},(_,j)=>html`<${MiniCup} key=${j}/>`):html`<${MiniCup}/><b>×${x.t}</b>`):null}</span></li>`)}</ol></section>
</div></div>`};
