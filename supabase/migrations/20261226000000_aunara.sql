-- =========================================================
-- AUNARA: base de datos completa
--
-- Ejecutar una sola vez en Supabase > SQL Editor (o con `supabase db push`).
-- Se puede volver a correr sin perder datos. También actualiza una base que
-- tenga una versión anterior de AUNARA, aunque esté incompleta.
--
--   1. Perfiles            5. Salas con puerta
--   2. Desbloqueables      6. Chat
--   3. Movimiento          7. Escritorios
--   4. Edición del perfil  8. Parte del día y notitas
--   9. Cartelera          10. Ajustes
--  11. Visitas            12. Permisos y Realtime
--  13. Microsoft Teams (optativo)
-- =========================================================

-- =========================================================
-- 1. Perfiles (1:1 con auth.users)
-- =========================================================

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text not null,
  display_name text not null check (char_length(display_name) between 1 and 32),
  role         text not null default 'employee' check (role in ('admin', 'employee')),
  color        text not null default '#3498db' check (color ~ '^#[0-9a-fA-F]{6}$'),
  hair_color   text not null default '#2b1d0e' check (hair_color ~ '^#[0-9a-fA-F]{6}$'),
  skin_tone    text not null default '#f1c27d' check (skin_tone ~ '^#[0-9a-fA-F]{6}$'),
  gender       text not null default 'male' check (gender in ('male', 'female')),
  hair_style   text not null default 'short',
  shirt_style  text not null default 'plain',
  accessory    text not null default 'none',
  -- posición en el mapa (72x46): la oficina son las filas 0..25 y la terraza 27..45
  x            smallint not null default 5 check (x between 0 and 71),
  y            smallint not null default 23 check (y between 0 and 45),
  direction    text not null default 'down' check (direction in ('up', 'down', 'left', 'right')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Sólo para bases con una versión anterior: columnas y límites del mapa actual
alter table public.profiles
  add column if not exists gender text not null default 'male' check (gender in ('male', 'female')),
  add column if not exists hair_style  text not null default 'short',
  add column if not exists shirt_style text not null default 'plain',
  add column if not exists accessory   text not null default 'none';
alter table public.profiles drop constraint if exists profiles_x_check;
alter table public.profiles drop constraint if exists profiles_y_check;
alter table public.profiles add constraint profiles_x_check check (x between 0 and 71);
alter table public.profiles add constraint profiles_y_check check (y between 0 and 45);
do $$
begin
  -- si la entrada no es la actual, las posiciones son de un mapa viejo: todos a la entrada
  if (select column_default from information_schema.columns
      where table_schema = 'public' and table_name = 'profiles' and column_name = 'x') !~ '^''?5''?(::|$)' then
    update public.profiles set x = 5, y = 23, direction = 'up';
  end if;
end $$;
alter table public.profiles alter column x set default 5;
alter table public.profiles alter column y set default 23;

alter table public.profiles enable row level security;

-- ---------- Helper: ¿el usuario actual es admin? ----------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------- Helper: ¿el usuario actual es de la empresa? ----------
-- Las visitas (sección 11) también tienen sesión, pero no tienen perfil: con esto no leen nada.
create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

-- ---------- Políticas RLS ----------
drop policy if exists "profiles: lectura para autenticados" on public.profiles;
create policy "profiles: lectura para autenticados"
  on public.profiles for select
  to authenticated
  using ((select public.is_member()));

drop policy if exists "profiles: cada uno actualiza el suyo" on public.profiles;
create policy "profiles: cada uno actualiza el suyo"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "profiles: admin actualiza todos" on public.profiles;
create policy "profiles: admin actualiza todos"
  on public.profiles for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- No hay políticas de INSERT/DELETE: los perfiles se crean con el trigger
-- y se borran en cascada cuando la Edge Function elimina el usuario.

-- ---------- Crear perfil automáticamente al crear un usuario ----------
-- Siempre se crea como 'employee'. El rol admin sólo lo asigna la Edge Function
-- (verificando que quien llama es admin) o un UPDATE manual desde el SQL Editor.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Visita (la crea la Edge Function "visit"): sin perfil, no accede a nada de la oficina
  if new.raw_user_meta_data ->> 'guest' = 'true' then
    return new;
  end if;
  -- Entrar con Microsoft (u otro proveedor) sirve sólo para quien ya es empleado: Supabase lo encuentra por el
  -- email y no crea un usuario nuevo. Si llega hasta acá es un desconocido, y no entra aunque el registro esté abierto.
  if coalesce(new.raw_app_meta_data ->> 'provider', 'email') <> 'email' then
    raise exception 'Esa cuenta no está dada de alta en AUNARA';
  end if;
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
                  split_part(new.email, '@', 1)), 32)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- 2. Desbloqueables: ropa, peinados y objetos de escritorio
-- =========================================================

-- ---------- Catálogo ----------
-- El dibujo de cada uno está en src/game/sprites.js y src/game/deskItems.js, con el mismo id
create table if not exists public.cosmetics (
  kind        text not null check (kind in ('hair', 'shirt', 'accessory', 'desk_item', 'desk_mat')),
  id          text not null,
  name        text not null,
  requirement text not null check (requirement in ('free', 'steps', 'coffee', 'days', 'zone')),
  req_value   int  not null default 0,
  req_zone    text check (req_zone in ('meeting', 'kitchen')),
  sort        int  not null default 0,
  primary key (kind, id)
);

-- Sólo para bases con una versión anterior
alter table public.cosmetics drop constraint if exists cosmetics_kind_check;
alter table public.cosmetics add constraint cosmetics_kind_check
  check (kind in ('hair', 'shirt', 'accessory', 'desk_item', 'desk_mat'));

alter table public.cosmetics enable row level security;
drop policy if exists "cosmetics: lectura" on public.cosmetics;
create policy "cosmetics: lectura" on public.cosmetics for select to authenticated using ((select public.is_member()));

