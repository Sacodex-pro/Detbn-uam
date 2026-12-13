-- fix: ensure owner can insert own profile row (needed for upsert when row missing)
-- (idempotent patch - safe to run after base migration)
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles for insert
to authenticated
with check (id = auth.uid());
