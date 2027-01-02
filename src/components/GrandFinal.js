/* Плашка гранд-финала на главной. Все параметры — в lib/gfcfg.js, настраиваются в админке */
import {useState,useEffect} from 'react';
import {html} from '../lib/html.js';
import {MS,SITE,team,tour,rosterFor,refreshMatch} from '../lib/data.js';
import {t} from '../lib/i18n.js';
import {byTime} from '../lib/calc.js';
import {parseGf,gfGet} from '../lib/gfcfg.js';
import {TeamLogo} from './common.js';

/* идущий или ближайший финал; keep — сколько часов после начала держать уже сыгранный */
export const grandFinal=(keep=0)=>{
  const all=MS.filter(m=>m.stage==='Grand Final'&&m.a!=null&&m.b!=null);
  const c=all.filter(m=>m.st!=='fin'&&(tour(m.tour)||{}).s!=='fin');
  const now=c.find(m=>m.st==='live')||c.sort(byTime)[0];
  if(now||!keep)return now||null;
  /* даты в матчах без года: «31.12», открытое в январе, считается будущим — возвращаем на год назад */
  const age=m=>{const a=Date.now()-m.ts;return a<-864e5?a+365*864e5:a};
  return all.filter(m=>m.st==='fin'&&m.ts&&age(m)<keep*36e5).sort((x,y)=>age(x)-age(y))[0]||null};

/* точки для стороны side. v: 'w' взял, 'l' отдал, 'now' идёт, 'e' не сыграна; r — раунды этой команды на карте (из тех же данных, что на странице матча), live — карта ещё идёт */
export const seriesDots=(m,side,count,scheme)=>{
  const n=count==='auto'?(m.bo||3):+count,need=Math.ceil(n/2),other=side==='a'?'b':'a';
  const done=(m.maps||[]).filter(x=>x.a!=null&&x.b!=null&&!x.live&&+x.a!==+x.b),cur=(m.maps||[]).find(x=>x.live&&x.a!=null&&x.b!=null);
  let seq=done.map(x=>({win:+x.a>+x.b?'a':'b',x}));
  const wa=seq.filter(y=>y.win==='a').length,wb=seq.length-wa;
  if(m.s1||m.s2){
    /* карты внесены не все: недостающие победы добавляем без счёта; если карты противоречат общему счёту — показываем только победы, порядок тогда условный */
    const add=(k,w)=>Array.from({length:k},()=>({win:w,x:null}));
    if(wa<=m.s1&&wb<=m.s2)seq=[...seq,...add(m.s1-wa,'a'),...add(m.s2-wb,'b')];
    else seq=[...add(m.s1,'a'),...add(m.s2,'b')]}
  if(scheme==='wins'){const mine=seq.filter(y=>y.win===side);return Array.from({length:need},(_,i)=>mine[i]?{v:'w',r:mine[i].x?mine[i].x[side]:null}:{v:'e',r:null})}
  const over=Math.max(m.s1,m.s2)>=Math.ceil((m.bo||3)/2);
  return Array.from({length:n},(_,i)=>{const y=seq[i];
    if(y)return {v:y.win===other?'l':'w',r:y.x?y.x[side]:null};
    return m.st==='live'&&i===seq.length&&!over?{v:'now',r:cur?cur[side]:null,live:true}:{v:'e',r:null}})};

