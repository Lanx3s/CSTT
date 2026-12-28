
-- v28: до 7 запасных, стиль плашек турниров
alter table site add column if not exists s_tcard text;
create or replace function public.submit_team_edit(p_team bigint,p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare x jsonb;
begin
  if not exists(select 1 from team_apps where uid=auth.uid() and team_id=p_team and status='approved') then raise exception 'Нет прав на эту команду'; end if;
  if exists(select 1 from team_edits where team=p_team and status='pending') then raise exception 'Запрос уже на рассмотрении'; end if;
  if jsonb_array_length(coalesce(p->'players','[]')) not between 1 and 15 then raise exception 'В составе должно быть от 1 до 15 игроков'; end if;
  for x in select * from jsonb_array_elements(p->'players') loop
    if coalesce(x->>'nick','') !~ '^[A-Za-z0-9_]{2,20}$' or public.cstt_bad(x->>'nick') then raise exception 'Недопустимый ник: %',x->>'nick'; end if;
  end loop;
  if public.cstt_bad(coalesce(p->>'about','')||' '||coalesce(p->>'coach','')) or public.cstt_pii(coalesce(p->>'about','')) then raise exception 'Описание или тренер содержат недопустимые данные'; end if;
  insert into team_edits(uid,team,data) values(auth.uid(),p_team,p);
end $$;
create or replace function public.submit_team_app(p jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare
  me uuid:=auth.uid(); v_name text:=btrim(coalesce(p->>'name','')); v_tag text:=upper(btrim(coalesce(p->>'tag','')));
  v_cc text:=upper(btrim(coalesce(p->>'cc',''))); v_coach text:=nullif(btrim(coalesce(p->>'coach','')),'');
  v_logo text:=coalesce(p->>'logo',''); v_about text:=nullif(btrim(coalesce(p->>'about','')),'');
  v_col text:=nullif(btrim(coalesce(p->>'col','')),''); v_col2 text:=nullif(btrim(coalesce(p->>'col2','')),'');
  v_key text:=nullif(p->>'key',''); v_mode text:=coalesce(nullif(p->>'mode',''),'5x5'); need int; maxsub int; v_elo int; v_sum int:=0; v_cnt int:=0;
  pl jsonb:=coalesce(p->'players','[]'::jsonb); x jsonb; clean jsonb:='[]'::jsonb; nicks text[]:='{}';
  mains int:=0; subs int:=0; img text:=null; nk text; rl text; pn text; pa int; pe int; pc text; is_sub boolean; prefix text; new_id bigint; stm text; steams text[]:='{}'; dc text; dcs text[]:='{}';
begin
  if me is null then raise exception 'Войдите в аккаунт, чтобы отправить заявку'; end if;
  if v_mode not in ('5x5','2x2') then raise exception 'Формат команды: 5x5 или 2x2'; end if;
  need:=case when v_mode='2x2' then 2 else 5 end; maxsub:=case when v_mode='2x2' then 3 else 7 end;
  prefix:='^https://[A-Za-z0-9.-]+/storage/v1/object/public/applications/'||me::text||'/[A-Za-z0-9._-]{1,120}$';
  if v_key is not null then
    select id into new_id from team_apps where uid=me and client_key=v_key;
    if found then return jsonb_build_object('ok',true,'id',new_id,'dup',true); end if;
  end if;
  if (select count(*) from team_apps where uid=me and status='pending')>=2 then raise exception 'У вас уже есть 2 заявки на рассмотрении — дождитесь ответа администратора'; end if;
  if (select count(*) from team_apps where uid=me and created_at>now()-interval '24 hours')>=5 then raise exception 'Слишком много заявок за сутки, попробуйте позже'; end if;
  if v_name !~ '^[A-Za-z0-9]+( [A-Za-z0-9]+)*$' or char_length(v_name) not between 2 and 32 then raise exception 'Название команды: 2–32 символа, только латиница, цифры и пробелы'; end if;
  if public.cstt_bad(v_name) then raise exception 'Название команды содержит недопустимые слова'; end if;
  if v_tag !~ '^[A-Z0-9]{2,4}$' then raise exception 'Сокращение команды — строго от 2 до 4 символов (латиница и цифры)'; end if;
  if public.cstt_bad(v_tag) then raise exception 'Сокращение содержит недопустимые слова'; end if;
  if v_cc='' then v_cc:='EU'; end if;
  if v_cc !~ '^[A-Z]{2}$' then raise exception 'Код страны — две латинские буквы (например RU, EU, UA)'; end if;
  if v_coach is not null and (v_coach !~ '^[A-Za-zА-Яа-яЁё''’.-]+ [«"“]?[A-Za-z0-9_]+[»"”]? [A-Za-zА-Яа-яЁё''’.-]+$' or char_length(v_coach)>60 or public.cstt_bad(v_coach)) then raise exception 'Тренер: формат Имя «Ник» Фамилия'; end if;
  if v_about is not null and (char_length(v_about)>600) then raise exception 'Описание команды — не больше 600 символов'; end if;
  if v_about is not null and public.cstt_bad(v_about) then raise exception 'Описание содержит недопустимые слова'; end if;
  if v_about is not null and public.cstt_pii(v_about) then raise exception 'В описании нельзя указывать почту, телефоны, ссылки и личные контакты'; end if;
  if v_col is null then raise exception 'Выберите основной цвет команды'; end if;
  if v_col2 is null then raise exception 'Выберите дополнительный цвет команды'; end if;
  if v_col is not null and v_col !~ '^#[0-9A-Fa-f]{6}$' then raise exception 'Основной цвет: формат #RRGGBB'; end if;
  if v_col2 is not null and v_col2 !~ '^#[0-9A-Fa-f]{6}$' then raise exception 'Дополнительный цвет: формат #RRGGBB'; end if;
  if v_logo !~ prefix then raise exception 'Логотип не загружен или загружен не через форму'; end if;
  if jsonb_typeof(pl)<>'array' then raise exception 'Некорректный список игроков'; end if;
  for x in select value from jsonb_array_elements(pl) loop
    nk:=btrim(coalesce(x->>'nick','')); rl:=btrim(coalesce(x->>'role','')); pn:=nullif(btrim(coalesce(x->>'name','')),'');
    pc:=upper(btrim(coalesce(x->>'cc',''))); img:=coalesce(x->>'photo',''); is_sub:=coalesce((x->>'sub')::boolean,false);
    pa:=null; pe:=null; stm:=btrim(coalesce(x->>'steam',''));
    if nk !~ '^[A-Za-z0-9_]{2,20}$' then raise exception 'Никнейм «%»: 2–20 символов, только латиница, цифры и _',nk; end if;
    if public.cstt_bad(nk) then raise exception 'Никнейм «%» содержит недопустимые слова',nk; end if;
    if lower(nk)=any(nicks) then raise exception 'Никнейм «%» указан дважды',nk; end if;
    nicks:=nicks||lower(nk);
    dc:=btrim(coalesce(x->>'discord',''));
    if dc !~ '^[a-z0-9_.]{2,32}$' or position('..' in dc)>0 then raise exception 'Игрок %: укажите Discord никнейм (2–32 символа: латиница, цифры, _ и точка)',nk; end if;
    if dc=any(dcs) then raise exception 'Discord % указан у двух игроков',dc; end if;
    dcs:=dcs||dc;
    if rl !~ '^[A-Za-z ]{2,16}$' then raise exception 'Игрок %: укажите игровую роль',nk; end if;
    if pc='' then pc:='EU'; end if;
    if pc !~ '^[A-Z]{2}$' then raise exception 'Игрок %: код страны — две латинские буквы',nk; end if;
    if pn is not null and (pn !~ '^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё ''’.-]{0,38}$' or public.cstt_bad(pn)) then raise exception 'Игрок %: имя и фамилия — только буквы',nk; end if;
    if nullif(x->>'age','') is not null then
      if (x->>'age') !~ '^[0-9]{1,2}$' or (x->>'age')::int not between 10 and 60 then raise exception 'Игрок %: возраст от 10 до 60',nk; end if;
      pa:=(x->>'age')::int; end if;
    if nullif(x->>'elo','') is not null then
      if (x->>'elo') !~ '^[0-9]{3,4}$' or (x->>'elo')::int not between 100 and 6000 then raise exception 'Игрок %: FACEIT ELO от 100 до 6000',nk; end if;
      pe:=(x->>'elo')::int; end if;
    /* v6_23: фото и Steam ID необязательны: пустые значения принимаются, админ добавит позже; заполненные проверяются как раньше */
    if img<>'' and img !~ prefix then raise exception 'Игрок %: фотография указана неверно',nk; end if;
    if stm<>'' then
      if stm !~ '^7656119[0-9]{10}$' then raise exception 'Игрок %: Steam ID указан неверно (SteamID64 — 17 цифр) или оставьте поле пустым',nk; end if;
      if stm=any(steams) then raise exception 'Steam ID % указан у двух игроков',stm; end if;
      steams:=steams||stm;
      if exists(select 1 from player_steam s join players pp on pp.id=s.player where s.steam=stm and lower(pp.nick)<>lower(nk)) then raise exception 'Игрок %: этот Steam ID уже зарегистрирован на сайте за другим игроком',nk; end if;
    end if;
    if is_sub then subs:=subs+1; else mains:=mains+1; if pe is not null then v_sum:=v_sum+pe; v_cnt:=v_cnt+1; end if; end if;
    clean:=clean||jsonb_build_object('nick',nk,'discord',dc,'photo',img,'role',rl,'cc',pc,'name',pn,'age',pa,'elo',pe,'sub',is_sub,'steam',stm);
  end loop;
  if mains<>need then raise exception 'В основном составе должно быть ровно % игроков',need; end if;
  if subs>maxsub then raise exception 'Запасных игроков — не больше %',maxsub; end if;
  if nullif(btrim(coalesce(p->>'elo','')),'') is not null then
    if (p->>'elo') !~ '^[0-9]{3,4}$' or (p->>'elo')::int not between 100 and 6000 then raise exception 'AVG ELO от 100 до 6000'; end if;
    v_elo:=(p->>'elo')::int;
  elsif v_cnt=need then v_elo:=round(v_sum/need::numeric);
  else raise exception 'Укажите AVG ELO основного состава'; end if;
  if exists(select 1 from teams where lower(name)=lower(v_name) or lower(tag)=lower(v_tag)) then raise exception 'Команда с таким названием или сокращением уже есть на сайте'; end if;
  if exists(select 1 from team_apps where status='pending' and (lower(name)=lower(v_name) or lower(tag)=lower(v_tag))) then raise exception 'Заявка с таким названием или сокращением уже на рассмотрении'; end if;
  insert into team_apps(uid,name,tag,cc,coach,logo,col,col2,elo,about,players,client_key,mode)
    values(me,v_name,v_tag,v_cc,v_coach,v_logo,v_col,v_col2,v_elo,v_about,clean,v_key,v_mode) returning id into new_id;
  return jsonb_build_object('ok',true,'id',new_id);
end $$;
