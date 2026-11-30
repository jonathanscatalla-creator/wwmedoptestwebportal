-- ==============================================================================
-- Migration 014: NET, ZET & Pillar Leadership Mandates & Pioneer Tenure Registry
-- WWME Philippines Web Portal (Diocese of Parañaque Chapter)
-- ==============================================================================

-- 1. Create Enums for NET / ZET / Pillar Leadership
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ecclesial_level') THEN
    CREATE TYPE public.ecclesial_level AS ENUM ('NET', 'ZET', 'PILLAR');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ecclesial_role_title') THEN
    CREATE TYPE public.ecclesial_role_title AS ENUM (
      'net_couple',
      'net_priest',
      'zet_couple',
      'zet_priest',
      'pillar_weekend',
      'pillar_teams',
      'pillar_community',
      'pillar_structure'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'mandate_state') THEN
    CREATE TYPE public.mandate_state AS ENUM ('active', 'alumnus', 'pioneer', 'in_memoriam');
  END IF;
END
$$;

-- 2. Dedicated NET / ZET / Pillar Leadership Tenures Table
CREATE TABLE IF NOT EXISTS public.ecclesial_mandates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.community_profiles(id) ON DELETE CASCADE NOT NULL,

  level public.ecclesial_level NOT NULL,
  position public.ecclesial_role_title NOT NULL,
  zone_name TEXT NOT NULL DEFAULT 'Diocese of Parañaque',

  -- Tenure Duration (Supports retroactive historical dates)
  term_label TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  is_active BOOLEAN GENERATED ALWAYS AS (end_date IS NULL OR end_date >= CURRENT_DATE) STORED,

  -- Historical & Recognition Badges
  is_pioneer BOOLEAN DEFAULT FALSE,
  is_in_memoriam BOOLEAN DEFAULT FALSE,

  -- Historical Narrative & Sponsoring Context
  historical_notes TEXT,
  recorded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast roster, dossier, and Hall of Servants filtering
CREATE INDEX IF NOT EXISTS idx_ecclesial_mandates_profile ON public.ecclesial_mandates(profile_id);
CREATE INDEX IF NOT EXISTS idx_ecclesial_mandates_level ON public.ecclesial_mandates(level);
CREATE INDEX IF NOT EXISTS idx_ecclesial_mandates_position ON public.ecclesial_mandates(position);
CREATE INDEX IF NOT EXISTS idx_ecclesial_mandates_pioneer ON public.ecclesial_mandates(is_pioneer);

-- 3. Row Level Security (RLS)
ALTER TABLE public.ecclesial_mandates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read on ecclesial mandates" ON public.ecclesial_mandates;
CREATE POLICY "Allow read on ecclesial mandates"
  ON public.ecclesial_mandates FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow ZET and Structure to manage ecclesial mandates" ON public.ecclesial_mandates;
CREATE POLICY "Allow ZET and Structure to manage ecclesial mandates"
  ON public.ecclesial_mandates FOR ALL
  TO authenticated
  USING (
    public.is_zet()
    OR public.current_pillar() = 'pillar_structure'
  )
  WITH CHECK (
    public.is_zet()
    OR public.current_pillar() = 'pillar_structure'
  );
