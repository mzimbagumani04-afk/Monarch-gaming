import { useEffect, useState } from 'react';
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
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    const firstEmpty = mateIds.findIndex((id) => id.trim() === '');
    if (firstEmpty !== -1) setActiveTab(firstEmpty);
  }, [mateIds]);

  const visibleIndex = Math.min(activeTab, mateIds.length - 1);

  return <div className="join-mates-step">
    <p className="join-mates-intro">
      Optional: add up to {mateIds.length} teammates for <b>{groupName}</b>, or leave them blank to enter alone.
      Each player you add is notified and can enter the arena free — no payment or leader details needed.
    </p>
    <div className="join-mates-tabs" role="tablist" aria-label="Teammate slots">
      {mateIds.map((value, index) => <button
        key={index}
        type="button"
        role="tab"
        aria-selected={visibleIndex === index}
        className={`join-mates-tab${value.trim() !== '' ? ' filled' : ''}${visibleIndex === index ? ' active' : ''}`}
        onClick={() => setActiveTab(index)}
      >
        {value.trim() !== '' ? <Check size={14} /> : <UserPlus size={14} />} {index + 1}
      </button>)}
    </div>
    {mateIds.map((value, index) => <label className="join-premium-field join-mate-field" key={index} hidden={visibleIndex !== index}>
      <div className="join-field-icon"><UserPlus size={26} /></div>
      <span>
        <b>TEAMMATE {index + 1} PLAYER ID</b>
        <input
          value={value}
          onChange={(event) => onChange(index, event.target.value.toUpperCase())}
          placeholder="M00000B"
          aria-label={`Teammate ${index + 1} Player ID`}
        />
      </span>
      {value.trim() !== '' && <Check className="join-mate-check" size={22} />}
    </label>)}
    <p className="join-mates-count">{filledCount} of {mateIds.length} teammates added{filledCount === 0 ? ' — you can enter alone' : ''}</p>
    <div className="join-mates-actions">
      <button type="button" className="join-mates-back" onClick={onBack} disabled={submitting}>BACK</button>
      <button type="button" className="join-premium-enter join-mates-submit" onClick={onSubmit} disabled={submitting}>
        {submitting ? <><Loader2 size={26} className="spin" /> PROCESSING</> : <>SUBMIT{filledCount > 0 ? ` — ${filledCount} PLAYERS` : ' — ENTER ALONE'}</>}
      </button>
    </div>
  </div>;
}
