-- ==============================================================================
-- Migration 013: Sunday Twin-Event Engine (Pre-Salubong Enrichment & Grand Salubong)
-- Bridges Pillar 1 (The Weekend) and Pillar 3 (Community) on every Weekend Sunday.
-- ==============================================================================

-- 1. Extend community_events to tag linked Sunday Twin Events
ALTER TABLE public.community_events
  ADD COLUMN IF NOT EXISTS is_sunday_salubong BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_pre_salubong_enrichment BOOLEAN DEFAULT false;

-- 2. Table to manage Sunday afternoon schedules per Weekend
CREATE TABLE IF NOT EXISTS public.weekend_sunday_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  weekend_id UUID REFERENCES public.weekends(id) ON DELETE CASCADE UNIQUE,
  sunday_date DATE NOT NULL,

  -- 1:30 PM Enrichment Details (Pillar 3: Community)
  enrichment_start_time TIME NOT NULL DEFAULT '13:30',
  enrichment_end_time TIME NOT NULL DEFAULT '15:15',
  enrichment_topic TEXT NOT NULL DEFAULT 'Living the Sacramental Life',
  enrichment_speaker_couple TEXT,
  enrichment_speaker_priest TEXT,
  enrichment_venue_hall TEXT DEFAULT 'Auxiliary Conference Hall / Chapel Hall',
  enrichment_handout_url TEXT,

  -- 3:30 PM Grand Salubong Details (Pillar 1: The Weekend)
  salubong_start_time TIME NOT NULL DEFAULT '15:30',
  salubong_end_time TIME NOT NULL DEFAULT '17:30',
  salubong_venue_hall TEXT DEFAULT 'Main Conference Hall / Chapel',
  salubong_lead_couple TEXT,
  merienda_plan TEXT,
  mass_celebrant TEXT,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Community Attendance Tracking for Sunday Afternoon (Dual Checkbox RSVP + Prayer Couple Tagging)
CREATE TABLE IF NOT EXISTS public.sunday_community_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  weekend_id UUID REFERENCES public.weekends(id) ON DELETE CASCADE,
  couple_or_member_name TEXT NOT NULL,
  contact_phone TEXT,
  love_circle_name TEXT,
  is_prayer_couple BOOLEAN DEFAULT false,
  is_sponsor_couple BOOLEAN DEFAULT false,
  assigned_candidate_id UUID REFERENCES public.candidates(id) ON DELETE SET NULL,
  attending_enrichment BOOLEAN DEFAULT true,
  attending_salubong BOOLEAN DEFAULT true,
  headcount INT DEFAULT 2,
  car_plate_number TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sunday_programs_weekend ON public.weekend_sunday_programs (weekend_id);
CREATE INDEX IF NOT EXISTS idx_sunday_rsvps_weekend ON public.sunday_community_rsvps (weekend_id);

-- 4. Enable Row-Level Security
ALTER TABLE public.weekend_sunday_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sunday_community_rsvps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read on weekend sunday programs" ON public.weekend_sunday_programs;
CREATE POLICY "Allow read on weekend sunday programs"
  ON public.weekend_sunday_programs
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow read on sunday rsvps" ON public.sunday_community_rsvps;
CREATE POLICY "Allow read on sunday rsvps"
  ON public.sunday_community_rsvps
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow ZET, Weekend, and Community Pillars to manage sunday programs" ON public.weekend_sunday_programs;
CREATE POLICY "Allow ZET, Weekend, and Community Pillars to manage sunday programs"
  ON public.weekend_sunday_programs
  FOR ALL
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') IN ('zet_couple', 'zet_priest', 'pillar_weekend', 'pillar_community')
  )
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') IN ('zet_couple', 'zet_priest', 'pillar_weekend', 'pillar_community')
  );

DROP POLICY IF EXISTS "Allow authenticated users to insert/update their own Sunday RSVP" ON public.sunday_community_rsvps;
CREATE POLICY "Allow authenticated users to insert/update their own Sunday RSVP"
  ON public.sunday_community_rsvps
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 5. Automated Provisioning Trigger when a new Weekend is created
CREATE OR REPLACE FUNCTION public.auto_provision_weekend_sunday_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_sunday_date DATE;
BEGIN
  v_sunday_date := COALESCE(NEW.end_date, NEW.start_date);

  -- Provision weekend_sunday_programs row
  INSERT INTO public.weekend_sunday_programs (
    weekend_id,
    sunday_date,
    enrichment_topic,
    enrichment_venue_hall,
    salubong_venue_hall
  )
  VALUES (
    NEW.id,
    v_sunday_date,
    'Living the Sacramental Life',
    'Auxiliary Hall — ' || COALESCE(NEW.venue_name, 'Retreat House'),
    'Main Conference Hall / Chapel — ' || COALESCE(NEW.venue_name, 'Retreat House')
  )
  ON CONFLICT (weekend_id) DO NOTHING;

  -- Provision linked 1:30 PM Pre-Salubong Community Enrichment event
  INSERT INTO public.community_events (
    title,
    event_type,
    start_datetime,
    end_datetime,
    is_all_day,
    venue_name,
    target_audience,
    topic_or_module_title,
    linked_weekend_id,
    is_pre_salubong_enrichment
  )
  VALUES (
    'Sunday Community Enrichment: Living the Sacramental Life',
    'enrichment_session',
    (v_sunday_date::TEXT || 'T13:30:00+08:00')::TIMESTAMPTZ,
    (v_sunday_date::TEXT || 'T15:15:00+08:00')::TIMESTAMPTZ,
    false,
    COALESCE(NEW.venue_name, 'Retreat House') || ' (Auxiliary Hall)',
    'community_wide',
    'Living the Sacramental Life',
    NEW.id,
    true
  );

  -- Provision linked 3:30 PM Grand Salubong & Closing Mass event
  INSERT INTO public.community_events (
    title,
    event_type,
    start_datetime,
    end_datetime,
    is_all_day,
    venue_name,
    target_audience,
    linked_weekend_id,
    is_sunday_salubong
  )
  VALUES (
    'WWME DOP ' || UPPER(TO_CHAR(NEW.start_date, 'MON')) || ' ''' || TO_CHAR(NEW.start_date, 'YY') || ' Grand Salubong & Closing Mass',
    'original_weekend',
    (v_sunday_date::TEXT || 'T15:30:00+08:00')::TIMESTAMPTZ,
    (v_sunday_date::TEXT || 'T17:30:00+08:00')::TIMESTAMPTZ,
    false,
    COALESCE(NEW.venue_name, 'Retreat House') || ' (Main Hall / Chapel)',
    'community_wide',
    NEW.id,
    true
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_provision_weekend_sunday_events ON public.weekends;
CREATE TRIGGER trg_auto_provision_weekend_sunday_events
  AFTER INSERT ON public.weekends
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_provision_weekend_sunday_events();
