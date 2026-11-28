-- WWME Philippines Web Portal (Diocese of Parañaque)
-- Migration 008: Clean-Slate Mock Data Purge, Master ZET Super-Admin Seeding & Onboarding Tracking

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

-- Ensure auth-linked profiles table has first-time setup tracking
alter table public.profiles
  add column if not exists is_profile_completed boolean not null default false;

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
-- 2. SEED MASTER ZET CREDENTIALS (jonathanedenwwmedop@gmail.com)
-- ==============================================================================
create extension if not exists pgcrypto;

do $$
declare
  new_user_id uuid := gen_random_uuid();
  encrypted_pw text := crypt('eDenlaya1!', gen_salt('bf'));
begin
  -- Check if user already exists in auth.users, otherwise insert
  if not exists (select 1 from auth.users where email = 'jonathanedenwwmedop@gmail.com') then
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
      'jonathanedenwwmedop@gmail.com',
      encrypted_pw,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"couple_nickname":"Jonathan❤️Eden","role":"zet_couple"}'::jsonb,
      now(),
      now(),
      'authenticated',
      'authenticated'
    );

    -- Insert corresponding identity in auth.identities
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
      json_build_object('sub', new_user_id::text, 'email', 'jonathanedenwwmedop@gmail.com'),
      'email',
      new_user_id::text,
      now(),
      now(),
      now()
    );

    -- Insert profile record with master zet_couple role (triggers first-time setup modal)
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
      'jonathanedenwwmedop@gmail.com',
      '',
      'Diocese of Parañaque',
      false
    );

    -- Seed base conjugal entry in community_profiles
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
      'jonathanedenwwmedop@gmail.com',
      'Diocese of Parañaque',
      'presenter',
      'approved',
      true,
      new_user_id,
      now(),
      'zet_couple'
    );
  else
    -- Ensure master credentials and ZET role are properly updated
    update auth.users
    set
      encrypted_password = encrypted_pw,
      email_confirmed_at = coalesce(email_confirmed_at, now()),
      raw_user_meta_data = raw_user_meta_data || '{"role":"zet_couple","couple_nickname":"Jonathan❤️Eden"}'::jsonb
    where email = 'jonathanedenwwmedop@gmail.com';

    update public.profiles
    set role = 'zet_couple'
    where email = 'jonathanedenwwmedop@gmail.com';
  end if;
end $$;
