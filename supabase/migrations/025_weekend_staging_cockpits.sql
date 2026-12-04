-- ==============================================================================
-- Migration 025: Weekend Staging Sub-Portal & T-60 Collaborative Command Center
-- WWME Philippines Web Portal — Diocese of Parañaque Chapter
-- ==============================================================================

-- 1. WEEKEND SUB-PORTAL STAGING ENUMS
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'staging_phase') THEN
    CREATE TYPE public.staging_phase AS ENUM (
      'phase_1_mobilization',     -- T-60 to T-30
      'phase_2_script_readiness', -- T-30 to T-21
      'phase_3_flight_check',     -- T-21 to T-0
      'phase_4_live_weekend',     -- Days 1-3
      'completed_archived'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'talk_readiness_state') THEN
    CREATE TYPE public.talk_readiness_state AS ENUM (
      'drafting',
      'in_workshopping',
      'certified_locked'
    );
  END IF;
END $$;

-- 2. STAGING RUNWAY RECORD PER WEEKEND
CREATE TABLE IF NOT EXISTS public.weekend_staging_cockpits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weekend_id uuid REFERENCES public.weekends(id) ON DELETE CASCADE UNIQUE NOT NULL,
  current_phase public.staging_phase NOT NULL DEFAULT 'phase_1_mobilization',

  -- Milestone Target Dates
  t_60_activation_date date NOT NULL,
  t_21_script_lock_deadline date NOT NULL,

  -- Phase Checklists & Confirmations
  team_orientation_date date,
  team_orientation_venue text,
  team_orientation_completed boolean NOT NULL DEFAULT false,
  team_building_date date,
  team_building_host text,
  team_building_completed boolean NOT NULL DEFAULT false,
  paraphernalia_kit_verified boolean NOT NULL DEFAULT false,
  liturgy_kit_verified boolean NOT NULL DEFAULT false,

  -- Governance & Sign-offs
  scripts_locked_by_zet boolean NOT NULL DEFAULT false,
  scripts_locked_at timestamptz,
  scripts_locked_by_name text,
  zet_final_flight_approved boolean NOT NULL DEFAULT false,
  zet_final_flight_approved_at timestamptz,
  zet_final_flight_approved_by text,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_weekend_staging_cockpits_weekend_id
  ON public.weekend_staging_cockpits(weekend_id);

-- 3. TALK READINESS MATRIX (SETS 1-3 & PRIEST TALKS — 13 TALKS)
CREATE TABLE IF NOT EXISTS public.weekend_talk_readiness (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cockpit_id uuid REFERENCES public.weekend_staging_cockpits(id) ON DELETE CASCADE NOT NULL,
  talk_number int NOT NULL CHECK (talk_number BETWEEN 1 AND 13),
  talk_title text NOT NULL,
  assigned_presenter_type text NOT NULL CHECK (assigned_presenter_type IN ('set_1', 'set_2', 'set_3', 'priest')),
  presenter_profile_id uuid REFERENCES public.community_profiles(id),
  presenter_name text,
  workshopper_couple_name text,

  status public.talk_readiness_state NOT NULL DEFAULT 'drafting',
  certified_by_workshopper boolean NOT NULL DEFAULT false,
  certified_at timestamptz,
  notes text,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE(cockpit_id, talk_number)
);

CREATE INDEX IF NOT EXISTS idx_weekend_talk_readiness_cockpit_id
  ON public.weekend_talk_readiness(cockpit_id);

-- 4. PRE-TEAM SUNDAY DISCERNMENT VOTING DRAWER
CREATE TABLE IF NOT EXISTS public.weekend_preteam_discernments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weekend_id uuid REFERENCES public.weekends(id) ON DELETE CASCADE NOT NULL,
  candidate_id uuid REFERENCES public.candidates(id) ON DELETE CASCADE NOT NULL,

  voter_profile_id uuid REFERENCES public.community_profiles(id) NOT NULL,
  voter_slot text,
  vote text NOT NULL CHECK (vote IN ('discern_yes', 'discern_not_yet', 'abstain')),
  pastoral_comments text,
  created_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE(weekend_id, candidate_id, voter_profile_id)
);

CREATE INDEX IF NOT EXISTS idx_weekend_preteam_discernments_weekend_id
  ON public.weekend_preteam_discernments(weekend_id);

