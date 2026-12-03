-- ==============================================================================
-- 016_four_pillars_rookie_bridging_satellites.sql
-- Canonical Four Pillars, Rookie Affirmation Engine, 1:1 Prayer Vigil Matching,
-- Post-Weekend Bridging Funnel, and Satellite Unit Incubation
-- ==============================================================================

-- 1. EXTEND CORE TYPES & ENUMS
do $$ begin
  create type rookie_presentation_status as enum (
    'assigned',
    'in_progress',
    'completed_passed',
    'needs_re_evaluation'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type onboarding_stage as enum (
    'sunday_night_grad',
    'reunion_attended',
    'love_circle_assigned',
    'active_dialoguing'
  );
exception
  when duplicate_object then null;
end $$;

-- 2. PILLAR 2: ROOKIE TRACKING & AFFIRMATION SCHEMA
create table if not exists public.rookie_weekend_records (
  id uuid primary key default gen_random_uuid(),
  presenting_profile_id uuid references public.community_profiles(id) on delete cascade not null,
  weekend_id uuid references public.weekends(id) on delete cascade not null,
  talk_set text check (talk_set in ('set_1', 'set_2', 'set_3')) not null,
  presentation_order int check (presentation_order in (1, 2)) not null default 1,

  -- Mandatory Observing Admin Couple (Must NOT be their Workshopper)
  observing_admin_couple text not null,
  workshopper_couple text not null,

  evaluation_status rookie_presentation_status not null default 'assigned',
  evaluator_feedback text,
  affirmation_notes text,
  presented_at date,

  created_at timestamptz default now(),
  updated_at timestamptz default now(),

  -- Constraint: Cannot be evaluated by the same couple that workshopped them
  constraint chk_admin_not_workshopper check (lower(trim(observing_admin_couple)) <> lower(trim(workshopper_couple)))
);

-- 3. PILLAR 1: EXTENDED DIALOGUE, LOVE OFFERINGS & PRAYER VIGILS
alter table public.weekends
  add column if not exists extended_dialogue_minutes int default 90 check (extended_dialogue_minutes in (75, 90)),
  add column if not exists anonymous_offering_collected numeric(12,2) default 0.00;

create table if not exists public.candidate_prayer_matches (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid references public.weekends(id) on delete cascade not null,
  candidate_id uuid references public.candidates(id) on delete cascade unique not null,
  prayer_profile_id uuid references public.community_profiles(id) on delete set null,
  prayer_couple_display_name text not null,
  palanca_letter_received boolean default false,
  confirmed_attending_salubong boolean default false,
  created_at timestamptz default now()
);

-- 4. PILLAR 3: POST-WEEKEND BRIDGING & MILESTONE ALERTS
create table if not exists public.post_weekend_bridging (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.community_profiles(id) on delete cascade unique not null,
  weekend_id uuid references public.weekends(id) on delete cascade not null,
  current_stage onboarding_stage not null default 'sunday_night_grad',
  reunion_date date,
  reunion_attended boolean default false,
  assigned_love_circle_id uuid references public.love_circles(id) on delete set null,
  dialogue_journey_batch text,
  is_baby_dj boolean default false,
  notes text,
  updated_at timestamptz default now()
);

-- 5. PILLAR 4: SATELLITES & LEADERSHIP MANDATE TRANSMISSION
create table if not exists public.satellite_units (
  id uuid primary key default gen_random_uuid(),
  unit_name text not null,
  mother_zone text not null default 'Diocese of Parañaque',
  coordinating_couple_name text not null,
  coordinating_priest_name text,
  status text check (status in ('incubating', 'active_satellite', 'chartered_zone')) default 'incubating',
  created_at timestamptz default now()
);

-- 6. ROW LEVEL SECURITY (RLS) POLICIES
alter table public.rookie_weekend_records enable row level security;
alter table public.candidate_prayer_matches enable row level security;
alter table public.post_weekend_bridging enable row level security;
alter table public.satellite_units enable row level security;

drop policy if exists "Allow read rookie records" on public.rookie_weekend_records;
create policy "Allow read rookie records"
  on public.rookie_weekend_records for select to authenticated using (true);

drop policy if exists "Manage rookie records" on public.rookie_weekend_records;
create policy "Manage rookie records"
  on public.rookie_weekend_records for all to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_teams')
  with check (public.is_zet() or public.current_pillar() = 'pillar_teams');

drop policy if exists "Allow read prayer matches" on public.candidate_prayer_matches;
create policy "Allow read prayer matches"
  on public.candidate_prayer_matches for select to authenticated using (true);

drop policy if exists "Manage prayer matches" on public.candidate_prayer_matches;
create policy "Manage prayer matches"
  on public.candidate_prayer_matches for all to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_weekend')
  with check (public.is_zet() or public.current_pillar() = 'pillar_weekend');

drop policy if exists "Allow read post weekend bridging" on public.post_weekend_bridging;
create policy "Allow read post weekend bridging"
  on public.post_weekend_bridging for select to authenticated using (true);

drop policy if exists "Manage post weekend bridging" on public.post_weekend_bridging;
create policy "Manage post weekend bridging"
  on public.post_weekend_bridging for all to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_community')
  with check (public.is_zet() or public.current_pillar() = 'pillar_community');

drop policy if exists "Allow read satellite units" on public.satellite_units;
create policy "Allow read satellite units"
  on public.satellite_units for select to authenticated using (true);

drop policy if exists "Manage satellite units" on public.satellite_units;
create policy "Manage satellite units"
  on public.satellite_units for all to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_structure')
  with check (public.is_zet() or public.current_pillar() = 'pillar_structure');
