import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { PersonFields } from '../components/PersonFields.tsx';
import { errorText } from '../services/api.ts';
import { features } from '../features.ts';
import { useProfile } from '../state/profile.ts';
import { emptyPerson } from '../state/reading.ts';

export function ProfilePage() {
  const { profile, status, save } = useProfile();
  const [draft, setDraft] = useState(profile ?? emptyPerson);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  useEffect(() => { if (profile) setDraft(profile); }, [profile]);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await save(draft);
      if (params.get('next') === 'reading') return void navigate('/reading?step=setup');
      setFailed(false);
      setMessage('บันทึกแล้ว คำอ่านครั้งต่อไปจะใช้ข้อมูลนี้');
    } catch (err) {
      setFailed(true);
      setMessage(errorText(err));
    }
  };
  return (
    <form className="page page--narrow" onSubmit={(e) => void submit(e)}>
      <h1>ข้อมูลของฉัน</h1>
      <p className="lead">ใช้ปรับคำอ่านให้เข้ากับคุณ และไม่แสดงให้ใครเห็น แก้ไขหรือลบได้ทุกเมื่อ</p>
      {status === 'offline' && <p className="notice notice--error">ติดต่อเซิร์ฟเวอร์ไม่ได้ ตอนนี้จึงยังบันทึกข้อมูลไม่ได้</p>}
      <PersonFields value={draft} onChange={setDraft} requireDate />
      <p className="muted">ถ้าไม่ทราบเวลาเกิด เว้นว่างไว้ได้ เราจะไม่เดาให้{features.mbti && ' ส่วน MBTI เป็นกรอบที่ประเมินด้วยตัวเอง ไม่ใช่ผลวินิจฉัย'}</p>
      <button type="submit" className="btn btn--primary">บันทึกข้อมูล</button>
      <p className={failed ? 'notice notice--error' : ''} role="status">{message}</p>
    </form>
  );
}
