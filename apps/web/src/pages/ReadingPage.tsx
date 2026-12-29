import { deckCards, topics, type DeckId, type FeatureId, type Topic } from '@duangjai/core';
import { ArrowLeft, ArrowRight, Briefcase, ChevronDown, Coins, Compass, Hand, Heart, HeartCrack, HeartHandshake, Layers, MessageCircle, Shuffle, Sprout, Sun, UserRound, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { BubbleGroup } from '../components/glass/BubbleGroup.tsx';
import { GlassChip, GlassIconButton, GlassPanel, GlassSelectionCard } from '../components/glass/Glass.tsx';
import { CardImage } from '../components/CardImage.tsx';
import { ComingSoonBadge, ComingSoonPage, showComingSoon } from '../components/ComingSoon.tsx';
import { features } from '../features.ts';
import { PersonFields } from '../components/PersonFields.tsx';
import { useProfile } from '../state/profile.ts';
import { emptyPerson, isReady, reachableStep, relationshipTypes, useReading, type Choices, type ReadingMode, type RelationshipType, type Step } from '../state/reading.ts';

const modes: { id: ReadingMode; icon: LucideIcon; title: string; note: string; feature?: FeatureId }[] = [
  { id: 'pick', icon: Hand, title: 'เลือกไพ่เอง', note: 'หยิบไพ่จากสำรับด้วยมือคุณ' },
  { id: 'auto', icon: Shuffle, title: 'สุ่มไพ่ให้ฉัน', note: 'สำรับสับและเปิดไพ่ให้เอง' },
  { id: 'love', icon: Heart, title: 'ไพ่ความสัมพันธ์', note: 'เรื่องของคุณกับใครอีกคน', feature: 'relationship' },
];
const topicIcons: Record<Topic, LucideIcon> = { general: Sun, love: Heart, career: Briefcase, finance: Coins, growth: Sprout, direction: Compass };
const relationships: Record<RelationshipType, { icon: LucideIcon; question: string }> = {
  crush: { icon: Heart, question: 'ความรู้สึกนี้กำลังบอกอะไรฉัน' },
  interest: { icon: MessageCircle, question: 'เรากำลังไปทางไหนกัน' },
  partner: { icon: HeartHandshake, question: 'เราจะดูแลกันได้อย่างไร' },
  ex: { icon: HeartCrack, question: 'เรื่องที่ผ่านมาสอนอะไรฉัน' },
};
const decks: { id: DeckId; title: string; note: string; art: [string, string, string] }[] = [
  { id: 'full', title: 'ไพ่เต็มสำรับ', note: `${deckCards('full').length} ใบ เล่าทั้งเรื่องใหญ่และเรื่องรายวัน`, art: ['cups-02', 'major-17', 'wands-01'] },
  { id: 'majors', title: 'ไพ่ชุดใหญ่', note: `${deckCards('majors').length} ใบ เน้นบทเรียนและจุดเปลี่ยน`, art: ['major-18', 'major-19', 'major-10'] },
];
const isLocked = (m?: { feature?: FeatureId }) => !!m?.feature && !features[m.feature];
/** Long enough to see the answer light up, short enough not to wait. */
const ADVANCE = 240;

export function ReadingPage() {
  const [params, setParams] = useSearchParams();
  const session = useReading();
  const { choose } = session;
  const asked = modes.find((m) => m.id === params.get('mode'));
  const linked = isLocked(asked) ? undefined : asked?.id;
  const step = reachableStep(params.get('step'), session);
  const timer = useRef(0);
  const moved = useRef(false);

  // A link may answer the first question already
  useEffect(() => { if (linked) { choose({ mode: linked }); setParams({ step: 'topic' }, { replace: true }); } }, [linked, choose, setParams]);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (isLocked(asked)) return <ComingSoonPage feature={asked!.feature!} />;
  if (linked) return null;

  const go = (next: Step) => { clearTimeout(timer.current); moved.current = true; setParams(next === 'mode' ? {} : { step: next }); };
  const answer = (patch: Partial<Choices>, next: Step) => {
    choose(patch);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => go(next), ADVANCE);
  };

  const mode = modes.find((m) => m.id === session.mode);
  const love = session.mode === 'love';
  const topic = topics.find((t) => t.id === session.topic);
  const focus = love
    ? session.relationshipType && { icon: relationships[session.relationshipType].icon, label: relationshipTypes.find(([id]) => id === session.relationshipType)![1] }
    : topic && { icon: topicIcons[topic.id], label: topic.label };

  return (
    <section className="page flow">
      {step !== 'mode' && (
        <div className="flow__answers">
          <GlassIconButton icon={ArrowLeft} label="ย้อนกลับ" onClick={() => go(step === 'setup' ? 'topic' : 'mode')} />
          {mode && <GlassChip icon={mode.icon} aria-label={`เปลี่ยนวิธีเปิดไพ่: ${mode.title}`} onClick={() => go('mode')}>{mode.title}</GlassChip>}
          {step === 'setup' && focus && <GlassChip icon={focus.icon} aria-label={`เปลี่ยนเรื่องที่ถาม: ${focus.label}`} onClick={() => go('topic')}>{focus.label}</GlassChip>}
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        {step === 'mode' && (
          <StepPanel key="mode" title="อยากเปิดไพ่แบบไหน" focus={moved.current}>
            <BubbleGroup className="options options--3" role="group" aria-label="วิธีเปิดไพ่">
              {modes.map((m) => <GlassSelectionCard key={m.id} icon={m.icon} title={m.title} note={m.note} selected={session.mode === m.id} {...(isLocked(m) && { badge: <ComingSoonBadge /> })} onSelect={() => (isLocked(m) ? showComingSoon(m.feature!) : answer({ mode: m.id }, 'topic'))} />)}
            </BubbleGroup>
          </StepPanel>
        )}
        {step === 'topic' && (
          <StepPanel key={love ? 'who' : 'topic'} title={love ? 'อยากเปิดไพ่เรื่องใคร' : 'อยากถามเรื่องไหน'} focus={moved.current}>
            <BubbleGroup className={love ? 'options options--2' : 'options options--topics'} role="group" aria-label={love ? 'อีกฝ่ายคือใคร' : 'เรื่องที่อยากถาม'}>
              {love
                ? relationshipTypes.map(([id, label]) => <GlassSelectionCard key={id} layout="row" icon={relationships[id].icon} title={relationships[id].question} note={label} selected={session.relationshipType === id} onSelect={() => answer({ relationshipType: id }, 'setup')} />)
                : topics.map((t) => <GlassSelectionCard key={t.id} layout="row" icon={topicIcons[t.id]} title={t.question} note={t.label} selected={session.topic === t.id} onSelect={() => answer({ topic: t.id }, 'setup')} />)}
            </BubbleGroup>
          </StepPanel>
        )}
        {step === 'setup' && <StepPanel key="setup" title="เลือกสำรับไพ่" focus={moved.current}><Setup love={love} /></StepPanel>}
      </AnimatePresence>
    </section>
  );
}

function StepPanel({ title, focus, children }: { title: string; focus: boolean; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!focus) return;
    // Screen readers and keyboards follow the question that just appeared
    heading.current?.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
  }, [focus]);
  return (
    <motion.div initial={{ opacity: 0, x: 36 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24, transition: { duration: 0.14 } }} transition={{ duration: 0.32, ease: [0.2, 0.7, 0.2, 1] }}>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {children}
    </motion.div>
  );
}

