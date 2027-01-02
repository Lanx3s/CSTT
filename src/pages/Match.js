import {Countdown} from '../components/Countdown.js';
import {parseMh,useLogoColor,mhCss} from '../lib/matchhead.js';
import {useState} from 'react';
import {Comments} from '../components/Comments.js';
import {html,F} from '../lib/html.js';
import {MS,PS,PM,TR,team,tour,player,SITE,extSrc} from '../lib/data.js';
import {mapRating,roundsOf} from '../lib/agg.js';
import {t,L,lang} from '../lib/i18n.js';
import {Compare} from '../components/Fx.js';
import {Lineups,MatchInfo} from '../components/Extra.js';
import {MapCompare} from '../components/MapCompare.js';
import {mapKey} from '../lib/mapcmp.js';
import {winner,h2h,byRecent,byTime,f2} from '../lib/calc.js';
import {Box,Empty,TeamLogo,Flag,Bm,Rt,mapBg,flagSrc,MapTile,TourLogo,Chip,Row,PlayerPic,Tabs,FlowRows} from '../components/common.js';

const Side=({id,right,sc,cl,show={}})=>{const T=team(id),inner=html`<${F}>${show.slogo!==false&&html`<span class="mt-lg"><${TeamLogo} x=${T} s=${show.logo||92}/></span>`}${show.sname!==false&&html`<b class="nm" title=${T.name}>${T.name}</b>`}${sc!=null?html`<b class=${'hx-sc '+(cl||'')}>${sc}</b>`:html`<b class="hx-sc ph">\u00a0</b>`}<span class="sb">${show.sflag!==false&&html`<${Flag} x=${T}/>`}${show.srank!==false&&T.rank?html`<em>#${T.rank}</em>`:html`<em>\u00a0</em>`}</span><//>`;
  return T.tbd?html`<div class=${'mteam '+(right?'r':'')}>${inner}</div>`:html`<a class=${'mteam '+(right?'r':'')} href=${'#/team/'+T.id}>${inner}</a>`};

/* карты матча: одна карта — одна строка (№ · карта · кто выбрал · счёт с полоской · половины) */
const MapRow=({x,i,m,pk})=>{
  const A=team(m.a),B=team(m.b),has=x.a!=null,wa=has&&x.a>x.b,wb=has&&x.b>x.a,p=pk(x),st=x.live?'live':has?'done':'up';
  const h=x.h&&x.h.length>=4?x.h[0]+':'+x.h[1]+' · '+x.h[2]+':'+x.h[3]+(x.h.length>=6?' · OT '+x.h[4]+':'+x.h[5]:''):'';
  const pick=p==='d'?html`<span class="mr-dc">${t('decider')}</span>`:p?html`<span class="mr-pk"><${TeamLogo} x=${team(p==='a'?m.a:m.b)} s=${18}/><b>${team(p==='a'?m.a:m.b).tag}</b></span>`:html`<i class="mu">—</i>`;
  return html`<div class=${'mr '+st} style=${{'--wc':wa?(A.col||'#69696a'):wb?(B.col||'#69696a'):'#444445'}}>
<span class="mr-n">${i+1}</span>
<div class="mr-map" style=${mapBg(x.m,.4)}><b>${x.m}</b></div>
<div class="mr-p">${pick}</div>
${has?html`<div class="mr-sc"><span class="mr-tm"><${TeamLogo} x=${A} s=${22}/><em>${A.tag}</em></span><span class="mr-v"><b class=${'mr-s'+(wa?' w':wb?' l':'')}>${x.a}</b><i>:</i><b class=${'mr-s'+(wb?' w':wa?' l':'')}>${x.b}</b></span><span class="mr-tm r"><em>${B.tag}</em><${TeamLogo} x=${B} s=${22}/></span></div>`:html`<div class="mr-sc wait"><span>${t('mapWait')}</span></div>`}
<div class="mr-h">${x.live?html`<span class="live">LIVE</span>`:h||html`<i class="mu">—</i>`}</div></div>`};
const MapRows=({items,m,pk})=>{const ru=lang==='ru';return html`<div class="mrs"><div class="mr-hd"><span>#</span><span>${t('map')}</span><span>${t('pick')}</span><span class="c">${ru?'Счёт':'Score'}</span><span>${t('halves')}</span></div>${items.map(([x,i])=>html`<${MapRow} key=${i} x=${x} i=${i} m=${m} pk=${pk}/>`)}</div>`};

