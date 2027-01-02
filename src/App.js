import {useState,useEffect} from 'react';
import {html} from './lib/html.js';
import {SITE,MS,DEMO,team,refreshMatch,match as matchById} from './lib/data.js';
import {useAuth} from './lib/auth.js';
import {lang,setLang,t,NAV,L} from './lib/i18n.js';
import {byTime,byRecent} from './lib/calc.js';
import {TeamLogo} from './components/common.js';
import {SearchBox} from './components/SearchBox.js';
import LOGO from './assets/logo.png';
import {Login,Profile} from './pages/Account.js';
import {User,Users} from './pages/User.js';
import {Home} from './pages/Home.js';
import {OrgApply} from './pages/OrgApply.js';
import {OrgCabinet} from './admin/Org.js';
import {News,NewsPost} from './pages/News.js';
import {Match} from './pages/Match.js';
import {Matches} from './pages/Matches.js';
import {Tours} from './pages/Tours.js';
import {Tour} from './pages/Tour.js';
import {Rank} from './pages/Rank.js';
import {Teams} from './pages/Teams.js';
import {Team} from './pages/Team.js';
import {Players} from './pages/Players.js';
import {Player} from './pages/Player.js';
import {Stats} from './pages/Stats.js';
import {Search} from './pages/Search.js';
import {Forum} from './pages/Forum.js';
import {TeamApply} from './pages/TeamApply.js';
import {PlayerStats} from './pages/PlayerStats.js';
import {Reset} from './pages/Reset.js';
import {Support} from './pages/Support.js';
import {useSupportBadge} from './lib/support.js';
import {TourReg} from './pages/TourReg.js';
import {Hall} from './pages/Hall.js';
import {Hub} from './pages/Hub.js';
import {Year,YearBanner,Decor} from './pages/Year.js';
import {GrandFinal,Socials} from './components/Extra.js';
import {Admin} from './admin/Admin.js';
import {initFx} from './lib/fx.js';

/* иконки меню (одна линия, цвет берут от текста) */
const NI={
  news:'M4 5h12a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2V5zM18 9h2v8a2 2 0 0 1-2 2M8 9h6M8 13h6M8 16h3',
  tournaments:'M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4.2M16 6h3a3 3 0 0 1-3 4.2M12 13v4M9 20h6M10 17h4',
  hall:'M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z',
  matches:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 1v5M12 18v5M1 12h5M18 12h5M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  rankings:'M4 20v-8h5v8M9.5 20V5h5v15M15 20v-5h5v5',
  teams:'M9 5a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 9 5zM3 20c0-3.3 2.7-6 6-6s6 2.700 6 6M17 7.500a2.500 2.500 0 1 1 0 5M16.500 14.200c2.700.3 4.500 2.500 4.500 5.300',
  players:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4.400 3.600-8 8-8s8 3.600 8 8',
  stats:'M3 20h18M5 16l4-5 4 3 6-8M16 6h3v3',
  hub:'M3 5h13v9H8l-5 4V5zM9 17h8l4 3V9h-2',
  forum:'M4 5h16v11H9.500L4 20.500V5zM8 9h8M8 12h5'};
const NavIc=({k})=>NI[k]?html`<svg class="ni" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d=${NI[k]}/></svg>`:null;

