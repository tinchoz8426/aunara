-- Lo mínimo de Supabase que necesita la base de AUNARA, para probarla en un Postgres común.
-- Sólo para las pruebas: nunca lo corras en tu proyecto.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create schema realtime;
create schema extensions;
grant usage on schema auth, realtime, public to anon, authenticated, service_role;
-- Supabase les da permiso a todos sobre lo nuevo: si una tabla o función se olvida de cerrarlo, acá se nota
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb default '{}',
  raw_app_meta_data jsonb default '{"provider": "email"}',
  created_at timestamptz default now()
);
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('prueba.uid', true), '')::uuid $$;

create table realtime.messages (id bigint generated always as identity, extension text, topic text);
alter table realtime.messages enable row level security;
grant select, insert on realtime.messages to authenticated;
create function realtime.topic() returns text language sql stable as
  $$ select current_setting('prueba.topic', true) $$;
create publication supabase_realtime;
