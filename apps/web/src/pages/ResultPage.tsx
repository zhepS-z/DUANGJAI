import type { Reading, ReadingInput } from '@duangjai/core';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Loading } from '../components/Loading.tsx';
import { ReadingView } from '../components/ReadingView.tsx';
import { errorText } from '../services/api.ts';
import { interpret, saveReading, shareReading, toPerson } from '../services/readings.ts';
import { useProfile } from '../state/profile.ts';
import { useReading } from '../state/reading.ts';
import { useSettings } from '../state/settings.ts';

export function ResultPage() {
  const { mode, topic, cards, other, relationshipType, savedId, set } = useReading();
  const { profile, status } = useProfile();
  const { useMbti, useBirth } = useSettings();
  const [reading, setReading] = useState<Reading | null>(null);
  const [offline, setOffline] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const input = useMemo<ReadingInput>(() => {
    const use = { mbti: useMbti, birth: useBirth };
    return {
      topic, cards,
      ...(profile && { person: toPerson(profile, use) }),
      ...(mode === 'love' && { relationship: { kind: relationshipType, other: toPerson(other, use) } }),
    };
  }, [mode, topic, cards, other, relationshipType, profile, useMbti, useBirth]);

  useEffect(() => {
    if (cards.length !== 5 || status === 'loading') return;
    let current = true;
    interpret(input).then(({ value, offline: off }) => { if (current) { setReading(value); setOffline(off); } }, (e) => current && setError(errorText(e)));
    return () => { current = false; };
  }, [input, cards.length, status]);

  if (cards.length !== 5) {
    return <section className="page page--narrow center"><h1>ยังไม่มีไพ่ที่เปิดไว้</h1><p className="lead">เลือกไพ่ห้าใบก่อน แล้วคำอ่านจะอยู่ที่หน้านี้</p><Link className="btn btn--gold" to="/reading">เริ่มเปิดไพ่</Link></section>;
  }
  if (error) return <section className="page page--narrow center"><h1>อ่านไพ่ไม่สำเร็จ</h1><p className="lead">{error}</p><button type="button" className="btn" onClick={() => location.reload()}>ลองใหม่</button></section>;
  if (!reading) return <Loading label="กำลังเรียงเรื่องจากไพ่ทั้งห้า" />;

  const act = async (work: () => Promise<string>) => {
    setBusy(true);
    setMessage('');
    try { setMessage(await work()); } catch (e) { setMessage(errorText(e)); }
    setBusy(false);
  };
  const save = async () => {
    if (savedId) return savedId;
    const id = await saveReading(mode, input);
    set({ savedId: id });
    return id;
  };
  return (
    <div className="page">
      {offline && <p className="notice" role="status">ติดต่อเซิร์ฟเวอร์ไม่ได้ คำอ่านนี้สร้างในเครื่องของคุณและยังบันทึกไม่ได้</p>}
      <ReadingView
        reading={reading}
        actions={
          <div className="result__actions">
            <button type="button" className="btn btn--gold" disabled={busy || !!savedId} onClick={() => void act(async () => { await save(); return 'บันทึกแล้ว ดูย้อนหลังได้ในหน้าบันทึก'; })}>{savedId ? 'บันทึกแล้ว' : 'บันทึกคำอ่าน'}</button>
            <button type="button" className="btn" disabled={busy} onClick={() => void act(async () => ({ copied: 'คัดลอกลิงก์แล้ว ลิงก์นี้ไม่แสดงชื่อ วันเกิด MBTI หรือข้อมูลของอีกฝ่าย', shared: 'แชร์แล้ว', cancelled: '' })[await shareReading(await save())])}>แชร์ลิงก์</button>
            <Link className="btn" to="/reading">เปิดไพ่ใหม่</Link>
            <p role="status">{message}</p>
          </div>
        }
      />
    </div>
  );
}
