/* Технические работы: видят все, кроме администраторов */
import {html} from '../lib/html.js';
import {SITE} from '../lib/data.js';
import {useAuth} from '../lib/auth.js';
import {sb} from '../lib/supabase.js';
import {Login} from './Account.js';
import {Reset} from './Reset.js';
import LOGO from '../assets/logo.png';

/* вход, регистрация и восстановление пароля во время работ: только карточка, без шапки и остального сайта */
export const MaintAuth=({page})=>html`<div class="mnt-auth">${page==='reset'?html`<${Reset}/>`:html`<${Login}/>`}<a class="mnt-back" href="#/">← Технические работы</a></div>`;

export const Maintenance=()=>{const au=useAuth();return html`<div class="mnt"><div class="mnt-box"><img src=${SITE.logo||LOGO} alt=""/><h1>Технические работы</h1>
<p>${SITE.s_maint_text||'Мы обновляем сайт. Скоро всё снова заработает.'}</p>
<ul><li><b>Что происходит</b>Идут работы над сайтом ${SITE.nm||'CSTT'}.</li><li><b>Когда вернёмся</b>Как только закончим. Загляните чуть позже.</li></ul>
${au.user?html`<div class="mnt-acc"><span>Вы вошли${au.profile&&au.profile.nick?' как '+au.profile.nick:''}. Сайт откроется после окончания работ.</span><button type="button" class="lnk" onClick=${()=>sb.auth.signOut()}>Выйти</button></div>`:html`<a class="btn mnt-in" href="#/login">Вход и регистрация</a>`}</div></div>`};