function Setup({ love }: { love: boolean }) {
  const session = useReading();
  const { deck, self, other, choose, set } = session;
  const { profile, status } = useProfile();
  const [details, setDetails] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const navigate = useNavigate();
  const known = [features.mbti && profile?.mbti, profile && 'วันเกิด'].filter(Boolean).join(' และ');

  const start = (e: FormEvent) => {
    e.preventDefault();
    set({ cards: [], savedId: null });
    void navigate('/reading/table');
  };
  // A half-typed date must be fixed while it is still visible
  const toggle = () => { if (!details || form.current!.reportValidity()) setDetails(!details); };
  return (
    <form ref={form} onSubmit={start}>
      <BubbleGroup className="options options--2" role="group" aria-label="สำรับไพ่">
        {decks.map((d) => (
          <GlassSelectionCard
            key={d.id} title={d.title} note={d.note} selected={deck === d.id} onSelect={() => choose({ deck: d.id })}
            art={d.art.map((id) => <CardImage key={id} src={`/cards/${id}.svg`} title="" />)}
          />
        ))}
      </BubbleGroup>
      {love ? (
        <div className="extra">
          <button type="button" className="extra__toggle" aria-expanded={details} onClick={toggle}>
            <UserRound aria-hidden="true" /><span>เพิ่ม{features.mbti && ' MBTI หรือ'}วันเกิดของสองคน <small>ไม่บังคับ</small></span><ChevronDown aria-hidden="true" />
          </button>
          {details && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
              <GlassPanel className="pair">
                <fieldset><legend>คุณ</legend><PersonFields value={self ?? profile ?? emptyPerson} onChange={(v) => set({ self: v })} /></fieldset>
                <fieldset><legend>อีกฝ่าย</legend><PersonFields value={other} onChange={(v) => set({ other: v })} nameLabel="ชื่อหรือชื่อเล่น" /></fieldset>
              </GlassPanel>
              <p className="muted">ใช้กับการเปิดไพ่ครั้งนี้ วันและเวลาเกิดของอีกฝ่ายจะไม่ถูกเก็บไว้กับคำอ่าน ถ้าคุณบันทึกคำอ่าน จะมีแค่ราศีและไพ่ประจำวันเกิดที่คำนวณได้</p>
            </motion.div>
          )}
        </div>
      ) : status !== 'loading' && (
        <Link className="extra__toggle" to="/profile?next=reading">
          <UserRound aria-hidden="true" /><span>{profile ? `คำอ่านจะใช้ ${known} ของคุณ` : <>เพิ่มวันเกิด{features.mbti && 'และ MBTI '}ให้คำอ่านเป็นของคุณ <small>ไม่บังคับ</small></>}</span><ArrowRight aria-hidden="true" />
        </Link>
      )}
      <AnimatePresence>
        {isReady(session) && (
          <motion.div className="flow__start" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
            <button type="submit" className="btn btn--primary btn--large"><Layers aria-hidden="true" />เข้าสู่โต๊ะไพ่</button>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}

/** The old address of the relationship form. */
export const LoveRedirect = () => <Navigate to="/reading?mode=love" replace />;
