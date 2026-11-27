-- Communio DOP - WWME Diocese of Parañaque Ecclesial Management Suite
-- Migration 001: Initial Relational Schema
-- Compatible with PostgreSQL 15+ / Supabase

-- Enable pgcrypto for gen_random_uuid() and encryption helpers
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. CORE PROFILES & RBAC
-- ============================================================================
create type public.user_role as enum (
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'pillar_continuity',
  'pillar_finance',
  'pillar_secretariat',
  'safeguarding'
);

create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  husband_name text,
  wife_name text,
  couple_nickname text not null, -- e.g. "Jonathan & Eden"
  priest_title text,             -- e.g. "Msgr. Rolly"
  role public.user_role not null,
  phone text,
  email text,
  home_parish text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_role on public.profiles(role);

-- ============================================================================
-- 2. MODULE 1: WEEKEND OPERATIONS & RUN-SHEET ENGINE
-- ============================================================================
create table public.weekends (
  id uuid primary key default gen_random_uuid(),
  batch_number int not null unique,
  theme text,
  venue_name text not null,
  venue_address text,
  start_date date not null,
  end_date date not null,
  status text not null check (status in ('planning', 'active', 'completed')) default 'planning',
  drive_folder_id text,
  drive_folder_path text,
  created_at timestamptz not null default now()
);

create index idx_weekends_status on public.weekends(status);

create table public.weekend_teams (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid not null references public.weekends(id) on delete cascade,
  role_type text not null check (role_type in (
    'set_1', 'set_2', 'set_3_mentor', 'presenting_priest',
    'coordinators', 'bell_ringer', 'sacristan'
  )),
  couple_or_priest_name text not null,
  contact_phone text,
  assigned_at timestamptz not null default now()
);

create index idx_weekend_teams_weekend on public.weekend_teams(weekend_id);

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid not null references public.weekends(id) on delete cascade,
  husband_name text not null,
  husband_nickname text not null,
  wife_name text not null,
  wife_nickname text not null,
  contact_number text,
  home_parish text,
  wedding_anniversary date,
  dietary_restrictions text,
  medical_mobility_notes text,
  room_number text,
  reg_fee_status text not null check (reg_fee_status in ('pending', 'partial', 'paid')) default 'pending',
  amount_paid numeric(10,2) not null default 0.00,
  palanca_received boolean not null default false,
  pipeline_stage text not null check (pipeline_stage in (
    'inquired', 'invited_sponsor', 'confirmed', 'deposit_paid', 'room_assigned', 'ready'
  )) default 'inquired',
  sponsor_couple text,
  love_letter_count int not null default 0,
  checked_in boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_candidates_weekend on public.candidates(weekend_id);
create index idx_candidates_fee_status on public.candidates(reg_fee_status);

-- AO2019 Official 12-Talk Schedule Run-Sheet
create table public.weekend_schedule_items (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid not null references public.weekends(id) on delete cascade,
  sort_order int not null default 0,
  day_number int not null check (day_number in (1, 2, 3)), -- 1 = Friday, 2 = Saturday, 3 = Sunday
  scheduled_time time not null,
  activity_title text not null,
  talk_code text, -- e.g., 'T1', 'T2', ... 'T12'
  presenter_role text check (presenter_role in ('set_1', 'set_2', 'set_3', 'priest', 'all', 'coordinators')),
  status text not null check (status in ('upcoming', 'in_progress', 'dialogue_active', 'done')) default 'upcoming',
  dialogue_minutes int not null default 0,
  updated_at timestamptz not null default now()
);

create index idx_schedule_weekend_day on public.weekend_schedule_items(weekend_id, day_number, sort_order);

-- 24-Hour Prayer Vigil & Palanca Matrix
create table public.prayer_vigil_slots (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid not null references public.weekends(id) on delete cascade,
  day_label text not null, -- 'Friday Night', 'Saturday', 'Sunday'
  time_slot text not null, -- e.g., '22:00 - 23:00'
  volunteer_couple text,
  parish_or_circle text,
  confirmed boolean not null default false,
  reminder_dispatched boolean not null default false
);

