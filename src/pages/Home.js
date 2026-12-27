import {html,F} from '../lib/html.js';
import {MS,TR,TEAMS,PL,NEWS,SITE,rk,topP,mainT,team,pteam,tour} from '../lib/data.js';
import {t,L,lang} from '../lib/i18n.js';
import {byTime,byRecent,formOf,f2} from '../lib/calc.js';
import {Box,Rows,TeamLogo,Bm,Empty,NewsRow,NewsMini,NewsThumb,TourLogo,tourStyle,stLabel,artBg,Flag,Rt} from '../components/common.js';
import {GrandFinal,Socials} from '../components/Extra.js';
import {ForumBox} from './Forum.js';
import {HallWidget} from '../components/HallWidget.js';
import {UpcomingBox} from '../components/Upcoming.js';
import {Hero} from '../components/Hero.js';

const on=k=>SITE[k]!=='0';

/* главная новость + 3 малых (как на HLTV) */
const Featured=()=>{
  const [a,...rest]=NEWS;if(!a)return null;
  const bg=n=>n.bg||n.img;
  const st=n=>bg(n)?{backgroundImage:`linear-gradient(180deg,rgba(8,12,18,.05) 20%,rgba(8,12,18,.92)),url("${bg(n)}")`}:{backgroundImage:`linear-gradient(180deg,rgba(8,12,18,.05) 20%,rgba(8,12,18,.85)),${artBg(n.c,n.id,n.bgs)}`,backgroundSize:'cover'};
  return html`<div class="fgrid"><a class="fbig" style=${st(a)} href=${'#/news/'+a.id}><span class="ntag" style=${{background:a.c}}>${a.tag}</span><h2>${L(a.ti)}</h2>${L(a.sub)&&html`<p>${L(a.sub)}</p>`}<small>${a.d}${a.author&&' · '+a.author}</small></a>
<div class="fcol">${rest.slice(0,3).map(n=>html`<a class="fsm" key=${n.id} style=${st(n)} href=${'#/news/'+n.id}><span class="ntag" style=${{background:n.c}}>${n.tag}</span><b>${L(n.ti)}</b><small>${n.d}</small></a>`)}</div></div>`};

const EventHero=({o})=>{
  const info=html`<${F}><${TourLogo} o=${o} s=${o.img?48:72}/><div class="eh-i"><span class=${'badge '+o.s}>${o.s==='live'?'● ':''}${stLabel(o.s)}</span><h2>${o.n}</h2><div class="eh-m">${[o.d,o.loc,o.pr&&t('prize')+' '+o.pr].filter(Boolean).map((x,i)=>html`<span key=${i}>${x}</span>`)}</div>${L(o.ds)&&html`<p>${L(o.ds)}</p>`}</div><span class="btn">${t('bracket')} →</span><//>`;
  return o.img?html`<a class="evhero img" href=${'#/tournament/'+o.id}><span class="evb" style=${{backgroundImage:'url("'+o.img+'")'}}></span><span class="evi">${info}</span></a>`:html`<a class="evhero" style=${tourStyle(o)} href=${'#/tournament/'+o.id}>${info}</a>`};


export const Home=()=>{
  const lv=MS.filter(m=>m.st==='live'),up=MS.filter(m=>m.st==='up').sort(byTime),fin=MS.filter(m=>m.st==='fin').sort(byRecent),ru=lang==='ru';
  if(!TR.length&&!MS.length&&!TEAMS.length)return html`<div class="bx"><${Empty} text=${t('noData')}/></div>`;
  const line=m=>html`<a class="ol-m" key=${m.id} href=${'#/match/'+m.id}><i class=${m.st==='live'?'live':''}>${m.st==='live'?'LIVE':m.st==='up'?m.tm||m.d:''}</i><span><${TeamLogo} x=${team(m.a)} s=${14}/>${team(m.a).tag}</span><b>${m.st==='up'?'-':m.s1+':'+m.s2}</b><span><${TeamLogo} x=${team(m.b)} s=${14}/>${team(m.b).tag}</span></a>`;
  return html`<div class="home ol">
<aside class="ol-l">
${on('s_rank')&&html`<${Box} h=${t('rank')} href="#/rankings">${rk.slice(0,10).map(x=>html`<a class="ol-r" key=${x.id} href=${'#/team/'+x.id}><i>${x.rank}.</i><${TeamLogo} x=${x} s=${14}/><span>${x.name}</span><em>${x.pts}</em></a>`)}<//>`}
${on('s_top')&&PL.length>0&&html`<${Box} h=${t('top')} href="#/players">${topP.slice(0,8).map((p,i)=>html`<a class="ol-r" key=${p.id} href=${'#/player/'+p.id}><i>${i+1}.</i><${Flag} x=${p}/><span>${p.nick}</span><${Rt} v=${p.rt}/></a>`)}<//>`}
<${HallWidget}/>
</aside>
<section class="ol-c">
<${GrandFinal}/>
${on('s_news')&&html`<${Box} h=${t('latest')} href="#/news" cls="ol-news">${NEWS.length?NEWS.slice(0,25).map(n=>html`<a class="ol-n" key=${n.id} href=${'#/news/'+n.id}><i style=${{background:n.c}}></i><span>${L(n.ti)}</span><small>${n.d}</small></a>`):html`<${Empty} text=${t('noNews')}/>`}<//>`}
<${ForumBox}/>
</section>
<aside class="ol-rt">
<${Box} h=${ru?'Матчи':'Matches'} href="#/matches">${[...(on('s_live')?lv:[]),...(on('s_up')?up.slice(0,10):[])].map(line)}${!lv.length&&!up.length&&html`<${Empty}/>`}<//>
${on('s_res')&&html`<${Box} h=${t('res')} href="#/matches">${fin.slice(0,8).map(line)}${!fin.length&&html`<${Empty}/>`}<//>`}
${on('s_ev')&&html`<${Box} h=${t('tournaments')} href="#/tournaments">${TR.filter(o=>o.s!=='fin').slice(0,6).map(o=>html`<a class="ol-r" key=${o.id} href=${'#/tournament/'+o.id}><${TourLogo} o=${o} s=${16}/><span>${o.n}</span><em>${o.d}</em></a>`)}<//>`}
</aside></div>`};
