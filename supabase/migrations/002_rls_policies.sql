-- Communio DOP - WWME Diocese of Parañaque
-- Migration 002: Granular Row Level Security (RLS) Policies

-- Helper function to fetch the authenticated board member's role
create or replace function public.get_my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

-- Enable RLS across all tables
alter table public.profiles enable row level security;
alter table public.weekends enable row level security;
alter table public.weekend_teams enable row level security;
alter table public.candidates enable row level security;
alter table public.weekend_schedule_items enable row level security;
alter table public.prayer_vigil_slots enable row level security;
alter table public.love_circles enable row level security;
alter table public.encountered_couples enable row level security;
alter table public.formation_pipeline enable row level security;
alter table public.weekend_ledger_entries enable row level security;
alter table public.ticket_campaigns enable row level security;
alter table public.ticket_assignments enable row level security;
alter table public.board_meetings enable row level security;
alter table public.board_action_items enable row level security;
alter table public.potluck_items enable row level security;
alter table public.safeguarding_audits enable row level security;
alter table public.safeguarding_incidents enable row level security;

-- ----------------------------------------------------------------------------
-- PROFILES: Authenticated DOP Board members can read directory; ZET manages all
-- ----------------------------------------------------------------------------
create policy "Board members read profiles"
  on public.profiles for select
  using (public.get_my_role() is not null);

create policy "ZET manages profiles"
  on public.profiles for all
  using (public.get_my_role() in ('zet_couple', 'zet_priest'));

-- ----------------------------------------------------------------------------
-- MODULE 1: WEEKEND OPERATIONS (Read: All Board; Write: ZET + Weekend Pillar)
-- ----------------------------------------------------------------------------
create policy "Board reads weekends" on public.weekends for select using (public.get_my_role() is not null);
create policy "ZET and Weekend manage weekends" on public.weekends for all
  using (public.get_my_role() in ('zet_couple', 'zet_priest', 'pillar_weekend'));

create policy "Board reads weekend_teams" on public.weekend_teams for select using (public.get_my_role() is not null);
create policy "ZET and Weekend manage weekend_teams" on public.weekend_teams for all
  using (public.get_my_role() in ('zet_couple', 'zet_priest', 'pillar_weekend'));

create policy "Board reads candidates" on public.candidates for select using (public.get_my_role() is not null);
create policy "ZET, Weekend, Finance manage candidates" on public.candidates for all
  using (public.get_my_role() in ('zet_couple', 'pillar_weekend', 'pillar_finance'));

create policy "Board reads schedule" on public.weekend_schedule_items for select using (public.get_my_role() is not null);
create policy "ZET and Weekend manage schedule" on public.weekend_schedule_items for all
  using (public.get_my_role() in ('zet_couple', 'zet_priest', 'pillar_weekend'));

create policy "Board reads prayer vigil" on public.prayer_vigil_slots for select using (public.get_my_role() is not null);
create policy "ZET and Weekend manage prayer vigil" on public.prayer_vigil_slots for all
  using (public.get_my_role() in ('zet_couple', 'pillar_weekend', 'pillar_continuity'));

-- ----------------------------------------------------------------------------
-- MODULE 2: CONTINUITY (Read: All Board; Write: ZET + Continuity Pillar)
-- ----------------------------------------------------------------------------
create policy "Board reads love_circles" on public.love_circles for select using (public.get_my_role() is not null);
create policy "ZET and Continuity manage love_circles" on public.love_circles for all
  using (public.get_my_role() in ('zet_couple', 'pillar_continuity'));

create policy "Board reads encountered_couples" on public.encountered_couples for select using (public.get_my_role() is not null);
create policy "ZET and Continuity manage encountered_couples" on public.encountered_couples for all
  using (public.get_my_role() in ('zet_couple', 'pillar_continuity'));

create policy "Board reads formation_pipeline" on public.formation_pipeline for select using (public.get_my_role() is not null);
create policy "ZET and Continuity manage formation_pipeline" on public.formation_pipeline for all
  using (public.get_my_role() in ('zet_couple', 'zet_priest', 'pillar_continuity'));

-- ----------------------------------------------------------------------------
-- MODULE 3: FINANCE & TICKET CAMPAIGNS (Read: All Board; Write: ZET Couple + Finance)
-- ----------------------------------------------------------------------------
create policy "Board reads ledger" on public.weekend_ledger_entries for select using (public.get_my_role() is not null);
create policy "ZET and Finance manage ledger" on public.weekend_ledger_entries for all
  using (public.get_my_role() in ('zet_couple', 'pillar_finance'));

create policy "Board reads campaigns" on public.ticket_campaigns for select using (public.get_my_role() is not null);
create policy "ZET and Finance manage campaigns" on public.ticket_campaigns for all
  using (public.get_my_role() in ('zet_couple', 'pillar_finance'));

create policy "Board reads ticket_assignments" on public.ticket_assignments for select using (public.get_my_role() is not null);
create policy "ZET and Finance manage ticket_assignments" on public.ticket_assignments for all
  using (public.get_my_role() in ('zet_couple', 'pillar_finance'));

-- ----------------------------------------------------------------------------
-- MODULE 4: SECRETARIAT & POTLUCK (Read: All Board; Write: ZET + Secretariat; Potluck: All Board)
-- ----------------------------------------------------------------------------
create policy "Board reads meetings" on public.board_meetings for select using (public.get_my_role() is not null);
create policy "ZET and Secretariat manage meetings" on public.board_meetings for all
  using (public.get_my_role() in ('zet_couple', 'zet_priest', 'pillar_secretariat'));

create policy "Board reads action items" on public.board_action_items for select using (public.get_my_role() is not null);
create policy "ZET and Secretariat manage action items" on public.board_action_items for all
  using (public.get_my_role() in ('zet_couple', 'pillar_secretariat'));

create policy "Board reads and signs up for potluck" on public.potluck_items for all
  using (public.get_my_role() is not null);

-- ----------------------------------------------------------------------------
-- MODULE 6: SAFEGUARDING VAULT
-- Safe Environment Audits: Readable by ZET, Weekend, Safeguarding; Writable by Safeguarding & ZET Priest
-- Confidential Incident Logs: STRICTLY RESTRICTED to ZET Priest & Safeguarding Officer ONLY
-- ----------------------------------------------------------------------------
create policy "Authorized board reads safe environment audits"
  on public.safeguarding_audits for select
  using (public.get_my_role() in ('zet_couple', 'zet_priest', 'pillar_weekend', 'safeguarding'));

create policy "Safeguarding and ZET Priest manage audits"
  on public.safeguarding_audits for all
  using (public.get_my_role() in ('zet_priest', 'safeguarding'));

create policy "Confidential Vault: STRICTLY ZET Priest & Safeguarding Officer ONLY"
  on public.safeguarding_incidents for all
  using (public.get_my_role() in ('zet_priest', 'safeguarding'));
