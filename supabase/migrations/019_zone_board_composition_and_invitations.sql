-- ==============================================================================
-- Migration 019: Zone Board Composition, Advisory Qualification Engine &
--                Board Invitation System (WWME Philippines Web Portal — DOP)
-- ==============================================================================

-- ==============================================================================
-- 1. BOARD ROLES & INVITATION STATUS ENUMS
-- ==============================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'zone_board_role') then
    create type zone_board_role as enum (
      'pillar_weekend',
      'pillar_teams',
      'pillar_community',
      'pillar_structure_secretariat',
      'pillar_structure_finance',
      'safeguarding_officer',
      'satellite_coordinator'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'board_invitation_status') then
    create type board_invitation_status as enum (
      'pending',
      'accepted',
      'declined',
      'rescinded'
    );
  end if;
end $$;

-- ==============================================================================
-- 2. EXTEND COMMUNITY PROFILES FOR ACTIVE BOARD ASSIGNMENT
-- ==============================================================================
alter table public.community_profiles
  add column if not exists active_board_role zone_board_role,
  add column if not exists board_assigned_at timestamptz;

-- ==============================================================================
-- 3. BOARD INVITATIONS TABLE
-- ==============================================================================
create table if not exists public.board_invitations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.community_profiles(id) on delete cascade not null,
  invited_by uuid references public.profiles(id) not null, -- ZET user ID

  role zone_board_role not null,
  invitation_token uuid default gen_random_uuid() unique not null,
  custom_message text not null,

  status board_invitation_status not null default 'pending',
  response_notes text,
  responded_at timestamptz,

  -- Advisory audit snapshot captured at time of nomination
  qualification_snapshot jsonb default '{}'::jsonb,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index for instant check upon user login
create index if not exists idx_board_invitations_profile_status
  on public.board_invitations(profile_id, status);

-- ==============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
alter table public.board_invitations enable row level security;

-- ZET can view, create, and update invitations
drop policy if exists "Allow ZET to manage board invitations" on public.board_invitations;
create policy "Allow ZET to manage board invitations"
  on public.board_invitations for all to authenticated
  using (public.is_zet())
  with check (public.is_zet());

-- Couples can view their own pending invitations
drop policy if exists "Allow couples to view and respond to their invitation" on public.board_invitations;
create policy "Allow couples to view and respond to their invitation"
  on public.board_invitations for select to authenticated
  using (
    profile_id in (
      select id from public.community_profiles
      where user_id = auth.uid() or secondary_user_id = auth.uid()
    )
  );

-- Couples can accept or decline their own invitation
drop policy if exists "Allow couples to update their own invitation" on public.board_invitations;
create policy "Allow couples to update their own invitation"
  on public.board_invitations for update to authenticated
  using (
    profile_id in (
      select id from public.community_profiles
      where user_id = auth.uid() or secondary_user_id = auth.uid()
    )
  )
  with check (
    status in ('accepted', 'declined')
  );

-- ==============================================================================
-- 5. AUTOMATIC ROLE ACTIVATION TRIGGER UPON ACCEPTANCE
-- ==============================================================================
create or replace function public.trg_fn_activate_board_member()
returns trigger as $$
begin
  if (new.status = 'accepted' and old.status = 'pending') then
    -- Update community profile with the active board role
    update public.community_profiles
      set active_board_role = new.role,
          board_assigned_at = now()
      where id = new.profile_id;

    -- Record tenure in ecclesial mandates table if exists
    insert into public.ecclesial_mandates (
      profile_id,
      level,
      position,
      term_label,
      start_date
    ) values (
      new.profile_id,
      'PILLAR',
      case new.role
        when 'pillar_weekend' then 'pillar_weekend'
        when 'pillar_teams' then 'pillar_teams'
        when 'pillar_community' then 'pillar_community'
        else 'pillar_structure'
      end,
      to_char(now(), 'YYYY') || '–' || to_char(now() + interval '3 years', 'YYYY') || ' Board',
      current_date
    )
    on conflict do nothing;
  end if;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_activate_board_member on public.board_invitations;
create trigger trg_activate_board_member
  after update on public.board_invitations
  for each row execute function public.trg_fn_activate_board_member();
