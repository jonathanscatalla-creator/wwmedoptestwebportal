-- ==============================================================================
-- 010_library_pillar_admins.sql
-- WWME Philippines Web Portal (Diocese of Parañaque Chapter)
-- Library Super-Admin RLS Policies:
--   - Weekend Talk Outlines & Mentality: ZET + Pillar 2 (pillar_teams)
--   - Enrichment Outlines & Mentality:   ZET + Pillar 3 (pillar_community)
-- ==============================================================================

alter table public.library_documents enable row level security;

-- Drop legacy policies if present
drop policy if exists "Board members view enrichment modules" on public.library_documents;
drop policy if exists "Board members manage enrichment modules" on public.library_documents;
drop policy if exists "ZET only manages weekend talk mentalities" on public.library_documents;
drop policy if exists "ZET and Teams Pillar manage weekend talk outlines" on public.library_documents;
drop policy if exists "ZET and Community Pillar manage enrichment outlines" on public.library_documents;
drop policy if exists "Authenticated board views enrichment outlines" on public.library_documents;

-- 1. Enrichment Outlines & Mentality: Read by Board/Teams, Super Admin by ZET + Pillar 3 (Community)
create policy "Authenticated board views enrichment outlines"
  on public.library_documents for select
  to authenticated
  using (category = 'enrichment_module');

create policy "ZET and Community Pillar manage enrichment outlines"
  on public.library_documents for all
  to authenticated
  using (
    category = 'enrichment_module'
    and (public.is_zet() or public.current_pillar() = 'pillar_community')
  )
  with check (
    category = 'enrichment_module'
    and (public.is_zet() or public.current_pillar() = 'pillar_community')
  );

-- 2. Weekend Talk Outlines & Mentality: Super Admin (Read/Write) by ZET + Pillar 2 (Teams)
create policy "ZET and Teams Pillar manage weekend talk outlines"
  on public.library_documents for all
  to authenticated
  using (
    category = 'weekend_talk_mentality'
    and (public.is_zet() or public.current_pillar() = 'pillar_teams')
  )
  with check (
    category = 'weekend_talk_mentality'
    and (public.is_zet() or public.current_pillar() = 'pillar_teams')
  );
