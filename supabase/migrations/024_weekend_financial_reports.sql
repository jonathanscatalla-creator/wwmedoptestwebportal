-- ==============================================================================
-- Migration 024: Weekend Financial Report & Diocesan Collation Engine
-- Canonical WWME Philippines Weekend Take Report & Weekend Financial Summary
-- ==============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'financial_report_status') then
    create type public.financial_report_status as enum (
      'draft',
      'certified_by_team',
      'submitted',
      'audited_approved',
      'returned_for_revision'
    );
  end if;
end $$;

-- ==============================================================================
-- 1. WEEKEND FINANCIAL REPORTS TABLE
-- ==============================================================================
create table if not exists public.weekend_financial_reports (
  id uuid primary key default gen_random_uuid(),
  weekend_id uuid references public.weekends(id) on delete cascade unique not null,
  prepared_by_profile_id uuid references public.community_profiles(id) not null,

  -- Cash Denomination Counts (Part I: Weekend Take Report)
  cash_1000_pcs int not null default 0 check (cash_1000_pcs >= 0),
  cash_500_pcs  int not null default 0 check (cash_500_pcs >= 0),
  cash_200_pcs  int not null default 0 check (cash_200_pcs >= 0),
  cash_100_pcs  int not null default 0 check (cash_100_pcs >= 0),
  cash_50_pcs   int not null default 0 check (cash_50_pcs >= 0),
  cash_20_pcs   int not null default 0 check (cash_20_pcs >= 0),
  total_cash_collections numeric(12,2) generated always as (
    (cash_1000_pcs * 1000) +
    (cash_500_pcs * 500)   +
    (cash_200_pcs * 200)   +
    (cash_100_pcs * 100)   +
    (cash_50_pcs * 50)     +
    (cash_20_pcs * 20)
  ) stored,

  -- Headcount & Rate Metadata (Part II: Retreat House & Utility Calculation Support)
  team_couples_count int not null default 3 check (team_couples_count >= 0),
  team_lodging_rate numeric(12,2) not null default 0.00 check (team_lodging_rate >= 0),
  candidate_couples_count int not null default 0 check (candidate_couples_count >= 0),
  candidate_lodging_rate numeric(12,2) not null default 0.00 check (candidate_lodging_rate >= 0),
  priest_count int not null default 1 check (priest_count >= 0),
  priest_lodging_rate numeric(12,2) not null default 0.00 check (priest_lodging_rate >= 0),
  aircon_rooms_count int not null default 0 check (aircon_rooms_count >= 0),
  aircon_room_rate numeric(12,2) not null default 0.00 check (aircon_room_rate >= 0),

  -- Itemized Expenses (Part II: Weekend Financial Summary Report)
  expense_team_lodging numeric(12,2) not null default 0.00 check (expense_team_lodging >= 0),
  expense_candidate_lodging numeric(12,2) not null default 0.00 check (expense_candidate_lodging >= 0),
  expense_priest_lodging numeric(12,2) not null default 0.00 check (expense_priest_lodging >= 0),
  expense_supplies numeric(12,2) not null default 0.00 check (expense_supplies >= 0),
  expense_food_toiletries numeric(12,2) not null default 0.00 check (expense_food_toiletries >= 0),
  expense_priest_stipend numeric(12,2) not null default 0.00 check (expense_priest_stipend >= 0),
  expense_conference_hall numeric(12,2) not null default 0.00 check (expense_conference_hall >= 0),
  expense_aircon_fee numeric(12,2) not null default 0.00 check (expense_aircon_fee >= 0),
  expense_other_amount numeric(12,2) not null default 0.00 check (expense_other_amount >= 0),
  expense_other_description text,

  total_expenses numeric(12,2) generated always as (
    expense_team_lodging + expense_candidate_lodging + expense_priest_lodging +
    expense_supplies + expense_food_toiletries + expense_priest_stipend +
    expense_conference_hall + expense_aircon_fee + expense_other_amount
  ) stored,

  status public.financial_report_status not null default 'draft',
  confidentiality_acknowledged boolean not null default false,

  -- Team Sign-Off Digital Attestations (Stored as timestamps upon verification)
  signed_by_admin_at timestamptz,
  signed_by_priest_at timestamptz,
  signed_by_setter1_at timestamptz,
  signed_by_setter2_at timestamptz,
  signed_by_setter3_at timestamptz,

  submitted_at timestamptz,
  finance_audited_by uuid references public.community_profiles(id),
  finance_audit_notes text,
  audited_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ==============================================================================
-- 2. CHECK COLLECTIONS & COMMITTED PLEDGES TABLES
-- ==============================================================================
create table if not exists public.weekend_check_collections (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.weekend_financial_reports(id) on delete cascade not null,
  check_date date not null,
  bank_name text not null,
  check_number text not null,
  amount numeric(12,2) not null check (amount > 0),
  is_post_dated boolean not null default false,
  cleared boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.weekend_committed_pledges (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.weekend_financial_reports(id) on delete cascade not null,
  donor_label text not null default 'Anonymous Member',
  target_fulfillment_date date,
  amount numeric(12,2) not null check (amount > 0),
  is_fulfilled boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_weekend_financial_reports_status
  on public.weekend_financial_reports(status);
create index if not exists idx_weekend_check_collections_report_id
  on public.weekend_check_collections(report_id);
create index if not exists idx_weekend_committed_pledges_report_id
  on public.weekend_committed_pledges(report_id);

-- ==============================================================================
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
alter table public.weekend_financial_reports enable row level security;
alter table public.weekend_check_collections enable row level security;
alter table public.weekend_committed_pledges enable row level security;

-- Only Finance Couple, ZET, and the assigned Weekend Admin Couple can read the financial report
drop policy if exists "Allow read financial reports for authorized roles" on public.weekend_financial_reports;
create policy "Allow read financial reports for authorized roles"
  on public.weekend_financial_reports for select to authenticated
  using (
    public.is_zet() or
    public.current_board_role() = 'pillar_structure_finance' or
    prepared_by_profile_id in (select id from public.community_profiles where user_id = auth.uid())
  );

-- Only Finance Couple, ZET, or assigned Admin Couple can create a draft financial report
drop policy if exists "Allow insert financial reports for authorized roles" on public.weekend_financial_reports;
create policy "Allow insert financial reports for authorized roles"
  on public.weekend_financial_reports for insert to authenticated
  with check (
    public.is_zet() or
    public.current_board_role() = 'pillar_structure_finance' or
    prepared_by_profile_id in (select id from public.community_profiles where user_id = auth.uid())
  );

-- Only assigned Admin Couple can edit in 'draft' or 'returned_for_revision' mode; Finance Couple & ZET can audit
drop policy if exists "Allow update financial reports" on public.weekend_financial_reports;
create policy "Allow update financial reports"
  on public.weekend_financial_reports for update to authenticated
  using (
    public.is_zet() or
    public.current_board_role() = 'pillar_structure_finance' or
    (
      prepared_by_profile_id in (select id from public.community_profiles where user_id = auth.uid())
      and status in ('draft', 'returned_for_revision')
    )
  );

-- Check Collections inherit authorization from their parent financial report
drop policy if exists "Allow authorized access to weekend checks" on public.weekend_check_collections;
create policy "Allow authorized access to weekend checks"
  on public.weekend_check_collections for all to authenticated
  using (
    exists (
      select 1 from public.weekend_financial_reports r
      where r.id = report_id
        and (
          public.is_zet() or
          public.current_board_role() = 'pillar_structure_finance' or
          r.prepared_by_profile_id in (select id from public.community_profiles where user_id = auth.uid())
        )
    )
  );

-- Committed Pledges inherit authorization from their parent financial report
drop policy if exists "Allow authorized access to weekend pledges" on public.weekend_committed_pledges;
create policy "Allow authorized access to weekend pledges"
  on public.weekend_committed_pledges for all to authenticated
  using (
    exists (
      select 1 from public.weekend_financial_reports r
      where r.id = report_id
        and (
          public.is_zet() or
          public.current_board_role() = 'pillar_structure_finance' or
          r.prepared_by_profile_id in (select id from public.community_profiles where user_id = auth.uid())
        )
    )
  );
