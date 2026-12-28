import { topics } from '@duangjai/core';
import { motion } from 'motion/react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { CardImage } from '../components/CardImage.tsx';
import { useProfile } from '../state/profile.ts';
import { useReading, type ReadingMode } from '../state/reading.ts';

const modes: { id: ReadingMode; card: string; title: string; name: string; text: string }[] = [
  { id: 'pick', card: 'major-01', title: 'The Magician', name: 'เลือกไพ่เอง', text: 'สับไพ่แล้วหยิบห้าใบด้วยตัวเอง' },
  { id: 'auto', card: 'major-10', title: 'Wheel of Fortune', name: 'ให้สำรับเลือก', text: 'ระบบสุ่มและเปิดไพ่ให้ทีละใบ' },
  { id: 'love', card: 'major-06', title: 'The Lovers', name: 'ไพ่ความสัมพันธ์', text: 'อ่านเรื่องของคนสองคน' },
];

export function ReadingPage() {
  const [params, setParams] = useSearchParams();
  const { topic, set } = useReading();
  const { profile, status } = useProfile();
  const navigate = useNavigate();
  const mode = modes.find((m) => m.id === params.get('mode'))?.id ?? 'pick';
  const start = () => {
    if (mode === 'love') return void navigate('/reading/love');
    set({ mode, cards: [] });
    void navigate('/reading/table');
  };
  return (
    <section className="page">
      <h1>อยากเปิดไพ่แบบไหน</h1>
      <div className="choose">
        {modes.map((m) => (
          <button key={m.id} type="button" className="choice" aria-pressed={mode === m.id} onClick={() => setParams({ mode: m.id }, { replace: true })}>
            <CardImage src={`/cards/${m.card}.svg`} title={m.title} faceUp={mode === m.id} />
            <strong>{m.name}</strong>
            <span>{m.text}</span>
          </button>
        ))}
      </div>
      {mode !== 'love' && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <h2>เรื่องที่อยากถาม</h2>
          <div className="topics">
            {topics.map((t) => (
              <button key={t.id} type="button" className="topic" aria-pressed={topic === t.id} onClick={() => set({ topic: t.id })}>
                <strong>{t.label}</strong><span>{t.question}</span>
              </button>
            ))}
          </div>
          <p className="notice">
            {profile
              ? <>คำอ่านจะปรับตามวันเกิด{profile.mbti && ` และ ${profile.mbti}`} ของคุณ <Link className="link" to="/profile">แก้ไขข้อมูล</Link></>
              : <>ยังไม่มีวันเกิดของคุณ คำอ่านจะใช้ความหมายไพ่อย่างเดียว {status === 'ready' && <Link className="link" to="/profile?next=reading">ใส่ข้อมูลเพื่อปรับคำอ่าน</Link>}</>}
          </p>
        </motion.div>
      )}
      <button type="button" className="btn btn--gold" onClick={start}>{mode === 'love' ? 'ใส่ข้อมูลสองคน' : 'ไปที่โต๊ะไพ่'}</button>
    </section>
  );
}
