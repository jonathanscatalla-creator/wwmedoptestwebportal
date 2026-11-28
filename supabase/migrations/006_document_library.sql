-- WWME Philippines Web Portal (Diocese of Parañaque)
-- Migration 006: Outline & Mentality Document Library Module
-- Two-Tier Access Control:
--   Tier 1 (enrichment_module): Full board-wide collaboration (all authenticated board members)
--   Tier 2 (weekend_talk_mentality): Strictly ZET exclusive (zet_couple & zet_priest via public.is_zet())

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'library_doc_category') then
    create type public.library_doc_category as enum (
      'enrichment_module',
      'weekend_talk_mentality'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'weekend_talk_set') then
    create type public.weekend_talk_set as enum (
      'all',
      'set_1',
      'set_2',
      'set_3',
      'presenting_priest',
      'coordinating_couple'
    );
  end if;
end $$;

-- ============================================================================
-- 2. MASTER LIBRARY DOCUMENTS TABLE
-- ============================================================================
create table if not exists public.library_documents (
  id uuid primary key default gen_random_uuid(),
  category public.library_doc_category not null,
  sub_category text,                    -- e.g. 'LCDJ Modules', 'Anniversary Talks', 'Dialogue Refreshers', 'Liturgical Guides'
  title text not null,                  -- e.g. "Gifted to Give - LCDJ Module" or "Talk 02: Communicating Our Feelings"
  talk_number int check (talk_number is null or (talk_number >= 1 and talk_number <= 12)),
  target_set public.weekend_talk_set not null default 'all',
  version_label text not null,          -- e.g. "AO2019 Approved", "Ver 2023.09"
  description text,
  google_doc_url text not null,
  google_doc_id text,
  drive_folder_id text,
  download_backup_url text,             -- optional static PDF or DOCX link
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_library_documents_category on public.library_documents(category);
create index if not exists idx_library_documents_talk_number on public.library_documents(talk_number);

-- Updated-at trigger
create or replace function public.set_library_documents_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_library_documents_updated_at on public.library_documents;
create trigger trg_library_documents_updated_at
  before update on public.library_documents
  for each row execute function public.set_library_documents_updated_at();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.library_documents enable row level security;

-- Tier 1: Enrichments (Board-Wide View + Edit)
drop policy if exists "Allow all board members to view enrichments" on public.library_documents;
create policy "Allow all board members to view enrichments"
  on public.library_documents for select
  to authenticated
  using (category = 'enrichment_module');

drop policy if exists "Allow all board members to manage enrichments" on public.library_documents;
create policy "Allow all board members to manage enrichments"
  on public.library_documents for all
  to authenticated
  using (category = 'enrichment_module')
  with check (category = 'enrichment_module');

-- Tier 2: Weekend Talk Mentalities (ZET Exclusive Vault)
drop policy if exists "Allow only ZET to view weekend mentalities" on public.library_documents;
create policy "Allow only ZET to view weekend mentalities"
  on public.library_documents for select
  to authenticated
  using (
    category = 'weekend_talk_mentality'
    and public.is_zet()
  );

drop policy if exists "Allow only ZET to manage weekend mentalities" on public.library_documents;
create policy "Allow only ZET to manage weekend mentalities"
  on public.library_documents for all
  to authenticated
  using (
    category = 'weekend_talk_mentality'
    and public.is_zet()
  )
  with check (
    category = 'weekend_talk_mentality'
    and public.is_zet()
  );

-- ============================================================================
-- 4. DEFAULT SEED RECORDS (Enrichments + AO2019 Talks 1–12)
-- ============================================================================
insert into public.library_documents (
  category, sub_category, title, talk_number, target_set, version_label, description, google_doc_url, google_doc_id
) values
  -- Community Enrichments (Tier 1)
  (
    'enrichment_module', 'LCDJ Modules', 'Gifted to Give — LCDJ Enrichment Module', null, 'all', '2025 LCDJ Approved',
    'Love Circle Deepen Joint (LCDJ) outline exploring generosity, stewardship, and living our sacramental gifts in the parish community.',
    'https://docs.google.com/document/d/1DOP_LCDJ_GiftedToGive_2025/edit', '1DOP_LCDJ_GiftedToGive_2025'
  ),
  (
    'enrichment_module', 'Anniversary Talks', '50th Anniversary Golden Jubilee Module 1: Remembering Our First Love', null, 'all', 'Golden Jubilee 2026',
    'Commemorative enrichment session celebrating 50 years of WWME Philippines with couple sharing prompts and renewal reflection.',
    'https://docs.google.com/document/d/1DOP_50thAnniv_Mod01_FirstLove/edit', '1DOP_50thAnniv_Mod01_FirstLove'
  ),
  (
    'enrichment_module', 'Dialogue Refreshers', '10/10 Daily Dialogue Refresher & Feelings Vocabulary Guide', null, 'all', 'Ver 2024.11',
    'Practical refresher for Love Circles on writing feelings-focused love letters, avoiding judgment traps, and protecting daily 10/10 time.',
    'https://docs.google.com/document/d/1DOP_Dialogue_1010_Refresher/edit', '1DOP_Dialogue_1010_Refresher'
  ),
  (
    'enrichment_module', 'Liturgical Guides', 'Renewal of Matrimonial Vows & Eucharistic Liturgy Guide', null, 'presenting_priest', 'DOP Liturgy 2026',
    'Liturgical booklet, readings, prayers of the faithful, and renewal of vows rite for World Marriage Day and Weekend Closing Masses.',
    'https://docs.google.com/document/d/1DOP_Liturgy_RenewalOfVows/edit', '1DOP_Liturgy_RenewalOfVows'
  ),
  -- Weekend Talk Mentalities (Tier 2 - ZET Exclusive)
  (
    'weekend_talk_mentality', null, 'Talk 01: Encounter with Self (Introduction & Expectations)', 1, 'set_1', 'AO2019 Final Approved',
    'Mentality & outline establishing a safe, non-judgmental Weekend atmosphere and inviting couples into self-awareness.',
    'https://docs.google.com/document/d/1AO2019_Talk01_EncounterSelf/edit', '1AO2019_Talk01_EncounterSelf'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 02: Exploration of Our Relationship', 2, 'set_2', 'AO2019 Final Approved',
    'Guides couples to honestly look at the current state of their marriage, daily routines, and longing for deeper closeness.',
    'https://docs.google.com/document/d/1AO2019_Talk02_ExplorationRel/edit', '1AO2019_Talk02_ExplorationRel'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 03: Marriage in Today''s World & Masks', 3, 'set_3', 'AO2019 Final Approved',
    'Unpacks societal pressures, hidden masks, and disillusionment while affirming God''s vision for covenant love.',
    'https://docs.google.com/document/d/1AO2019_Talk03_MarriageWorld/edit', '1AO2019_Talk03_MarriageWorld'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 04: Feelings & Understanding Our Emotions', 4, 'set_1', 'AO2019 Final Approved',
    'Core mentality on distinguishing feelings from thoughts/judgments so spouses can share their inner hearts openly.',
    'https://docs.google.com/document/d/1AO2019_Talk04_Feelings/edit', '1AO2019_Talk04_Feelings'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 05: Dialogue Technique (10/10 Letter Writing & Sharing)', 5, 'set_2', 'AO2019 Final Approved',
    'Step-by-step mentality for introducing the 10/10 dialogue tool, notebook reflection, and loving spoken exchange.',
    'https://docs.google.com/document/d/1AO2019_Talk05_DialogueTech/edit', '1AO2019_Talk05_DialogueTech'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 06: Listening & Openness in Communication', 6, 'set_3', 'AO2019 Final Approved',
    'Focuses on active, empathetic listening without defensiveness or problem-solving during couple dialogue.',
    'https://docs.google.com/document/d/1AO2019_Talk06_Listening/edit', '1AO2019_Talk06_Listening'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 07: God''s Desire for Us & Sacramental Grace', 7, 'presenting_priest', 'AO2019 Final Approved',
    'Priestly mentality revealing God''s intimate desire for each couple and how sacramental grace strengthens matrimony.',
    'https://docs.google.com/document/d/1AO2019_Talk07_GodsDesire/edit', '1AO2019_Talk07_GodsDesire'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 08: Reconciliation, Forgiveness & Healing', 8, 'set_1', 'AO2019 Final Approved',
    'Gentle, healing mentality guiding couples to ask for and extend forgiveness, releasing past hurts in Christ.',
    'https://docs.google.com/document/d/1AO2019_Talk08_Reconciliation/edit', '1AO2019_Talk08_Reconciliation'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 09: Intimacy & Sacramental Sexuality', 9, 'set_2', 'AO2019 Final Approved',
    'Celebrates married intimacy and sexuality as a sacred gift of total self-giving and emotional closeness.',
    'https://docs.google.com/document/d/1AO2019_Talk09_Intimacy/edit', '1AO2019_Talk09_Intimacy'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 10: Sacramental Marriage & The Church', 10, 'presenting_priest', 'AO2019 Final Approved',
    'Connects the domestic church of marriage and Holy Orders to the wider mission of the Catholic Church.',
    'https://docs.google.com/document/d/1AO2019_Talk10_SacramentChurch/edit', '1AO2019_Talk10_SacramentChurch'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 11: Living the Sacrament Daily (90/90 Couple Dialogue)', 11, 'set_3', 'AO2019 Final Approved',
    'Prepares couples for the 90/90 dialogue and making a lifelong decision to love in everyday family life.',
    'https://docs.google.com/document/d/1AO2019_Talk11_LivingSacrament/edit', '1AO2019_Talk11_LivingSacrament'
  ),
  (
    'weekend_talk_mentality', null, 'Talk 12: Continuing the Journey (Love Circles & Community)', 12, 'coordinating_couple', 'AO2019 Final Approved',
    'Invites newly encountered couples into Love Circles, 4th-Night reunions, and the ongoing WWME Philippines community.',
    'https://docs.google.com/document/d/1AO2019_Talk12_ContinuingJourney/edit', '1AO2019_Talk12_ContinuingJourney'
  );
