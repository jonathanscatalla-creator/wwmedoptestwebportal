-- ==============================================================================
-- Migration 021: ZET Ecclesial Priest Board Portfolio Support
-- Allows ZET to invite or directly appoint any priest in the directory as
-- ZET Ecclesial Priest / Spiritual Director on the Zone Board.
-- ==============================================================================

alter type public.zone_board_role add value if not exists 'zet_priest';

create or replace function public.trg_fn_activate_board_member()
returns trigger as $$
begin
  if (new.status = 'accepted' and old.status = 'pending') then
    -- Update community profile with the active board role
    update public.community_profiles
      set active_board_role = new.role,
          board_assigned_at = now()
      where id = new.profile_id;

    -- Record tenure in ecclesial mandates table if exists
    insert into public.ecclesial_mandates (
      profile_id,
      level,
      position,
      term_label,
      start_date
    ) values (
      new.profile_id,
      case when new.role = 'zet_priest' then 'ZET' else 'PILLAR' end,
      case new.role
        when 'zet_priest' then 'zet_priest'
        when 'pillar_weekend' then 'pillar_weekend'
        when 'pillar_teams' then 'pillar_teams'
        when 'pillar_community' then 'pillar_community'
        else 'pillar_structure'
      end,
      case when new.role = 'zet_priest'
        then to_char(now(), 'YYYY') || '–' || to_char(now() + interval '3 years', 'YYYY') || ' ZET Mandate'
        else to_char(now(), 'YYYY') || '–' || to_char(now() + interval '3 years', 'YYYY') || ' Board'
      end,
      current_date
    )
    on conflict do nothing;
  end if;
  return new;
end;
$$ language plpgsql security definer;
