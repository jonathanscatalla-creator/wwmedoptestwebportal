-- ==============================================================================
-- Migration 015: Multi-Mode Weekend Engine & Dynamic Schedule Conformance
-- WWME Philippines Web Portal (Diocese of Parañaque Chapter)
-- ==============================================================================

-- 1. Create Enum for Canonical Weekend Modes
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'weekend_mode') THEN
    CREATE TYPE public.weekend_mode AS ENUM (
      'live_in_3day',
      'live_in_2day',
      'live_in_weekday',
      'live_out',
      'format_3re',
      'virtual_online'
    );
  END IF;
END
$$;

-- 2. Refactor public.weekends table for Multi-Mode support
ALTER TABLE public.weekends
  ADD COLUMN IF NOT EXISTS mode public.weekend_mode NOT NULL DEFAULT 'live_in_2day',
  ADD COLUMN IF NOT EXISTS extended_dialogue_minutes INT DEFAULT 90
    CHECK (extended_dialogue_minutes IN (75, 90)),
  ADD COLUMN IF NOT EXISTS virtual_meeting_url TEXT,
  ADD COLUMN IF NOT EXISTS virtual_meeting_id TEXT,
  ADD COLUMN IF NOT EXISTS virtual_passcode TEXT,
  ADD COLUMN IF NOT EXISTS tech_host_couple TEXT,
  ADD COLUMN IF NOT EXISTS session_dates JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS curfew_time TIME;

-- 3. Conditional Rooming List Validation Trigger Function
CREATE OR REPLACE FUNCTION public.check_rooming_prerequisite()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.weekends
    WHERE id = NEW.weekend_id
      AND mode IN ('virtual_online', 'live_out', 'format_3re')
  ) THEN
    RAISE EXCEPTION 'Cannot assign physical retreat rooms for Live-Out, 3RE, or Virtual Weekends.';
  END IF;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'candidate_room_assignments'
  ) THEN
    DROP TRIGGER IF EXISTS trg_check_rooming_prerequisite ON public.candidate_room_assignments;
    CREATE TRIGGER trg_check_rooming_prerequisite
      BEFORE INSERT OR UPDATE ON public.candidate_room_assignments
      FOR EACH ROW
      EXECUTE FUNCTION public.check_rooming_prerequisite();
  END IF;
END
$$;

-- 4. Mode-Aware Sunday / Closing Program Provisioning Trigger
CREATE OR REPLACE FUNCTION public.auto_provision_sunday_program()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_closing_date DATE;
BEGIN
  v_closing_date := COALESCE(NEW.end_date, NEW.start_date);

  INSERT INTO public.weekend_sunday_programs (
    weekend_id,
    sunday_date,
    enrichment_topic,
    enrichment_venue_hall,
    salubong_venue_hall
  )
  VALUES (
    NEW.id,
    v_closing_date,
    CASE
      WHEN NEW.mode = 'virtual_online' THEN 'Virtual Community Enrichment & Dialogue'
      WHEN NEW.mode = 'format_3re' THEN 'Session 6 Pre-Salubong Community Enrichment'
      ELSE 'Living the Sacramental Life'
    END,
    CASE
      WHEN NEW.mode = 'virtual_online' THEN 'Zoom / Meet Community Breakout Room'
      WHEN NEW.mode = 'live_out' THEN 'Parish Auxiliary Hall'
      ELSE 'Retreat House Auxiliary Hall'
    END,
    CASE
      WHEN NEW.mode = 'virtual_online' THEN 'Main Video Plenary Room (Virtual Salubong)'
      WHEN NEW.mode = 'live_out' THEN 'Parish Assembly Hall'
      WHEN NEW.mode = 'format_3re' THEN 'Session 6 Closing Hall (Week 2 Sunday)'
      ELSE 'Retreat House Main Chapel'
    END
  )
  ON CONFLICT (weekend_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_provision_sunday_program ON public.weekends;
CREATE TRIGGER trg_auto_provision_sunday_program
  AFTER INSERT ON public.weekends
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_provision_sunday_program();
