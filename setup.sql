-- Run once in a dedicated Supabase project, as the project administrator.
begin;
create table if not exists public.cine_vault (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null,
  payload text not null check (octet_length(payload) between 1 and 8388608)
);
alter table public.cine_vault enable row level security;
revoke all on public.cine_vault from public, anon, authenticated;
grant select,insert,update on public.cine_vault to authenticated;
drop policy if exists cine_private on public.cine_vault;
create policy cine_private on public.cine_vault for all to authenticated
  using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);
commit;
