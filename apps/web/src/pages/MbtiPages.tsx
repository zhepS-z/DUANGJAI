import { cardName, compareMbti, comparisonHeadline, drawCards, getAllMbti, getCardById, getMbti, isMbtiType, mbtiGroups, mbtiPerspective, type DrawnCard, type MbtiProfile, type MbtiType } from '@duangjai/core';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { CardImage } from '../components/CardImage.tsx';
import { MbtiSelect } from '../components/PersonFields.tsx';
import { StoryShare } from '../components/StoryShare.tsx';
import { mbtiStory } from '../story/content.ts';
import { useProfile } from '../state/profile.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

export function MbtiPage() {
  const mine = useProfile((s) => s.profile?.mbti);
  const [a, setA] = useState<MbtiType>(mine && isMbtiType(mine) ? mine : 'INFJ');
  const [b, setB] = useState<MbtiType>('ENFP');
  const [labelA, labelB] = a === b ? [`${a} คนแรก`, `${b} อีกคน`] : [a, b];
  return (
    <section className="page">
      <h1>MBTI กับไพ่ทาโรต์</h1>
      <p className="lead">แต่ละแบบมีไพ่ที่สัญลักษณ์ใกล้กัน MBTI เป็นกรอบที่ประเมินด้วยตัวเอง ใช้ชวนคิดได้ แต่ไม่ใช่เครื่องมือวินิจฉัย</p>
      {(Object.keys(mbtiGroups) as MbtiProfile['group'][]).map((g) => (
        <div key={g} className="types">
          <h2>{mbtiGroups[g]}</h2>
          <div>
            {getAllMbti().filter((p) => p.group === g).map((p) => (
              <Link key={p.type} to={`/mbti/${p.type}`} className="type">
                <CardImage src={getCardById(p.card.id).artwork.front} title={getCardById(p.card.id).name} />
                <strong>{p.type}</strong><span>{p.name}{p.type === mine && ' (ของคุณ)'}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
      <h2 id="compare">เทียบสองแบบ</h2>
      <div className="compare">
        <MbtiSelect label="แบบแรก" optional={false} value={a} onChange={(v) => setA(v as MbtiType)} />
        <MbtiSelect label="แบบที่สอง" optional={false} value={b} onChange={(v) => setB(v as MbtiType)} />
      </div>
      <motion.div key={a + b} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <p className="quote">{comparisonHeadline(a, b)}</p>
        <div className="sections">
          {compareMbti(a, b, labelA, labelB).map((x) => (
            <section key={x.axis}>
              <h3>{x.label} <span className="muted">{x.same ? 'คล้ายกัน' : 'ต่างกัน'}</span></h3>
              <p>{x.summary}</p>
              <dl><dt>คุยกันอย่างไร</dt><dd>{x.communication}</dd><dt>เสริมกันตรงไหน</dt><dd>{x.strength}</dd><dt>ระวังเรื่องอะไร</dt><dd>{x.conflict}</dd><dt>ลองทำ</dt><dd>{x.growth}</dd></dl>
            </section>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

const tabs = ['ความรัก', 'การงาน', 'จุดแข็งและจุดอ่อน', 'การเติบโต'] as const;

export function MbtiTypePage() {
  const { type = '' } = useParams();
  const [tab, setTab] = useState<(typeof tabs)[number]>('ความรัก');
  const [drawn, setDrawn] = useState<DrawnCard | null>(null);
  const [open, setOpen] = useState(true);
  const upper = type.toUpperCase();
  if (!isMbtiType(upper)) return <NotFoundPage />;
  const p = getMbti(upper);
  const signature = getCardById(p.card.id);
  const card = drawn ? getCardById(drawn.cardId) : signature;
  const draw = () => { setOpen(false); setTimeout(() => { setDrawn(drawCards(1)[0]!); setOpen(true); }, 420); };
  return (
    <section className="page">
      <div className="split">
        <div>
          <CardImage src={card.artwork.front} title={card.name} faceUp={open} reversed={drawn?.orientation === 'reversed'} onClick={draw} />
          <button type="button" className="btn btn--small type__draw" onClick={draw}>จับคู่กับไพ่ใบอื่น</button>
        </div>
        <div>
          <h1>{p.type} {p.name}</h1>
          <p className="lead">{p.tendencies}</p>
          <motion.blockquote key={card.id} className="quote type__quote" aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {drawn ? mbtiPerspective(p.type, card.associated_themes[0]!, 'present', 0) : p.card.why}
          </motion.blockquote>
          {drawn && <p className="muted">{cardName(card)}{drawn.orientation === 'reversed' && ' กลับหัว'}: {card[drawn.orientation].personal_growth}</p>}
          <StoryShare content={mbtiStory(p.type)} getLink={async () => location.href} linkNote="ลิงก์นี้เปิดหน้าของบุคลิกแบบนี้ ไม่มีข้อมูลของคุณ" />
        </div>
      </div>
      <div className="type__detail">
        <div className="tabs" role="group" aria-label="หัวข้อ">{tabs.map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
        <AnimatePresence mode="wait">
          <motion.dl key={tab} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.2 }}>
            {tab === 'ความรัก' && <><dt>ในความสัมพันธ์</dt><dd>{p.relationship}</dd><dt>เรื่องอารมณ์</dt><dd>{p.emotional}</dd><dt>การสื่อสาร</dt><dd>{p.communication}</dd><dt>{cardName(signature)} กับความรัก</dt><dd>{signature.upright.love}</dd></>}
            {tab === 'การงาน' && <><dt>งานที่มักเข้ากัน</dt><dd>{p.career}</dd><dt>เมื่อเครียด</dt><dd>{p.stress}</dd><dt>{cardName(signature)} กับการงาน</dt><dd>{signature.upright.career}</dd></>}
            {tab === 'จุดแข็งและจุดอ่อน' && <><dt>จุดแข็ง</dt><dd>{p.strengths.join(', ')}</dd><dt>จุดที่อาจสะดุด</dt><dd>{p.weaknesses.join(', ')}</dd><dt>{cardName(signature)} กลับหัวเตือนว่า</dt><dd>{signature.reversed.general}</dd></>}
            {tab === 'การเติบโต' && <><dt>ทางที่ช่วยให้โต</dt><dd>{p.growth}</dd><dt>ก้าวเล็กที่น่าลอง</dt><dd>{p.facets.step}</dd><dt>{cardName(signature)} กับการเติบโต</dt><dd>{signature.upright.personal_growth}</dd></>}
          </motion.dl>
        </AnimatePresence>
      </div>
      <Link className="link" to="/mbti">ดูแบบอื่นและเทียบกัน</Link>
    </section>
  );
}
