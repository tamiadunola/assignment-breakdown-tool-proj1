-- Row Level Security tests. Run with: npm run test:db
-- Each check raises an error (and stops the run) if the rule is broken.

\set ON_ERROR_STOP on
\set QUIET on

-- Two people, created by the database owner (like Supabase's sign-up does).
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'alex@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'blake@example.com');

-- Helper: pretend to be a logged-in user.
create function pg_temp.login_as(user_id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', user_id)::text, false);
$$;
grant execute on function pg_temp.login_as(text) to authenticated;

set role authenticated;

-- 1. Alex adds an assignment and a step. user_id is filled in automatically.
select pg_temp.login_as('aaaaaaaa-0000-0000-0000-000000000001');
insert into public.assignments (id, name, deadline)
  values ('11111111-0000-0000-0000-000000000001', 'Alex essay', '2027-01-15');
insert into public.steps (assignment_id, text, position)
  values ('11111111-0000-0000-0000-000000000001', 'Research', 0);

do $$ begin
  assert (select count(*) from public.assignments) = 1, 'Alex should see 1 assignment';
  assert (select count(*) from public.steps) = 1, 'Alex should see 1 step';
  assert (select user_id from public.assignments) = 'aaaaaaaa-0000-0000-0000-000000000001',
    'user_id should be filled in with Alex';
  raise notice 'PASS 1: a user can add and read their own assignment and step';
end $$;

-- 2-4. Blake cannot read, change or delete Alex's rows.
select pg_temp.login_as('bbbbbbbb-0000-0000-0000-000000000002');
do $$
declare n int;
begin
  assert (select count(*) from public.assignments) = 0, 'Blake must not see Alex''s assignments';
  assert (select count(*) from public.steps) = 0, 'Blake must not see Alex''s steps';
  raise notice 'PASS 2: another user cannot read them';

  update public.assignments set name = 'Hacked';
  get diagnostics n = row_count;
  assert n = 0, 'Blake must not change Alex''s assignment';
  update public.steps set done = true;
  get diagnostics n = row_count;
  assert n = 0, 'Blake must not change Alex''s step';
  raise notice 'PASS 3: another user cannot change them';

  delete from public.steps;
  get diagnostics n = row_count;
  assert n = 0, 'Blake must not delete Alex''s step';
  delete from public.assignments;
  get diagnostics n = row_count;
  assert n = 0, 'Blake must not delete Alex''s assignment';
  raise notice 'PASS 4: another user cannot delete them';
end $$;

-- 5. Blake cannot create a row labelled as Alex's.
do $$ begin
  begin
    insert into public.assignments (name, deadline, user_id)
      values ('Fake', '2027-01-01', 'aaaaaaaa-0000-0000-0000-000000000001');
    raise exception 'FAIL: Blake created an assignment owned by Alex';
  exception when insufficient_privilege then
    raise notice 'PASS 5: a user cannot create rows owned by someone else';
  end;
end $$;

-- 6. Blake cannot attach a step to Alex's assignment, either as himself or as Alex.
do $$ begin
  begin
    insert into public.steps (assignment_id, text)
      values ('11111111-0000-0000-0000-000000000001', 'Sneaky step');
    raise exception 'FAIL: Blake attached a step to Alex''s assignment';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.steps (assignment_id, text, user_id)
      values ('11111111-0000-0000-0000-000000000001', 'Sneaky step',
              'aaaaaaaa-0000-0000-0000-000000000001');
    raise exception 'FAIL: Blake attached a step to Alex''s assignment';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS 6: a user cannot attach steps to someone else''s assignment';
end $$;

-- 7. Blake cannot hand his own assignment over to Alex.
insert into public.assignments (id, name, deadline)
  values ('22222222-0000-0000-0000-000000000002', 'Blake lab', '2027-02-01');
do $$ begin
  begin
    update public.assignments set user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
      where id = '22222222-0000-0000-0000-000000000002';
    raise exception 'FAIL: Blake moved an assignment to Alex';
  exception when insufficient_privilege then
    raise notice 'PASS 7: a user cannot give a row to someone else';
  end;
  assert (select count(*) from public.assignments) = 1, 'Blake should see only his own 1 assignment';
end $$;

-- 8. Blank names are refused.
do $$ begin
  begin
    insert into public.assignments (name, deadline) values ('   ', '2027-02-01');
    raise exception 'FAIL: a blank name was saved';
  exception when check_violation then
    raise notice 'PASS 8: blank names are refused';
  end;
end $$;

-- 9. Logged-out visitors get nothing.
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
do $$ begin
  begin
    perform count(*) from public.assignments;
    raise exception 'FAIL: a logged-out visitor could read assignments';
  exception when insufficient_privilege then
    raise notice 'PASS 9: logged-out visitors cannot read anything';
  end;
end $$;

-- 10. Alex still has everything, and deleting an assignment deletes its steps.
reset role;
set role authenticated;
select pg_temp.login_as('aaaaaaaa-0000-0000-0000-000000000001');
do $$ begin
  assert (select name from public.assignments) = 'Alex essay', 'Alex''s assignment should be untouched';
  assert (select done from public.steps) = false, 'Alex''s step should be untouched';
  delete from public.assignments;
  assert (select count(*) from public.steps) = 0, 'Steps should be deleted with their assignment';
  raise notice 'PASS 10: nothing leaked, and deleting an assignment removes its steps';
end $$;

reset role;
\echo 'All Row Level Security tests passed.'
