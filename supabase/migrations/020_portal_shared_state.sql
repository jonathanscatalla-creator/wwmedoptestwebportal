-- ==============================================================================
-- Migration 020: Live Shared Multi-Device Portal State (Phase 1 Go-Live)
-- Enables instant real-time cross-device persistence across all ZET, Pillar,
-- Presenting Team, and Community devices via server-side /api/portal-state.
-- ==============================================================================

create table if not exists public.portal_shared_state (
  id text primary key,
  state jsonb not null default '{}'::jsonb,
  version bigint not null default 1,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security with no public anon policies:
-- All reads and writes go strictly through the server-side Next.js API route
-- using SUPABASE_SERVICE_ROLE_KEY.
alter table public.portal_shared_state enable row level security;

insert into public.portal_shared_state (id, state, version, updated_by)
values ('wwme-dop-live', '{}'::jsonb, 0, 'system_init')
on conflict (id) do nothing;
