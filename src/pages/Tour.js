import {useState,useEffect} from 'react';
import {html,F} from '../lib/html.js';
import {MS,NEWS,tour,team,pteam,player,TT,MAPS,regOpen,safeUrl} from '../lib/data.js';
import {t,L,lang} from '../lib/i18n.js';
import {tourTeams,playerAgg,mapStats,byTime,byRecent,f2,f1,phases} from '../lib/calc.js';
import {Box,Rows,Row,TeamLogo,TeamLink,Bm,Empty,Tabs,Rt,Flag,MapTile,Chip,TourLogo,tourStyle,stLabel,Ico,NewsRow,mapInfo,ccCode,FlowRows,mapBg} from '../components/common.js';
import {Bracket} from '../components/Brackets.js';
import {Md} from '../components/Md.js';
import {Winner} from '../components/Winner.js';
import {mapKey} from '../lib/mapcmp.js';
import {TeamsAttending} from '../components/Extra.js';
import {StickerBoard} from '../components/Stickers.js';

const medal=i=>['trophy','medal','medal'][i]||null;
/* ---- мап-пул: все плашки одного размера, без пустых мест ----
   число колонок подбирается так, чтобы ряды заполнялись целиком; если ряд всё равно неполный — недостающие места занимают
   информационные плашки того же размера (итоги по пулу), а не пустота */
export const poolGrid=n=>{if(n<=5)return [Math.max(1,n),0];let best=null;for(const c of [4,3,5,6]){const r=(c-n%c)%c;if(!best||r<best[1])best=[c,r]}return best};
const MapPool=({o})=>{
  const ru=lang==='ru',S=mapStats(o.id),names=(o.pool.length?o.pool:[...MAPS.filter(m=>m.active).map(m=>m.name)]).filter((n,i,a)=>a.findIndex(x=>mapKey(x)===mapKey(n))===i);
  if(!names.length)return html`<${Empty} text=${t('none')} icon="🗺"/>`;
  const st=n=>S[n]||Object.values(S).find(x=>x.name.toLowerCase()===n.toLowerCase())||{played:0,picked:0,banned:0,rounds:0};
  const L=ru?['Сыграно','Выбрано','Забанено','Ср. раундов']:['Played','Picked','Banned','Avg rounds'];
  const rows=names.map(n=>({n,s:st(n)})),[cols,fill]=poolGrid(rows.length),total=rows.reduce((a,x)=>a+x.s.played,0),top=rows.slice().sort((a,b)=>b.s.played-a.s.played)[0],odd=rows.length%2===1;
  const card=({n,s})=>html`<div class="mpt" key=${n} style=${mapBg(n,.25)}><b class="mpt-n">${n}</b><div class="mpt-s"><span><b>${s.played}</b><em>${L[0]}</em></span><span><b>${s.picked}</b><em>${L[1]}</em></span><span><b>${s.banned}</b><em>${L[2]}</em></span><span><b>${s.played?Math.round(s.rounds/s.played):'–'}</b><em>${L[3]}</em></span></div></div>`;
  const info=[html`<div class=${'mpt info'+(odd?' fm':'')} key="i1"><em class="mpt-k">${ru?'В мап-пуле':'In the pool'}</em><b class="mpt-v">${rows.length}</b><em class="mpt-d">${ru?'карт · сыграно '+total:'maps · '+total+' played'}</em></div>`,
    html`<div class="mpt info" key="i2"><em class="mpt-k">${ru?'Чаще всего играли':'Most played'}</em><b class="mpt-v sm">${top&&top.s.played?top.n:'—'}</b><em class="mpt-d">${top&&top.s.played?top.s.played+(ru?' раз':' times'):(ru?'пока нет матчей':'no matches yet')}</em></div>`];
  const extra=[...info.slice(0,fill),...(!fill&&odd?[html`<div class="mpt info only-m" key="im"><em class="mpt-k">${ru?'В мап-пуле':'In the pool'}</em><b class="mpt-v">${rows.length}</b><em class="mpt-d">${ru?'карт · сыграно '+total:'maps · '+total+' played'}</em></div>`]:[])];
  return html`<div class="mpl" style=${{'--c':cols}}>${rows.map(card)}${extra}</div>`};

