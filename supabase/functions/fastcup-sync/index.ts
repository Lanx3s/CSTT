// Supabase Edge Function: слежение за матчем на FASTCUP -> перенос карт, счёта и статистики игроков в матч на сайте.
// Запускается:
//   • по расписанию (pg_cron, каждую минуту) — обрабатывает все матчи с включённым «ИИ-слежением» (fc_sync=1), которые ещё не завершены;
//   • вручную администратором: POST {"match_id": 123}.
// Деплой:  supabase functions deploy fastcup-sync --no-verify-jwt
// Секреты: supabase secrets set ANTHROPIC_API_KEY=... CRON_SECRET=длинная-случайная-строка
//          (необязательно) FASTCUP_HOSTS=fastcup.net   — разрешённые домены ссылок через запятую
//
// ВАЖНО: функция читает ОТКРЫТУЮ страницу матча. Если страница рисуется скриптами и в HTML нет данных, статус будет
// «на странице нет данных» — тогда нужен другой источник (официальный API FASTCUP или договорённость с ними).
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const MODEL = Deno.env.get('ANTHROPIC_MODEL') || 'claude-sonnet-5-5';
const HOSTS = (Deno.env.get('FASTCUP_HOSTS') || 'fastcup.net').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), {status, headers: {'Content-Type': 'application/json'}});

const hostOk = (u: URL) => u.protocol === 'https:' && HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
const norm = (s: string) => (s || '').toLowerCase().replace(/^de_/, '').replace(/[^a-z0-9а-яё]/g, '');
const clamp = (v: unknown, lo: number, hi: number) => {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.').replace('%', '')) : (v as number);
  return typeof n === 'number' && isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null;
};
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);

// загрузка страницы: только https и только разрешённые домены (включая редиректы), таймаут, лимит размера
async function fetchPage(url: string): Promise<string> {
  let cur = new URL(url);
  for (let i = 0; i < 4; i++) {
    if (!hostOk(cur)) throw new Error('домен не разрешён: ' + cur.hostname);
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch(cur, {redirect: 'manual', signal: ctl.signal, headers: {'User-Agent': 'CSTT-match-sync/1.0', 'Accept': 'text/html,application/json'}});
    clearTimeout(t);
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { cur = new URL(r.headers.get('location')!, cur); continue; }
    if (!r.ok) throw new Error('FASTCUP ответил ' + r.status);
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf.length > 3_000_000) throw new Error('страница слишком большая');
    return new TextDecoder().decode(buf);
  }
  throw new Error('слишком много редиректов');
}

// из HTML: встроенные JSON-данные (если есть) + видимый текст
function digest(html: string): string {
  const data: string[] = [];
  for (const m of html.matchAll(/<script[^>]*(?:id="__NEXT_DATA__"|type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/gi)) data.push(m[1].slice(0, 40000));
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return (data.join('\n') + '\n' + text).slice(0, 60000);
}

const SYSTEM = `Из содержимого страницы матча Counter-Strike 2 на FASTCUP извлеки данные и верни ТОЛЬКО JSON без пояснений:
{"state":"upcoming"|"live"|"finished","team_a":строка,"team_b":строка,"maps":[{"name":строка,"a":число|null,"b":число|null,"status":"upcoming"|"live"|"finished","players":[{"team":"a"|"b","nick":строка,"k":число|null,"d":число|null,"a":число|null,"adr":число|null,"kast":число|null,"hs":число|null}]}]}
Правила: "a" — первая команда на странице. Ничего не выдумывай: чего на странице нет — null. Проценты — числом без знака %. Если на странице нет данных матча, верни {"state":"upcoming","team_a":"","team_b":"","maps":[]}.`;

async function ask(text: string) {
  const key = Deno.env.get('ANTHROPIC_API_KEY'); if (!key) throw new Error('не задан ANTHROPIC_API_KEY');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: {'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json'},
    body: JSON.stringify({model: MODEL, max_tokens: 4000, system: SYSTEM, messages: [{role: 'user', content: 'Содержимое страницы:\n' + text}]}),
  });
  if (!r.ok) throw new Error('ИИ-сервис: ' + r.status);
  const out = await r.json();
  const s: string = (out.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('');
  const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('ответ ИИ не разобран');
  return JSON.parse(s.slice(a, b + 1));
}

// формат поля matches.maps: «Mirage 13:9 live | a | 8:4 5:5» (как на сайте)
function parseLine(l: string) {
  const [h, pk, hv] = l.split('|').map(x => x.trim());
  const x = (h || '').match(/^(.+?)(?:\s+(\d+)\s*[:\-]\s*(\d+))?(\s+live)?$/i); if (!x) return null;
  return {m: x[1], a: x[2] != null ? +x[2] : null, b: x[3] != null ? +x[3] : null, live: !!x[4], pick: pk || '', h: hv || ''};
}
const lineOf = (x: any) => x.m + (x.a != null && x.b != null ? ' ' + x.a + ':' + x.b : '') + (x.live ? ' live' : '') + (x.pick || x.h ? ' | ' + (x.pick || '') : '') + (x.h ? ' | ' + x.h : '');

