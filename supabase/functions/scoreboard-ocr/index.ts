// Supabase Edge Function: распознавание таблицы счёта (скриншот/фото) -> статистика игроков по карте.
// Вызывать может только администратор сайта. Ключ ИИ хранится в секретах Supabase и в браузер не попадает.
//
// Деплой:  supabase functions deploy scoreboard-ocr
// Секреты: supabase secrets set ANTHROPIC_API_KEY=sk-ant-...   (необязательно: ANTHROPIC_MODEL=...)
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), {status, headers: {...CORS, 'Content-Type': 'application/json'}});

const MODEL = Deno.env.get('ANTHROPIC_MODEL') || 'claude-sonnet-5-5';
const MEDIA = ['image/jpeg', 'image/png', 'image/webp'];

const SYSTEM = `Ты читаешь скриншот или фото итоговой таблицы счёта матча Counter-Strike 2 и возвращаешь данные строго в JSON.
Правила:
- Верни ТОЛЬКО JSON без пояснений и без markdown.
- Формат: {"map": строка|null, "score": {"a": число|null, "b": число|null}, "players": [{"team": "a"|"b", "nick": строка, "k": число|null, "d": число|null, "a": число|null, "adr": число|null, "kast": число|null, "hs": число|null, "rt": число|null}]}
- "a" — команда, расположенная выше/левее на экране, "b" — вторая.
- Если колонка на картинке не видна или нечитаема — ставь null. НИЧЕГО не выдумывай и не вычисляй.
- KAST и HS — проценты числом без знака %. ADR — число с десятичной частью.
- Ники переписывай как на картинке; если дан список известных ников, исправляй только явные ошибки распознавания в сторону этого списка.
- Если на изображении нет таблицы счёта CS2, верни {"map":null,"score":{"a":null,"b":null},"players":[]}.`;

const num = (v: unknown, lo: number, hi: number) => {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.').replace('%', '')) : (v as number);
  return typeof n === 'number' && isFinite(n) && n >= lo && n <= hi ? n : null;
};

// ближайший известный ник (регистр не важен, допускается одна ошибка распознавания)
const lev = (a: string, b: string) => {
  const d = Array.from({length: a.length + 1}, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const snap = (nick: string, known: string[]) => {
  const n = nick.trim().toLowerCase();
  const exact = known.find(k => k.toLowerCase() === n);
  if (exact) return {nick: exact, matched: true};
  const near = known.filter(k => lev(k.toLowerCase(), n) <= 1 && n.length >= 3);
  return near.length === 1 ? {nick: near[0], matched: true} : {nick: nick.trim(), matched: false};
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers: CORS});
  if (req.method !== 'POST') return json({error: 'POST only'}, 405);
  try {
    // 1) только администратор
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: {headers: {Authorization: req.headers.get('Authorization') || ''}},
    });
    const {data: u} = await sb.auth.getUser();
    if (!u?.user) return json({error: 'Нужно войти в аккаунт'}, 401);
    const {data: adm} = await sb.rpc('is_admin');
    if (!adm) return json({error: 'Доступно только администраторам'}, 403);

    // 2) входные данные
    const body = await req.json();
    const image: string = String(body.image || '').replace(/^data:[^,]+,/, '');
    const media: string = String(body.media_type || 'image/jpeg');
    const known: string[] = Array.isArray(body.nicks) ? body.nicks.map(String).slice(0, 30) : [];
    if (!image || image.length > 7_000_000) return json({error: 'Картинка пустая или слишком большая (до ~5 МБ)'}, 400);
    if (!MEDIA.includes(media)) return json({error: 'Формат: JPEG, PNG или WebP'}, 400);
    const key = Deno.env.get('ANTHROPIC_API_KEY');
    if (!key) return json({error: 'На сервере не задан ANTHROPIC_API_KEY (supabase secrets set …)'}, 500);

    // 3) запрос к модели
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json'},
      body: JSON.stringify({
        model: MODEL, max_tokens: 2000, system: SYSTEM,
        messages: [{role: 'user', content: [
          {type: 'image', source: {type: 'base64', media_type: media, data: image}},
          {type: 'text', text: 'Известные ники игроков этого матча: ' + (known.join(', ') || '— не заданы —') + '. Верни JSON.'},
        ]}],
      }),
    });
    if (!r.ok) return json({error: 'ИИ-сервис вернул ошибку ' + r.status}, 502);
    const out = await r.json();
    const text: string = (out.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('');
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b < a) return json({error: 'Не удалось разобрать ответ ИИ'}, 502);
    const raw = JSON.parse(text.slice(a, b + 1));

    // 4) проверка и очистка чисел (всё вне допустимых границ превращается в null)
    const players = (Array.isArray(raw.players) ? raw.players : []).slice(0, 20).map((p: any) => {
      const s = snap(String(p.nick || ''), known);
      return {
        team: p.team === 'b' ? 'b' : 'a', nick: s.nick, matched: s.matched,
        k: num(p.k, 0, 99), d: num(p.d, 0, 99), a: num(p.a, 0, 99),
        adr: num(p.adr, 0, 300), kast: num(p.kast, 0, 100), hs: num(p.hs, 0, 100), rt: num(p.rt, 0, 5),
      };
    }).filter((p: any) => p.nick);
    return json({
      map: typeof raw.map === 'string' ? raw.map.slice(0, 40) : null,
      score: {a: num(raw.score?.a, 0, 60), b: num(raw.score?.b, 0, 60)},
      players,
    });
  } catch (e) {
    return json({error: 'Ошибка: ' + (e as Error).message}, 500);
  }
});