insert into public.cosmetics (kind, id, name, requirement, req_value, req_zone, sort) values
  ('hair',      'short',      'Corto',           'free',   0,    null,      1),
  ('hair',      'long',       'Largo',           'free',   0,    null,      2),
  ('hair',      'spiky',      'Puntas',          'steps',  100,  null,      3),
  ('hair',      'ponytail',   'Colita',          'zone',   0,    'meeting', 4),
  ('hair',      'afro',       'Afro',            'coffee', 3,    null,      5),
  ('hair',      'mohawk',     'Cresta',          'steps',  500,  null,      6),
  ('hair',      'bald',       'Pelado',          'days',   3,    null,      7),
  ('shirt',     'plain',      'Lisa',            'free',   0,    null,      1),
  ('shirt',     'striped',    'Rayada',          'free',   0,    null,      2),
  ('shirt',     'hoodie',     'Buzo',            'steps',  200,  null,      3),
  ('shirt',     'suit',       'Traje',           'zone',   0,    'meeting', 4),
  ('shirt',     'apron',      'Delantal',        'zone',   0,    'kitchen', 5),
  ('shirt',     'hawaiian',   'Hawaiana',        'coffee', 5,    null,      6),
  ('shirt',     'heart',      'Corazón',         'days',   5,    null,      7),
  ('shirt',     'dress',      'Vestido',         'free',   0,    null,      8),
  ('accessory', 'none',       'Ninguno',         'free',   0,    null,      1),
  ('accessory', 'glasses',    'Anteojos',        'free',   0,    null,      2),
  ('accessory', 'headphones', 'Auriculares',     'coffee', 1,    null,      3),
  ('accessory', 'cap',        'Gorra',           'days',   2,    null,      4),
  ('accessory', 'sunglasses', 'Lentes de sol',   'steps',  300,  null,      5),
  ('accessory', 'party',      'Gorro de fiesta', 'coffee', 10,   null,      6),
  ('accessory', 'crown',      'Corona',          'steps',  1000, null,      7),
  ('desk_item', 'none',       'Nada',              'free',   0,    null,      0),
  ('desk_item', 'mug',        'Taza',              'free',   0,    null,      1),
  ('desk_item', 'plant',      'Planta',            'free',   0,    null,      2),
  ('desk_item', 'photo',      'Portarretrato',     'free',   0,    null,      3),
  ('desk_item', 'headset',    'Auriculares',       'free',   0,    null,      4),
  ('desk_item', 'console',    'Consola',           'free',   0,    null,      5),
  ('desk_item', 'cube',       'Cubo mágico',       'free',   0,    null,      6),
  ('desk_item', 'alarm',      'Despertador',       'free',   0,    null,      7),
  ('desk_item', 'calendar',   'Calendario',        'free',   0,    null,      8),
  ('desk_item', 'pencils',    'Lapicero',          'free',   0,    null,      9),
  ('desk_item', 'candle',     'Vela',              'free',   0,    null,      10),
  ('desk_item', 'lava',       'Lámpara de lava',   'free',   0,    null,      11),
  ('desk_item', 'snowglobe',  'Bola de nieve',     'free',   0,    null,      12),
  ('desk_item', 'ball',       'Pelota de básquet', 'free',   0,    null,      13),
  ('desk_item', 'radio',      'Radio',             'free',   0,    null,      14),
  ('desk_item', 'camera',     'Cámara',            'free',   0,    null,      15),
  ('desk_item', 'thermos',    'Termo',             'free',   0,    null,      16),
  ('desk_item', 'notes',      'Notas',             'free',   0,    null,      17),
  ('desk_item', 'donut',      'Dona',              'free',   0,    null,      18),
  ('desk_item', 'cupcake',    'Cupcake',           'free',   0,    null,      19),
  ('desk_item', 'tulips',     'Tulipanes',         'free',   0,    null,      20),
  ('desk_item', 'bonsai',     'Bonsái',            'free',   0,    null,      21),
  ('desk_item', 'hourglass',  'Reloj de arena',    'free',   0,    null,      22),
  ('desk_item', 'speaker',    'Parlante',          'free',   0,    null,      23),
  ('desk_item', 'books',      'Libros',            'zone',   0,    'meeting', 24),
  ('desk_item', 'cactus',     'Cactus',            'days',   2,    null,      25),
  ('desk_item', 'duck',       'Patito de goma',    'coffee', 3,    null,      26),
  ('desk_item', 'lamp',       'Lámpara',           'steps',  300,  null,      27),
  ('desk_item', 'mate',       'Mate',              'coffee', 5,    null,      28),
  ('desk_item', 'globe',      'Globo terráqueo',   'days',   5,    null,      29),
  ('desk_item', 'trophy',     'Trofeo',            'steps',  1500, null,      30),
  ('desk_item', 'fishbowl',   'Pecera',            'coffee', 15,   null,      31),
  ('desk_item', 'cat',        'Gatito',            'days',   10,   null,      32),
  ('desk_item', 'rocket',     'Cohete',            'steps',  3000, null,      33),
  ('desk_mat',  'none',     'Sin alfombrilla',  'free',   0,    null,      0),
  ('desk_mat',  'blue',       'Azul',             'free',   0,    null,      1),
  ('desk_mat',  'green',      'Verde',            'free',   0,    null,      2),
  ('desk_mat',  'gamer',      'Gamer',            'free',   0,    null,      3),
  ('desk_mat',  'leather',    'Cuero',            'free',   0,    null,      4),
  ('desk_mat',  'bamboo',     'Bambú',            'free',   0,    null,      5),
  ('desk_mat',  'sailor',     'Marinera',         'free',   0,    null,      6),
  ('desk_mat',  'dots',       'A lunares',        'free',   0,    null,      7),
  ('desk_mat',  'checker',    'Ajedrez',          'free',   0,    null,      8),
  ('desk_mat',  'argentina',  'Argentina',        'free',   0,    null,      9),
  ('desk_mat',  'aguayo',     'Aguayo',           'free',   0,    null,      10),
  ('desk_mat',  'sakura',     'Cerezos',          'free',   0,    null,      11),
  ('desk_mat',  'waves',      'Olas',             'free',   0,    null,      12),
  ('desk_mat',  'retro',      'Retro',            'free',   0,    null,      13),
  ('desk_mat',  'camo',       'Camuflada',        'free',   0,    null,      14),
  ('desk_mat',  'watermelon', 'Sandía',           'free',   0,    null,      15),
  ('desk_mat',  'circuit',    'Circuito',         'free',   0,    null,      16),
  ('desk_mat',  'rainbow',    'Arcoíris',         'free',   0,    null,      17),
  ('desk_mat',  'pink',       'Rosa',             'coffee', 2,    null,      18),
  ('desk_mat',  'galaxy',     'Galaxia',          'days',   7,    null,      19),
  ('desk_mat',  'gold',       'Dorada',           'steps',  2000, null,      20)
on conflict (kind, id) do update set
  name = excluded.name, requirement = excluded.requirement, req_value = excluded.req_value,
  req_zone = excluded.req_zone, sort = excluded.sort;

-- ---------- Estadísticas del jugador (sólo las escribe el servidor) ----------
create table if not exists public.player_stats (
  user_id          uuid primary key references public.profiles (id) on delete cascade,
  steps            int not null default 0,
  coffees          int not null default 0,
  days_active      int not null default 0,
  last_active_date date,
  visited_meeting  boolean not null default false,
  visited_kitchen  boolean not null default false,
  last_move_at     timestamptz,
  last_coffee_at   timestamptz
);

alter table public.player_stats enable row level security;
drop policy if exists "player_stats: lectura" on public.player_stats;
create policy "player_stats: lectura" on public.player_stats for select to authenticated using ((select public.is_member()));
-- Sin políticas de escritura: sólo triggers / funciones security definer.

insert into public.player_stats (user_id) select id from public.profiles on conflict do nothing;

create or replace function public.create_player_stats()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.player_stats (user_id) values (new.id) on conflict do nothing;
  return null;
end;
$$;

drop trigger if exists create_player_stats on public.profiles;
create trigger create_player_stats
  after insert on public.profiles
  for each row execute function public.create_player_stats();

-- ---------- ¿Está desbloqueado? ----------
create or replace function public.is_cosmetic_unlocked(p_user uuid, p_kind text, p_id text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case c.requirement
      when 'free'   then true
      when 'steps'  then s.steps >= c.req_value
      when 'coffee' then s.coffees >= c.req_value
      when 'days'   then s.days_active >= c.req_value
      when 'zone'   then case c.req_zone
                           when 'meeting' then s.visited_meeting
                           when 'kitchen' then s.visited_kitchen
                         end
    end
    from public.cosmetics c
    left join public.player_stats s on s.user_id = p_user
    where c.kind = p_kind and c.id = p_id
  ), false);
$$;

create or replace function public.my_unlocked_cosmetics()
returns table (kind text, id text) language sql stable security definer set search_path = '' as $$
  select c.kind, c.id from public.cosmetics c
  where public.is_cosmetic_unlocked(auth.uid(), c.kind, c.id);
$$;

-- ---------- Registro de días activos ----------
create or replace function public.checkin()
returns void language sql security definer set search_path = '' as $$
  insert into public.player_stats (user_id, days_active, last_active_date)
  values (auth.uid(), 1, current_date)
  on conflict (user_id) do update
    set days_active = public.player_stats.days_active + 1,
        last_active_date = current_date
    where public.player_stats.last_active_date is null
       or public.player_stats.last_active_date < current_date;
$$;

-- =========================================================
-- 3. Movimiento: pasos, zonas, cafés y atajo "Ir a..."
-- =========================================================

-- ---------- Atajo "Ir a..." ----------
-- Marca la transacción para que track_movement NO lo cuente como pasos (si no,
-- sería una forma de trampear los desbloqueos).
create or replace function public.teleport(p_x int, p_y int, p_dir text default 'down')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  if p_dir is null or p_dir not in ('up', 'down', 'left', 'right') then
    p_dir := 'down';
  end if;
  -- válido sólo dentro de esta transacción (lo lee track_movement)
  perform set_config('aunara.teleport', 'on', true);
  -- los límites del mapa los validan los check de la tabla
  update public.profiles set x = p_x, y = p_y, direction = p_dir where id = auth.uid();
