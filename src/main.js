import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {html} from './lib/html.js';
import {fetchAll,load} from './lib/data.js';
import {lang} from './lib/i18n.js';
import {refreshAuth} from './lib/auth.js';
import {App} from './App.js';
import newCss from './styles/app.css?inline';
import classicCss from './styles/classic.css?inline';

/* две версии оформления: старая (по умолчанию) и новая */
const readUi=()=>{try{return localStorage.getItem('cstt-ui')==='new'?'new':'classic'}catch(e){return 'classic'}};
/* подключается только одна таблица стилей; смена версии перезагружает страницу */
const UI=readUi();
document.documentElement.classList.toggle('ui-classic',UI==='classic');
const sheet=document.createElement('style');sheet.textContent=UI==='classic'?classicCss:newCss;document.head.appendChild(sheet);
const UiSwitch=({ui,set})=>{const ru=lang==='ru';return html`<div class="uisw" role="group" aria-label=${ru?'Версия сайта':'Site version'}><span>${ru?'Дизайн':'Design'}</span>${[['classic',ru?'Старый':'Classic'],['new',ru?'Новый':'New']].map(([k,n])=>html`<button type="button" key=${k} class=${ui===k?'on':''} aria-pressed=${ui===k} onClick=${()=>set(k)}>${n}</button>`)}</div>`};

const Root=()=>{
  const ui=UI,pick=u=>{if(u===ui)return;try{localStorage.setItem('cstt-ui',u)}catch(e){return}location.reload()};
  const [s,ss]=useState('load'),[e,se]=useState('');
  const go=()=>{ss('load');fetchAll().then(d=>{load(d);ss('ok')}).catch(x=>{se(x.message);ss('err')})};
  useEffect(go,[]);
  if(s==='ok'||(location.hash.startsWith('#/admin')||location.hash.startsWith('#/org/')||location.hash==='#/org'))return html`<div class="uiroot"><${App} ui=${ui}/><${UiSwitch} ui=${ui} set=${pick}/></div>`;
  const ru=lang==='ru';
  return html`<div class="boot">${s==='load'?(ru?'Загрузка…':'Loading…'):html`<div><p>${(ru?'Не удалось загрузить данные: ':'Failed to load data: ')+e}</p><button onClick=${go}>${ru?'Повторить':'Retry'}</button></div>`}</div>`};
refreshAuth();
createRoot(document.getElementById('root')).render(html`<${Root}/>`);
