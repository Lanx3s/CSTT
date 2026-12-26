/* ЗАЛ СЛАВЫ: витрина чемпионов турниров CSTT.
   Центр страницы — «пьедестал»: кубок в луче света, чемпион, итоги турнира, состав, MVP. Издания переключаются
   стрелками, клавишами ← →, свайпом или лентой турниров ниже. Внизу — зачёт титулов по командам и игрокам.
   Данные берутся из турниров (победитель, MVP, кубок) и достижений команд; ничего вводить отдельно не нужно. */
import {useState,useEffect,useRef,useMemo} from 'react';
import {html} from '../lib/html.js';
import {TR,MS,TROPH,PL,team,player} from '../lib/data.js';
import {sb} from '../lib/supabase.js';
import {useAuth} from '../lib/auth.js';
import {lang} from '../lib/i18n.js';
import {TeamLogo,PlayerPic,Flag} from '../components/common.js';

/* ---------- данные ---------- */
const endTs=o=>{const re=/(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?/g,s=String(o.d||'');let m,last=null,yr=0;while((m=re.exec(s))){last=m;if(m[3])yr=+m[3]}if(!last)return 0;return new Date(+last[3]||yr||new Date().getFullYear(),+last[2]-1,+last[1]).getTime()};
export const yearOf=o=>{const m=String(o.d||'').match(/20\d\d/g);return m?m[m.length-1]:''};
export const editions=()=>TR.filter(o=>o.s==='fin'&&o.winner!=null).map(o=>({o,w:team(o.winner)})).filter(e=>!e.w.tbd).sort((a,b)=>endTs(b.o)-endTs(a.o)||b.o.id-a.o.id);

export const details=e=>{
  const {o,w}=e,tr=TROPH.find(x=>x.tour===o.id&&x.team===w.id);
  const ids=a=>(a||[]).map(player).filter(Boolean);
  const roster=tr&&tr.pl.length?ids(tr.pl):w.pl.slice(0,5),subs=tr&&(tr.pl.length||tr.subs.length)?ids(tr.subs):(w.subs||[]).slice(0,3);
  const coach=(tr&&tr.coach)||w.coach||'';
  const mine=MS.filter(m=>m.tour===o.id&&m.st==='fin'&&m.s1!==m.s2&&(m.a===w.id||m.b===w.id)).sort((x,y)=>((x.ts||0)-(y.ts||0))||(x.id-y.id));
  const W=mine.filter(m=>(m.s1>m.s2?m.a:m.b)===w.id).length,fin=mine.filter(m=>m.stage==='Grand Final').pop()||mine[mine.length-1]||null;
  let f=null;if(fin){const sd=fin.a===w.id,op=sd?fin.b:fin.a;f={my:sd?fin.s1:fin.s2,op:sd?fin.s2:fin.s1,opp:op!=null?team(op):null,id:fin.id}}
  return {tr,roster,subs,coach,W,L:mine.length-W,f,prize:(tr&&tr.prize)||(o.prizes[0]&&o.prizes[0][1])||'',mvp:o.mvp!=null?player(o.mvp):null,year:(tr&&tr.year&&String(tr.year).trim())||yearOf(o)}};

const wins=(n,ru)=>ru?(n%10===1&&n%100!==11?'победа':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'победы':'побед'):(n===1?'win':'wins');
const money=s=>{const n=Number(String(s).replace(/[^\d.]/g,''));return isFinite(n)?n:0};

/* ---------- золотой кубок (если у турнира нет своего фото кубка) ---------- */
export const Cup=({big})=>html`<svg class=${'hl-cupsvg'+(big?' big':'')} viewBox="0 0 200 270" aria-hidden="true">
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

/* ---------- редактор чемпионского состава (только администратор): основа, запасные, тренер ---------- */
const SquadEditor=({e,d,onDone})=>{
  const ru=lang==='ru',[m,sm]=useState(d.roster.map(p=>p.id)),[sb2,ssb]=useState(d.subs.map(p=>p.id)),[co,sco]=useState(d.coach||''),[bg,sbg]=useState((d.tr&&d.tr.bg)||''),[yr,syr]=useState(d.year||''),[add,sad]=useState(''),[bz,sbz]=useState(false),[err,se]=useState('');
  const P=id=>player(id),all=[...PL].sort((a,b)=>a.nick.localeCompare(b.nick)),used=new Set([...m,...sb2]);
  const chip=(id,grp)=>{const p=P(id);return p?html`<span class="se-c" key=${id}><${PlayerPic} p=${p}/><b>${p.nick}</b><button type="button" title=${grp==='m'?'В запасные':'В основу'} onClick=${()=>{if(grp==='m'){sm(m.filter(x=>x!==id));ssb([...sb2,id])}else{ssb(sb2.filter(x=>x!==id));sm([...m,id])}}}>${grp==='m'?'↓':'↑'}</button><button type="button" title="Убрать" onClick=${()=>{grp==='m'?sm(m.filter(x=>x!==id)):ssb(sb2.filter(x=>x!==id))}}>×</button></span>`:null};
  const save=async()=>{
    sbz(true);se('');const o={pl:m.join(', ')||null,subs:sb2.join(', ')||null,coach:co.trim()||null,year:yr.trim()||null};
    let r;if(d.tr)r=await sb.from('trophies').update(o).eq('id',d.tr.id).select().maybeSingle();
    else r=await sb.from('trophies').insert({team:e.w.id,tour:e.o.id,title:e.o.n,place:ru?'1 место':'1st place',...o}).select().maybeSingle();
    sbz(false);
    if(r.error)return se(r.error.message+(/column|schema/i.test(r.error.message)?' — выполните обновлённый supabase/schema.sql':''));
    if(d.tr){d.tr.pl=[...m];d.tr.subs=[...sb2];d.tr.coach=co.trim();d.tr.year=yr.trim()}else if(r.data)TROPH.push({id:r.data.id,team:e.w.id,tour:e.o.id,title:e.o.n,place:'1',year:yr.trim(),prize:'',img:null,pl:[...m],subs:[...sb2],coach:co.trim(),bg:bg.trim()});
    onDone()};
  return html`<div class="se"><div class="se-h"><b>${ru?'Чемпионский состав':'Champion squad'}</b><span>${e.w.name} · ${e.o.n}</span></div>
<div class="se-g"><small>${ru?'Основной состав':'Main roster'}</small><div class="se-r">${m.map(id=>chip(id,'m'))}${!m.length&&html`<i>${ru?'пусто':'empty'}</i>`}</div></div>
<div class="se-g"><small>${ru?'Запасные':'Substitutes'}</small><div class="se-r">${sb2.map(id=>chip(id,'s'))}${!sb2.length&&html`<i>${ru?'пусто':'empty'}</i>`}</div></div>
<div class="se-f"><select value=${add} onChange=${ev=>sad(ev.target.value)}><option value="">${ru?'Добавить игрока…':'Add player…'}</option>${all.filter(p=>!used.has(p.id)).map(p=>html`<option key=${p.id} value=${p.id}>${p.nick}${p.team!=null?' · '+team(p.team).tag:''}</option>`)}</select>
<button type="button" disabled=${!add} onClick=${()=>{sm([...m,+add]);sad('')}}>${ru?'В основу':'To main'}</button><button type="button" disabled=${!add} onClick=${()=>{ssb([...sb2,+add]);sad('')}}>${ru?'В запас':'To subs'}</button></div>
<label class="se-co"><small>${ru?'Год на фоне и во вкладке':'Year in the background and tab'}</small><input maxLength="8" placeholder=${ru?'Например: 2026':'e.g. 2026'} value=${yr} onInput=${ev=>syr(ev.target.value)}/></label>
<label class="se-co"><small>${ru?'Тренер':'Coach'}</small><input maxLength="40" placeholder=${ru?'Никнейм или имя тренера':'Coach nickname or name'} value=${co} onInput=${ev=>sco(ev.target.value)}/></label>
<label class="se-co"><small>${ru?'Год (или слово) на заднем плане':'Background year (or word)'}</small><input maxLength="12" placeholder=${d.year||'2026'} value=${bg} onInput=${ev=>sbg(ev.target.value)}/></label>
${err&&html`<div class="se-e">${err}</div>`}
<div class="se-b"><button type="button" class="p" disabled=${bz} onClick=${save}>${bz?'…':ru?'Сохранить':'Save'}</button><button type="button" disabled=${bz} onClick=${()=>onDone(1)}>${ru?'Отмена':'Cancel'}</button></div></div>`};

/* ---------- страница ---------- */
export const Hall=({id})=>{
  const ru=lang==='ru',au=useAuth(),canEdit=!!(sb&&au.admin),E=useMemo(editions,[]),start=Math.max(0,E.findIndex(e=>String(e.o.id)===String(id)));
  const [i,si]=useState(start),[dir,sd]=useState(1),[tick,st]=useState(0),[ver,sv]=useState(0),[ed,sed]=useState(false),ped=useRef(null),tl=useRef(null),tx=useRef(null);
  const go=n=>{if(!E.length)return;const k=(n+E.length)%E.length;if(k===i)return;sd(n>i||(i===E.length-1&&k===0)?1:-1);si(k);st(x=>x+1);sed(false);history.replaceState(null,'','#/hall/'+E[k].o.id)};
  useEffect(()=>{const h=e=>{if(e.target&&/input|textarea|select/i.test(e.target.tagName))return;if(e.key==='ArrowLeft')go(i-1);if(e.key==='ArrowRight')go(i+1)};addEventListener('keydown',h);return()=>removeEventListener('keydown',h)},[i,E.length]);
  useEffect(()=>{const n=tl.current;if(!n)return;const a=n.querySelector('.on');if(a)n.scrollTo({left:a.offsetLeft-(n.clientWidth-a.offsetWidth)/2,behavior:'smooth'})},[i]);
  const D=useMemo(()=>E.map(details),[E,ver]);

  const teams=useMemo(()=>{const m=new Map();E.forEach((e,k)=>{const r=m.get(e.w.id)||{w:e.w,n:0,ys:[],last:k};r.n++;if(D[k].year)r.ys.push(D[k].year);r.last=Math.min(r.last,k);m.set(e.w.id,r)});return [...m.values()].sort((a,b)=>b.n-a.n||a.last-b.last)},[E,D]);
  const players=useMemo(()=>{const m=new Map(),g=p=>m.get(p.id)||(m.set(p.id,{p,t:0,mvp:0}),m.get(p.id));E.forEach((e,k)=>{D[k].roster.forEach(p=>{g(p).t++});if(D[k].mvp)g(D[k].mvp).mvp++});return [...m.values()].filter(x=>x.t>0||x.mvp>0).sort((a,b)=>b.t-a.t||b.mvp-a.mvp||a.p.nick.localeCompare(b.p.nick)).slice(0,3)},[E,D]);
  const prize=E.reduce((s,e)=>s+money(e.o.pr),0);
  const head=html`<header class="hl-top"><div><span class="hl-kick"><b>★</b> CSTT</span><h1 class="hl-title">${ru?'Зал славы':'Hall of Fame'}</h1></div>${E.length>0&&html`<p class="hl-meta"><span><b>${E.length}</b> ${ru?'турниров':'events'}</span><span><b>${teams.length}</b> ${ru?'чемпионов':'champions'}</span>${prize>0&&html`<span><b>$${prize.toLocaleString('en-US')}</b> ${ru?'призовых':'prize money'}</span>`}</p>`}</header>`;

  if(!E.length)return html`<div class="hall"><div class="hl-bg"></div><${Sparks}/><div class="hl-in">${head}<section class="hl-stage hl-empty"><div class="hl-ped"><div class="hl-cup"><${Cup} big=${1}/></div></div><div class="hl-info"><span class="hl-badge">${ru?'Пьедестал свободен':'The pedestal is empty'}</span><h2 class="hl-team">${ru?'Первый чемпион ещё не определён':'No champion yet'}</h2><p class="hl-lead">${ru?'Как только завершится первый турнир, здесь появятся кубок, победитель и состав.':'Once the first event ends, the cup, the winner and the squad will appear here.'}</p></div></section></div></div>`;

  const e=E[i],d=D[i],o=e.o,w=e.w,fl=d.f,swipe={onTouchStart:ev=>{tx.current=ev.touches[0].clientX},onTouchEnd:ev=>{if(tx.current==null)return;const dx=ev.changedTouches[0].clientX-tx.current;tx.current=null;if(Math.abs(dx)>50)go(i+(dx<0?1:-1))}};
  const facts=[o.d&&[ru?'Даты':'Dates',o.d],d.prize&&[ru?'Награда':'Prize',d.prize,'g'],!d.prize&&o.pr&&[ru?'Призовой фонд':'Prize pool',o.pr],fl&&[ru?'Финал':'Final',html`<span><a href=${'#/match/'+fl.id}>${fl.my}:${fl.op}</a>${fl.opp&&!fl.opp.tbd?html`<span class="hl-vs">${'\u00a0'+(ru?'против ':'vs ')+fl.opp.name}</span>`:null}</span>`],d.W>0&&[ru?'Путь':'Road',d.W+' '+wins(d.W,ru)+(d.L===0?' · '+(ru?'без поражений':'undefeated'):' · '+d.L+' '+(ru?'пор.':'losses')),d.L===0?'r':'']].filter(Boolean);
  return html`<div class="hall" style=${o.col?{'--tc':o.col}:null}>
<div class="hl-bg" aria-hidden="true"><i class="hl-yr" key=${'y'+i}>${d.bgyear||''}</i><i class="hl-glow a"></i><i class="hl-glow b"></i><i class="hl-slash"></i></div>
<${Sparks} burst=${tick} anchor=${ped}/>
<div class="hl-in" ...${swipe}>
${head}
${E.length>1&&html`<div class="hl-tabs"><nav ref=${tl} aria-label=${ru?'Все чемпионы':'All champions'}>${E.map((x,k)=>html`<button type="button" key=${x.o.id} class=${k===i?'on':''} onClick=${()=>go(k)}><small>${D[k].year||'—'}</small><b>${x.o.n}</b></button>`)}</nav><div class="hl-nv"><button type="button" onClick=${()=>go(i-1)} aria-label=${ru?'Предыдущий':'Previous'}>‹</button><span>${String(i+1).padStart(2,'0')}<em>/${String(E.length).padStart(2,'0')}</em></span><button type="button" onClick=${()=>go(i+1)} aria-label=${ru?'Следующий':'Next'}>›</button></div></div>`}
<section class="hl-stage" aria-live="polite"><div class="hl-flash" key=${'f'+tick}></div>
<div class=${'hl-slide '+(dir>0?'fw':'bw')} key=${'s'+i}>
<div class="hl-ped" ref=${ped}><div class="hl-beam"></div><div class="hl-cup">${o.trophy?html`<img class="hl-cupimg" src=${o.trophy} alt=""/>`:html`<${Cup} big=${1}/>`}</div><div class="hl-plate"><span>${o.n}</span></div></div>
<div class="hl-info">
<span class="hl-badge"><b>★</b>${ru?'Чемпион':'Champion'}${d.year?' · '+d.year:''}</span>
<a class="hl-tm" href=${'#/team/'+w.id}><span class="hl-med"><${TeamLogo} x=${w} s=${84}/></span><h2 class="hl-team">${w.name}</h2></a>
<a class="hl-tn" href=${'#/tournament/'+o.id}>${o.n}${o.tier?html`<em>${o.tier}</em>`:null}</a>
<div class="hl-facts">${facts.map((f,k)=>html`<div key=${k} class=${f[2]||''}><small>${f[0]}</small><b>${f[1]}</b></div>`)}</div>
${ed?html`<${SquadEditor} key=${'e'+o.id} e=${e} d=${d} onDone=${c=>{sed(false);if(!c)sv(x=>x+1)}}/>`:html`<div class="hl-sq">
${d.roster.length>0&&html`<div class="hl-rs"><div class="hl-sqh"><small>${ru?'Состав-победитель':'Winning roster'}</small>${canEdit&&html`<button type="button" class="hl-edit" onClick=${()=>sed(true)}>✎ ${ru?'Редактировать состав':'Edit squad'}</button>`}</div><div class="hl-main">${d.roster.map(p=>html`<a class="hl-pc" key=${p.id} href=${'#/player/'+p.id}><span class="hl-pcp"><${PlayerPic} p=${p}/></span><span class="hl-pcn"><${Flag} x=${p}/>${p.nick}</span>${p.role&&html`<small>${p.role}</small>`}</a>`)}</div></div>`}
${!d.roster.length&&canEdit&&html`<div class="hl-sqh"><small>${ru?'Состав не указан':'No squad set'}</small><button type="button" class="hl-edit" onClick=${()=>sed(true)}>✎ ${ru?'Указать состав':'Set squad'}</button></div>`}
${(d.subs.length>0||d.coach)&&html`<div class="hl-bn">${d.subs.length>0&&html`<div><small>${ru?'Запасные':'Substitutes'}</small><div class="hl-sb">${d.subs.map(p=>html`<a class="hl-pl" key=${p.id} href=${'#/player/'+p.id}><span class="hl-ph"><${PlayerPic} p=${p}/></span><b>${p.nick}</b></a>`)}</div></div>`}${d.coach&&html`<div><small>${ru?'Тренер':'Coach'}</small><div class="hl-co"><span>🎙</span><b>${d.coach}</b></div></div>`}</div>`}
${d.mvp&&html`<a class="hl-mvp" href=${'#/player/'+d.mvp.id}><span class="hl-ph"><${PlayerPic} p=${d.mvp}/></span><span><small>MVP ${ru?'турнира':'of the event'}</small><b><${Flag} x=${d.mvp}/>${d.mvp.nick}</b></span></a>`}</div>`}
</div></div></section>
<section class="hl-rank"><div><small>${ru?'Больше всего титулов · команды':'Most titles · teams'}</small><ol>${teams.slice(0,3).map((x,k)=>html`<li key=${x.w.id} class=${'r'+(k+1)}><span class="hl-rk">${k+1}</span><a href=${'#/team/'+x.w.id}><${TeamLogo} x=${x.w} s=${24}/><b>${x.w.name}</b></a><span class="hl-cups" title=${x.ys.join(', ')}>${x.n<=5?Array.from({length:x.n},(_,j)=>html`<${MiniCup} key=${j}/>`):html`<span class="hl-xn"><${MiniCup}/><b>×${x.n}</b></span>`}</span></li>`)}</ol></div>
<div><small>${ru?'Больше всего титулов · игроки':'Most titles · players'}</small><ol>${players.map((x,k)=>html`<li key=${x.p.id} class=${'r'+(k+1)}><span class="hl-rk">${k+1}</span><a href=${'#/player/'+x.p.id}><span class="hl-ph s"><${PlayerPic} p=${x.p}/></span><b>${x.p.nick}</b>${x.mvp>0&&html`<em class="hl-mv">MVP ×${x.mvp}</em>`}</a><span class="hl-cups">${x.t>0?(x.t<=5?Array.from({length:x.t},(_,j)=>html`<${MiniCup} key=${j}/>`):html`<span class="hl-xn"><${MiniCup}/><b>×${x.t}</b></span>`):null}</span></li>`)}</ol></div></section>
</div></div>`};
