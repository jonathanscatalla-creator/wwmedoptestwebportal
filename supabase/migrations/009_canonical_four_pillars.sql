-- ==============================================================================
-- 009_canonical_four_pillars.sql
-- WWME Philippines Web Portal (Diocese of Parañaque Chapter)
-- Canonical Four Pillars of a Zone Refactor (WWME Philippine Secretariat)
--   1. Pillar 1: The Weekend (pillar_weekend)
--   2. Pillar 2: Weekend Presenting Teams (pillar_teams)
--   3. Pillar 3: Community — Sunday Night Couples & Priests (pillar_community)
--   4. Pillar 4: Structure — "The Way We Organize Our Love" (pillar_structure)
--   + ZET Super-Admin (zet_couple, zet_priest)
--   + Presenting Team Member (presenting_team)
--   + Encountered Member (encountered_member)
-- ==============================================================================

-- 1. Create canonical user_role_v2 enum idempotently
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role_v2') then
    create type public.user_role_v2 as enum (
      'zet_couple',
      'zet_priest',
      'pillar_weekend',
      'pillar_teams',
      'pillar_community',
      'pillar_structure',
      'presenting_team',
      'encountered_member'
    );
  end if;
end $$;

-- Migrate profiles.role safely to user_role_v2
alter table public.profiles
  alter column role type text;

update public.profiles set role = case
  when role = 'pillar_continuity' then 'pillar_community'
  when role in ('pillar_finance', 'pillar_secretariat', 'safeguarding') then 'pillar_structure'
  when role in (
    'zet_couple',
    'zet_priest',
    'pillar_weekend',
    'pillar_teams',
    'pillar_community',
    'pillar_structure',
    'presenting_team',
    'encountered_member'
  ) then role
  else 'encountered_member'
end;

alter table public.profiles
  alter column role type public.user_role_v2 using role::public.user_role_v2;

-- Helper security definer functions
create or replace function public.current_pillar()
returns public.user_role_v2
language sql
security definer
stable
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.is_zet()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('zet_couple', 'zet_priest')
  );
$$;

-- ==============================================================================
-- 2. PILLAR 2 (TEAMS) DEDICATED TABLES
-- ==============================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'pre_team_status') then
    create type public.pre_team_status as enum (
      'discerned',
      'deeper_scheduled',
      'deeper_completed',
      'writing_set_1',
      'writing_set_2',
      'writing_set_3',
      'active_presenter',
      'on_leave',
      'de_teamed'
    );
  end if;
end $$;

create table if not exists public.presenting_teams_manifest (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.community_profiles(id) on delete cascade unique,
  display_name text not null,
  home_parish text not null default 'Diocese of Parañaque',
  status public.pre_team_status not null default 'discerned',
  deeper_weekend_date date,
  deeper_weekend_venue text,
  assigned_workshopper_couple text,
  current_set_writing text check (current_set_writing in ('none', 'set_1', 'set_2', 'set_3')) default 'set_1',
  talks_completed_count int default 0,
  rookie_weekend_date date,
  evaluating_admin_couple text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.team_workshopping_logs (
  id uuid primary key default gen_random_uuid(),
  team_manifest_id uuid references public.presenting_teams_manifest(id) on delete cascade,
  session_date date not null,
  talk_number int not null,
  workshopper_name text not null,
  feedback_notes text,
  is_approved boolean default false,
  created_at timestamptz default now()
);

-- ==============================================================================
-- 3. UPDATED ROW LEVEL SECURITY (RLS) FOR THE FOUR PILLARS
-- ==============================================================================
alter table public.presenting_teams_manifest enable row level security;
alter table public.team_workshopping_logs enable row level security;

drop policy if exists "Board members view teams manifest" on public.presenting_teams_manifest;
create policy "Board members view teams manifest"
  on public.presenting_teams_manifest for select
  to authenticated using (true);

drop policy if exists "ZET and Teams Pillar manage teams manifest" on public.presenting_teams_manifest;
create policy "ZET and Teams Pillar manage teams manifest"
  on public.presenting_teams_manifest for all
  to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_teams')
  with check (public.is_zet() or public.current_pillar() = 'pillar_teams');

drop policy if exists "Board members view workshopping logs" on public.team_workshopping_logs;
create policy "Board members view workshopping logs"
  on public.team_workshopping_logs for select
  to authenticated using (true);

drop policy if exists "ZET and Teams Pillar manage workshopping logs" on public.team_workshopping_logs;
create policy "ZET and Teams Pillar manage workshopping logs"
  on public.team_workshopping_logs for all
  to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_teams')
  with check (public.is_zet() or public.current_pillar() = 'pillar_teams');

-- Pillar 1 (The Weekend) Mutation Rules
drop policy if exists "Pillar 1 manages weekend operations" on public.weekends;
create policy "Pillar 1 manages weekend operations"
  on public.weekends for all
  to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_weekend')
  with check (public.is_zet() or public.current_pillar() = 'pillar_weekend');

-- Pillar 3 (Community) Mutation Rules
drop policy if exists "Pillar 3 manages community and love circles" on public.love_circles;
create policy "Pillar 3 manages community and love circles"
  on public.love_circles for all
  to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_community')
  with check (public.is_zet() or public.current_pillar() = 'pillar_community');

-- Pillar 4 (Structure) Mutation Rules (Financials, Board Meetings, Compliance)
drop policy if exists "Pillar 4 manages structure and finances" on public.ticket_assignments;
create policy "Pillar 4 manages structure and finances"
  on public.ticket_assignments for all
  to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_structure')
  with check (public.is_zet() or public.current_pillar() = 'pillar_structure');