async function syncOne(sb: any, m: any, mapNames: string[]) {
  const stamp = new Date().toISOString();
  const fail = async (msg: string) => { await sb.from('matches').update({fc_status: msg.slice(0, 200), fc_synced_at: stamp}).eq('id', m.id); return {id: m.id, ok: false, msg}; };
  let url: URL; try { url = new URL(m.fc_url); } catch { return fail('некорректная ссылка'); }
  if (!hostOk(url)) return fail('домен ссылки не разрешён (FASTCUP_HOSTS)');
  let page: string; try { page = digest(await fetchPage(m.fc_url)); } catch (e) { return fail('не загрузилась страница: ' + (e as Error).message); }
  if (page.length < 300) return fail('на странице нет данных (возможно, она рисуется скриптами)');
  const h = await sha(page);
  if ((m.fc_status || '').includes('h:' + h)) return {id: m.id, ok: true, skipped: 'без изменений'};

  let d: any; try { d = await ask(page); } catch (e) { return fail((e as Error).message); }
  if (!Array.isArray(d.maps) || !d.maps.length) return fail('матч на странице не найден или ещё не начался');

  // команды на сайте и ориентация a/b
  const {data: teams} = await sb.from('teams').select('id,name,tag').in('id', [m.a, m.b].filter(Boolean));
  const ours = (id: number) => (teams || []).find((t: any) => t.id === id);
  const hit = (name: string, t: any) => t && name && (norm(name) === norm(t.name) || norm(name) === norm(t.tag) || norm(name).includes(norm(t.tag)) && norm(t.tag).length >= 3);
  const A = ours(m.a), B = ours(m.b);
  let swap = false;
  if (hit(d.team_a, A) || hit(d.team_b, B)) swap = false; else if (hit(d.team_a, B) || hit(d.team_b, A)) swap = true;
  else return fail('названия команд на FASTCUP не совпадают с командами матча');

  // карты: сохраняем выбор команды и половины, обновляем счёт
  const old = String(m.maps || '').split('\n').map((x: string) => x.trim()).filter(Boolean).map(parseLine).filter(Boolean) as any[];
  const fixName = (n: string) => mapNames.find(x => norm(x) === norm(n)) || (n.replace(/^de_/i, '').replace(/^./, c => c.toUpperCase()));
  const rows: any[] = []; let wa = 0, wb = 0;
  d.maps.forEach((mp: any, i: number) => {
    if (mp.status === 'upcoming' && mp.a == null) return;
    const a = clamp(swap ? mp.b : mp.a, 0, 60), b = clamp(swap ? mp.a : mp.b, 0, 60);
    const live = mp.status === 'live', prev = old[i];
    rows.push({m: prev && norm(prev.m) === norm(mp.name) ? prev.m : fixName(String(mp.name || '')), a, b, live, pick: prev?.pick || '', h: prev?.h || ''});
    if (!live && a != null && b != null) { if (a > b) wa++; else if (b > a) wb++; }
  });
  const need = Math.ceil((m.bo || 3) / 2), done = wa >= need || wb >= need || d.state === 'finished';
  const upd: any = {maps: rows.map(lineOf).join('\n'), s1: wa, s2: wb, st: done ? 'fin' : 'live', fc_synced_at: stamp, fc_status: 'ok h:' + h};
  const {error} = await sb.from('matches').update(upd).eq('id', m.id);
  if (error) return fail('не записалось: ' + error.message);

  // статистика игроков по картам -> таблица pmaps (сайт сам считает итог матча и профили)
  const {data: pls} = await sb.from('players').select('id,nick,team').in('team', [m.a, m.b].filter(Boolean));
  const byNick = new Map<string, any>((pls || []).map((p: any) => [norm(p.nick), p]));
  const up: any[] = [];
  d.maps.forEach((mp: any, i: number) => {
    if (i >= 9 || mp.status === 'upcoming') return;
    (mp.players || []).forEach((p: any) => {
      const pl = byNick.get(norm(String(p.nick || ''))); if (!pl) return;
      up.push({match: m.id, map: i + 1, player: pl.id, k: clamp(p.k, 0, 99) ?? 0, d: clamp(p.d, 0, 99) ?? 0, a: clamp(p.a, 0, 99) ?? 0, adr: clamp(p.adr, 0, 300) ?? 0, kast: clamp(p.kast, 0, 100) ?? 0, hs: clamp(p.hs, 0, 100) ?? 0});
    });
  });
  if (up.length) { const r = await sb.from('pmaps').upsert(up, {onConflict: 'match,map,player'}); if (r.error) return fail('статистика не записалась: ' + r.error.message); }
  return {id: m.id, ok: true, maps: rows.length, players: up.length, finished: done};
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({error: 'POST only'}, 405);
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  let body: any = {}; try { body = await req.json(); } catch { /* пустое тело — запуск по расписанию */ }

  // доступ: либо секрет планировщика, либо администратор сайта
  const cron = Deno.env.get('CRON_SECRET');
  const viaCron = !!cron && req.headers.get('x-cron-secret') === cron;
  if (!viaCron) {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {global: {headers: {Authorization: req.headers.get('Authorization') || ''}}});
    const {data: u} = await sb.auth.getUser(); if (!u?.user) return json({error: 'Нет доступа'}, 401);
    const {data: adm} = await sb.rpc('is_admin'); if (!adm) return json({error: 'Только для администраторов'}, 403);
  }

  let q = admin.from('matches').select('id,a,b,bo,maps,st,fc_url,fc_status').not('fc_url', 'is', null);
  q = body.match_id ? q.eq('id', +body.match_id) : q.eq('fc_sync', 1).neq('st', 'fin');
  const {data: list, error} = await q.limit(20);
  if (error) return json({error: error.message}, 500);
  const {data: mp} = await admin.from('maps').select('name');
  const names = (mp || []).map((x: any) => x.name);
  const res = [];
  for (const m of list || []) res.push(await syncOne(admin, m, names));
  return json({checked: res.length, results: res});
});
