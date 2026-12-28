import {useState} from 'react';
import {html} from '../lib/html.js';
import {TR,MS,team,SITE} from '../lib/data.js';
import {t,L} from '../lib/i18n.js';
import {tourTeams} from '../lib/calc.js';
import {Tabs,Empty,TourLogo,tourStyle,stLabel} from '../components/common.js';

export const TourCard=({o})=>{
  const w=o.s==='fin'&&o.winner!=null?team(o.winner):null,n=o.tn||tourTeams(o.id).length;
  const info=[[t('dates'),o.d],[t('prize'),o.pr],[t('teamsN'),n],[t('loc'),o.loc],[t('winner'),w&&w.name]].filter(x=>x[1]);
  return html`<a class="tbn" href=${'#/tournament/'+o.id}>
<div class="tbn-top"><${TourLogo} o=${o} s=${52}/>
<div class="tbn-n"><h3>${o.n}</h3><span class=${'tbn-st '+o.s}>${stLabel(o.s)}${o.tier?', '+o.tier:''}</span></div>
<dl>${info.map(([k,v])=>html`<div key=${k}><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></div>
<div class="tbn-img" style=${o.img?{backgroundImage:`url("${o.img}")`}:tourStyle(o)}></div></a>`};

export const Tours=()=>{
  const [f,sf]=useState('all'),[q,sq]=useState('');
  const l=TR.filter(o=>!q||o.n.toLowerCase().includes(q.toLowerCase())),S=[['live',t('ongoing')],['up',t('upcomingEv')],['fin',t('finishedEv')]];
  return html`<div class="col"><a class="orgban" href="#/organizer"><div><b>${L(['Хотите провести свой турнир?','Want to run your own tournament?'])}</b><span>${L(['Подайте заявку организатора: 5x5 или 2x2, свой кабинет, сетка и статистика.','Apply as an organizer: 5x5 or 2x2, your own panel, bracket and stats.'])}</span></div><i class="btn">${L(['Стать организатором','Become an organizer'])}</i></a><div class="toolbar"><${Tabs} tabs=${[['all',t('all')],...S.map(([k,v])=>[k,v,l.filter(o=>o.s===k).length])]} cur=${f} on=${sf}/><input class="srch" placeholder=${t('search')+'…'} value=${q} onInput=${e=>sq(e.target.value)}/></div>
${S.filter(([k])=>f==='all'||f===k).map(([k,v])=>{const x=l.filter(o=>o.s===k);return x.length?html`<section key=${k}><h2 class="sec">${v}</h2><div class=${'tlist'+(SITE.s_tcard==='compact'?' compact':'')}>${x.map(o=>html`<${TourCard} key=${o.id} o=${o}/>`)}</div></section>`:null})}
${!l.length&&html`<${Empty}/>`}</div>`};
