/* Технические работы: видят все, кроме администраторов */
import {html} from '../lib/html.js';
import {SITE} from '../lib/data.js';
import LOGO from '../assets/logo.png';

export const Maintenance=()=>html`<div class="mnt"><div class="mnt-box"><img src=${SITE.logo||LOGO} alt=""/><h1>Технические работы</h1>
<p>${SITE.s_maint_text||'Мы обновляем сайт. Скоро всё снова заработает.'}</p>
<ul><li><b>Что происходит</b>Идут работы над сайтом ${SITE.nm||'CSTT'}.</li><li><b>Когда вернёмся</b>Как только закончим. Загляните чуть позже.</li></ul>
<a href="#/login">Вход для администрации</a></div></div>`;