const fdt=ms=>{try{return new Date(ms).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};
const left=ms=>{const d=ms-Date.now();if(d<=0)return '';const m=Math.floor(d/6e4),dd=Math.floor(m/1440),h=Math.floor(m%1440/60);return dd>0?'осталось '+dd+' д '+h+' ч':h>0?'осталось '+h+' ч '+(m%60)+' мин':'осталось '+m+' мин'};

/* плашка вступительного взноса и срока регистрации (всё задаётся в админке турнира) */
const RegPlate=({o})=>{
  if(o.s==='fin'||!(o.fee||o.feeNote||o.regUntil))return null;
  const open=regOpen(o);
  return html`<section class="rgp"><div class="rgp-c"><span class="rgp-l">${t('entryFee')}</span><b class="rgp-v">${o.fee||'—'}</b>${o.feeNote&&html`<p class="rgp-n">${o.feeNote}</p>`}</div>
${o.regUntil>0&&html`<div class="rgp-c rgp-u"><span class="rgp-l">${open?t('regUntil'):t('regClosed')}</span><b class="rgp-d">${fdt(o.regUntil)}</b>${open&&html`<small class="mu">${left(o.regUntil)}</small>`}</div>`}
<div class="rgp-a">${open?html`<a class="btn" href=${'#/tourreg/'+o.id}>${t('regTeam')}</a>`:html`<span class="rgp-x">${t('regClosed')}</span>`}</div></section>`};

const ServerList=({list})=>html`<span class="srv">${list.map((x,i)=>{const k=ccCode(x.cc);return html`<span class="srv-i" key=${i}>${k&&html`<img src=${'https://flagcdn.com/w20/'+k+'.png'} alt=""/>`}${x.n}${x.note&&html`<small class="mu"> · ${x.note}</small>`}</span>`})}</span>`;

const Overview=({o,ms})=>{
  const teams=tourTeams(o.id),mvp=o.s==='fin'?player(o.mvp):null,win=o.s==='fin'&&o.winner!=null?team(o.winner):null,top=playerAgg(o.id).slice(0,5);
  const S={up:t('soonT'),live:t('goingT'),fin:t('finished')};
  const info=[[t('prize'),o.pr],[t('dates'),o.d],[t('loc'),o.loc],[t('organizer'),o.organizer],[t('tier'),o.tier],[t('fmt'),o.fmt],['Режим',o.mode==='2x2'?'2x2 (Wingman)':'5x5'],[t('teamsN'),o.tn||teams.length],[t('servers'),o.servers.length>0&&html`<${ServerList} list=${o.servers}/>`],[t('stage'),o.st&&t(o.st)],[t('status'),S[o.s]],...o.extra.map(x=>[x.k,x.v])].filter(r=>r[1]);
  const lv=ms.filter(m=>m.st!=='fin').sort(byTime),fin=ms.filter(m=>m.st==='fin').sort(byRecent);
  return html`<${F}>${o.announce&&html`<section class="annc"><span class="annc-i">!</span><div class="annc-t">${o.announce}</div></section>`}<${RegPlate} o=${o}/><div class="g2w"><div class="col">
<${Box} h=${t('info')}><table class="tbl ib"><tbody>${info.map(([a,b],ri)=>html`<tr key=${ri}><td>${a}</td><td>${typeof b==='object'?b:html`<b>${b}</b>`}</td></tr>`)}</tbody></table>${L(o.ds)&&html`<div class="in desc">${L(o.ds)}</div>`}<//>
${o.prizes.length>0&&html`<${Box} h=${t('prizes')}><table class="tbl prz"><tbody>${o.prizes.map((r,i)=>html`<tr key=${i}><td class="pl">${medal(i)?html`<span class=${'md m'+i}><${Ico} n=${medal(i)} s=${16}/></span>`:null}${r[0]}</td><td><b>${r[1]}</b></td><td>${r[2]&&(team(+r[2]).tbd?r[2]:html`<${TeamLink} id=${+r[2]} s=${18}/>`)}</td></tr>`)}</tbody></table><//>`}
<${StickerBoard} ent=${o} table="tournaments"/>
${o.sched.length>0&&html`<${Box} h=${t('schedT')}><table class="tbl sch"><tbody>${o.sched.map((r,i)=>html`<tr key=${i}><td class="sch-w">${r.k}</td><td>${r.v}</td></tr>`)}</tbody></table><//>`}
${o.blocks.map((b,i)=>html`<${Box} key=${'bl'+i} h=${b.k||'—'}><div class="in desc xtxt">${b.v}</div><//>`)}
${o.partners.length>0&&html`<${Box} h=${t('partnersT')}><div class="in prt">${o.partners.map((p,i)=>{const u=safeUrl(p.v);return u?html`<a class="prt-i" key=${i} href=${u} target="_blank" rel="noopener noreferrer">${p.k}</a>`:html`<span class="prt-i" key=${i}>${p.k}${p.v?html`<small class="mu"> · ${p.v}</small>`:''}</span>`})}</div><//>`}
${teams.length>0&&html`<${TeamsAttending} o=${o} teams=${teams}/>`}</div>
<aside>${o.links.length>0&&html`<${Box} h=${t('linksT')}><div class="in lnks">${o.links.map((l,i)=>html`<a class="lnk-b" key=${i} href=${l.v} target="_blank" rel="noopener noreferrer">${l.k}<i>↗</i></a>`)}</div><//>`}${lv.length>0&&html`<${Box} h=${t('live')+' / '+t('upc')}><div class="mlist">${lv.slice(0,6).map(m=>html`<${Bm} key=${m.id} m=${m}/>`)}</div><//>`}
${fin.length>0&&html`<${Box} h=${t('res')}><div class="mlist">${fin.slice(0,6).map(m=>html`<${Bm} key=${m.id} m=${m}/>`)}</div><//>`}
${top.length>0&&html`<${Box} h=${t('top')}>${top.map((r,i)=>html`<a class="tp1" key=${r.p.id} href=${'#/player/'+r.p.id}><span class="mu">${i+1}</span><${Flag} x=${r.p}/><b>${r.p.nick}</b><span class="mu">${pteam(r.p).tag}</span><${Rt} v=${r.rt}/></a>`)}<//>`}
${!lv.length&&!fin.length&&html`<${Box} h=${t('matches')}><${Empty}/><//>`}</aside></div><//>`};

const ByDate=({list})=>{if(!list.length)return html`<${Empty}/>`;const g=[];list.forEach(m=>{const k=m.d||'—';let x=g.find(y=>y[0]===k);if(!x)g.push(x=[k,[]]);x[1].push(m)});return g.map(([d,l])=>html`<div key=${d}><div class="dh">${d}</div>${l.map(m=>html`<${Row} key=${m.id} m=${m}/>`)}</div>`)};

export const Tour=({id,tab:tab0})=>{
  const o=tour(id),[tab,st]=useState(tab0||'overview');
  useEffect(()=>{const c=document.querySelector('.tpage .tabs'),on=c&&c.querySelector('.on');if(on)c.scrollLeft+=on.getBoundingClientRect().left-c.getBoundingClientRect().left-24},[tab]);
  if(!o)return html`<div class="bx"><${Empty} text="404"/></div>`;
  const ms=MS.filter(m=>m.tour==o.id),teams=tourTeams(o.id),lb=playerAgg(o.id),nw=NEWS.filter(n=>n.tour===o.id),win=o.s==='fin'&&o.winner!=null?team(o.winner):null,mvp=o.s==='fin'?player(o.mvp):null;
  const go=k=>{st(k);try{history.replaceState(null,'','#/tournament/'+o.id+'/'+k)}catch(e){}};
  const grpOf=new Map(TT.filter(x=>x.tour==o.id).map(x=>[x.team,x]));
  const T=[['overview',t('overview')],['bracket',t('bracket')],['matches',t('matches'),ms.length],['part',t('part'),teams.length],['mappool',t('mappool'),o.pool.length||null],['stats',t('stats')],...(nw.length?[['news',t('news'),nw.length]]:[]),...(o.rules?[['rules',t('rules')]]:[])];
  const body={
    overview:html`<${Overview} o=${o} ms=${ms}/>`,
    bracket:html`<${Box} h=${t('bracket')}><div class="in"><${Bracket} tid=${o.id}/></div><//>`,
    matches:html`<div class="col"><${Box} h=${t('live')+' / '+t('upc')}><${ByDate} list=${ms.filter(m=>m.st!=='fin').sort(byTime)}/><//><${Box} h=${t('res')}><${ByDate} list=${ms.filter(m=>m.st==='fin').sort(byRecent)}/><//></div>`,
    part:html`<${TeamsAttending} o=${o} teams=${teams}/>`,
    mappool:html`<${Box} h=${t('mappool')}><div class="in"><${MapPool} o=${o}/></div><//>`,
    stats:html`<${Box} h=${t('stats')}>${lb.length?html`<table class="tbl"><thead><tr><th class="num">#</th><th>${t('players')}</th><th>${t('team')}</th><th class="num">${t('maps')}</th><th class="num">K-D</th><th class="num">ADR</th><th class="num">KAST</th><th class="num">Rating</th></tr></thead><tbody>${lb.map((r,i)=>html`<tr key=${r.p.id}><td class="num mu">${i+1}</td><td><a class="plk" href=${'#/player/'+r.p.id}><${Flag} x=${r.p}/><b>${r.p.nick}</b></a></td><td><${TeamLink} id=${r.p.team} s=${18}/></td><td class="num">${r.n}</td><td class="num">${r.k}-${r.d}</td><td class="num">${f1(r.adr)}</td><td class="num">${r.kast?Math.round(r.kast)+'%':'–'}</td><td class="num"><${Rt} v=${r.rt}/></td></tr>`)}</tbody></table>`:html`<${Empty}/>`}<//>`,
    news:html`<${Box} h=${t('news')}>${nw.map(n=>html`<${NewsRow} key=${n.id} n=${n}/>`)}<//>`,
    rules:html`<${Box} h=${t('rules')}><div class="in"><${Md} text=${o.rules}/></div><//>`};
  return html`<div class="col tpage">
<section class="thd" style=${tourStyle(o)}><${TourLogo} o=${o} s=${96}/><div class="th-i"><div class="th-t"><span class=${'badge '+o.s}>${o.s==='live'?'● ':''}${stLabel(o.s)}</span>${o.tier&&html`<${Chip}>${o.tier}<//>`}${o.mode==='2x2'&&html`<${Chip}>2x2<//>`}${o.organizer&&html`<span class="mu">${o.organizer}</span>`}</div><h1>${o.n}</h1>
<div class="kv"><div><b>${o.pr||'–'}</b><span>${t('prize')}</span></div><div><b>${o.d||'–'}</b><span>${t('dates')}</span></div><div><b>${o.tn||teams.length||'–'}</b><span>${t('teamsN')}</span></div><div><b>${o.loc||'–'}</b><span>${t('loc')}</span></div>${o.fmt&&html`<div><b>${o.fmt}</b><span>${t('fmt')}</span></div>`}</div>${regOpen(o)&&!(o.fee||o.feeNote||o.regUntil)&&html`<a class="btn th-reg" href=${'#/tourreg/'+o.id}>${t('regTeam')}</a>`}</div>
</section>
${(win||mvp)&&html`<${Winner} o=${o} win=${win} mvp=${mvp}/>`}
<${Tabs} tabs=${T} cur=${tab} on=${go}/>${body[tab]||body.overview}</div>`};
