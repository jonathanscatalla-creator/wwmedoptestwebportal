-- WWME Philippines Web Portal
-- Migration 005: Pre-Weekend Orchestration Engine & Automated Task Reminder System

create type public.pre_weekend_track as enum (
  'candidate_intake',
  'financial_management',
  'team_formation',
  'prayer_vigil_palanca',
  'venue_safeguarding',
  'collateral_supplies',
  'countdown_dispatch'
);

create type public.task_urgency as enum ('normal', 'warning', 'critical', 'overdue');

-- Master Pre-Weekend Checklist Instances
create table public.pre_weekend_tasks (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid not null references public.weekends(id) on delete cascade,
  track public.pre_weekend_track not null,
  title text not null,
  description text,
  target_t_minus_days int not null, -- e.g. 30, 21, 14, 10, 7, 5, 3, 2, 1, 0
  assigned_pillar public.user_role, -- nullable when owned by non-pillar service role
  non_pillar_role text,             -- e.g. 'Sponsoring Couple', 'Coordinating Couple (CC)', 'Sacristan Couple'
  assigned_couple_name text not null,
  assigned_couple_phone text,
  status text not null check (status in ('pending', 'in_progress', 'completed', 'blocked')) default 'pending',
  urgency public.task_urgency not null default 'normal',
  completed_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create index idx_pre_weekend_tasks_weekend on public.pre_weekend_tasks(weekend_id, target_t_minus_days desc);

-- Love Letters / Palanca Manifest per Candidate Couple
create table public.candidate_palanca_manifest (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade unique,
  weekend_id uuid not null references public.weekends(id) on delete cascade,
  sponsor_letter_received boolean not null default false,
  family_letters_count int not null default 0,
  prayer_couple_letter_received boolean not null default false,
  letters_bundled_and_verified boolean not null default false,
  verified_by text,
  updated_at timestamptz not null default now()
);

-- 1-to-1 Prayer Couple Pairing Table
create table public.candidate_prayer_couples (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade unique,
  weekend_id uuid not null references public.weekends(id) on delete cascade,
  prayer_couple_name text not null,
  prayer_couple_contact text,
  guidelines_sent boolean not null default false,
  letter_submitted boolean not null default false,
  created_at timestamptz not null default now()
);

-- Venue Safeguarding Audit Summary per Weekend
create table public.venue_safeguarding_audits (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid not null references public.weekends(id) on delete cascade unique,
  audited_by_profile_id uuid references public.profiles(id),
  private_room_locks_verified boolean not null default false,
  emergency_exits_accessible boolean not null default false,
  lighting_adequate boolean not null default false,
  first_aid_available boolean not null default false,
  accessibility_supported boolean not null default false,
  audit_completed boolean not null default false,
  audit_notes text,
  audited_at timestamptz
);

-- Auto-provisioning trigger: seed standard T-minus pre-weekend tasks when a new Weekend is created
create or replace function public.provision_default_pre_weekend_tasks()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.pre_weekend_tasks (weekend_id, track, title, target_t_minus_days, assigned_pillar, non_pillar_role, assigned_couple_name)
  values
    (new.id, 'candidate_intake', 'Confirm minimum candidate quorum (12+ couples) & assign Sponsoring Couples', 30, 'pillar_weekend', null, 'Weekend Pillar'),
    (new.id, 'team_formation', 'Complete AO2019 talk manuscript workshopping & outline verification', 21, 'pillar_weekend', 'Presenting Team', 'Presenting Team'),
    (new.id, 'financial_management', 'Remit retreat venue deposit & confirm preliminary meal headcount', 14, 'pillar_finance', null, 'Finance Pillar'),
    (new.id, 'prayer_vigil_palanca', 'Publish 24-Hour Community Prayer Vigil timetable & pair Prayer Couples', 10, 'pillar_secretariat', 'Community Volunteers', 'Secretariat Pillar'),
    (new.id, 'prayer_vigil_palanca', 'Collect secret family, sponsor & prayer couple love letters', 7, null, 'Sponsoring Couples', 'Sponsoring Couples'),
    (new.id, 'venue_safeguarding', 'Complete retreat venue Safe-Environment physical & policy audit', 5, 'safeguarding', null, 'Safeguarding Officer'),
    (new.id, 'collateral_supplies', 'Print large-nickname WWME nametags, room rosters & AO2019 talk handouts', 3, 'pillar_secretariat', null, 'Secretariat Pillar'),
    (new.id, 'prayer_vigil_palanca', 'Verify 100% Palanca bundles (zero candidates missing family letters)', 2, null, 'Sponsoring Couples & CC', 'Coordinating Couple'),
    (new.id, 'countdown_dispatch', 'Complete pre-weekend packing, call time & Maps confirmation calls', 1, null, 'Sponsoring Couples', 'Sponsoring Couples'),
    (new.id, 'countdown_dispatch', 'Friday Advance Party setup: sound check, room keys, altar & welcome desk', 0, null, 'Coordinating & Logistics Team', 'Coordinating Couple');
  return new;
end;
$$;

drop trigger if exists trg_provision_pre_weekend_tasks on public.weekends;
create trigger trg_provision_pre_weekend_tasks
  after insert on public.weekends
  for each row execute function public.provision_default_pre_weekend_tasks();

-- RLS Enforcement
alter table public.pre_weekend_tasks enable row level security;
alter table public.candidate_palanca_manifest enable row level security;
alter table public.candidate_prayer_couples enable row level security;
alter table public.venue_safeguarding_audits enable row level security;

create policy "Allow board members to view pre-weekend tasks"
  on public.pre_weekend_tasks for select to authenticated using (true);

create policy "Allow ZET and Weekend Pillar to manage pre-weekend tasks"
  on public.pre_weekend_tasks for all to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_weekend')
  with check (public.is_zet() or public.current_user_role() = 'pillar_weekend');

create policy "Allow board members to view palanca manifests"
  on public.candidate_palanca_manifest for select to authenticated using (true);

create policy "Allow ZET and Weekend Pillar to manage palanca manifests"
  on public.candidate_palanca_manifest for all to authenticated
  using (public.is_zet() or public.current_user_role() in ('pillar_weekend', 'pillar_secretariat'))
  with check (public.is_zet() or public.current_user_role() in ('pillar_weekend', 'pillar_secretariat'));

create policy "Allow board members to view prayer couples"
  on public.candidate_prayer_couples for select to authenticated using (true);

create policy "Allow ZET, Weekend and Secretariat to manage prayer couples"
  on public.candidate_prayer_couples for all to authenticated
  using (public.is_zet() or public.current_user_role() in ('pillar_weekend', 'pillar_secretariat'))
  with check (public.is_zet() or public.current_user_role() in ('pillar_weekend', 'pillar_secretariat'));

create policy "Allow Safeguarding and ZET to manage venue audits"
  on public.venue_safeguarding_audits for all to authenticated
  using (public.is_zet() or public.current_user_role() = 'safeguarding')
  with check (public.is_zet() or public.current_user_role() = 'safeguarding');
