import type { Topic } from './types.ts';

export type PositionRole = 'origin' | 'present' | 'hidden' | 'challenge' | 'guidance' | 'personA' | 'personB' | 'bond';
export interface SpreadPosition { id: string; role: PositionRole; label: string; hint: string }
export interface Spread { id: 'five-card' | 'relationship'; label: string; positions: SpreadPosition[] }

export const fiveCardSpread: Spread = {
  id: 'five-card', label: 'ไพ่ห้าใบ',
  positions: [
    { id: 'past', role: 'origin', label: 'อดีต', hint: 'สิ่งที่เกิดขึ้นและยังส่งผล' },
    { id: 'present', role: 'present', label: 'ปัจจุบัน', hint: 'สถานการณ์ตอนนี้' },
    { id: 'hidden', role: 'hidden', label: 'สิ่งที่ซ่อนอยู่', hint: 'อิทธิพลที่ยังมองไม่เห็น' },
    { id: 'challenge', role: 'challenge', label: 'อุปสรรค', hint: 'สิ่งที่ต้องเผชิญ' },
    { id: 'guidance', role: 'guidance', label: 'แนวโน้มและคำแนะนำ', hint: 'ทิศทางที่เปิดอยู่' },
  ],
};

export const relationshipSpread: Spread = {
  id: 'relationship', label: 'ไพ่ความสัมพันธ์',
  positions: [
    { id: 'person-a', role: 'personA', label: 'มุมของคุณ', hint: 'ความรู้สึกที่คุณอาจพามา' },
    { id: 'person-b', role: 'personB', label: 'มุมของอีกฝ่าย', hint: 'มุมที่เป็นไปได้ ไม่ใช่ความคิดจริงของเขา' },
    { id: 'bond', role: 'bond', label: 'สิ่งที่เชื่อมกัน', hint: 'สายใยระหว่างสองคน' },
    { id: 'conflict', role: 'challenge', label: 'จุดที่อาจขัดกัน', hint: 'เรื่องที่ต้องดูแล' },
    { id: 'direction', role: 'guidance', label: 'ทิศทาง', hint: 'คำแนะนำสำหรับก้าวต่อไป' },
  ],
};

export const topics: { id: Topic; label: string; question: string }[] = [
  { id: 'general', label: 'ภาพรวมชีวิต', question: 'ช่วงนี้ชีวิตกำลังพูดอะไรกับฉัน' },
  { id: 'love', label: 'ความรัก', question: 'ฉันควรเข้าใจอะไรเรื่องหัวใจ' },
  { id: 'career', label: 'การงาน', question: 'งานของฉันกำลังไปทางไหน' },
  { id: 'finance', label: 'การเงิน', question: 'ฉันควรมองเรื่องเงินอย่างไร' },
  { id: 'growth', label: 'การเติบโต', question: 'อะไรในตัวฉันกำลังเปลี่ยน' },
  { id: 'direction', label: 'ทิศทางชีวิต', question: 'ก้าวต่อไปของฉันคืออะไร' },
];
