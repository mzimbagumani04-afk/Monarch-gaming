import { Check, Loader2, UserPlus } from 'lucide-react';

type JoinMateIdsStepProps = {
  groupName: string;
  groupType: 'clan' | 'team';
  mateIds: string[];
  submitting: boolean;
  onChange: (index: number, value: string) => void;
  onBack: () => void;
  onSubmit: () => void;
};

export default function JoinMateIdsStep({ groupName, groupType, mateIds, submitting, onChange, onBack, onSubmit }: JoinMateIdsStepProps) {
  const filledCount = mateIds.filter((id) => id.trim() !== '').length;

  return <div className="join-mates-step">
    <p className="join-mates-intro">Fill in the Player ID of each {groupType === 'clan' ? 'clan' : 'team'} member taking part for <b>{groupName}</b>. They will be notified and can enter the arena free — no payment or leader details needed.</p>
    {mateIds.map((value, index) => <label className="join-premium-field join-mate-field" key={index}>
      <div className="join-field-icon"><UserPlus size={26} /></div>
      <span>
        <b>TEAMMATE {index + 1} PLAYER ID</b>
        <input value={value} onChange={(event) => onChange(index, event.target.value.toUpperCase())} placeholder="M00000B" aria-label={`Teammate ${index + 1} Player ID`} />
      </span>
      {value.trim() !== '' && <Check className="join-mate-check" size={22} />}
    </label>)}
    <div className="join-mates-actions">
      <button type="button" className="join-mates-back" onClick={onBack} disabled={submitting}>BACK</button>
      <button type="button" className="join-premium-enter join-mates-submit" onClick={onSubmit} disabled={submitting || filledCount < 1}>
        {submitting ? <><Loader2 size={26} className="spin" /> PROCESSING</> : <>SUBMIT — {filledCount} PLAYERS</>}
      </button>
    </div>
  </div>;
}