end;
$$;

revoke execute on function public.teleport(int, int, text) from public, anon;
grant execute on function public.teleport(int, int, text) to authenticated;

-- ---------- Contar pasos, zonas y cafés a partir de los movimientos guardados ----------
-- Coordenadas: igual que en src/game/map.js
-- Sala de reuniones grande: x 37..56, y 1..10 · Cafetería: x 37..56, y 15..24
-- Cafeteras: tiles (46, 15) y (47, 15). Para usarlas hay que pararse en (46, 16) o (47, 16).
create or replace function public.track_movement()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  dist       int := abs(new.x - old.x) + abs(new.y - old.y);
  s          public.player_stats;
  allowed    int;
  at_coffee  boolean := (new.x in (46, 47) and new.y = 16);
  in_meeting boolean := (new.x between 37 and 56 and new.y between 1 and 10);
  in_kitchen boolean := (new.x between 37 and 56 and new.y between 15 and 24);
  coffee_ok  boolean;
begin
  -- sólo cuenta cuando el propio usuario mueve su personaje caminando
  if dist = 0 or auth.uid() is distinct from new.id then
    return null;
  end if;
  if coalesce(current_setting('aunara.teleport', true), '') = 'on' then
    -- el próximo paso real se mide desde acá
    update public.player_stats set last_move_at = now() where user_id = new.id;
    return null;
  end if;

  select * into s from public.player_stats where user_id = new.id for update;
  if not found then
    insert into public.player_stats (user_id) values (new.id) returning * into s;
  end if;

  -- Anti-trampa: no se pueden sumar más pasos de los que da el tiempo (~1 tile cada 120 ms)
  allowed := least(
    60,
    floor(extract(epoch from (now() - coalesce(s.last_move_at, now() - interval '1 hour'))) / 0.12) + 1
  )::int;

  coffee_ok := at_coffee and (s.last_coffee_at is null or s.last_coffee_at < now() - interval '1 minute');

  update public.player_stats set
    steps           = steps + least(dist, allowed),
    last_move_at    = now(),
    visited_meeting = visited_meeting or in_meeting,
    visited_kitchen = visited_kitchen or in_kitchen,
    coffees         = coffees + (case when coffee_ok then 1 else 0 end),
    last_coffee_at  = case when coffee_ok then now() else last_coffee_at end
  where user_id = new.id;

  return null;
end;
$$;

drop trigger if exists track_movement on public.profiles;
create trigger track_movement
  after update of x, y on public.profiles
  for each row execute function public.track_movement();

-- =========================================================
-- 4. Edición del perfil
-- Cada uno cambia su posición y su apariencia, sólo con ítems desbloqueados.
-- =========================================================

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();

  -- service_role (Edge Function), postgres (SQL editor) y admins: sin restricción
  if current_user not in ('authenticated', 'anon') or public.is_admin() then
    return new;
  end if;

  -- Campos que un empleado nunca puede cambiar
  new.id           := old.id;
  new.email        := old.email;
  new.display_name := old.display_name;
  new.role         := old.role;
  new.created_at   := old.created_at;

  -- Colores: libres (los CHECK de la tabla validan el formato)
  -- Estilos: sólo si están desbloqueados
  if new.hair_style is distinct from old.hair_style
     and not public.is_cosmetic_unlocked(old.id, 'hair', new.hair_style) then
    raise exception 'El peinado "%" todavía está bloqueado', new.hair_style using errcode = '42501';
  end if;
  if new.shirt_style is distinct from old.shirt_style
     and not public.is_cosmetic_unlocked(old.id, 'shirt', new.shirt_style) then
    raise exception 'La remera "%" todavía está bloqueada', new.shirt_style using errcode = '42501';
  end if;
  if new.accessory is distinct from old.accessory
     and not public.is_cosmetic_unlocked(old.id, 'accessory', new.accessory) then
    raise exception 'El accesorio "%" todavía está bloqueado', new.accessory using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Cierra todas las sesiones de una persona: no puede renovar su acceso y vuelve a la pantalla de entrada
-- en menos de una hora. La usa la Edge Function admin-users cuando un admin le pone una contraseña nueva.
create or replace function public.end_user_sessions(target uuid)
returns void language sql security definer set search_path = '' as $$
  delete from auth.sessions where user_id = target;
$$;
revoke execute on function public.end_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.end_user_sessions(uuid) to service_role;

-- =========================================================
-- 5. Salas con puerta ("Ocupado")
-- * Quien está adentro de Oficina 1, 2, 4 o la Sala chica puede cerrar la puerta.
-- * Con la puerta cerrada nadie entra ni sale hasta liberarla: el servidor descarta
--   el movimiento.
-- * La liberan quien la cerró, cualquiera que esté adentro o un admin.
-- =========================================================

-- Sala en la que está el tile (x, y): el interior más su puerta. null si no es una sala con puerta.
-- Mantener igual que LOCKABLE_ROOMS en src/game/map.js
create or replace function public.room_at(p_x int, p_y int)
returns text language sql immutable set search_path = '' as $$
  select case
    when (p_x between 58 and 63 and p_y between 1 and 10)  or (p_x = 60 and p_y = 11) then 'office_1'
    when (p_x between 65 and 70 and p_y between 1 and 10)  or (p_x = 67 and p_y = 11) then 'office_2'
    when (p_x between 58 and 63 and p_y between 15 and 24) or (p_x = 60 and p_y = 14) then 'office_3'
    when (p_x between 65 and 70 and p_y between 15 and 24) or (p_x = 67 and p_y = 14) then 'office_4'
  end;
$$;

create table if not exists public.room_locks (
  room      text primary key check (room in ('office_1', 'office_2', 'office_3', 'office_4')),
  locked_by uuid not null references public.profiles (id) on delete cascade,
  locked_at timestamptz not null default now()
);

alter table public.room_locks enable row level security;

-- Todos los autenticados ven qué salas están ocupadas; sólo se modifica con los RPC
drop policy if exists "room_locks: autenticados pueden ver" on public.room_locks;
create policy "room_locks: autenticados pueden ver"
  on public.room_locks for select to authenticated using ((select public.is_member()));

revoke all on public.room_locks from anon, authenticated;
grant select on public.room_locks to authenticated;

