/*
# Optional teammate entry (0-5 mates) for clan/team tournament entries

1. Plain-English summary
A clan/team leader no longer has to enter an exact number of teammates.
Teammate entry is optional: the leader may enter up to 5 teammate Player
IDs (via the 5 tabs on the join page) or none at all and enter alone.
Each entered teammate still gets a free tournament entry and a notification
so they can go straight to the arena.

2. Modified functions
- `save_tournament_mates(text, text, uuid, text[])`:
  a) No longer rejects when the caller submits fewer IDs than the
     tournament's `required_mates` value, and no longer rejects when the
     tournament does not need mate IDs (empty input is allowed).
  b) Rejects more than 5 mate Player IDs (the join page shows 5 tabs).
  c) An empty list is a no-op that simply reports success, so the leader
     can enter alone.
  d) All other validation and behaviour is unchanged: leader-only, mate
     Player IDs must exist, no cross-group conflicts, free
     `player_tournament_entries` rows, `joined` status and tournaments
     notifications for resolved mates.

3. Security
- No new tables, grants or policies. The function is still SECURITY DEFINER,
  still revoked from PUBLIC/anon and granted to authenticated only.
- `player_tournament_entries` and `player_notifications` keep their
  existing RLS; mates can read only their own rows.

4. Notes
- Idempotent: re-running re-creates the function only.
- The tournament's `required_mates` column is untouched; it is simply no
  longer enforced as an exact count by this function.
*/

CREATE OR REPLACE FUNCTION save_tournament_mates(
  p_tournament_id text,
  p_group_type text,
  p_group_id uuid,
  p_player_ids text[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_leader_player text;
  v_ids text[];
  v_count integer;
  v_found integer;
  v_tournament_title text;
  v_group_label text;
  v_group_kind text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Please sign in to continue.');
  END IF;

  SELECT title INTO v_tournament_title FROM homepage_tournaments WHERE id = p_tournament_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Tournament not found.');
  END IF;

  IF p_group_type = 'clan' THEN
    SELECT owner_id, name INTO v_owner, v_group_label FROM community_clans WHERE id = p_group_id;
    v_group_kind := 'clan';
  ELSIF p_group_type = 'team' THEN
    SELECT owner_id, name INTO v_owner, v_group_label FROM community_teams WHERE id = p_group_id;
    v_group_kind := 'team';
  ELSE
    RETURN jsonb_build_object('success', false, 'message', 'Unknown group type.');
  END IF;

  IF v_owner IS DISTINCT FROM v_uid THEN
    RETURN jsonb_build_object('success', false, 'message', 'Only the Clan or Team leader can add mates.');
  END IF;

  SELECT array_agg(DISTINCT upper(btrim(x))) INTO v_ids
  FROM unnest(COALESCE(p_player_ids, ARRAY[]::text[])) AS x
  WHERE btrim(x) <> '';

  v_count := COALESCE(array_length(v_ids, 1), 0);
  IF v_count > 5 THEN
    RETURN jsonb_build_object('success', false, 'message', 'Enter at most 5 mate Player IDs.');
  END IF;
  IF v_count = 0 THEN
    RETURN jsonb_build_object('success', true, 'message', 'No mates entered.', 'count', 0);
  END IF;

  SELECT upper(player_id) INTO v_leader_player FROM player_profiles WHERE id = v_uid;
  IF v_leader_player = ANY(v_ids) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Your own Player ID cannot be added as a mate.');
  END IF;

  SELECT count(*) INTO v_found FROM player_profiles WHERE upper(player_id) = ANY(v_ids);
  IF v_found <> v_count THEN
    RETURN jsonb_build_object('success', false, 'message', 'One or more mate Player IDs could not be found.');
  END IF;

  IF EXISTS (
    SELECT 1 FROM tournament_entry_mates
    WHERE tournament_id = p_tournament_id
      AND group_id <> p_group_id
      AND player_id = ANY(v_ids)
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'One of these players is already entered in this tournament with another team.');
  END IF;

  DELETE FROM tournament_entry_mates
  WHERE tournament_id = p_tournament_id
    AND group_id = p_group_id
    AND status = 'pending'
    AND NOT (player_id = ANY(v_ids));

  INSERT INTO tournament_entry_mates (tournament_id, group_type, group_id, leader_user_id, player_id, user_id)
  SELECT p_tournament_id, p_group_type, p_group_id, v_uid, upper(pp.player_id), pp.id
  FROM player_profiles pp
  WHERE upper(pp.player_id) = ANY(v_ids)
  ON CONFLICT (tournament_id, group_id, player_id) DO NOTHING;

  -- Free entry for every mate with a real account (no wallet debit).
  INSERT INTO player_tournament_entries (user_id, tournament_id)
  SELECT tem.user_id, tem.tournament_id
  FROM tournament_entry_mates tem
  WHERE tem.tournament_id = p_tournament_id
    AND tem.group_id = p_group_id
    AND tem.user_id IS NOT NULL
  ON CONFLICT (user_id, tournament_id) DO NOTHING;

  UPDATE tournament_entry_mates
  SET status = 'joined'
  WHERE tournament_id = p_tournament_id
    AND group_id = p_group_id
    AND user_id IS NOT NULL
    AND status = 'pending';

  -- Notify each entered mate so they can head straight to the arena.
  INSERT INTO player_notifications (user_id, category, title, description, related_id)
  SELECT tem.user_id,
         'tournaments',
         'Team entry',
         'You were entered into ' || COALESCE(v_tournament_title, 'the tournament')
           || ' by your ' || v_group_kind || COALESCE(' ' || v_group_label, ' leader')
           || '. You can enter the arena now - no entry fee needed.',
         tem.tournament_id
  FROM tournament_entry_mates tem
  WHERE tem.tournament_id = p_tournament_id
    AND tem.group_id = p_group_id
    AND tem.user_id IS NOT NULL
    AND tem.status = 'joined';

  RETURN jsonb_build_object('success', true, 'message', 'Mates saved.', 'count', v_count);
END;
$$;

REVOKE EXECUTE ON FUNCTION save_tournament_mates(text, text, uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION save_tournament_mates(text, text, uuid, text[]) TO authenticated;