-- WWME Philippines Web Portal
-- Migration 003: Community & Diocesan Annual Scheduler Module

create type public.event_type as enum (
  'original_weekend',
  'deeper_weekend',
  'board_meeting',
  'team_meeting',
  'enrichment_session',
  'team_convention',
  'priest_convention',
  'world_marriage_day',
  'family_day',
  'other'
);

create table public.community_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_type public.event_type not null default 'board_meeting',
  start_datetime timestamptz not null,
  end_datetime timestamptz not null,
  is_all_day boolean not null default false,
  recurrence_rule text, -- e.g. 'FREQ=MONTHLY;BYDAY=2SA'
  venue_name text not null,
  venue_address text,
  maps_url text,
  virtual_meeting_url text,
  target_audience text not null check (target_audience in (
    'board_only', 'teams_only', 'community_wide', 'open_to_all'
  )) default 'board_only',
  topic_or_module_title text,
  speaker_or_facilitator text,
  description text,
  drive_folder_url text,
  linked_weekend_id uuid references public.weekends(id) on delete set null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_community_events_start on public.community_events(start_datetime);
create index idx_community_events_type on public.community_events(event_type);

create table public.event_rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.community_events(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  couple_or_priest_name text not null,
  status text not null check (status in ('attending', 'declined', 'tentative')) default 'attending',
  headcount int not null default 2,
  notes text,
  updated_at timestamptz not null default now(),
  unique(event_id, profile_id)
);

create table public.event_role_assignments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.community_events(id) on delete cascade,
  role_name text not null,
  assigned_name text not null,
  contact_number text,
  status text not null check (status in ('invited', 'confirmed', 'declined')) default 'confirmed'
);

-- Enable RLS
alter table public.community_events enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.event_role_assignments enable row level security;

create policy "Board reads community events"
  on public.community_events for select
  using (public.get_my_role() is not null);

create policy "ZET and Pillar Leads manage community events"
  on public.community_events for all
  using (public.get_my_role() in ('zet_couple', 'zet_priest', 'pillar_secretariat', 'pillar_weekend', 'pillar_continuity'));

create policy "Board manages own RSVPs"
  on public.event_rsvps for all
  using (public.get_my_role() is not null);

create policy "Board manages event role assignments"
  on public.event_role_assignments for all
  using (public.get_my_role() in ('zet_couple', 'zet_priest', 'pillar_secretariat', 'pillar_weekend', 'pillar_continuity'));
