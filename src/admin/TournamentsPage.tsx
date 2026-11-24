import { Check, Lock, Pencil, Radio, Trash2, Trophy, Unlock, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { AdminTournament } from './types';
import { formatMoney } from './currency';
import EditTournamentPage from './EditTournamentPage';

type Props = {
  tournaments: AdminTournament[];
  usdRate: number | null;
  endTournament: (tournament: AdminTournament) => void;
  wipeTournament: (tournament: AdminTournament) => void;
  saveTournament: (tournament: AdminTournament, values: TournamentEditValues) => Promise<boolean>;
  makeLive: (tournament: AdminTournament) => void;
  liveCount: number;
  setApproval: (tournament: AdminTournament, status: 'approved' | 'rejected') => void;
  deleteTournament: (tournament: AdminTournament) => void;
  toggleRegistration: (tournament: AdminTournament) => void;
};

type TournamentEditValues = {
  entry_fee: number;
  prize_first: number;
  prize_second: number;
  prize_third: number;
  tournament_type: 'solo' | 'team';
  team_count: number;
  registration_closes_at: string | null;
  room_link_a: string;
  room_link_b: string;
  room_link_c: string;
  room_link_d: string;
  room_link_e: string;
  game?: string | null;
  background_image_url: string;
  background_video_url: string;
};

type Entrant = { user_id: string; joined_at: string; username: string; player_id: string };

const approvalLabel = (status: AdminTournament['approval_status']) => status === 'pending' ? 'Awaiting approval' : status === 'rejected' ? 'Rejected' : 'Approved';

const statusClass = (status: string) => status === 'Live' ? 'live' : status === 'Completed' ? 'green' : 'scheduled';

export default function TournamentsPage({ tournaments, usdRate, endTournament, wipeTournament, saveTournament, makeLive, liveCount, setApproval, deleteTournament, toggleRegistration }: Props) {
  const [editing, setEditing] = useState<AdminTournament | null>(null);
  const [entrantsFor, setEntrantsFor] = useState<AdminTournament | null>(null);
  const [entrants, setEntrants] = useState<Entrant[]>([]);
  const [entrantsLoading, setEntrantsLoading] = useState(false);
  const [entrantsError, setEntrantsError] = useState('');

  const openEdit = (tournament: AdminTournament) => setEditing(tournament);

  const openEntrants = async (tournament: AdminTournament) => {
    setEntrantsFor(tournament);
    setEntrants([]);
    setEntrantsError('');
    setEntrantsLoading(true);
    const entriesResult = await supabase
      .from('player_tournament_entries')
      .select('user_id, joined_at')
      .eq('tournament_id', tournament.id)
      .order('joined_at', { ascending: false });
    if (entriesResult.error) {
      setEntrantsLoading(false);
      setEntrantsError('The registered players could not be loaded. Please try again.');
      return;
    }
    const rows = (entriesResult.data ?? []) as Array<{ user_id: string; joined_at: string }>;
    if (rows.length === 0) {
      setEntrantsLoading(false);
      return;
    }
    const profilesResult = await supabase
      .from('player_profiles')
      .select('id, username, player_id')
      .in('id', rows.map((row) => row.user_id));
    const nameById = new Map<string, { username: string; player_id: string }>(
      ((profilesResult.data ?? []) as Array<{ id: string; username: string; player_id: string }>).map((p) => [p.id, { username: p.username, player_id: p.player_id }]),
    );
    setEntrants(rows.map((row) => ({
      user_id: row.user_id,
      joined_at: row.joined_at,
      username: nameById.get(row.user_id)?.username ?? 'Unknown player',
      player_id: nameById.get(row.user_id)?.player_id ?? '',
    })));
    setEntrantsLoading(false);
  };

  return <div className="admin-page-table">
    <div className="page-table-header"><h3>Tournament Management</h3><span>{tournaments.length} tournaments</span></div>
    {tournaments.length === 0 ? <div className="empty-state"><Trophy size={28} /><p>No tournaments created yet.</p></div> : (
    <div className="admin-table-wrap">
      <table>
        <thead><tr><th>Tournament</th><th>Mode</th><th>Registered</th><th>Entry Fee</th><th>Prize (1st)</th><th>Approval</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {tournaments.map((t) => <tr key={t.id}>
            <td><div className="table-game"><span className="table-game-icon"><Trophy size={16} /></span><div><b>{t.title}</b><small>{t.id}</small></div></div></td>
            <td>{t.mode}</td>
            <td><button className="registered-count-button" title="View registered players" onClick={() => void openEntrants(t)}><Users size={13} /> {t.registered_count}</button></td>
            <td className="table-prize">{formatMoney(Number(t.entry_fee), 'ZAR', usdRate)}<br />{formatMoney(Number(t.entry_fee), 'USD', usdRate)}</td>
            <td className="table-prize">{formatMoney(Number(t.prize_first), 'ZAR', usdRate)}<br />{formatMoney(Number(t.prize_first), 'USD', usdRate)}</td>
            <td><span className={`status-pill ${t.approval_status === 'approved' ? 'green' : t.approval_status === 'rejected' ? 'red' : 'scheduled'}`}>{approvalLabel(t.approval_status)}</span>{t.created_by && t.approval_status !== 'approved' && <small className="table-muted">Sub-admin</small>}</td>
            <td><span className={`status-pill ${statusClass(t.status)}`}>{t.status}</span></td>
            <td><div className="row-actions">
              <button title="Edit Tournament" onClick={() => openEdit(t)}><Pencil size={13} /> Edit</button>
              {t.approval_status === 'pending' && <>
                <button title="Approve Tournament" onClick={() => setApproval(t, 'approved')}><Check size={13} /> Approve</button>
                <button title="Reject Tournament" onClick={() => setApproval(t, 'rejected')}><X size={13} /> Reject</button>
              </>}
              {t.is_live ? <span className="status-pill live" title="Currently live"><Radio size={11} /> LIVE</span> : <button title="Make Live" disabled={liveCount >= 10 || t.approval_status !== 'approved'} onClick={() => makeLive(t)}><Radio size={13} /> Make Live</button>}
              <button title="End Tournament" disabled={t.status === 'Completed'} onClick={() => endTournament(t)}><Check size={13} /> End</button>
              <button title="Wipe Stats" onClick={() => wipeTournament(t)}><Trash2 size={13} /> Wipe</button>
              <button title={t.entries_closed ? 'Open Registration' : 'Close Registration'} className={t.entries_closed ? '' : 'danger-sm'} onClick={() => toggleRegistration(t)}>{t.entries_closed ? <><Unlock size={13} /> Open</> : <><Lock size={13} /> Close</>}</button>
              <button className="danger-sm" title="Delete Tournament" onClick={() => deleteTournament(t)}><Trash2 size={13} /> Delete</button>
            </div></td>
          </tr>)}
        </tbody>
      </table>
    </div>)}
    {editing && <EditTournamentPage tournament={editing} usdRate={usdRate} onCancel={() => setEditing(null)} onSave={(values) => saveTournament(editing, values)} />}
    {entrantsFor && <div className="entrants-backdrop" onClick={() => setEntrantsFor(null)}>
      <div className="entrants-modal" onClick={(event) => event.stopPropagation()}>
        <button className="entrants-close" onClick={() => setEntrantsFor(null)} aria-label="Close"><X size={18} /></button>
        <div className="entrants-head">
          <span className="entrants-icon"><Users size={20} /></span>
          <div>
            <h3>Registered Players</h3>
            <p>{entrantsFor.title}</p>
          </div>
        </div>
        {entrantsLoading && <p className="entrants-status">Loading players…</p>}
        {entrantsError && <p className="entrants-status entrants-error" role="alert">{entrantsError}</p>}
        {!entrantsLoading && !entrantsError && entrants.length === 0 && <p className="entrants-status">No players have registered for this tournament yet.</p>}
        {!entrantsLoading && !entrantsError && entrants.length > 0 && <ul className="entrants-list">
          {entrants.map((entrant, index) => <li key={entrant.user_id}>
            <span className="entrant-pos">#{index + 1}</span>
            <span className="entrant-name"><b>{entrant.username}</b>{entrant.player_id && <small>Player ID: {entrant.player_id}</small>}</span>
            <small className="entrant-date">{new Date(entrant.joined_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small><button
  className="entrants-remove"
  style={{ background: '#ef4444', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', marginLeft: '8px' }}
  onClick={async () => {
    if (!confirm(`Remove ${entrant.username}? They will be refunded.`)) return;
    const { error } = await supabase.rpc('remove_player_from_tournament', {
      p_tournament_id: entrantsFor.id,
      p_player_id: entrant.user_id
    });
    if (error) { alert(error.message); return; }
    alert("Player removed + refunded");
    setEntrants((prev: any[]) => prev.filter((e: any) => e.user_id !== entrant.user_id));
  }}
>
  Remove
</button>
          </li>)}
        </ul>}
        <button className="entrants-done" onClick={() => setEntrantsFor(null)}>Done</button>
      </div>
    </div>}
  </div>;
}
