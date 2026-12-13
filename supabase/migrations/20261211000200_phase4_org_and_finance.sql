-- DETBN-UAM - Phase 4 (organisation & cotisations)
-- Annonces, réunions, cotisations. À exécuter après la migration de base.

begin;

do $$ begin
  create type public.contribution_status as enum ('pending', 'paid', 'late', 'waived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.meeting_status as enum ('scheduled', 'cancelled', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.meeting_attendance_status as enum ('invited', 'confirmed', 'declined', 'attended');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Annonces
-- ---------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  content text not null,
  category text not null default 'general',
  image_url text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint announcements_title_length check (char_length(title) between 3 and 200),
  constraint announcements_content_length check (char_length(content) between 1 and 10000)
);

drop trigger if exists announcements_set_updated_at on public.announcements;
create trigger announcements_set_updated_at
before update on public.announcements
for each row execute function public.set_updated_at();

create index if not exists announcements_published_idx
  on public.announcements (is_published, published_at desc);

-- ---------------------------------------------------------------------------
-- Réunions
-- ---------------------------------------------------------------------------
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  description text,
  location text,
  meeting_url text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  status public.meeting_status not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meetings_title_length check (char_length(title) between 3 and 200),
  constraint meetings_time_check check (ends_at is null or ends_at >= starts_at)
);

drop trigger if exists meetings_set_updated_at on public.meetings;
create trigger meetings_set_updated_at
before update on public.meetings
for each row execute function public.set_updated_at();

create index if not exists meetings_starts_at_idx on public.meetings (starts_at desc);

create table if not exists public.meeting_attendance (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.meeting_attendance_status not null default 'invited',
  note text,
  updated_at timestamptz not null default now(),
  primary key (meeting_id, user_id)
);

drop trigger if exists meeting_attendance_set_updated_at on public.meeting_attendance;
create trigger meeting_attendance_set_updated_at
before update on public.meeting_attendance
for each row execute function public.set_updated_at();

create index if not exists meeting_attendance_user_idx on public.meeting_attendance (user_id);

-- ---------------------------------------------------------------------------
-- Cotisations
-- ---------------------------------------------------------------------------
create table if not exists public.contribution_periods (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete restrict,
  name text not null,
  amount_fcfa integer not null check (amount_fcfa >= 0),
  due_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contribution_periods_name_length check (char_length(name) between 2 and 120)
);

drop trigger if exists contribution_periods_set_updated_at on public.contribution_periods;
create trigger contribution_periods_set_updated_at
before update on public.contribution_periods
for each row execute function public.set_updated_at();

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.contribution_periods(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount_fcfa integer not null check (amount_fcfa >= 0),
  status public.contribution_status not null default 'pending',
  paid_at timestamptz,
  note text,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (period_id, user_id)
);

drop trigger if exists contributions_set_updated_at on public.contributions;
create trigger contributions_set_updated_at
before update on public.contributions
for each row execute function public.set_updated_at();

create index if not exists contributions_user_idx on public.contributions (user_id);
create index if not exists contributions_period_idx on public.contributions (period_id);
create index if not exists contributions_status_idx on public.contributions (status);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.announcements enable row level security;
alter table public.meetings enable row level security;
alter table public.meeting_attendance enable row level security;
alter table public.contribution_periods enable row level security;
alter table public.contributions enable row level security;

-- Annonces : lecture des annonces publiées pour les membres connectés.
-- Gestion (CRUD) réservée admin/secretary/president.
drop policy if exists "announcements_select_published" on public.announcements;
create policy "announcements_select_published"
on public.announcements for select
to authenticated
using (is_published = true);