/* карты, которые ещё не выбраны: те же строки, что и у сыгранных, но в спокойном «ожидающем» виде */
const MapHd=()=>{const ru=lang==='ru';return html`<div class="mr-hd"><span>#</span><span>${t('map')}</span><span>${t('pick')}</span><span class="c">${ru?'Счёт':'Score'}</span><span>${t('halves')}</span></div>`};
const SlotRows=({idx,decider})=>{const ru=lang==='ru';
  return html`<div class="mrs"><${MapHd}/>${idx.map(i=>html`<div class="mr ph" key=${i}><span class="mr-n">${i+1}</span><div class="mr-map ph"><b>${ru?'Карта не выбрана':'Map not picked'}</b></div><div class="mr-p">${decider&&i===idx[idx.length-1]&&idx.length>1?html`<span class="mr-dc">${t('decider')}</span>`:html`<i class="mu">—</i>`}</div><div class="mr-sc"><span class="mr-tm"></span><span class="mr-v"><b class="mr-s">–</b><i>:</i><b class="mr-s">–</b></span><span class="mr-tm r"></span></div><div class="mr-h"><i class="mu">—</i></div></div>`)}</div>`};
/* мап-пул турнира: ровная строка плашек одного размера */
const PoolStrip=({pool})=>{const ru=lang==='ru',n=pool.length,c=n<=7?n:4;
  return html`<div class="mps-w"><div class="mps-h"><span>${t('mappool')}</span><em>${n}</em></div><div class="mps" style=${{'--c':c}}>${pool.map(p=>html`<div class="mps-t" key=${p} style=${mapBg(p,.3)}><b>${p}</b></div>`)}</div></div>`};

/* плашка матчрума: ссылка на лобби матча на FASTCUP / Cybershoke / другой площадке */
const Matchroom=({room,m})=>{
  const l=m.st==='live',f=m.st==='fin';
  return html`<a class=${'mroom'+(l?' live':'')} href=${room.u} target="_blank" rel="noopener noreferrer">
<span class="mr-ic">${room.n.slice(0,1).toUpperCase()}</span>
<span class="mr-t"><small>${t('matchroom')}</small><b>${room.n}</b></span>
<span class="mr-d">${l?t('roomLive'):(f?t('roomFin'):t('roomSoon'))+room.n}</span>
<span class="mr-b">${t('goRoom')} <i>↗</i></span></a>`};

/* бан-пик: одно действие — одна строка (шаг · действие · карта · команда) */
const Veto=({m})=>{
  if(!m.veto.length)return null;
  const ru=lang==='ru',K={ban:'BAN',pick:'PICK',left:t('decider').toUpperCase()};
  return html`<${Box} h=${t('vetoT')} right=${html`<span class="hint">${ru?'Шагов':'Steps'}: ${m.veto.length}</span>`}><div class="vrs">${m.veto.map((v,i)=>{const T=v.t==='d'?null:team(v.t==='a'?m.a:m.b);
    return html`<div class=${'vr '+v.k} key=${i}><span class="vr-n">${i+1}</span><span class="vr-k">${K[v.k]||v.k}</span><div class="vr-map" style=${mapBg(v.m,.35)}><b>${v.m}</b></div><span class="vr-t">${T?html`<${TeamLogo} x=${T} s=${22}/><b>${T.name}</b>`:html`<i class="mu">${ru?'Остаток пула':'Remaining map'}</i>`}</span></div>`})}</div><//>`};

