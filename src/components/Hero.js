/* Первый экран главной: большой заголовок, персонаж с параллаксом, живые плашки и счётчики */
import {useEffect,useRef} from 'react';
import {html} from '../lib/html.js';
import {MS,TR,TEAMS,PL,SITE,rk,mainT,team} from '../lib/data.js';
import {t,lang} from '../lib/i18n.js';
import {byTime} from '../lib/calc.js';
import {TeamLogo,TourLogo} from './common.js';
import {countTo} from '../lib/fx.js';
import HERO from '../assets/hero.png';

/* буквы заголовка вылетают по очереди */
const Split=({s})=>html`<span class="split" aria-label=${s}>${[...s].map((c,i)=>html`<i key=${i} style=${{'--i':i}} aria-hidden="true">${c}</i>`)}</span>`;

const Count=({v,l})=>{
  const ref=useRef();
  useEffect(()=>{const el=ref.current;if(!el)return;el.textContent='0';
    const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){io.disconnect();countTo(el,+v||0)}},{threshold:.4});io.observe(el);return()=>io.disconnect()},[v]);
  return html`<div class="hs"><b ref=${ref}>${v}</b><span>${l}</span></div>`};

export const Hero=()=>{
  const ru=lang==='ru',mt=mainT(),lv=MS.filter(m=>m.st==='live'),up=MS.filter(m=>m.st==='up').sort(byTime),top=rk[0];
  const nxt=lv[0]||up[0],A=nxt&&team(nxt.a),B=nxt&&team(nxt.b);
  const name=SITE.nm||'CSTT';
  const sub=SITE.about||(ru?'Турниры, матчи, рейтинги и статистика Counter-Strike 2 — всё, что происходит на сцене, в одном месте.':'Tournaments, matches, rankings and stats for Counter-Strike 2 — everything on the scene in one place.');
  return html`<section class="hero">
<div class="hero-bg" aria-hidden="true"><i class="hr hr1"></i><i class="hr hr2"></i><i class="hr hr3"></i><i class="hl hl1"></i><i class="hl hl2"></i><i class="hl hl3"></i></div>
<div class="hero-txt">
<span class="eyebrow"><i></i>${ru?'Counter-Strike 2 · турниры и рейтинги':'Counter-Strike 2 · events & rankings'}</span>
<h1 class="hero-h"><${Split} s=${name}/><small>${ru?'играй · побеждай · попади в историю':'play · win · make history'}</small></h1>
<p class="hero-p">${sub}</p>
<div class="hero-cta"><a class="btn big" href="#/apply"><span>${ru?'Зарегистрировать команду':'Register a team'}</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a><a class="btn ghostb big" href="#/organizer"><span>${ru?'Стать организатором':'Become an organizer'}</span></a></div>
<div class="hero-stats"><${Count} v=${TEAMS.length} l=${t('teams')}/><${Count} v=${PL.length} l=${t('players')}/><${Count} v=${MS.length} l=${t('matches')}/><${Count} v=${TR.length} l=${t('tournaments')}/></div>
</div>
<div class="hero-fig">
<div class="fig-halo"></div><div class="fig-ring r1"></div><div class="fig-ring r2"></div><div class="fig-ring r3"></div>
<div class="fig-wrap"><img class="fig-img" src=${HERO} alt="" draggable="false"/><img class="fig-img sh" src=${HERO} alt="" aria-hidden="true" draggable="false"/></div>
${top&&html`<a class="hero-chip c1" href=${'#/team/'+top.id}><${TeamLogo} x=${top} s=${34}/><span><small>${ru?'№1 в рейтинге':'Ranked #1'}</small><b>${top.name}</b></span></a>`}
${nxt&&A&&B&&html`<a class=${'hero-chip c2'+(nxt.st==='live'?' live':'')} href=${'#/match/'+nxt.id}><span class="hc-t"><small>${nxt.st==='live'?'● LIVE':(ru?'Ближайший матч':'Next match')}</small><b><${TeamLogo} x=${A} s=${20}/>${A.tag}<em>${nxt.st==='live'?nxt.s1+' : '+nxt.s2:'vs'}</em>${B.tag}<${TeamLogo} x=${B} s=${20}/></b></span></a>`}
${mt&&html`<a class="hero-chip c3" href=${'#/tournament/'+mt.id}><${TourLogo} o=${mt} s=${34}/><span><small>${SITE.s_mainlbl||(ru?'Главный турнир':'Main event')}</small><b>${mt.n}</b></span></a>`}
</div>
<button type="button" class="scrollcue" aria-label="scroll" onClick=${()=>scrollTo({top:Math.round(innerHeight*.82),behavior:'smooth'})}><i></i></button>
</section>`};
