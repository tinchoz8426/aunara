-- Pruebas de los permisos de la base: qué puede y qué no puede hacer cada uno.
-- Las corre tests/base/probar.sh sobre una base vacía y descartable.
--
--   prueba.soy(quien)            las consultas que siguen las hace esa persona
--   prueba.falla(consulta, qué)  la base tiene que rechazarla
--   prueba.da(consulta, v, qué)  tiene que devolver ese valor
\set ON_ERROR_STOP 1
\set QUIET 1
\pset tuples_only on
\pset format unaligned
set client_min_messages = warning;

create schema prueba;
create table prueba.resultados (n int generated always as identity, ok boolean, que text, detalle text);
create table prueba.personas (nombre text primary key, id uuid, rol text);

create function prueba.anota(p_ok boolean, p_que text, p_detalle text) returns void
language sql security definer as $$ insert into prueba.resultados (ok, que, detalle) values (p_ok, p_que, p_detalle) $$;

create function prueba.persona(p_nombre text) returns prueba.personas
language sql stable security definer as $$ select * from prueba.personas where nombre = p_nombre $$;

create function prueba.soy(p_nombre text) returns void language plpgsql as $$
declare p prueba.personas := prueba.persona(p_nombre);
begin
  if p.nombre is null then raise exception 'No existe %', p_nombre; end if;
  perform set_config('prueba.uid', coalesce(p.id::text, ''), false), set_config('role', p.rol, false);
end $$;

