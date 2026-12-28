import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { PersonFields } from '../components/PersonFields.tsx';
import { errorText } from '../services/api.ts';
import { useProfile } from '../state/profile.ts';
import { emptyPerson, relationshipTypes, useReading } from '../state/reading.ts';

export function LovePage() {
  const { profile, status, save } = useProfile();
  const { other, relationshipType, set } = useReading();
  const [self, setSelf] = useState(profile ?? emptyPerson);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useEffect(() => { if (profile) setSelf(profile); }, [profile]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (JSON.stringify(self) !== JSON.stringify(profile) && status !== 'offline') await save(self);
      set({ mode: 'love', topic: 'love', cards: [] });
      void navigate('/reading/table');
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <form className="page" onSubmit={(e) => void submit(e)}>
      <h1>เรื่องของคนสองคน</h1>
      <p className="lead">ไพ่ไม่รู้ความคิดจริงของอีกฝ่าย คำอ่านนี้เสนอมุมที่เป็นไปได้ ให้คุณเอาไปคุยหรือคิดต่อ</p>
      <div className="tabs" role="group" aria-label="อีกฝ่ายคือใคร">
        {relationshipTypes.map(([id, label]) => <button key={id} type="button" aria-pressed={relationshipType === id} onClick={() => set({ relationshipType: id })}>{label}</button>)}
      </div>
      <div className="pair">
        <fieldset><legend>คุณ</legend><PersonFields value={self} onChange={setSelf} requireDate /></fieldset>
        <fieldset><legend>อีกฝ่าย</legend><PersonFields value={other} onChange={(v) => set({ other: v })} nameLabel="ชื่อหรือชื่อเล่น" /></fieldset>
      </div>
      <p className="muted">วันและเวลาเกิดของอีกฝ่ายจะไม่ถูกเก็บไว้กับคำอ่าน ถ้าคุณบันทึกคำอ่าน จะมีแค่ราศีและไพ่ประจำวันเกิดที่คำนวณได้</p>
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      <button type="submit" className="btn btn--gold" disabled={busy}>ไปที่โต๊ะไพ่</button>
    </form>
  );
}