drop policy if exists "announcements_select_managers" on public.announcements;
create policy "announcements_select_managers"
on public.announcements for select
to authenticated
using (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

drop policy if exists "announcements_insert_managers" on public.announcements;
create policy "announcements_insert_managers"
on public.announcements for insert
to authenticated
with check (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

drop policy if exists "announcements_update_managers" on public.announcements;
create policy "announcements_update_managers"
on public.announcements for update
to authenticated
using (public.has_any_role(array['admin','secretary','president']::public.app_role[]))
with check (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

drop policy if exists "announcements_delete_managers" on public.announcements;
create policy "announcements_delete_managers"
on public.announcements for delete
to authenticated
using (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

-- Réunions : visibles aux membres connectés; gestion par rôles autorisés.
drop policy if exists "meetings_select_authenticated" on public.meetings;
create policy "meetings_select_authenticated"
on public.meetings for select
to authenticated
using (true);

drop policy if exists "meetings_insert_managers" on public.meetings;
create policy "meetings_insert_managers"
on public.meetings for insert
to authenticated
with check (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

drop policy if exists "meetings_update_managers" on public.meetings;
create policy "meetings_update_managers"
on public.meetings for update
to authenticated
using (public.has_any_role(array['admin','secretary','president']::public.app_role[]))
with check (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

drop policy if exists "meetings_delete_managers" on public.meetings;
create policy "meetings_delete_managers"
on public.meetings for delete
to authenticated
using (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

-- Présences : un membre voit/met à jour sa propre présence; gestionnaires voient tout.
drop policy if exists "meeting_attendance_select_own" on public.meeting_attendance;
create policy "meeting_attendance_select_own"
on public.meeting_attendance for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "meeting_attendance_select_managers" on public.meeting_attendance;
create policy "meeting_attendance_select_managers"
on public.meeting_attendance for select
to authenticated
using (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

drop policy if exists "meeting_attendance_insert_managers" on public.meeting_attendance;
create policy "meeting_attendance_insert_managers"
on public.meeting_attendance for insert
to authenticated
with check (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

drop policy if exists "meeting_attendance_update_own" on public.meeting_attendance;
create policy "meeting_attendance_update_own"
on public.meeting_attendance for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "meeting_attendance_update_managers" on public.meeting_attendance;
create policy "meeting_attendance_update_managers"
on public.meeting_attendance for update
to authenticated
using (public.has_any_role(array['admin','secretary','president']::public.app_role[]))
with check (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

drop policy if exists "meeting_attendance_delete_managers" on public.meeting_attendance;
create policy "meeting_attendance_delete_managers"
on public.meeting_attendance for delete
to authenticated
using (public.has_any_role(array['admin','secretary','president']::public.app_role[]));

-- Cotisations : un membre ne voit QUE les siennes. Gestion par admin/tresorier.
drop policy if exists "contribution_periods_select_managers" on public.contribution_periods;
create policy "contribution_periods_select_managers"
on public.contribution_periods for select
to authenticated
using (public.has_any_role(array['admin','treasurer']::public.app_role[]));

drop policy if exists "contribution_periods_select_member_own_periods" on public.contribution_periods;
create policy "contribution_periods_select_member_own_periods"
on public.contribution_periods for select
to authenticated
using (
  exists (
    select 1 from public.contributions c
    where c.period_id = contribution_periods.id and c.user_id = auth.uid()
  )
);

drop policy if exists "contribution_periods_insert_managers" on public.contribution_periods;
create policy "contribution_periods_insert_managers"
on public.contribution_periods for insert
to authenticated
with check (public.has_any_role(array['admin','treasurer']::public.app_role[]));

drop policy if exists "contribution_periods_update_managers" on public.contribution_periods;
create policy "contribution_periods_update_managers"
on public.contribution_periods for update
to authenticated
using (public.has_any_role(array['admin','treasurer']::public.app_role[]))
with check (public.has_any_role(array['admin','treasurer']::public.app_role[]));

drop policy if exists "contribution_periods_delete_managers" on public.contribution_periods;
create policy "contribution_periods_delete_managers"
on public.contribution_periods for delete
to authenticated
using (public.has_any_role(array['admin','treasurer']::public.app_role[]));

drop policy if exists "contributions_select_own" on public.contributions;
create policy "contributions_select_own"
on public.contributions for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "contributions_select_managers" on public.contributions;
create policy "contributions_select_managers"
on public.contributions for select
to authenticated
using (public.has_any_role(array['admin','treasurer']::public.app_role[]));

drop policy if exists "contributions_insert_managers" on public.contributions;
create policy "contributions_insert_managers"
on public.contributions for insert
to authenticated
with check (public.has_any_role(array['admin','treasurer']::public.app_role[]));

drop policy if exists "contributions_update_managers" on public.contributions;
create policy "contributions_update_managers"
on public.contributions for update
to authenticated
using (public.has_any_role(array['admin','treasurer']::public.app_role[]))
with check (public.has_any_role(array['admin','treasurer']::public.app_role[]));

drop policy if exists "contributions_delete_managers" on public.contributions;
create policy "contributions_delete_managers"
on public.contributions for delete
to authenticated
using (public.has_any_role(array['admin','treasurer']::public.app_role[]));

commit;
