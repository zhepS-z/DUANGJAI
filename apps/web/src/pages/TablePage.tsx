import { cardName, cryptoRandomInt, fiveCardSpread, getAllCards, getCardById, relationshipSpread, shuffleDeck, topics, type DrawnCard } from '@duangjai/core';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useRef, useState } from 'react';
import { BookOpen, Hand, Shuffle } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router';
import { sounds } from '../audio/SoundEngine.ts';
import { FlatTable } from '../components/FlatTable.tsx';
import { SceneChrome } from '../components/SceneChrome.tsx';
import { TarotTable } from '../components/TarotTable.tsx';
import { useReading } from '../state/reading.ts';
import type { TarotScene } from '../three/TarotScene.ts';

const faceIndex = new Map(getAllCards().map((c, i) => [c.id, i]));
const fiveLabels = fiveCardSpread.positions.map((p) => p.label);
const loveLabels = relationshipSpread.positions.map((p) => p.label);
const none = [null, null, null, null, null] as (number | null)[];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Phase = 'loading' | 'start' | 'shuffling' | 'choosing' | 'drawing' | 'done';

export function TablePage() {
  const { mode, topic, deck: chosenDeck, set } = useReading();
  const deckId = chosenDeck ?? 'full';
  const navigate = useNavigate();
  const labels = mode === 'love' ? loveLabels : fiveLabels;
  const scene = useRef<TarotScene>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [flat, setFlat] = useState(false);
  const [deck, setDeck] = useState<DrawnCard[]>([]);
  const deckRef = useRef<DrawnCard[]>([]);
  /** Arc index held by each position. */
  const picked = useRef<(number | null)[]>([...none]);
  const revealed = useRef<boolean[]>([false, false, false, false, false]);
  const [, redraw] = useState(0);
  const [caption, setCaption] = useState<{ slot: number; card: DrawnCard } | null>(null);
  const run = useRef(0);

  const finishIfReady = useCallback(() => {
    if (!revealed.current.every(Boolean)) return;
    set({ savedId: null, cards: picked.current.map((i) => deckRef.current[i!]!) });
    setPhase('done');
    void scene.current?.focusSpread();
  }, [set]);

  const onPlaced = useCallback((face: number, slot: number) => {
    picked.current[slot] = deckRef.current.findIndex((c) => faceIndex.get(c.cardId) === face);
    redraw((n) => n + 1);
  }, []);
  const onRevealed = useCallback((_: number, slot: number) => {
    revealed.current[slot] = true;
    setCaption({ slot, card: deckRef.current[picked.current[slot]!]! });
    redraw((n) => n + 1);
    finishIfReady();
  }, [finishIfReady]);

  const pickFlat = async (index: number) => {
    const slot = picked.current.indexOf(null);
    if (slot < 0 || picked.current.includes(index)) return;
    sounds.play('slide');
    onPlaced(faceIndex.get(deckRef.current[index]!.cardId)!, slot);
    await wait(500);
    sounds.play('reveal');
    onRevealed(0, slot);
  };
  const take = (index: number) => (flat ? pickFlat(index) : scene.current?.place(index));
  const randomFree = () => {
    const free = deckRef.current.map((_, i) => i).filter((i) => !picked.current.includes(i));
    return free[cryptoRandomInt(free.length)]!;
  };

  const shuffle = async () => {
    const id = ++run.current;
    sounds.unlock();
    setPhase('shuffling');
    setCaption(null);
    picked.current = [...none];
    revealed.current = revealed.current.map(() => false);
    deckRef.current = shuffleDeck(undefined, deckId);
    setDeck(deckRef.current);
    if (flat) { sounds.play('shuffle'); await wait(900); }
    else {
      void scene.current?.resetCamera();
      await scene.current?.shuffleAndSpread(deckRef.current.map((c) => ({ face: faceIndex.get(c.cardId)!, reversed: c.orientation === 'reversed' })));
    }
    if (id !== run.current) return;
    if (mode !== 'auto') return setPhase('choosing');
    setPhase('drawing');
    for (let i = 0; i < labels.length && id === run.current; i++) {
      await take(randomFree());
      await wait(350);
    }
  };

  const next = picked.current.indexOf(null);
  const count = picked.current.filter((p) => p !== null).length;
  const message: Record<Phase, string> = {
    loading: '',
    start: mode === 'love' ? 'นึกถึงคนสองคน แล้วสับไพ่' : topics.find((t) => t.id === topic)?.question ?? '',
    shuffling: 'กำลังสับไพ่',
    choosing: next >= 0 ? `เลือกไพ่ใบที่ ${next + 1} สำหรับ ${labels[next]}` : 'กำลังเปิดไพ่',
    drawing: next >= 0 ? `สำรับกำลังเลือกไพ่สำหรับ ${labels[next]}` : 'กำลังเปิดไพ่',
    done: 'ไพ่เปิดครบห้าใบแล้ว',
  };

  if (!mode || (mode !== 'love' && !topic)) return <Navigate to="/reading" replace />;
  return (
    <section className={flat ? 'reading reading--flat' : 'reading'}>
      <h1 className="visually-hidden">โต๊ะไพ่ทาโรต์</h1>
      {!flat && (
        <TarotTable
          ref={scene} mode="draw" deck={deckId} slotLabels={labels} label="โต๊ะไพ่สามมิติ ใช้ลูกศรซ้ายขวาเพื่อเลื่อนดูไพ่ กด Enter เพื่อเลือก"
          onReady={() => setPhase('start')} onPlaced={onPlaced} onRevealed={onRevealed}
          onFailed={() => { run.current++; picked.current = [...none]; setFlat(true); setPhase('start'); }}
        />
      )}
      <SceneChrome back="/reading?step=setup" backLabel="กลับไปเลือกใหม่" {...(!flat && { onReset: () => void scene.current?.resetCamera(), onZoom: (f: number) => void scene.current?.zoom(f) })} />
      <div className="hud hud--top">
        <AnimatePresence mode="wait">
          <motion.p key={message[phase]} className="reading__message" role="status" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>{message[phase]}</motion.p>
        </AnimatePresence>
      </div>
      {flat && phase !== 'start' && phase !== 'shuffling' && <FlatTable deck={deck} picked={picked.current} labels={labels} revealed={revealed.current} onPick={(i) => { if (phase === 'choosing') void pickFlat(i); }} />}
      <AnimatePresence>
        {caption && phase !== 'done' && (
          <motion.div key={caption.slot} className="reading__caption" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <strong>{cardName(getCardById(caption.card.cardId))}{caption.card.orientation === 'reversed' && ' กลับหัว'}</strong>
            <span>{labels[caption.slot]}</span>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="hud hud--bottom">
        {phase === 'start' && <button type="button" className="btn btn--primary" onClick={() => void shuffle()}><Shuffle aria-hidden="true" />สับไพ่</button>}
        {phase === 'choosing' && count < 5 && <button type="button" className="btn btn--small" onClick={() => void take(randomFree())}><Hand aria-hidden="true" />หยิบให้หนึ่งใบ</button>}
        {phase === 'done' && <button type="button" className="btn btn--primary" onClick={() => void navigate('/result')}><BookOpen aria-hidden="true" />อ่านความหมาย</button>}
        {phase === 'done' && <button type="button" className="btn btn--small" onClick={() => void shuffle()}><Shuffle aria-hidden="true" />สับใหม่</button>}
      </div>
    </section>
  );
}