-- ---------- Cerrar la puerta ----------
create or replace function public.lock_room(p_room text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  pos record;
begin
  if me is null then
    raise exception 'No autenticado';
  end if;
  select x, y into pos from public.profiles where id = me;
  if public.room_at(pos.x, pos.y) is distinct from p_room then
    raise exception 'Tenés que estar adentro de la sala para cerrar la puerta' using errcode = '42501';
  end if;
  insert into public.room_locks (room, locked_by) values (p_room, me)
  on conflict (room) do nothing;
  if not found then
    raise exception 'La sala ya está ocupada' using errcode = '23505';
  end if;
end;
$$;

-- ---------- Liberar la puerta ----------
create or replace function public.unlock_room(p_room text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  pos record;
begin
  if me is null then
    raise exception 'No autenticado';
  end if;
  select x, y into pos from public.profiles where id = me;
  delete from public.room_locks
  where room = p_room
    and (locked_by = me or public.room_at(pos.x, pos.y) = p_room or public.is_admin());
  if not found and exists (select 1 from public.room_locks where room = p_room) then
    raise exception 'Sólo puede liberarla quien está adentro' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.lock_room(text) from public, anon;
revoke execute on function public.unlock_room(text) from public, anon;
grant execute on function public.lock_room(text) to authenticated;
grant execute on function public.unlock_room(text) to authenticated;

-- ---------- Con la puerta cerrada no se entra ni se sale ----------
create or replace function public.enforce_room_locks()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  old_room text := public.room_at(old.x, old.y);
  new_room text := public.room_at(new.x, new.y);
begin
  -- sólo para el propio empleado moviendo su personaje (no SQL editor / Edge Function)
  if auth.uid() is null or auth.uid() is distinct from new.id then
    return new;
  end if;

  -- cambia de sala (entra, sale o pasa de una a otra) y alguna de las dos está cerrada:
  -- se descarta el movimiento y se queda donde estaba
  if new_room is distinct from old_room
     and exists (select 1 from public.room_locks where room in (old_room, new_room)) then
    new.x := old.x;
    new.y := old.y;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_room_locks on public.profiles;
create trigger enforce_room_locks
  before update of x, y on public.profiles
  for each row execute function public.enforce_room_locks();

-- =========================================================
-- 6. Chat general (se limpia todos los días) y mensajes privados
-- * recipient null  → mensaje del chat general.
-- * recipient = id  → mensaje privado (sólo lo ven quien lo manda y quien lo recibe).
-- * El chat general sólo muestra los mensajes de HOY (hora de Argentina) y además
--   un job diario (pg_cron) borra los de días anteriores.
-- * Los privados no se borran.
-- =========================================================

create table if not exists public.chat_messages (
  id         bigint generated always as identity primary key,
  sender     uuid not null references public.profiles (id) on delete cascade,
  recipient  uuid references public.profiles (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now(),
  read_at    timestamptz,
  check (recipient is null or recipient <> sender)
);

create index if not exists chat_messages_global_idx on public.chat_messages (created_at) where recipient is null;
create index if not exists chat_messages_dm_idx on public.chat_messages (recipient, sender, created_at) where recipient is not null;
create index if not exists chat_messages_sender_idx on public.chat_messages (sender, created_at);

-- Comienzo del día de hoy en Argentina
create or replace function public.chat_day_start()
returns timestamptz language sql stable set search_path = '' as $$
  select date_trunc('day', now() at time zone 'America/Argentina/Buenos_Aires')
         at time zone 'America/Argentina/Buenos_Aires';
$$;

alter table public.chat_messages enable row level security;

drop policy if exists "chat: leer general de hoy y mis privados" on public.chat_messages;
create policy "chat: leer general de hoy y mis privados"
  on public.chat_messages for select to authenticated
  using (
    (recipient is null and created_at >= (select public.chat_day_start()) and (select public.is_member()))
    or sender = (select auth.uid())
    or recipient = (select auth.uid())
  );

drop policy if exists "chat: enviar como uno mismo" on public.chat_messages;
create policy "chat: enviar como uno mismo"
  on public.chat_messages for insert to authenticated
  with check (sender = (select auth.uid()));

revoke all on public.chat_messages from anon, authenticated;
grant select, insert (sender, recipient, body) on public.chat_messages to authenticated;

-- Al insertar: fecha del servidor, sin "leído", texto recortado y anti-spam
create or replace function public.chat_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.created_at := now();
  new.read_at := null;
  new.body := btrim(new.body);
  if auth.uid() is not null and (
    select count(*) from public.chat_messages
    where sender = new.sender and created_at > now() - interval '10 seconds'
  ) >= 8 then
    raise exception 'Estás mandando mensajes muy rápido. Esperá unos segundos.' using errcode = '54000';
  end if;
  return new;
end;
$$;

drop trigger if exists chat_before_insert on public.chat_messages;
create trigger chat_before_insert
  before insert on public.chat_messages
  for each row execute function public.chat_before_insert();

-- Marcar como leídos los privados que me mandó p_from
create or replace function public.mark_dm_read(p_from uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  update public.chat_messages set read_at = now()
  where recipient = auth.uid() and sender = p_from and read_at is null;
end;
$$;

revoke execute on function public.mark_dm_read(uuid) from public, anon;
grant execute on function public.mark_dm_read(uuid) to authenticated;

-- Borra el chat general de días anteriores (lo corre pg_cron; también se puede llamar a mano)
create or replace function public.clear_global_chat()
returns void language sql security definer set search_path = '' as $$
  delete from public.chat_messages
  where recipient is null and created_at < public.chat_day_start();
$$;

revoke execute on function public.clear_global_chat() from public, anon, authenticated;

-- Job diario a las 00:05 de Argentina (03:05 UTC). Si pg_cron no está habilitado,
-- no pasa nada grave: igual el chat general sólo muestra los mensajes de hoy.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname = 'aunara-clear-global-chat';
  perform cron.schedule('aunara-clear-global-chat', '5 3 * * *', 'select public.clear_global_chat()');
exception when others then
  raise notice 'pg_cron no disponible (%): habilitalo en Database → Extensions para borrar el chat viejo', sqlerrm;
end $$;

-- =========================================================
-- 7. Escritorio propio, decorable
-- * Cada empleado tiene como máximo un escritorio. Al crearlo se le asigna uno
--   libre de los espacios de trabajo; a los que ya existen, también.
-- * Cada uno se puede mudar a uno libre de los espacios de trabajo. Los de las
--   oficinas y Gerencia los asigna un admin.
-- * La decoración es de la persona, no del escritorio: si se muda, la lleva.
-- * Las dos tablas sólo se escriben con los RPC de abajo.
-- * En la silla de un escritorio con dueño sólo se sienta el dueño.
-- =========================================================

-- ---------- Escritorios ----------
create table if not exists public.desks (
  id    text primary key,                 -- "x-y" en el mapa: igual que DESKS en src/game/map.js
  open  boolean not null,                 -- espacio de trabajo: cada uno puede elegirlo
  sort  int not null,
  owner uuid unique references public.profiles (id) on delete set null,
  seat_x int,                             -- silla del escritorio
  seat_y int
);

-- Sólo para bases con una versión anterior
alter table public.desks add column if not exists seat_x int, add column if not exists seat_y int;

insert into public.desks (id, open, sort, seat_x, seat_y) values
  ('4-4', false, 1, 6, 3),
  ('13-3', true, 2, 14, 2),
  ('16-3', true, 3, 17, 2),
  ('13-4', true, 4, 14, 5),
  ('16-4', true, 5, 17, 5),
  ('13-8', true, 6, 14, 7),
  ('16-8', true, 7, 17, 7),
  ('13-9', true, 8, 14, 10),
  ('16-9', true, 9, 17, 10),
  ('21-3', true, 10, 22, 2),
  ('24-3', true, 11, 25, 2),
  ('21-4', true, 12, 22, 5),
  ('24-4', true, 13, 25, 5),
  ('21-8', true, 14, 22, 7),
  ('24-8', true, 15, 25, 7),
  ('21-9', true, 16, 22, 10),
  ('24-9', true, 17, 25, 10),
  ('29-3', true, 18, 30, 2),
  ('32-3', true, 19, 33, 2),
  ('29-4', true, 20, 30, 5),
  ('32-4', true, 21, 33, 5),
  ('29-8', true, 22, 30, 7),
  ('32-8', true, 23, 33, 7),
  ('29-9', true, 24, 30, 10),
  ('32-9', true, 25, 33, 10),
  ('13-17', true, 26, 14, 16),
  ('16-17', true, 27, 17, 16),
  ('13-18', true, 28, 14, 19),
  ('16-18', true, 29, 17, 19),
  ('13-22', true, 30, 14, 21),
  ('16-22', true, 31, 17, 21),
  ('13-23', true, 32, 14, 24),
  ('16-23', true, 33, 17, 24),
  ('21-17', true, 34, 22, 16),
  ('24-17', true, 35, 25, 16),
  ('21-18', true, 36, 22, 19),
  ('24-18', true, 37, 25, 19),
  ('21-22', true, 38, 22, 21),
  ('24-22', true, 39, 25, 21),
  ('21-23', true, 40, 22, 24),
  ('24-23', true, 41, 25, 24),
  ('29-17', true, 42, 30, 16),
  ('32-17', true, 43, 33, 16),
  ('29-18', true, 44, 30, 19),
  ('32-18', true, 45, 33, 19),
  ('29-22', true, 46, 30, 21),
  ('32-22', true, 47, 33, 21),
  ('29-23', true, 48, 30, 24),
  ('32-23', true, 49, 33, 24),
  ('59-4', false, 50, 60, 3),
  ('59-5', false, 51, 60, 6),
  ('66-3', false, 52, 67, 2),
  ('66-4', false, 53, 67, 5),
  ('66-8', false, 54, 67, 9),
  ('66-18', false, 55, 67, 17),
  ('66-19', false, 56, 67, 20)
on conflict (id) do update set
  open = excluded.open, sort = excluded.sort, seat_x = excluded.seat_x, seat_y = excluded.seat_y;

create table if not exists public.desk_setups (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  left_item  text not null default 'none',
  right_item text not null default 'none',
  mat        text not null default 'none'
);

alter table public.desks enable row level security;
alter table public.desk_setups enable row level security;
drop policy if exists "desks: lectura" on public.desks;
create policy "desks: lectura" on public.desks for select to authenticated using ((select public.is_member()));
drop policy if exists "desk_setups: lectura" on public.desk_setups;
create policy "desk_setups: lectura" on public.desk_setups for select to authenticated using ((select public.is_member()));

revoke all on public.desks, public.desk_setups from anon, authenticated;
grant select on public.desks, public.desk_setups to authenticated;

-- ---------- Asignación automática ----------
create or replace function public.assign_free_desk(p_user uuid)
returns void language sql security definer set search_path = '' as $$
  update public.desks set owner = p_user
  where id = (
      select id from public.desks where owner is null and open
      order by sort limit 1 for update skip locked
    )
    and not exists (select 1 from public.desks where owner = p_user);
$$;
revoke execute on function public.assign_free_desk(uuid) from public, anon, authenticated;

create or replace function public.assign_desk_on_signup()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.assign_free_desk(new.id); -- si no queda ninguno libre, entra sin escritorio
  return null;
end;
$$;

drop trigger if exists assign_desk_on_signup on public.profiles;
create trigger assign_desk_on_signup
  after insert on public.profiles
  for each row execute function public.assign_desk_on_signup();

-- Los que ya están: sólo la primera vez, para no pisar lo que decidió un admin si se vuelve a correr
do $$
declare p record;
begin
  if not exists (select 1 from public.desks where owner is not null) then
    for p in select id from public.profiles order by created_at, id loop
      perform public.assign_free_desk(p.id);
    end loop;
  end if;
end $$;

-- ---------- Mudarse / asignar ----------
-- p_user: por defecto uno mismo; a otro sólo un admin. p_desk null: quedarse sin escritorio (admin).
create or replace function public.claim_desk(p_desk text, p_user uuid default auth.uid())
returns void language plpgsql security definer set search_path = '' as $$
declare
  me    uuid := auth.uid();
  admin boolean := coalesce(public.is_admin(), false);
  d     public.desks;
begin
  if me is null or p_user is null then
    raise exception 'No autenticado';
  end if;
  if not admin and (p_user <> me or p_desk is null) then
    raise exception 'Sólo un admin puede asignar escritorios' using errcode = '42501';
  end if;

  if p_desk is not null then
    select * into d from public.desks where id = p_desk for update;
    if not found then
      raise exception 'Ese escritorio no existe';
    end if;
    if d.owner = p_user then
      return;
    end if;
    if d.owner is not null then
      raise exception 'Ese escritorio ya es de otra persona' using errcode = '23505';
    end if;
    if not d.open and not admin then
      raise exception 'Los escritorios de las oficinas los asigna un admin' using errcode = '42501';
    end if;
  end if;

  update public.desks set owner = null where owner = p_user;
  update public.desks set owner = p_user where id = p_desk;
end;
$$;

-- ---------- Decorar ----------
create or replace function public.save_desk_setup(p_left text, p_right text, p_mat text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me    uuid := auth.uid();
  admin boolean := coalesce(public.is_admin(), false);
  r     record;
begin
  if me is null then
    raise exception 'No autenticado';
  end if;
  for r in
    select * from (values ('desk_item', p_left), ('desk_item', p_right), ('desk_mat', p_mat)) as v (kind, id)
  loop
    if not exists (select 1 from public.cosmetics c where c.kind = r.kind and c.id = r.id) then
      raise exception 'Ese objeto no existe';
    end if;
    if not admin and not public.is_cosmetic_unlocked(me, r.kind, r.id) then
      raise exception 'Ese objeto todavía está bloqueado' using errcode = '42501';
    end if;
  end loop;

  insert into public.desk_setups (user_id, left_item, right_item, mat) values (me, p_left, p_right, p_mat)
  on conflict (user_id) do update
    set left_item = excluded.left_item, right_item = excluded.right_item, mat = excluded.mat;
end;
$$;

revoke execute on function public.claim_desk(text, uuid) from public, anon;
revoke execute on function public.save_desk_setup(text, text, text) from public, anon;
grant execute on function public.claim_desk(text, uuid) to authenticated;
grant execute on function public.save_desk_setup(text, text, text) to authenticated;

-- ---------- La silla es sólo del dueño ----------
create or replace function public.enforce_desk_seats()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- sólo para el propio usuario moviendo su personaje (no SQL editor / Edge Function)
  if auth.uid() is null or auth.uid() is distinct from new.id then
    return new;
  end if;
  -- quedarse o girar en el lugar no cuenta: si le asignaron la silla a otro, igual puede irse
  if (new.x, new.y) is distinct from (old.x, old.y)
     and exists (
       select 1 from public.desks
       where seat_x = new.x and seat_y = new.y and owner is not null and owner <> new.id
     ) then
    new.x := old.x;
    new.y := old.y;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_desk_seats on public.profiles;
create trigger enforce_desk_seats
  before update of x, y on public.profiles
  for each row execute function public.enforce_desk_seats();

-- =========================================================
-- 8. Parte del día y notitas en el escritorio
-- Un parte por persona y por día (hora de Argentina). Lo ven todos los empleados.
-- Se guardan 30 días: al escribir uno nuevo se borran los propios más viejos.
-- =========================================================

create table if not exists public.daily_notes (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  day        date not null,
  body       text not null check (char_length(body) between 1 and 140),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.daily_notes enable row level security;
drop policy if exists "daily_notes: lectura" on public.daily_notes;
create policy "daily_notes: lectura" on public.daily_notes for select to authenticated using ((select public.is_member()));

-- Sólo se escribe con el RPC: cada uno el suyo y sólo el de hoy
revoke all on public.daily_notes from anon, authenticated;
grant select on public.daily_notes to authenticated;

-- Texto vacío: borra el de hoy
create or replace function public.set_daily_note(p_body text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me    uuid := auth.uid();
  today date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  clean text := btrim(regexp_replace(coalesce(p_body, ''), '\s+', ' ', 'g')); -- una sola línea
begin
  if me is null then
    raise exception 'No autenticado';
  end if;
  if char_length(clean) > 140 then
    raise exception 'El parte puede tener hasta 140 caracteres';
  end if;
  if clean = '' then
    delete from public.daily_notes where user_id = me and day = today;
  else
    insert into public.daily_notes (user_id, day, body) values (me, today, clean)
    on conflict (user_id, day) do update set body = excluded.body, updated_at = now();
  end if;
  delete from public.daily_notes where user_id = me and day < today - 30;
end;
$$;

revoke execute on function public.set_daily_note(text) from public, anon;
grant execute on function public.set_daily_note(text) to authenticated;

-- ---------- Notitas en el escritorio ----------
-- Un papelito pegado en el escritorio de alguien: lo lee al entrar.
-- * El texto sólo lo ven quien la deja y quien la recibe.
-- * Que hay papelitos lo ven todos (desk_note_marks), como en una oficina de verdad.
-- * Queda pegada hasta que la tira quien la recibió (o la despega quien la dejó). A los 30 días se tira sola.
create table if not exists public.desk_notes (
  id         bigint generated always as identity primary key,
  sender     uuid not null references public.profiles (id) on delete cascade,
  recipient  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now(),
  check (recipient <> sender)
);
create index if not exists desk_notes_recipient_idx on public.desk_notes (recipient, created_at);

alter table public.desk_notes enable row level security;
drop policy if exists "desk_notes: las mías" on public.desk_notes;
create policy "desk_notes: las mías" on public.desk_notes for select to authenticated
  using (recipient = (select auth.uid()) or sender = (select auth.uid()));

-- Sólo se escriben con los RPC de abajo
revoke all on public.desk_notes from anon, authenticated;
grant select on public.desk_notes to authenticated;

create or replace function public.leave_desk_note(p_to uuid, p_body text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  me    uuid := auth.uid();
  clean text := btrim(coalesce(p_body, ''));
  new_id bigint;
begin
  if me is null or not public.is_member() then
    raise exception 'No autenticado';
  end if;
  if p_to is null or p_to = me or not exists (select 1 from public.profiles where id = p_to) then
    raise exception 'No se puede dejar esa notita';
  end if;
  if clean = '' or char_length(clean) > 200 then
    raise exception 'La notita tiene que tener entre 1 y 200 caracteres';
  end if;
  delete from public.desk_notes where created_at < now() - interval '30 days';
  if (select count(*) from public.desk_notes where recipient = p_to and sender = me) >= 3 then
    raise exception 'Ya le dejaste 3 notitas. Esperá a que las lea.' using errcode = '54000';
  end if;
  if (select count(*) from public.desk_notes where recipient = p_to) >= 12 then
    raise exception 'Su escritorio ya está lleno de notitas.' using errcode = '54000';
  end if;
  insert into public.desk_notes (sender, recipient, body) values (me, p_to, clean) returning id into new_id;
  return new_id;
end;
$$;

-- La tira quien la recibió o la despega quien la dejó
create or replace function public.remove_desk_note(p_id bigint)
returns void language sql security definer set search_path = '' as $$
  delete from public.desk_notes where id = p_id and (recipient = auth.uid() or sender = auth.uid());
$$;

-- Quiénes tienen papelitos en el escritorio y cuántos (sin el texto ni quién los dejó)
create or replace function public.desk_note_marks()
returns table (recipient uuid, notes int) language sql stable security definer set search_path = '' as $$
  select n.recipient, count(*)::int from public.desk_notes n
  where public.is_member() and n.created_at > now() - interval '30 days'
  group by n.recipient;
$$;

revoke execute on function public.leave_desk_note(uuid, text) from public, anon;
revoke execute on function public.remove_desk_note(bigint) from public, anon;
revoke execute on function public.desk_note_marks() from public, anon;
grant execute on function public.leave_desk_note(uuid, text) to authenticated;
grant execute on function public.remove_desk_note(bigint) to authenticated;
grant execute on function public.desk_note_marks() to authenticated;

-- =========================================================
-- 9. Cartelera de la recepción
--
-- * Anuncios: los leen todos y sólo los admins los publican, editan o borran.
--   Con fecha de vencimiento, desde el día siguiente sólo los ven los admins.
-- * Cumpleaños: cada uno carga el suyo si quiere. Sólo día y mes, sin el año.
-- * Los ingresos nuevos salen de profiles.created_at.
-- =========================================================

create table if not exists public.announcements (
  id         bigint generated always as identity primary key,
  author     uuid default auth.uid() references public.profiles (id) on delete set null,
  title      text not null check (char_length(btrim(title)) between 1 and 80),
  body       text not null default '' check (char_length(body) <= 600),
  pinned     boolean not null default false,
  expires_on date, -- último día en que se ve (hora de Argentina); null = no vence
  created_at timestamptz not null default now()
);

create table if not exists public.birthdays (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  month   smallint not null check (month between 1 and 12),
  day     smallint not null,
  constraint birthdays_valid_day check (
    day between 1 and case when month = 2 then 29 when month in (4, 6, 9, 11) then 30 else 31 end
  )
);

alter table public.announcements enable row level security;
alter table public.birthdays enable row level security;

drop policy if exists "announcements: lectura" on public.announcements;
create policy "announcements: lectura"
  on public.announcements for select to authenticated
  using (
    (select public.is_member()) and (
      expires_on is null
      or expires_on >= (now() at time zone 'America/Argentina/Buenos_Aires')::date
      or (select public.is_admin())
    )
  );

drop policy if exists "announcements: admin publica" on public.announcements;
create policy "announcements: admin publica"
  on public.announcements for insert to authenticated
  with check ((select public.is_admin()) and author = (select auth.uid()));

drop policy if exists "announcements: admin edita" on public.announcements;
create policy "announcements: admin edita"
  on public.announcements for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "announcements: admin borra" on public.announcements;
create policy "announcements: admin borra"
  on public.announcements for delete to authenticated
  using ((select public.is_admin()));

drop policy if exists "birthdays: lectura" on public.birthdays;
create policy "birthdays: lectura" on public.birthdays for select to authenticated using ((select public.is_member()));

drop policy if exists "birthdays: cada uno el suyo" on public.birthdays;
create policy "birthdays: cada uno el suyo"
  on public.birthdays for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- El autor y la fecha de publicación los pone la base
revoke all on public.announcements, public.birthdays from anon, authenticated;
grant select, delete on public.announcements to authenticated;
grant insert (title, body, pinned, expires_on), update (title, body, pinned, expires_on)
  on public.announcements to authenticated;
grant select, insert, update, delete on public.birthdays to authenticated;

-- =========================================================
-- 10. Ajustes de la oficina
--
-- Una sola fila. La leen todos y sólo los admins la cambian.
-- =========================================================
create table if not exists public.office_settings (
  id  boolean primary key default true check (id),
  cat boolean not null default true, -- mascotas activas
  dog boolean not null default true
);
-- Ambiente de la oficina (src/game/seasons.js)
alter table public.office_settings add column if not exists theme text not null default 'neutral';
alter table public.office_settings drop constraint if exists office_settings_theme_check;
alter table public.office_settings add constraint office_settings_theme_check
  check (theme in ('neutral', 'summer', 'autumn', 'winter', 'spring', 'christmas', 'worldcup', 'anniversary'));
-- Botón "Abrir en Teams" en la tarjeta de cada persona (ver la sección 13)
alter table public.office_settings add column if not exists teams boolean not null default false;
-- Enlace de reunión de cada sala (Meet, Teams, Zoom...): { "meeting": "https://..." }. Las mismas salas y límites que src/meetings.js
create or replace function public.valid_meetings(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p) = 'object' then not exists (
    select 1 from jsonb_each(p) as m(room, link)
    where m.room not in ('manager', 'meeting', 'office_1', 'office_2', 'office_3', 'office_4')
      or jsonb_typeof(m.link) <> 'string'
      or char_length(m.link #>> '{}') > 1000
      or (m.link #>> '{}') !~* '^https://[a-z0-9.-]+\.[a-z0-9-]{2,}(:[0-9]+)?([/?#][^[:space:]]*)?$'
  ) else false end;
$$;
alter table public.office_settings add column if not exists meetings jsonb not null default '{}';
alter table public.office_settings drop constraint if exists office_settings_meetings_check;
alter table public.office_settings add constraint office_settings_meetings_check check (public.valid_meetings(meetings));
insert into public.office_settings default values on conflict do nothing;

alter table public.office_settings enable row level security;

drop policy if exists "office_settings: lectura" on public.office_settings;
create policy "office_settings: lectura"
  on public.office_settings for select to authenticated using ((select public.is_member()));

drop policy if exists "office_settings: admin cambia" on public.office_settings;
create policy "office_settings: admin cambia"
  on public.office_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.office_settings from anon, authenticated;
grant select, update (cat, dog, theme, teams, meetings) on public.office_settings to authenticated;

-- Las visitas no leen la tabla: les llega con my_visit()
create or replace function public.active_pets()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('cat', cat, 'dog', dog) from public.office_settings;
$$;
revoke execute on function public.active_pets() from public, anon, authenticated;

create or replace function public.active_theme()
returns text language sql stable security definer set search_path = '' as $$
  select theme from public.office_settings;
$$;
revoke execute on function public.active_theme() from public, anon, authenticated;

-- =========================================================
-- 11. Visitas: links temporales para gente de afuera
--
-- * Cualquier empleado crea un link con vencimiento, para la recepción y una sala.
--   Lo terminan quien lo creó o un admin.
-- * Al entrar, la Edge Function "visit" crea un usuario temporal SIN perfil: por RLS no
--   lee ninguna tabla. Sólo puede usar los RPC my_visit, guest_enter y leave_visit, y el
--   canal de Realtime de su visita.
-- * Si la puerta de la sala está cerrada ("Ocupado"), la visita no entra.
-- =========================================================

create table if not exists public.visits (
  id         uuid primary key default gen_random_uuid(),
  host       uuid references public.profiles (id) on delete set null, -- sin anfitrión, deja de valer
  name       text not null check (char_length(btrim(name)) between 1 and 40), -- cliente o empresa
  room       text not null check (room in ('manager', 'meeting', 'office_1', 'office_2', 'office_3', 'office_4')),
  token      text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  expires_at timestamptz not null,
  ended_at   timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.guests (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  visit_id   uuid not null references public.visits (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 32),
  color      text not null default '#3a86ff' check (color ~ '^#[0-9a-fA-F]{6}$'),
  gender     text not null default 'male' check (gender in ('male', 'female')),
  zone       text not null default 'reception' check (zone in ('reception', 'room')),
  left_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists guests_visit_idx on public.guests (visit_id);

alter table public.visits enable row level security;
alter table public.guests enable row level security;
drop policy if exists "visits: lectura" on public.visits;
create policy "visits: lectura" on public.visits for select to authenticated using ((select public.is_member()));
drop policy if exists "guests: lectura" on public.guests;
create policy "guests: lectura" on public.guests for select to authenticated using ((select public.is_member()));

-- El token no se lee de la tabla: lo dan create_visit y visit_token
revoke all on public.visits, public.guests from anon, authenticated;
grant select (id, host, name, room, expires_at, ended_at, created_at) on public.visits to authenticated;
grant select on public.guests to authenticated;

create or replace function public.is_visit_active(v public.visits)
returns boolean language sql stable set search_path = '' as $$
  select v.host is not null and v.ended_at is null and v.expires_at > now();
$$;

-- Visita vigente de quien llama (null si no es una visita o ya terminó)
create or replace function public.current_visit()
returns uuid language sql stable security definer set search_path = '' as $$
  select v.id from public.guests g join public.visits v on v.id = g.visit_id
  where g.user_id = auth.uid() and g.left_at is null and public.is_visit_active(v);
$$;

create or replace function public.can_join_visit(p_topic text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.visits v
    where 'visit:' || v.id::text = p_topic and public.is_visit_active(v)
      and (public.is_member() or v.id = public.current_visit())
  );
$$;

-- ---------- Empleados ----------
create or replace function public.create_visit(p_name text, p_room text, p_hours int)
returns table (id uuid, token text) language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_member() then
    raise exception 'Sólo los empleados pueden invitar' using errcode = '42501';
  end if;
  if p_hours is null or p_hours not between 1 and 168 then
    raise exception 'El link puede durar entre 1 hora y 7 días';
  end if;
  if (select count(*) from public.visits v where v.host = auth.uid() and public.is_visit_active(v)) >= 10 then
    raise exception 'Ya tenés 10 links activos: terminá alguno antes de crear otro';
  end if;
  -- limpieza: visitas viejas que ya no tienen a nadie
  delete from public.visits v
  where v.expires_at < now() - interval '30 days' and not exists (select 1 from public.guests g where g.visit_id = v.id);

  return query
    insert into public.visits as v (host, name, room, expires_at)
    values (auth.uid(), btrim(p_name), p_room, now() + make_interval(hours => p_hours))
    returning v.id, v.token;
end;
$$;

create or replace function public.visit_token(p_visit uuid)
returns text language sql stable security definer set search_path = '' as $$
  select v.token from public.visits v
  where v.id = p_visit and public.is_visit_active(v) and (v.host = auth.uid() or public.is_admin());
$$;

create or replace function public.end_visit(p_visit uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.visits v set ended_at = now()
  where v.id = p_visit and v.ended_at is null and (v.host = auth.uid() or public.is_admin());
  if not found then
    raise exception 'Sólo puede terminarla quien la creó o un admin' using errcode = '42501';
  end if;
end;
$$;

-- ---------- Visitas ----------
-- Todo lo que una visita sabe de la oficina. null: la visita terminó.
create or replace function public.my_visit()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', v.id, 'name', v.name, 'room', v.room, 'expires_at', v.expires_at, 'host', p.display_name,
    'guest', jsonb_build_object('id', g.user_id, 'name', g.name, 'color', g.color, 'gender', g.gender, 'zone', g.zone),
    -- sillas de la sala que tienen dueño: ahí no se puede sentar
    'seats', coalesce((
      select jsonb_agg(d.seat_x || ',' || d.seat_y) from public.desks d
      where d.owner is not null and (public.room_at(d.seat_x, d.seat_y) = v.room or (v.room = 'manager' and d.id = '4-4'))
    ), '[]'::jsonb),
    'pets', public.active_pets(),
    'theme', public.active_theme()
  )
  from public.guests g
  join public.visits v on v.id = g.visit_id
  join public.profiles p on p.id = v.host
  where g.user_id = auth.uid() and v.id = public.current_visit();
$$;

create or replace function public.guest_enter(p_zone text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.visits;
begin
  select * into v from public.visits where id = public.current_visit();
  if not found then
    raise exception 'La visita terminó' using errcode = '42501';
  end if;
  -- Salir se puede siempre; entrar, sólo con la puerta abierta
  if p_zone = 'room' and exists (select 1 from public.room_locks where room = v.room)
     and not exists (select 1 from public.guests where user_id = auth.uid() and zone = 'room') then
    raise exception 'La sala está ocupada. Esperá en la recepción.' using errcode = '42501';
  end if;
  update public.guests set zone = p_zone where user_id = auth.uid() and zone is distinct from p_zone;
end;
$$;

create or replace function public.leave_visit()
returns void language sql security definer set search_path = '' as $$
  update public.guests set left_at = now() where user_id = auth.uid() and left_at is null;
$$;

-- ---------- Sólo para la Edge Function "visit" ----------
create or replace function public.visit_info(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', v.name, 'room', v.room, 'host', p.display_name, 'expires_at', v.expires_at)
  from public.visits v join public.profiles p on p.id = v.host
  where v.token = p_token and public.is_visit_active(v);
$$;

create or replace function public.admit_guest(p_token text, p_user uuid, p_name text, p_color text, p_gender text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.visits;
begin
  select * into v from public.visits where token = p_token for update;
  if not found or not public.is_visit_active(v) then
    raise exception 'El link venció o ya no es válido';
  end if;
  if (select count(*) from public.guests where visit_id = v.id) >= 20 then
    raise exception 'Este link ya se usó muchas veces. Pedí uno nuevo.';
  end if;
  insert into public.guests (user_id, visit_id, name, color, gender) values (p_user, v.id, btrim(p_name), p_color, p_gender);
end;
$$;

-- Usuarios temporales que ya se pueden borrar
create or replace function public.stale_guests()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select g.user_id from public.guests g join public.visits v on v.id = g.visit_id
  where g.left_at is not null or not public.is_visit_active(v)
  order by g.created_at limit 20;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'is_visit_active(public.visits)', 'current_visit()', 'can_join_visit(text)', 'create_visit(text, text, int)',
    'visit_token(uuid)', 'end_visit(uuid)', 'my_visit()', 'guest_enter(text)', 'leave_visit()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['visit_info(text)', 'admit_guest(text, uuid, text, text, text)', 'stale_guests()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- =========================================================
-- 12. Permisos y Realtime
-- =========================================================

-- ---------- Permisos ----------
-- Explícitos, para no depender de los que Supabase dé por defecto a las tablas nuevas.
-- Qué filas puede tocar cada uno lo deciden las políticas RLS y los triggers de arriba.
grant select, update on public.profiles to authenticated;
grant select on public.cosmetics, public.player_stats to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_member() to authenticated;
grant execute on function public.is_cosmetic_unlocked(uuid, text, text) to authenticated;
grant execute on function public.my_unlocked_cosmetics() to authenticated;
grant execute on function public.checkin() to authenticated;
grant execute on function public.chat_day_start() to authenticated;
-- Edge Function admin-users
grant select, update on public.profiles to service_role;

-- ---------- Realtime: cambios en las tablas ----------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'room_locks', 'chat_messages', 'desks', 'desk_setups', 'daily_notes', 'desk_notes', 'announcements', 'birthdays',
    'visits', 'guests', 'office_settings'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------- Realtime: canales privados ----------
-- "office": movimiento en vivo, presencia y avisos. Sólo empleados.
-- "visit:<id>": uno por visita. Empleados y las visitas de ese link, mientras esté vigente.
drop policy if exists "office: autenticados pueden escuchar" on realtime.messages;
create policy "office: autenticados pueden escuchar"
  on realtime.messages for select
  to authenticated
  using (
    (realtime.topic() = 'office' and realtime.messages.extension in ('broadcast', 'presence') and (select public.is_member()))
    or (realtime.messages.extension = 'broadcast' and public.can_join_visit(realtime.topic()))
  );

drop policy if exists "office: autenticados pueden enviar" on realtime.messages;
create policy "office: autenticados pueden enviar"
  on realtime.messages for insert
  to authenticated
  with check (
    (realtime.topic() = 'office' and realtime.messages.extension in ('broadcast', 'presence') and (select public.is_member()))
    or (realtime.messages.extension = 'broadcast' and public.can_join_visit(realtime.topic()))
  );

-- =========================================================
-- 13. Microsoft Teams (optativo, apagado de fábrica)
--
-- * Avisa en un canal de Teams cuando se publica un anuncio y, a las 9 de la
--   mañana, quién cumple años. Los manda la base, con pg_net.
-- * La dirección del canal es secreta (quien la tiene puede escribir en él): la
--   carga un admin y nadie la puede volver a leer desde la página.
-- * Si Teams falla, el anuncio se publica igual.
-- =========================================================
create table if not exists public.teams_config (
  id            boolean primary key default true check (id),
  url           text,
  announcements boolean not null default true,
  birthdays     boolean not null default true
);
insert into public.teams_config default values on conflict do nothing;

-- Sin políticas ni permisos a propósito: sólo la usan las funciones de acá abajo
alter table public.teams_config enable row level security;
revoke all on public.teams_config from anon, authenticated;

do $$
begin
  create extension if not exists pg_net;
exception when others then
  raise notice 'pg_net no disponible (%): habilitalo en Database → Extensions para avisar en Teams', sqlerrm;
end $$;

-- Manda una tarjeta al canal. Devuelve el número de envío, o null si no hay canal.
create or replace function public.teams_send(p_title text, p_body text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  target text := (select url from public.teams_config);
  sent bigint;
begin
  if target is null then return null; end if;
  select net.http_post(
    url := target,
    body := jsonb_build_object('type', 'message', 'attachments', jsonb_build_array(jsonb_build_object(
      'contentType', 'application/vnd.microsoft.card.adaptive',
      'content', jsonb_build_object(
        '$schema', 'http://adaptivecards.io/schemas/adaptive-card.json',
        'type', 'AdaptiveCard',
        'version', '1.4',
        'body', jsonb_build_array(jsonb_build_object('type', 'TextBlock', 'text', p_title, 'weight', 'Bolder', 'size', 'Medium', 'wrap', true))
          || case when btrim(coalesce(p_body, '')) = '' then '[]'::jsonb
             else jsonb_build_array(jsonb_build_object('type', 'TextBlock', 'text', p_body, 'wrap', true)) end
      )
    ))),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 10000
  ) into sent;
  return sent;
end $$;

create or replace function public.teams_on_announcement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select announcements from public.teams_config) then
    perform public.teams_send('📌 ' || new.title, new.body);
  end if;
  return null;
exception when others then
  raise warning 'No se pudo avisar en Teams: %', sqlerrm;
  return null;
end $$;

drop trigger if exists announcements_teams on public.announcements;
create trigger announcements_teams
  after insert on public.announcements
  for each row execute function public.teams_on_announcement();

-- El 29/2 se festeja el 28 si el año no es bisiesto, igual que en src/board.js
create or replace function public.teams_birthdays()
returns void language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  names text;
begin
  if not (select birthdays from public.teams_config) then return; end if;
  select string_agg(p.display_name, ', ' order by p.display_name) into names
  from public.birthdays b join public.profiles p on p.id = b.user_id
  where (b.month = extract(month from today) and b.day = extract(day from today))
     or (b.month = 2 and b.day = 29 and to_char(today, 'MM-DD') = '02-28' and to_char(today + 1, 'MM-DD') = '03-01');
  if names is not null then perform public.teams_send('🎂 ¡Hoy hay cumpleaños!', names); end if;
end $$;

revoke execute on function public.teams_send(text, text) from public, anon, authenticated;
revoke execute on function public.teams_on_announcement() from public, anon, authenticated;
revoke execute on function public.teams_birthdays() from public, anon, authenticated;

-- ---------- Lo que usa el panel Empleados (sólo admins) ----------
create or replace function public.teams_status()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Sólo un admin puede verlo'; end if;
  return (select jsonb_build_object('configured', url is not null, 'announcements', announcements, 'birthdays', birthdays)
          from public.teams_config);
end $$;

-- null = dejar como está. p_url vacío = desconectar el canal.
create or replace function public.teams_save(p_url text default null, p_announcements boolean default null, p_birthdays boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
declare clean text := btrim(p_url);
begin
  if not public.is_admin() then raise exception 'Sólo un admin puede cambiarlo'; end if;
  -- Sólo direcciones de flujos de Microsoft: la base no tiene que poder llamar a cualquier lado
  if clean <> '' and (char_length(clean) > 2000
    or clean !~* '^https://[a-z0-9.-]+\.(environment\.api\.powerplatform\.com|logic\.azure\.com)(:443)?/[^\s]+$') then
    raise exception 'Esa dirección no es de un flujo de Teams. Copiala de nuevo desde Workflows.';
  end if;
  if clean <> '' and not exists (select 1 from pg_catalog.pg_extension where extname = 'pg_net') then
    raise exception 'Falta activar pg_net en Supabase (Database → Extensions).';
  end if;
  update public.teams_config set
    url = case when p_url is null then url else nullif(clean, '') end,
    announcements = coalesce(p_announcements, announcements),
    birthdays = coalesce(p_birthdays, birthdays)
  where id;
end $$;

create or replace function public.teams_test()
returns bigint language plpgsql security definer set search_path = '' as $$
declare sent bigint;
begin
  if not public.is_admin() then raise exception 'Sólo un admin puede probarlo'; end if;
  sent := public.teams_send('👋 AUNARA ya está conectada', 'Acá van a llegar los avisos de la oficina.');
  if sent is null then raise exception 'Todavía no hay un canal conectado.'; end if;
  return sent;
end $$;

-- Qué contestó Teams: null si todavía no contestó
create or replace function public.teams_test_result(p_id bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Sólo un admin puede probarlo'; end if;
  return (select jsonb_build_object('ok', coalesce(r.status_code between 200 and 299, false), 'status', r.status_code)
          from net._http_response r where r.id = p_id);
end $$;

revoke execute on function public.teams_status() from public, anon;
revoke execute on function public.teams_save(text, boolean, boolean) from public, anon;
revoke execute on function public.teams_test() from public, anon;
revoke execute on function public.teams_test_result(bigint) from public, anon;
grant execute on function public.teams_status() to authenticated;
grant execute on function public.teams_save(text, boolean, boolean) to authenticated;
grant execute on function public.teams_test() to authenticated;
grant execute on function public.teams_test_result(bigint) to authenticated;

-- Cumpleaños: todos los días a las 9 de Argentina (12:00 UTC)
do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'aunara-teams-birthdays';
  perform cron.schedule('aunara-teams-birthdays', '0 12 * * *', 'select public.teams_birthdays()');
exception when others then
  raise notice 'pg_cron no disponible (%): habilitalo en Database → Extensions para avisar los cumpleaños en Teams', sqlerrm;
end $$;
