-- ==============================================================================
-- Migration 023: Multi-Dialect Localization & Pastoral Tone Engine
-- Supports English (default), Taglish, Cebuano, Hiligaynon (Ilonggo), and Bikol.
-- ==============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'supported_dialect') then
    create type public.supported_dialect as enum (
      'english',
      'taglish',
      'cebuano',
      'hiligaynon',
      'bikol'
    );
  end if;
end $$;

alter table public.community_profiles
  add column if not exists spoken_dialect public.supported_dialect not null default 'english';
