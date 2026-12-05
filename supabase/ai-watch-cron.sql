/* CSTT · расписание для ИИ-слежения за матчами.
   Выполните ОДИН раз в Supabase → SQL Editor, предварительно заменив три значения:
     ВАШ_PROJECT_REF   — из адреса проекта: https://ВАШ_PROJECT_REF.supabase.co
     ВАШ_ANON_KEY      — Project Settings → API → anon public
     ВАШ_CRON_SECRET   — ТА ЖЕ строка, что вы задали секретом CRON_SECRET у функции
   Раз в 30 секунд будит функцию ai-watch. Если матчей с включённым слежением нет, функция ничего не делает и ИИ не вызывается.
   Для бесплатного уровня Gemini лучше раз в минуту: замените '30 seconds' на '* * * * *'. */
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('ai-watch','30 seconds',$$
  select net.http_post(
    url:='https://ВАШ_PROJECT_REF.supabase.co/functions/v1/ai-watch',
    headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer ВАШ_ANON_KEY','x-cron-secret','ВАШ_CRON_SECRET'),
    body:='{}'::jsonb)
$$);

/* Если Supabase ругается на '30 seconds', замените его на '* * * * *' (раз в минуту).
   Остановить расписание:  select cron.unschedule('ai-watch');
   Проверить, что работает: select * from cron.job_run_details order by start_time desc limit 5; */
