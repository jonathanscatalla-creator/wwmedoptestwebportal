-- ==============================================================================
-- Migration 022: Mission-Driven Presenter Availability & Candidate Referrals
-- Supports:
--   1. "Give a Weekend" (Presenting Couples & Priests expressing availability)
--   2. "Invite a Couple or Priest" (Encountered members submitting referrals to Pillar 1)
-- ==============================================================================

create table if not exists public.presenter_weekend_availability (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid references public.weekends(id) on delete cascade not null,
  profile_id uuid references public.community_profiles(id) on delete cascade not null,
  role_preferred text check (role_preferred in ('presenting_couple', 'presenting_priest', 'admin_couple')) not null,
  preferred_talk_set text check (preferred_talk_set in ('set_1', 'set_2', 'set_3', 'any')) default 'any',
  notes text,
  status text check (status in ('submitted', 'acknowledged')) not null default 'submitted',
  created_at timestamptz not null default now()
);

create table if not exists public.candidate_referrals (
  id uuid primary key default gen_random_uuid(),
  referring_profile_id uuid references public.community_profiles(id) on delete set null,
  prospect_type text check (prospect_type in ('couple', 'clergy_religious')) not null default 'couple',
  husband_name text,
  wife_name text,
  clergy_name text,
  contact_number text,
  email text,
  target_weekend_id uuid references public.weekends(id) on delete set null,
  notes text,
  status text check (status in ('submitted_to_pillar_1', 'contacted', 'registered')) not null default 'submitted_to_pillar_1',
  created_at timestamptz not null default now()
);

alter table public.presenter_weekend_availability enable row level security;
alter table public.candidate_referrals enable row level security;

create policy "Authenticated members can view own or leadership availabilities"
  on public.presenter_weekend_availability for select
  to authenticated
  using (true);

create policy "Authenticated presenters can submit availability"
  on public.presenter_weekend_availability for insert
  to authenticated
  with check (true);

create policy "Authenticated members can view own or leadership referrals"
  on public.candidate_referrals for select
  to authenticated
  using (true);

create policy "Authenticated members can submit candidate referrals"
  on public.candidate_referrals for insert
  to authenticated
  with check (true);
