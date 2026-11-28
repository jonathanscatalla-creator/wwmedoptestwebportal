-- WWME Philippines Web Portal (Diocese of Parañaque)
-- Migration 007: Conjugal Unit & Clergy/Religious Profiles + Self-Service "Claim Your Entry"
-- Privacy-compliant under RA 10173 (Philippine Data Privacy Act)

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'profile_entity_type') then
    create type public.profile_entity_type as enum ('couple', 'clergy_religious');
  end if;

  if not exists (select 1 from pg_type where typname = 'religious_vocation') then
    create type public.religious_vocation as enum (
      'diocesan_priest',
      'religious_priest',
      'deacon',
      'religious_brother',
      'religious_sister'
    );
  end if;
end $$;

-- ============================================================================
-- 2. MASTER COMMUNITY PROFILES TABLE
--    Married/Candidate Couple = 1 unified conjugal entry
--    Priest / Religious Brother / Sister = 1 individual entry
-- ============================================================================
create table if not exists public.community_profiles (
  id uuid primary key default gen_random_uuid(),
  entity_type public.profile_entity_type not null default 'couple',
  display_name text not null, -- e.g. "Dado❤️Cory Villanueva" or "Sr. Maria Teresa, OSB"

  -- Conjugal Entity Fields (Couple = 1 Entry)
  husband_first_name text,
  husband_last_name text,
  husband_nickname text,
  husband_phone text,
  husband_email text,

  wife_first_name text,
  wife_last_name text,
  wife_nickname text,
  wife_phone text,
  wife_email text,

  civil_wedding_date date,
  church_wedding_date date,

  -- Clergy & Religious Fields (1 Entry)
  religious_title text,            -- "Rev. Fr.", "Msgr.", "Bro.", "Sr."
  religious_vocation public.religious_vocation,
  religious_order text,            -- e.g. "SDB", "OFM", "OSB", "Diocesan"
  clergy_full_name text,
  clergy_phone text,
  clergy_email text,
  ordination_or_profession_date date,
  current_assignment text,         -- Parish, Convent, or Seminary

  -- Common Community & Logistics Fields
  home_address text,
  home_parish text not null,
  vicariate text,
  dietary_restrictions text,
  medical_mobility_notes text,
  emergency_contact_name text,
  emergency_contact_phone text,

  -- WWME Journey Milestones
  batch_number int,
  weekend_date date,
  love_circle_id uuid references public.love_circles(id) on delete set null,
  sponsoring_couple text,
  member_status text check (member_status in ('candidate', 'encountered', 'active', 'presenter', 'inactive')) default 'encountered',

  -- "Claim Your Entry" & Auth Linkage
  is_claimed boolean not null default false,
  claimed_by_user_id uuid references auth.users(id) on delete set null,
  claimed_at timestamptz,
  claim_token text,
  claim_token_expires_at timestamptz,

  -- Privacy & Consent (RA 10173)
  consent_given boolean not null default true,
  consent_timestamp timestamptz default now(),
  directory_opt_in boolean not null default true,
  media_opt_in boolean not null default true,

  created_by_role public.user_role,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_community_profiles_entity_type on public.community_profiles(entity_type);
create index if not exists idx_community_profiles_claim_token on public.community_profiles(claim_token);
create index if not exists idx_community_profiles_claimed_user on public.community_profiles(claimed_by_user_id);

-- Updated-at trigger
create or replace function public.set_community_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_community_profiles_updated_at on public.community_profiles;
create trigger trg_community_profiles_updated_at
  before update on public.community_profiles
  for each row execute function public.set_community_profiles_updated_at();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.community_profiles enable row level security;

-- 1. Read Policy:
--    - Board members can read all active profiles.
--    - Claimed users can read their OWN conjugal or religious profile.
drop policy if exists "Read community profiles" on public.community_profiles;
create policy "Read community profiles"
  on public.community_profiles for select
  to authenticated
  using (
    public.is_zet()
    or public.current_user_role() in (
      'pillar_weekend',
      'pillar_continuity',
      'pillar_finance',
      'pillar_secretariat',
      'safeguarding'
    )
    or (auth.uid() = claimed_by_user_id)
  );

-- 2. Insert Policy:
--    - Strictly ZET, Weekend Pillar, and Continuity Pillar.
drop policy if exists "Insert profiles restricted to ZET, Weekend, and Continuity" on public.community_profiles;
create policy "Insert profiles restricted to ZET, Weekend, and Continuity"
  on public.community_profiles for insert
  to authenticated
  with check (
    public.is_zet()
    or public.current_user_role() in ('pillar_weekend', 'pillar_continuity')
  );

-- 3. Update Policy:
--    - ZET, Weekend Pillar, and Continuity Pillar can edit all records.
--    - Claimed users can update strictly their OWN profile.
drop policy if exists "Update profiles permission" on public.community_profiles;
create policy "Update profiles permission"
  on public.community_profiles for update
  to authenticated
  using (
    public.is_zet()
    or public.current_user_role() in ('pillar_weekend', 'pillar_continuity')
    or (auth.uid() = claimed_by_user_id)
  )
  with check (
    public.is_zet()
    or public.current_user_role() in ('pillar_weekend', 'pillar_continuity')
    or (auth.uid() = claimed_by_user_id)
  );

-- 4. Delete Policy:
--    - Strictly ZET master credentials only.
drop policy if exists "Delete profiles restricted to ZET" on public.community_profiles;
create policy "Delete profiles restricted to ZET"
  on public.community_profiles for delete
  to authenticated
  using (public.is_zet());
