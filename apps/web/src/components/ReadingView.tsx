import { getCardById, topics, type Reading, type RelationshipAnalysis } from '@duangjai/core';
import { motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { CardImage } from './CardImage.tsx';

export function RelationshipSections({ analysis }: { analysis: RelationshipAnalysis }) {
  return (
    <>
      <div className="people">
        {analysis.people.map((p, i) => (
          <div key={i}>
            <h3>{p.name}</h3>
            {p.mbti && <p>{p.mbti} {p.mbtiName} {p.tendencies}</p>}
            {p.sign && <p>{p.sign}</p>}
            {p.birthCard && <p>ไพ่ประจำวันเกิด {p.birthCard.name}: {p.birthCard.themes}</p>}
            {!p.mbti && !p.sign && <p className="muted">ยังไม่มีข้อมูลเพิ่มเติม</p>}
          </div>
        ))}
      </div>
      {analysis.note && <p className="notice">{analysis.note}</p>}
      <div className="sections">
        {analysis.sections.map((s) => (
          <motion.section key={s.id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}>
            <h3>{s.title}</h3>
            <ul className="lines">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </motion.section>
        ))}
      </div>
    </>
  );
}

const List = ({ title, items }: { title: string; items: string[] }) => items.length > 0 && (
  <section><h3>{title}</h3><ul className="lines">{items.map((x) => <li key={x}>{x}</li>)}</ul></section>
);

export function ReadingView({ reading, actions }: { reading: Reading; actions?: ReactNode }) {
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setOpened((n) => { if (n >= 4) clearInterval(timer); return n + 1; }), 260);
    return () => clearInterval(timer);
  }, []);
  const topic = reading.relationship || reading.spread === 'relationship' ? 'ความสัมพันธ์' : topics.find((t) => t.id === reading.topic)!.label;
  return (
    <article className="result">
      <header className="result__head">
        <p className="muted">คำอ่านเรื่อง{topic}</p>
        <h1>{reading.summary}</h1>
      </header>
      <ol className="result__cards">
        {reading.cards.map((c, i) => (
          <li key={c.position.id}>
            <CardImage src={getCardById(c.cardId).artwork.front} title={getCardById(c.cardId).name} reversed={c.orientation === 'reversed'} faceUp={i < opened} onClick={() => document.getElementById(`card-${i}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })} />
            <span>{c.position.label}</span>
          </li>
        ))}
      </ol>
      <section className="result__story">
        <h2>เรื่องที่ไพ่ทั้งห้าเล่า</h2>
        {reading.narrative.map((p) => <p key={p}>{p}</p>)}
      </section>
      {actions}
      <section>
        <h2>ความหมายทีละใบ</h2>
        {reading.cards.map((c, i) => {
          const card = getCardById(c.cardId);
          return (
            <motion.div key={c.position.id} id={`card-${i}`} className="result__card" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}>
              <CardImage src={card.artwork.front} title={card.name} reversed={c.orientation === 'reversed'} />
              <div>
                <p className="muted">{c.position.label}: {c.position.hint}</p>
                <h3>{card.name} <span className="muted">{card.name_th}{c.orientation === 'reversed' ? ' กลับหัว' : ' หัวตั้ง'}</span></h3>
                <p className="result__main">{c.interpretation}</p>
                <dl>
                  <dt>สัญลักษณ์ในภาพ</dt><dd>{c.symbolism}</dd>
                  {c.mbtiPerspective && <><dt>มุมของ MBTI</dt><dd>{c.mbtiPerspective}</dd></>}
                  {c.birthContext && <><dt>สัญลักษณ์วันเกิด</dt><dd>{c.birthContext}</dd></>}
                </dl>
              </div>
            </motion.div>
          );
        })}
      </section>
      {reading.relationship && <section><h2>เรื่องของคนสองคน</h2><RelationshipSections analysis={reading.relationship} /></section>}
      <section>
        <h2>เก็บไปใช้ต่อ</h2>
        <div className="sections">
          <List title="ลองทำ" items={reading.guidance} />
          <List title="ลองถามตัวเอง" items={reading.reflectionQuestions} />
          <List title="สิ่งที่หนุนคุณ" items={reading.strengths} />
          <List title="สิ่งที่ควรดูแล" items={reading.challenges} />
        </div>
      </section>
      {reading.birth && (
        <section className="result__birth">
          <h2>{reading.birth.headline}</h2>
          <p>{reading.birth.detail}</p>
          {reading.birth.timeNote && <p>{reading.birth.timeNote}</p>}
          <p className="muted">ส่วนนี้เป็นสัญลักษณ์ตามความเชื่อดั้งเดิม ไม่ใช่ข้อเท็จจริงทางวิทยาศาสตร์</p>
        </section>
      )}
      {reading.mbti && <p className="muted">MBTI เป็นกรอบที่ประเมินด้วยตัวเอง คนที่ได้แบบเดียวกันไม่จำเป็นต้องเหมือนกัน <Link className="link" to={`/mbti/${reading.mbti}`}>อ่านเรื่อง {reading.mbti}</Link></p>}
    </article>
  );
}
