import { cardName, getCardById, themes, type Reading } from '@duangjai/core';
import { Check, Leaf, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useId, useState } from 'react';
import { sounds } from '../audio/SoundEngine.ts';
import { emptyEntry, takeawayKey, useTakeaway } from '../state/takeaway.ts';
import { CardImage } from './CardImage.tsx';

function Steps({ items, done, onToggle }: { items: string[]; done: number[]; onToggle(i: number): void }) {
  const count = items.filter((_, i) => done.includes(i)).length;
  const status = count === 0 ? 'เลือกข้อที่ง่ายที่สุดก่อนก็ได้' : count === items.length ? 'ครบทุกข้อแล้ว เก่งมาก' : `ทำแล้ว ${count} จาก ${items.length} ข้อ`;
  return (
    <section className="steps">
      <h3>ลองทำ</h3>
      <p className="muted" role="status">{status}</p>
      <span className="steps__bar" aria-hidden="true"><span style={{ transform: `scaleX(${count / items.length})` }} /></span>
      <ul>
        {items.map((text, i) => (
          <li key={text}>
            <label className="step">
              <input type="checkbox" checked={done.includes(i)} onChange={() => { sounds.play('place'); onToggle(i); }} />
              <span className="step__tick" aria-hidden="true"><Check /></span>
              <span>{text}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Questions({ reading, notes, onNote }: { reading: Reading; notes: Record<number, string>; onNote(i: number, text: string): void }) {
  const items = reading.reflectionQuestions;
  // Questions come from the last three cards. Two that shared a theme are merged into one
  const cards = items.map((q, i) => (items.length === 3 ? undefined : reading.cards.slice(2).find((c) => themes[c.theme].question === q)) ?? reading.cards[i + 2]!);
  const [opened, setOpened] = useState(() => items.map((_, i) => !!notes[i]));
  const [current, setCurrent] = useState(() => items.findIndex((_, i) => !!notes[i]));
  const id = useId();
  const open = (i: number) => {
    if (!opened[i]) { sounds.play('reveal'); setOpened(opened.map((o, n) => o || n === i)); }
    setCurrent(i);
  };
  return (
    <section className="ask">
      <h3>ลองถามตัวเอง</h3>
      <p className="muted">ใต้ไพ่แต่ละใบมีคำถามรออยู่</p>
      <div className="ask__cards">
        {items.map((q, i) => {
          const card = getCardById(cards[i]!.cardId);
          return <CardImage key={q} className={i === current ? 'is-current' : ''} src={card.artwork.front} title={card.name} reversed={cards[i]!.orientation === 'reversed'} faceUp={opened[i]!} label={opened[i] ? `ดูคำถามที่ ${i + 1} จาก ${cardName(card)}` : `พลิกคำถามที่ ${i + 1}`} onClick={() => open(i)} />;
        })}
      </div>
      <div className="ask__panel" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {current < 0 ? <p key="empty" className="ask__empty">แตะไพ่ใบไหนก่อนก็ได้</p> : (
            <motion.div key={current} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
              <label htmlFor={id}>{items[current]}</label>
              <textarea id={id} rows={3} maxLength={500} placeholder="จดคำตอบสั้น ๆ ไว้ตรงนี้" value={notes[current] ?? ''} onChange={(e) => onNote(current, e.target.value)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

/** Lines from the engine start with the name of their card or MBTI type. Readings saved earlier have the English name only. */
function Insights({ items, reading }: { items: string[]; reading: Reading }) {
  return (
    <ul className="insights">
      {items.map((text) => {
        const drawn = reading.cards.find((c) => text.startsWith(getCardById(c.cardId).name));
        if (!drawn) return <li key={text}><p>{text}</p></li>;
        const card = getCardById(drawn.cardId);
        return (
          <li key={text}>
            <CardImage src={card.artwork.front} title={card.name} reversed={drawn.orientation === 'reversed'} />
            <div><strong>{cardName(card)}{drawn.orientation === 'reversed' && ' กลับหัว'}</strong><p>{text.slice(text.indexOf(': ') + 2)}</p></div>
          </li>
        );
      })}
    </ul>
  );
}

export function Takeaway({ reading }: { reading: Reading }) {
  const key = takeawayKey(reading);
  const entry = useTakeaway((s) => s.entries[key]) ?? emptyEntry;
  const { toggle, note } = useTakeaway.getState();
  return (
    <section className="takeaway">
      <h2>เก็บไปใช้ต่อ</h2>
      <div className="takeaway__play">
        <Steps items={reading.guidance} done={entry.done} onToggle={(i) => toggle(key, i)} />
        <Questions key={key} reading={reading} notes={entry.notes} onNote={(i, text) => note(key, i, text)} />
      </div>
      <p className="muted takeaway__private">สิ่งที่ติ๊กและจดไว้อยู่ในเบราว์เซอร์นี้เท่านั้น และไม่ติดไปกับลิงก์ที่แชร์</p>
      <div className="sections">
        {reading.strengths.length > 0 && <section><h3 className="insights__title"><Sun aria-hidden="true" />สิ่งที่หนุนคุณ</h3><Insights items={reading.strengths} reading={reading} /></section>}
        {reading.challenges.length > 0 && <section><h3 className="insights__title"><Leaf aria-hidden="true" />สิ่งที่ควรดูแล</h3><Insights items={reading.challenges} reading={reading} /></section>}
      </div>
    </section>
  );
}
