-- DETBN-UAM - Phase 4 (base)
-- Schéma initial: profils, rôles, badges, audit, notifications
-- À exécuter dans Supabase (SQL Editor) ou via supabase db push.

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum ('admin', 'president', 'secretary', 'treasurer', 'member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.member_badge_type as enum ('ancien', 'nouveau_bachelier');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_type as enum (
    'announcement',
    'meeting',
    'meeting_update',
    'contribution_reminder',
    'system',
    'admin'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profils (informations de compte)
-- NOTE: l'e-mail reste dans auth.users (pas de duplication).
-- NOTE: la description personnelle est stockée dans profile_private_notes
--       (table séparée) afin qu'aucune policy admin ne puisse la lire.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_first_name_length check (char_length(first_name) <= 80),
  constraint profiles_last_name_length check (char_length(last_name) <= 80),
  constraint profiles_phone_length check (phone is null or char_length(phone) <= 30)
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create index if not exists profiles_last_name_idx on public.profiles (last_name, first_name);

-- Description personnelle STRICTEMENT privée (propriétaire uniquement).
create table if not exists public.profile_private_notes (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  private_description text not null default '',
  updated_at timestamptz not null default now(),
  constraint profile_private_notes_length check (char_length(private_description) <= 2000)
);

drop trigger if exists profile_private_notes_set_updated_at on public.profile_private_notes;
create trigger profile_private_notes_set_updated_at
before update on public.profile_private_notes
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Rôles (séparés du profil - jamais modifiables par l'utilisateur)
-- ---------------------------------------------------------------------------
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create index if not exists user_roles_user_id_idx on public.user_roles (user_id);
create index if not exists user_roles_role_idx on public.user_roles (role);

-- ---------------------------------------------------------------------------
-- Badges (séparés des rôles - un seul badge max par membre)
-- ---------------------------------------------------------------------------
create table if not exists public.member_badges (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  badge public.member_badge_type not null,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists member_badges_set_updated_at on public.member_badges;
create trigger member_badges_set_updated_at
before update on public.member_badges
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Journal d'audit
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_actor_id_idx on public.audit_logs (actor_id);
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_resource_idx on public.audit_logs (resource_type, resource_id);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null default 'system',
  title text not null,
  message text not null,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint notifications_title_length check (char_length(title) <= 200),
  constraint notifications_message_length check (char_length(message) <= 2000)
);

create index if not exists notifications_user_id_created_at_idx
  on public.notifications (user_id, created_at desc);
create index if not exists notifications_user_id_unread_idx
  on public.notifications (user_id) where is_read = false;

-- ---------------------------------------------------------------------------
-- Helpers de permissions (SECURITY DEFINER, sans exposition de données privées)
-- ---------------------------------------------------------------------------
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = _user_id and ur.role = _role
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role(auth.uid(), 'admin'::public.app_role);
$$;

create or replace function public.has_any_role(_roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid() and ur.role = any (_roles)
  );
$$;

-- ---------------------------------------------------------------------------
-- Création automatique du profil à l'inscription
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, first_name, last_name, phone)
  values (
    new.id,
    left(trim(coalesce(meta->>'first_name', '')), 80),
    left(trim(coalesce(meta->>'last_name', '')), 80),
    nullif(left(trim(coalesce(meta->>'phone', '')), 30), '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'member')
  on conflict (user_id, role) do nothing;

  insert into public.profile_private_notes (profile_id, private_description)
  values (new.id, '')
  on conflict (profile_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Vue annuaire public (membres connectés uniquement)
-- N'expose JAMAIS: email, phone, private_description.
-- security_invoker = false => la vue lit les colonnes sûres sans ouvrir
-- l'accès direct à la table profiles. Accès limité via GRANT.
-- ---------------------------------------------------------------------------
create or replace view public.member_directory
with (security_invoker = false) as
select
  p.id,
  p.first_name,
  p.last_name,
  p.avatar_url,
  mb.badge,
  p.created_at
from public.profiles p
left join public.member_badges mb on mb.user_id = p.id;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profile_private_notes enable row level security;
alter table public.user_roles enable row level security;
alter table public.member_badges enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;

-- profiles : propriétaire lit/modifie son propre profil (champs non sensibles).
-- Aucun select admin direct sur la table (l'annuaire passe par la vue).
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles for select
to authenticated
using (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

-- profile_private_notes: PROPRIETAIRE UNIQUEMENT (aucun admin, aucune autre policy).
drop policy if exists "private_notes_select_own" on public.profile_private_notes;
create policy "private_notes_select_own"
on public.profile_private_notes for select
to authenticated
using (profile_id = auth.uid());

drop policy if exists "private_notes_insert_own" on public.profile_private_notes;
create policy "private_notes_insert_own"
on public.profile_private_notes for insert
to authenticated
with check (profile_id = auth.uid());

drop policy if exists "private_notes_update_own" on public.profile_private_notes;
create policy "private_notes_update_own"
on public.profile_private_notes for update
to authenticated
using (profile_id = auth.uid())
with check (profile_id = auth.uid());

-- user_roles
drop policy if exists "user_roles_select_own" on public.user_roles;
create policy "user_roles_select_own"
on public.user_roles for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "user_roles_select_admin" on public.user_roles;
create policy "user_roles_select_admin"
on public.user_roles for select
to authenticated
using (public.is_admin());

drop policy if exists "user_roles_insert_admin" on public.user_roles;
create policy "user_roles_insert_admin"
on public.user_roles for insert
to authenticated
with check (public.is_admin());

drop policy if exists "user_roles_update_admin" on public.user_roles;
create policy "user_roles_update_admin"
on public.user_roles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "user_roles_delete_admin" on public.user_roles;
create policy "user_roles_delete_admin"
on public.user_roles for delete
to authenticated
using (public.is_admin());

-- member_badges : visibles par les membres connectés (annuaire), gérés par admin.
drop policy if exists "member_badges_select_authenticated" on public.member_badges;
create policy "member_badges_select_authenticated"
on public.member_badges for select
to authenticated
using (true);

drop policy if exists "member_badges_insert_admin" on public.member_badges;
create policy "member_badges_insert_admin"
on public.member_badges for insert
to authenticated
with check (public.is_admin());

drop policy if exists "member_badges_update_admin" on public.member_badges;
create policy "member_badges_update_admin"
on public.member_badges for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "member_badges_delete_admin" on public.member_badges;
create policy "member_badges_delete_admin"
on public.member_badges for delete
to authenticated
using (public.is_admin());

-- audit_logs (lecture admin uniquement; insert via service role / fonctions serveur)
drop policy if exists "audit_logs_select_admin" on public.audit_logs;
create policy "audit_logs_select_admin"
on public.audit_logs for select
to authenticated
using (public.is_admin());

-- notifications : l'utilisateur ne voit/modifie que les siennes.
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
on public.notifications for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
on public.notifications for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Accès à la vue annuaire
-- ---------------------------------------------------------------------------
grant select on public.member_directory to authenticated;
revoke all on public.member_directory from anon;

commit;
