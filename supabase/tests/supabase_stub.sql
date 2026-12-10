-- A tiny stand-in for the parts of Supabase the schema relies on, so the
-- security rules can be tested on plain Postgres. Supabase itself already
-- has all of this; never run this file on a real Supabase project.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text);

-- Same idea as Supabase's auth.uid(): the logged-in user's id, read from the
-- request's login token (here, a setting the tests change).
create function auth.uid() returns uuid language sql stable as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
$$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;
