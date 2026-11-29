-- ==============================================================================
-- Migration 012: ZET Pillar Email Invitations & Onboarding
-- Allows Zone Ecclesial Team (ZET) to invite Couples or Priests/Religious via
-- email link to create an account (or sign in) and accept a Canonical Pillar role.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.pillar_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT NOT NULL UNIQUE,
  entity_type TEXT NOT NULL DEFAULT 'couple' CHECK (entity_type IN ('couple', 'clergy_religious')),
  invitee_name TEXT NOT NULL,
  email TEXT NOT NULL,
  secondary_email TEXT,
  home_parish TEXT NOT NULL DEFAULT '',
  assigned_role TEXT NOT NULL CHECK (
    assigned_role IN ('pillar_weekend', 'pillar_teams', 'pillar_community', 'pillar_structure')
  ),
  personal_note TEXT,
  invited_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  delivery_mode TEXT NOT NULL DEFAULT 'manual_link' CHECK (delivery_mode IN ('resend', 'supabase', 'manual_link')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  accepted_at TIMESTAMPTZ,
  accepted_user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pillar_invitations_token ON public.pillar_invitations (token);
CREATE INDEX IF NOT EXISTS idx_pillar_invitations_email ON public.pillar_invitations (lower(email));
CREATE INDEX IF NOT EXISTS idx_pillar_invitations_status ON public.pillar_invitations (status);

ALTER TABLE public.pillar_invitations ENABLE ROW LEVEL SECURITY;

-- ZET Couple & ZET Priest have full read/write visibility over Pillar invitations
DROP POLICY IF EXISTS "pillar_invitations_zet_select" ON public.pillar_invitations;
CREATE POLICY "pillar_invitations_zet_select"
  ON public.pillar_invitations
  FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') IN ('zet_couple', 'zet_priest')
  );

DROP POLICY IF EXISTS "pillar_invitations_zet_insert" ON public.pillar_invitations;
CREATE POLICY "pillar_invitations_zet_insert"
  ON public.pillar_invitations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'user_metadata' ->> 'role') IN ('zet_couple', 'zet_priest')
  );

DROP POLICY IF EXISTS "pillar_invitations_zet_update" ON public.pillar_invitations;
CREATE POLICY "pillar_invitations_zet_update"
  ON public.pillar_invitations
  FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') IN ('zet_couple', 'zet_priest')
  );
