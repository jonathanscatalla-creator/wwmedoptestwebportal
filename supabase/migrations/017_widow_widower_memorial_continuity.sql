-- ==============================================================================
-- 017_widow_widower_memorial_continuity.sql
-- Widow & Widower Life Cycle, Memorial Honors ("Nena of †Pol"),
-- Canonical Directory View, and Automated Bereavement Pastoral Care Trigger
-- ==============================================================================

-- 1. MARITAL STATUS & MEMORIAL ENUMS
do $$ begin
  create type conjugal_marital_status as enum (
    'active_married',
    'widowed',
    'separated'
  );
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type deceased_spouse_type as enum (
    'none',
    'husband',
    'wife'
  );
exception
  when duplicate_object then null;
end $$;

-- 2. EXTEND COMMUNITY PROFILES TABLE (SINGLE UNIFIED CONJUGAL RECORD)
alter table public.community_profiles
  add column if not exists marital_status conjugal_marital_status not null default 'active_married',
  add column if not exists deceased_partner deceased_spouse_type not null default 'none',
  add column if not exists date_of_passing date,
  add column if not exists memorial_notes text,
  add column if not exists surviving_spouse_phone text,
  add column if not exists surviving_spouse_email text;

-- 3. CANONICAL DIRECTORY VIEW WITH "[Surviving] of †[Deceased]" FORMATTING
create or replace view public.vw_community_directory as
select
  id,
  entry_type,
  marital_status,
  deceased_partner,
  date_of_passing,

  -- Strict Canonical Display Name Logic
  case
    -- Surviving Wife: "Nena of †Pol Santos"
    when marital_status = 'widowed' and deceased_partner = 'husband' then
      trim(
        coalesce(wife_nickname, wife_first_name, 'Wife') || ' of †' ||
        coalesce(husband_nickname, husband_first_name, 'Husband') ||
        ' ' || coalesce(husband_last_name, wife_last_name, '')
      )

    -- Surviving Husband: "Pol of †Nena Santos"
    when marital_status = 'widowed' and deceased_partner = 'wife' then
      trim(
        coalesce(husband_nickname, husband_first_name, 'Husband') || ' of †' ||
        coalesce(wife_nickname, wife_first_name, 'Wife') ||
        ' ' || coalesce(husband_last_name, wife_last_name, '')
      )

    -- Standard Active Couple or Clergy/Religious
    else display_name
  end as formatted_display_name,

  -- Large Nametag Print Format
  case
    when marital_status = 'widowed' and deceased_partner = 'husband' then
      coalesce(wife_nickname, wife_first_name, 'Wife') || ' (of †' || coalesce(husband_nickname, husband_first_name, 'Husband') || ')'
    when marital_status = 'widowed' and deceased_partner = 'wife' then
      coalesce(husband_nickname, husband_first_name, 'Husband') || ' (of †' || coalesce(wife_nickname, wife_first_name, 'Wife') || ')'
    else display_name
  end as nametag_display_name,

  batch_number,
  weekend_date,
  home_parish,
  vicariate,
  love_circle_id,
  is_presenting_team,
  created_at
from public.community_profiles;

-- 4. BEREAVEMENT NOTIFICATION TABLE & AUTOMATED TRIGGER (PILLAR 3 & ZET PRIEST)
create table if not exists public.pastoral_care_alerts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.community_profiles(id) on delete cascade not null,
  alert_type text not null default 'bereavement',
  message text not null,
  is_resolved boolean default false,
  created_at timestamptz default now()
);

alter table public.pastoral_care_alerts enable row level security;

drop policy if exists "Read pastoral care alerts" on public.pastoral_care_alerts;
create policy "Read pastoral care alerts"
  on public.pastoral_care_alerts for select to authenticated
  using (public.is_zet() or public.current_pillar() in ('pillar_community', 'pillar_structure'));

drop policy if exists "Manage pastoral care alerts" on public.pastoral_care_alerts;
create policy "Manage pastoral care alerts"
  on public.pastoral_care_alerts for all to authenticated
  using (public.is_zet() or public.current_pillar() in ('pillar_community', 'pillar_structure'))
  with check (public.is_zet() or public.current_pillar() in ('pillar_community', 'pillar_structure'));

create or replace function public.trg_fn_spousal_bereavement()
returns trigger as $$
declare
  deceased_name text;
  surviving_name text;
begin
  if (old.marital_status <> 'widowed' and new.marital_status = 'widowed') then
    if new.deceased_partner = 'husband' then
      deceased_name := coalesce(new.husband_nickname, new.husband_first_name, 'Husband');
      surviving_name := coalesce(new.wife_nickname, new.wife_first_name, 'Wife');
    else
      deceased_name := coalesce(new.wife_nickname, new.wife_first_name, 'Wife');
      surviving_name := coalesce(new.husband_nickname, new.husband_first_name, 'Husband');
    end if;

    insert into public.pastoral_care_alerts (profile_id, alert_type, message)
    values (
      new.id,
      'bereavement',
      'Spousal passing reported for ' || surviving_name || ' of †' || deceased_name ||
      '. Please arrange Mass intentions and Love Circle pastoral care.'
    );

    -- Auto-transition active presenting team to Presenter Emeritus / In Memoriam
    update public.presenting_teams_manifest
    set
      status = 'on_leave',
      notes = coalesce(notes, '') || ' [Transferred to Presenter Emeritus / In Memoriam following the passing of ' || deceased_name || ']'
    where profile_id = new.id;
  end if;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_spousal_bereavement_alert on public.community_profiles;
create trigger trg_spousal_bereavement_alert
  after update on public.community_profiles
  for each row execute function public.trg_fn_spousal_bereavement();