create function prueba.falla(p_sql text, p_que text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    -- Un error de escritura en la prueba no cuenta como rechazo
    perform prueba.anota(sqlstate not in ('42601', '42P01', '42703', '42883', '42P02'), p_que, sqlerrm);
    return;
  end;
  perform prueba.anota(false, p_que, 'la base lo permitió');
end $$;

create function prueba.da(p_sql text, p_valor text, p_que text) returns void language plpgsql as $$
declare v text;
begin
  execute p_sql into v;
  perform prueba.anota(v is not distinct from p_valor, p_que, format('dio "%s" y tenía que dar "%s"', v, p_valor));
exception when others then
  perform prueba.anota(false, p_que, sqlerrm);
end $$;

grant usage on schema prueba to anon, authenticated, service_role;

-- ---------- Las personas ----------
insert into auth.users (email) values ('ana@x.com'), ('leo@x.com'), ('sofi@x.com');
insert into auth.users (email, raw_user_meta_data) values ('visita@visita.invalid', '{"guest": true}'), ('otra@visita.invalid', '{"guest": true}');
update public.profiles set role = 'admin' where email = 'ana@x.com';
insert into prueba.personas
  select split_part(email, '@', 1), id, 'authenticated' from auth.users
  union all values ('nadie', null::uuid, 'anon'), ('servidor', null, 'service_role'), ('postgres', null, 'none');
\set leo '(prueba.persona(''leo'')).id'

-- ---------- Altas ----------
select prueba.da('select count(*) from public.profiles', '3', 'cada empleado tiene perfil y las visitas no');
select prueba.da('select count(*) from public.desks where owner is not null', '3', 'cada empleado recibe un escritorio');
select prueba.da($$select role from public.profiles where email = 'leo@x.com'$$, 'employee', 'se entra siempre como empleado, no como admin');
select prueba.falla($$insert into auth.users (email, raw_app_meta_data) values ('x@x.com', '{"provider": "azure"}')$$, 'una cuenta de Microsoft desconocida no entra');
select prueba.falla($$insert into auth.users (email, raw_app_meta_data) values ('y@gmail.com', '{"provider": "google"}')$$, 'una cuenta de Google desconocida no entra');

-- ---------- Reglas generales: valen también para lo que se agregue ----------
select prueba.da($$select string_agg(relname, ', ') from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity$$,
  null, 'todas las tablas tienen RLS');
select prueba.da($$select string_agg(tablename || ': ' || policyname, ', ') from pg_policies where schemaname = 'public' and (qual = 'true' or with_check = 'true')$$,
  null, 'ninguna política deja pasar a cualquiera');
select prueba.da($$select string_agg(p.proname, ', ' order by p.proname) from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.prosecdef and p.prorettype <> 'trigger'::regtype and has_function_privilege('anon', p.oid, 'execute')
    and p.proname not in ('is_admin', 'is_member', 'is_cosmetic_unlocked', 'my_unlocked_cosmetics', 'checkin')$$,
  null, 'sin sesión no se puede llamar a ninguna función nueva');
select prueba.da($$select string_agg(proname, ', ') from pg_proc where pronamespace = 'public'::regnamespace and prosecdef and not coalesce(proconfig::text like '%search_path%', false)$$,
  null, 'las funciones con permisos elevados fijan su search_path');

-- ---------- Datos para probar ----------
select prueba.soy('leo');
insert into public.chat_messages (sender, body) select auth.uid(), 'hola a todos';
insert into public.chat_messages (sender, recipient, body) select auth.uid(), (prueba.persona('ana')).id, 'privado';
select public.leave_desk_note((prueba.persona('ana')).id, 'una notita') \g /dev/null
select token as token, id as visita from public.create_visit('Cliente', 'office_1', 2) \gset
select prueba.soy('servidor');
select public.admit_guest(:'token', (prueba.persona('visita')).id, 'Vero', '#3a86ff', 'female') \g /dev/null

-- ---------- Sin sesión y visitas: no leen nada de la oficina ----------
select prueba.soy('postgres');
select string_agg(format($$select prueba.soy('%s'); select prueba.da('select count(*) from (select 1 from public.%I limit 1) t', '0', '%s no lee %s');$$, q, t, q, t), ' ') as lecturas
  from unnest(array['visita']) q, unnest(array['profiles', 'office_settings', 'birthdays', 'announcements', 'chat_messages', 'desks', 'desk_setups', 'daily_notes', 'desk_notes', 'room_locks', 'cosmetics', 'player_stats']) t \gset
:lecturas
select prueba.da('select count(*) from (select id from public.visits) t', '0', 'visita no lee visits');
select prueba.da('select count(*) from public.guests', '0', 'visita no lee guests');
select prueba.falla($$insert into public.chat_messages (sender, body) values (auth.uid(), 'spam')$$, 'visita no escribe en el chat');
select prueba.falla($$select * from public.create_visit('Otra', 'office_1', 2)$$, 'visita no invita a nadie');
select prueba.falla($$select public.leave_desk_note((prueba.persona('ana')).id, 'x')$$, 'visita no deja notitas');
select prueba.da($$select public.my_visit() ->> 'name'$$, 'Cliente', 'visita ve los datos de su propia visita');
select prueba.soy('otra');
select prueba.da('select public.my_visit()::text', null, 'una cuenta sin visita vigente no ve nada');
select prueba.soy('nadie');
select prueba.da('select count(*) from public.profiles', '0', 'sin sesión no se leen perfiles');
select prueba.falla('select count(*) from public.chat_messages', 'sin sesión no se lee el chat');
select prueba.falla('select count(*) from public.desk_notes', 'sin sesión no se leen notitas');
select prueba.falla(format('select public.visit_info(%L)', :'token'), 'sin sesión no se consultan links de visita');

-- ---------- Empleado ----------
select prueba.soy('leo');
select prueba.da('select count(*) from public.profiles', '3', 'un empleado ve a sus compañeros');
select prueba.da($$with c as (update public.profiles set role = 'admin', display_name = 'Jefe', email = 'z@z.com' where id = auth.uid() returning *) select role || ' ' || display_name || ' ' || email from c$$,
  'employee leo leo@x.com', 'un empleado no se hace admin ni cambia su nombre o email');
select prueba.da($$with c as (update public.profiles set color = '#000000' where email = 'ana@x.com' returning 1) select count(*) from c$$, '0', 'un empleado no cambia a otro');
select prueba.falla($$update public.profiles set accessory = 'crown' where id = auth.uid()$$, 'un empleado no usa ropa que no desbloqueó');
select prueba.da($$with c as (delete from public.profiles returning 1) select count(*) from c$$, '0', 'un empleado no borra perfiles');
select prueba.falla($$insert into public.announcements (title) values ('x')$$, 'un empleado no publica anuncios');
select prueba.da($$with c as (update public.office_settings set cat = false returning 1) select count(*) from c$$, '0', 'un empleado no cambia los ajustes');
select prueba.da($$with c as (update public.office_settings set meetings = '{"meeting": "https://evil.com"}' returning 1) select count(*) from c$$, '0', 'un empleado no cambia los enlaces de reunión');
select prueba.falla($$insert into public.birthdays values ((prueba.persona('ana')).id, 1, 1)$$, 'un empleado no carga el cumpleaños de otro');
select prueba.da($$with c as (update public.player_stats set steps = 99999 where user_id = auth.uid() returning 1) select count(*) from c$$, '0', 'un empleado no se suma pasos');
select prueba.falla($$insert into public.chat_messages (sender, body) values ((prueba.persona('ana')).id, 'soy Ana')$$, 'un empleado no escribe en nombre de otro');
select prueba.falla($$insert into public.daily_notes (user_id, day, body) values ((prueba.persona('ana')).id, current_date, 'x')$$, 'un empleado no escribe el parte de otro');
select prueba.falla('select token from public.visits', 'el código de las visitas no se lee de la tabla');
select prueba.falla('select public.end_user_sessions(auth.uid())', 'un empleado no cierra sesiones');
select prueba.falla('select * from public.teams_config', 'nadie lee la dirección del canal de Teams');
select prueba.falla('select public.teams_status()', 'un empleado no ve la configuración de Teams');
select prueba.falla($$select public.teams_save('')$$, 'un empleado no cambia la configuración de Teams');
select prueba.falla($$select public.lock_room('office_1')$$, 'no se cierra una sala desde afuera');
select prueba.falla($$select public.claim_desk('4-4')$$, 'un empleado no se queda con el escritorio de Gerencia');

-- ---------- Privacidad entre empleados ----------
select prueba.soy('sofi');
select prueba.da('select count(*) from public.chat_messages where recipient is null', '1', 'el chat general lo leen todos');
select prueba.da('select count(*) from public.chat_messages where recipient is not null', '0', 'los privados no los lee un tercero');
select prueba.da('select count(*) from public.desk_notes', '0', 'las notitas no las lee un tercero');
select prueba.da('select sum(notes) from public.desk_note_marks()', '1', 'que hay una notita lo ven todos');
select prueba.da(format('select public.visit_token(%L)', :'visita'), null, 'el link de una visita no lo ve quien no la creó');
select prueba.falla(format('select public.end_visit(%L)', :'visita'), 'una visita no la termina quien no la creó');

-- ---------- Admin ----------
select prueba.soy('ana');
select prueba.da('select count(*) from public.chat_messages where recipient is not null', '1', 'los privados los lee quien los recibe');
select prueba.da('select body from public.desk_notes', 'una notita', 'la notita la lee quien la recibe');
select prueba.da($$with c as (insert into public.announcements (title) values ('Hola') returning author) select (author = auth.uid())::text from c$$, 'true', 'un admin publica anuncios, con su nombre');
select prueba.da($$with c as (update public.office_settings set theme = 'winter' returning theme) select theme from c$$, 'winter', 'un admin cambia los ajustes');
select prueba.da($$with c as (update public.office_settings set meetings = '{"meeting": "https://meet.google.com/abc-defg-hij", "office_1": "https://teams.microsoft.com/l/meetup-join/19%3a@thread.v2/0?context=%7b%7d"}' returning meetings) select meetings ->> 'meeting' from c$$,
  'https://meet.google.com/abc-defg-hij', 'un admin carga los enlaces de reunión');
select prueba.falla(format('update public.office_settings set meetings = %L', m), 'no se guarda como enlace de reunión: ' || left(m, 60))
  from unnest(array['{"meeting": "javascript:alert(1)"}', '{"meeting": "http://meet.google.com/a"}', '{"meeting": "https://meet.google.com@evil.com/a"}', '{"meeting": "https://a.com/x y"}',
    '{"meeting": "https://a.com\njavascript:x"}', '{"meeting": 5}', '{"meeting": null}', '{"kitchen": "https://a.com"}', '[]', 'null', '{"meeting": "https://a.com/' || repeat('x', 1000) || '"}']) m;
select prueba.da($$with c as (update public.profiles set display_name = 'Leandro' where email = 'leo@x.com' returning display_name) select display_name from c$$, 'Leandro', 'un admin cambia el nombre de otro');
select prueba.falla('select * from public.teams_config', 'un admin tampoco lee la dirección del canal de Teams');
select prueba.falla($$select public.teams_save('https://evil.com/x.logic.azure.com')$$, 'a Teams no se le puede poner una dirección que no sea de Microsoft');

-- ---------- Canales en vivo ----------
select prueba.soy('leo');
set prueba.topic = 'office';
select prueba.da($$with c as (insert into realtime.messages (extension) values ('broadcast') returning 1) select count(*) from c$$, '1', 'un empleado usa el canal de la oficina');
select prueba.soy('visita');
select prueba.falla($$insert into realtime.messages (extension) values ('broadcast')$$, 'una visita no entra al canal de la oficina');
select set_config('prueba.topic', 'visit:' || :'visita', false) \g /dev/null
select prueba.da($$with c as (insert into realtime.messages (extension) values ('broadcast') returning 1) select count(*) from c$$, '1', 'una visita usa su propio canal');
select set_config('prueba.topic', 'visit:' || gen_random_uuid(), false) \g /dev/null
select prueba.falla($$insert into realtime.messages (extension) values ('broadcast')$$, 'una visita no entra al canal de otra');

-- ---------- Límites ----------
select prueba.soy('leo');
select prueba.falla($$select public.leave_desk_note((prueba.persona('ana')).id, 'x') from generate_series(1, 3)$$, 'no más de 3 notitas sin leer de la misma persona');
select prueba.falla($$select public.set_daily_note(repeat('x', 141))$$, 'el parte tiene hasta 140 caracteres');
select prueba.falla($$do 'begin for i in 1..9 loop insert into public.chat_messages (sender, body) values (auth.uid(), i::text); end loop; end'$$, 'no más de 8 mensajes cada 10 segundos');
select public.end_visit(:'visita') \g /dev/null
select prueba.soy('visita');
select prueba.da('select public.my_visit()::text', null, 'al terminar la visita, deja de ver todo');

-- ---------- Resultado ----------
select prueba.soy('postgres');
reset role;
select case when ok then '  ✔ ' || que else '  ✘ ' || que || ' → ' || detalle end from prueba.resultados order by n;
select count(*) filter (where ok) || ' bien, ' || count(*) filter (where not ok) || ' mal' from prueba.resultados;
do $$ begin
  if exists (select 1 from prueba.resultados where not ok) then raise exception 'Hay permisos que no se respetan (los marcados con ✘)'; end if;
end $$;
