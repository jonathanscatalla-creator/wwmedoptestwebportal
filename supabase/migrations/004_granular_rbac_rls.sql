-- WWME Philippines Web Portal
-- Migration 004: Granular Pillar-Scoped RBAC & Row Level Security (RLS) Policies
-- Model: "Pillar-Scoped Edit, Community Board Read-Only" + Super-Admin ZET + Strict Safeguarding Vault

-- ============================================================================
-- 1. SECURITY DEFINER HELPER FUNCTIONS
-- ============================================================================
create or replace function public.current_user_role()
returns public.user_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active = true limit 1;
$$;

create or replace function public.is_zet()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and is_active = true
      and role in ('zet_couple', 'zet_priest')
  );
$$;

-- ============================================================================
-- 2. WEEKEND OPERATIONS (Read: All Board | Edit: ZET + Weekend Pillar)
-- ============================================================================
drop policy if exists "ZET and Weekend manage weekends" on public.weekends;
create policy "Allow ZET and Weekend Pillar to modify weekends"
  on public.weekends for all
  to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_weekend')
  with check (public.is_zet() or public.current_user_role() = 'pillar_weekend');

drop policy if exists "ZET, Weekend, Finance manage candidates" on public.candidates;
create policy "Allow ZET and Weekend Pillar to modify candidates"
  on public.candidates for all
  to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_weekend')
  with check (public.is_zet() or public.current_user_role() = 'pillar_weekend');

drop policy if exists "ZET and Weekend manage schedule" on public.weekend_schedule_items;
create policy "Allow ZET and Weekend Pillar to modify schedule"
  on public.weekend_schedule_items for all
  to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_weekend')
  with check (public.is_zet() or public.current_user_role() = 'pillar_weekend');

drop policy if exists "ZET and Weekend manage weekend_teams" on public.weekend_teams;
create policy "Allow ZET and Weekend Pillar to modify weekend_teams"
  on public.weekend_teams for all
  to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_weekend')
  with check (public.is_zet() or public.current_user_role() = 'pillar_weekend');

-- ============================================================================
-- 3. FINANCE & STEWARDSHIP (Read: All Board | Edit: ZET + Finance Pillar)
-- ============================================================================
drop policy if exists "ZET and Finance manage ledger" on public.weekend_ledger_entries;
create policy "Allow ZET and Finance Pillar to modify ledger"
  on public.weekend_ledger_entries for all
  to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_finance')
  with check (public.is_zet() or public.current_user_role() = 'pillar_finance');

drop policy if exists "ZET and Finance manage ticket_assignments" on public.ticket_assignments;
create policy "Allow ZET and Finance Pillar to modify ticket assignments"
  on public.ticket_assignments for all
  to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_finance')
  with check (public.is_zet() or public.current_user_role() = 'pillar_finance');

-- ============================================================================
-- 4. COMMUNITY DIRECTORY & FORMATION (Read: All Board | Edit: ZET + Continuity)
-- ============================================================================
drop policy if exists "ZET and Continuity manage encountered_couples" on public.encountered_couples;
create policy "Allow ZET and Continuity Pillar to modify encountered_couples"
  on public.encountered_couples for all
  to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_continuity')
  with check (public.is_zet() or public.current_user_role() = 'pillar_continuity');

drop policy if exists "ZET and Continuity manage love_circles" on public.love_circles;
create policy "Allow ZET and Continuity Pillar to modify love_circles"
  on public.love_circles for all
  to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_continuity')
  with check (public.is_zet() or public.current_user_role() = 'pillar_continuity');

drop policy if exists "ZET and Continuity manage formation_pipeline" on public.formation_pipeline;
create policy "Allow ZET and Continuity Pillar to modify formation_pipeline"
  on public.formation_pipeline for all
  to authenticated
  using (public.is_zet() or public.current_user_role() = 'pillar_continuity')
  with check (public.is_zet() or public.current_user_role() = 'pillar_continuity');

-- ============================================================================
-- 5. MASTER EVENTS SCHEDULER (Read: All Board | Scoped Edit by Domain)
-- ============================================================================
drop policy if exists "ZET and Pillar Leads manage community events" on public.community_events;
create policy "Allow ZET and authorized pillars to modify events"
  on public.community_events for all
  to authenticated
  using (
    public.is_zet()
    or (public.current_user_role() = 'pillar_secretariat')
    or (public.current_user_role() = 'pillar_weekend' and event_type in ('original_weekend', 'deeper_weekend'))
    or (public.current_user_role() = 'pillar_continuity' and event_type in ('enrichment_session', 'team_meeting', 'family_day'))
  )
  with check (
    public.is_zet()
    or (public.current_user_role() = 'pillar_secretariat')
    or (public.current_user_role() = 'pillar_weekend' and event_type in ('original_weekend', 'deeper_weekend'))
    or (public.current_user_role() = 'pillar_continuity' and event_type in ('enrichment_session', 'team_meeting', 'family_day'))
  );

-- ============================================================================
-- 6. SAFEGUARDING VAULT (STRICT PRIVACY: Safeguarding Officer & ZET Priest ONLY)
-- ============================================================================
drop policy if exists "Confidential Vault: STRICTLY ZET Priest & Safeguarding Officer ONLY" on public.safeguarding_incidents;
create policy "Strict confidential access to safeguarding incidents"
  on public.safeguarding_incidents for all
  to authenticated
  using (public.current_user_role() in ('safeguarding', 'zet_priest'))
  with check (public.current_user_role() in ('safeguarding', 'zet_priest'));
