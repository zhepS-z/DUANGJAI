import { drawCards, getCardById, listScenarios, type DrawnCard, type RelationshipAnalysis, type ScenarioId, type WhatIfResult } from '@duangjai/core';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CardImage } from '../components/CardImage.tsx';
import { PersonFields } from '../components/PersonFields.tsx';
import { RelationshipSections } from '../components/ReadingView.tsx';
import { errorText } from '../services/api.ts';
import { analyse, toPerson, whatIf } from '../services/readings.ts';
import { useProfile } from '../state/profile.ts';
import { emptyPerson, relationshipTypes, useReading } from '../state/reading.ts';

export function WhatIfPage() {
  const profile = useProfile((s) => s.profile);
  const { other, set, choose, ...reading } = useReading();
  const relationshipType = reading.relationshipType ?? 'crush';
  const [self, setSelf] = useState(profile ?? emptyPerson);
  const [analysis, setAnalysis] = useState<RelationshipAnalysis | null>(null);
  const [scenario, setScenario] = useState<ScenarioId | null>(null);
  const [card, setCard] = useState<DrawnCard | null>(null);
  const [result, setResult] = useState<WhatIfResult | null>(null);
  const [error, setError] = useState('');
  const paths = useRef<HTMLDivElement>(null);
  const outcome = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  useEffect(() => { if (profile) setSelf(profile); }, [profile]);
  const show = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      setAnalysis((await analyse(relationshipType, toPerson(self), toPerson(other))).value);
      setScenario(null);
      setResult(null);
      requestAnimationFrame(() => show(paths.current));
    } catch (err) { setError(errorText(err)); }
  };
  const explore = async (id: ScenarioId) => {
    const current = ++request.current;
    const drawn = drawCards(1)[0]!;
    setScenario(id);
    setResult(null);
    setCard(drawn);
    setError('');
    try {
      // The card stays face down for a beat, then turns with the answer
      const [{ value }] = await Promise.all([whatIf(id, toPerson(self), toPerson(other), drawn), new Promise((r) => setTimeout(r, 700))]);
      if (current !== request.current) return;
      setResult(value);
      requestAnimationFrame(() => show(outcome.current));
    } catch (err) { if (current === request.current) setError(errorText(err)); }
  };

  return (
    <section className="page">
      <h1>ถ้าหากเส้นทางของเราต่างออกไป</h1>
      <p className="lead">สำรวจความเป็นไปได้ของคนสองคน ทุกเส้นทางเป็นเรื่องสมมติเพื่อชวนคิด ไม่ได้บอกว่าอะไรจะเกิดขึ้นจริง และตัดสินแทนไม่ได้ว่าใครควรอยู่กับใคร</p>
      <form onSubmit={(e) => void submit(e)}>
        <div className="tabs" role="group" aria-label="อีกฝ่ายคือใคร">
          {relationshipTypes.map(([id, label]) => <button key={id} type="button" aria-pressed={relationshipType === id} onClick={() => choose({ relationshipType: id })}>{label}</button>)}
        </div>
        <div className="pair">
          <fieldset><legend>คุณ</legend><PersonFields value={self} onChange={setSelf} /></fieldset>
          <fieldset><legend>อีกฝ่าย</legend><PersonFields value={other} onChange={(v) => set({ other: v })} nameLabel="ชื่อหรือชื่อเล่น" /></fieldset>
        </div>
        <button type="submit" className="btn btn--primary">ดูเรื่องของสองคน</button>
      </form>
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {analysis && (
        <motion.div ref={paths} className="whatif" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
          <RelationshipSections analysis={analysis} />
          <h2>เลือกเส้นทางที่อยากลองเดิน</h2>
          <div className="scenarios">
            {listScenarios().map((s) => (
              <button key={s.id} type="button" className="scenario" aria-pressed={scenario === s.id} onClick={() => void explore(s.id)}>
                <svg viewBox="0 0 120 40" aria-hidden="true"><path d="M0 20H40C60 20 60 6 80 6H120" /><path d="M0 20H40C60 20 60 34 80 34H120" /><circle cx="40" cy="20" r="3.5" /></svg>
                {s.title}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            {scenario && card && (
              <motion.div key={scenario + card.cardId} ref={outcome} className="outcome" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="outcome__card"><CardImage src={getCardById(card.cardId).artwork.front} title={getCardById(card.cardId).name} reversed={card.orientation === 'reversed'} faceUp={!!result} /></div>
                <div aria-live="polite">
                  <h2>{listScenarios().find((s) => s.id === scenario)!.title}</h2>
                  {result ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                      <p className="quote">{result.description}</p>
                      <h3>สิ่งที่อาจดีขึ้น</h3><ul className="lines">{result.positives.map((x) => <li key={x}>{x}</li>)}</ul>
                      <h3>สิ่งที่อาจยาก</h3><ul className="lines">{result.challenges.map((x) => <li key={x}>{x}</li>)}</ul>
                      <h3>คุยกันอย่างไร</h3><ul className="lines">{result.communication.map((x) => <li key={x}>{x}</li>)}</ul>
                      <h3>ไพ่ชวนคิด</h3><p>{result.reflection.text}</p><p className="quote">{result.reflection.question}</p>
                    </motion.div>
                  ) : <p className="muted">กำลังเปิดไพ่ให้เส้นทางนี้</p>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="muted">ถ้าความสัมพันธ์ทำให้คุณกลัวหรือไม่ปลอดภัย ให้คุยกับคนที่ไว้ใจหรือผู้เชี่ยวชาญ แทนการหาคำตอบจากไพ่</p>
        </motion.div>
      )}
    </section>
  );
}
