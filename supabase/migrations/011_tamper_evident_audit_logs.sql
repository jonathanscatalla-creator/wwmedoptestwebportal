-- ==============================================================================
-- 011_tamper_evident_audit_logs.sql
-- WWME Philippines Web Portal (Diocese of Parañaque Chapter)
-- Append-Only Cryptographic Hash-Chained Audit Log (SHA-256)
-- ==============================================================================

create extension if not exists pgcrypto;

-- 1. Create append-only audit_logs table
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  sequence_num bigint generated always as identity unique not null,
  entity_type text not null default 'portal_entry',
  entry_id text not null,
  action text not null check (action in ('CREATE', 'UPDATE', 'DELETE')),
  changed_by text not null,
  changed_at timestamptz not null default (now() at time zone 'utc'),
  old_data jsonb,
  new_data jsonb,
  prev_hash text not null default 'GENESIS',
  record_hash text not null default ''
);

create index if not exists idx_audit_logs_entry_id on public.audit_logs (entry_id, sequence_num desc);
create index if not exists idx_audit_logs_entity_type on public.audit_logs (entity_type, sequence_num desc);

-- 2. Deterministic hash payload builder
--    Uses PostgreSQL jsonb::text (keys sorted deterministically) + UTC ISO-8601 timestamp
create or replace function public.compute_audit_record_hash(
  p_sequence_num bigint,
  p_entry_id text,
  p_action text,
  p_changed_by text,
  p_changed_at timestamptz,
  p_old_data jsonb,
  p_new_data jsonb,
  p_prev_hash text
)
returns text
language sql
immutable
as $$
  select encode(
    digest(
      concat_ws(
        '|',
        p_sequence_num::text,
        p_entry_id,
        p_action,
        p_changed_by,
        to_char(p_changed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
        coalesce(p_old_data::text, 'null'),
        coalesce(p_new_data::text, 'null'),
        p_prev_hash
      ),
      'sha256'
    ),
    'hex'
  );
$$;

-- 3. Atomic BEFORE INSERT trigger with transaction advisory lock
--    Guarantees serialized writes so concurrent edits never produce duplicate prev_hash links
create or replace function public.audit_logs_compute_chain()
returns trigger
language plpgsql
security definer
as $$
declare
  v_prev_hash text;
begin
  -- Serialize hash-chain appends atomically within the current transaction
  perform pg_advisory_xact_lock(hashtext('public.audit_logs_chain'));

  select record_hash
    into v_prev_hash
    from public.audit_logs
   order by sequence_num desc
   limit 1;

  new.prev_hash := coalesce(v_prev_hash, 'GENESIS');
  new.changed_at := now() at time zone 'utc';

  if new.action = 'CREATE' then
    new.old_data := null;
  elsif new.action = 'DELETE' then
    new.new_data := null;
  end if;

  new.record_hash := public.compute_audit_record_hash(
    new.sequence_num,
    new.entry_id,
    new.action,
    new.changed_by,
    new.changed_at,
    new.old_data,
    new.new_data,
    new.prev_hash
  );

  return new;
end;
$$;

drop trigger if exists trg_audit_logs_compute_chain on public.audit_logs;
create trigger trg_audit_logs_compute_chain
  before insert on public.audit_logs
  for each row
  execute function public.audit_logs_compute_chain();

-- 4. Strictly enforce append-only immutability (block UPDATE and DELETE at DB level)
create or replace function public.audit_logs_block_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only: % operations are forbidden', tg_op;
end;
$$;

drop trigger if exists trg_audit_logs_block_update_delete on public.audit_logs;
create trigger trg_audit_logs_block_update_delete
  before update or delete on public.audit_logs
  for each row
  execute function public.audit_logs_block_mutation();

-- 5. Row Level Security: INSERT and SELECT only
alter table public.audit_logs enable row level security;

revoke update, delete, truncate on public.audit_logs from anon, authenticated;

drop policy if exists "Admins read audit logs" on public.audit_logs;
create policy "Admins read audit logs"
  on public.audit_logs for select
  to authenticated
  using (public.is_zet() or public.current_pillar() = 'pillar_structure');

drop policy if exists "Authenticated users append audit logs" on public.audit_logs;
create policy "Authenticated users append audit logs"
  on public.audit_logs for insert
  to authenticated
  with check (true);

-- 6. Generic table audit trigger for automatic mutation logging across core tables
create or replace function public.log_table_audit_change()
returns trigger
language plpgsql
security definer
as $$
declare
  v_action text;
  v_entry_id text;
  v_changed_by text;
  v_old jsonb;
  v_new jsonb;
begin
  if tg_op = 'INSERT' then
    v_action := 'CREATE';
    v_old := null;
    v_new := to_jsonb(new);
    v_entry_id := coalesce(v_new->>'id', 'unknown');
  elsif tg_op = 'UPDATE' then
    v_action := 'UPDATE';
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
    v_entry_id := coalesce(v_new->>'id', v_old->>'id', 'unknown');
  elsif tg_op = 'DELETE' then
    v_action := 'DELETE';
    v_old := to_jsonb(old);
    v_new := null;
    v_entry_id := coalesce(v_old->>'id', 'unknown');
  end if;

  v_changed_by := coalesce(
    nullif(current_setting('request.jwt.claim.email', true), ''),
    auth.uid()::text,
    'system'
  );

  insert into public.audit_logs (
    entity_type,
    entry_id,
    action,
    changed_by,
    old_data,
    new_data
  ) values (
    tg_table_name,
    v_entry_id,
    v_action,
    v_changed_by,
    v_old,
    v_new
  );

  return coalesce(new, old);
end;
$$;

-- Attach automatic audit triggers to core portal tables idempotently
do $$
declare
  t text;
  tables text[] := array[
    'community_profiles',
    'candidates',
    'weekends',
    'library_documents',
    'presenting_teams_manifest',
    'love_circles'
  ];
begin
  foreach t in array tables loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists trg_audit_%I on public.%I;', t, t);
      execute format(
        'create trigger trg_audit_%I after insert or update or delete on public.%I for each row execute function public.log_table_audit_change();',
        t, t
      );
    end if;
  end loop;
end $$;

-- 7. Server-side Integrity Verification RPC
create or replace function public.verify_audit_log_integrity()
returns table (
  is_intact boolean,
  total_records bigint,
  broken_sequence_num bigint,
  reason text
)
language plpgsql
security definer
stable
as $$
declare
  rec record;
  v_expected_prev text := 'GENESIS';
  v_recalculated text;
  v_count bigint := 0;
begin
  for rec in
    select *
      from public.audit_logs
     order by sequence_num asc
  loop
    v_count := v_count + 1;

    if rec.prev_hash <> v_expected_prev then
      return query select
        false,
        v_count,
        rec.sequence_num,
        format('Broken prev_hash link at sequence #%s (expected %s, found %s)', rec.sequence_num, left(v_expected_prev, 12), left(rec.prev_hash, 12));
      return;
    end if;

    v_recalculated := public.compute_audit_record_hash(
      rec.sequence_num,
      rec.entry_id,
      rec.action,
      rec.changed_by,
      rec.changed_at,
      rec.old_data,
      rec.new_data,
      rec.prev_hash
    );

    if rec.record_hash <> v_recalculated then
      return query select
        false,
        v_count,
        rec.sequence_num,
        format('Hash mismatch at sequence #%s (record payload was altered)', rec.sequence_num);
      return;
    end if;

    v_expected_prev := rec.record_hash;
  end loop;

  return query select true, v_count, null::bigint, 'All hash links verified intact'::text;
end;
$$;
