import { cardName, getAllCards, type MeaningKey, type Orientation } from '@duangjai/core';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { CardImage } from '../components/CardImage.tsx';
import { SceneChrome } from '../components/SceneChrome.tsx';
import { GlassIconButton } from '../components/glass/Glass.tsx';
import { cardByFace, TarotTable } from '../components/TarotTable.tsx';
import type { TarotScene } from '../three/TarotScene.ts';

const sections: [MeaningKey, string][] = [['general', 'ภาพรวม'], ['love', 'ความรัก'], ['career', 'การงาน'], ['finance', 'การเงิน'], ['personal_growth', 'การเติบโต']];
const groups = [
  ['ไพ่ชุดใหญ่', (s: string | null) => s === null], ['ไม้เท้า', (s: string | null) => s === 'wands'], ['ถ้วย', (s: string | null) => s === 'cups'],
  ['ดาบ', (s: string | null) => s === 'swords'], ['เหรียญ', (s: string | null) => s === 'pentacles'],
] as const;

export function DeckPage() {
  const scene = useRef<TarotScene>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [side, setSide] = useState<Orientation>('upright');
  const [flat, setFlat] = useState(false);
  const card = selected === null ? null : cardByFace(selected);
  const choose = (i: number) => { setSide('upright'); if (flat) setSelected(i); else void scene.current?.focusFace(i); };
  const close = () => { if (flat) setSelected(null); else void scene.current?.closeFocus(); };

  return (
    <section className={flat ? 'deck deck--flat' : 'deck'}>
      <h1 className="visually-hidden">สำรับไพ่ 78 ใบ</h1>
      {!flat && <TarotTable ref={scene} mode="gallery" label="สำรับไพ่สามมิติ ใช้ลูกศรซ้ายขวาเพื่อเลื่อน กด Enter เพื่อดูไพ่" onReady={(s) => void s.openGallery()} onFocused={setSelected} onFailed={() => setFlat(true)} />}
      {flat && (
        <div className="page deck__grid">
          {getAllCards().map((c, i) => <CardImage key={c.id} src={c.artwork.front} title={c.name} onClick={() => choose(i)} />)}
        </div>
      )}
      <SceneChrome back="/" backLabel="กลับหน้าแรก" {...(!flat && { onReset: () => { close(); void scene.current?.resetCamera(); }, onZoom: (f: number) => void scene.current?.zoom(f) })} />
      <div className="hud hud--bottom">
        <label className="hud__select">
          <span className="visually-hidden">เลือกไพ่จากรายชื่อ</span>
          <select value={selected ?? ''} onChange={(e) => (e.target.value === '' ? close() : choose(Number(e.target.value)))}>
            <option value="">เลือกจากรายชื่อ</option>
            {groups.map(([name, match]) => (
              <optgroup key={name} label={name}>
                {getAllCards().map((c, i) => match(c.suit) && <option key={c.id} value={i}>{cardName(c)}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
      <AnimatePresence>
        {card && (
          <motion.aside key="panel" className="deck__panel" aria-label={card.name} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}>
            <span className="deck__close"><GlassIconButton icon={X} label="ปิด" onClick={close} /></span>
            <h2>{card.name} <span className="name-th">({card.name_th})</span></h2>
            <p className="muted">{card.keywords.join(', ')}</p>
            <div className="tabs" role="group" aria-label="ทิศทางไพ่">
              <button type="button" aria-pressed={side === 'upright'} onClick={() => setSide('upright')}>หัวตั้ง</button>
              <button type="button" aria-pressed={side === 'reversed'} onClick={() => setSide('reversed')}>กลับหัว</button>
            </div>
            <motion.dl key={card.id + side} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              {sections.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{card[side][key]}</dd></div>)}
              <div><dt>สัญลักษณ์ในภาพ</dt><dd>{card.symbolism.join(' ส่วน')}</dd></div>
            </motion.dl>
          </motion.aside>
        )}
      </AnimatePresence>
    </section>
  );
}
