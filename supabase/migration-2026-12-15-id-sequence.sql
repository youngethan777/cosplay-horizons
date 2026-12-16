-- Cosplay Horizons: let the database assign cosplay ids.
-- Run once in the Supabase SQL Editor, before deploying the code that
-- stops assigning ids in the application.
--
-- The sequence starts 100 past the current highest id. The gap covers
-- the short window where the old code is still running during the
-- deploy and may insert a few explicit ids of its own. Gaps in ids are
-- harmless; collisions are not.

create sequence if not exists public.cosplays_id_seq;

select setval(
  'public.cosplays_id_seq',
  coalesce((select max(id) from public.cosplays), 0) + 100
);

alter table public.cosplays
  alter column id set default nextval('public.cosplays_id_seq');
