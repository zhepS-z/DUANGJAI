import type { DrawnCard } from '@duangjai/core';
import { getCardById } from '@duangjai/core';
import { CardImage } from './CardImage.tsx';

interface Props { deck: DrawnCard[]; picked: (number | null)[]; labels: readonly string[]; revealed: boolean[]; onPick(index: number): void }

/** Same draw, without WebGL. */
export function FlatTable({ deck, picked, labels, revealed, onPick }: Props) {
  return (
    <div className="flat">
      <p className="muted">อุปกรณ์นี้แสดงโต๊ะสามมิติไม่ได้ จึงใช้โต๊ะแบบสองมิติแทน ไพ่และวิธีสุ่มเหมือนกันทุกอย่าง</p>
      <ol className="flat__spread">
        {labels.map((label, slot) => {
          const drawn = picked[slot] == null ? null : deck[picked[slot]!]!;
          const card = drawn && getCardById(drawn.cardId);
          return (
            <li key={label}>
              {card ? <CardImage src={card.artwork.front} title={card.name} reversed={drawn.orientation === 'reversed'} faceUp={revealed[slot]} /> : <span className="flat__slot">{slot + 1}</span>}
              <span>{label}</span>
            </li>
          );
        })}
      </ol>
      <div className="flat__deck">
        {deck.map((_, i) => <button key={i} type="button" className="flat__card" disabled={picked.includes(i)} aria-label={`เลือกใบที่ ${i + 1}`} onClick={() => onPick(i)} />)}
      </div>
    </div>
  );
}
