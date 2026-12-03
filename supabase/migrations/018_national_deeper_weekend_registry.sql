-- ==============================================================================
-- 018_national_deeper_weekend_registry.sql
-- National Deeper Weekend Registry (NET Authority), Presenting Team Attribution,
-- Pre-Team Formation Gatekeeper, and Automated Profile Commissioning Trigger
-- ==============================================================================

-- 1. DEEPER FORMATION ENUMS & PROFILE EXTENSIONS
do $$ begin
  create type pre_team_stage as enum (
    'discerned',
    'kickoff_1_completed',
    'kickoff_2_completed',
    'endorsed_to_net',
    'deeper_completed',
    're_deeper_required'
  );
exception
  when duplicate_object then null;
end $$;

alter table public.community_profiles
  add column if not exists deeper_weekend_date date,
  add column if not exists deeper_weekend_batch_label text,
  add column if not exists deeper_venue text,
  add column if not exists deeper_presenting_couple text,
  add column if not exists deeper_presenting_priest text,
  add column if not exists pre_team_status pre_team_stage default 'discerned';

-- 2. DEDICATED DEEPER WEEKENDS REGISTRY TABLE (NATIONAL / NET TIER)
create table if not exists public.deeper_weekends (
  id uuid primary key default gen_random_uuid(),
  batch_label text not null,
  start_date date not null,
  end_date date not null,
  venue_name text not null default 'Maryridge Retreat House, Tagaytay City',
  venue_address text,

  -- National Presenting Team Assigned by the NET
  presenting_couple_name text not null,
  presenting_priest_name text not null,
  endorsing_net_label text default 'WWME Philippine National Secretariat',

  -- Coordination Metadata
  host_zone text default 'Diocese of Parañaque',
  total_candidate_couples int default 0,
  total_candidate_priests int default 0,
  notes text,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. DEEPER WEEKEND PARTICIPANTS (COUPLES & PRIESTS)
create table if not exists public.deeper_weekend_participants (
  id uuid primary key default gen_random_uuid(),
  deeper_weekend_id uuid references public.deeper_weekends(id) on delete cascade not null,
  profile_id uuid references public.community_profiles(id) on delete cascade not null,

  participant_name text not null,
  participant_type text check (participant_type in ('couple', 'priest_religious')) not null default 'couple',
  sponsoring_zone text not null default 'Diocese of Parañaque',

  -- Pre-Team Gatekeeper Checklist (Pillar 2 Verification)
  discernment_verified boolean default true,
  kickoff_1_attended boolean default false,
  kickoff_2_attended boolean default false,
  endorsed_by_zet boolean default false,

  -- Outcome / Commissioning
  attendance_status text check (attendance_status in ('registered', 'attended_commissioned', 'did_not_finish')) default 'registered',
  assigned_workshopper_couple text,

  created_at timestamptz default now(),
  unique (deeper_weekend_id, profile_id)
);

-- 4. ROW LEVEL SECURITY (RLS) POLICIES
alter table public.deeper_weekends enable row level security;
alter table public.deeper_weekend_participants enable row level security;

drop policy if exists "Allow read on deeper weekends" on public.deeper_weekends;
create policy "Allow read on deeper weekends"
  on public.deeper_weekends for select to authenticated using (true);

drop policy if exists "Allow read on deeper participants" on public.deeper_weekend_participants;
create policy "Allow read on deeper participants"
  on public.deeper_weekend_participants for select to authenticated using (true);

drop policy if exists "Manage deeper weekends" on public.deeper_weekends;
create policy "Manage deeper weekends"
  on public.deeper_weekends for all to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_teams')
  with check (public.is_zet() or public.current_pillar() = 'pillar_teams');

drop policy if exists "Manage deeper participants" on public.deeper_weekend_participants;
create policy "Manage deeper participants"
  on public.deeper_weekend_participants for all to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_teams')
  with check (public.is_zet() or public.current_pillar() = 'pillar_teams');

-- 5. AUTOMATIC PROFILE SYNCHRONIZATION TRIGGER
create or replace function public.sync_profile_deeper_milestone()
returns trigger as $$
declare
  dw record;
begin
  if (new.attendance_status = 'attended_commissioned') then
    select * into dw from public.deeper_weekends where id = new.deeper_weekend_id;

    update public.community_profiles
    set
      deeper_weekend_date = dw.end_date,
      deeper_weekend_batch_label = dw.batch_label,
      deeper_venue = dw.venue_name,
      deeper_presenting_couple = dw.presenting_couple_name,
      deeper_presenting_priest = dw.presenting_priest_name,
      pre_team_status = 'deeper_completed',
      is_presenting_team = true
    where id = new.profile_id;
  end if;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_sync_profile_deeper_milestone on public.deeper_weekend_participants;
create trigger trg_sync_profile_deeper_milestone
  after insert or update on public.deeper_weekend_participants
  for each row execute function public.sync_profile_deeper_milestone();
