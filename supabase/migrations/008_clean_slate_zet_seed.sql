-- WWME Philippines Web Portal (Diocese of Parañaque)
-- Migration 008: Clean-Slate Mock Data Purge, Schema Alignment & Parameterized Master ZET Seed
--
-- SECURITY NOTE:
-- Never hardcode plaintext production passwords in Git migrations.
-- Before running the Master ZET seed block in the Supabase SQL Editor, set session parameters:
--
--   set local app.master_zet_email = 'your-master-zet-email@example.com';
--   set local app.master_zet_password = 'your-strong-initial-password';
--
-- If those session parameters are not set, schema alignment & cleanup still succeed cleanly
-- and the auth seeding block logs a notice instead of failing.

-- ==============================================================================
-- 1. PURGE ALL FABRICATED / MOCK TEST DATA (Preserve Schema, Enums & AO2019 Schedule)
-- ==============================================================================
do $$
declare
  tbl text;
  tables_to_purge text[] := array[
    'public.candidate_palanca_manifest',
    'public.candidate_prayer_couples',
    'public.candidates',
    'public.post_weekend_cohorts',
    'public.love_circle_members',
    'public.roster_members',
    'public.community_profiles',
    'public.privacy_consent_logs',
    'public.privacy_audit_logs',
    'public.potluck_items',
    'public.event_rsvps'
  ];
begin
  foreach tbl in array tables_to_purge loop
    if to_regclass(tbl) is not null then
      execute format('truncate table %s cascade', tbl);
    end if;
  end loop;
end $$;

-- ==============================================================================
-- 2. SCHEMA ALIGNMENT (Migrations 001–007 Verification Fixes)
-- ==============================================================================
-- Add class_photo_url to weekends for completed Weekend splash class photo
alter table public.weekends
  add column if not exists class_photo_url text;

-- Ensure weekend_teams supports 'registration_team' role_type
do $$
begin
  alter table public.weekend_teams drop constraint if exists weekend_teams_role_type_check;
  alter table public.weekend_teams
    add constraint weekend_teams_role_type_check
    check (role_type in (
      'set_1', 'set_2', 'set_3_mentor', 'presenting_priest',
      'coordinators', 'bell_ringer', 'sacristan', 'registration_team'
    ));
end $$;

-- Ensure auth-linked profiles table has first-time setup tracking
alter table public.profiles
  add column if not exists is_profile_completed boolean not null default false;

-- Allow authenticated users to update their own profile row (e.g., completing /setup-profile)
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Ensure community_profiles supports pending vetting for new self-registrations
alter table public.community_profiles
  add column if not exists approval_status text
  check (approval_status in ('pending_review', 'approved', 'rejected'))
  not null default 'approved';

-- Allow newly authenticated users to submit their own registration for vetting
drop policy if exists "Allow self-registration insert" on public.community_profiles;
create policy "Allow self-registration insert"
  on public.community_profiles for insert
  to authenticated
  with check (
    auth.uid() = claimed_by_user_id
    and approval_status = 'pending_review'
  );

-- ==============================================================================
-- 3. PARAMETERIZED MASTER ZET CREDENTIALS SEED (NO HARDCODED SECRETS)
-- ==============================================================================
create extension if not exists pgcrypto;

do $$
declare
  zet_email text := nullif(trim(coalesce(current_setting('app.master_zet_email', true), '')), '');
  zet_password text := nullif(coalesce(current_setting('app.master_zet_password', true), ''), '');
  new_user_id uuid := gen_random_uuid();
  encrypted_pw text;
begin
  if zet_email is null or zet_password is null then
    raise notice 'Skipping Master ZET auth seed: set app.master_zet_email and app.master_zet_password session variables before running.';
    return;
  end if;

  encrypted_pw := crypt(zet_password, gen_salt('bf'));

  if not exists (select 1 from auth.users where email = zet_email) then
    insert into auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      role,
      aud
    ) values (
      new_user_id,
      '00000000-0000-0000-0000-000000000000',
      zet_email,
      encrypted_pw,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"couple_nickname":"Jonathan❤️Eden","role":"zet_couple"}'::jsonb,
      now(),
      now(),
      'authenticated',
      'authenticated'
    );

    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      new_user_id,
      json_build_object('sub', new_user_id::text, 'email', zet_email),
      'email',
      new_user_id::text,
      now(),
      now(),
      now()
    );

    insert into public.profiles (
      id,
      husband_name,
      wife_name,
      couple_nickname,
      role,
      email,
      phone,
      home_parish,
      is_profile_completed
    ) values (
      new_user_id,
      'Jonathan',
      'Eden',
      'Jonathan❤️Eden',
      'zet_couple',
      zet_email,
      '',
      'Diocese of Parañaque',
      false
    );

    insert into public.community_profiles (
      entity_type,
      display_name,
      husband_first_name,
      husband_nickname,
      wife_first_name,
      wife_nickname,
      husband_email,
      home_parish,
      member_status,
      approval_status,
      is_claimed,
      claimed_by_user_id,
      claimed_at,
      created_by_role
    ) values (
      'couple',
      'Jonathan❤️Eden',
      'Jonathan',
      'Jonathan',
      'Eden',
      'Eden',
      zet_email,
      'Diocese of Parañaque',
      'presenter',
      'approved',
      true,
      new_user_id,
      now(),
      'zet_couple'
    );
  else
    update auth.users
    set
      encrypted_password = encrypted_pw,
      email_confirmed_at = coalesce(email_confirmed_at, now()),
      raw_user_meta_data = raw_user_meta_data || '{"role":"zet_couple","couple_nickname":"Jonathan❤️Eden"}'::jsonb
    where email = zet_email;

    update public.profiles
    set role = 'zet_couple'
    where email = zet_email;
  end if;
end $$;
