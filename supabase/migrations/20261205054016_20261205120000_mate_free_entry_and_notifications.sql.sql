/*
# Team entry: free arena entry + notifications for entered teammates

1. Plain-English summary
When a clan/team leader enters a tournament and fills in the Player IDs of his
teammates, those teammates are now automatically given their own tournament
entry (free of charge - no wallet debit, no entry fee) and a notification.
They can open the arena directly, without paying or providing the clan/team
ID or leader ID.

2. Modified functions
- `save_tournament_mates(text, text, uuid, text[])`: after saving the pending
  mates, the function now also:
  a) inserts a row into `player_tournament_entries` for every mate whose
     Player ID resolved to a real account (skips players already entered in
     that tournament), so the arena recognises them as participants;
  b) marks those mate rows `joined` in `tournament_entry_mates`;
  c) inserts a `tournaments` notification into `player_notifications` for
     each such mate, telling them they were entered by their leader and can
     enter the arena for free.
  All previous validation (leader-only, exact count, existing players, no
  cross-group conflicts) is unchanged.

3. Security
- No new tables or grants. The entries and notifications are written inside
  the SECURITY DEFINER function, which already runs as the definer and was
  already restricted to authenticated callers.
- `player_tournament_entries` and `player_notifications` keep their existing
  RLS: mates can read their own rows; no direct writes are added.

4. Notes
- Idempotent: re-running re-creates the function only.
- Players already entered in the tournament (for example via a solo entry)
  are not double-entered and still receive the notification.
- Notification insert has no unique constraint to conflict with, so it is
  fired for each save. The frontend treats duplicate rows as one item.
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
  v_required integer;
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

  SELECT required_mates, title INTO v_required, v_tournament_title FROM homepage_tournaments WHERE id = p_tournament_id;
  IF NOT FOUND OR COALESCE(v_required, 0) = 0 THEN
    RETURN jsonb_build_object('success', false, 'message', 'This tournament does not need mate IDs.');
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
  IF v_count <> v_required THEN
    RETURN jsonb_build_object('success', false, 'message', format('Enter exactly %s mate Player ID(s).', v_required));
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