const px=v=>v+'px';
/* на светлом цвете команды белый текст не читается */
const ink=c=>{const m=/^#([0-9a-f]{6})$/i.exec(c||'');if(!m)return '#fff';const n=parseInt(m[1],16);return (n>>16)*.299+((n>>8)&255)*.587+(n&255)*.114>165?'#111':'#fff'};
const Sil=({col})=>html`<svg class="gf3-sil" viewBox="0 0 100 150" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><g fill=${col} stroke="#0009" strokeWidth="2"><path d="M50 14c-16 0-25 12-25 29 0 11 4 21 11 27l-2 10C15 86 5 97 3 120v40h94v-40c-2-23-12-34-31-40l-2-10c7-6 11-16 11-27 0-17-9-29-25-29z"/></g></svg>`;

export const GfView=({m,cfg,edit,sel})=>{
  const g=k=>gfGet(cfg,k),A=team(m.a),B=team(m.b),o=tour(m.tour),live=m.st==='live';
  const obj=k=>({'data-o':k,'data-sel':edit&&sel===k?'1':null});
  const mv=k=>({'--x':px(g(k+'.x')),'--y':px(g(k+'.y'))});
  const color=(k,prop='color')=>g(k)?{[prop]:g(k)}:{};

  const logoEl=(T,k)=>{if(!g(k+'.show'))return null;const s=Math.round(g('box.h')*g(k+'.size')/100);
    return html`<span class="gf3-bgl" style=${{...mv(k),'--ls':px(s),'--lsm':px(Math.round((g('players.mh')+20)*g(k+'.size')/105)),opacity:g(k+'.op')/100}}><span class="gf3-lg" ...${obj(k)} style=${{rotate:g(k+'.rot')+'deg',filter:g(k+'.gray')?'grayscale(1)':null}}>${g(k+'.img')?html`<img src=${g(k+'.img')} alt="" draggable="false"/>`:html`<${TeamLogo} x=${T} s=${s}/>`}</span></span>`};

  /* выступ за командой и волна по центру — фигуры фона */
  const slabEl=k=>{if(!g(k+'.show'))return null;const top=g(k+'.top');
    return html`<span class="gf3-slab" ...${obj(k)} style=${{'--sw':g(k+'.w'),'--t':top+'%','--i':Math.max(0,Math.min(100,top-g(k+'.rise')))+'%',opacity:g(k+'.op')/100,...(g(k+'.color')?{'--sc':g(k+'.color')}:{})}}></span>`};
  const back=()=>html`<div class="gf3-bg" aria-hidden="true">${g('box.flag')>0&&html`<i class="gf3-flag" style=${{opacity:g('box.flag')/100,...(g('box.fc')?{'--fc':g('box.fc')}:{})}}></i>`}${g('box.glow')>0&&html`<i class="gf3-glow" style=${{opacity:g('box.glow')/100}}></i>`}${g('wave.show')&&html`<div class="gf3-wave" style=${{...mv('wave'),...(g('wave.color')?{'--wc':g('wave.color')}:{})}}>
<svg class="gf3-wbody" viewBox="0 0 1000 300" preserveAspectRatio="none" style=${{opacity:g('wave.op')/100}}><path d="M360 340C470 292 545 232 650 198C760 164 880 172 1040 120L1040 208C900 246 780 222 690 250C610 276 575 318 545 345Z"/></svg>
<svg class="gf3-wedge" viewBox="0 0 1000 300" preserveAspectRatio="none" style=${{opacity:g('wave.hl')/100}}><path d="M360 338C470 290 545 230 650 196C760 162 880 170 1040 118"/></svg></div>`}</div>`;

  const players=(T,side)=>{if(!g('players.show'))return null;
    const R=side==='b',list=rosterFor(m,side).slice(0,g('players.count')).filter(p=>edit||!g('p'+p.id+'.hide'));
    const n=list.length;if(!n)return null;
    const ov=g('players.overlap')/100,order=g('players.order');
    /* рамка получает пропорции самого широкого фото пятёрки, чтобы бока не обрезались */
    const fitW=e=>{const im=e.currentTarget,box=im.closest('.gf3-pl'),r=im.naturalWidth/im.naturalHeight;
      if(r&&r>(+box.dataset.ar||0)){box.dataset.ar=r;box.style.setProperty('--ar',Math.min(r,1.2))}};
    return html`<div class="gf3-pl" style=${{'--n1':Math.max(1,n-1),'--gaps':n-1,'--ov':ov,'--x':px(g(R?'players.rx':'players.lx')),'--y':px(g(R?'players.ry':'players.ly'))}}>${list.map((p,i)=>{
      const q='p'+p.id+'.',z=order==='center'?(R?n-i:i):order==='edge'?(R?i:n-i):10-Math.round(Math.abs(i-(n-1)/2)*2),src=g(q+'img')||p.photo,flip=g(q+'flip')!==(R&&g('players.mirror'));
      return html`<div class=${'gf3-p'+(g(q+'hide')?' is-off':'')} key=${p.id} style=${{'--i':i,'--s':g(q+'s')/100,'--x':px(g(q+'x')),'--y':px(g(q+'y')),zIndex:z+1+g(q+'z')*20}}>
<span class="gf3-ph" ...${obj('p:'+p.id)} style=${{transform:flip?'scaleX(-1)':null}}>${src?html`<img src=${src} alt=${p.nick} draggable="false" onLoad=${fitW}/>`:html`<${Sil} col=${T.col||'#4f4f50'}/>`}</span>
${g('nicks.show')&&html`<span class="gf3-nk">${p.nick}</span>`}</div>`})}</div>`};

  const side=(T,k,R)=>{const n='name'+k,on=g(n+'.show'),top=g(n+'.pos')==='top',size=g(n+'.size'),plate=g(n+'.style')==='plate',bg=g(n+'.bg')||T.col||'#4f4f50';
    return html`<div class=${'gf3-side'+(R?' gf3-r':' gf3-l')} style=${{'--np':px(on&&!top?Math.round(size*2)+10:0)}}>${slabEl('slab'+k)}${logoEl(T,'logo'+k)}${players(T,R?'b':'a')}
${on&&html`<div class=${'gf3-nm '+(plate?'is-plate':'is-text')+(top?' is-top':'')} ...${obj(n)} style=${{...mv(n),'--nsz':px(size),'--len':Math.max(6,T.name.length),'--tc':bg,color:g(n+'.color')||(plate?ink(bg):'var(--tx)')}}><span>${T.name}</span></div>`}</div>`};

  /* столбик (или строка) точек со счётом с внешней стороны */
  const tally=s=>html`<span class=${'gf3-tl gf3-t'+s}>${g('dots.num')&&html`<b style=${{fontSize:px(g('dots.nsize')),...color('dots.ncolor')}}>${s==='a'?m.s1:m.s2}</b>`}<span class="gf3-dg">${seriesDots(m,s,g('dots.count'),g('dots.scheme')).map((d,i)=>html`<span class="gf3-d" key=${i}><i class=${'is-'+d.v}></i>${g('dots.rounds')&&html`<span class=${'gf3-rs is-'+d.v+(d.live?' is-run':'')} style=${{fontSize:px(g('dots.rsize')),...color('dots.rcolor')}}>${d.r!=null&&(!d.live||g('dots.rlive'))?d.r:''}</span>`}</span>`)}</span></span>`;
  const dcls=' is-'+g('dots.dir')+' is-'+g('dots.shape')+(g('dots.glow')?' is-glow':'')+(g('dots.rpos')==='out'?' is-out':'');
  const dotsOn=g('dots.show')&&(m.st!=='up'||g('dots.up')),sides=dotsOn&&g('dots.place')==='sides';
  const flank=s=>html`<div class=${'gf3-dots gf3-mv is-flank'+dcls} ...${obj('dots')} data-mirror=${s==='b'?'1':null} style=${{'--x':px((s==='b'?-1:1)*g('dots.x')),'--y':px(g('dots.y'))}}>${tally(s)}</div>`;
  const time=g('when.stime')?(m.tm||(g('when.sdate')&&m.d?'':'VS')):'',date=g('when.sdate')?m.d:'';
  /* во время матча крупно — счёт идущей карты (между картами — счёт серии), после матча — счёт серии */
  const run=(m.maps||[]).find(x=>x.live&&x.a!=null&&x.b!=null),onair=live&&g('when.badge'),done=m.st==='fin';
  const big=onair?(run?run.a+':'+run.b:m.s1+':'+m.s2):done?m.s1+':'+m.s2:time,under=onair?'':date;
  const when=g('when.show')&&html`<div class="gf3-mv gf3-whw" ...${obj('when')} style=${mv('when')}>${onair&&html`<div class="gf3-live">LIVE</div>`}<div class=${'gf3-when is-'+(onair?'col':g('when.layout'))}>${big&&html`<b style=${{fontSize:px(g('when.size')),...color('when.color')}}>${big}</b>`}${under&&html`<span style=${{fontSize:px(g('when.dsize')),...color('when.dcolor')}}>${under}</span>`}</div></div>`;
  const title=g('title.text')||t('Grand Final'),ev=g('tour.text')||(o&&o.n);
  const nk=g('nicks.show')?Math.round(g('nicks.size')*1.9):0;
  const root={'--h':px(g('box.h')),'--cw':px(g('box.cw')),'--cg':px(g('box.gap')),'--line':px(g('box.line')),'--bw':px(g('box.bw')),'--rad3':px(g('box.rad')),'--tint':g('box.tint')+'%',
    '--ca':A.col||'#b3261e','--cb':B.col||'#2a6df4','--phd':px(g('players.h')),'--phm':px(g('players.mh')),'--pad':px(g('players.pad')),'--pgap':px(g('players.space')),'--bot':px(g('players.bottom')),
    '--fade':(100-g('players.fade'))+'%','--nk':px(nk),'--nks':px(g('nicks.size')),'--dw':g('dots.win'),...(g('dots.loss')?{'--dl':g('dots.loss')}:{}),'--ds':px(g('dots.size')),'--dgap':px(g('dots.gap')),
    '--bgc':g('box.bg'),'--bg2':g('box.bg2'),'--sp':g('box.split')+'%',...(g('box.lc')?{'--lc':g('box.lc')}:{}),...(g('box.bc')?{'--bc':g('box.bc')}:{}),...(g('dots.empty')?{'--de':g('dots.empty')}:{}),...(g('nicks.color')?{'--nkc':g('nicks.color')}:{})};
  const cls='gf3'+(edit?' is-edit':'')+(g('players.shadow')?' is-shadow':'')+(g('players.gray')?' is-gray':'');
  return html`<section class=${cls} style=${root} aria-label=${title+': '+A.name+' — '+B.name}>
<div class="gf3-in">${back()}${side(A,'L')}
<div class="gf3-c"><div class="gf3-stack">
${g('tour.show')&&ev&&html`<div class="gf3-ev gf3-mv" ...${obj('tour')} style=${{...mv('tour'),'--es':px(g('tour.size')),'--esm':px(g('tour.msize')),...color('tour.color')}}>${ev}</div>`}
${g('title.show')&&html`<div class="gf3-title gf3-mv" ...${obj('title')} style=${{...mv('title'),'--ts':px(g('title.size')),'--tsm':px(g('title.msize')),letterSpacing:g('title.ls')/100+'em',marginRight:-g('title.ls')/100+'em',fontWeight:g('title.w'),textTransform:g('title.up')?'uppercase':'none',...color('title.color')}}>${title}</div>`}
<div class="gf3-mid" style=${sides?{columnGap:px(g('dots.split'))}:null}>${sides&&flank('a')}<div class="gf3-core">
${when}
${dotsOn&&!sides&&html`<div class=${'gf3-dots gf3-mv'+dcls} ...${obj('dots')} style=${{...mv('dots'),gap:px(g('dots.split'))}} role="img" aria-label=${'Счёт по картам '+m.s1+':'+m.s2}>${tally('a')}${g('dots.sep')&&html`<em></em>`}${tally('b')}</div>`}
</div>${sides&&flank('b')}</div>
${g('bo.show')&&html`<div class="gf3-bo gf3-mv" ...${obj('bo')} style=${{...mv('bo'),fontSize:px(g('bo.size')),...color('bo.color')}}>BO${m.bo}</div>`}
</div></div>
${side(B,'R',true)}</div>
${!edit&&html`<a class="gf3-hit" href=${'#/match/'+m.id} aria-label=${A.name+' — '+B.name}></a>`}</section>`};

export const GrandFinal=()=>{
  const cfg=parseGf(SITE.gf),m=SITE.s_gf==='0'?null:grandFinal(gfGet(cfg,'box.keep')),[,tick]=useState(0);
  const id=m?m.id:0,watch=!!m&&m.st!=='fin'&&(m.st==='live'||m.ai>0);
  /* пока финал идёт, точки обновляются сами раз в 15 секунд */
  useEffect(()=>{if(!watch)return;let on=true;const i=setInterval(async()=>{if(!document.hidden&&await refreshMatch(id)&&on)tick(x=>x+1)},15000);return()=>{on=false;clearInterval(i)}},[id,watch]);
  return m?html`<${GfView} m=${m} cfg=${cfg}/>`:null};
