import type { FormEvent } from 'react';
import { ArrowLeft, Crown, Info, Loader2, Users } from 'lucide-react';

type JoinMateIdsStepProps = {
  groupName: string;
  groupType: 'clan' | 'team';
  mateIds: string[];
  submitting: boolean;
  onChange: (index: number, value: string) => void;
  onBack: () => void;
  onSubmit: (event: FormEvent) => void;
};

export default function JoinMateIdsStep({ groupName, groupType, mateIds, submitting, onChange, onBack, onSubmit }: JoinMateIdsStepProps) {
  const filled = mateIds.map((value) => value.trim()).filter(Boolean);
  const unique = new Set(filled.map((value) => value.toUpperCase()));
  const complete = filled.length === mateIds.length && unique.size === mateIds.length;

  return <form onSubmit={onSubmit} className="join-premium-form join-mates-form">
    <button type="button" className="join-mates-back" onClick={onBack}><ArrowLeft size={20} /> Back</button>
    <section className="join-premium-card join-mates-intro">
      <span>ADD YOUR MATES</span>
      <strong>{groupName}</strong>
      <p>Enter the Player ID of each {groupType === 'clan' ? 'clan' : 'team'} mate. Online mates join the arena automatically. Offline mates are notified and can join later at no extra cost.</p>
    </section>

    {mateIds.map((value, index) => <label className="join-premium-field" key={index}>
      <div className="join-field-icon"><Users size={28} /></div>
      <span><b>MATE {index + 1} PLAYER ID</b><input value={value} onChange={(event) => onChange(index, event.target.value.toUpperCase())} placeholder="Player ID" aria-label={`Mate ${index + 1} Player ID`} required /></span>
      <Info size={23} />
    </label>)}

    <button className="join-premium-enter" type="submit" disabled={submitting || !complete}>
      {submitting ? <><Loader2 size={26} className="spin" /> PROCESSING</> : <><Crown size={40} fill="currentColor" /> SUBMIT AND ENTER</>}
    </button>
  </form>;
}
