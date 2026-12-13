-- DETBN-UAM - Phase 4
-- Rattrapage pour les utilisateurs créés avant la mise en place du trigger.
-- À exécuter une fois après 20261211000100_phase4_base_schema.sql.

begin;

insert into public.profiles (id, first_name, last_name, phone)
select
  u.id,
  left(trim(coalesce(u.raw_user_meta_data->>'first_name', '')), 80),
  left(trim(coalesce(u.raw_user_meta_data->>'last_name', '')), 80),
  nullif(left(trim(coalesce(u.raw_user_meta_data->>'phone', '')), 30), '')
from auth.users u
on conflict (id) do nothing;

insert into public.user_roles (user_id, role)
select u.id, 'member'::public.app_role
from auth.users u
on conflict (user_id, role) do nothing;

insert into public.profile_private_notes (profile_id, private_description)
select u.id, ''
from auth.users u
on conflict (profile_id) do nothing;

commit;