/* Статистика игроков матча: итог считается автоматически из статистики по картам (если она внесена), есть вкладки «Все карты» и по каждой карте */
const Stats=({m})=>{
  const [tab,st]=useState(0),ru=L==='ru'||true;
  const pm=PM.filter(x=>x.match===m.id),withMaps=[...new Set(pm.map(x=>x.map))].sort((a,b)=>a-b);
  const cur=withMaps.includes(tab)?tab:0;
  const all=PS.filter(x=>x.m===m.id).map(x=>({...x,pl:player(x.p)})).filter(x=>x.pl);
  const rows=cur===0?all:pm.filter(x=>x.map===cur).map(x=>({p:x.player,k:x.k,d:x.d,a:x.a,adr:x.adr,kast:x.kast,hs:x.hs,rt:x.rt>0?x.rt:mapRating(x.k,x.d,x.a,x.adr,x.kast,roundsOf(m,cur)),pl:player(x.player)})).filter(x=>x.pl);
  if(!rows.length)return html`<${Box} h=${t('matchStats')}><${Empty} text=${t('noStats')} icon="📊"/><//>`;
  const best=cur===0&&m.mvp!=null?m.mvp:rows.slice().sort((a,b)=>b.rt-a.rt)[0].p;
  const auto=all.some(x=>x.src==='maps');
  const mp=cur?m.maps[cur-1]:null;
  return html`<div class="mst2">${withMaps.length>0&&html`<div class="mst-hd"><${Tabs} tabs=${[['0','Все карты',null],...withMaps.map(i=>[String(i),'Карта '+i+(m.maps[i-1]?' · '+m.maps[i-1].m:''),null])]} cur=${String(cur)} on=${v=>st(+v)}/>${cur===0&&auto?html`<span class="hint">Итог посчитан автоматически по картам</span>`:mp&&mp.a!=null?html`<span class="hint">${mp.m} ${mp.a}:${mp.b}</span>`:null}</div>`}
<div class="g2">${[m.a,m.b].filter(k=>k!=null).map(k=>html`<${Box} key=${k} h=${team(k).name}><table class="tbl"><thead><tr><th>${t('players')}</th><th class="num">K-D</th><th class="num">+/-</th><th class="num">ADR</th><th class="num">KAST</th><th class="num">Rating</th></tr></thead><tbody>${rows.filter(x=>x.pl.team===k).sort((a,b)=>b.rt-a.rt).map(x=>html`<tr key=${x.p} class=${x.p===best?'mvp':''}><td><a class="plk" href=${'#/player/'+x.p}><${Flag} x=${x.pl}/><b>${x.pl.nick}</b>${x.pl.sub?html`<em class="sbd" title="Запасной игрок">зам.</em>`:null}${x.p===best&&html`<span class="star" title=${t('matchMvp')}>★</span>`}</a></td><td class="num">${x.k}-${x.d}</td><td class=${'num '+(x.k-x.d>=0?'up':'dn')}>${x.k-x.d>0?'+':''}${x.k-x.d}</td><td class="num">${(+x.adr).toFixed(1)}</td><td class="num">${x.kast?Math.round(x.kast)+'%':'–'}</td><td class="num"><${Rt} v=${x.rt}/></td></tr>`)}</tbody></table><//>`)}</div></div>`};

export const Match=({id})=>{
  const m=MS.find(x=>x.id==id);if(!m)return html`<div class="bx"><${Empty} text="404"/></div>`;
  const A=team(m.a),B=team(m.b),R=tour(m.tour),f=m.st==='fin',w=winner(m),H=h2h(m.a,m.b);
  const pickFromVeto=x=>{const v=m.veto.find(v=>v.k==='pick'&&mapKey(v.m)===mapKey(x.m));if(v)return v.t;const l=m.veto.find(v=>v.k==='left'&&mapKey(v.m)===mapKey(x.m));return l?'d':null};
  const pk=x=>x.pick||pickFromVeto(x)||'';
  const n=f?m.maps.length:Math.max(m.bo,m.maps.length),slots=Array.from({length:n},(_,i)=>m.maps[i]||null);
  const filled=slots.map((x,i)=>[x,i]).filter(z=>z[0]),free=slots.map((x,i)=>x?null:i).filter(i=>i!=null);
  const same=MS.filter(x=>x.tour===m.tour&&x.id!==m.id&&(x.stage===m.stage)&&(x.grp||'')===(m.grp||'')).sort(byTime).slice(0,6);
  const room=extSrc(m.ext);
  const pool=R?R.pool:[];
  return html`<div class="mpage">
<div class="crumb"><a href="#/tournaments">${t('tournaments')}</a><i>›</i>${R?html`<a href=${'#/tournament/'+R.id}>${R.n}</a>`:null}<i>›</i><a href=${'#/tournament/'+m.tour+'/bracket'}>${m.blabel||t(m.stage)||'—'}${m.grp?' · '+t('group')+' '+m.grp:''}${m.rnd&&['Swiss','GSL','Group stage'].includes(m.stage)?' · '+t('round')+' '+m.rnd:''}</a></div>
<${MatchHead} m=${m}/>
${room&&html`<${Matchroom} room=${room} m=${m}/>`}
<div class="mgrid2"><div class="col">
<${Box} h=${t('maps')} right=${f&&m.maps.length?html`<span class="hint">${t('mapsPlayed')}: ${m.maps.length}</span>`:!m.maps.length?html`<span class="hint">BO${m.bo}</span>`:null}>${slots.length?html`<${F}>${filled.length>0&&html`<${MapRows} items=${filled} m=${m} pk=${pk}/>`}${free.length>0&&(filled.length?html`<div class="mslots"><span class="mslots-l">${t('moreMaps')}</span>${free.map(i=>html`<span class="mslot" key=${i}>${t('map')} ${i+1}<em>TBD</em></span>`)}</div>`:html`<${SlotRows} idx=${free} decider=${m.bo%2===1&&m.bo>1}/>`)}<//>`:html`<${Empty} text=${t('noMapsYet')} icon="🗺"/>`}${!m.maps.length&&pool.length>0&&html`<${PoolStrip} pool=${pool}/>`}<//>
<${Compare} m=${m}/>
<${Lineups} m=${m}/>
<${Veto} m=${m}/>
<${Stats} m=${m}/>
<${MapCompare} m=${m}/>
<${Comments} kind="match" id=${m.id}/></div>
<aside>
<${MatchInfo} m=${m}/>
<${Box} h=${t('h2h')}><div class="h2h"><${TeamLogo} x=${A} s=${40}/><div class="sc"><b class=${H.a>H.b?'w':''}>${H.a}</b><i>–</i><b class=${H.b>H.a?'w':''}>${H.b}</b></div><${TeamLogo} x=${B} s=${40}/></div>${H.list.slice(0,4).map(x=>html`<${Bm} key=${x.id} m=${x} tag=${1}/>`)}${!H.list.length&&html`<${Empty} text=${t('none')}/>`}<//>
${same.length>0&&html`<${Box} h=${t('sameEvent')} href=${'#/tournament/'+m.tour}><div class="mlist">${same.map(x=>html`<${Bm} key=${x.id} m=${x}/>`)}</div><//>`}
</aside></div></div>`};


/* шапка матча: на странице матча и внутри новостей */
const MhBg=({c,A,B})=>{const u=T=>c.bg==='flag'?flagSrc(T):c.bg==='logo'?T.logo:null,st=T=>u(T)?{backgroundImage:'url("'+u(T)+'")'}:{};
  return html`<div class="mh-bg" aria-hidden="true" style=${c.bg==='image'&&c.img?{backgroundImage:'url("'+c.img+'")'}:{}}><i style=${st(A)}></i><i style=${st(B)}></i></div>`};
/* вариант 10: стеклянные карточки команд с ровными флагами */
const GlassHead=({m,c})=>{const A=team(m.a),B=team(m.b),R=tour(m.tour),f=m.st==='fin',up=m.st==='up',maps=(m.maps||[]).filter(x=>x&&x.m);
  const card=T=>{const u=flagSrc(T);return html`<a class="gl-card" href=${'#/team/'+T.id}>
${c.sflag!==false&&html`<span class="gl-flag" style=${u?{backgroundImage:'url("'+u+'")'}:{}}></span>`}
${c.slogo!==false&&html`<span class=${'gl-logo'+(c.sflag===false?' solo':'')}><${TeamLogo} x=${T} s=${c.logo}/></span>`}
${c.sname!==false&&html`<b class="gl-nm">${T.name}</b>`}${c.srank!==false&&T.rank?html`<small>#${T.rank}</small>`:null}</a>`};
  return html`<section class="gl" style=${{'--gc':c.gcol||'#ff2d41','--go':c.gop/100,'--gfh':c.gfh+'px','--gb':c.gblur+'px','--gr':c.grad+'px','--mlg':c.logo+'px','--mnm':c.name+'px','--mtm':c.time+'px','--msc':c.score+'px'}}>
<div class="gl-row">${card(A)}<div class="gl-mid">
${c.stour!==false&&R&&html`<a class="gl-chip" href=${'#/tournament/'+R.id}>${R.n}</a>`}
${up?html`<b class="gl-time">${m.tm||m.d||'—'}</b>`:html`<span class=${'gl-st '+m.st}>${f?t('finished'):'LIVE'}</span><b class="gl-score">${m.s1} : ${m.s2}</b>`}
${up&&m.tm&&html`<small>МСК</small>`}${c.sdate!==false&&m.d&&(m.tm||!up)&&html`<strong>${m.d}</strong>`}${c.sbo!==false&&html`<small>BO${m.bo}</small>`}
${c.scd!==false&&html`<${Countdown} m=${m} cols=${true}/>`}</div>${card(B)}</div>
${c.gmaps&&!up&&maps.length>0&&html`<div class="gl-maps">${maps.map((x,i)=>html`<div key=${i}><b>${x.m}</b><strong>${x.s1??x.a??'–'} : ${x.s2??x.b??'–'}</strong></div>`)}</div>`}
${m.note&&html`<div class="mh-note">${m.note}</div>`}</section>`};

export const MatchHead=({m,cfg})=>{const cf=parseMh(cfg!=null?cfg:SITE.mh);return cf&&cf.design==='glass'?html`<${GlassHead} m=${m} c=${cf}/>`:html`<${StdHead} m=${m} cfg=${cfg}/>`};
const StdHead=({m,cfg})=>{const c=parseMh(cfg!=null?cfg:SITE.mh),A=team(m.a),B=team(m.b),la=useLogoColor(A.logo,!!c&&c.src==='logo'),lb=useLogoColor(B.logo,!!c&&c.src==='logo'),
  col=(T,l,own)=>c&&c.src==='custom'?own:(l||T.col||'#4f4f50'),show=c||{},f=m.st==='fin',w=f&&m.s1!==m.s2?(m.s1>m.s2?m.a:m.b):null,R=tour(m.tour);return html`<section class=${'mhd'+(c?' mhx box-'+c.box+' bg-'+c.bg+' lay-'+c.layout+' st-'+c.stripe:'')} style=${{'--ca':col(A,la,c&&c.ca),'--cb':col(B,lb,c&&c.cb),...(c?{'--mh':c.h+'px','--mpad':c.pad+'px','--mrad':c.rad+'px','--mbw':c.bw+'px','--mop':c.op/100,'--msz':c.size+'%','--mfade':c.fade+'%','--mlg':c.logo+'px','--mnm':c.name+'px','--mtm':c.time+'px','--msc':c.score+'px','--mfl':c.flag+'px'}:{})}}>
${c&&html`<style>${mhCss(c)}</style>`}
${c&&c.bg!=='plain'&&html`<${MhBg} c=${c} A=${A} B=${B}/>`}
<div class="mh-main"><${Side} show=${show} id=${m.a} sc=${m.st==='up'?null:m.s1} cl=${f?(w===m.a?'w':w===m.b?'l':''):''}/>
<div class="mcenter"><div class=${'hx-time'+(m.tm?'':' nd')}>${m.tm||m.d||'—'}</div>${show.sdate!==false&&m.tm&&m.d&&html`<div class="hx-date">${m.d}</div>`}${show.stour!==false&&R&&html`<a class="hx-ev" href=${'#/tournament/'+R.id}>${R.n}</a>`}<div class=${'hx-st '+m.st}>${m.st==='live'?'● LIVE':f?t('finished'):show.sbo!==false?'BO'+m.bo:''}</div>${show.sbo!==false&&m.st!=='up'&&html`<span class="bo">BO${m.bo}</span>`}<${Countdown} m=${m}/></div>
<${Side} show=${show} id=${m.b} right=${1} sc=${m.st==='up'?null:m.s2} cl=${f?(w===m.b?'w':w===m.a?'l':''):''}/></div>
${m.note&&html`<div class="mh-note">${m.note}</div>`}</section>`};
