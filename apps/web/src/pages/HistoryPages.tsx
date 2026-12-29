import { getCardById, topics } from '@duangjai/core';
import { Link2Off, Share2, Sparkles, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CardImage } from '../components/CardImage.tsx';
import { ComingSoonPage } from '../components/ComingSoon.tsx';
import { Loading } from '../components/Loading.tsx';
import { ReadingView } from '../components/ReadingView.tsx';
import { StoryShare } from '../components/StoryShare.tsx';
import { BROWSER_ONLY } from '../services/hosting.ts';
import { ApiError, errorText } from '../services/api.ts';
import { deleteReading, getReading, getShared, listReadings, readingLink, shareReading, stopSharing, type HistoryItem, type StoredReading } from '../services/readings.ts';
import { readingStory } from '../story/content.ts';
import type { Reading } from '@duangjai/core';

const dateText = (iso: string) => new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const isLocked = (e: unknown) => e instanceof ApiError && e.code === 'feature-locked';

const Failed = ({ error }: { error: string }) => (
  <section className="page page--narrow center"><h1>เปิดหน้านี้ไม่ได้</h1><p className="lead">{error}</p><Link className="btn" to="/reading">ไปเปิดไพ่</Link></section>
);

export function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { listReadings().then((r) => { setItems(r.items); setNext(r.next); }, (e) => setError(errorText(e))); }, []);
  if (error) return <Failed error={error} />;
  if (!items) return <Loading label="กำลังเปิดบันทึก" />;
  if (!items.length) return <section className="page page--narrow center"><h1>ยังไม่มีคำอ่านที่บันทึกไว้</h1><p className="lead">หลังเปิดไพ่เสร็จ กดบันทึกคำอ่านเพื่อกลับมาอ่านที่นี่</p><Link className="btn btn--primary" to="/reading">เริ่มเปิดไพ่</Link></section>;
  return (
    <section className="page">
      <h1>บันทึกคำอ่าน</h1>
      <ul className="history">
        {items.map((r, i) => (
          <motion.li key={r.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.05 }}>
            <Link to={`/history/${r.id}`}>
              <span className="history__cards">{r.cards.map((c) => <CardImage key={c.cardId} src={getCardById(c.cardId).artwork.front} title={getCardById(c.cardId).name} reversed={c.orientation === 'reversed'} />)}</span>
              <span>
                <span className="muted">{r.mode === 'love' ? 'ความสัมพันธ์' : topics.find((t) => t.id === r.topic)!.label}, {dateText(r.createdAt)}</span>
                <strong>{r.summary}</strong>
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>
      {next && <button type="button" className="btn" onClick={() => void listReadings(next).then((r) => { setItems([...items, ...r.items]); setNext(r.next); }, (e) => setError(errorText(e)))}>ดูเพิ่ม</button>}
    </section>
  );
}

export function SavedReadingPage() {
  const { id } = useParams();
  const [stored, setStored] = useState<StoredReading | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [locked, setLocked] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const navigate = useNavigate();
  useEffect(() => { getReading(id!).then(setStored, (e) => (isLocked(e) ? setLocked(true) : setError(errorText(e)))); }, [id]);
  if (error) return <Failed error={error} />;
  if (locked) {
    return (
      <ComingSoonPage feature="relationship">
        <p>คำอ่านนี้ยังเก็บไว้ให้ และจะเปิดอ่านได้อีกครั้งเมื่อส่วนนี้พร้อม</p>
        <div className="row">
          <Link className="btn btn--primary" to="/history">กลับไปที่บันทึก</Link>
          <button type="button" className="btn btn--danger" onClick={() => (confirming ? void deleteReading(id!).then(() => navigate('/history'), (e) => setMessage(errorText(e))) : setConfirming(true))}><Trash2 aria-hidden="true" />{confirming ? 'ยืนยันลบ' : 'ลบคำอ่านนี้'}</button>
        </div>
        <p role="status">{message}</p>
      </ComingSoonPage>
    );
  }
  if (!stored) return <Loading label="กำลังเปิดบันทึก" />;
  const attempt = (work: Promise<string>) => void work.then(setMessage, (e) => setMessage(errorText(e)));
  return (
    <div className="page">
      <ReadingView
        reading={stored.reading}
        actions={
          <div className="result__actions">
            <StoryShare content={readingStory(stored.reading)} getLink={async () => { const url = await readingLink(stored.id); setStored({ ...stored, shareToken: 'on' }); return url; }} linkNote="ลิงก์นี้ไม่แสดงชื่อหรือวันเกิดของคุณ" />
            <button type="button" className="btn" onClick={() => attempt(shareReading(stored.id).then((r) => { setStored({ ...stored, shareToken: 'on' }); return r === 'copied' ? 'คัดลอกลิงก์แล้ว' : ''; }))}><Share2 aria-hidden="true" />แชร์ลิงก์</button>
            {stored.shareToken && !BROWSER_ONLY && <button type="button" className="btn" onClick={() => attempt(stopSharing(stored.id).then(() => { setStored({ ...stored, shareToken: null }); return 'ปิดลิงก์แล้ว คนที่มีลิงก์เดิมจะเปิดไม่ได้'; }))}><Link2Off aria-hidden="true" />เลิกแชร์</button>}
            <AnimatePresence mode="wait">
              {confirming ? (
                <motion.span key="yes" className="row" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <button type="button" className="btn btn--danger" onClick={() => void deleteReading(stored.id).then(() => navigate('/history'), (e) => setMessage(errorText(e)))}>ยืนยันลบ</button>
                  <button type="button" className="btn" onClick={() => setConfirming(false)}>ไม่ลบ</button>
                </motion.span>
              ) : <button key="ask" type="button" className="btn btn--danger" onClick={() => setConfirming(true)}><Trash2 aria-hidden="true" />ลบคำอ่านนี้</button>}
            </AnimatePresence>
            <p role="status">{message || `บันทึกเมื่อ ${dateText(stored.createdAt)}`}</p>
          </div>
        }
      />
    </div>
  );
}

export function SharedPage() {
  const { token } = useParams();
  const [reading, setReading] = useState<Reading | null>(null);
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);
  useEffect(() => { getShared(token!).then((r) => setReading(r.reading), (e) => (isLocked(e) ? setLocked(true) : setError(errorText(e)))); }, [token]);
  if (locked) return <ComingSoonPage feature="relationship" />;
  if (error) return <Failed error={error} />;
  if (!reading) return <Loading label="กำลังเปิดคำอ่าน" />;
  return (
    <div className="page">
      <ReadingView reading={reading} actions={<div className="result__actions"><Link className="btn btn--primary" to="/reading">เปิดไพ่ของคุณเอง</Link></div>} />
      <section className="band invite">
        <h2>แล้วไพ่ของคุณจะบอกอะไร</h2>
        <p className="lead">เลือกเรื่องที่อยากรู้แล้วเปิดไพ่ห้าใบได้เลย ไม่ต้องสมัครสมาชิก</p>
        <Link className="btn btn--primary" to="/reading"><Sparkles aria-hidden="true" />เริ่มเปิดไพ่</Link>
      </section>
    </div>
  );
}