import {Inbox,MailBell} from './pages/Inbox.js';
import {MyTeam} from './pages/MyTeam.js';
import {Maintenance,MaintAuth} from './pages/Maintenance.js';
const parse=()=>location.hash.replace(/^#\/?/,'').split('/');
const ROUTES={hub:Hub,year:Year,'':Home,news:News,matches:Matches,match:Match,tournaments:Tours,tournament:Tour,rankings:Rank,teams:Teams,team:Team,players:Players,player:Player,stats:Stats,search:Search,forum:Forum,apply:TeamApply,organizer:OrgApply,pcard:PlayerStats,reset:Reset,support:Support,tourreg:TourReg,login:Login,profile:Profile,user:User,users:Users,hall:Hall,inbox:Inbox,myteam:MyTeam};

const Ticker=()=>{
  const live=MS.filter(m=>m.st==='live'),up=MS.filter(m=>m.st==='up').sort(byTime).slice(0,8),fin=MS.filter(m=>m.st==='fin').sort(byRecent).slice(0,6);
  const l=[...live,...up,...fin];if(!l.length)return null;
  return html`<div class="strip"><div class="wrap sw">${l.map(m=>{const A=team(m.a),B=team(m.b),f=m.st==='fin';return html`<a class=${'tk '+m.st} key=${m.id} href=${'#/match/'+m.id}><div class="tkh"><span class=${m.st==='live'?'live':''}>${m.st==='live'?'LIVE':m.st==='fin'?t('finished'):[m.d,m.tm].filter(Boolean).join(' ')}</span><span>BO${m.bo}</span></div><div class=${f&&m.s1>m.s2?'w':''}><${TeamLogo} x=${A} s=${16}/><span class="tn">${A.tag}</span><b>${m.st==='up'?'–':m.s1}</b></div><div class=${f&&m.s2>m.s1?'w':''}><${TeamLogo} x=${B} s=${16}/><span class="tn">${B.tag}</span><b>${m.st==='up'?'–':m.s2}</b></div></a>`})}</div></div>`};

const ToTop=()=>{const [v,sv]=useState(false);useEffect(()=>{const h=()=>sv(scrollY>700);addEventListener('scroll',h,{passive:true});return()=>removeEventListener('scroll',h)},[]);return v?html`<button class="totop" title="Наверх" onClick=${()=>scrollTo({top:0,behavior:'smooth'})}>↑</button>`:null};

export const App=()=>{
  const au=useAuth(),[,f]=useState(0),[r,sr]=useState(parse()),[menu,setMenu]=useState(false),supN=useSupportBadge(au);
  useEffect(()=>{initFx()},[]);
  useEffect(()=>{const h=()=>{sr(parse());setMenu(false);scrollTo(0,0)};addEventListener('hashchange',h);return()=>removeEventListener('hashchange',h)},[]);
  useEffect(()=>{document.title=(SITE.nm||'CSTT')+' — Counter-Strike 2'},[]);
  /* высота шапки для мобильной версии (шапка там зафиксирована, контент сдвигается на её высоту) */
  useEffect(()=>{const set=()=>{const h=document.querySelector('header.top');h&&document.documentElement.style.setProperty('--hh',h.offsetHeight+'px')};set();addEventListener('resize',set);const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(set):null,h=document.querySelector('header.top');ro&&h&&ro.observe(h);return()=>{removeEventListener('resize',set);ro&&ro.disconnect()}},[r[0]==='admin']);
  /* навигация шапки: активный пункт сам прокручивается в видимую область; колесо мыши над меню листает его влево-вправо */
  useEffect(()=>{const n=document.querySelector('.hnav');if(!n)return;const on=n.querySelector('a.on');if(on){const l=on.offsetLeft-(n.clientWidth-on.offsetWidth)/2;n.scrollLeft=Math.max(0,l)}
    const w=e=>{if(n.scrollWidth>n.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){n.scrollLeft+=e.deltaY;e.preventDefault()}};n.addEventListener('wheel',w,{passive:false});return()=>n.removeEventListener('wheel',w)},[r[0],lang]);
  /* страница идущего матча сама перечитывает его раз в 15 секунд (счёт, карты, статус) */
  const mid=r[0]==='match'?+r[1]:0,mlive=mid&&(()=>{const m=matchById(mid);return !!m&&m.st!=='fin'&&(m.st==='live'||m.ai>0)})();
  useEffect(()=>{if(!mlive)return;let on=true;const i=setInterval(async()=>{if(document.hidden)return;if(await refreshMatch(mid)&&on)f(x=>x+1)},15000);return()=>{on=false;clearInterval(i)}},[mid,mlive]);
  const myA=useAuth();
  const setL=v=>{setLang(v);f(x=>x+1)};
  if(r[0]==='admin')return html`<${Admin}/>`;
  if(r[0]==='org'&&!(SITE.s_maint==='on'&&!myA.admin))return html`<${OrgCabinet}/>`;
  if(SITE.s_maint==='on'&&!myA.admin){if(!myA.ready)return null;
    /* вошедшему (не админу) форма входа не нужна; восстановление пароля само входит в аккаунт на середине пути, поэтому показываем его всегда */
    return r[0]==='reset'||(r[0]==='login'&&!myA.user)?html`<${MaintAuth} page=${r[0]}/>`:html`<${Maintenance}/>`}
  const P=(r[0]==='news'&&r[1])?NewsPost:ROUTES[r[0]]||Home,hide=(SITE.nav_hide||'').split(',').map(x=>x.trim());
    const act=h=>r[0]===h||(h==='tournaments'&&r[0]==='tournament')||(h==='matches'&&r[0]==='match')||(h==='teams'&&r[0]==='team')||(h==='players'&&r[0]==='player');
    const ru=lang==='ru';
    return html`<div class=${'app'+(menu?' menu-open':'')}>
<div class="shell">
<header class=${'top'+(menu?' open':'')}><div class="wrap hin"><a class="logo" href="#/"><span class="lg-o"><img src=${SITE.logo||LOGO} alt=""/></span><b>${SITE.nm||'CSTT'}</b></a>
<button type="button" class="burger" aria-label="Menu" aria-expanded=${menu} onClick=${()=>setMenu(v=>!v)}><i></i><i></i><i></i></button>
<${SearchBox}/>
<nav class="hnav">${NAV.filter(([k])=>!hide.includes(k)).map(([k,h],i)=>html`<a key=${k} style=${{'--i':i}} href=${'#/'+h} class=${act(h)?'on':''}><${NavIc} k=${k}/><span>${t(k)}</span></a>`)}<a href="#/myteam" class=${r[0]==='myteam'?'on':''}><${NavIc} k="teams"/><span>Моя команда</span></a></nav>
<div class="tools">
<a class="rs" href="#/search" title=${t('search')} aria-label=${t('search')}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/></svg></a>
<a class=${'sup-ic'+(supN>0?' has':'')} href=${au.admin?'#/admin/support':'#/support'} title=${ru?'Поддержка':'Support'} aria-label=${ru?'Поддержка':'Support'}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8" cy="11" r="1.2" fill="currentColor"/><circle cx="12" cy="11" r="1.2" fill="currentColor"/><circle cx="16" cy="11" r="1.2" fill="currentColor"/></svg>${supN>0&&html`<b>${supN>9?'9+':supN}</b>`}</a>
<${MailBell} au=${au}/>
${au.user?html`<a class="usr" href="#/profile">${au.profile&&au.profile.avatar?html`<img src=${au.profile.avatar} alt=""/>`:html`<i>${((au.profile&&au.profile.nick)||'?')[0]}</i>`}<span>${(au.profile&&au.profile.nick)||''}</span></a>`:html`<a class="btn" href="#/login">${t('signin')}</a>`}</div></div></header>
<div class="menu-veil" onClick=${()=>setMenu(false)}></div>
<div class="stage">
${SITE.ann_text&&html`<div class="annbar" style=${SITE.ann_col?{background:SITE.ann_col}:{}}>${SITE.ann_url?html`<a href=${SITE.ann_url}>${SITE.ann_text}</a>`:SITE.ann_text}</div>`}
${DEMO&&html`<div class="annbar demo">${t('demo')}</div>`}
${SITE.s_strip!=='0'&&html`<${Ticker}/>`}
<${Decor}/><main class="wrap">${!r[0]&&html`<${YearBanner}/>`}<div class="pg" key=${r.join('/')}><${P} id=${r[1]} q=${r[1]} tab=${r[2]}/></div></main>
<footer><div class="wrap"><div class="fl0"><img src=${SITE.logo||LOGO} alt=""/><b>${SITE.nm||'CSTT'}</b></div>${SITE.about&&html`<p class="fa">${SITE.about}</p>`}
<${Socials}/><div class="fl"><a href="#/support">${ru?'Поддержка':'Support'}</a><a href="#/apply">${ru?'Изменить состав команды':'Edit team roster'}</a><a href="#/organizer">${ru?'Стать организатором':'Become an organizer'}</a>${au.org&&au.org.length>0&&html`<a href="#/org">${ru?'Кабинет организатора':'Organizer panel'}</a>`}${SITE.email&&html`<a href=${'mailto:'+SITE.email}>${SITE.email}</a>`}</div>
<div class="mu">${SITE.ft||'© 2026 CSTT · Counter-Strike 2'}</div></div></footer></div></div><${ToTop}/></div>`};
