-- Assignment Breakdown: tables for assignments and their steps.
-- Paste this whole file into Supabase > SQL Editor > New query, then Run.
-- It is safe to run on a new, empty project.

-- ---------- Assignments ----------
create table public.assignments (
  id          uuid primary key default gen_random_uuid(),
  -- The owner. Filled in from whoever is logged in.
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 5000),
  deadline    date not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- Lets steps point at (assignment, owner) together. See steps below.
  unique (id, user_id)
);

create index assignments_user_id_idx on public.assignments (user_id);

-- ---------- Steps ----------
create table public.steps (
  id            uuid primary key default gen_random_uuid(),
  assignment_id uuid not null,
  user_id       uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
  text          text not null check (char_length(btrim(text)) between 1 and 500),
  done          boolean not null default false,
  do_by         date,
  position      integer not null default 0,
  created_at    timestamptz not null default now(),
  -- A step must belong to an assignment with the SAME owner, so nobody can
  -- attach a step to someone else's assignment. Deleting an assignment
  -- deletes its steps.
  foreign key (assignment_id, user_id)
    references public.assignments (id, user_id) on delete cascade
);

create index steps_assignment_id_idx on public.steps (assignment_id);
create index steps_user_id_idx on public.steps (user_id);

-- Keep updated_at current whenever an assignment changes.
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger assignments_set_updated_at
  before update on public.assignments
  for each row execute function public.set_updated_at();

-- ---------- Row Level Security ----------
-- With RLS on, the database refuses every row unless a policy allows it.
-- The policies below allow exactly one thing: working with your own rows.
alter table public.assignments enable row level security;
alter table public.steps enable row level security;

-- Logged-out visitors (the "anon" role) get nothing at all.
revoke all on public.assignments, public.steps from anon;
grant select, insert, update, delete on public.assignments, public.steps to authenticated;

create policy "Read own assignments" on public.assignments
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own assignments" on public.assignments
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own assignments" on public.assignments
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own assignments" on public.assignments
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Read own steps" on public.steps
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own steps" on public.steps
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own steps" on public.steps
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own steps" on public.steps
  for delete to authenticated using ((select auth.uid()) = user_id);
