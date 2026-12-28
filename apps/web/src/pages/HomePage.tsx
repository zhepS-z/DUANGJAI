import { motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { CardImage } from '../components/CardImage.tsx';

const fan = [
  ['major-18', 'The Moon'],
  ['major-06', 'The Lovers'],
  ['major-17', 'The Star'],
  ['major-10', 'Wheel of Fortune'],
  ['major-19', 'The Sun'],
] as const;

const modes = [
  { to: '/reading?mode=pick', card: 'major-01', title: 'The Magician', name: 'เลือกไพ่เอง', text: 'สับไพ่ หมุนโต๊ะ แล้วหยิบ 5 ใบที่สะดุดใจจากทั้งสำรับ' },
  { to: '/reading?mode=auto', card: 'major-10', title: 'Wheel of Fortune', name: 'ให้สำรับเลือก', text: 'เลือกเรื่องที่อยากถาม แล้วนั่งดูไพ่เปิดเองทีละใบ' },
  { to: '/reading/love', card: 'major-06', title: 'The Lovers', name: 'ไพ่ความสัมพันธ์', text: 'อ่านเรื่องของคนสองคน จากไพ่ MBTI และวันเกิดของทั้งคู่' },
] as const;

const lenses = {
  INFJ: 'การอยู่เงียบ ๆ เป็นที่ชาร์จพลังของคุณอยู่แล้ว ไพ่จึงไม่ได้บอกให้ปลีกตัวเพิ่ม แต่ถามว่าคำตอบที่คุณเก็บไว้คนเดียวนั้น พร้อมเล่าให้ใครฟังหรือยัง',
  ENFP: 'คุณมักคิดออกตอนได้คุยกับคนอื่น ไพ่ใบนี้จึงชวนลองสิ่งที่ฝืนนิสัย คือปิดแชตสักหนึ่งเย็น แล้วดูว่าไอเดียไหนยังอยู่เมื่อไม่มีใครเชียร์',
  ESTJ: 'คุณเคยชินกับการลงมือทันที โคมของฤๅษีส่องได้แค่ก้าวเดียว ไพ่จึงชวนเว้นช่องว่างก่อนตัดสินใจ แทนการเติมงานลงไปให้เต็ม',
} as const;

export function HomePage() {
  const [open, setOpen] = useState<boolean[]>([false, false, true, false, false]);
  const [type, setType] = useState<keyof typeof lenses>('INFJ');
  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <h1>เปิดไพ่<br />แล้วฟังใจตัวเอง</h1>
          <p className="lead">โต๊ะไพ่ทาโรต์สามมิติครบ 78 ใบ คำอ่านเชื่อมไพ่ทั้งห้าเป็นเรื่องเดียว และปรับตาม MBTI กับวันเกิดของคุณ</p>
          <div className="row">
            <Link className="btn btn--gold" to="/reading">เริ่มเปิดไพ่</Link>
            <Link className="btn" to="/deck">ดูทั้งสำรับ</Link>
          </div>
        </div>
        <div className="hero__fan">
          {fan.map(([id, title], i) => (
            <motion.div
              key={id}
              className="hero__card"
              style={{ zIndex: i === 2 ? 3 : 2 - Math.abs(i - 2) + 1 }}
              initial={{ opacity: 0, x: '-50%', y: 140, rotate: 0 }}
              animate={{ opacity: 1, x: `${-50 + (i - 2) * 42}%`, y: Math.abs(i - 2) ** 1.6 * 16, rotate: (i - 2) * 9 }}
              transition={{ delay: 0.12 * i, type: 'spring', stiffness: 60, damping: 13 }}
            >
              <CardImage src={`/cards/${id}.svg`} title={title} faceUp={open[i]} onClick={() => setOpen(open.map((v, k) => (k === i ? !v : v)))} />
            </motion.div>
          ))}
        </div>
      </section>

      <section className="band">
        <h2>สามวิธีเปิดไพ่</h2>
        <div className="modes">
          {modes.map((m) => (
            <Link key={m.to} to={m.to} className="mode">
              <CardImage src={`/cards/${m.card}.svg`} title={m.title} />
              <span className="mode__text">
                <strong>{m.name}</strong>
                <span>{m.text}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="band split">
        <CardImage className="split__card" src="/cards/major-09.svg" title="The Hermit" />
        <div>
          <h2>ไพ่ใบเดียวกัน<br />คนละคำอ่าน</h2>
          <p>The Hermit พูดถึงการถอยมามองข้างใน แต่คำชวนคิดของคนที่ชอบความเงียบ กับคนที่คิดออกตอนได้คุย ไม่ควรเหมือนกัน ลองสลับดู</p>
          <div className="tabs" role="group" aria-label="เลือก MBTI ตัวอย่าง">
            {(Object.keys(lenses) as (keyof typeof lenses)[]).map((k) => (
              <button key={k} type="button" aria-pressed={type === k} onClick={() => setType(k)}>{k}</button>
            ))}
          </div>
          <motion.blockquote key={type} className="quote" aria-live="polite" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>{lenses[type]}</motion.blockquote>
          <Link className="link" to="/mbti">ดู MBTI ทั้ง 16 แบบ</Link>
        </div>
      </section>

      <section className="band paths">
        <svg viewBox="0 0 1100 260" aria-hidden="true">
          <motion.path d="M0 130H300C440 130 470 40 620 40H1100" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.6 }} />
          <motion.path d="M0 130H300C440 130 470 220 620 220H1100" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, delay: 0.2 }} />
          <circle cx="300" cy="130" r="7" />
        </svg>
        <div className="paths__copy">
          <h2>ถ้าหากเส้นทางของเราต่างออกไป</h2>
          <p>ถ้าคุยกันตรงกว่านี้ ถ้าเป็นเพื่อนกันต่อ ถ้าลองอีกครั้ง สำรวจหกเส้นทางสมมติของคนสองคน ว่าอะไรอาจดีขึ้น และอะไรที่ยังต้องระวัง</p>
          <Link className="btn" to="/what-if">ลองจินตนาการ</Link>
        </div>
      </section>
    </>
  );
}