-- ============================================================================
-- 3. MODULE 2: POST-WEEKEND COMMUNITY DIRECTORY & FORMATION (CONTINUITY)
-- ============================================================================
create table public.love_circles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  leader_couple text not null,
  parish_cluster text not null,
  meeting_cadence text not null, -- e.g., 'Every 2nd Saturday, 4:00 PM'
  current_lcdj_topic text,
  member_count int not null default 0,
  created_at timestamptz not null default now()
);

create table public.encountered_couples (
  id uuid primary key default gen_random_uuid(),
  husband_name text not null,
  wife_name text not null,
  couple_nickname text not null,
  weekend_batch int not null,
  weekend_year int not null,
  home_parish text not null,
  love_circle_id uuid references public.love_circles(id) on delete set null,
  wedding_date date not null,
  contact_phone text,
  email text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index idx_encountered_batch on public.encountered_couples(weekend_batch);
create index idx_encountered_parish on public.encountered_couples(home_parish);

create table public.formation_pipeline (
  id uuid primary key default gen_random_uuid(),
  couple_name text not null,
  stage text not null check (stage in (
    'deeper_weekend_attended',
    'talk_writing_workshopping',
    'rookie_1st_setting',
    'experienced_presenter'
  )) default 'deeper_weekend_attended',
  mentor_couple text,
  ao2019_manuscript_approved boolean not null default false,
  talk_outline_verified boolean not null default false,
  priest_theology_review boolean not null default false,
  target_batch int,
  notes text,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 4. MODULE 3: FINANCIAL STEWARDSHIP & CAMPAIGNS (FINANCE)
-- ============================================================================
create table public.weekend_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid not null references public.weekends(id) on delete cascade,
  entry_type text not null check (entry_type in ('income', 'expense')),
  category text not null, -- 'candidate_fees', 'love_offering', 'hotel_venue', 'supplies', 'liturgy', 'misc'
  description text not null,
  amount numeric(10,2) not null,
  recorded_at timestamptz not null default now()
);

create table public.ticket_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  price_per_ticket numeric(10,2) not null default 1000.00,
  rebate_percentage numeric(4,2) not null default 0.15,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.ticket_assignments (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.ticket_campaigns(id) on delete cascade,
  assigned_to_name text not null,
  assigned_group text, -- Board Member, Love Circle, Individual Couple
  booklet_number text not null,
  start_ticket_no text not null,
  end_ticket_no text not null,
  tickets_count int not null,
  amount_paid numeric(10,2) not null default 0.00,
  payment_method text check (payment_method in ('gcash', 'bank_transfer', 'cash', 'direct_hotel')),
  payment_reference text,
  proof_file_url text,
  settled boolean not null default false,
  updated_at timestamptz not null default now()
);

create index idx_ticket_assignments_campaign on public.ticket_assignments(campaign_id);

-- ============================================================================
-- 5. MODULE 4: SECRETARIAT HUB & POTLUCK
-- ============================================================================
create table public.board_meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  meeting_date timestamptz not null,
  venue text not null, -- e.g., "Dado & Cory's Place"
  agenda text,
  minutes_url text,
  drive_sync_status text default 'synced',
  created_at timestamptz not null default now()
);

create table public.board_action_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.board_meetings(id) on delete cascade,
  description text not null,
  owner_pillar text not null,
  due_date date,
  completed boolean not null default false
);

create table public.potluck_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.board_meetings(id) on delete cascade,
  couple_name text not null,
  item_description text not null, -- e.g. "Pork BBQ & Rice"
  item_type text not null check (item_type in ('main', 'vegetable', 'dessert', 'drinks', 'cutlery'))
);

-- ============================================================================
-- 6. MODULE 6: SAFEGUARDING & COMPLIANCE VAULT
-- ============================================================================
create table public.safeguarding_audits (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid references public.weekends(id) on delete set null,
  venue_name text not null,
  checklist_item text not null,
  standard_ref text not null, -- 'Vatican Dicastery' | 'Asian Secretariat'
  is_compliant boolean not null default false,
  verified_by text,
  verified_at timestamptz
);

create table public.safeguarding_incidents (
  id uuid primary key default gen_random_uuid(),
  case_reference text not null unique,
  reported_date date not null default current_date,
  severity text not null check (severity in ('advisory', 'moderate', 'urgent')),
  encrypted_payload text not null, -- Client-side AES-GCM ciphertext
  encryption_iv text not null,
  status text not null check (status in ('open_triage', 'under_review', 'resolved_archived')) default 'open_triage',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