-- 5. AUTOMATIC SUB-PORTAL PROVISIONING TRIGGER (AT T-60 DAYS)
CREATE OR REPLACE FUNCTION public.trg_fn_activate_weekend_cockpit()
RETURNS trigger AS $$
DECLARE
  w_start date;
BEGIN
  w_start := NEW.start_date;

  INSERT INTO public.weekend_staging_cockpits (
    weekend_id,
    current_phase,
    t_60_activation_date,
    t_21_script_lock_deadline
  )
  VALUES (
    NEW.id,
    'phase_1_mobilization',
    (w_start - INTERVAL '60 days')::date,
    (w_start - INTERVAL '21 days')::date
  )
  ON CONFLICT (weekend_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_activate_weekend_cockpit ON public.weekends;
CREATE TRIGGER trg_activate_weekend_cockpit
  AFTER INSERT ON public.weekends
  FOR EACH ROW EXECUTE FUNCTION public.trg_fn_activate_weekend_cockpit();

-- 6. ROW-LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.weekend_staging_cockpits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekend_talk_readiness ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekend_preteam_discernments ENABLE ROW LEVEL SECURITY;

-- Staging Cockpits: ZET, Pillar 1 (The Weekend), Presenting Team / Weekend Admin, and Pillar 4 (Finance handshake)
DROP POLICY IF EXISTS "staging_cockpits_authorized_select" ON public.weekend_staging_cockpits;
CREATE POLICY "staging_cockpits_authorized_select"
  ON public.weekend_staging_cockpits
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.community_profiles cp
      WHERE cp.auth_user_id = auth.uid()
        AND cp.portal_role IN (
          'zet_couple',
          'zet_priest',
          'pillar_weekend',
          'presenting_team',
          'pillar_structure'
        )
    )
  );

DROP POLICY IF EXISTS "staging_cockpits_steward_write" ON public.weekend_staging_cockpits;
CREATE POLICY "staging_cockpits_steward_write"
  ON public.weekend_staging_cockpits
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.community_profiles cp
      WHERE cp.auth_user_id = auth.uid()
        AND cp.portal_role IN (
          'zet_couple',
          'zet_priest',
          'pillar_weekend',
          'presenting_team'
        )
    )
  );

-- Talk Readiness Matrix: ZET, Pillar 1, Presenting Team
DROP POLICY IF EXISTS "talk_readiness_steward_access" ON public.weekend_talk_readiness;
CREATE POLICY "talk_readiness_steward_access"
  ON public.weekend_talk_readiness
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.community_profiles cp
      WHERE cp.auth_user_id = auth.uid()
        AND cp.portal_role IN (
          'zet_couple',
          'zet_priest',
          'pillar_weekend',
          'presenting_team'
        )
    )
  );

-- Pre-Team Sunday Discernments: Voters can insert/view their own vote; consensus readable once all 7 votes cast or by ZET
DROP POLICY IF EXISTS "preteam_discernment_insert_own" ON public.weekend_preteam_discernments;
CREATE POLICY "preteam_discernment_insert_own"
  ON public.weekend_preteam_discernments
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.community_profiles cp
      WHERE cp.id = voter_profile_id
        AND cp.auth_user_id = auth.uid()
        AND cp.portal_role IN ('zet_couple', 'zet_priest', 'pillar_weekend', 'presenting_team')
    )
  );

DROP POLICY IF EXISTS "preteam_discernment_sealed_select" ON public.weekend_preteam_discernments;
CREATE POLICY "preteam_discernment_sealed_select"
  ON public.weekend_preteam_discernments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.community_profiles cp
      WHERE cp.id = voter_profile_id AND cp.auth_user_id = auth.uid()
    )
    OR (
      (
        SELECT COUNT(*) FROM public.weekend_preteam_discernments d2
        WHERE d2.weekend_id = weekend_preteam_discernments.weekend_id
          AND d2.candidate_id = weekend_preteam_discernments.candidate_id
      ) >= 7
      AND EXISTS (
        SELECT 1 FROM public.community_profiles cp
        WHERE cp.auth_user_id = auth.uid()
          AND cp.portal_role IN ('zet_couple', 'zet_priest', 'pillar_weekend', 'presenting_team')
      )
    )
  );
